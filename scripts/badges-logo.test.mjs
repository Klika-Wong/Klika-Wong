import { test } from 'node:test';
import assert from 'node:assert/strict';
import { candidates, resolveLogo, thumbnail, emblem } from './badges-logo.mjs';

const square = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><circle cx="30" cy="30" r="24" fill="white"/></svg>');

test('resolve upstream project icons only, ignoring unrelated links and avatars', () => {
  const markdown = [
    '<img src="https://avatars.githubusercontent.com/u/1">',
    '![logo](https://github.com/other/project/blob/main/logo.png)',
    '![external](https://example.org/logo.svg)',
    '![sponsor](../sponsor/logo.png)',
    '<img src="https://github.com/org/project/blob/main/build/icon.png?raw=true">',
    '<img src="https://raw.githubusercontent.com/org/project/main/img/icon-light.svg">',
    '![Project](./docs/project-logo.webp)',
  ].join('\n');
  assert.deepEqual(candidates('org/project', markdown),
    ['build/icon.png', 'img/icon-light.svg', 'docs/project-logo.webp']);
  assert.equal(candidates('kagent-dev/kagent', '')[0], 'ui/public/favicon.svg');
});

test('rasterize square icons, skip banners, scripts and external images', async () => {
  const bad = [
    '<svg width="400" height="80"></svg>',
    '<svg><script>text</script></svg>',
    '<svg><image href="https://example.org/x"/></svg>',
  ];
  for (const svg of bad) assert.equal(await thumbnail(Buffer.from(svg)), null);
  const logo = await thumbnail(square);
  assert.match(logo, /^iVBOR/);
  const icon = await emblem(logo, '#fff', 'org/project');
  assert.match(icon, /data:image\/png;base64/);
  assert.match(icon, /#29364a/);
  assert.doesNotMatch(icon, /<svg|<script/);
  assert.doesNotMatch(await emblem(null, '#abc'), /<text/);
});

test('new project logo discovery, local reuse and offline refresh keep the original', async () => {
  const repo = 'org/project';
  const calls = [];
  const get = async (name, path) => {
    assert.equal(name, repo);
    calls.push(path);
    return path === 'readme' ? Buffer.from('![project](img/logo.svg)') : square;
  };
  const logo = await resolveLogo(repo, '', false, get);
  assert.deepEqual(calls, ['readme', 'contents/img/logo.svg']);
  const old = await emblem(logo, '#abc', repo);
  assert.equal(await resolveLogo(repo, old, false, get), logo);
  assert.equal(calls.length, 2);
  const offline = async () => { throw new Error('offline'); };
  assert.equal(await resolveLogo(repo, old, true, offline), logo);
  assert.equal(await resolveLogo(repo, '', true, offline), undefined);
});
