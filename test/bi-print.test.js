// Text output blocks: the core text_print block emits window.alert(...) —
// the app renames its label to 'alert' (bi_blockly.js), and bi_print is the
// new print block with a console selector (console.log / console1.log).
// These tests install the block + generator definitions against a minimal
// stub (no React, no real Blockly) and exercise both, plus the toolbox XML.
import { describe, it, expect } from 'vitest';
import biBlocks from '../src/lib/bi_blockly/blocks/bi_blockly.js';
import biBlocksJS from '../src/lib/bi_blockly/generators/javascript/bi_blockly.js';
import { JAVASCRIPT_TOOLBOX_XML } from '../src/ide/targets/javascript-toolbox.js';

// Minimal fluent stub: records what init() asks of a block.
function fakeBlock() {
  const fake = {
    fields: [],
    inputs: [],
    appendDummyInput() {
      return fake;
    },
    appendValueInput(name) {
      fake.inputs.push(name);
      return fake;
    },
    appendField(field, name) {
      fake.fields.push({ field, name });
      return fake;
    },
    setCheck() {
      return fake;
    },
    setInputsInline() {
      return fake;
    },
    setPreviousStatement() {
      return fake;
    },
    setNextStatement() {
      return fake;
    },
    setOutput() {
      return fake;
    },
    setColour(h) {
      fake.colour = h;
      return fake;
    },
    setTooltip(t) {
      fake.tooltip = t;
      return fake;
    },
    setHelpUrl() {
      return fake;
    },
    jsonInit(json) {
      fake.json = json;
    },
  };
  return fake;
}

function install() {
  const Blockly = {
    Blocks: {},
    JavaScript: {
      forBlock: {},
      valueToCode: (block, name, order) => "'abc'",
      ORDER_NONE: 0,
      ORDER_ATOMIC: 99,
    },
    FieldDropdown: class {
      constructor(options) {
        this.options = options;
      }
    },
  };
  biBlocks(Blockly);
  biBlocksJS(Blockly);
  return Blockly;
}

describe('text output blocks', () => {
  it('text_print is renamed to alert (the block emits window.alert)', () => {
    const Blockly = install();
    const fake = fakeBlock();
    Blockly.Blocks['text_print'].init.call(fake);
    expect(fake.json.message0).toBe('alert %1');
    expect(fake.json.args0).toEqual([{ type: 'input_value', name: 'TEXT' }]);
  });

  it('bi_print offers a console selector and emits console/console1.log', () => {
    const Blockly = install();
    const fake = fakeBlock();
    Blockly.Blocks['bi_print'].init.call(fake);
    const dropdown = fake.fields.find((f) => f.name === 'CONSOLE');
    expect(dropdown.field.options).toEqual([
      ['console.log', 'console'],
      ['console1.log', 'console1'],
    ]);
    expect(fake.inputs).toContain('TEXT');
    const gen = Blockly.JavaScript.forBlock['bi_print'];
    const block = (sel) => ({
      getFieldValue: (name) => (name === 'CONSOLE' ? sel : null),
    });
    expect(gen(block('console'))).toBe("console.log('abc');\n");
    expect(gen(block('console1'))).toBe("console1.log('abc');\n");
  });

  it('the Text toolbox lists the alert block and the new print block', () => {
    expect(JAVASCRIPT_TOOLBOX_XML).toContain('<block type="text_print">');
    expect(JAVASCRIPT_TOOLBOX_XML).toContain('<block type="bi_print">');
  });
});