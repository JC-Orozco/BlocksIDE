import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Phase 1 (MIGRATION.md §4): CRA -> Vite.
// base is the GitHub-Pages site root (/BlocksIDE/): the Pages source is
// the GitHub Actions artifact (.github/workflows/pages.yml), whose
// contents are served at the site root, so assets resolve under
// /BlocksIDE/. outDir keeps the build/ folder name (gitignored; CI
// builds it from source on every push to master).
// The `test` block is consumed by Vitest (Vitest extends the Vite config).
//
// The file is .mjs (not the .js MIGRATION.md sketches) because Vite 8's
// native config loader warns about ESM syntax in a .js file loaded as CJS;
// .mjs is the format Vite itself recommends and Vitest reads it identically.
export default defineConfig({
  base: '/BlocksIDE/',
  plugins: [react()],
  build: {
    outDir: 'build',
    // The bundle is ~1.8 MB (mostly Blockly, which must stay a single mutable
    // namespace and is deliberately not code-split), so the default 500 kB
    // chunk-size warning is expected, cosmetic noise. Raise the limit to keep
    // the build quiet; revisit if the bundle grows past this.
    chunkSizeWarningLimit: 2000,
    // src/blockly.js reads `core.default` off the `blockly/core` namespace.
    // The `require` condition in resolve.conditions above routes that import
    // to the CJS entry, whose module.exports IS the single mutable Blockly
    // namespace — so the access is correct at runtime. Rolldown's static
    // export check, however, inspects the ESM entry (blockly.mjs), which has
    // no `default` export, and emits a false-positive IMPORT_IS_UNDEFINED on
    // that load-bearing access. Suppress just that warning; every other
    // warning still flows through to the default handler.
    rolldownOptions: {
      onwarn(warning, defaultHandler) {
        if (warning.code === 'IMPORT_IS_UNDEFINED') return;
        defaultHandler(warning);
      },
    },
  },
  server: { port: 3000 },
  resolve: {
    // Drop the legacy `jsnext:main`/`jsnext` fields from Vite's default
    // resolution order (['browser', 'module', 'jsnext:main', 'jsnext', 'main']).
    // acorn@4 (a dep of acorn-dynamic-import, used by js2blocks.js) ships a
    // broken ESM dist at its jsnext:main: it re-exports names it only assigns
    // as bare globals (parse_dammit = parse, ...), which is invalid strict
    // ESM and fails the build. The old webpack 2 build never saw this because
    // its default mainFields were ['browser', 'main'] -> the CJS dist.
    // Keeping 'module' preserves modern ESM-first resolution (e.g.
    // react-split-pane); only the dead legacy fields go away.
    mainFields: ['browser', 'module', 'main'],
    // Phase 2 browser QA: blockly's package exports route "import" to
    // blockly.mjs, which re-exports ONLY a curated list from the live UMD
    // namespace — destructuring it detaches from the object v13 internals use
    // (svgResize crashes on the missing workspace registry; {...core} copies
    // lack class values for `extends`). Force the CJS entrypoints so every
    // importer shares the single mutable Blockly namespace object, in dev and
    // build alike.
    conditions: ['require', 'import', 'default'],
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.jsx',
  },
});