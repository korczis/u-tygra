// New code is tested (rule project.new-code-tested): every line a change adds or modifies in the
// site's code must have run under the tests, or carry a written reason why it cannot.
//
//   static/**/*.{js,mjs,cjs}   the Playwright suite's coverage in real Chromium (tests/fixtures.ts,
//                              E2E_COVERAGE=<dir>: one JSON per test, merged here); vendored
//                              bundles under static/js/vendor/ are not judged
//   scripts/**/*.{mjs,cjs}     Node's own coverage of their runs (NODE_V8_COVERAGE=<dir>)
//   templates/**, static/**    inline <script> blocks of .html files: no reading can map them to
//                              their template lines, so every changed code line needs a reason
//                              (or, better, a move into static/js where the tests measure it)
//
// The change is the diff from the merge base of HEAD and COVERAGE_BASE. CI sets COVERAGE_BASE to
// the revision production serves (revision.txt), so a red push is judged again by the next one
// rather than shipped by it; for a pull request, the target's head. Under CI a base that is
// missing, all zeros or unknown is refused. Locally, without COVERAGE_BASE: the merge base with
// origin/main, or HEAD when the working tree holds the change, else HEAD's first parent.
//
// A line that cannot run under the tests says why, on itself or alone on the line above:
//   // untested: <reason naming the spec that checks it some other way, tests/<name>.spec.ts>
// or a block of at most 40 lines between `// untested-begin: <reason>` and `// untested-end`.
// A reason that names no existing spec is refused; every exemption is listed in every run.
//
//   node tests/coverage/coverage.mjs --browser <dir> [--node <dir>]
//   node tests/coverage/coverage.mjs --no-browser   browser scripts left to the full gate
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// COVERAGE_ROOT judges another repository with this script (its own test runs it on a fixture).
const ROOT = process.env.COVERAGE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
const v8lines = require('./v8lines.cjs');

const VENDORED = /^static\/js\/vendor\//;
const JUDGED = [
  { kind: 'browser', test: (f) => /^static\/.+\.(m?js|cjs)$/.test(f) && !VENDORED.test(f) },
  { kind: 'node', test: (f) => /^scripts\/.+\.(m?js|cjs)$/.test(f) },
  { kind: 'inline', test: (f) => /^(templates|static)\/.+\.html$/.test(f) },
];
const PATHS = ['static', 'scripts', 'templates'];
const BLOCK_MAX = 40;
const SPEC = /tests\/[\w./-]+\.(?:spec\.ts|test\.mjs)/;

function git(args, quiet = false) {
  try {
    return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', quiet ? 'ignore' : 'inherit'],
    });
  } catch (e) {
    return null;
  }
}

function fail(message) {
  console.error(`coverage: ${message}`);
  process.exit(1);
}

/** The commit the change is measured from. */
export function base() {
  const env = process.env.COVERAGE_BASE;
  const head = (git(['rev-parse', 'HEAD'], true) || '').trim();
  if (env !== undefined && env !== '') {
    if (/^0+$/.test(env)) fail(`COVERAGE_BASE is all zeros (${env}): nothing to measure from`);
    if (git(['cat-file', '-e', `${env}^{commit}`], true) === null) {
      fail(`COVERAGE_BASE ${env} is not a commit here (a shallow clone, or rewritten history)`);
    }
    const mb = (git(['merge-base', env, 'HEAD'], true) || '').trim();
    if (!mb) fail(`COVERAGE_BASE ${env} shares no history with HEAD`);
    return mb;
  }
  if (process.env.CI) fail('COVERAGE_BASE is required under CI; no fallback is judged there');
  const mb = (git(['merge-base', 'origin/main', 'HEAD'], true) || '').trim();
  if (mb && mb !== head) return mb;
  const dirty = (git(['status', '--porcelain', '--', ...PATHS], true) || '').trim();
  if (mb && dirty) return head;
  const parent = (git(['rev-parse', 'HEAD^1'], true) || '').trim();
  return parent || null;
}

/** File -> the line numbers (1-based, in the working tree) the change adds or modifies. */
export function changedLines(from) {
  const out = new Map();
  const diff = git(['diff', '-U0', '--no-color', '--no-ext-diff', '--no-renames', '--text',
    '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/', from, '--', ...PATHS]);
  // A diff git could not make is no reading, never "nothing changed".
  if (diff === null) throw new Error(`git diff from ${from} failed`);
  let file = null;
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ "')) throw new Error(`a path git still quotes: ${line}`);
    const f = /^\+\+\+ b\/(.+)$/.exec(line);
    if (f) { file = f[1]; continue; }
    if (line.startsWith('+++ /dev/null')) { file = null; continue; }
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (h && file) {
      const start = Number(h[1]);
      const n = h[2] === undefined ? 1 : Number(h[2]);
      const set = out.get(file) || new Set();
      for (let i = 0; i < n; i++) set.add(start + i);
      out.set(file, set);
    }
  }
  const untracked = git(['ls-files', '--others', '--exclude-standard', '--', ...PATHS]) || '';
  for (const file of untracked.split('\n').filter(Boolean)) {
    const n = readFileSync(join(ROOT, file), 'utf8').split('\n').length;
    out.set(file, new Set(Array.from({ length: n }, (_, i) => i + 1)));
  }
  return out;
}

/** Line -> its exemption's reason, from the markers in the source; markers that are refused. */
export function exemptions(source, root = ROOT) {
  // The marker is the line's trailing comment; one quoted in prose (between backticks) is not.
  const marker = /(?:^|[\s;{}(),])\/\/\s*untested(-begin|-end)?(?::\s*([^`]+?))?\s*$/;
  const lines = source.split('\n');
  const exempt = new Map();
  const bad = [];
  const valid = (reason) => {
    const m = SPEC.exec(reason || '');
    return !!m && existsSync(join(root, m[0]));
  };
  let block = null;
  let blockStart = 0;
  lines.forEach((text, i) => {
    const m = marker.exec(text);
    const n = i + 1;
    if (m && m[1] === '-end') {
      if (block === null) bad.push(`${n}: an untested-end without a begin`);
      else if (n - blockStart - 1 > BLOCK_MAX) {
        bad.push(`${blockStart}: an untested block longer than ${BLOCK_MAX} lines`);
      }
      block = null;
      return;
    }
    if (m && m[1] === '-begin') {
      if (!valid(m[2])) bad.push(`${n}: an untested-begin whose reason names no existing spec`);
      block = (m[2] || '').trim();
      blockStart = n;
      return;
    }
    if (block !== null) { exempt.set(n, block); return; }
    if (m) {
      if (!valid(m[2])) {
        bad.push(`${n}: an untested marker whose reason names no existing spec`);
        return;
      }
      exempt.set(n, m[2].trim());
      // A marker alone on its line covers the next line.
      if (text.trim().startsWith('//')) exempt.set(n + 1, m[2].trim());
    }
  });
  if (block !== null) bad.push(`${lines.length}: an untested block left open`);
  return { exempt, bad };
}

// A <script> runs JavaScript when it has no type or a JavaScript one; ld+json and other data
// blocks are not code.
const JS_TYPE = /^(?:|module|text\/javascript|application\/javascript|text\/ecmascript)$/i;

function runsJavaScript(attributes) {
  const t = /\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attributes);
  return JS_TYPE.test(t ? (t[1] ?? t[2] ?? t[3]).trim() : '');
}

/** The code lines inside the inline (no src) JavaScript <script> blocks of an HTML file. */
export function inlineScriptLines(source) {
  const lines = source.split('\n');
  const out = new Set();
  let open = -1;
  lines.forEach((text, i) => {
    if (open < 0) {
      const m = /<script\b([^>]*)>/i.exec(text);
      const inline = m && !/\bsrc\s*=/i.test(m[1]) && runsJavaScript(m[1]);
      if (inline && !/<\/script>/i.test(text.slice(m.index))) open = i;
      return;
    }
    if (/<\/script>/i.test(text)) {
      const body = lines.slice(open + 1, i).join('\n');
      for (const n of v8lines.codeLines(body)) out.add(open + 1 + n);
      open = -1;
    }
  });
  return out;
}

/**
 * File -> { covered, uncovered } from every test's painting merged character by character: a
 * character any test ran is run, so two tests that each took one branch of a line cover it.
 * A painting of a different length than the file on disk is no reading of this file.
 */
export function browserCoverage(dir, root = ROOT) {
  const merged = new Map();
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    const data = JSON.parse(readFileSync(join(dir, name), 'utf8'));
    for (const [file, reading] of Object.entries(data)) {
      if (!existsSync(join(root, file))) continue;
      const source = readFileSync(join(root, file), 'utf8');
      const state = v8lines.decode(reading.state || [], source.length);
      if (!state || reading.length !== source.length) continue;
      const was = merged.get(file);
      merged.set(file, { source, state: was ? v8lines.merge(was.state, state) : state });
    }
  }
  const out = new Map();
  for (const [file, { source, state }] of merged) out.set(file, v8lines.lines(source, state));
  return out;
}

/** File -> { covered, uncovered } from Node's own coverage files. */
function nodeCoverage(dir) {
  const out = new Map();
  if (!dir || !existsSync(dir)) return out;
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    let data;
    try { data = JSON.parse(readFileSync(join(dir, name), 'utf8')); } catch (e) { continue; }
    for (const entry of data.result || []) {
      if (!entry.url || !entry.url.startsWith('file://')) continue;
      const file = relative(ROOT, fileURLToPath(entry.url));
      if (!JUDGED[1].test(file)) continue;
      const source = readFileSync(join(ROOT, file), 'utf8');
      const state = v8lines.paint(source, entry.functions);
      const was = out.get(file);
      out.set(file, was ? v8lines.merge(was, state) : state);
    }
  }
  const lines = new Map();
  for (const [file, state] of out) {
    lines.set(file, v8lines.lines(readFileSync(join(ROOT, file), 'utf8'), state));
  }
  return lines;
}

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : '';
}

function main() {
  const from = base();
  if (!from) fail('no base to measure the change from (no origin/main, no parent)');
  const noBrowser = process.argv.includes('--no-browser');
  const browserDir = arg('--browser');
  const browser = browserDir && existsSync(browserDir) ? browserCoverage(browserDir) : null;
  const node = nodeCoverage(arg('--node'));
  const changed = changedLines(from);
  const missing = [];
  const listed = [];
  const unread = [];
  const skipped = new Set();
  let judged = 0;
  let total = 0;
  for (const [file, set] of [...changed].sort()) {
    const kind = (JUDGED.find((j) => j.test(file)) || {}).kind;
    if (!kind || !existsSync(join(ROOT, file))) continue;
    const source = readFileSync(join(ROOT, file), 'utf8');
    const text = source.split('\n');
    const { exempt, bad } = exemptions(source);
    for (const b of bad) missing.push(`${file}:${b}`);
    let uncovered;
    if (kind === 'inline') {
      // No reading maps an inline script to its template: every changed code line is unread.
      uncovered = inlineScriptLines(source);
    } else {
      if (kind === 'browser' && noBrowser) { skipped.add(file); continue; }
      if (kind === 'browser' && !browser) { unread.push('browser (--browser <dir>)'); continue; }
      const lines = kind === 'browser' ? browser.get(file) : node.get(file);
      // A script no test loaded is wholly unread: every changed code line is uncovered.
      uncovered = lines ? new Set(lines.uncovered) : v8lines.codeLines(source);
    }
    for (const n of set) {
      if (kind !== 'inline' || uncovered.has(n)) total += 1;
      if (!uncovered.has(n)) continue;
      judged += 1;
      if (exempt.has(n)) listed.push(`${file}:${n}: untested: ${exempt.get(n)}`);
      else {
        const code = text[n - 1].trim().slice(0, 90);
        missing.push(`${file}:${n}: never ran under the tests: ${code}`);
      }
    }
  }
  for (const u of [...new Set(unread)]) missing.push(`no coverage reading for ${u}`);
  for (const f of skipped) console.log(`skipped ${f}: no browser reading (--no-browser)`);
  for (const l of listed) console.log(`exempt  ${l}`);
  for (const m of missing) console.error(`missing ${m}`);
  console.log(`coverage: ${total} changed line(s) since ${from.slice(0, 12)}, ` +
    `${judged} not run by the tests: ${listed.length} exempt with a reason, ` +
    `${missing.length} problem(s)`);
  process.exit(missing.length ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
