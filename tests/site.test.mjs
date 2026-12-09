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
  for (const s of ['Jack', 'Curphey', 'Index', 'Agent Inbox']) assert.ok(text.includes(s), `missing text: ${s}`);
  assert.match(html, /<tr[^>]*>(?:(?!<\/tr>)[\s\S])*Agent Inbox/, 'no index row for Agent Inbox');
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

// --- Jack, 2026-12-09: Fig. 1 is a dithered landscape on a plain canvas; three.js is gone ---
test('no three.js: the hero draws on a plain canvas', () => {
  const html = page();
  assert.ok(!/type="importmap"/.test(html), 'the three.js import map is still there');
  assert.ok(!/from 'three'|three\.module|cdn\.jsdelivr\.net\/npm\/three/.test(html), 'three.js is still loaded');
  assert.match(modules().join('\n'), /getContext\('2d'\)/, 'the figure does not draw on a 2D canvas');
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

test('Agent Inbox claims match the extension', () => {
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

// --- Field Note 02 (Botsmith) and the rocket ---
test('Field Note 02: Botsmith', () => {
  const html = page(), text = textOf(html);
  assert.match(html, /id="note-02"/, 'no element with id note-02');
  assert.match(html, /<tr[^>]*>(?:(?!<\/tr>)[\s\S])*<a href="#note-02">Botsmith<\/a>/, 'no Index row linking to note-02');
  assert.match(html, /href="https:\/\/github\.com\/JackCurphey\/botsmith"/, 'no link to the Botsmith repo');
  assert.ok(text.includes('little personal project'), "missing Jack's origin line");
  assert.ok(text.includes('Early'), 'status should say it is early');
  assert.ok(!/setup page|download/i.test(text.slice(text.indexOf('Field Note 02'))), 'planned-but-unbuilt features described');
  assert.match(html, /Field Note 01 \/ 03/, 'note 01 label not updated');
  assert.match(html, /Field Note 02 \/ 03/, 'note 02 label not updated');
  assert.ok(text.includes('03 entries'), 'index count not updated');
});

test('Fig. 1: gradient descent on a loss landscape', () => {
  const html = page();
  const fig = html.match(/<div class="fig[^"]*"[\s\S]*?<\/div>\s*<\/section>/)[0];
  assert.match(fig, /id="still-landscape"/, 'no landscape in the still drawing');
  assert.match(fig, /id="still-path"/, 'no descent path in the still drawing');
  assert.ok(!/rocket|transfer/i.test(fig), 'rocket leftovers in the figure');
  const js = modules().join('\n');
  assert.match(js, /function loss\(/, 'no loss function');
  assert.match(js, /function gradient\(/, 'no gradient function');
  assert.ok(!/rocketAt|keplerE/.test(js), 'rocket code still present');
  assert.match(js, /'Step ' \+/, 'readout does not show the step');
  assert.match(fig, /Gradient descent/, 'caption does not name the figure');
});

// --- plain wording (Jack: no "title sentence + explanation sentence") ---
test('plain wording', () => {
  const html = page(), text = textOf(html);
  assert.ok(!/<p><b>/.test(html), 'a paragraph still opens with a bold title sentence');
  assert.ok(!text.includes('Design notes'), '"Design notes" label is still there');
  assert.match(html, /<h3>Agent Inbox\.<br><span class="grey">Chrome extension\.<\/span><\/h3>/, 'Agent Inbox headline is not the project name');
  assert.match(html, /<h3>Botsmith\.<br><span class="grey">Discord bot kit\.<\/span><\/h3>/, 'Botsmith headline is not the project name');
  assert.ok(text.includes('Not public yet'), 'Agent Inbox should say it is not public yet');
  assert.ok(text.includes('More soon'), 'footer not updated');
  const note1 = html.match(/id="note-01"[\s\S]*?<\/article>/)[0];
  assert.match(note1, /tweet-inbox-browser[\s\S]*<span class="mono">Status<\/span>\s*<p>Not public yet\.<\/p>/, 'Agent Inbox status is not in the right column after the test counts');
});

// --- dark mode by default, with a switch to light ---
test('dark by default, light on request', () => {
  const html = page(), c = css();
  assert.match(html, /<head>[\s\S]*localStorage[\s\S]*\|\| 'dark'[\s\S]*<\/head>/, 'theme does not default to dark before first paint');
  assert.match(c, /\[data-theme="light"\]\s*\{[^}]*--paper:/, 'no light palette');
  assert.match(c, /\[data-theme="dark"\]\s*\{[^}]*--paper:/, 'no dark palette');
  assert.match(html, /<button[^>]*id="theme"[^>]*aria-label="/, 'no labelled theme switch');
  assert.match(html, /name="color-scheme" content="dark light"/, 'no color-scheme meta');
  const svgs = html.replace(/<script\b[\s\S]*?<\/script>/g, '');
  assert.ok(!/(stroke|fill)="#(141413|E8412C)"/i.test(svgs), 'drawings have hard-coded colours that will not follow the theme');
  const js = modules().join('\n');
  assert.match(js, /localStorage\.setItem\('theme'/, 'the choice is not remembered');
  assert.match(js, /themechange/, 'the 3D figure does not follow the theme');
  assert.ok(!/0x141413|0xE8412C/.test(js), 'the 3D figure has hard-coded colours');
  assert.match(js, /mode', tag:/, 'no theme command in the ⌘K menu');
});

// --- click the landscape to drop the ball there (one at a time) ---
test('click to drop a ball', () => {
  const js = modules().join('\n');
  assert.match(js, /function toLand\(/, 'clicks are not mapped onto the landscape');
  assert.match(js, /function dropAt\(/, 'no function to start a run where clicked');
  assert.match(page(), /aria-label="[^"]*Click the dots to drop/, 'screen readers are not told the dots can be clicked');
});

// Jack, 2026-12-09: no "move to light / click to drop" caption under the figure
test('no how-to caption under the figure; the clock stays bottom right', () => {
  assert.ok(!/id="how"|to drop<\/span>|Tap to drop|Move to light/.test(page()), 'the how-to caption is still on the page');
  assert.match(page(), /#clock \{ margin-left: auto; \}/, 'the clock is not held at the right');
});

test('Fig. 1 is drawn as ordered dither', () => {
  const js = modules().join('\n');
  assert.match(js, /\[0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5\]/, 'no 4x4 ordered-dither matrix');
  assert.match(js, /putImageData\(/, 'dots are not drawn in one pass');
});

// Jack, 2026-12-09: the light sliding back when the mouse left was jarring; it stays put instead
test('the light follows the pointer and stays where it was left', () => {
  const js = modules().join('\n');
  assert.match(js, /if \(!reduce\) addEventListener\('mousemove'[^\n]*aim\./, 'the light does not follow the mouse');
  assert.ok(!/mouseleave'[^\n]*(REST|aim\.)/.test(js), 'the light moves when the mouse leaves');
  assert.match(js, /const tx = aimed \? aim\.x : REST\.x/, 'once the mouse has been over the hero, the light does not stay at its last spot');
});

test('several balls; a ball behind the text fades out', () => {
  const js = modules().join('\n');
  assert.match(js, /MAX_BALLS = 6/, 'no cap on how many balls can roll at once');
  assert.match(js, /function dropAt\([^)]*\)\s*\{[^}]*visible\(/, 'a ball can be dropped behind the text');
  const drawBody = (js.match(/function draw\([^)]*\)\s*\{([\s\S]*?)\n\}/) || [, ''])[1];
  assert.match(drawBody, /globalAlpha = [^;\n]*visible\(/, 'a ball behind the text is drawn over it');
  assert.match(drawBody, /if \(visible\([^)]*\) < [\d.]+\) continue/, 'trail squares are drawn behind the text');
});

// --- Jack, 2026-12-09: dots across the whole hero; denser dots mean lower ground ---
test('dots span the whole hero, clear only round the text', () => {
  const js = modules().join('\n');
  const visBody = (js.match(/function visible\([^)]*\)\s*\{([\s\S]*?)\n\}/) || [, ''])[1];
  assert.ok(visBody, 'no visible() function');
  assert.ok(!/edge/.test(visBody), 'dots are still cut off left of the text');
  assert.match(visBody, /rects/, 'dots are not cleared round each piece of text');
  assert.match(js, /function textRects\(/, 'the text is not measured line by line');
});

test('denser dots mean lower ground', () => {
  const js = modules().join('\n');
  assert.match(js, /const depth = 1 - Math\.min\(1, Z\[k\] \/ Z_RANGE\)/, 'dot density does not follow depth');
  assert.match(js, /let b = [^;]*\.\d+ \* depth/, 'depth is not part of the brightness');
});

test('drawing stops while the hero is off screen', () => {
  const fig = modules().find(m => m.includes('function loss('));
  assert.match(fig, /IntersectionObserver/, 'the figure keeps drawing when nobody can see it');
});

// --- Jack: rename Tweet Inbox to Agent Inbox on the page, so it makes sense at a glance ---
test('named Agent Inbox', () => {
  const html = page(), text = textOf(html), js = modules().join('\n');
  assert.ok(!/tweet inbox/i.test(text), 'the page still says Tweet Inbox');
  assert.ok(!/Tweet Inbox/.test(js), 'the ⌘K menu still says Tweet Inbox');
  assert.match(html, /<a href="#note-01">Agent Inbox<\/a>/, 'no Index row for Agent Inbox');
  assert.match(html, /<h3>Agent Inbox\.<br>/, 'note 01 headline is not Agent Inbox');
});

// --- Jack: figure spans the full width, with the name and description layered over its left side ---
test('hero: name layered over a full-width figure', () => {
  const c = css(), js = modules().join('\n');
  assert.match(c, /\.hero\s*>\s*\.fig\s*\{[^}]*position:\s*absolute[^}]*inset:\s*0/, 'the figure does not fill the whole hero');
  assert.match(c, /\.hero-text\s*\{[^}]*z-index:\s*1/, 'the name is not layered above the figure');
  assert.match(c, /@media \(max-width: 860px\)\s*\{[^}]*\.hero\s*>\s*\.fig\s*\{[^}]*position:\s*relative/, 'phones do not fall back to stacking');
  assert.match(js, /function textRects\(/, 'the landscape is not kept clear of the text');
  assert.match(page(), /class="fig-still"[^>]*preserveAspectRatio="xMaxYMid meet"/, 'the still drawing sits under the text');
});

// --- Jack: headline is just his name; bio in his words ---
test('headline is the name only, with Jack\'s bio line', () => {
  const html = page();
  assert.match(html, /<h1[^>]*>Jack<br>Curphey\.<\/h1>/, 'headline is not just the name');
  assert.match(html, /<p class="lede[^"]*">Mechanical Engineer learning all things AI using all things AI<\/p>/, "bio is not Jack's line");
});

// --- Jack: clicks over or near the layered text should still reach the figure ---
test('clicks pass through the hero text to the figure', () => {
  const c = css();
  assert.match(c, /\.hero-text\s*\{[^}]*pointer-events:\s*none/, 'the text block swallows clicks meant for the figure');
  assert.match(c, /\.hero-text a\s*\{[^}]*pointer-events:\s*auto/, 'the GitHub link would stop working');
  assert.match(c, /@media \(max-width: 860px\)\s*\{[^@]*\.hero-text\s*\{[^}]*pointer-events:\s*auto/, 'phones lose text selection for no reason');
});

// --- Jack: the figure got cut off at some angles; fit it for every angle, every screen ---
test('figure is fitted to the free space', () => {
  const js = modules().join('\n');
  assert.match(js, /function fitView\(/, 'no fitting step: the landscape is not placed in the free space');
  assert.match(js, /fonts\??\.ready[^;]*resize/, 'the fit is not redone once the headline font has loaded');
});

// --- Jack: Wheelhouse as Field Note 03 — description and numbers only, closed source ---
test('Field Note 03: Wheelhouse, with nothing private', () => {
  const html = page(), text = textOf(html);
  assert.match(html, /id="note-03"/, 'no element with id note-03');
  assert.match(html, /<tr[^>]*>(?:(?!<\/tr>)[\s\S])*<a href="#note-03">Wheelhouse<\/a>/, 'no Index row linking to note-03');
  assert.match(html, /<h3>Wheelhouse\.<br>/, 'no Wheelhouse headline');
  assert.match(html, /Field Note 03 \/ 03/, 'note 03 label missing');
  assert.match(html, /<dd>03<\/dd>/, 'hero note count not updated');
  assert.match(modules().join('\n'), /Field Note 03 — Wheelhouse/, 'no ⌘K entry for Wheelhouse');
  const note = html.match(/id="note-03"[\s\S]*?<\/article>/)[0];
  assert.match(textOf(note), /Closed source/, 'status should say it is closed source');
  assert.ok(!/href=/.test(note), 'the Wheelhouse note links somewhere, but the project is closed source');
  for (const secret of ['Citrus Lime', 'SumUp', 'Paymentsense', 'North Street', '£', 'claude.ai', 'wheelhouse-epos'])
    assert.ok(!html.includes(secret), `private detail on the page: ${secret}`);
});

test('long counters are sized to fit their column', () => {
  const c = css(), note = page().match(/id="note-03"[\s\S]*?<\/article>/)[0];
  assert.match(c, /\.big\.long\s*\{[^}]*font-size/, 'no smaller size for long numbers like 7900+');
  assert.equal((note.match(/class="big[^"]*\blong\b/g) || []).length, 2, 'the Wheelhouse numbers are not using the smaller size');
  assert.match(c, /\.stats\s*\{[^}]*minmax\(0,\s*1fr\)/, 'a wide number can still stretch the column off the page');
});

test('long counters scale with their own column, with a gap between columns', () => {
  const c = css();
  assert.match(c, /\.stats > div\s*\{[^}]*container-type:\s*inline-size/, 'counter columns are not measured');
  assert.match(c, /\.big\.long\s*\{[^}]*font-size:\s*clamp\([^)]*cqi/, 'long numbers are sized by screen width, not by their column');
  assert.match(c, /\.stats\s*\{[^}]*column-gap/, 'no gap between the two numbers');
});

// --- Jack, 2026-12-09: "Dusk" airbrush background instead of a flat page ---
test('the page background is the Dusk gradient, with its horizon on the hero line', () => {
  const html = page();
  assert.match(html, /\[data-theme="dark"\] \{[^}]*--sky: linear-gradient\(180deg,[^;]*var\(--horizon/, 'dark mode has no Dusk sky tied to the horizon');
  assert.match(html, /\[data-theme="light"\] \{[^}]*--sky: linear-gradient\(180deg,[^;]*var\(--horizon/, 'light mode has no Dusk sky tied to the horizon');
  assert.match(html, /html \{ background: var\(--glow\), var\(--sky\), var\(--paper\);/, 'the page does not paint the sky');
  assert.match(html, /--horizon: 100vh;/, 'without JavaScript the horizon has no fallback');
  assert.match(modules().join('\n'), /setProperty\('--horizon', [^)]*hero[^)]*getBoundingClientRect\(\)\.bottom/, 'the horizon is not measured from the hero');
});

// --- Jack, 2026-12-09: the dot field fades out at its left and right edges instead of stopping in a hard line ---
test('the dots fade out towards the left and right edges', () => {
  const js = modules().join('\n');
  const visBody = (js.match(/function visible\([^)]*\)\s*\{([\s\S]*?)\n\}/) || [, ''])[1];
  assert.match(visBody, /Math\.min\(px, W \/ dpr - px\) \/ sideFade/, 'the dots do not fade at both sides');
  assert.match(js, /sideFade = Math\.min\(\d+, W \/ dpr \* [\d.]+\)/, 'the side fade has no width');
});

// --- Jack, 2026-12-09: more orange at the bottom of the first screen ---
test('a sunset glow rises from the horizon, away from the notes labels', () => {
  const html = page();
  assert.match(html, /\[data-theme="dark"\] \{[^}]*--glow: radial-gradient\([^;]*at (\d+)% (?:calc\()?var\(--horizon\)/, 'dark mode has no glow on the horizon');
  assert.match(html, /\[data-theme="light"\] \{[^}]*--glow: radial-gradient\([^;]*at (\d+)% (?:calc\()?var\(--horizon\)/, 'light mode has no glow on the horizon');
  const x = +(html.match(/--glow: radial-gradient\([^;]*at (\d+)% (?:calc\()?var\(--horizon\)/) || [, 0])[1];
  assert.ok(x >= 55, 'the glow is centred too far left, behind the notes labels');
});

// --- Jack, 2026-12-09: every colour on the page follows the Dusk palette (purple, orange, near-black) ---
test('the page colours follow the Dusk palette', () => {
  const html = page();
  const old = ['#121211', '#1E1D1B', '#ECE6D8', '#9A958A', '#F0533D', '#F1ECE1', '#E8E2D4', '#141413', '#6B675E', '#E8412C', '#f1ece1', '#121211'];
  const left = old.filter(c => html.includes(c));
  assert.deepEqual(left, [], 'old neutral colours are still on the page: ' + left.join(', '));
  assert.ok(!/--red\b/.test(html), 'the accent is still called red');
  assert.match(html, /\[data-theme="dark"\] \{[^}]*--accent: #F[0-9A-F]{5};/i, 'dark mode has no sunset accent');
});
