# jackcurphey.com

Jack Curphey's portfolio: one static page, served by GitHub Pages from `master`, with
no build step. The name at the top is drawn, as a field of dots, by a small neural network (`net.mjs`)
that trains in the visitor's browser on each visit. The design is in
`docs/superpowers/specs/2026-12-16-fable-draft-design.md`.

Older versions are kept, unchanged, in `archive/`: the 2022 site in `archive/2022/`,
and the "field manual" page of December 2026, with its checks, in
`archive/2026-12-field-manual/`.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from the folder shows the
name as plain text, because a browser won't start the network from a `file:` address.

## Checks

```bash
node --test tests/site.test.mjs
TWEET_INBOX=~/tweet-inbox BOTSMITH=<botsmith folder> WHEELHOUSE=<wheelhouse folder> node --test tests/counts.test.mjs
```

- `site.test.mjs` checks the page (it reads without JavaScript, every link works, nothing
  private, no number typed into the network's readout) and the network itself (training
  really lowers the loss, and the parameter count is the number of trained weights).
- `counts.test.mjs` runs the projects' own tests and checks that the numbers on the page
  match them. It fails if the three folders aren't set.

## Adding a project

1. In `index.html`, copy a whole `<article id="...">` block, paste it below the last one,
   and give it a new id.
2. Fill in the name, the kind and year, the description, the three parts, and the
   `<dl>` rows.
3. Every fact needs a real source. A number that can go stale gets `data-count` and
   `data-source`, and a matching check in `tests/counts.test.mjs`.
4. Run the checks.

## Trying network settings

Add these to the address while previewing: `?steps=`, `?seconds=`, `?levels=4,8,16,32`,
`?hidden=`, `?seed=`. They only change that one page load.
