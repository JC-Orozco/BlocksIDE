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
});
