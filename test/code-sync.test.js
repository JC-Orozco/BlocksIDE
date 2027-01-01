// Phase 1 (code pane integration): unit tests for the code -> blocks
// propagation modes on the IDE instance (no React, no real Blockly).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createIDE, SYNC_DEBOUNCE_MS } from '../src/ide/ide.js';

// Minimal Blockly stand-in for updateWorkspace: the generator slot the
// registries name ('JavaScript') and a workspace the generator reads.
function stubBlockly() {
  window.Blockly = {
    getMainWorkspace: () => ({}),
    JavaScript: { workspaceToCode: () => 'GEN' },
  };
}

function makeIDE() {
  stubBlockly();
  const ide = createIDE();
  const parsed = [];
  ide.registries.converters.register({
    id: 'fake',
    language: 'fake',
    parse: (code) => {
      parsed.push(code);
      return true;
    },
  });
  ide.registries.converters.setActive('fake');
  ide.editor1 = { setValue: vi.fn() };
  ide.editor2 = { setValue: vi.fn() };
  return { ide, parsed };
}

describe('code -> blocks propagation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    delete window.Blockly;
  });

  it("'live' debounces: one sync per burst of code changes", () => {
    const { ide, parsed } = makeIDE();
    ide.setCode('var a = 1');
    ide.scheduleSync();
    ide.setCode('var a = 2');
    ide.scheduleSync(); // resets the pending debounce
    expect(parsed).toHaveLength(0);
    vi.advanceTimersByTime(SYNC_DEBOUNCE_MS);
    expect(parsed).toEqual(['var a = 2']);
    expect(ide.blockly_code).toBe('GEN');
  });

  it("'live': the pending sync fires exactly once after the debounce", () => {
    const { ide, parsed } = makeIDE();
    ide.setCode('var a = 1');
    ide.scheduleSync();
    vi.advanceTimersByTime(SYNC_DEBOUNCE_MS * 2);
    expect(parsed).toEqual(['var a = 1']);
  });

  it("'on-blocks-select': typing schedules nothing; syncBlocks is explicit", () => {
    const { ide, parsed } = makeIDE();
    ide.syncMode = 'on-blocks-select';
    ide.setCode('var b = 2');
    ide.scheduleSync();
    vi.advanceTimersByTime(SYNC_DEBOUNCE_MS * 2);
    expect(parsed).toHaveLength(0);
    ide.syncBlocks();
    expect(parsed).toEqual(['var b = 2']);
  });

  it('switching mode mid-debounce cancels the pending sync', () => {
    const { ide, parsed } = makeIDE();
    ide.setCode('var c = 3');
    ide.scheduleSync();
    ide.syncMode = 'on-blocks-select';
    vi.advanceTimersByTime(SYNC_DEBOUNCE_MS * 2);
    expect(parsed).toHaveLength(0);
  });

  it('self-parse does not rewrite the code pane; block edits do', () => {
    const { ide } = makeIDE();
    ide.syncBlocks(); // parse-triggered regeneration: no pane rewrite
    expect(ide.editor2.setValue).not.toHaveBeenCalled();
    ide.updateWorkspace(); // genuine workspace edit (e.g. a block drag)
    expect(ide.editor2.setValue).toHaveBeenCalledWith('GEN');
  });

  it('syncBlocks is idempotent and leaves ide.code untouched', () => {
    const { ide, parsed } = makeIDE();
    ide.setCode('var d = 4');
    ide.syncBlocks();
    ide.syncBlocks();
    expect(parsed).toEqual(['var d = 4', 'var d = 4']);
    expect(ide.code).toBe('var d = 4');
  });

  it('applyGeneratedToEditor copies the buffer into the editor and code', () => {
    const { ide } = makeIDE();
    ide.setCode('var e = 5');
    ide.blockly_code = 'GEN\n';
    ide.applyGeneratedToEditor();
    expect(ide.code).toBe('GEN\n');
    expect(ide.editor1.setValue).toHaveBeenCalledWith('GEN\n');
  });

  // Selecting the Blocks pane: 'on-blocks-select' pushes the typed code into
  // blocks and copies the generated buffer back; 'live' does nothing (the
  // debounced sync already keeps them in step, and copying here would stomp
  // freshly typed code — e.g. a toolbox click inside the pane).
  it('blocksPaneSelected syncs and copies in on-blocks-select mode', () => {
    const { ide, parsed } = makeIDE();
    ide.syncMode = 'on-blocks-select';
    ide.setCode('var x = 1');
    ide.blocksPaneSelected();
    expect(parsed).toEqual(['var x = 1']);
    expect(ide.editor1.setValue).toHaveBeenCalledWith('GEN');
    expect(ide.code).toBe('GEN');
  });

  it('blocksPaneSelected is a no-op in live mode', () => {
    const { ide, parsed } = makeIDE();
    ide.syncMode = 'live';
    ide.setCode('var x = 1');
    ide.scheduleSync(); // a pending debounce must not fire either
    ide.blocksPaneSelected();
    expect(parsed).toHaveLength(0);
    expect(ide.editor1.setValue).not.toHaveBeenCalled();
    expect(ide.code).toBe('var x = 1');
  });

  // Phase 2 (undo/redo): a programmatic load must not land on the Blockly
  // undo stack, or undoing after a sync would rewind the parse. The guard
  // toggles Events.setRecordUndo around the parse; the flag is captured at
  // event construction, so it must read false inside parse.
  it('a programmatic load runs with undo recording off, then restores it', () => {
    const { ide } = makeIDE();
    const calls = [];
    let recordUndo = true;
    window.Blockly.Events = {
      setRecordUndo(v) {
        recordUndo = v;
        calls.push(v);
      },
      getRecordUndo() {
        return recordUndo;
      },
    };
    let flagDuringParse = null;
    ide.registries.converters.register({
      id: 'probe',
      language: 'probe',
      parse: () => {
        flagDuringParse = window.Blockly.Events.getRecordUndo();
        return true;
      },
    });
    ide.registries.converters.setActive('probe');
    ide.syncBlocks();
    expect(flagDuringParse).toBe(false);
    expect(calls).toEqual([false, true]);
    expect(recordUndo).toBe(true);
  });

  it('the undo guard is restored even if the parse throws', () => {
    const { ide } = makeIDE();
    let recordUndo = true;
    window.Blockly.Events = {
      setRecordUndo(v) {
        recordUndo = v;
      },
      getRecordUndo() {
        return recordUndo;
      },
    };
    ide.registries.converters.register({
      id: 'thrower',
      language: 'thrower',
      parse: () => {
        throw new Error('boom');
      },
    });
    ide.registries.converters.setActive('thrower');
    expect(() => ide.syncBlocks()).toThrow('boom');
    expect(recordUndo).toBe(true);
  });

  it('loads without an Events API skip the guard (headless stubs)', () => {
    // stubBlockly has no Events: canGuardUndo is false and the load still
    // runs (no throw), preserving the pre-Phase-2 behavior.
    const { ide, parsed } = makeIDE();
    expect(window.Blockly.Events).toBeUndefined();
    ide.syncBlocks();
    expect(parsed).toEqual([ide.code]);
    expect(ide.blockly_code).toBe('GEN');
  });

  // UI events (theme change, click, selection, viewport move) reach change
  // listeners but are not model changes; regenerating for them would stomp
  // the code pane with round-tripped output (a theme toggle used to do
  // exactly that).
  it('UI events never regenerate or rewrite the code pane', () => {
    const { ide } = makeIDE();
    ide.updateWorkspace({ isUiEvent: true, type: 'theme_change' });
    expect(ide.editor2.setValue).not.toHaveBeenCalled();
    expect(ide.blockly_code).toBe('');
    // A model event still regenerates and rewrites the pane.
    ide.updateWorkspace({ isUiEvent: false, type: 'block_changed' });
    expect(ide.editor2.setValue).toHaveBeenCalledWith('GEN');
  });

  // The blocks -> code echo IS the editor's document: ide.code (file save,
  // the RUN fallback) must follow it, or the two diverge after a block edit.
  it('the blocks -> code echo keeps ide.code in step with the editor', () => {
    const { ide } = makeIDE();
    ide.setCode('var typed = 1');
    ide.updateWorkspace({ isUiEvent: false }); // genuine workspace edit
    expect(ide.editor2.setValue).toHaveBeenCalledWith('GEN');
    expect(ide.code).toBe('GEN');
  });

  // New: blank the document AND the blocks. The empty program goes through
  // loadCode (sealed: the parse must not trigger the regeneration echo),
  // then the document is blanked directly.
  it('newProgram blanks the document and the blocks', () => {
    const { ide, parsed } = makeIDE();
    ide.setCode('var old = 1');
    ide.code_prev = 'var old = 1';
    const events = [];
    ide.bus.on('file:new', () => events.push('file:new'));
    ide.newProgram();
    expect(parsed).toEqual(['']); // the empty program went through the load path
    expect(ide.code).toBe('');
    expect(ide.code_prev).toBe('');
    expect(ide.editor1.setValue).toHaveBeenLastCalledWith('');
    expect(ide.editor2.setValue).not.toHaveBeenCalled(); // no echo rewrite
    expect(events).toEqual(['file:new']);
  });
});
