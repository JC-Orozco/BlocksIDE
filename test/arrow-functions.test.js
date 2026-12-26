// Concise-body arrow functions (e.g. `var f = () => true`) must convert to an
// anonymous function whose chain returns the body expression, the same as the
// block-body form `() => { return true; }`.
//
// Regression guard for the parser bug where a concise body was dispatched as
// "ScopeExpression" -> funcs.Literal, which appended a VALUE block into the
// function's `chain` STATEMENT input; Blockly rejected that with
// "Attempt to connect incompatible types." and parseCode set b2c_error. The fix
// (js2blocks.js funcs.Function) routes a concise body through
// funcs.ReturnStatement so it is wrapped in a bi_return statement block.
import { describe, it, expect } from 'vitest';
import { roundtrip, normalize } from './helpers/blockly-stack';

describe('concise-body arrow functions', () => {
  it('var f = () => true becomes a function that returns true', () => {
    const { code, blockCount, b2cError, parseError } = roundtrip(
      'var f = () => true'
    );
    expect(parseError).toBe(null);
    expect(b2cError).toBe(false);
    expect(blockCount).toBe(1);
    expect(normalize(code)).toBe('var f = function (){\n  return true\n}');
  });

  it('concise body with a parameter returns the expression', () => {
    const { code, blockCount, b2cError, parseError } = roundtrip(
      'var g = (a) => a + 1'
    );
    expect(parseError).toBe(null);
    expect(b2cError).toBe(false);
    expect(blockCount).toBe(1);
    expect(normalize(code)).toBe('var g = function (a){\n  return (a + 1)\n}');
  });

  it('single-parameter arrow without parentheses works', () => {
    const { code, blockCount, b2cError, parseError } = roundtrip(
      'var h = x => x * 2'
    );
    expect(parseError).toBe(null);
    expect(b2cError).toBe(false);
    expect(blockCount).toBe(1);
    expect(normalize(code)).toBe('var h = function (x){\n  return (x * 2)\n}');
  });

  it('block-body arrow still works (no regression)', () => {
    const { code, blockCount, b2cError, parseError } = roundtrip(
      'var x = () => {return true}'
    );
    expect(parseError).toBe(null);
    expect(b2cError).toBe(false);
    expect(blockCount).toBe(1);
    expect(normalize(code)).toBe('var x = function (){\n  return true\n}');
  });
});