import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discover } from './badges-discovery.mjs';
import { generate } from './badges.mjs';

const input = '<!-- contributors:start -->\n<!-- contributors:end -->';
function pr(repo, number = 1) {
  return { number, html_url: 'https://github.com/' + repo + '/pull/' + number,
    user: { login: 'Klika-Wong' }, pull_request: { merged_at: '2026-01-01T00:00:00Z' } };
}
const result = items => ({ total_count: items.length, incomplete_results: false, items });
function requestFor(items, projects) {
  return async path => {
    if (path.startsWith('search/')) {
      const params = new URLSearchParams(path.split('?')[1]);
      assert.match(params.get('q'), /is:pr is:merged is:public author:Klika-Wong -user:Klika-Wong/);
      const offset = (Number(params.get('page')) - 1) * 100;
      return { ...result(items.slice(offset, offset + 100)), total_count: items.length };
    }
    const repo = path.slice('repos/'.length);
    assert.ok(Object.hasOwn(projects, repo), 'unexpected lookup for ' + repo);
    return { full_name: repo, stargazers_count: 10000, private: false, fork: false,
      visibility: 'public', license: { spdx_id: 'MIT' }, ...projects[repo] };
  };
}
async function render(md, items, projects) {
  const { lookup, extra } = await discover(md, [], requestFor(items, projects));
  return generate(md, lookup, Date.now(), extra);
}

test('only qualifying external public upstream projects; same names, distinct badges', async () => {
  const projects = {
    'one/agent': { id: 101 }, 'two/agent': { id: 102, stargazers_count: 50000 },
    'low/tool': { id: 103, stargazers_count: 9999 }, 'dev/fork': { id: 104, fork: true },
    'org/internal': { id: 105, private: true }, 'org/unknown': { id: 106, license: null },
  };
  const items = Object.keys(projects).map(repo => pr(repo));
  items.push(pr('Klika-Wong/mine'), pr('two/agent', 2));
  const files = await render(input, items, projects);
  assert.equal(files.size, 3);
  const md = files.get('README.md');
  assert.ok(md.includes('one/agent/pull/1"') && md.includes('two/agent/pulls?q='));
  assert.match(files.get('assets/contributors/repo-101.svg'), />1 PR</);
  assert.match(files.get('assets/contributors/repo-102.svg'), />2 PRs</);
  assert.match(files.get('assets/contributors/repo-102.svg'), />50k</);
  assert.deepEqual(await render(md, items.reverse(), projects), files);
  projects['one/agent'].stargazers_count = 9100;
  const dropped = await render(md, items, projects);
  assert.match(dropped.get('assets/contributors/repo-101.svg'), />9.1k</);
  assert.equal(dropped.get('assets/contributors/repo-102.svg'), files.get('assets/contributors/repo-102.svg'));
  await assert.rejects(render(md, [], {}), /Missing published/);
});

test('a past merge qualifies once its project crosses the threshold', async () => {
  const repo = 'upstream/an-extra-long-project-name';
  const items = [pr(repo)];
  const projects = { [repo]: { id: 12, stargazers_count: 9000 } };
  const low = await render(input, items, projects);
  assert.equal(low.size, 1);
  projects[repo].stargazers_count = 10000;
  const files = await render(low.get('README.md'), items, projects);
  assert.match(files.get('assets/contributors/repo-12.svg'), /textLength="110"/);
  assert.ok(files.get('README.md').includes(repo + '/pull/1'));
});

test('paginate, aggregate and keep pinned projects independent of stars', async () => {
  const repo = 'kagent-dev/kagent';
  const items = Array.from({ length: 101 }, (_, i) => pr(repo, i + 1));
  const { lookup, extra } = await discover(input, [{ repo }], requestFor(items, { [repo]: { id: 45, stargazers_count: 4861 } }));
  assert.equal(lookup(repo).total_count, 101);
  assert.equal(lookup(repo).stargazers_count, 4861);
  assert.deepEqual(extra, []);
  assert.match((await generate(input, lookup)).get('assets/contributors/kagent.svg'), />101 PRs</);
});

test('split oversized searches by merge date and verify both partitions', async () => {
  const repo = 'org/tool';
  let parts = 0;
  const { lookup } = await discover(input, [{ repo }], path => {
    if (path === 'repos/' + repo) return { full_name: repo, id: 1, stargazers_count: 30000 };
    const params = new URLSearchParams(path.split('?')[1]);
    if (!params.get('q').includes('merged:')) return { ...result([]), total_count: 1001 };
    if (params.get('page') === '1') parts++;
    const items = Array.from({ length: parts === 1 ? 500 : 501 },
      (_, i) => pr(repo, (parts - 1) * 500 + i + 1));
    return requestFor(items, {})(path);
  });
  assert.equal(parts, 2);
  assert.equal(lookup(repo).total_count, 1001);
});

test('reject incomplete, duplicate, unmerged or unsafe search results', async () => {
  const item = pr('one/agent');
  for (const payload of [
    { ...result([]), incomplete_results: true }, { ...result([]), total_count: 1 },
    result([item, item]), result([{ ...item, pull_request: {} }]),
    result([pr('unsafe/<svg>')]), result([{ ...item, user: { login: 'someone' } }]),
  ]) await assert.rejects(discover(input, [], () => payload));
});
