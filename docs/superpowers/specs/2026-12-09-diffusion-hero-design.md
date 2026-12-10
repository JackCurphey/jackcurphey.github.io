# Hero: the name and bio, denoised (design)

Jack, 9 Dec 2026: picked mockup B ("I really like that idea"), and asked for two changes:
the short bio line diffuses too, and the noise reaches the edges of the screen instead of
stopping at a border inside it.

## Intent
Replace the dithered loss-landscape figure with a reverse-diffusion reveal. The name and the
bio start as noise spread over the whole first screen and settle into the real letters over
about 2.5 seconds, the way an image model denoises. Moving the pointer over the text stirs
noise back in locally; it settles again.

## Approach
- One canvas outside the page's centred column: it spans the full window width, from the top
  of the page down to the hero's bottom line (`--horizon`, already measured for the sky).
  It ignores the pointer, so links and text selection work; the pointer is read from the window.
- The heading and bio stay real text (search engines, screen readers, copying). The script
  measures each word's box in the page, draws that word in the same font into a hidden mask,
  and samples it into particles: every 4 px for the name (3 px on phones), every 1 px for the
  bio so its small letters come out crisp once settled.
- Each particle has a far noise point (Gaussian over the whole canvas) and a local jitter.
  Position = letter + (noise point − letter) × σ, with σ following a 2.6 s schedule from 1 to
  0. The pointer raises a per-particle local σ that decays in about half a second.
- Noisy particles are the accent orange; settled ones are the ink colour. Colours follow the
  theme.
- Only while the script runs does the real text turn transparent. Without JavaScript, and
  with reduced motion on, the real text shows and nothing animates.
- Stops drawing while the hero is off screen and when nothing is moving.
- The readout "t = 1000 → 0000" replaces the step/loss readout; caption "Fig. 1 / Reverse diffusion".

## Removed
The loss landscape, balls, light and still SVG drawing, and the tests that described them.

## Decision log
| Decision | Why |
|---|---|
| Canvas spans the window, not the hero column | Jack: the noise stopped at a border that was not the screen edge |
| Bio diffuses too, sampled at 1 px | Jack asked for it; 1 px keeps a 17 px line readable once settled |
| Noise starts spread over the whole screen | Real diffusion starts from noise that has nothing to do with the image; also fills the screen as Jack wanted |
| Real text kept, made transparent only under the script | Readable without JavaScript and for screen readers |
| Reduced motion shows the plain text | No motion for people who ask for none |
| Bio sampled at 2 mask pixels per CSS pixel, not 1 | At 1 px the thin strokes of "n", "l" and "i" dropped out once settled |
| Phones: the hero fills the first screen, labels stay under the bio, 72px above the name | With the landscape gone the phone hero shrank, the horizon rose under the labels and "Source" fell to 3.0:1; at the bottom of a full screen it sat in the glow. Under the bio it passes, and the caption keeps 16px clear of the name |
| The loop stops when the stir wobble is under half a pixel | It kept drawing for about 3 s after the pointer stopped, for movement nobody could see |
| The orange spot of light is gone; the sky itself warms from about 480px above the horizon, through violet, plum and rust (Jack: "bring the beginning of the orange gradient up a bit and stretch it out so that it's a more subtle gradient") | Replaces the radial glow. The warm tones just above the horizon stay dark (rust #6c2c1a) so the grey labels there keep 4.5:1; the bright orange stays on the horizon line itself. Light mode warms to peach the same way |
| No sudden band: the sky changes brightness by at most 0.0006 (relative luminance) per pixel, peaks at a soft rust-orange 140px below the hero line and fades into night over 1200px (Jack: "it seems to fade into that brighter orange very quickly… a smooth transition across the whole page") | The old stops jumped from dark rust to bright orange in 74px and back in 80px. The softer peak also lifts the worst dark-mode contrast from 4.1:1 to 4.8:1 |
| The hidden name and bio can't be highlighted while the dots draw them (Jack) | The dots are the text; highlighting showed a selection box over nothing. Screen readers still read it; without JavaScript it stays selectable |
