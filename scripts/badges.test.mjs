import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './badges.mjs';

const input = 'intro\n<!-- contributors:start -->\n<!-- contributors:end -->\nfooter';
function fixture(cherry, orca, kagent) {
  return repo => {
    const n = { 'CherryHQ/cherry-studio': cherry, 'stablyai/orca': orca, 'kagent-dev/kagent': kagent }[repo];
    return {
      total_count: n, incomplete_results: false,
      items: n ? [{
        number: 42, html_url: 'https://github.com/' + repo + '/pull/42',
        user: { login: 'Klika-Wong' }, pull_request: { merged_at: '2026-01-01T00:00:00Z' },
      }] : [],
    };
  };
}

test('skip zero, link one directly, link many to filtered list, repeat without changes', async () => {
  const lookup = fixture(4, 1, 0);
  const files = await generate(input, lookup);
  const md = files.get('README.md');
  assert.equal(files.size, 3);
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
