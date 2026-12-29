import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discover } from './badges-discovery.mjs';
import { generate } from './badges.mjs';

const input = '<!-- contributors:start -->\n<!-- contributors:end -->';
function pr(repo, number = 1) {
  return { number, title: 'Change ' + number, html_url: 'https://github.com/' + repo + '/pull/' + number,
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
  assert.equal(files.size, 7);
  assert.ok(files.has('assets/contributors/repo-101-logo.svg'));
  assert.ok(files.get('CONTRIBUTIONS.md').includes('repo-102-logo.svg'));
  assert.match(files.get('assets/contributors/summary.svg'), /2 projects · 60k combined project stars · 3 merged PRs/);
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
  assert.ok(!low.get('README.md').includes('summary.svg'));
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
  const files = await generate(input, lookup);
  assert.match(files.get('assets/contributors/kagent.svg'), />101 PRs</);
  const page = files.get('CONTRIBUTIONS.md');
  assert.equal(page.match(/kagent-dev\/kagent\/pull\//g).length, 101);
  assert.ok(page.includes('kagent-dev/kagent/pull/101)'));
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

test('rank new and pinned projects together by exact stars, keeping each PR link attached', async () => {
  const cherry = 'CherryHQ/cherry-studio';
  const orca = 'stablyai/orca';
  const kagent = 'kagent-dev/kagent';
  const newcomer = 'extra/agent';
  const projects = {
    [cherry]: { id: 1, stargazers_count: 54915 },
    [orca]: { id: 2, stargazers_count: 220617 },
    [kagent]: { id: 3, stargazers_count: 4861 },
    [newcomer]: { id: 4, stargazers_count: 220618 },
  };
  const pinned = [cherry, orca, kagent].map(repo => ({ repo }));
  const items = [pr(cherry), pr(cherry, 2), pr(orca), pr(kagent)];
  const update = async md => {
    const { lookup, extra } = await discover(md, pinned, requestFor(items, projects));
    return (await generate(md, lookup, Date.now(), extra)).get('README.md');
  };
  const order = md => [...md.split('summary.svg').pop().matchAll(/<a href="https:\/\/github\.com\/([^/]+\/[^/]+)\//g)].map(m => m[1]);
  const first = await update(input);
  assert.deepEqual(order(first), [orca, cherry, kagent]);
  items.push(pr(newcomer, 83));
  const next = await update(first);
  assert.deepEqual(order(next), [newcomer, orca, cherry, kagent]);
  assert.match(next, /4 projects · 501k combined project stars · 5 merged PRs/);
  assert.match(next, /extra\/agent\/pull\/83"><img [^>]*repo-4\.svg/);
  assert.match(next, /CherryHQ\/cherry-studio\/pulls\?[^>]*><img [^>]*cherry-studio\.svg/);
  // Both display 220.6k, even after the order flips.
  projects[orca].stargazers_count = 220619;
  const flipped = await update(next);
  assert.deepEqual(order(flipped), [orca, newcomer, cherry, kagent]);
  projects[orca].stargazers_count = 220618;
  const tied = await update(flipped);
  assert.deepEqual(order(tied), [newcomer, orca, cherry, kagent]);
  items.reverse();
  assert.equal(await update(tied), tied);
});

test('details follow star order, sort by merge time, and exclude ineligible repos', async () => {
  const info = { 'a/one': { id: 1 }, 'z/two': { id: 2, stargazers_count: 20000 },
    'b/low': { id: 3, stargazers_count: 12 } };
  const items = [pr('a/one'), pr('b/low'), pr('z/two', 5)];
  const first = await render(input, items, info);
  const page = first.get('CONTRIBUTIONS.md');
  assert.ok(page.indexOf('z/two/pull/5') < page.indexOf('a/one/pull/1'));
  assert.ok(!page.includes('b/low'));
  const newer = pr('z/two', 3);
  newer.pull_request.merged_at = '2026-02-10T12:34:00Z';
  newer.body = '### Summary\nUsers can now save changes while offline. Follow-up details.';
  newer.title = 'fix | [link](oops) <img> & notes';
  items.push(newer, pr('new/agent', 99));
  info['new/agent'] = { id: 4, stargazers_count: 80000 };
  const next = await render(first.get('README.md'), items, info);
  const updated = next.get('CONTRIBUTIONS.md');
  assert.ok(updated.includes('Users can now save changes while offline.') && !updated.includes('Follow-up details'));
  const urls = [...updated.matchAll(/https:\/\/github.com\/([^ )]+\/pull\/\d+)\)/g)].map(m => m[1]);
  assert.deepEqual(urls, ['new/agent/pull/99', 'z/two/pull/3', 'z/two/pull/5', 'a/one/pull/1']);
  assert.ok(updated.includes('2026-02-10') && updated.includes('fix &#124; &#91;link&#93;(oops) &#60;img&#62; &#38; notes'));
  assert.deepEqual(await render(next.get('README.md'), items.reverse(), info), next);
});
