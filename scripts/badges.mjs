import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { createHash } from 'node:crypto';
import { emblem, loadLogo } from './badges-logo.mjs';
import { discover } from './badges-discovery.mjs';
import { impact, highlight } from './badges-impact.mjs';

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

// Each displayed repository contributes its stars once, regardless of PR count.
function contributionSummary(links, files) {
  if (!links.length) return '';
  const stars = formatStars(links.reduce((sum, link) => sum + link.stars, 0));
  const merges = links.reduce((sum, link) => sum + link.count, 0);
  const alt = `Open source contributions · ${links.length} ${links.length === 1 ? 'project' : 'projects'} · ${stars} combined project stars · ${merges} merged ${merges === 1 ? 'PR' : 'PRs'}`;
  const metrics = [
    {
      x: 24, value: links.length, title: 'OSS projects', color: '#63dfc4', bg: '#153c3d',
      icon: '<path d="M5 18V5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1 0-4h12M10 3v8l2.5-2 2.5 2V3"/>',
    },
    {
      x: 200, value: stars, title: 'Project stars', color: '#ffcf58', bg: '#403522',
      icon: '<path d="m12 2 3.15 6.46 7.12 1.02-5.16 5 1.23 7.08L12 18.2l-6.34 3.36 1.23-7.08-5.16-5 7.12-1.02Z" fill="currentColor" stroke-width="1"/>',
    },
    {
      x: 394, value: merges, title: 'Merged PRs', color: '#c3a7ff', bg: '#322949',
      icon: '<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="15" r="2.5"/><path d="M6 7.5v9M6 7.5Q9 15 15.5 15"/>',
    },
  ];
  const cells = metrics.map(({ x, value, title, color, bg, icon }) => `
  <g transform="translate(${x} 0)">
    <circle cx="21" cy="40" r="21" fill="${bg}"/>
    <g transform="translate(9 28)" color="${color}" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${icon}</g>
    <text x="54" y="39" font-size="26" font-weight="700" fill="#f8fafc">${value}</text>
    <text x="54" y="59" font-size="13" font-weight="600" fill="#bdcbdc">${title}</text>
  </g>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="552" height="80" viewBox="0 0 552 80" role="img" aria-labelledby="title" font-family="Segoe UI, Arial, Helvetica, sans-serif">
  <title id="title">${alt}</title>
  <rect x=".5" y=".5" width="551" height="79" rx="8" fill="#141c28" stroke="#364255"/>
  <path d="M176.5 18v44M370.5 18v44" stroke="#364255"/>${cells}
</svg>
`;
  const path = 'assets/contributors/summary.svg';
  files.set(path, svg);
  const version = createHash('sha256').update(svg).digest('hex').slice(0, 10);
  const src = `https://raw.githubusercontent.com/${author}/${author}/main/${path}?v=${version}`;
  const details = `https://github.com/${author}/${author}/blob/main/CONTRIBUTIONS.md`;
  return `<p>\n  <a href="${details}" title="View all featured projects and merged pull requests"><img src="${src}" width="552" alt="${alt}"></a>\n</p>\n`;
}

// Treat upstream titles as text even if they contain Markdown or table delimiters.
function titleText(text) {
  return text.replace(/\s+/g, ' ').trim()
    .replace(/[&<>|\\[\]`*_~!@]/g, ch => '&#' + ch.charCodeAt(0) + ';');
}

function contributionPage(links) {
  const lines = [
    '# Open source contributions',
    '',
    `[← ${author}](https://github.com/${author}) · 点击 PR 编号查看代码与评审，合并日期按 UTC 显示。`,
    '',
    '![Contribution totals](assets/contributors/summary.svg)',
  ];
  for (const { repo, label, stars, count, items, logoPath } of links) {
    lines.push('', `## <img src="${logoPath}" width="38" height="38" alt="" valign="middle"> [${label}](https://github.com/${repo})`, '',
      `**${formatStars(stars)} stars** · **${count} merged ${count === 1 ? 'PR' : 'PRs'}**`, '',
      '| PR&nbsp;·&nbsp;UTC | 解决的问题与效果 |', '| :--- | :--- |');
    const newest = [...items].sort((a, b) =>
      Date.parse(b.pull_request.merged_at) - Date.parse(a.pull_request.merged_at) || b.number - a.number);
    for (const pr of newest) {
      const day = new Date(pr.pull_request.merged_at).toISOString().slice(0, 10);
      const sentence = impact(repo, pr);
      const focus = highlight(repo, pr);
      const detail = focus ? titleText(sentence).replace(focus, () => `**${focus}**`) : titleText(sentence);
      const original = titleText(pr.title);
      const title = sentence.toLowerCase().replace(/[.。]$/, '') === pr.title.toLowerCase().replace(/[.。]$/, '')
        ? '' : `<br><sub>${original}</sub>`;
      lines.push(`| **[#${pr.number}](${pr.html_url})**<br><sub>${day}</sub> | ${detail}${title} |`);
    }
  }
  return lines.join('\n') + '\n';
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
  const seen = new Set();
  for (const project of [...projects, ...extra]) {
    const key = project.repo.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const { repo, name, file } = project;
    const label = file ? repo : name;
    const { total_count: count, incomplete_results, items, stargazers_count } = await lookup(repo);
    const pr = items?.[0];
    const base = `https://github.com/${repo}`;
    if (incomplete_results !== false || !Number.isSafeInteger(count) || count < 0 ||
        !Array.isArray(items) || items.length !== count ||
        items.some(item => !Number.isFinite(Date.parse(item?.pull_request?.merged_at)) ||
          item.user?.login !== author || typeof item.title !== 'string' || !item.title.trim() ||
          !Number.isSafeInteger(item.number) || item.number < 1 || item.html_url !== `${base}/pull/${item.number}`) ||
        new Set(items.map(item => item.number)).size !== count) {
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
    const icon = await emblem(logo, project.accent, repo);
    const logoPath = path.replace(/\.svg$/, '-logo.svg');
    files.set(logoPath, `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="4 4 48 48" role="img" aria-label="${label}">\n${icon}\n</svg>\n`);
    const svg = badge({ ...project, icon }, count, unit, stars);
    const version = createHash('sha256').update(svg).digest('hex').slice(0, 10);
    const src = `https://raw.githubusercontent.com/${author}/${author}/main/${path}?merged=${count}&amp;v=${version}`;
    const title = count === 1 ? `${label} #${pr.number}` : `View my merged pull requests in ${label}`;
    const html = `  <a href="${href}"><img src="${src}" width="270" height="56" alt="${label} contributor · ${count} merged ${unit} · ${stars} stars" title="${title} · ${stars} stars"></a>`;
    links.push({ repo, label, count, items, logoPath, stars: stargazers_count, html });
    files.set(path, svg);
  }
  // Rank by the unrounded count, using the full repository name for stable ties.
  links.sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo, 'en'));
  const block = `${contributionSummary(links, files)}<p>\n${links.map(link => link.html).join('\n  &nbsp;\n')}\n</p>`;
  // Never silently lose a published badge on a missing or stale search result.
  for (const [, id] of current.matchAll(/\/contributors\/(repo-\d+)\.svg\?merged=/g)) {
    if (!files.has(`assets/contributors/${id}.svg`)) throw new Error(`Missing published badge ${id}`);
  }
  if (links.length) files.set('CONTRIBUTIONS.md', contributionPage(links));
  const verified = !mergesChanged && fresh ? previous[1] : new Date(now).toISOString();
  const stamp = `<!-- contributors:verified ${verified} -->`;
  files.set('README.md', `${before[0]}${start}\n${stamp}\n${block}\n${end}${after[1]}`);
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = await generate(readFileSync('README.md', 'utf8'));
  for (const [path, content] of files) writeFileSync(path, content);
}
