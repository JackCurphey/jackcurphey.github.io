// Checks the test counts on the page against the Tweet Inbox repo.
// Run: TWEET_INBOX=~/tweet-inbox BOTSMITH=~/Claude/botsmith WHEELHOUSE=~/wheelhouse-epos node --test tests/counts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = readFileSync(join(root, 'index.html'), 'utf8');

function pageCount(source) {
  const m = page.match(new RegExp(`data-count="(\\d+)"[^>]*data-source="${source}"|data-source="${source}"[^>]*data-count="(\\d+)"`));
  assert.ok(m, `no counter with data-source="${source}"`);
  return Number(m[1] ?? m[2]);
}

test('Tweet Inbox counts', { timeout: 600_000 }, () => {
  const repo = process.env.TWEET_INBOX;
  assert.ok(repo, 'set TWEET_INBOX=~/tweet-inbox');
  const run = (args) => execFileSync('npx', args, { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  const out = join(mkdtempSync(join(tmpdir(), 'jc-counts-')), 'vitest.json');
  run(['vitest', 'run', '--reporter=json', `--outputFile=${out}`]);
  const unit = JSON.parse(readFileSync(out, 'utf8')).numPassedTests;
  const listed = run(['playwright', 'test', '--list']).trim().split('\n').pop().match(/Total: (\d+) tests?/);
  assert.ok(listed, 'could not read the Playwright test total');
  assert.equal(pageCount('tweet-inbox-unit'), unit, 'Tweet Inbox unit test count on the page is stale');
  assert.equal(pageCount('tweet-inbox-browser'), Number(listed[1]), 'Tweet Inbox browser test count on the page is stale');
});

test('Botsmith counts', { timeout: 300_000 }, () => {
  const repo = process.env.BOTSMITH;
  assert.ok(repo, 'set BOTSMITH=~/Claude/botsmith');
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT; // otherwise the inner run reports to this runner instead of printing
  const tap = execFileSync('node', ['--test', '--test-reporter=tap'], { cwd: repo, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  const pass = Number(tap.match(/^# pass (\d+)/m)[1]), fail = Number(tap.match(/^# fail (\d+)/m)[1]);
  assert.equal(fail, 0, 'Botsmith has failing tests');
  assert.equal(pageCount('botsmith-tests'), pass, 'Botsmith test count on the page is stale');
  const deps = Object.keys(JSON.parse(readFileSync(join(repo, 'package.json'), 'utf8')).dependencies ?? {}).length;
  assert.equal(pageCount('botsmith-deps'), deps, 'Botsmith dependency count on the page is stale');
});

// Wheelhouse is closed source and grows daily, so the page shows round-down floors ("7900+");
// this fails only if a floor is ever higher than the real number.
test('Wheelhouse floors', () => {
  const repo = process.env.WHEELHOUSE;
  assert.ok(repo, 'set WHEELHOUSE=~/wheelhouse-epos');
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const commits = Number(git('rev-list', '--count', 'main'));
  const testFiles = git('ls-tree', '-r', 'main', '--name-only').split('\n').filter(f => /^tests\/.*\.(test\.js|spec\.ts)$/.test(f)).length;
  assert.ok(pageCount('wheelhouse-commits') <= commits, `page says ${pageCount('wheelhouse-commits')}+ commits, repo has ${commits}`);
  assert.ok(pageCount('wheelhouse-test-files') <= testFiles, `page says ${pageCount('wheelhouse-test-files')}+ test files, repo has ${testFiles}`);
});
