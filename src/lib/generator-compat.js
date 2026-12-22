// Generator compatibility shims for the Blockly v13 port (MIGRATION.md §3/§5).
//
// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
//
// The forked node-blockly bundle emitted a block's comment verbatim from
// JavaScript.scrub_:
//
//     var d = a.getCommentText();
//     d && (c += Blockly.JavaScript.prefixLines(d, "// ") + "\n");
//
// Blockly v13's javascript generator first pipes that same text through a
// word-wrap before prefixing it:
//
//     var e = a.getCommentText();
//     e && (e = wrap(e, this.COMMENT_WRAP - 3),
//           d += this.prefixLines(e + "\n", "// "));
//
// The wrap (width COMMENT_WRAP-3 = 57) collapses the leading indentation of any
// comment line longer than 57 characters. The golden snapshots (captured on the
// Phase-1 fork stack) preserve that indentation, so the wrap is a genuine port
// regression that breaks them — drift is the signal to investigate, never a
// reason to "fix" a fixture (test/README.md).
//
// This shim restores the fork's verbatim emission by overriding scrub_ with
// v13's own body minus the wrap call. Everything else is kept byte-for-byte
// identical to v13 so no other behaviour changes:
//   - the 3-parameter signature: v13's blockToCode(a, b) calls
//     this.scrub_(a, code, b), passing a 3rd "skip next block" arg that the
//     fork's 2-param scrub_ never saw;
//   - the nested VALUE-input comment path (allNestedComments);
//   - prefixLines: the fork's `/\n(.)/g` leaves blank lines intact, while
//     v13's `/(?!\n$)\n/g` re-prefixes them, so scrub_ uses a local copy of
//     the fork's version (see forkPrefixLines below) rather than this.prefixLines.
//
// The value-input type check uses the engine's own inputTypes.VALUE (=== 1,
// verified at runtime), falling back to the classic Blockly.INPUT_VALUE.
//
// NOTE: this runs against the mutable Blockly facade assembled in src/blockly.js
// (and the headless test stack), after Blockly.JavaScript has been set to the
// javascriptGenerator singleton, so overriding the instance method works.

/**
 * Install the generator compatibility shims on the Blockly namespace.
 * @param {Object} Blockly The mutable Blockly facade (core.default || {...core})
 */
export function installGeneratorCompat(Blockly) {
  const gen = Blockly.JavaScript;
  if (!gen || typeof gen.scrub_ !== 'function') return;

  // v13's javascript generator carries an ORDER_OVERRIDES table that lets a
  // child block's order "cancel" the parenthesization its parent requested —
  // e.g. [ADDITION, ADDITION] keeps `1 + 2 + 3` instead of `(1 + 2) + 3`.
  // The fork's valueToCode had no such mechanism: it wrapped purely on the
  // basic `order <= childOrder && (order !== childOrder || (order !== 0 &&
  // order !== 99))` test. The golden snapshots were captured on the fork, so
  // emptying the table restores the fork's always-wrap behaviour. (The basic
  // test uses Math.floor on both orders; the fork's ORDER constants are
  // integers and v13's fractional ones floor to the same buckets, so the
  // comparison is equivalent.)
  if (Array.isArray(gen.ORDER_OVERRIDES)) gen.ORDER_OVERRIDES = [];

  // v13 compares input types against its internal inputTypes enum; the public
  // Blockly.inputs.inputTypes.VALUE is the same value (1) as the classic
  // Blockly.INPUT_VALUE. Resolve defensively.
  const VALUE_INPUT =
    Blockly.inputs && Blockly.inputs.inputTypes && Blockly.inputs.inputTypes.VALUE != null
      ? Blockly.inputs.inputTypes.VALUE
      : Blockly.INPUT_VALUE != null
        ? Blockly.INPUT_VALUE
        : 1;


  // The fork's prefixLines, verbatim: `prefix + text.replace(/\n(.)/g, ...)`.
  // Its `.` does NOT match a newline, so a blank line (`\n\n`) is left intact;
  // v13's prefixLines (`/(?!\n$)\n/g`) instead re-prefixes every non-final
  // newline, turning each blank line into a `// ` line. js2blocks builds a
  // block's comment text by joining the source comments with '\n' (an empty
  // `//` comment contributes a bare '\n'), so these blank lines are exactly
  // what separate the comment groups in the golden snapshots. scrub_ must use
  // the fork's version to reproduce them; this.prefixLines is left untouched
  // for statementToCode and the rest of the generator.
  const forkPrefixLines = (text, prefix) =>
    prefix + text.replace(/\n(.)/g, '\n' + prefix + '$1');

  // v13's scrub_ verbatim, minus the `e = wrap(e, this.COMMENT_WRAP - 3)` step.
  // The fork emitted a block comment as `prefixLines(text, '// ') + '\n'` and a
  // nested value comment as `prefixLines(nested, '// ')` (no trailing newline);
  // both are reproduced below (with the fork's prefixLines) so comment
  // separators are byte-identical.
  // NOTE on comment space: block-level text is NOT trimmed here on purpose —
  // the round-trip space creep is fixed at its source in js2blocks' newNode()
  // (where acorn's raw bodies get collected). Trimming only in the generator
  // was not idempotent because the next parse re-collects the emitted body with
  // a fresh leading space added back by walk1.

  // v13's scrub_ verbatim, minus the `e = wrap(e, this.COMMENT_WRAP - 3)` step.
  // NOTE: block-level comment text is NOT trimmed here on purpose (see CHANGELOG
  // 0.4.0): walk1 prepends a space to every statement it collects into a block's
  // comment group (" hello" for '// hello'), and that space is part of the body —
  // the fork emitted "// " + raw body, and trimming only here was not idempotent
  // because the NEXT round trip re-collects the emitted text with a fresh leading
  // space each pass. The creep fix lives where the space is introduced: newNode()
  // in js2blocks trims each collected comment line once at capture time.
  gen.scrub_ = function (block, code, skipNext = false) {
    let out = '';
    if (!block.outputConnection || !block.outputConnection.targetConnection) {
      let text = block.getCommentText();
      // Fork behaviour: emit the comment verbatim (no word-wrap), then a newline.
      if (text) out += forkPrefixLines(text, '// ') + '\n';
      for (let i = 0; i < block.inputList.length; i++) {
        if (block.inputList[i].type === VALUE_INPUT) {
          let target = block.inputList[i].connection.targetBlock();
          if (target) {
            let nested = this.allNestedComments(target);
            if (nested) out += forkPrefixLines(nested, '// ');
          }
        }
      }
    }
    let next = block.nextConnection && block.nextConnection.targetBlock();
    let nextCode = skipNext ? '' : this.blockToCode(next);
    return out + code + nextCode;
  };

  // Fork-parity workspaceToCode. The fork's loop reads the statement stash
  // BEFORE each top block (getStatementStash() also CLEARS STATEMENT_STASH_PEND
  // set via stashStatement's null-code path), so a stash produced inside one
  // block's generation lands at the start of its own chunk rather than
  // leaking to the next — v13 has no stash mechanism at all, so replicate both
  // here. Verified against code_class1/code_export1 snapshots: with an empty
  // stash this is byte-identical to v13's own loop.
  gen.workspaceToCode = function (workspace) {
    if (!workspace) {
      // The app (App.jsx updateWorkspace) and tests always pass a workspace;
      // only fall back silently when the facade knows the main one, matching
      // v13 behaviour without the dev-console noise on headless fallbacks.
      workspace =
        typeof Blockly.getMainWorkspace === 'function' ? Blockly.getMainWorkspace() : null;
      if (!workspace) {
        console.warn('No workspace specified in workspaceToCode call.  Guessing.');
        return '';
      }
    }
    const code = [];
    this.init(workspace);
    const blocks = workspace.getTopBlocks(true);
    for (let i = 0, block; (block = blocks[i]); i++) {
      // Fork order: getStatementStash() runs BEFORE blockToCode(f), so the
      // top-level chunk is [stash][scrub(block)] and any stash produced
      // *inside* f's generation stays pending until the next iteration —
      // that is how a trailing comment on a value-block chain (e.g.
      // bi_field_return inside a disabled bi_comment) lands before the
      // statement it decorates.
      if (typeof this.getStatementStash === 'function') {
        const stash = this.getStatementStash();
        if (stash !== '') code.push(stash);
      }
      let line = this.blockToCode(block);
      if (Array.isArray(line)) line = line[0];
      if (line) {
        if (block.outputConnection && this.scrubNakedValue) line = this.scrubNakedValue(line);
        code.push(line);
      }
    }
    let out = code.join('\n');
    out = this.finish(out);
    out = out.replace(/^\s+\n/, '');
    out = out.replace(/\n\s+$/, '\n');
    return out.replace(/[ \t]+\n/g, '\n');
  };

  // Fork blockToCode parity for disabled blocks: the fork's headless bundle
  // unwrapped a disabled block's next chain (`if (a.disabled ||
  // a.getInheritedDisabled()) return this.blockToCode(a.getNextBlock(),b,c)`);
  // v13's isEnabled() check subsumes getInheritedDisabled(). Kept for fidelity.
  // NOTE: do NOT extend this to commented-but-enabled blocks — verified
  // empirically that it breaks 11 other fixtures.
  gen.blockToCode = function (block, skipNext) {
    if (!block) return '';
    if (!block.isEnabled()) {
      const next = block.getNextBlock();
      return this.blockToCode(next, skipNext);
    }
    if (block.isInsertionMarker()) return skipNext ? '' : this.blockToCode(block.getChildren(false)[0]);
    const fn = this.forBlock[block.type];
    if (typeof fn !== 'function') throw Error(`${this.name_} generator does not know how to generate code for block type "${block.type}".`);
    let result = fn.call(block, block, this);

    // Fork-only: statementStash. A value-block generator may push whole
    // statements onto the stash via Blockly.JavaScript.addStatement() (the
    // app's bi_class / bi_extends generators do exactly this). The fork's
    // blockToCode prefixed the stash into the block's own line
    // (`scrub_(a, e + d[0], b)`), and returned it standalone when a value
    // block produced no tuple at all (`if (goog.isArray(d)) ... else return
    // e`). v13 has no such mechanism, so reproduce both here. Verified on
    // code_class1/code_export1 snapshots: with no stash the output is
    // byte-identical to v13's path.
    const stash = typeof this.getStatementStash === 'function' ? this.getStatementStash() : '';
    if (Array.isArray(result)) {
      if (!block.outputConnection) throw TypeError('Expecting string from statement block: ' + block.type);
      return [this.scrub_(block, stash + result[0], skipNext), result[1]];
    }
    if (typeof result === 'string') {
      let code = result;
      if (stash && !code.startsWith(stash)) code = stash + code;
      if (this.STATEMENT_PREFIX && !block.suppressPrefixSuffix) code = this.injectId(this.STATEMENT_PREFIX, block) + code;
      if (this.STATEMENT_SUFFIX && !block.suppressPrefixSuffix) code = code + this.prefixLines(this.injectId(this.STATEMENT_SUFFIX, block), this.INDENT);
      return this.scrub_(block, code, skipNext);
    }
    if (result === null || result === undefined) return stash;
    throw SyntaxError('Invalid code generated: ' + result);
  };
}