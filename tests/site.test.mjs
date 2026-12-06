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

// --- final review fixes ---
const css = () => (page().match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
const modules = () => [...page().matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map(m => m[1]);

test('visible without JS: reveal hides only under a JS guard', () => {
  const unguarded = css().match(/(^|[{}])\s*\.reveal\s*\{[^}]*opacity:\s*0/);
  assert.equal(unguarded, null, '.reveal is hidden even when JavaScript never runs');
  assert.match(page(), /<head>[\s\S]*<script>[^<]*classList\.add\('js'\)[\s\S]*<\/head>/, 'no early non-module script adding the js class');
});

test('a failed three.js download cannot break the menu or reveals', () => {
  const mods = modules();
  const ui = mods.find(m => m.includes('cmdk'));
  assert.ok(ui, 'no module containing the command menu');
  assert.ok(!/from 'three'/.test(ui), 'the command menu shares a module with the three.js import');
  assert.ok(/IntersectionObserver/.test(ui), 'reveal code is not in the UI module');
});

test('Tweet Inbox claims match the extension', () => {
  const text = textOf(page()).toLowerCase();
  assert.ok(!text.includes('lets you unsave'), 'the panel does not unsave (unsave is on the save button in X)');
  assert.ok(!text.includes('slides over'), 'the panel does not slide');
});

test('reduce motion is honoured in script', () => {
  const js = modules().join('\n');
  assert.ok(!/behavior:\s*'smooth'/.test(js), 'smooth scrolling ignores reduce motion');
  assert.match(js, /if \(!reduce\) addEventListener\('mousemove'/, 'mouse-follow ignores reduce motion');
  assert.match(js, /if \(!reduce\) requestAnimationFrame\(tick\)/, 'render loop keeps running under reduce motion');
});

test('keyboard and screen reader basics', () => {
  const html = page();
  assert.match(html, /<button[^>]*id="kbtn"/, 'the ⌘K key is not a button');
  assert.match(html, /<tr[^>]*>(?:(?!<\/tr>)[\s\S])*<a href="#note-01"/, 'the Index row has no real link');
  assert.match(html, /role="dialog"[^>]*aria-modal="true"/, 'command menu is not aria-modal');
  assert.match(html, /<input id="cmdk-in"[^>]*aria-label="/, 'command input has no label');
  assert.match(html, /<ul id="cmdk-list"[^>]*role="listbox"/, 'command list is not a listbox');
  const js = modules().join('\n');
  assert.match(js, /role', 'option'|role="option"/, 'commands are not options');
  assert.match(js, /aria-activedescendant/, 'active command is not announced');
  assert.match(js, /lastFocus\??\.focus\(\)/, 'focus is not restored when the menu closes');
});
