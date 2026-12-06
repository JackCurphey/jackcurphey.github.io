// Checks the test counts on the page against the Tweet Inbox repo.
// Run: TWEET_INBOX=~/tweet-inbox node --test tests/counts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = readFileSync(join(root, 'index.html'), 'utf8');
const repo = process.env.TWEET_INBOX;

function pageCount(label) {
  const m = page.match(new RegExp(`${label}</span>\\s*<div[^>]*data-count="(\\d+)"`));
  assert.ok(m, `no data-count after the "${label}" label`);
  return Number(m[1]);
}

test('counts', { timeout: 600_000 }, () => {
  assert.ok(repo, 'set TWEET_INBOX=~/tweet-inbox');
  const run = (args) => execFileSync('npx', args, { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  const out = join(mkdtempSync(join(tmpdir(), 'jc-counts-')), 'vitest.json');
  run(['vitest', 'run', '--reporter=json', `--outputFile=${out}`]);
  const unit = JSON.parse(readFileSync(out, 'utf8')).numPassedTests;
  const listed = run(['playwright', 'test', '--list']).trim().split('\n').pop().match(/Total: (\d+) tests?/);
  assert.ok(listed, 'could not read the Playwright test total');
  assert.equal(pageCount('Unit tests'), unit, 'unit test count on the page is stale');
  assert.equal(pageCount('Browser tests'), Number(listed[1]), 'browser test count on the page is stale');
});
