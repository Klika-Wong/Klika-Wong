import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { discover } from './badges-discovery.mjs';

const author = 'Klika-Wong';
const start = '<!-- contributors:start -->';
const end = '<!-- contributors:end -->';
const projects = [
  {
    repo: 'CherryHQ/cherry-studio', name: 'Cherry Studio', accent: '#ff99ac',
    icon: `    <circle cx="28" cy="28" r="25" fill="#412030"/>
    <path d="M21 29C20 21 26 16 29 9M36 27C31 23 29 16 29 9" fill="none" stroke="#a5e3b5" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M28.5 12C19 6 11 10 8 18c8 2 15 .5 20.5-6Z" fill="#6dd8a4"/>
    <path d="M29 11.5q6-6 13-2.5-4 5-13 2.5Z" fill="#b6edbe"/>
    <path d="M36 24c4.8-3.8 12 .3 12 7.7 0 6.8-6 12.4-12 12.4-6.2 0-11.6-5-11.6-11.9C24.4 25 30 21 36 24Z" fill="#ff627b"/>
    <path d="M44.7 25.6C49 32 40.2 43.4 29 40c7.3 9.7 25-2.5 15.7-14.4Z" fill="#e62955"/>
    <path d="M19.8 26.2c6.7-3.1 12.3 1.9 11.8 9.5-.6 7-6.4 12.2-13.4 11.7C11.1 47 6.9 40.7 7.6 34c.7-6.5 6.4-10.6 12.2-7.8Z" fill="#ff365e" stroke="#38192b" stroke-width="1.4"/>
    <path d="M13 35q.2-3.8 4-4.5M38.5 27.7q3-.3 4.2 2.7" stroke="#ffe2e8" stroke-width="2.7" stroke-linecap="round" fill="none"/>`,
  },
  {
    repo: 'stablyai/orca', name: 'Orca', accent: '#83d2ff',
    icon: `    <circle cx="28" cy="28" r="25" fill="#83d2ff"/>
    <path d="M3 39Q14 20 31 21C34 18 35 10 32 6c8 2 11 11 10 17Q50 26 54 32c-4 3-11 7-18 9Q15 49 3 39Z" fill="#101c30"/>
    <path d="M4 39C16 41 21 36 27 35c9-1.6 12-6 17-8-1.5 4-3.8 6.5-7 8.4 4.5 0 8.5-2.1 12.4-4.2L54 33C41 46 12.2 49.2 4 39Z" fill="#f3faff"/>
    <path d="M19 31c2.3-5.5 9.2-7.6 14-4.7-4.6 4.7-10 6.3-14 4.7Z" fill="#f3faff"/>
    <circle cx="14.4" cy="33.7" r="1.15" fill="white"/>
    <path d="M27 37q11-3 14 10c-7 .5-12-3-14-10Z" fill="#101c30"/>
    <path d="M0 39Q10 43 18 45T39 45T56 36V56H0Z" fill="#409edc"/>
    <path d="M0 43Q15 48 25 49T56 43V56H0Z" fill="#2468ad"/>`,
  },
  {
    repo: 'kagent-dev/kagent', name: 'Kagent', accent: '#72e8d2',
    icon: `    <circle cx="28" cy="28" r="25" fill="#103b40"/>
    <path d="M28 8 45 18V38L28 48 11 38V18Z" fill="#125359" stroke="#49cfba" stroke-width="2"/>
    <path d="M22 18v20m13-20L22 28l13 10" fill="none" stroke="#ddfff8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <g fill="#72e8d2"><circle cx="35" cy="18" r="3.6"/><circle cx="35" cy="38" r="3.6"/><circle cx="22" cy="28" r="3.6"/></g>`,
  },
];

function badge({ name, accent, icon, file, repo }, count, unit) {
  const label = file ? repo : name;
  const display = file && name.length > 16 ? name.slice(0, 15) + '…' : name;
  const fit = file && display.length >= 10 ? ' textLength="110" lengthAdjust="spacingAndGlyphs"' : '';
  const size = Math.min(12, 70 / (String(count).length + 4));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="252" height="56" viewBox="0 0 252 56" role="img" aria-labelledby="title">
  <title id="title">${label} contributor · ${count} ${unit} merged</title>
  <defs>
    <clipPath id="emblem"><circle cx="28" cy="28" r="25"/></clipPath>
  </defs>
  <rect x=".5" y=".5" width="251" height="55" rx="8" fill="#141c28" stroke="#364255"/>
  <g transform="translate(5.5 4.5) scale(.84)" clip-path="url(#emblem)">
${icon}
  </g>
  <g font-family="Segoe UI, Arial, Helvetica, sans-serif">
    <text x="57" y="25" fill="#f8fafc" font-size="16" font-weight="700"${fit}>${display}</text>
    <text x="57.5" y="42" fill="${accent}" font-size="10" font-weight="600" letter-spacing="1.25">CONTRIBUTOR</text>
    <path d="M178.5 12V44" stroke="#3a4351"/>
    <g transform="translate(190 20)" fill="none" stroke="#c3a7ff" stroke-width="1.6" stroke-linejoin="round">
      <circle cx="3" cy="3" r="2"/><circle cx="3" cy="13" r="2"/><circle cx="13" cy="10" r="2"/>
      <path d="M3 5v6M3 5q2.7 5 8 5"/>
    </g>
    <text x="211" y="32.5" font-size="${size}" font-weight="600" fill="#e5eaf1">${count} ${unit}</text>
  </g>
</svg>
`;
}

const filter = `is:pr is:merged author:${author}`;

// GitHub pauses scheduled runs after 60 days of repository inactivity.
// Record successful checks on badge changes or every 35 days, leaving 25 days for retries.
const auditInterval = 35 * 24 * 60 * 60 * 1000;

export async function generate(readme, lookup, now = Date.now(), extra = []) {
  const before = readme.split(start);
  const after = readme.split(end);
  if (before.length !== 2 || after.length !== 2 || !before[1].includes(end)) {
    throw new Error('Missing, duplicated or reversed contributor markers');
  }
  const current = before[1].split(end)[0].trim();
  if (!lookup) ({ lookup, extra } = await discover(current, projects));
  const links = [];
  const files = new Map();
  for (const project of [...projects, ...extra]) {
    const { repo, name, file } = project;
    const label = file ? repo : name;
    const { total_count: count, incomplete_results, items } = await lookup(repo);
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

    const unit = count === 1 ? 'PR' : 'PRs';
    const href = count === 1 ? pr.html_url : `${base}/pulls?${new URLSearchParams({ q: filter })}`;
    const path = `assets/contributors/${file ?? repo.split('/')[1]}.svg`;
    const src = `https://raw.githubusercontent.com/${author}/${author}/main/${path}?merged=${count}`;
    const title = count === 1 ? `${label} #${pr.number}` : `View my merged pull requests in ${label}`;
    links.push(`  <a href="${href}"><img src="${src}" width="252" height="56" alt="${label} contributor · ${count} merged ${unit}" title="${title}"></a>`);
    files.set(path, badge(project, count, unit));
  }
  const block = `<p>\n${links.join('\n  &nbsp;\n')}\n</p>`;
  // Never silently lose a published badge on a missing or stale search result.
  for (const [, id] of current.matchAll(/\/contributors\/(repo-\d+)\.svg\?merged=/g)) {
    if (!files.has(`assets/contributors/${id}.svg`)) throw new Error(`Missing published badge ${id}`);
  }
  const previous = current.match(/^<!-- contributors:verified ([\dT:.Z-]+) -->\n/);
  const last = Date.parse(previous?.[1]);
  const unchanged = previous && current.slice(previous[0].length) === block;
  const fresh = last <= now && now - last < auditInterval;
  const verified = unchanged && fresh ? previous[1] : new Date(now).toISOString();
  const stamp = `<!-- contributors:verified ${verified} -->`;
  files.set('README.md', `${before[0]}${start}\n${stamp}\n${block}\n${end}${after[1]}`);
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = await generate(readFileSync('README.md', 'utf8'));
  for (const [path, content] of files) writeFileSync(path, content);
}
