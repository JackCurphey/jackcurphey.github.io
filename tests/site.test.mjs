// Page checks for jackcurphey.com. Run: node --test tests/site.test.mjs
// The numbers on the page are checked against the projects themselves in counts.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const draftPath = join(root, 'index.html');
const netPath = join(root, 'net.mjs');
const draft = () => readFileSync(draftPath, 'utf8');
const withoutScripts = html => html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
const textOf = html => withoutScripts(html).replace(/<style\b[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('the page and its network exist', () => {
  assert.ok(existsSync(draftPath), 'index.html is missing');
  assert.ok(existsSync(netPath), 'net.mjs is missing');
  assert.match(draft(), /new Worker\(new URL\('\.\/net\.mjs', import\.meta\.url\)/, 'the page does not load net.mjs');
});

test('reads without JavaScript', () => {
  const html = withoutScripts(draft()), text = textOf(html);
  assert.match(html, /<h1[^>]*>Jack Curphey<\/h1>/, 'the name is not a real heading');
  for (const s of ['Mechanical Engineer learning all things AI using all things AI', 'Agent Inbox', 'Botsmith', 'Wheelhouse'])
    assert.ok(text.includes(s), `missing text: ${s}`);
  const c = (draft().match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
  assert.ok(!/(^|\})\s*h1\s*\{[^}]*(display:\s*none|opacity:\s*0|clip)/.test(c), 'the name is hidden even when the network never runs');
});

test('links are https or point at something on the page', () => {
  const html = draft();
  const hrefs = [...html.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map(m => m[1]);
  assert.ok(hrefs.includes('https://github.com/JackCurphey'), 'no GitHub link');
  assert.ok(hrefs.includes('https://github.com/JackCurphey/botsmith'), 'no Botsmith link');
  for (const h of hrefs) {
    if (h.startsWith('#')) assert.match(html, new RegExp(`id="${h.slice(1)}"`), `in-page link to missing id: ${h}`);
    else assert.match(h, /^https:\/\//, `link is neither https nor #id: ${h}`);
  }
});

test('no placeholders', () => {
  const bracketed = textOf(draft()).match(/\[[^\]]{3,}\]|lorem|todo/i);
  assert.equal(bracketed, null, `placeholder text: ${bracketed?.[0]}`);
});

test('every counter shows its own number, and all six are there', () => {
  const html = draft();
  const sources = [...html.matchAll(/data-count="\d+"[^>]*data-source="([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(sources, ['botsmith-deps', 'botsmith-tests', 'tweet-inbox-browser', 'tweet-inbox-unit', 'wheelhouse-commits', 'wheelhouse-test-files']);
  for (const [, n, shown] of html.matchAll(/data-count="(\d+)"[^>]*>([^<]*)</g)) assert.equal(shown.trim(), n, `counter shows "${shown}", should show ${n}`);
});

test("project wording is Jack's", () => {
  const a = textOf(draft());
  for (const s of [
    'An extra button inside X that saves a tweet to a folder on your computer',
    'A kit for making your own Discord bot.', 'little personal project',
    'A till, workshop and website system for independent bike shops.',
    'Not public yet.', 'Early, v0.1. Open source.', 'In development. Closed source, not released yet.', 'More soon',
  ]) assert.ok(a.includes(s), `the page does not say: ${s}`);
  assert.ok(!/tweet inbox/i.test(a), 'the page says Tweet Inbox; it is Agent Inbox');
});

test('icon', () => {
  assert.ok(existsSync(join(root, 'favicon.svg')), 'favicon.svg is missing');
  assert.match(draft(), /<link[^>]+rel="icon"[^>]+href="favicon\.svg"/);
});

test('nothing private, and Wheelhouse links nowhere', () => {
  const html = draft();
  for (const secret of ['Citrus Lime', 'SumUp', 'Paymentsense', 'North Street', '£', 'claude.ai', 'wheelhouse-epos', '@'])
    assert.ok(!textOf(html).includes(secret) || secret === '@' && !/[\w.]+@[\w.]+/.test(textOf(html)), `private detail on the page: ${secret}`);
  const wh = html.match(/id="wheelhouse"[\s\S]*?<\/article>/);
  assert.ok(wh, 'no Wheelhouse article');
  assert.ok(!/href=/.test(wh[0]), 'the Wheelhouse entry links somewhere, but the project is closed source');
});

test('reduce motion: the name stays plain text and nothing trains', () => {
  const html = draft();
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /if \(!reduce\) startNetwork\(\)/, 'the network starts under reduce motion');
});

test('the readout only shows numbers the network reported', () => {
  const html = draft();
  assert.ok(!/id="step"[^>]*>\s*\d/.test(html), 'a step number is typed into the page');
  assert.ok(!/id="loss"[^>]*>\s*[\d.]/.test(html), 'a loss number is typed into the page');
  assert.ok(!/id="params"[^>]*>\s*[\d,]/.test(html), 'a parameter count is typed into the page');
});

// --- the network is real: it learns a picture it has never seen, and the count of weights is honest ---
const net = async () => import(pathToFileURL(netPath).href);

function bar(W, H) { // a plain target: a filled bar in the middle of an empty field
  const t = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x > W * .3 && x < W * .7 && y > H * .35 && y < H * .65) t[y * W + x] = 1;
  return t;
}

test('training lowers the loss on a picture, a lot', async () => {
  const { createNet, trainStep, evalLoss } = await net();
  const W = 48, H = 24, target = bar(W, H);
  const n = createNet({ seed: 7 });
  const before = evalLoss(n, target, W, H);
  for (let i = 0; i < 400; i++) trainStep(n, target, W, H);
  const after = evalLoss(n, target, W, H);
  assert.ok(Number.isFinite(after), 'the loss is not a number');
  assert.ok(after < before * .25, `loss went from ${before.toFixed(4)} to ${after.toFixed(4)}; expected under a quarter`);
});

test('the same seed gives the same network; a different seed a different one', async () => {
  const { createNet } = await net();
  const a = createNet({ seed: 1 }), b = createNet({ seed: 1 }), c = createNet({ seed: 2 });
  assert.deepEqual(Array.from(a.w.slice(0, 8)), Array.from(b.w.slice(0, 8)));
  assert.notDeepEqual(Array.from(a.w.slice(0, 8)), Array.from(c.w.slice(0, 8)));
});

test('the parameter count is the number of weights that are trained', async () => {
  const { createNet, paramCount } = await net();
  const n = createNet({ seed: 3 });
  assert.equal(paramCount(n), n.w.length, 'the count shown is not the number of trained weights');
  assert.ok(n.w.length > 500 && n.w.length < 100000, `unexpected size: ${n.w.length}`);
});

test('the drawing comes from the network: render gives one value per pixel, between 0 and 1', async () => {
  const { createNet, render } = await net();
  const n = createNet({ seed: 5 }), out = render(n, 20, 10);
  assert.equal(out.length, 200);
  assert.ok(out.every(v => v >= 0 && v <= 1), 'ink values outside 0 to 1');
  assert.ok(new Set(Array.from(out, v => v.toFixed(3))).size > 5, 'an untrained network draws a flat field, so the starting noise is not coming from it');
});

test('the look: the top fades out, the whole page is grainy, and there is no twinkle', () => {
  const css = draft().match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.doesNotMatch(css, /<ellipse/, 'the starburst is still in the ribbon drawing');
  const ribbonLayer = css.match(/\.band::before \{[^}]*\}/g).join(' ');
  assert.match(ribbonLayer, /mask-image: linear-gradient\(.*transparent/, 'the colour at the top should fade out before the top section ends');
  assert.doesNotMatch(css, /^\.band \{[^}]*background: linear-gradient/m, 'the top section itself should sit on the page colour so there is no hard edge');
  const grain = css.match(/body::after \{[^}]*\}/)?.[0] ?? '';
  assert.match(grain, /position: absolute; inset: 0/, 'the grain should cover the whole page and scroll with it, not sit still on the screen');
  assert.match(css, /^body \{[^}]*position: relative/m, 'the grain is sized to the whole page through the body');
  assert.match(grain, /pointer-events: none/, 'the grain must not block clicks');
  assert.match(grain, /z-index: -1/, 'the grain sits under the text, over the background');
  assert.doesNotMatch(css, /^\.band \{[^}]*isolation: isolate/m, 'the top section must not fence its colour off from the grain layer');
  assert.match(grain, /feTurbulence/, 'the grain should be random film-style noise, not a regular dither pattern');
  assert.doesNotMatch(css.match(/\.band::after \{[^}]*\}/g)?.join(' ') ?? '', /feTurbulence/, 'one grain layer for the whole page, not a second one on the top section');
  const colour = css.match(/\.band::after \{[^}]*\}/)?.[0] ?? '';
  assert.match(colour, /inset: 0 0 -\d+% 0/, 'the top colour should run on below the top section, so the two read as one');
  assert.ok((colour.match(/rgba\(0, 0, 0, [\d.]+\) [\d.]+%/g) ?? []).length >= 6, 'the fade should be eased over many steps, not one straight ramp that ends in a line');
  assert.doesNotMatch(css, /^\.band \{[^}]*overflow: hidden/m, 'the top section must not cut its colour off at its bottom edge');
});

test('parallax: the ribbon lags behind the page as it scrolls, and stays still for reduce-motion', () => {
  const html = draft(), css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.match(css.match(/\.band::before \{[^}]*\}/g).join(' '), /var\(--py/, 'the ribbon should be offset by the scroll position');
  const script = html.match(/<script>\s*\/\/ The ribbon of light[\s\S]*?<\/script>/)?.[0] ?? '';
  assert.match(script, /addEventListener\('scroll'/, 'something has to follow the scroll');
  assert.match(script, /setProperty\('--py'/, 'the scroll position has to reach the ribbon');
  assert.ok(script.indexOf('prefers-reduced-motion') < script.indexOf("addEventListener('scroll'"), 'reduce-motion must switch the parallax off before it starts');
});
