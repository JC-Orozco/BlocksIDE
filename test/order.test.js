// Order regressions for the code -> blocks -> code round trip (MIGRATION.md §3.1,
// CHANGELOG "Unreleased"). The pre-Phase-4 bug: js2blocks' walk1 numbered blocks with a
// local counter ("0", "1", ...) that collides with Blockly's own uid space in its
// process-wide registry; on re-parse, blocks were silently re-uided, comments attached
// to foreign blocks, and top-level y stamps went to the wrong XML children — so trailing
// comments could lead the output and repeated parses scrambled order. Fixed by using
// Blockly's genUid ids + monotonic top-level tagging. These tests pin the fixed behavior.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { newHeadlessWorkspace, normalize } from './helpers/blockly-stack';
import { parseCode } from '../src/lib/js2blocks.js';

const tops = (ws) => ws.getTopBlocks(true).map((b) => b.type);

describe('statement order through code -> blocks', () => {
  it('preserves declaration order as workspace top-block order', () => {
    const ws = newHeadlessWorkspace();
    parseCode('// one\nvar a = 1;\nvar b = 2;\nvar c = 3;\n');
    expect(tops(ws)).toEqual(['bi_var', 'bi_var', 'bi_var']);
    const names = ws.getTopBlocks(true).map((b) => b.getFieldValue('var'));
    expect(names).toEqual(['a', 'b', 'c']);
    // Strictly increasing layout positions keep getTopBlocks(true) deterministic.
    const ys = ws.getTopBlocks(true).map((b) => b.getRelativeToSurfaceXY().y);
    expect(ys).toEqual([...ys].sort((x, y) => x - y));
  });

  it('spaces top-level blocks so a live WorkspaceSvg cannot reorder them', () => {
    // Regression for the "SYNC / typing swaps adjacent var statements" report.
    // The bare headless Workspace applies x/y verbatim, so it never reproduced the
    // browser symptom; the real cause was overlapping stamps (10px gap vs ~40-50px
    // block height) letting Blockly's collision re-layout flip position-sort order.
    // Pin the invariant instead: consecutive top-level statements must be spaced by
    // more than any single block's rendered height (>100px), and in source order.
    newHeadlessWorkspace();
    parseCode('var i = 10\nvar b = 20\nfor( let index = 0; (index < 5); index++ ){\n  console1.log(index)\n}\n');
    const ws = window.Blockly.getMainWorkspace();
    const blocks = ws.getTopBlocks(true);
    const names = blocks.map((b) => b.getFieldValue('var'));
    // i first, then b, then the loop (no swap).
    expect(names[0]).toBe('i');
    expect(names[1]).toBe('b');
    expect(blocks[2].type).toBe('bi_for');
    const ys = blocks.map((b) => b.getRelativeToSurfaceXY().y);
    for (let k = 1; k < ys.length; k++) {
      // Gap exceeds the tallest plausible single statement block (~90px incl. an
      // attached value input), so same-x tops can never overlap after load.
      expect(ys[k] - ys[k - 1]).toBeGreaterThan(100);
    }
  });

  it('attaches each comment to the block it precedes', () => {
    const ws = newHeadlessWorkspace();
    parseCode('// first\nvar a = 1;\n// second\nvar b = 2;\n');
    const [va, vb] = ws.getTopBlocks(true);
    expect(va.getCommentText()).toContain('first');
    expect(vb.getCommentText()).toContain('second');
  });

  it('places the file-final trailing comment after every statement', () => {
    const ws = newHeadlessWorkspace();
    parseCode('var a = 1;\nvar b = 2;\n// trailing\n');
    expect(tops(ws)).toEqual(['bi_var', 'bi_var', 'bi_comment']);
    // NB: the emitted marker keeps the source comment's leading space ("//  trailing").
    expect(normalize(window._BIDE.blockly_code)).toMatch(/var a[\s\S]*var b[\s\S]*\/\/\s+trailing/);
  });

  it('keeps order across repeated parses (id-collision regression)', () => {
    // Pre-fix, any parseCode after the first hit stale registry entries with
    // numeric ids and reordered/mis-commented the workspace.
    const ws = newHeadlessWorkspace();
    const src = '// one\nvar a = 1;\nvar b = 2;\n// trail\n';
    parseCode(src);
    const first = window._BIDE.blockly_code;
    parseCode(src);
    expect(window._BIDE.blockly_code).toBe(first);
    parseCode(src);
    expect(window._BIDE.blockly_code).toBe(first);
    expect(tops(ws)).toEqual(['bi_var', 'bi_var', 'bi_comment']);
  });

  it('round trip is idempotent (no space creep on comments)', () => {
    // Regression for TODO "round trip adds a space": previously each
    // code -> blocks -> code pass prefixed comment bodies with one more space.
    const ws = newHeadlessWorkspace();
    const src = '// hello world\nvar a = 1;\n';
    parseCode(src);
    const out1 = window._BIDE.blockly_code;
    expect(out1).toContain('// hello world');
    parseCode(out1);
    expect(window._BIDE.blockly_code).toBe(out1);
    parseCode(window._BIDE.blockly_code);
    expect(window._BIDE.blockly_code).toBe(out1);
  });

  it('nested comments stay stable across passes', () => {
    // Loop/if/while bodies carry their inner block's comment through a second,
    // third pass without change (user report: creep persisted inside loops).
    const ws = newHeadlessWorkspace();
    const src = 'for (var i = 0; i < 10; ++i) {\n  // inner comment\n  var a = i;\n}\n';
    parseCode(src);
    const out1 = window._BIDE.blockly_code;
    expect(out1).toContain('  // inner comment');
    parseCode(out1);
    const out2 = window._BIDE.blockly_code;
    expect(out2).toBe(out1);
    parseCode(out2);
    expect(window._BIDE.blockly_code).toBe(out1);
  });

  it('code_paths1 keeps source order end-to-end', () => {
    // The fixture whose drift motivated the fix: the file-final comment is emitted
    // last, and no comment resurrects after the statement code.
    const ws = newHeadlessWorkspace();
    const src = readFileSync(resolve(process.cwd(), 'test', 'code_paths1.js'), 'utf8');
    parseCode(src);
    const out = normalize(window._BIDE.blockly_code);
    const codeLine = 'var z = a(b.c, e)';
    expect(out.indexOf(codeLine)).toBeGreaterThan(-1);
    expect(out.lastIndexOf('// var z = a(b,e).d;')).toBeGreaterThan(out.indexOf(codeLine));
    expect(out.endsWith('// var z = a(b,e).d;')).toBe(true);
  });
});
