# Hero: gradient descent drives the name's noise (design)

Jack, 10 Dec 2026: drop the chrome idea. "Can we add back the gradient descent interactive
graph that we had earlier? As the loss gets closer to zero … the more accurate my name is,
but if the loss is quite high, then all the little dots in my name are all spread out."
This replaces stirring the name with the pointer.

## Intent
Bring back Fig. 1's loss landscape (the wireframe surface with a ball rolling down it by
gradient descent, last seen in 325e6a4) and couple it to the diffusion name: the ball's
current loss sets the name's noise level. High loss, the dots are spread across the screen;
as the ball descends, they gather; at zero loss the name is sharp.

## Approach
- Same surface and descent as 325e6a4, at twice its pace (a step every 35 ms, so the name is sharp within about 8 s): a made-up loss with a deep valley, a shallower one,
  a hill and ripples; momentum gradient descent; a dashed trail; a drop line to a ticked base
  plate. Drawn on a plain 2D canvas with a small projection, not three.js (the page dropped
  three.js on 9 Dec and a test keeps it out).
- Desktop: the figure fills the right side of the first screen, beside the name. Phones: it
  fills the empty sky under the labels.
- Noise level σ = (loss ÷ 1.4)^1.6, capped at 1. A start (loss 0.9 to 2.4) spreads the name
  (σ about 0.5 to 1). The shallow valley (loss 0.35) leaves it a little fuzzy (σ ≈ 0.11):
  a local minimum is visibly not the answer. The deep valley (loss 0) makes it exact. The
  name follows σ with a short ease, so a new drop scatters it smoothly.
- First load: the ball starts somewhere high that rolls into the deep valley, so the name
  assembles fully. It then stays put; nothing restarts on its own.
- Click the surface to drop the ball there (one at a time); drag sideways to turn it.
  No how-to caption (Jack removed those on 7 Dec); the cursor shows a crosshair over the
  surface.
- Caption "Fig. 1 / Gradient descent"; readout "Step 042 / loss 0.312" at the bottom,
  on phones too.
- Reduced motion: the name stays as plain text; the figure shows the finished descent and a
  click shows the finished new path at once.
- Stops drawing when nothing moves or the hero is off screen.

## Done when
All tests pass (new ones seen failing first); every text line passes AA at 375, 1024, 1440,
1920 and 2560 in light and dark; the figure clears the text at every size; screenshots shown.

## Decision log
| Decision | Why |
|---|---|
| Plain canvas instead of three.js | Keeps the 9 Dec decision and test; one less download. |
| No auto-restart after the ball settles | A loop would scatter the name every few seconds; the name should be readable unless a visitor drops the ball. |
| Shallow valley leaves the name a little fuzzy | Follows Jack's rule (accuracy follows loss) and shows what a local minimum means. |
| A step every 35 ms, not 70 | At 70 ms the first run took up to 18 s, and the name stayed fuzzy that long. Runs now settle in 2.8 to 9.1 s (median 3.3 s), measured with the page's own functions. |
| A dot = letter + small wander × σ + far noise × σ² | With σ alone, the shallow valley scattered the name past reading. Now a little loss blurs the name and a lot scatters it. Checked: at loss 0.351 the name is fuzzy but readable; the small bio smears. |
| Slide to the true lowest point after the grid search | The grid missed it slightly, and the readout ended at "loss -0.002". |
| The figure stops growing past about 1440 wide | It sits in the page's centred column, as the name does. |
