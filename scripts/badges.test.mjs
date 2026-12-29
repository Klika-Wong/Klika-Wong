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
