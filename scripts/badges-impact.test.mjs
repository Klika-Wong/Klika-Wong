import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './badges.mjs';
import { impact, outcome } from './badges-impact.mjs';

test('prefer the result over a before paragraph and ignore template comments and test output', () => {
  const body = [
    '<!-- After this PR: placeholder in a template. -->',
    '### What this PR does',
    'Before this PR: One slow server blocked the entire batch.',
    'After this PR: Free slots now start the next server immediately. A second detail.',
    '### Verification',
    'Result: Everything worked on my laptop.',
  ].join('\n');
  assert.equal(outcome(body), 'Free slots now start the next server immediately.');
  assert.equal(outcome('## 修复后\n关闭窗口时会自动保存用户的草稿。第二句。'), '关闭窗口时会自动保存用户的草稿。');
});

test('no usable outcome falls back to the scoped title without inventing a metric', () => {
  const title = 'fix(editor): prevent data loss on reload';
  for (const body of [null, '', '## Tests\nAll tests passed.',
    '## Summary\nPlease describe the changes in this PR.',
    '## Summary\n[link](https://example.org)',
    '## Summary\n<img src="example.png">']) {
    assert.equal(impact('new/app', { number: 29803, title, outcome: outcome(body) }),
      'Prevented data loss on reload.');
  }
});

test('verified details are scoped to a repository and PR number', () => {
  const pr = { number: 29803, title: 'fix: avoid duplicate work' };
  const note = impact('CherryHQ/cherry-studio', pr);
  assert.ok(note.includes('56 个模拟服务') && note.includes('48.1%'));
  assert.equal(impact('other/app', pr), 'Avoided duplicate work.');
});

test('the formatted page preserves all five verified outcomes and their links', async () => {
  const numbers = { 'stablyai/orca': [78611], 'CherryHQ/cherry-studio': [29803, 29788, 29967, 29789] };
  const files = await generate('<!-- contributors:start --><!-- contributors:end -->', repo => {
    const items = (numbers[repo] || []).map(number => ({
      number, title: 'Example', html_url: 'https://github.com/' + repo + '/pull/' + number,
      user: { login: 'Klika-Wong' }, pull_request: { merged_at: '2026-12-27T00:00:00Z' },
    }));
    return { total_count: items.length, incomplete_results: false, items, stargazers_count: 12000 };
  });
  const md = files.get('CONTRIBUTIONS.md');
  for (const [repo, ids] of Object.entries(numbers)) {
    for (const number of ids) {
      const row = md.split('\n').find(line => line.includes(repo + '/pull/' + number + ')'));
      assert.ok(row.replaceAll('**', '').includes(impact(repo, { number })));
    }
  }
  assert.ok(md.includes('**耗时中位数缩短 48.1%**'));
});
