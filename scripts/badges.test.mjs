import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, formatStars } from './badges.mjs';

const input = 'intro\n<!-- contributors:start -->\n<!-- contributors:end -->\nfooter';
function fixture(cherry, orca, kagent) {
  return repo => {
    const n = { 'CherryHQ/cherry-studio': cherry, 'stablyai/orca': orca, 'kagent-dev/kagent': kagent }[repo];
    return {
      total_count: n, incomplete_results: false, stargazers_count: 54915,
      items: Array.from({ length: n }, (_, i) => ({
        number: 42 + i, title: 'Fix ' + i, html_url: 'https://github.com/' + repo + '/pull/' + (42 + i),
        user: { login: 'Klika-Wong' }, pull_request: { merged_at: '2026-01-01T00:00:00Z' },
      })),
    };
  };
}

test('skip zero, link one directly, link many to filtered list, repeat without changes', async () => {
  const lookup = fixture(4, 1, 0);
  const files = await generate(input, lookup);
  const md = files.get('README.md');
  assert.equal(files.size, 7);
  assert.match(files.get('CONTRIBUTIONS.md'), /orca-logo\.svg/);
  assert.ok(!files.has('assets/contributors/kagent-logo.svg'));
  assert.match(md, /<a href="https:\/\/github\.com\/Klika-Wong\/Klika-Wong\/blob\/main\/CONTRIBUTIONS\.md"[^>]*><img [^>]*summary\.svg[^>]*><\/a>/);
  assert.equal(files.get('CONTRIBUTIONS.md').match(/\/pull\/\d+\)/g).length, 5);
  assert.doesNotMatch(md, /kagent/i);
  assert.ok(md.includes('stablyai/orca/pull/42"'));
  assert.ok(md.includes('CherryHQ/cherry-studio/pulls?q=is%3Apr+is%3Amerged+author%3AKlika-Wong'));
  assert.match(files.get('assets/contributors/orca.svg'), />1 PR</);
  assert.deepEqual(await generate(md, lookup), files);
});

test('renew only the hidden audit stamp after 35 quiet days, then restart the interval', async () => {
  const lookup = fixture(4, 1, 0);
  const day = 86400000;
  const t = Date.UTC(2026, 11, 29);
  const first = await generate(input, lookup, t);
  const old = first.get('README.md');
  assert.ok(old.includes('<!-- contributors:verified 2026-12-29T00:00:00.000Z -->'));
  assert.deepEqual(await generate(old, lookup, t + 35 * day - 1), first);
  const next = await generate(old, lookup, t + 35 * day);
  const md = next.get('README.md');
  assert.equal(md, old.replace('2026-12-29', '2027-02-02'));
  assert.deepEqual(next, new Map(first).set('README.md', md));
  assert.deepEqual(await generate(md, lookup, t + 60 * day), next);
  const later = await generate(md, lookup, t + 70 * day);
  assert.ok(later.get('README.md').includes('2027-03-09'));
});

test('failed search cannot renew an audit and a real merge resets the clock', async () => {
  const t = Date.UTC(2026, 0, 1);
  const day = 86400000;
  const old = (await generate(input, fixture(4, 1, 0), t)).get('README.md');
  await assert.rejects(generate(old, repo => {
    if (repo === 'kagent-dev/kagent') throw new Error('unavailable');
    return fixture(4, 1, 0)(repo);
  }, t + 35 * day), /unavailable/);
  const updated = await generate(old, fixture(4, 1, 1), t + 20 * day);
  const md = updated.get('README.md');
  assert.ok(md.includes('2026-01-21') && md.includes('kagent.svg'));
  assert.deepEqual(await generate(md, fixture(4, 1, 1), t + 36 * day), updated);
});

test('first Kagent merge and subsequent incremental updates', async () => {
  const old = (await generate(input, fixture(4, 1, 0))).get('README.md');
  const files = await generate(old, fixture(5, 2, 1));
  const md = files.get('README.md');
  assert.ok(md.startsWith('intro\n') && md.endsWith('\nfooter'));
  assert.ok(md.includes('stablyai/orca/pulls?'));
  assert.ok(md.includes('kagent-dev/kagent/pull/42"'));
  assert.match(files.get('assets/contributors/kagent.svg'), />1 PR</);
  assert.match(files.get('assets/contributors/cherry-studio.svg'), />5 PRs</);
  const next = await generate(md, fixture(5, 2, 2));
  assert.ok(next.get('README.md').includes('kagent-dev/kagent/pulls?'));
  assert.equal(next.get('README.md').match(/kagent.svg/g).length, 1);
});

test('reject partial results, unmerged, wrong author, undercount and damaged README', async () => {
  const old = (await generate(input, fixture(4, 1, 0))).get('README.md');
  await assert.rejects(generate(old, fixture(3, 1, 0)), /dropped/);
  await assert.rejects(generate(input + input, fixture(4, 1, 0)), /markers/);
  for (const patch of [{ incomplete_results: true }, { items: [] }, { total_count: -1 }]) {
    await assert.rejects(generate(old, repo => ({ ...fixture(4, 1, 0)(repo), ...patch })), /Invalid/);
  }
  for (const patch of [{ pull_request: { merged_at: null } }, { user: { login: 'other' } }]) {
    await assert.rejects(generate(input, repo => {
      const response = fixture(1, 1, 1)(repo);
      Object.assign(response.items[0], patch);
      return response;
    }), /Invalid/);
  }
});

test('compact stars and reject missing or invalid counts', () => {
  assert.deepEqual([0, 999, 1000, 4861, 54915, 220617, 999949, 999950, 1500000].map(formatStars),
    ['0', '999', '1k', '4.9k', '54.9k', '220.6k', '999.9k', '1M', '1.5M']);
  for (const bad of [NaN, undefined, -1, null, '10', 1.5]) assert.throws(() => formatStars(bad));
});

test('a star-only change refreshes the right badge without moving the PR link', async () => {
  const base = fixture(4, 1, 0);
  const lookup = n => repo => repo === 'stablyai/orca' ? { ...base(repo), stargazers_count: n } : base(repo);
  const first = await generate(input, lookup(220617));
  const md = first.get('README.md');
  assert.match(md, /1 merged PR · 220.6k stars/);
  assert.deepEqual(await generate(md, lookup(220618)), first);
  const next = await generate(md, lookup(220651));
  assert.match(next.get('assets/contributors/orca.svg'), />220.7k</);
  assert.equal(next.get('assets/contributors/cherry-studio.svg'), first.get('assets/contributors/cherry-studio.svg'));
  assert.ok(next.get('README.md').includes('stablyai/orca/pull/42"'));
  assert.notEqual(next.get('README.md').match(/orca.svg[^"]+/)[0], md.match(/orca.svg[^"]+/)[0]);
  await assert.rejects(generate(md, lookup(null)), /Invalid star count/);
});

test('star-only changes leave the next scheduled logo refresh intact', async () => {
  const time = Date.UTC(2026, 0, 1);
  const day = 86400000;
  const initial = (await generate(input, fixture(4, 0, 0), time)).get('README.md');
  const changed = repo => ({ ...fixture(4, 0, 0)(repo), stargazers_count: 55500 });
  const refreshes = [];
  const record = (repo, path, refresh) => { refreshes.push(refresh); return null; };
  const next = (await generate(initial, changed, time + 34 * day, [], record)).get('README.md');
  assert.match(next, /55.5k stars/);
  assert.match(next, /verified 2026-01-01/);
  const audit = (await generate(next, changed, time + 35 * day, [], record)).get('README.md');
  assert.match(audit, /verified 2026-02-05/);
  assert.deepEqual(refreshes, [false, true]);
});

test('totals count each repo once, aggregate before rounding and refresh independently', async () => {
  const path = 'assets/contributors/summary.svg';
  const inputLookup = fixture(4, 1, 0);
  const stars = n => repo => ({ ...inputLookup(repo), stargazers_count: n });
  const first = await generate(input, stars(10024), Date.now(), [{ repo: 'STABLYAI/ORCA' }]);
  const md = first.get('README.md');
  assert.equal(md.match(/summary\.svg/g).length, 1);
  assert.ok(md.indexOf('summary.svg') < md.indexOf('cherry-studio.svg'));
  assert.match(first.get(path), /2 projects · 20k combined project stars · 5 merged PRs/);
  const next = await generate(md, stars(10026));
  assert.match(next.get(path), /2 projects · 20.1k combined project stars · 5 merged PRs/);
  assert.equal(first.get('assets/contributors/orca.svg'), next.get('assets/contributors/orca.svg'));
  assert.notEqual(md.match(/summary\.svg[^"]+/)[0], next.get('README.md').match(/summary\.svg[^"]+/)[0]);
  assert.deepEqual(await generate(next.get('README.md'), stars(10026)), next);
});

test('first merge adds a project, later merges only increase the PR total', async () => {
  const path = 'assets/contributors/summary.svg';
  const single = await generate(input, fixture(0, 1, 0));
  assert.match(single.get(path), /1 project · 54.9k combined project stars · 1 merged PR/);
  const two = await generate(single.get('README.md'), fixture(0, 1, 1));
  assert.match(two.get(path), /2 projects · 109.8k combined project stars · 2 merged PRs/);
  const more = await generate(two.get('README.md'), fixture(0, 2, 1));
  assert.match(more.get(path), /2 projects · 109.8k combined project stars · 3 merged PRs/);
});

test('reject missing and invalid details beyond the first PR', async () => {
  for (const change of [
    items => items.pop(),
    items => { items[1] = items[0]; },
    items => { items[1].title = ''; },
    items => { items[1].html_url = 'https://example.org'; },
    items => { items[1].pull_request.merged_at = null; },
  ]) {
    await assert.rejects(generate(input, repo => {
      const result = fixture(2, 0, 0)(repo);
      if (result.items.length) change(result.items);
      return result;
    }), /Invalid/);
  }
});
