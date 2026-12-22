// Golden fixtures (MIGRATION.md Â§5.2): every test/code_*.js and test/fix/*
// program is pushed through the app's real editor->blocks->code path
// (parseCode -> Blockly.Xml.domToWorkspace -> JavaScript.workspaceToCode) and
// the whitespace-normalized output is snapshotted.
//
// These snapshots were captured on the Phase-1 stack (node-blockly's 2017
// bundle) BEFORE any Blockly changes. The Phase-2 port (MIGRATION.md Â§5) must
// reproduce them; drift is the signal to investigate (test/README.md) â€” never
// "fix" a fixture to match new output.
//
// Regenerate deliberately with:  pnpm vitest run -u test/golden.test.js
// (review the .snap diff line by line; in CI, new or changed snapshots fail
// instead of being written).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { roundtrip, normalize } from './helpers/blockly-stack';

// Vitest runs with cwd = the repo root (pnpm guarantees this for scripts), so
// fixtures resolve from process.cwd() rather than import.meta.url.
const testDir = resolve(process.cwd(), 'test');

const FIXTURES = [
  'code1_a.js',
  'code1_d.js',
  'code1_e.js',
  'code_arrays1.js',
  'code_class1.js',
  'code_export1.js',
  'code_functions1.js',
  'code_generator1.js',
  'code_if1.js',
  'code_import1.js',
  'code_loops1.js',
  'code_maps1.js',
  'code_math1.js',
  'code_paths1.js',
  'code_switch1.js',
  'code_try1.js',
];

describe('golden fixtures', () => {
  for (const name of FIXTURES) {
    it(`${name} round-trips to the committed snapshot`, () => {
      const source = readFileSync(resolve(testDir, name), 'utf8');
      const { code, blockCount, b2cError, parseError } = roundtrip(source);
      expect(parseError, `parseCode must not throw on ${name}`).toBe(null);
      expect(b2cError, `parseCode must not report b2c_error on ${name}`).toBe(false);
      // MIGRATION Â§7.2: blocks must actually appear â€” fails if the
      // domToWorkspace argument order is swapped in Phase 2.
      expect(blockCount, `blocks must appear for ${name}`).toBeGreaterThan(0);
      // Phase 4 note (relevant to every fixture, not a special case): two
      // source fixes changed committed outputs - (1) walk1's numeric-id
      // collision fix restores SOURCE order, so code_paths1's file-final
      // comment now emits last instead of leading; (2) scrub_ trims leading
      // whitespace off comment bodies, making round trips idempotent (the old
      // "// " + raw-body emission added one space per pass: "// x" ->
      // "//  x" -> ...). Snapshots were regenerated deliberately after both
      // fixes. Regenerate only via: pnpm vitest run -u test/golden.test.js
      // and review the diff line by line (test/README.md).
      expect(normalize(code)).toMatchSnapshot();
    });
  }
});

describe('golden fixtures: test/fix/', () => {
  it('fix2.js round-trips to the committed snapshot', () => {
    const source = readFileSync(resolve(testDir, 'fix', 'fix2.js'), 'utf8');
    const { code, blockCount, b2cError, parseError } = roundtrip(source);
    expect(parseError).toBe(null);
    expect(b2cError).toBe(false);
    expect(blockCount).toBeGreaterThan(0);
    expect(normalize(code)).toMatchSnapshot();
  });

  it('fix1.js is characterized as a known parseCode failure (Phase-1 stack)', () => {
    // fix1.js re-declares `var a` after `function a` and indexes a call
    // result; walk1 throws before any block loads and parseCode's catch then
    // dereferences an empty topBlocks_ (js2blocks.js:1584), so parseCode
    // throws out of its own error path. This is characterized, not snapshotted:
    // if the Phase-2 port changes this behavior â€” fixes it or fails
    // differently â€” this test fails on purpose. Investigate per test/README.md,
    // then update this case deliberately.
    const source = readFileSync(resolve(testDir, 'fix', 'fix1.js'), 'utf8');
    const { b2cError, parseError } = roundtrip(source);
    expect(b2cError, 'fix1.js must still fail parseCode (or the port changed behavior â€” investigate)').toBe(true);
    expect(parseError, "parseCode's error path must still throw on fix1.js").toBeTruthy();
  });
});
