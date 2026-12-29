import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { createHash } from 'node:crypto';
import { emblem, loadLogo } from './badges-logo.mjs';
import { discover } from './badges-discovery.mjs';

const author = 'Klika-Wong';
const start = '<!-- contributors:start -->';
const end = '<!-- contributors:end -->';
const projects = [
  { repo: 'CherryHQ/cherry-studio', name: 'Cherry Studio', accent: '#ff99ac' },
  { repo: 'stablyai/orca', name: 'Orca', accent: '#83d2ff' },
  { repo: 'kagent-dev/kagent', name: 'Kagent', accent: '#c69aff' },
];

// Publish at displayed precision so that small fluctuations don't create commits.
export function formatStars(stars) {
  if (!Number.isSafeInteger(stars) || stars < 0) throw new Error('Invalid star count');
  if (stars < 1000) return String(stars);
  const millions = stars >= 999950;
  const value = stars / (millions ? 1000000 : 1000);
  return (Math.round(value * 10) / 10) + (millions ? 'M' : 'k');
}

function badge({ name, accent, icon, file, repo }, count, unit, stars) {
  const label = file ? repo : name;
  const display = file && name.length > 16 ? name.slice(0, 15) + '…' : name;
  const fit = file && display.length >= 10 ? ' textLength="110" lengthAdjust="spacingAndGlyphs"' : '';
  const size = Math.min(13, 88 / (String(count).length + 3));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="270" height="56" viewBox="0 0 270 56" role="img" aria-labelledby="title">
  <title id="title">${label} contributor · ${count} ${unit} merged · ${stars} stars</title>
  <rect x=".5" y=".5" width="269" height="55" rx="8" fill="#141c28" stroke="#364255"/>
${icon}
  <g font-family="Segoe UI, Arial, Helvetica, sans-serif">
    <text x="57" y="25" fill="#f8fafc" font-size="16" font-weight="700"${fit}>${display}</text>
    <text x="57.5" y="42" fill="${accent}" font-size="10" font-weight="600" letter-spacing="1.25">CONTRIBUTOR</text>
    <path d="M178.5 12V44" stroke="#3a4351"/>
    <g transform="translate(190 9)">
      <path d="M8 0.8 10.25 5.52 15.43 6.2 11.64 9.82 12.58 14.97 8 12.45 3.42 14.97 4.36 9.82 .57 6.2 5.75 5.52Z" fill="#ffcf58" stroke="#ffcf58" stroke-linejoin="round" stroke-width=".6"/>
    </g>
    <text x="212" y="22" font-size="14" font-weight="700" fill="#ffe094">${stars}</text>
    <g transform="translate(190 30)" fill="none" stroke="#c3a7ff" stroke-width="1.6" stroke-linejoin="round">
      <circle cx="3" cy="3" r="2"/><circle cx="3" cy="13" r="2"/><circle cx="13" cy="10" r="2"/>
      <path d="M3 5v6M3 5q2.7 5 8 5"/>
    </g>
    <text x="212" y="43" font-size="${size}" font-weight="600" fill="#e5eaf1">${count} ${unit}</text>
  </g>
</svg>
`;
}

const filter = `is:pr is:merged author:${author}`;

// GitHub pauses scheduled runs after 60 days of repository inactivity.
// Record successful checks on merge changes or every 35 days, leaving 25 days for retries.
// A star-only refresh must not keep deferring the periodic upstream logo check.
const auditInterval = 35 * 24 * 60 * 60 * 1000;

export async function generate(readme, lookup, now = Date.now(), extra = [], logoFor = lookup ? () => null : loadLogo) {
  const before = readme.split(start);
  const after = readme.split(end);
  if (before.length !== 2 || after.length !== 2 || !before[1].includes(end)) {
    throw new Error('Missing, duplicated or reversed contributor markers');
  }
  const current = before[1].split(end)[0].trim();
  if (!lookup) ({ lookup, extra } = await discover(current, projects));
  const previous = current.match(/^<!-- contributors:verified ([\dT:.Z-]+) -->\n/);
  const last = Date.parse(previous?.[1]);
  const fresh = last <= now && now - last < auditInterval;
  let mergesChanged = false;
  const links = [];
  const files = new Map();
  for (const project of [...projects, ...extra]) {
    const { repo, name, file } = project;
    const label = file ? repo : name;
    const { total_count: count, incomplete_results, items, stargazers_count } = await lookup(repo);
    const pr = items?.[0];
    const base = `https://github.com/${repo}`;
    if (incomplete_results !== false || !Number.isSafeInteger(count) || count < 0 ||
        !Array.isArray(items) || items.length !== Math.min(count, 1) ||
        (count && (!pr.pull_request?.merged_at || pr.user?.login !== author ||
          !Number.isSafeInteger(pr.number) || pr.html_url !== `${base}/pull/${pr.number}`))) {
      throw new Error(`Invalid or partial results for ${repo}`);
    }
    // Search indexing can temporarily undercount. Keep the last confirmed result.
    const old = current.split(`alt="${label} contributor · `)[1];
    if (old && count < Number.parseInt(old, 10)) throw new Error(`Count dropped for ${repo}`);
    if (!count) continue;
    if (!old || count !== Number.parseInt(old, 10)) mergesChanged = true;

    const stars = formatStars(stargazers_count);
    const unit = count === 1 ? 'PR' : 'PRs';
    const href = count === 1 ? pr.html_url : `${base}/pulls?${new URLSearchParams({ q: filter })}`;
    const path = `assets/contributors/${file ?? repo.split('/')[1]}.svg`;
    const logo = await logoFor(repo, path, !fresh);
    const svg = badge({ ...project, icon: await emblem(logo, project.accent, repo) }, count, unit, stars);
    const version = createHash('sha256').update(svg).digest('hex').slice(0, 10);
    const src = `https://raw.githubusercontent.com/${author}/${author}/main/${path}?merged=${count}&amp;v=${version}`;
    const title = count === 1 ? `${label} #${pr.number}` : `View my merged pull requests in ${label}`;
    const html = `  <a href="${href}"><img src="${src}" width="270" height="56" alt="${label} contributor · ${count} merged ${unit} · ${stars} stars" title="${title} · ${stars} stars"></a>`;
    links.push({ repo, stars: stargazers_count, html });
    files.set(path, svg);
  }
  // Rank by the unrounded count, using the full repository name for stable ties.
  links.sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo, 'en'));
  const block = `<p>\n${links.map(link => link.html).join('\n  &nbsp;\n')}\n</p>`;
  // Never silently lose a published badge on a missing or stale search result.
  for (const [, id] of current.matchAll(/\/contributors\/(repo-\d+)\.svg\?merged=/g)) {
    if (!files.has(`assets/contributors/${id}.svg`)) throw new Error(`Missing published badge ${id}`);
  }
  const verified = !mergesChanged && fresh ? previous[1] : new Date(now).toISOString();
  const stamp = `<!-- contributors:verified ${verified} -->`;
  files.set('README.md', `${before[0]}${start}\n${stamp}\n${block}\n${end}${after[1]}`);
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = await generate(readFileSync('README.md', 'utf8'));
  for (const [path, content] of files) writeFileSync(path, content);
}
