// V8 coverage to lines, shared by the Playwright fixture (tests/fixtures.ts, page.coverage) and
// tests/coverage/coverage.mjs (NODE_V8_COVERAGE). Both hand over V8's ScriptCoverage: functions,
// each with ranges whose first is the whole function and the rest its blocks, nested ranges
// after the ranges that hold them. Painting the ranges in that order leaves every character with
// the count of the innermost range around it, which is what "executed" means for that character.
'use strict';

/**
 * Per character: -1 outside every range, 0 never executed, 1 executed.
 * @param {string} source
 * @param {{ranges: {startOffset: number, endOffset: number, count: number}[]}[]} functions
 * @returns {Int8Array}
 */
function paint(source, functions) {
  const state = new Int8Array(source.length).fill(-1);
  for (const fn of functions) {
    for (const r of fn.ranges) {
      const end = Math.min(r.endOffset, source.length);
      state.fill(r.count > 0 ? 1 : 0, Math.max(0, r.startOffset), end);
    }
  }
  return state;
}

/** Two paintings of the same source merged: executed anywhere is executed. */
function merge(into, from) {
  for (let i = 0; i < into.length && i < from.length; i++) if (from[i] > into[i]) into[i] = from[i];
  return into;
}

/**
 * Per character: true where the source is code, false inside a comment. Strings and template
 * literals are code (they are part of the statement that runs); a `//` or `/*` inside one is
 * not a comment. Regex literals are not recognised; a `//` inside one would end the line early,
 * which can only make the gate judge less of that line, never call unrun code run.
 * @param {string} source @returns {Uint8Array}
 */
function codeMask(source) {
  const mask = new Uint8Array(source.length);
  let mode = 'code';
  let quote = '';
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    const n = source[i + 1];
    if (mode === 'line') {
      if (c === '\n') mode = 'code';
      continue;
    }
    if (mode === 'block') {
      if (c === '*' && n === '/') { mode = 'code'; i++; }
      continue;
    }
    if (mode === 'string') {
      mask[i] = 1;
      if (c === '\\') { mask[i + 1] = 1; i++; continue; }
      if (c === quote) mode = 'code';
      continue;
    }
    if (c === '/' && n === '/') { mode = 'line'; i++; continue; }
    if (c === '/' && n === '*') { mode = 'block'; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { mode = 'string'; quote = c; }
    mask[i] = 1;
  }
  return mask;
}

// Characters that execute nothing on their own.
const TRIVIAL = /[\s{}()[\];,]/;

/**
 * The lines (1-based) that hold code: a line holds code when, outside its comments, it has a
 * character other than whitespace and bare punctuation.
 * @param {string} source @returns {Set<number>}
 */
function codeLines(source) {
  const mask = codeMask(source);
  const out = new Set();
  let at = 0;
  source.split('\n').forEach((text, i) => {
    for (let k = 0; k < text.length; k++) {
      if (mask[at + k] && !TRIVIAL.test(text[k])) { out.add(i + 1); break; }
    }
    at += text.length + 1;
  });
  return out;
}

/**
 * The lines (1-based) a painting says ran and the lines it says never ran. A line ran only when
 * every code character on it that V8 measured ran: `if (x) { never(); }` on one line, or a
 * ternary whose other arm never ran, is a line that did not run.
 * @param {string} source @param {Int8Array} state
 * @returns {{covered: number[], uncovered: number[]}}
 */
function lines(source, state) {
  const mask = codeMask(source);
  const covered = [];
  const uncovered = [];
  let at = 0;
  source.split('\n').forEach((text, i) => {
    let seen = false;
    let missed = false;
    for (let k = 0; k < text.length; k++) {
      if (!mask[at + k] || TRIVIAL.test(text[k])) continue;
      const st = state[at + k];
      if (st === -1) continue;
      seen = true;
      if (st === 0) { missed = true; break; }
    }
    if (missed) uncovered.push(i + 1);
    else if (seen) covered.push(i + 1);
    at += text.length + 1;
  });
  return { covered, uncovered };
}

/** A painting as run-length pairs [state, length, state, length, ...], for storage. */
function encode(state) {
  const out = [];
  for (let i = 0; i < state.length;) {
    let j = i;
    while (j < state.length && state[j] === state[i]) j++;
    out.push(state[i], j - i);
    i = j;
  }
  return out;
}

/** The painting `encode` stored; null when it does not span exactly `length` characters. */
function decode(pairs, length) {
  const state = new Int8Array(length);
  let at = 0;
  for (let k = 0; k < pairs.length; k += 2) {
    if (at + pairs[k + 1] > length) return null;
    state.fill(pairs[k], at, at + pairs[k + 1]);
    at += pairs[k + 1];
  }
  return at === length ? state : null;
}

module.exports = { paint, merge, lines, codeLines, codeMask, encode, decode };
