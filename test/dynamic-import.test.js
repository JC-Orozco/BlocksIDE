// (b) dynamic import: `await import('...')` must survive the app's real
// editor->blocks->code path (parseCode -> domToWorkspace -> workspaceToCode)
// and the two CDN examples in examples/ must round-trip cleanly. These are
// explicit assertions (not snapshots) so they pin the FEATURE, not the exact
// generator spacing — the golden suite keeps owning spacing.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { roundtrip, normalize } from './helpers/blockly-stack';

const examplesDir = resolve(process.cwd(), 'examples');

describe('dynamic import() through the app pipeline', () => {
  it('round-trips a bare `await import("url")` declarator', () => {
    const src = 'var m = await import("https://cdn.jsdelivr.net/npm/@svgdotjs/svg.js@3.2.12/+esm");\n';
    const { code, blockCount, b2cError, parseError } = roundtrip(src);
    expect(parseError).toBe(null);
    expect(b2cError, 'bi_await + bi_import_dynamic must load without error').toBe(false);
    expect(blockCount).toBe(1);
    expect(normalize(code)).toBe(
      'var m = await import("https://cdn.jsdelivr.net/npm/@svgdotjs/svg.js@3.2.12/+esm")'
    );
  });

  it('regenerates `import(...)` without await as a plain value', () => {
    const { code, b2cError, parseError } = roundtrip('var p = import("./mod.js");\n');
    expect(parseError).toBe(null);
    expect(b2cError).toBe(false);
    expect(normalize(code)).toBe('var p = import("./mod.js")');
  });

  it('composes await with a non-import call (load())', () => {
    const { code, b2cError, parseError } = roundtrip('var x = await load();\n');
    expect(parseError).toBe(null);
    expect(b2cError).toBe(false);
    expect(normalize(code)).toBe('var x = await load()');
  });

  it('examples/svgjs1.js round-trips (SVG.js via dynamic import)', () => {
    const source = readFileSync(resolve(examplesDir, 'svgjs1.js'), 'utf8');
    const { code, blockCount, b2cError, parseError } = roundtrip(source);
    expect(parseError, 'svgjs1.js must parse').toBe(null);
    expect(b2cError, 'svgjs1.js must not report b2c_error').toBe(false);
    expect(blockCount, 'svgjs1.js must produce blocks').toBeGreaterThan(0);
    expect(normalize(code)).toContain('await import("https://cdn.jsdelivr.net/npm/@svgdotjs/svg.js@3.2.12/+esm")');
  });

  it('examples/three1.js round-trips (three.js via dynamic import)', () => {
    const source = readFileSync(resolve(examplesDir, 'three1.js'), 'utf8');
    const { code, blockCount, b2cError, parseError } = roundtrip(source);
    expect(parseError, 'three1.js must parse').toBe(null);
    expect(b2cError, 'three1.js must not report b2c_error').toBe(false);
    expect(blockCount, 'three1.js must produce blocks').toBeGreaterThan(0);
    expect(normalize(code)).toContain('await import("https://cdn.jsdelivr.net/npm/three@0.188.0/+esm")');
  });
});