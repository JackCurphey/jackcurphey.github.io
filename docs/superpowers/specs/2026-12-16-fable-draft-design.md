# A fresh design, as a draft to compare: short design

Status: Jack chose this design on 2026-12-16 ("Keep going with draft"). It is the page on
branch `feat/fable-draft`; it goes live only when that branch is merged. It began as a draft
beside the old page, which is why parts below say "draft".
He said he isn't perfectly happy with the current site, doesn't know what he wants
changed, and asked Claude (Fable) to "give it a try" with free rein on the look:
"cool but classy", to do with AI and machine learning. Size: a small project.

## Intent

Give Jack a second, clearly different design to react to. The live page
(`index.html`) and its checks stay exactly as they are until he picks.

## The idea

The top of the page is a real neural network, not an animation. On each visit it
starts from random weights and learns to draw "Jack Curphey": it is given a position
and predicts how much ink belongs there. The step count and loss shown are the real
ones from that run. Everything below it is quiet.

## Goals

1. `drafts/fable/index.html`, with the network in `drafts/fable/net.mjs`.
2. Same content as the live page: Jack's bio line, the three projects, their facts
   and links. Nothing added, nothing invented.
3. The name, bio and projects read without JavaScript, and when the network can't
   run. With "reduce motion" on, the name is plain text and nothing trains.
4. Training stops by itself, and pauses while the top of the page is off screen.

## Non-goals

- Replacing `index.html`, or changing its checks.
- New projects (tiny-llm and the others). What goes on the site is Jack's call.
- The ⌘K menu, the light and dark switch. Left out to keep the draft to one idea.

## Anti-goals

- A number on screen that the network didn't produce.
- A network that is really a canned animation.

## Approaches considered

1. **A network that learns the name (picked).** Real machine learning in front of
   the reader, and nothing on screen is made up. Costs: it needs tuning to be sharp,
   and it uses the visitor's processor for a few seconds.
2. Attention lines between the words of the bio. Dropped: the weights would have to
   be invented.
3. Projects laid out as points on a map of meaning. Dropped: the positions would
   have to be invented.

## Look

- One dark blue band at the top holding the network's drawing; the rest is pale
  paper with dark blue text. One theme.
- Bricolage Grotesque for the name and headings, Newsreader for reading text.
- No cards, no numbered labels, no small capital labels.

## Done when

`node --test tests/draft.test.mjs` passes, the live page's `tests/site.test.mjs`
still passes untouched, and Jack's three design checks have been run on the built
draft at 375, 1024, 1440, 1920 and 2560 wide.

## Decision log

- 2026-12-16: draft lives beside the live page, not over it, so the two can be
  compared and nothing is lost if Jack prefers the current one.
- 2026-12-16: content kept identical to the live page (Jack's call to change it).
- 2026-12-16: the first network (fixed sine and cosine features into a plain network)
  was ragged after 3,000 steps and took 24 seconds. Replaced with learned features on
  four coarse-to-fine grids plus two small layers: readable in about a second, finished
  in about 12 seconds on Jack's Mac. 22,025 weights on a wide screen, against a
  30,000-pixel picture, so it still has to compress.
- 2026-12-16: the loss shown is cross-entropy less the amount no drawing could remove
  (edge pixels are part ink), so it reaches 0 for an exact drawing. Same training signal.
- 2026-12-16: training is paced by the clock and stops at 2,400 steps.

## Checked against this spec, 2026-12-16

- Goal 1 (draft and network files): met.
- Goal 2 (same content as the live page): met; a check compares the numbers and
  wording with `index.html`. Left out on purpose: the Botsmith settings excerpt, the
  three line drawings (now three joined dots with the same labels), the ⌘K menu, the
  light and dark switch, the colophon.
- Goal 3 (reads without JavaScript, reduce motion): met in the checks and measured in a
  browser with the plain heading at 375, 1024, 1440, 1920 and 2560 wide. Not tried in a
  browser with JavaScript actually switched off.
- Goal 4 (stops by itself, pauses off screen): stopping seen in the browser; the
  off-screen pause is in the code but was not measured.
- Not checked: Safari and Firefox, or a real phone.

## After Jack chose the draft, 2026-12-16

- The draft moved to `index.html` and `net.mjs` at the top of the repo. The field manual
  page and its checks moved, unchanged, to `archive/2026-12-field-manual/`.
- `tests/draft.test.mjs` became `tests/site.test.mjs`. The checks that compared the draft
  with the old page were replaced by fixed wording checks; the numbers are still checked
  against the projects by `tests/counts.test.mjs`.
- Checked in a browser after the move: with scripts blocked the name, bio and projects
  show as plain text; training stops while the top is scrolled off screen (step held at
  384 for two seconds) and carries on when it is back; the design sweep at 375, 1024,
  1440, 1920 and 2560 wide flagged nothing; `counts.test.mjs` passed against the three
  project folders. Still not checked: Safari, Firefox, a real phone.

## Restyle after Kyle Anthony Miller's posters, 2026-12-16

Jack: "I like what the page does, but I also want it to look cool / modern", with the
poster set he saved from Kyle Anthony Miller as inspiration, plus Claude's own take.
This replaces the "Look" section above. What the page does is unchanged.

- Taken from the posters: graph-paper ground, one hot orange, heavy tight sans lettering,
  corner brackets around the main figure, a dimension line with a tagged measurement,
  dashed orange guide lines with + marks, small monospace capitals for spec labels.
- Claude's own take: the network draws the name as a field of dots, and each dot's size
  is the network's answer for that spot, so the halftone shows how sure it is. The
  dimension tag carries a real measurement, the size of the picture the network learns
  from. No defence wording, no invented codes or serial numbers.
- Type: Geist for everything, Geist Mono for labels. Newsreader and Bricolage dropped.
- The dark blue band is gone; the top sits on the same paper as the rest.
- Sweep at 375, 1024, 1440, 1920 and 2560 found three problems at 375 (dimension tag too
  wide, part labels too close, footer lines too close). Fixed, then 375 and 1440 re-run
  clean. 1024, 1920 and 2560 were clean before those fixes and not re-run after.

## Five looks to choose from, 2026-12-16

Jack: the drawing look "doesn't seem quite perfect"; he asked for about five themes to
choose from, using the other design tweets in his inbox as a mood board.
`mockups/themes/index.html` is a throwaway copy of the page with a switcher (bar at the
bottom, or keys 1 to 5). Same words, same network; each look gives the network different
lettering to learn. The real `index.html` is unchanged apart from a one-line `[hidden]` fix.

1. Drawing: the current look (Kyle Anthony Miller's posters).
2. Arena: grainy colour bands, hard edge onto pale paper, navy serif (Nakano's tour poster).
3. Dot matrix: near-black, rounded panels, white pills, dot numerals (Inspora's dither interface).
4. Orb: pale and airy with one soft grainy sphere (MONABLIZ's sleeves, the airbrush covers).
5. Blocks: typewriter capitals on stepped colour blocks, square pixels (Sam's year in review).

Checked at 375 and 1440 wide per look. Not checked at 1024, 1920, 2560.
The mockup folder is deleted once Jack picks.

6. Dark orb (added 2026-12-16, Jack: "I like the orb but can we try it with a dark mode kind of theme?"): the Orb look on near-black with a deeper, glowing sphere and white dots. Checked at 375 and 1440 wide.

Orb interaction (2026-12-16, Jack: "some kind of interaction with the orb as you move the mouse"): the sphere leans toward the pointer, its highlight follows, its colours turn up to 50 degrees. Off under reduce-motion; nothing on touch screens yet.

7. Flow (added 2026-12-16, after a landing page screenshot Jack sent and said he really likes): near-black and grainy, one ribbon of purple, pink and orange behind a centred column, the readout in a glass panel, a row of project links at the foot of the top screen (hidden on phones). The ribbon shifts with the pointer. Checked at 375 and 1440 wide.

8. Flow, airbrush (added 2026-12-16, Jack: "I like this a lot... coloring themes from this. I like the 80s/90s airbrush look", with the airbrush book cover from his inbox): the Flow layout in indigo and cyan with a white-hot ribbon, a starburst glint and one orange. Read as "this" = Flow; Claude's interpretation. Checked at 375 and 1440 wide.

## Chosen look: Flow in airbrush colours, 2026-12-16

Jack: "This colouring works", then "yes, make it the real page". `index.html` is now look 8
alone; the mockup folder is deleted, and the Drawing look's brackets and dimension tag are
removed from the page. Still true from the original spec: same words, same counters, same
network, plain heading without scripts.

- Fixed on the way: in the mockup the ribbon never moved with the pointer (the movement
  values were set on the wrong element, and only the values had been checked). It now
  moves; checked by reading the ribbon's own computed position at rest and with the
  pointer at two corners.
- Jack, mid-swap: the bright white line stopped short at the glint; it now runs the full
  length of the ribbon.
- Sweep at 375, 1024, 1440, 1920, 2560 clean before the white-line change; 375 and 1440
  re-run clean after it. Tests: site 14/14, counts 3/3.
- Not checked: Safari, Firefox, a real phone, reduce-motion, the page with scripts blocked
  in the new look.

## Fade, dither, no twinkle, 2026-12-16

Jack, after the page went live: the top "abruptly transitions to the purple background"; fade it instead, add "a small dither effect to the whole page", and "get rid of the twinkle".

- The colour and grain at the top are masked to fade out over the last quarter of the top section, which now sits on the page colour.
- The ribbon is anchored 75% down its layer so it sits at the same height at every width (found when the fade dimmed it at 1920 and 2560).
- Dither: an 8 by 8 ordered pattern at double size, fixed over the whole page, soft-light at 30%.
- The starburst is removed from the ribbon drawing.
- Tests 15/15 (new check watched failing first). Sweep clean at 375, 1024, 1440, 1920, 2560.

Grain instead of dither (2026-12-16, Jack: "maybe instead of a dither effect I mean grainy", pointing at the landing-page image in the tweet he saved from Leon Lin): the ordered dither and the top-only grain are replaced by one layer of random grey noise over the whole page, overlay blend at 42%. Sweep clean at 375 and 1440; 1024, 1920, 2560 not re-run for this change. Tests 15/15, check changed first and watched failing.

Grain attached to the page (2026-12-16, Jack: "make the grain look follow the page so that it doesn't look just like a filter on top"): the grain layer is positioned over the whole document, not fixed to the screen, so it scrolls with the content. Measured: grain layer height equals page height at 375 and 1440 wide. Tests 15/15, check changed first and watched failing.

Grain under the text (2026-12-16, Jack: "Grain under text"): the grain layer moves below the content (z-index -1), above the page colour and ribbon. The top section no longer isolates its layers, so one grain layer covers both. Sweep clean at 375, 1024, 1440, 1920, 2560; ribbon still moves with the pointer; tests 15/15.

## Scroll parallax, 2026-12-16

Jack: "add a small parallax so the background moves slightly different from the foreground".

- The ribbon slides down inside its layer at a quarter of the scroll speed, so it moves slower than the text. The offset stops growing once the top section has scrolled away.
- The fade and the grain do not move; the ribbon fades out as it reaches the fade.
- Off under reduce-motion (same early return as the pointer drift).
- First version throttled with requestAnimationFrame; changed to set the value straight from the scroll event after a stale reading. The stale reading turned out to be the hidden preview pane running at 2 frames a second, but the simpler version stays.
- Tests 16/16 (new check watched failing first). Sweep clean at 375, 1440, 2560 with the first version; handler values checked at 1440 after the change.

## One section, no line, 2026-12-16

Jack, with a screenshot: "there is still a pretty distinct line where the fade stops", smooth it or extend the top so it "all looks like one section".

- Cause: the colour and ribbon shared one layer that the top section cut off at its bottom edge, and the fade was one straight ramp. When the pointer pushed the layer down, the cut landed on colour that had not fully faded.
- The colour is now its own layer. It runs on for another 90% of the top section height below it and fades on a long S-shaped ramp, so it reaches behind the Projects heading and the first project.
- The ribbon keeps its own layer and fades sooner, on the same kind of ramp. The top section no longer cuts either layer off vertically (sideways only).
- Tests 16/16 (check changed first and watched failing). Sweep clean at 375, 1024, 1440, 1920, 2560. Checked by eye at 1440 with the pointer low and the page scrolled, the case that drew the line.
