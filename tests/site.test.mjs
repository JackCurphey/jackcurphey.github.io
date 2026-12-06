// Page checks for the field manual site. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pagePath = join(root, 'index.html');
const page = () => readFileSync(pagePath, 'utf8');
const withoutScripts = html => html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
const textOf = html => withoutScripts(html).replace(/<style\b[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('page exists', () => {
  assert.ok(existsSync(pagePath), 'index.html is missing at the repo root');
});

test('no placeholders', () => {
  const html = page();
  assert.ok(!html.includes('class="placeholder"'), 'a placeholder box is still in the page');
  const bracketed = textOf(html).match(/\[[^\]]{3,}\]/);
  assert.equal(bracketed, null, `bracketed placeholder text: ${bracketed?.[0]}`);
});

test('reads without JS', () => {
  const html = withoutScripts(page());
  const text = textOf(html);
  for (const s of ['Jack', 'Curphey', 'Field notes', 'Index', 'Tweet Inbox']) assert.ok(text.includes(s), `missing text: ${s}`);
  assert.match(html, /<tr[^>]*>(?:(?!<\/tr>)[\s\S])*Tweet Inbox/, 'no index row for Tweet Inbox');
  assert.match(html, /id="note-01"/, 'no element with id note-01');
  assert.match(html, /github\.com\/JackCurphey/, 'no GitHub link');
  const counts = [...html.matchAll(/data-count="(\d+)"[^>]*>([^<]*)</g)];
  assert.ok(counts.length > 0, 'no counters found');
  for (const [, n, shown] of counts) assert.equal(shown.trim(), n, `counter shows "${shown}" without JS, should show ${n}`);
});

test('Fig. 1 still image', () => {
  const html = page();
  const fig = html.match(/<div class="fig[^"]*"[\s\S]*?<\/div>\s*<\/section>/);
  assert.ok(fig, 'no .fig block found');
  assert.match(fig[0], /<svg\b/, 'no fallback <svg> inside .fig');
});

test('links', () => {
  const html = page();
  const hrefs = [...html.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map(m => m[1]);
  assert.ok(hrefs.length > 0, 'no links found');
  for (const h of hrefs) {
    if (h.startsWith('#')) assert.match(html, new RegExp(`id="${h.slice(1)}"`), `in-page link to missing id: ${h}`);
    else assert.match(h, /^https:\/\//, `link is neither https nor #id: ${h}`);
  }
  for (const [, target] of html.matchAll(/data-go="(#[^"]+)"/g)) assert.match(html, new RegExp(`id="${target.slice(1)}"`), `data-go to missing id: ${target}`);
});

test('three pinned', () => {
  assert.match(page(), /"three":\s*"https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//);
});

test('reduce motion', () => {
  assert.match(page(), /prefers-reduced-motion/);
});

test('icon', () => {
  assert.ok(existsSync(join(root, 'favicon.svg')), 'favicon.svg is missing');
  assert.match(page(), /<link[^>]+rel="icon"[^>]+href="favicon\.svg"/);
});
