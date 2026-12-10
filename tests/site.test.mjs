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
  assert.match(js, /if \(ctx && !reduce\) start\(\)/, 'the hero animates under reduce motion');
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

// --- Jack: rename Tweet Inbox to Agent Inbox on the page, so it makes sense at a glance ---
test('named Agent Inbox', () => {
  const html = page(), text = textOf(html), js = modules().join('\n');
  assert.ok(!/tweet inbox/i.test(text), 'the page still says Tweet Inbox');
  assert.ok(!/Tweet Inbox/.test(js), 'the ⌘K menu still says Tweet Inbox');
  assert.match(html, /<a href="#note-01">Agent Inbox<\/a>/, 'no Index row for Agent Inbox');
  assert.match(html, /<h3>Agent Inbox\.<br>/, 'note 01 headline is not Agent Inbox');
});

// --- Jack: headline is just his name; bio in his words ---
test('headline is the name only, with Jack\'s bio line', () => {
  const html = page();
  assert.match(html, /<h1[^>]*>Jack<br>Curphey\.<\/h1>/, 'headline is not just the name');
  assert.match(html, /<p class="lede[^"]*">Mechanical Engineer learning all things AI using all things AI<\/p>/, "bio is not Jack's line");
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
  assert.match(html, /html \{ background: var\(--sky\), var\(--paper\);/, 'the page does not paint the sky');
  assert.match(html, /--horizon: 100vh;/, 'without JavaScript the horizon has no fallback');
  assert.match(modules().join('\n'), /setProperty\('--horizon', [^)]*hero[^)]*getBoundingClientRect\(\)\.bottom/, 'the horizon is not measured from the hero');
});

// --- Jack, 2026-12-09: more orange, but not as a spot of light: the orange starts higher and fades in gently over a longer stretch ---
test('the orange starts well above the horizon and fades in gently, with no spot of light', () => {
  const html = page();
  assert.ok(!/--glow/.test(html), 'the spot of orange light is still there');
  for (const theme of ['dark', 'light']) {
    const sky = (html.match(new RegExp(`\\[data-theme="${theme}"\\] \\{[^}]*--sky: linear-gradient\\(([^;]*)\\);`)) || [, ''])[1];
    const above = [...sky.matchAll(/#([0-9a-f]{6}) calc\(var\(--horizon\) - (\d+)px\)/gi)].map(m => ({ c: m[1], up: +m[2] }));
    const warm = above.filter(({ c }) => parseInt(c.slice(0, 2), 16) > parseInt(c.slice(4, 6), 16)); // more red than blue
    assert.ok(warm.some(s => s.up >= 300), `${theme}: the orange does not begin at least 300px above the horizon`);
    assert.ok(above.length >= 4, `${theme}: too few steps above the horizon for a gentle fade`);
  }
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

// --- Jack, 2026-12-09: the hero is mockup B, the name and bio denoised out of noise that fills the screen ---
const diffusion = () => modules().find(m => m.includes('function sigmaFor(') || m.includes('function sigmaAt(')) || '';

test('the dithered landscape figure is gone', () => {
  const html = page();
  assert.ok(!/id="land"|id="still-landscape"|class="fig\b/.test(html), 'the landscape figure is still in the page');
  assert.ok(!/MAX_BALLS|BAYER/.test(modules().join('\n')), 'dithered landscape code is still in the page');
  assert.ok(!/id="how"|Move to light|to drop/.test(page()), 'an old how-to caption is still on the page');
});

test('the name and the bio are drawn as particles that settle out of noise', () => {
  const js = diffusion();
  assert.ok(js, 'no diffusion script with a noise schedule (sigmaAt)');
  assert.match(js, /function gauss\(/, 'the noise is not Gaussian');
  assert.match(js, /querySelector\('h1'\)/, 'the name is not sampled');
  assert.match(js, /querySelector\('\.lede'\)/, 'the bio line is not sampled');
  assert.match(js, /createRange\(\)/, 'words are not measured where the page put them');
  assert.match(js, /fillText\(/, 'the letters are not drawn into a mask');
  assert.match(js, /'Step ' \+[^;]*' \/ loss ' \+/, 'no step and loss readout');
  assert.match(page(), /<span>Gradient descent<\/span>/, 'the caption does not name the figure');
});

test('the noise spans the whole screen, not the centred column', () => {
  const html = page(), c = css(), js = diffusion();
  assert.ok(html.indexOf('<canvas id="noise"') > -1 && html.indexOf('<canvas id="noise"') < html.indexOf('<div class="wrap">'), 'the canvas is inside the centred column');
  assert.match(c, /#noise \{[^}]*position: absolute;[^}]*top: 0;[^}]*left: 0;[^}]*width: 100%;[^}]*height: var\(--horizon\)/, 'the canvas does not cover the window down to the hero line');
  assert.match(c, /#noise \{[^}]*pointer-events: none/, 'the canvas blocks links and text selection');
  assert.match(js, /gauss\(\) \* W/, 'the starting noise is not spread across the width');
  assert.match(js, /gauss\(\) \* H/, 'the starting noise is not spread down the height');
});

test('the real text stays readable without JavaScript and with reduced motion', () => {
  const html = page(), c = css(), js = diffusion();
  assert.match(c, /\.diffusing h1, \.diffusing \.lede \{[^}]*color: transparent/, 'the text is not hidden only while the particles draw it');
  assert.ok(!/(^|\})\s*h1 \{[^}]*color: transparent/.test(c), 'the heading is transparent even without the script');
  assert.match(js, /if \(ctx && !reduce\) start\(\)/, 'reduced motion still animates');
  assert.match(js, /classList\.add\('diffusing'\)/, 'the script does not mark the text as drawn');
  assert.ok(!/<h1 class="reveal"|class="lede reveal"/.test(html), 'the name or bio still slides in, which would misplace the particles');
});

// --- Jack, 2026-12-10: bring back the gradient descent graph; its loss sets how spread out the name's dots are ---
const descentFns = () => {
  const js = diffusion(), grab = name => (js.match(new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}')) || [''])[0];
  return { js, loss: grab('loss'), gradient: grab('gradient'), sigmaFor: grab('sigmaFor') };
};
test('the pointer no longer stirs the name; the descent replaces it', () => {
  const js = diffusion();
  assert.ok(!/(^|[\s;])addEventListener\('pointermove'/m.test(js), 'the window still stirs the name on pointer move');
  assert.ok(!/p\.s \*= decay|STIR/.test(js), 'stirring code is still there');
});
test('Fig. 1 is gradient descent on a loss surface, on a plain canvas in the hero', () => {
  const { js, loss, gradient } = descentFns(), hero = page().match(/<section class="hero">[\s\S]*?<\/section>/)[0];
  assert.match(hero, /<canvas id="descent" aria-label="[^"]+"/, 'no labelled descent canvas in the hero');
  assert.ok(loss && gradient, 'no loss surface or gradient');
  assert.match(js, /BETA \* run\.vx - LR \* gx/, 'the ball does not move by momentum gradient descent');
  assert.match(js, /setLineDash/, 'no dashed trail');
});
test('the noise level follows the loss: spread when high, a little fuzzy in the shallow valley, exact at zero', () => {
  const { loss, sigmaFor } = descentFns();
  assert.ok(sigmaFor, 'no sigmaFor(loss) mapping');
  const f = new Function(loss + '\n' + sigmaFor + '\nreturn { loss, sigmaFor };')();
  let min = Infinity; for (let i = 0; i <= 300; i++) for (let j = 0; j <= 300; j++) min = Math.min(min, f.loss(-3 + i / 50, -3 + j / 50));
  assert.equal(f.sigmaFor(0), 0, 'zero loss does not give an exact name');
  assert.ok(f.sigmaFor(.9) >= .45, 'a fresh start does not spread the name');
  assert.equal(f.sigmaFor(5), 1, 'noise is not capped at 1');
  const shallow = f.sigmaFor(f.loss(-1.24, 1.0) - min);
  assert.ok(shallow > .04 && shallow < .25, `the shallow valley should leave the name a little fuzzy (sigma ${shallow.toFixed(3)})`);
  assert.match(diffusion(), /sigmaFor\(loss\(run\.x, run\.y\) - lossMin\)/, 'the name does not follow the ball\'s loss');
});
test('click to drop the ball, drag to turn; the first run ends in the deepest valley; nothing restarts on its own', () => {
  const { js } = descentFns();
  assert.match(js, /descent\.addEventListener\('pointerup'[\s\S]*dropAt\(/, 'a click does not drop the ball');
  assert.match(js, /descent\.addEventListener\('pointermove'/, 'dragging does not turn the surface');
  assert.match(js, /function firstStart\(/, 'the first run is not chosen to reach the deepest valley');
  assert.ok(!/hold|newRun\(\)\s*;?\s*\}?\s*$/m.test(js.match(/function frame[\s\S]*?\n\}/)?.[0] || ''), 'a settled ball restarts on its own');
});
test('reduced motion: the figure shows the finished descent and the name stays plain text', () => {
  const { js } = descentFns();
  assert.match(js, /if \(reduce\) while \(!run\.done\) step\(\)/, 'reduced motion still animates the descent');
});

test('drawing stops while the hero is off screen or nothing moves', () => {
  const js = diffusion();
  assert.match(js, /IntersectionObserver/, 'it keeps drawing when nobody can see it');
  assert.match(js, /if \(!moving\)/, 'it keeps drawing once everything has settled');
});

test('the text is measured again when the font loads and on resize; colours follow the theme', () => {
  const js = diffusion();
  assert.match(js, /fonts\??\.ready[^;]*build/, 'not re-measured once the headline font has loaded');
  assert.match(js, /addEventListener\('resize'[^;]*build/, 'not re-measured on resize');
  assert.match(js, /themechange/, 'colours do not follow the theme');
  assert.match(js, /cssVar\('--accent'\)/, 'noise is not in the accent colour');
});


// --- Jack, 2026-12-09: the name and bio are drawn by the dots, so the hidden text under them can't be highlighted ---
test('the hidden name and bio cannot be highlighted while the dots draw them', () => {
  const c = css();
  assert.match(c, /\.diffusing h1, \.diffusing \.lede \{[^}]*user-select: none/, 'the hidden text can still be highlighted');
  assert.match(c, /\.diffusing h1, \.diffusing \.lede \{[^}]*-webkit-user-select: none/, 'Safari can still highlight the hidden text');
  assert.match(c, /\.diffusing h1, \.diffusing \.lede \{[^}]*cursor: default/, 'the text cursor still shows over the dots');
});

// --- Jack, 2026-12-09: the sky jumped into bright orange just below the first screen; it should change smoothly down the whole page ---
test('the sky changes brightness gradually, with no sudden band', () => {
  const html = page();
  const lum = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  for (const theme of ['dark', 'light']) {
    const sky = (html.match(new RegExp(`\\[data-theme="${theme}"\\] \\{[^}]*--sky: linear-gradient\\(([^;]*)\\);`)) || [, ''])[1];
    const stops = [...sky.matchAll(/#([0-9a-f]{6}) calc\(var\(--horizon\) ([+-]) (\d+)px\)/gi)].map(m => ({ c: m[1], y: (m[2] === '-' ? -1 : 1) * +m[3] }));
    assert.ok(stops.length >= 6, `${theme}: not enough sky stops to read`);
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i], slope = Math.abs(lum(b.c) - lum(a.c)) / (b.y - a.y);
      assert.ok(slope <= .0006, `${theme}: brightness jumps between #${a.c} and #${b.c} (${a.y} to ${b.y}px from the horizon)`);
    }
    assert.ok(stops.at(-1).y >= 900, `${theme}: the sky reaches its final colour too soon below the horizon`);
  }
});
