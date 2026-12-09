# Fig. 1 as a dithered landscape

Date: 2026-12-09. Jack approved the interactive mockup ("Yes, build it").

## Intent

Replace the three.js wireframe in the hero with the same loss landscape drawn as
dithered dots (ordered 4×4 dither, one colour), and make it interactive:

- Moving the mouse moves the light. Slopes facing the pointer brighten, and a soft
  glow sits under it. When the pointer leaves, the light eases back to the top left.
- Clicking the dots drops a red ball. It rolls downhill by momentum gradient descent,
  leaving a trail of small squares. Up to six balls can be rolling at once. When
  nobody has clicked, a demo ball keeps running, as it does now.

## Approach

- One plain `<canvas>` with Canvas 2D. three.js and its import map are removed.
- The site's existing `loss()` and `gradient()` stay, so it is the same landscape.
  The domain square [-3, 3]² is fitted into the free part of the hero: right of the
  text on wide screens, the whole figure on phones.
- Heights are cached per cell and recomputed only as the landscape drifts. Shading
  is redrawn up to 30 times a second into one ImageData. Drawing stops while the hero
  is off screen.
- Dots never sit under text. They fade out left of the measured right edge of the
  name and intro line, and are cleared from bands at the top and bottom where the
  captions sit. Balls only drop where dots show, and stop at the edge of the dots.
- No JavaScript: the existing still drawing (the SVG) stays as the fallback.
- Reduced motion: no drift, the light stays put, and a clicked ball jumps straight to
  where it would stop. The frame is redrawn on click, resize and theme change.
- The readout keeps "Step NNN / loss X". The captions say "Move to light · click to
  drop", or "Tap to drop" on touch screens.

## Decision log

| Decision | Why |
| --- | --- |
| Flat 2D dither, not 3D in dots | Jack chose the mockup, which is flat. |
| Remove three.js | It is no longer needed. Jack said yes to building this version knowing it removes three.js. |
| Drag-to-turn, mouse tilt and the base plate with tick marks are removed | There is nothing to turn in 2D. The tick-mark test goes with the plate. |
| Up to six balls instead of one at a time | The mockup Jack tried allowed several. The readout follows the newest ball. |
| Keep the SVG still drawing as the no-JavaScript fallback | An existing test and behaviour. It still shows the wireframe; changing it is out of scope. |
| Colophon "three.js" becomes "Canvas" | The page no longer uses three.js. |
| Dots span the whole hero, not just the right side (Jack, after trying the first build) | Nothing in the hero is clickable apart from the GitHub link, so the landscape can fill it. A soft clear margin is kept round each line of text and each caption, so the text stays readable and his "nothing under text" check still holds. |
| Dot density shows depth: the lower the ground, the denser the dots (Jack) | The first build shaded by slope towards the light, so the densest dots were the lit slopes, not the low points, and settled balls looked like they had stopped to one side. Now depth drives density, and the light only adds a soft glow and a little slope shading. |
| The landscape is placed so both low points sit to the right of the text | Balls settle in the low points, so they rest where they can be seen. |
| Balls can roll behind the text, but fade out while there | A ball heading for a low point shouldn't stop at the edge of the text's clear margin. Fading keeps the text clean. |
| The light stays where the mouse left it, instead of sliding back to its drift (Jack) | The slide back to the top was jarring. Before the mouse first comes over the hero, and on phones, the light still drifts slowly. |
| The "Move to light · click to drop" caption is removed (Jack) | He did not want the instructions on the page. The canvas label still tells screen readers the dots can be clicked, and the clock stays bottom right. |
| Page background becomes "Dusk", a 1980s–90s Japanese airbrush gradient (Jack picked option 2 of 3 mockups, from a saved lusso tweet) | Deep navy sky down the hero, an orange horizon at the hero's bottom line, fading to near-black below. The horizon follows the measured bottom of the hero (`--horizon`, set by script), so it sits on that line on phones too; without JavaScript it falls back to the bottom of the first screen. Light mode gets a pastel version. Text contrast measured at 8:1 or better beside every line of hero text. |
| The dot field fades out towards its left and right sides, at every width (Jack, after the "Every side matches" check failed at 2560 wide) | On screens wider than the page's 1440 maximum, the dots stopped in hard vertical lines against the sky. The fade is the same on both sides: a tenth of the figure's width, at most 160px. Top and bottom still end at the header and hero rules, on purpose. |
| A sunset glow rises from the horizon on the right, so orange shows at the bottom of the first screen (Jack wanted more orange there) | The horizon sits on the hero's bottom line, just below the first screen on desktops. Warming the whole sky earlier would have dropped the grey notes labels under 4.5:1, so the extra orange is an oval glow centred at 66% across and 100px above the horizon, away from the labels. Strength .5 is the most that keeps "03 entries" (below the horizon on phones) at 4.5:1. |
| Every colour on the page follows the Dusk palette (Jack) | Violet-black night instead of neutral black, warm cream text, lavender-grey secondary text, a sunset-orange accent (`--accent`, was `--red`). Light mode: peach cream page, deep indigo text, burnt-orange accent. The light-mode accent now passes 4.5:1, fixing the header "/" that was already below it. |
