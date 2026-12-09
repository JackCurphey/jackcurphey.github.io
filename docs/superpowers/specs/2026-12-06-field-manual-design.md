# jackcurphey.com "Field manual" portfolio: short design

Status: approved by Jack 2026-12-06 ("I approve the design"), with old files moved to an archive folder. Size: a small project.

## Intent

Jack wants jackcurphey.com to be a portfolio that people in the tech industry look at: "a bit of a flex of the things that I've done." He gave free rein on the look, drawn from the design tweets in his Tweet Inbox. For now the only project is Tweet Inbox, plus a link to his GitHub. The site has to look striking with one project and grow one project at a time.

Jack picked the "Field manual" direction, and he approved the clickable mockup ("Looks good, go on"). The mockup is at `/private/tmp/claude-501/-Users-jackcurphey/8e945fde-157d-47f9-b5f9-ea106d9c7e49/scratchpad/site-spike/index.html`; it gets copied into this repo as the starting point.

## Goals

1. **One page** at jackcurphey.com in the Field manual style, matching the approved mockup. It has these parts, in order:
   - **Label row:** "JC / FIELD NOTES", the volume and date, and a ⌘K key.
   - **Hero:** the two-tone headline (Jack / Curphey. / Field notes.), with Jack's own one or two lines underneath.
   - **Fig. 1:** the fine-line three.js orbit drawing (replaced on 2026-12-09 by a dithered landscape; see `2026-12-09-dithered-hero-design.md`). It moves, can be dragged, and follows the mouse slightly.
   - **Index table:** 01 Tweet Inbox, and an empty 02 row.
   - **Field Note 01 poster:** headline, flow diagram, notes, stack, test counts, and a real screenshot.
   - **Footer:** a GitHub pill button and the colophon.
2. **A ⌘K command menu** that opens with Cmd-K or Ctrl-K, or by clicking the key. It filters as you type and works with the arrow keys, Enter and Escape.
3. **Real content only.**
   - Every fact on the page has a source: the Tweet Inbox repo and Jack's own words.
   - The test counts are typed into the page, and a check compares them with a fresh run of the Tweet Inbox tests, so they can't go stale unnoticed.
   - **The bio line and screenshot block launch.** The site doesn't go live while either placeholder box is still showing.
4. **Adding a project is easy.** A new field note is one copied block plus one index row. The steps are written in `README.md`.
5. **jackcurphey.com serves the site** from GitHub Pages, replacing the Squarespace "Coming Soon" page.

## Non-goals

- No blog, contact form, analytics or dark mode.
- No other projects until Jack names them.

## Anti-goals

- **Anything invented:** a bio written for Jack, made-up stats, or stand-in projects.
- **Generic AI-portfolio look:** dark gradient, glass cards, emoji.
- **A page that's broken or empty without JavaScript or WebGL** (the three.js graphics layer). The text, index and note must all read fine. Only Fig. 1 needs WebGL; without it, it shows a still line drawing.
- **Motion that ignores "reduce motion".** With that system setting on, the page doesn't animate.

## Constraints

- Hosting is GitHub Pages, serving from `master` at the root, with no build step. Today that is the "legacy" build type.
- The domain is registered with Squarespace, with DNS on Cloudflare. Jack makes the DNS changes, and I tell him exactly which records.
- Free fonts only: Inter Tight and IBM Plex Mono.
- three.js is pinned to version 0.160.0 and loaded through an import map from jsDelivr (a public file host).
- Work stays on branches. The merge to `master`, which makes the site live, is Jack's decision.

## Approaches

1. **Field manual (chosen by Jack).** Cream paper, ink, one red accent, poster-style project notes, and a line-drawn orbit. It's unlike the usual developer portfolio, and every new project is simply the next note.
2. **Dusk.** Near-black, with a glowing colour shape, grain and frosted glass. It's flashier, but it's the look most developer portfolios already have. Not chosen.
3. **Plain black and white (Vercel style).** Clean, but it reads as a template. Dropped.

For the build, plain HTML, CSS and JavaScript with no build tool was my call. The old page broke precisely because it was written for a build tool that was never set up.

## Calls I made (for Jack to check)

1. **Old files are moved, not deleted (Jack: "I just don't want the rest of the files deleted. If we can just store them somewhere else for now").** Everything from the 2022 site moves, unchanged, into `archive/2022/` in this repo: `index.html`, `css/`, `js/`, the images (`moon.jpg`, `space.jpg`, `normal.jpg`, `IMG_4304.jpg`), `package.json`, `package-lock.json` and `node_modules/`. The new page then takes the root `index.html`, with its own small "JC" icon.
2. **Fonts come from Google Fonts by link,** not stored in the repo. It's simpler, but each visitor's browser contacts Google.
3. **Checks without new tools.** Small automated checks use Node's built-in test runner, so nothing is installed. They confirm:
   - no placeholder text is left;
   - every link points somewhere real;
   - the page reads fully without JavaScript;
   - the test counts match the Tweet Inbox repo.

   The look and motion I check by hand in a browser, at phone and desktop widths.
4. **Domain:** the site is served at `jackcurphey.com`, and `www` redirects to it. The `remove-custom-domain` branch gets left unmerged, because it does the opposite.
5. **No design-list entries added.** Your yes to the mockup isn't a yes to adding ideas to `~/.claude/jack/design-references.md`. If you want the ideas used here on that list, say so and I'll add them.

## What I need from you before launch

- One or two lines about yourself, in your own words.
- A screenshot of the Tweet Inbox panel inside X. I can take it with your Chrome if you like.
- Ten minutes in Cloudflare at the end, to change two DNS records.
