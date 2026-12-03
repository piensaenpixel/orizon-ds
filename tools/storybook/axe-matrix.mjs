#!/usr/bin/env node
// Runs axe on every story of a built Storybook, in every combination of theme (light, dark) and Bootstrap reset (on,
// off), and fails on any violation. The addon-a11y panel checks one combination at a time; this checks them all.
//   node tools/storybook/axe-matrix.mjs [dist/storybook/ui]
import { chromium } from '@playwright/test';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';

const dir = resolve(process.argv[2] ?? 'dist/storybook/ui');
if (!existsSync(join(dir, 'index.json'))) {
  console.error(`axe-matrix: no built Storybook in ${dir} (run nx build-storybook ui first)`);
  process.exit(2);
}
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = join(dir, path === '/' ? 'index.html' : path);
  if (!file.startsWith(dir) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
const stories = Object.values(index.entries).filter((e) => e.type === 'story');
const combos = ['light', 'dark'].flatMap((theme) => ['on', 'off'].map((bootstrap) => ({ theme, bootstrap })));

const browser = await chromium.launch();
const page = await browser.newPage({ reducedMotion: 'reduce' });
// Storybook says when a story has rendered (after its loaders, so Bootstrap is in when it is on)
await page.addInitScript(() => {
  const hook = () => {
    const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
    if (!channel) return setTimeout(hook, 10);
    channel.on('storyRendered', () => (window.__oporRendered = true));
  };
  hook();
});

let failures = 0;
for (const { theme, bootstrap } of combos) {
  for (const story of stories) {
    await page.goto(`${base}/iframe.html?id=${story.id}&viewMode=story&globals=theme:${theme};bootstrap:${bootstrap}`);
    await page.waitForFunction(() => window.__oporRendered === true, null, { timeout: 15000 });
    // Let colour transitions settle before measuring contrast
    await page.waitForTimeout(300);
    const state = await page.evaluate(() => ({
      theme: document.documentElement.dataset.oporTheme,
      bootstrap: !!document.getElementById('opor-sb-bootstrap')?.sheet,
      last: document.head.lastElementChild?.id === 'opor-sb-bootstrap',
    }));
    if (state.theme !== theme || state.bootstrap !== (bootstrap === 'on') || (bootstrap === 'on' && !state.last)) {
      console.error(`✖ ${story.id} [${theme}, bootstrap ${bootstrap}]: the preview is not in that state ${JSON.stringify(state)}`);
      failures++;
      continue;
    }
    await page.addScriptTag({ content: axeSource });
    const violations = await page.evaluate(async () => {
      const result = await window.axe.run('#storybook-root', { resultTypes: ['violations'] });
      return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
    });
    if (violations.length) {
      failures++;
      console.error(`✖ ${story.id} [${theme}, bootstrap ${bootstrap}]\n  ${violations.join('\n  ')}`);
    }
  }
}
await browser.close();
server.close();
const total = stories.length * combos.length;
console.log(`axe-matrix: ${total - failures}/${total} story × theme × Bootstrap combinations without violations`);
process.exit(failures ? 1 : 0);
