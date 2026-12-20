// Phase 3 characterization (MIGRATION.md §6.1): acorn 8 parses modern syntax
// that the old acorn 5 + dynamic-import wrapper could not. Top-level await and
// duplicate top-level function declarations are covered by golden fixtures /
// fix1; these cases pin raw-parse acceptance of newer grammar. NOTE: several
// constructs (optional chaining, private fields) PARSE but have no block
// mapping in js2blocks' walker — those surface as b2c_error, which is honest
// existing behavior pinned here so a future walker upgrade notices.
import { describe, it, expect } from 'vitest';
import * as acorn from 'acorn';
import { roundtrip } from './helpers/blockly-stack';

const parseOpts = {
  sourceType: 'module',
  ecmaVersion: 'latest',
  allowAwaitOutsideFunction: true,
};

describe('acorn 8 parser', () => {
  it('accepts optional chaining and nullish coalescing', () => {
    expect(() => acorn.parse('var v = a?.b ?? c;', parseOpts)).not.toThrow();
  });

  it('accepts class private fields and methods', () => {
    expect(() =>
      acorn.parse('class A {\n  #s = 1;\n  get s() { return this.#s; }\n}', parseOpts)
    ).not.toThrow();
  });

  it('accepts async generators and spread properties', () => {
    expect(() =>
      acorn.parse('async function* g(){ yield* [1,2]; }\nvar o = {...a, ...b};', parseOpts)
    ).not.toThrow();
  });
});

describe('modern syntax through the app pipeline', () => {
  it('parses top-level await into blocks', () => {
    const { blockCount, b2cError, parseError } = roundtrip('const x = await load();\n');
    expect(parseError).toBe(null);
    expect(b2cError).toBe(false);
    expect(blockCount).toBeGreaterThan(0);
  });

  it('optional chaining: walker throws today (b2c path)', () => {
    // Pins current behavior honestly: acorn 8 parses `a?.b ?? c`, but the
    // inlined walk-based converter has no handler for ChainExpression /
    // optional MemberExpression, and parseCode's catch block itself throws on
    // the partially-built workspace (same shape as the fix1.js case). When the
    // walker gains support, flip this to expect a clean round-trip.
    const { b2cError, parseError } = roundtrip('var v = a?.b ?? c;\n');
    expect(parseError).toBeTruthy();
    expect(b2cError).toBe(true);
  });
});
