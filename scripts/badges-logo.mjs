import { existsSync, readFileSync } from 'node:fs';
import sharp from 'sharp';

sharp.cache(false);
sharp.concurrency(1);

// Only read assets checked into the upstream repository. Never follow a README URL.
const official = new Map([
  ['cherryhq/cherry-studio', 'build/icon.png'],
  ['stablyai/orca', 'resources/build/icon.png'],
  ['kagent-dev/kagent', 'ui/public/favicon.svg'],
]);

async function read(repo, endpoint) {
  const headers = { Accept: 'application/vnd.github.raw+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(`https://api.github.com/repos/${repo}/${endpoint}`, {
    headers, redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 3 * 1024 * 1024) throw new Error('Logo input too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export function candidates(repo, markdown) {
  const paths = new Set();
  const fixed = official.get(repo.toLowerCase());
  if (fixed) paths.add(fixed);
  const slug = repo.split('/')[1].toLowerCase();
  for (const match of markdown.slice(0, 5000).matchAll(/(?:\bsrc(?:set)?\s*=\s*["']|!\[[^\]]*\]\(\s*<?)([^"' >)\s]+)/gi)) {
    let path = match[1].split(/[?#]/)[0];
    if (path.startsWith('https://')) {
      const local = path.match(/^https:\/\/(?:github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)|raw\.githubusercontent\.com\/([^/]+\/[^/]+))\/(?:refs\/heads\/)?[^/]+\/(.+)$/i);
      if (!local || (local[1] || local[2]).toLowerCase() !== repo.toLowerCase()) continue;
      path = local[3];
    }
    path = path.replace(/^(?:\.\/|\/)/, '');
    if (!/^[\w./-]+\.(png|svg|webp|jpe?g)$/i.test(path) ||
        path.split('/').some(s => !s || s === '.' || s === '..')) continue;
    const base = path.split('/').pop().toLowerCase().replace(/\.[^.]+$/, '');
    const stem = base.replace(/[-_.](light|dark|color|white|black|square|small|round|mark|only|[0-9]+)$/i, '');
    if (['icon', 'logo', 'favicon', 'app-icon', slug, slug + '-logo', slug + '-icon',
      'logo-' + slug, 'icon-' + slug].includes(stem)) paths.add(path);
  }
  return [...paths];
}

// Rasterize locally. No external image reference or upstream SVG markup enters the badge.
export async function thumbnail(bytes) {
  if (bytes.length < 12 || bytes.length > 3 * 1024 * 1024) return null;
  const text = bytes.toString('utf8', 0, 1024);
  if (/<svg[\s>]/i.test(text)) {
    if (/<!doctype|<!entity|<script|<foreignObject|<image\b|@import|(?:href\s*=\s*["']|url\(\s*["']?)(?!#)/i.test(bytes.toString('utf8'))) return null;
  } else if (!(bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ||
      bytes.readUInt16BE(0) === 0xffd8 || bytes.toString('ascii', 8, 12) === 'WEBP')) return null;
  const img = sharp(bytes, { limitInputPixels: 16777216, failOn: 'error' });
  const { width, height } = await img.metadata();
  if (!width || !height || width / height < 0.72 || width / height > 1.4) return null;
  const png = await img.resize(128, 128, { fit: 'contain', background: '#00000000' })
    .timeout({ seconds: 4 }).png().toBuffer();
  return png.toString('base64');
}

export async function resolveLogo(repo, previous, refresh, get = read) {
  const cached = previous.match(/<image [^>]*href="data:image\/png;base64,([A-Za-z0-9+/=]+)"/)?.[1];
  if (cached && !refresh) return cached;
  const fixed = official.get(repo.toLowerCase());
  let markdown = '';
  if (!fixed) {
    try { markdown = (await get(repo, 'readme')).toString('utf8'); }
    catch { /* Still check conventional project paths. */ }
  }
  const paths = candidates(repo, markdown);
  if (!fixed) paths.push('logo.svg', 'logo.png', 'public/favicon.svg', 'docs/assets/logo.svg');
  for (const path of [...new Set(paths)].slice(0, 6)) {
    try {
      const logo = await thumbnail(await get(repo, 'contents/' + path));
      if (logo) return logo;
    } catch { /* Unsupported or missing assets should not block a PR count update. */ }
  }
  return cached;
}

export async function loadLogo(repo, path, refresh) {
  const previous = existsSync(path) ? readFileSync(path, 'utf8') : '';
  return resolveLogo(repo, previous, refresh);
}

export async function emblem(logo, accent, repo) {
  if (!logo) return `    <g fill="none" stroke="${accent}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <path d="m28 11 15 8.5v17L28 45l-15-8.5v-17L28 11Zm-15 8.5L28 28l15-8.5M28 28v17M21 15l15 8.5"/>
    </g>`;
  // Keep white line art visible while retaining a light tile for darker app icons.
  const flat = await sharp(Buffer.from(logo, 'base64')).flatten({ background: '#ffffff' }).toBuffer();
  const { channels } = await sharp(flat).stats();
  const tile = channels.every(channel => channel.mean > 235) ? '#29364a' : '#f6f8fc';
  const inset = repo === 'stablyai/orca' ? 7 : 10;
  const size = 56 - 2 * inset;
  return `    <rect x="7" y="7" width="42" height="42" rx="10" fill="${tile}"/>
    <image x="${inset}" y="${inset}" width="${size}" height="${size}" href="data:image/png;base64,${logo}"/>`;
}
