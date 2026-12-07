# Field manual portfolio: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** jackcurphey.com serves the approved "Field manual" one-page portfolio.

**Architecture:** A single static `index.html` with inline CSS and an inline JavaScript module, served by GitHub Pages from `master` at the root, with no build step. Checks are plain Node tests (`node --test`) that read the HTML as text, so nothing is installed.

**Tech Stack:** HTML, CSS, JavaScript, three.js 0.160.0 via a jsDelivr import map, and Google Fonts (Inter Tight and IBM Plex Mono). Node 26's built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-06-field-manual-design.md`

**Starting point:** the approved mockup at `/private/tmp/claude-501/-Users-jackcurphey/8e945fde-157d-47f9-b5f9-ea106d9c7e49/scratchpad/site-spike/index.html`. If that scratch folder has been cleared, the mockup's full text is in the session transcript.

## Global Constraints

- Real content only. No bio written for Jack, no invented stats, no stand-in projects.
- Nothing is deleted. The 2022 site moves unchanged to `archive/2022/`.
- No new dependencies and no `package.json` at the root.
- Work stays on `feat/field-manual`. Merging to `master` (which makes the site live) and the DNS changes are Jack's to do.
- With "reduce motion" on, nothing animates. Without JavaScript or WebGL, all the text still reads.
- three.js is pinned to `0.160.0`.

## Review Focus

1. **Placeholder text shipping:** the bio or screenshot boxes reaching the live site. The `no placeholders` test fails while either is still there.
2. **No WebGL, or JavaScript blocked:** the Fig. 1 area should show a still line drawing (an inline SVG), not a blank box.
3. **Phone width (375px):** no sideways scrolling, the headline doesn't overflow, and the ⌘K key also works by tap.
4. **Stale test counts:** the page's numbers should match a fresh Tweet Inbox run. Covered by the `counts` test.
5. **Archive links:** `archive/2022/index.html` opens, even though it was already broken in 2022 and nothing new links to it.

---

### Task 1: Move the 2022 site into the archive

**Files:** `git mv` into `archive/2022/` the files `index.html`, `css`, `js`, `moon.jpg`, `space.jpg`, `normal.jpg`, `IMG_4304.jpg`, `package.json`, `package-lock.json` and `node_modules`.

- [ ] Run `git mv` for each of the files above.
- [ ] Run `git status --short | grep -v '^R' | wc -l`. Expected: `0`. Only renames appear, with no deletions.
- [ ] Run `git ls-files archive/2022 | wc -l`. Expected: `1170`, which is 1,161 `node_modules` files plus 9 others.
- [ ] Commit: `chore: move the 2022 site into archive/2022`.

### Task 2: Checks (written first, so they fail)

**Files:** Create `tests/site.test.mjs` and `tests/counts.test.mjs`.

**Interfaces:** Both read `index.html` from the repo root as text. Neither runs a browser.

- [ ] `tests/site.test.mjs`. Each bullet is one test:
  - **page exists:** `index.html` exists at the root.
  - **no placeholders:** the HTML contains neither `class="placeholder"` nor `[` followed by text and `]` inside a text node.
  - **reads without JS:** with every `<script>…</script>` removed, the remaining text contains:
    - `Jack`, `Curphey` and `Field notes`;
    - an `Index` section with a row containing `Tweet Inbox`;
    - an element with `id="note-01"`;
    - `github.com/JackCurphey`.
  - **Fig. 1 still image:** inside the `.fig` element there is an inline `<svg` (the fallback drawing).
  - **links:** every `href` is either `https://…` or `#id`, and each `#id` exists in the page.
  - **three pinned:** the import map points at `three@0.160.0`.
  - **reduce motion:** the CSS contains `prefers-reduced-motion`.
  - **icon:** `favicon.svg` exists, and `index.html` links to it.
- [ ] `tests/counts.test.mjs`:
  - It reads the numbers in the `data-count` attributes for unit tests and browser tests.
  - If the environment variable `TWEET_INBOX` is unset, it **fails** with the message "set TWEET_INBOX=~/tweet-inbox". It never skips.
  - For the unit count, it runs `npx vitest run --reporter=json` in that folder and compares `numPassedTests`. `npx vitest list` miscounts, giving 538 lines against 650 tests.
  - For the browser count, it runs `npx playwright test --list` and compares the number in its last line, `Total: N tests`.
- [ ] Run `node --test tests/site.test.mjs`. Expected: FAIL, because `index.html` is missing after Task 1.
- [ ] Commit: `test: page checks for the field manual site`.

### Task 3: The page

**Files:** Create `index.html` and `favicon.svg`.

- [ ] Copy the mockup into `index.html`. Then make these changes:
  - Delete the comment that marks it as a throwaway mockup.
  - Link `favicon.svg`: a black "JC" in Inter Tight weight 800 on a cream square, written as SVG `<text>`.
  - Add an inline SVG inside `.fig` showing the orbits and planet as fine lines (the fallback drawing). Hide it once WebGL starts, by adding the class `webgl` to `.fig`.
  - Fix the planet's meridian lines so they are true longitude circles through the poles (in the mockup they cross at odd angles).
  - Wrap the WebGL setup in a try/catch, so the fallback stays visible if it fails.
  - Keep both placeholder boxes until Task 5.
- [ ] Run `node --test tests/site.test.mjs`. Expected: every test passes except **no placeholders**.
- [ ] `TWEET_INBOX=~/tweet-inbox node --test tests/counts.test.mjs`. Expected: PASS (650 and 19 on `feat/inbox-in-x`).
- [ ] Check it in a browser at 1440×900 and at 375×812. Confirm each of these:
  - the orbit animation moves, and dragging turns it;
  - ⌘K opens, filters, works with the arrow keys and Enter, closes with Escape, and opens by tapping the key;
  - the counters count up;
  - there's no sideways scroll on a phone;
  - the console shows no errors;
  - with reduced motion emulated, nothing moves.
  
  Save the screenshots to `/tmp/jackcurphey-site/`.
- [ ] Commit: `feat: field manual page`.

### Task 4: Domain file and README

**Files:** Create `CNAME` and `README.md`.

- [ ] Write `CNAME` with the single line `jackcurphey.com`.
- [ ] Write `README.md` covering:
  - what the site is;
  - how to preview it locally (`python3 -m http.server`);
  - how to run the checks;
  - **how to add a project:**
    1. copy the `<article class="note">` block and change its id to `note-0N`;
    2. add an index row with `data-go="#note-0N"`;
    3. add a ⌘K entry;
    4. update the "Notes" count in the hero and the "N entry" label.
  - It also says the 2022 site is in `archive/2022/`.
- [ ] Commit: `chore: domain file and README`.

### Task 5: Jack's content (controller, with Jack)

- [ ] Ask Jack for his one or two lines. Put them in exactly as he wrote them.
- [ ] Get a screenshot of the Tweet Inbox panel open in X, either taken by Jack or taken in his Chrome with his yes. Make sure no other account's private data appears in it. Save it as `img/tweet-inbox-panel.png`, and replace the screenshot placeholder with an `<img>` that has real alt text.
- [ ] Run `node --test tests/`. Expected: every test passes. Then repeat the Task 3 browser check.
- [ ] Commit: `feat: Jack's bio line and Tweet Inbox screenshot`.

### Task 6: Launch (Jack decides)

- [ ] Ask Jack to merge `feat/field-manual` into `master`, or to have me do it.
- [ ] Give Jack the Cloudflare DNS changes:
  - for `jackcurphey.com`: four A records to GitHub Pages' published addresses (check the current list in GitHub's docs first), set to "DNS only" so traffic doesn't go through Cloudflare's proxy;
  - for `www`: a CNAME record pointing to `jackcurphey.github.io`.
  
  The Pages custom domain setting changes to `jackcurphey.com`. That's a repository settings change, so ask Jack first.
- [ ] Once DNS has updated, `curl -sI https://jackcurphey.com/` returns 200 with no Squarespace page, and `https://www.jackcurphey.com/` redirects to it. Then turn on "Enforce HTTPS", which is also a settings change and needs Jack's yes.
