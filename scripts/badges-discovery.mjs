import { outcome } from './badges-impact.mjs';

// Discover public upstream PRs only. Preselected badges are exempt from this threshold.
export const minimumStars = 10_000;
const author = 'Klika-Wong';
const day = 86400000;
const date = ms => new Date(ms).toISOString().slice(0, 10);

async function github(path) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(`https://api.github.com/${path}`, {
    headers, signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status} for ${path}`);
  return response.json();
}

// Partition by merge date when a search exceeds GitHub's 1,000-result window.
async function scan(request, groups, from, to, bounded = false) {
  const range = bounded ? ` merged:${date(from)}..${date(to)}` : '';
  const q = `is:pr is:merged is:public author:${author} -user:${author}${range}`;
  let total;
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ q, per_page: 100, page, sort: 'created', order: 'asc' });
    const result = await request(`search/issues?${params}`);
    const { total_count: count, incomplete_results, items } = result;
    if (incomplete_results !== false || !Number.isSafeInteger(count) || count < 0 ||
        !Array.isArray(items) || (page > 1 && count !== total)) {
      throw new Error('Incomplete or changing GitHub search');
    }
    total = count;
    if (count > 1000) {
      if (from >= to) throw new Error('Too many merges in a single day');
      const middle = from + Math.floor((to - from) / (2 * day)) * day;
      const left = await scan(request, groups, from, middle, true);
      const right = await scan(request, groups, middle + day, to, true);
      if (left + right !== count) throw new Error('Merge count changed while paging');
      return count;
    }
    if (items.length !== Math.min(100, count - 100 * (page - 1))) {
      throw new Error('Missing search results');
    }
    for (const pr of items) {
      const match = pr.html_url?.match(/^https:\/\/github\.com\/([a-z\d-]+\/[a-z\d._-]+)\/pull\/(\d+)$/i);
      if (!match || !pr.pull_request?.merged_at || pr.user?.login !== author ||
          !Number.isSafeInteger(pr.number) || String(pr.number) !== match[2]) {
        throw new Error('Unexpected pull request in merged search');
      }
      const repo = match[1];
      if (repo.split('/')[0].toLowerCase() === author.toLowerCase()) continue;
      const key = repo.toLowerCase();
      if (!groups.has(key)) groups.set(key, { repo, pulls: new Map() });
      const { pulls } = groups.get(key);
      if (pulls.has(pr.number)) throw new Error('Duplicate PR while paging');
      // Retain the fields needed for the contribution list, not full issue bodies.
      const { number, title, html_url } = pr;
      pulls.set(number, { number, title, html_url, outcome: outcome(pr.body), user: { login: pr.user.login },
        pull_request: { merged_at: pr.pull_request.merged_at } });
    }
    if (page * 100 >= count) return count;
  }
}

function automaticBadge({ full_name: repo, id }) {
  const name = repo.split('/')[1];
  const palette = ['#9fbaff', '#77dfcb', '#e8abfa', '#ffc98b', '#80daff', '#ffaabe'];
  const accent = palette[id % palette.length];
  return { repo, name, accent, file: `repo-${id}` };
}

export async function discover(readme, pinned, request = github) {
  const groups = new Map();
  const today = Math.floor(Date.now() / day) * day;
  await scan(request, groups, Date.UTC(2008, 0, 1), today);
  const custom = new Set(pinned.map(p => p.repo.toLowerCase()));
  const extra = [];
  for (const key of [...groups.keys()].sort()) {
    const { repo } = groups.get(key);
    const info = await request(`repos/${repo}`);
    if (info.full_name !== repo || !Number.isSafeInteger(info.id) || info.id <= 0 ||
        !Number.isSafeInteger(info.stargazers_count) || info.stargazers_count < 0) {
      throw new Error('Invalid repository metadata');
    }
    groups.get(key).stars = info.stargazers_count;
    if (custom.has(key)) continue;
    const shown = readme.includes(`/contributors/repo-${info.id}.svg?merged=`);
    const license = info.license?.spdx_id;
    if (info.private !== false || info.visibility !== 'public' || info.fork !== false ||
        !license || ['NOASSERTION', 'NONE'].includes(license)) continue;
    if (info.stargazers_count >= minimumStars || shown) extra.push(automaticBadge(info));
  }
  const lookup = repo => {
    const group = groups.get(repo.toLowerCase());
    return { total_count: group?.pulls.size ?? 0, incomplete_results: false,
      stargazers_count: group?.stars, items: group ? [...group.pulls.values()] : [] };
  };
  return { lookup, extra };
}
