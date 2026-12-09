# jackcurphey.com

Jack Curphey's portfolio: one static page in a "field manual" style. It's served by
GitHub Pages from `master`, with no build step. The design is in
`docs/superpowers/specs/2026-12-06-field-manual-design.md`.

The 2022 site is kept, unchanged, in `archive/2022/`.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Checks

```bash
node --test tests/site.test.mjs
TWEET_INBOX=~/tweet-inbox node --test tests/counts.test.mjs
```

- `site.test.mjs` checks four things: that no placeholder text is left, that every
  link works, that the page reads without JavaScript, and that Fig. 1 is the dithered
  landscape, with no three.js.
  It stays red while a placeholder box is on the page, and that's deliberate.
- `counts.test.mjs` runs the Agent Inbox tests (still in the `~/tweet-inbox` folder) and checks that the numbers on the
  page match them. It fails if `TWEET_INBOX` isn't set.

## Adding a project

Each project is a "field note". To add note 0N:

1. In `index.html`, copy the whole `<article class="note" id="note-01">` block,
   paste it below, and change the id to `note-0N`. Then change the "Field Note
   01 / 01" labels (and update the "/ 0N" total on the earlier notes).
2. In the Index table, turn the empty row into the project:
   `<tr class="link" data-go="#note-0N">`, with its number, name, kind and year.
   Then add a new empty row below it for the next one.
3. In the `cmds` list in the script near the bottom, add a
   `{ label: 'Field Note 0N — Name', … }` entry.
4. Update the "Notes" number in the hero and the "N entries" label above the Index.
5. Every fact on the note needs a real source. Run the checks.
