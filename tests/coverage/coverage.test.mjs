// The gate refuses what it exists to refuse (rule project.new-code-tested): each case here is a
// hole an adversarial review of 2026-11-30 reproduced, run against a throwaway repository.
// Run: npm run test:gate
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { browserCoverage, exemptions, inlineScriptLines } from './coverage.mjs';

const require = createRequire(import.meta.url);
const v8lines = require('./v8lines.cjs');
const GATE = join(dirname(fileURLToPath(import.meta.url)), 'coverage.mjs');

/** A painting where every character ran except the given substrings. */
function painted(source, ...unrun) {
  const state = new Int8Array(source.length).fill(1);
  for (const u of unrun) {
    const i = source.indexOf(u);
    state.fill(0, i, i + u.length);
  }
  return state;
}

test('a line with a branch that never ran is not covered', () => {
  const src = 'if (process.env.NEVER) { exit(3); }\nx = NEVER ? JSON.parse("{") : ok;\n';
  const { uncovered } = v8lines.lines(src, painted(src, 'exit(3);', 'JSON.parse("{")'));
  assert.deepEqual(uncovered, [1, 2]);
});

test('code after a leading block comment is judged; comment lines are not', () => {
  const src = '/* x */ evil();\n/**\n * doc\n */\n// note\n{ }\n';
  assert.deepEqual([...v8lines.codeLines(src)], [1]);
});

test('a // inside a string is not a comment', () => {
  const src = 'const u = "https://x"; run();\n';
  const { uncovered } = v8lines.lines(src, painted(src, 'run();'));
  assert.deepEqual(uncovered, [1]);
});

test('an exemption must name an existing spec, and blocks are capped', () => {
  const root = mkdtempSync(join(tmpdir(), 'gate-'));
  mkdirSync(join(root, 'tests'));
  writeFileSync(join(root, 'tests', 'pwa.spec.ts'), '');
  const ok = exemptions('a(); // untested: checked by tests/pwa.spec.ts\n', root);
  assert.equal(ok.bad.length, 0);
  assert.equal(ok.exempt.get(1), 'checked by tests/pwa.spec.ts');
  assert.equal(exemptions('a(); // untested: .\n', root).bad.length, 1);
  assert.equal(exemptions('a(); // untested: tests/none.spec.ts\n', root).bad.length, 1);
  const long = ['// untested-begin: tests/pwa.spec.ts', ...Array(41).fill('a();'),
    '// untested-end'].join('\n');
  assert.equal(exemptions(long, root).bad.length, 1);
});

test('inline scripts are judged, external ones are not', () => {
  const html = [
    '<script src="/js/app.js"></script>',
    '<script>',
    '  // comment',
    '  var a = 1;',
    '</script>',
    '<p>text</p>',
  ].join('\n');
  assert.deepEqual([...inlineScriptLines(html)], [4]);
});

function repo() {
  const dir = mkdtempSync(join(tmpdir(), 'gate-repo-'));
  const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' });
  git('init', '-q');
  git('config', 'user.email', 'gate@example.invalid');
  git('config', 'user.name', 'gate');
  mkdirSync(join(dir, 'static', 'js', 'lib'), { recursive: true });
  writeFileSync(join(dir, 'static', 'js', 'a.js'), 'a();\n');
  git('add', '-A');
  git('commit', '-qm', 'base');
  return { dir, git };
}

function gate(dir, env) {
  const reading = mkdtempSync(join(tmpdir(), 'gate-reading-'));
  return spawnSync('node', [GATE, '--browser', reading], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, COVERAGE_ROOT: dir, CI: '', ...env },
  });
}

test('under CI a missing, zero or unknown base is refused, never replaced by HEAD^1', () => {
  const { dir } = repo();
  assert.equal(gate(dir, { CI: 'true', COVERAGE_BASE: '' }).status, 1);
  assert.equal(gate(dir, { COVERAGE_BASE: '0000000000000000000000000000000000000000' }).status, 1);
  assert.equal(gate(dir, { COVERAGE_BASE: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef' }).status, 1);
});

test('files in subfolders, .mjs and non-ASCII names are judged', () => {
  const { dir, git } = repo();
  const from = git('rev-parse', 'HEAD').trim();
  writeFileSync(join(dir, 'static', 'js', 'lib', 'pivní.mjs'), 'export const x = run();\n');
  git('add', '-A');
  git('commit', '-qm', 'new');
  const r = gate(dir, { COVERAGE_BASE: from });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /static\/js\/lib\/pivní\.mjs:1: never ran/);
});

test('a file git would call binary is still judged', () => {
  const { dir, git } = repo();
  const from = git('rev-parse', 'HEAD').trim();
  writeFileSync(join(dir, '.gitattributes'), 'static/js/b.js -diff\n');
  writeFileSync(join(dir, 'static', 'js', 'b.js'), 'b();\n');
  git('add', '-A');
  git('commit', '-qm', 'binary');
  const r = gate(dir, { COVERAGE_BASE: from });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /static\/js\/b\.js:1: never ran/);
});

test('a red commit is judged again by the next push, which measures from production', () => {
  const { dir, git } = repo();
  const deployed = git('rev-parse', 'HEAD').trim();
  writeFileSync(join(dir, 'static', 'js', 'a.js'), 'a();\nuntested();\n');
  git('commit', '-qam', 'red');
  writeFileSync(join(dir, 'README.md'), 'docs\n');
  git('add', '-A');
  git('commit', '-qm', 'docs only');
  const r = gate(dir, { CI: 'true', COVERAGE_BASE: deployed });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /static\/js\/a\.js:2: never ran/);
});

test('two tests that each ran one branch of a line cover it together', () => {
  const root = mkdtempSync(join(tmpdir(), 'gate-merge-'));
  const src = 'if (x) a(); else b();\n';
  mkdirSync(join(root, 'static', 'js'), { recursive: true });
  writeFileSync(join(root, 'static', 'js', 'm.js'), src);
  const dir = mkdtempSync(join(tmpdir(), 'gate-reading-'));
  const write = (name, unrun) => writeFileSync(join(dir, name), JSON.stringify({
    'static/js/m.js': { length: src.length, state: v8lines.encode(painted(src, unrun)) },
  }));
  write('one.json', 'b();');
  assert.deepEqual(browserCoverage(dir, root).get('static/js/m.js').uncovered, [1]);
  write('two.json', 'a();');
  assert.deepEqual(browserCoverage(dir, root).get('static/js/m.js').uncovered, []);
});

test('ld+json and other data blocks are not judged as code', () => {
  const html = [
    '<script type="application/ld+json">',
    '{ "@type": "DefinedTerm" }',
    '</script>',
    '<script type="module">',
    '  run();',
    '</script>',
  ].join('\n');
  assert.deepEqual([...inlineScriptLines(html)], [5]);
});
