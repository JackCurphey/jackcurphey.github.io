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
