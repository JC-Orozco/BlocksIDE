// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE
//
// Phase 2 (MIGRATION.md §3): port of the fork's custom "standard" Blockly
// block families. Vanilla blockly@13 either lacks these or defines them
// differently, so the fork's versions are re-registered here:
//
//   - lists_create_with: the fork REPLACED the standard block with an AddSub
//     variant whose value inputs are named items1..itemsN (serialised via
//     <mutation items="N+1">). v13's standard block uses ADD0..ADDN, so
//     js2blocks' `items1` output was silently dropped ("Ignoring non-existent
//     input items1") and the generator emitted [null, null, ...]. Registering
//     the fork's definition here overrides the standard one.
//   - maps_*: the Maps family exists only in the fork (v13 has no maps blocks).
//   - controls_forEachKey: fork-only loop block.
//
// Block bodies and generators are ported verbatim from the node-blockly fork
// bundle, adapted only for v13 registration points (Blockly.JavaScript.forBlock)
// and the Msg / HUE constants (see ./fork-msgs.js). The mutator path
// (decompose/compose/saveConnections/setMutator) is kept for parity but is
// inert here: headless workspaces leave options.useMutators unset, so init
// takes the appendAddSubGroup branch.

import { FORK_MSGS } from './fork-msgs.js';

// Fork block-category HUEs. v13 dropped the Blockly.Blocks.<cat> namespaces
// (it colours blocks individually), but the ported defs reference
// Blockly.Blocks.{lists,loops,maps}.HUE, so we restore them with the fork's
// values. HUE is colour-only — it has no effect on generated code.
const LISTS_HUE = 260;
const LOOPS_HUE = 120;
const MAPS_HUE = 345;

/**
 * Install the fork's custom standard block definitions + generators.
 * @param {Object} Blockly The mutable Blockly facade (core.default || {...core})
 */
export function installForkBlocks(Blockly) {
  // --- Fork-only Msg constants -----------------------------------------
  Object.assign(Blockly.Msg, FORK_MSGS);
  // Reference-style messages from the fork's en.js (were `= Blockly.Msg.X`).
  Blockly.Msg.MAPS_CREATE_WITH_ITEM_TITLE = Blockly.Msg.VARIABLES_DEFAULT_NAME;
  Blockly.Msg.MAPS_GET_INDEX_HELPURL = Blockly.Msg.MAPS_INDEX_OF_HELPURL;
  Blockly.Msg.MAPS_SET_INDEX_INPUT_IN_MAP = Blockly.Msg.MAPS_INMAP;
  Blockly.Msg.MAPS_GET_INDEX_INPUT_IN_MAP = Blockly.Msg.MAPS_INMAP;

  // --- Block-category HUE namespaces (v13 dropped these) ----------------
  if (!Blockly.Blocks.lists) Blockly.Blocks.lists = {};
  if (Blockly.Blocks.lists.HUE == null) Blockly.Blocks.lists.HUE = LISTS_HUE;
  if (!Blockly.Blocks.loops) Blockly.Blocks.loops = {};
  if (Blockly.Blocks.loops.HUE == null) Blockly.Blocks.loops.HUE = LOOPS_HUE;
  if (!Blockly.Blocks.maps) Blockly.Blocks.maps = {};
  if (Blockly.Blocks.maps.HUE == null) Blockly.Blocks.maps.HUE = MAPS_HUE;

  // --- lists_create_with (AddSub; overrides the v13 standard block) -----
  Blockly.Blocks['lists_create_with'] = {
    init: function () {
      this.setHelpUrl(Blockly.Msg.LISTS_CREATE_WITH_HELPURL);
      this.setColour(Blockly.Blocks.lists.HUE);
      this.workspace.options.useMutators
        ? this.setMutator(new Blockly.Mutator(['lists_create_with_item']))
        : this.appendAddSubGroup(
            Blockly.Msg.LISTS_CREATE_WITH_INPUT_WITH,
            'items',
            null,
            Blockly.Msg.LISTS_CREATE_EMPTY_TITLE
          );
      this.itemCount_ = 1;
      this.updateShape_();
      this.setOutput(true, 'Array');
      this.setTooltip(Blockly.Msg.LISTS_CREATE_WITH_TOOLTIP);
    },
    mutationToDom: function () {
      const xml = document.createElement('mutation');
      xml.setAttribute('items', this.itemCount_);
      return xml;
    },
    domToMutation: function (xml) {
      this.itemCount_ = parseInt(xml.getAttribute('items'), 10);
      this.updateShape_();
    },
    decompose: function (xml) {
      const block = xml.newBlock('lists_create_with_container');
      block.initSvg();
      let conn = block.getInput('STACK').connection;
      for (let i = 0; i < this.itemCount_; i++) {
        const item = xml.newBlock('lists_create_with_item');
        item.initSvg();
        conn.connect(item.previousConnection);
        conn = item.nextConnection;
      }
      return block;
    },
    compose: function (xml) {
      let itemBlock = xml.getInputTargetBlock('STACK');
      const connections = [];
      while (itemBlock) {
        connections.push(itemBlock.valueConnection_);
        itemBlock = itemBlock.nextConnection && itemBlock.nextConnection.targetBlock();
      }
      for (let i = 0; i < this.itemCount_; i++) {
        const conn = this.getInput('ADD' + i).connection.targetConnection;
        if (conn && connections.indexOf(conn) === -1) conn.disconnect();
      }
      this.itemCount_ = connections.length;
      this.updateShape_();
      for (let i = 0; i < this.itemCount_; i++) {
        Blockly.Mutator.reconnect(connections[i], this, 'ADD' + i);
      }
    },
    saveConnections: function (xml) {
      let itemBlock = xml.getInputTargetBlock('STACK');
      let i = 0;
      while (itemBlock) {
        const input = this.getInput('ADD' + i);
        itemBlock.valueConnection_ = input && input.connection.targetConnection;
        i++;
        itemBlock = itemBlock.nextConnection && itemBlock.nextConnection.targetBlock();
      }
    },
    updateShape_: function () {
      if (this.itemCount_ && this.getInput('EMPTY')) {
        this.removeInput('EMPTY');
      } else if (
        !this.itemCount_ &&
        !this.getInput('EMPTY')
      ) {
        this.appendDummyInput('EMPTY').appendField(Blockly.Msg.LISTS_CREATE_EMPTY_TITLE);
      }
      for (let i = 0; i < this.itemCount_; i++) {
        if (!this.getInput('ADD' + i)) {
          const input = this.appendValueInput('ADD' + i);
          if (i === 0) input.appendField(Blockly.Msg.LISTS_CREATE_WITH_INPUT_WITH);
        }
      }
      for (; this.getInput('ADD' + i); ) {
        this.removeInput('ADD' + i);
        i++;
      }
    },
  };

  Blockly.Blocks['lists_create_with_item'] = {
    init: function () {
      this.setColour(Blockly.Blocks.lists.HUE);
      this.appendDummyInput().appendField(Blockly.Msg.LISTS_CREATE_WITH_ITEM_TITLE);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setTooltip(Blockly.Msg.LISTS_CREATE_WITH_ITEM_TOOLTIP);
      this.contextMenu = false;
    },
  };

  Blockly.Blocks['lists_create_with_container'] = {
    init: function () {
      this.setColour(Blockly.Blocks.lists.HUE);
      this.appendDummyInput().appendField(Blockly.Msg.LISTS_CREATE_WITH_CONTAINER_TITLE_ADD);
      this.appendStatementInput('STACK');
      this.setTooltip(Blockly.Msg.LISTS_CREATE_WITH_CONTAINER_TOOLTIP);
      this.contextMenu = false;
    },
  };

  // --- Maps family (fork-only) ------------------------------------------
  Blockly.Blocks['maps_create_empty'] = {
    init: function () {
      this.jsonInit({
        id: 'maps_create_empty',
        message0: Blockly.Msg.MAPS_CREATE_EMPTY_TITLE,
        args0: [],
        inputsInline: true,
        output: 'Map',
        colour: Blockly.Blocks.maps.HUE,
        tooltip: Blockly.Msg.MAPS_CREATE_EMPTY_TOOLTIP,
        helpUrl: Blockly.Msg.MAPS_CREATE_EMPTY_HELPURL,
      });
    },
    typeblock: Blockly.Msg.MAPS_CREATE_EMPTY_TYPEBLOCK,
  };

  Blockly.Blocks['maps_create_with'] = {
    init: function () {
      this.setHelpUrl(Blockly.Msg.MAPS_CREATE_WITH_HELPURL);
      this.setColour(Blockly.Blocks.maps.HUE);
      this.workspace.options.useMutators
        ? this.setMutator(new Blockly.Mutator(['maps_create_with_item']))
        : this.appendAddSubGroup(
            Blockly.Msg.MAPS_CREATE_WITH_INPUT_WITH,
            'items',
            null,
            Blockly.Msg.MAPS_CREATE_EMPTY_TITLE
          );
      this.itemCount_ = 1;
      this.updateShape_();
      this.setOutput(true, 'Map');
      this.setTooltip(Blockly.Msg.MAPS_CREATE_WITH_TOOLTIP);
    },
    // AddSub input names for this block are ADD<pos> (not items<pos>).
    getAddSubName: function (a, b) {
      return 'ADD' + b;
    },
    mutationToDom: function () {
      const xml = document.createElement('mutation');
      xml.setAttribute('items', this.itemCount_);
      return xml;
    },
    domToMutation: function (xml) {
      this.itemCount_ = parseInt(xml.getAttribute('items'), 10);
      this.updateShape_();
    },
    decompose: function (xml) {
      const block = Blockly.Block.obtain(xml, 'maps_create_with_container');
      block.initSvg();
      let conn = block.getInput('STACK').connection;
      for (let i = 0; i < this.itemCount_; i++) {
        const item = Blockly.Block.obtain(xml, 'maps_create_with_item');
        item.initSvg();
        conn.connect(item.previousConnection);
        conn = item.nextConnection;
      }
      return block;
    },
    compose: function (xml) {
      let itemBlock = xml.getInputTargetBlock('STACK');
      const connections = [];
      while (itemBlock) {
        connections.push(itemBlock.valueConnection_);
        itemBlock = itemBlock.nextConnection && itemBlock.nextConnection.targetBlock();
      }
      this.itemCount_ = connections.length;
      this.updateShape_();
      for (let i = 0; i < this.itemCount_; i++) {
        if (connections[i]) this.getInput('ADD' + i).connection.connect(connections[i]);
      }
    },
    saveConnections: function (xml) {
      let itemBlock = xml.getInputTargetBlock('STACK');
      let i = 0;
      while (itemBlock) {
        const input = this.getInput('ADD' + i);
        itemBlock.valueConnection_ = input && input.connection.targetConnection;
        i++;
        itemBlock = itemBlock.nextConnection && itemBlock.nextConnection.targetBlock();
      }
    },
    updateShape_: function () {
      if (this.getInput('EMPTY')) {
        this.removeInput('EMPTY');
      } else {
        for (let i = 0; this.getInput('ADD' + i); ) {
          this.removeInput('ADD' + i);
          i++;
        }
      }
      if (this.itemCount_ === 0) {
        this.appendDummyInput('EMPTY').appendField(Blockly.Msg.MAPS_CREATE_EMPTY_TITLE);
      } else {
        for (let i = 0; i < this.itemCount_; i++) {
          const input = this.appendValueInput('ADD' + i);
          if (i === 0) input.appendField(Blockly.Msg.MAPS_CREATE_WITH_INPUT_WITH);
        }
      }
    },
    typeblock: [
      { entry: Blockly.Msg.MAPS_CREATE_WITH_TYPEBLOCK, mutatorAttributes: { items: 2 } },
    ],
  };

  Blockly.Blocks['maps_create_with_container'] = {
    init: function () {
      this.setColour(Blockly.Blocks.maps.HUE);
      this.appendDummyInput().appendField(Blockly.Msg.MAPS_CREATE_WITH_CONTAINER_TITLE_ADD);
      this.appendStatementInput('STACK');
      this.setTooltip(Blockly.Msg.MAPS_CREATE_WITH_CONTAINER_TOOLTIP);
      this.contextMenu = false;
    },
  };

  Blockly.Blocks['maps_create_with_item'] = {
    init: function () {
      this.setColour(Blockly.Blocks.maps.HUE);
      this.appendDummyInput().appendField(Blockly.Msg.MAPS_CREATE_WITH_ITEM_TITLE);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setTooltip(Blockly.Msg.MAPS_CREATE_WITH_ITEM_TOOLTIP);
      this.contextMenu = false;
    },
  };

  Blockly.Blocks['maps_length'] = {
    init: function () {
      this.jsonInit({
        id: 'maps_length',
        message0: Blockly.Msg.MAPS_LENGTH_TITLE,
        args0: [{ type: 'input_value', name: 'MAP', check: 'Map' }],
        inputsInline: false,
        output: 'Number',
        colour: Blockly.Blocks.maps.HUE,
        tooltip: Blockly.Msg.MAPS_LENGTH_TOOLTIP,
        helpUrl: Blockly.Msg.MAPS_LENGTH_URL,
      });
    },
    typeblock: Blockly.Msg.MAPS_LENGTH_TYPEBLOCK,
  };

  Blockly.Blocks['maps_isempty'] = {
    init: function () {
      this.jsonInit({
        id: 'maps_isempty',
        message0: Blockly.Msg.MAPS_ISEMPTY_TITLE,
        args0: [{ type: 'input_value', name: 'MAP', check: 'Map' }],
        inputsInline: true,
        output: 'Boolean',
        colour: Blockly.Blocks.maps.HUE,
        tooltip: Blockly.Msg.MAPS_ISEMPTY_TOOLTIP,
        helpUrl: Blockly.Msg.MAPS_ISEMPTY_HELPURL,
      });
    },
    typeblock: Blockly.Msg.MAPS_ISEMPTY_TYPEBLOCK,
  };

  Blockly.Blocks['maps_create'] = {
    init: function () {
      this.jsonInit({
        id: 'maps_create',
        message0: Blockly.Msg.MAPS_CREATE_TITLE,
        args0: [
          { type: 'input_value', name: 'KEY', check: 'String' },
          { type: 'input_value', name: 'VAL' },
        ],
        inputsInline: true,
        output: 'Map',
        colour: Blockly.Blocks.maps.HUE,
        tooltip: Blockly.Msg.MAPS_CREATE_TOOLTIP,
        helpUrl: Blockly.Msg.MAPS_CREATE_HELPURL,
      });
    },
    typeblock: Blockly.Msg.MAPS_CREATE_TYPEBLOCK,
  };

  Blockly.Blocks['maps_getIndex'] = {
    init: function () {
      this.jsonInit({
        id: 'maps_getIndex',
        message0: Blockly.Msg.MAPS_GET_INDEX_INPUT_IN_MAP + '%1 %2 %3',
        args0: [
          { type: 'input_value', name: 'MAP', check: 'Map' },
          {
            type: 'field_dropdown',
            name: 'MODE',
            options: [
              [Blockly.Msg.LISTS_GET_INDEX_GET, 'GET'],
              [Blockly.Msg.LISTS_GET_INDEX_GET_REMOVE, 'GET_REMOVE'],
              [Blockly.Msg.LISTS_GET_INDEX_REMOVE, 'REMOVE'],
            ],
          },
          { type: 'input_value', name: 'KEY', check: 'String' },
        ],
        inputsInline: true,
        colour: Blockly.Blocks.maps.HUE,
        helpUrl: Blockly.Msg.MAPS_GET_INDEX_HELPURL,
      });
      this.updateStatement_(false);
      const block = this;
      this.setTooltip(function () {
        return Blockly.Msg['MAPS_GET_INDEX_TOOLTIP_' + block.getFieldValue('MODE')];
      });
    },
    mutationToDom: function () {
      const xml = document.createElement('mutation');
      xml.setAttribute('statement', !this.outputConnection);
      return xml;
    },
    domToMutation: function (xml) {
      const statement = xml.getAttribute('statement') === 'true';
      this.updateStatement_(statement);
    },
    updateStatement_: function (statement) {
      if (statement !== !this.outputConnection) {
        this.unplug(true, true);
        if (statement) {
          this.setOutput(false);
          this.setPreviousStatement(true);
          this.setNextStatement(true);
        } else {
          this.setPreviousStatement(false);
          this.setNextStatement(false);
          this.setOutput(true);
        }
      }
    },
    typeblock: (function () {
      const out = [];
      const modes = ['GET', 'GET_REMOVE', 'REMOVE'];
      for (let i = 0; i < modes.length; i++) {
        const mode = modes[i];
        out.push({
          entry: Blockly.Msg['MAPS_GET_INDEX_' + mode + '_TYPEBLOCK'],
          values: { MAP: '<block type="variables_get"><field name="VAR">map</field></block>' },
          fields: { MODE: mode },
        });
      }
      return out;
    })(),
  };

  Blockly.Blocks['maps_setIndex'] = {
    init: function () {
      this.jsonInit({
        id: 'maps_setindex',
        message0:
          Blockly.Msg.MAPS_SET_INDEX_INPUT_IN_MAP +
          '%1' +
          Blockly.Msg.MAPS_SET_INDEX_SET +
          '%2' +
          Blockly.Msg.MAPS_SET_INDEX_INPUT_TO +
          '%3',
        args0: [
          { type: 'input_value', name: 'MAP', check: 'Map' },
          { type: 'input_value', name: 'KEY', check: 'String' },
          { type: 'input_value', name: 'VAL' },
        ],
        inputsInline: true,
        previousStatement: null,
        nextStatement: null,
        colour: Blockly.Blocks.maps.HUE,
        tooltip: Blockly.Msg.MAPS_SET_INDEX_TOOLTIP,
        helpUrl: Blockly.Msg.MAPS_SET_INDEX_HELPURL,
      });
    },
    typeblock: [
      {
        entry: Blockly.Msg.MAPS_SET_INDEX_TYPEBLOCK,
        values: { MAP: '<block type="variables_get"><field name="VAR">map</field></block>' },
      },
    ],
  };

  Blockly.Blocks['maps_keys'] = {
    init: function () {
      this.jsonInit({
        id: 'maps_keys',
        message0: Blockly.Msg.MAPS_KEYS_TITLE,
        args0: [{ type: 'input_value', name: 'MAP', check: 'Map' }],
        inputsInline: true,
        output: 'Array',
        colour: Blockly.Blocks.maps.HUE,
        tooltip: Blockly.Msg.MAPS_KEYS_TOOLTIP,
        helpUrl: Blockly.Msg.MAPS_KEYS_HELPURL,
      });
    },
    typeblock: Blockly.Msg.MAPS_KEYS_TYPEBLOCK,
  };

  Blockly.Blocks['controls_forEachKey'] = {
    init: function () {
      this.jsonInit({
        message0: Blockly.Msg.CONTROLS_FOREACH_KEY_TITLE,
        args0: [
          { type: 'field_variable', name: 'VAR', variable: null },
          { type: 'input_value', name: 'LIST', check: 'Map' },
        ],
        previousStatement: null,
        nextStatement: null,
        colour: Blockly.Blocks.loops.HUE,
        helpUrl: Blockly.Msg.CONTROLS_FOREACH_KEY_HELPURL,
      });
      this.appendStatementInput('DO').appendField(Blockly.Msg.CONTROLS_FOREACH_INPUT_DO);
      const block = this;
      this.setTooltip(function () {
        return Blockly.Msg.CONTROLS_FOREACH_TOOLTIP.replace('%1', block.getFieldValue('VAR'));
      });
    },
    isLoop: true,
    getVars: Blockly.Blocks.controls_forEach.getVars,
    getVarsTypes: function () {
      const out = {};
      out[this.getFieldValue('VAR')] = ['String'];
      return out;
    },
    renameVar: Blockly.Blocks.controls_forEach.renameVar,
    customContextMenu: Blockly.Blocks.controls_forEach.customContextMenu,
    typeblock: Blockly.Msg.CONTROLS_FOREACH_KEY_TYPEBLOCK,
  };

  // --- Generators --------------------------------------------------------
  // v13 registers generators on Blockly.JavaScript.forBlock[type]; the fork
  // used Blockly.JavaScript[type]. Bodies are verbatim from the fork, so the
  // generated JS is byte-identical (the golden suites pin these).
  Blockly.JavaScript.forBlock['lists_create_with'] = function (block) {
    const parts = Array(block.itemCount_ - 1);
    for (let i = 1; i < block.itemCount_; i++) {
      parts[i - 1] =
        Blockly.JavaScript.valueToCode(block, 'items' + i, Blockly.JavaScript.ORDER_COMMA) ||
        'null';
    }
    return ['[' + parts.join(', ') + ']', Blockly.JavaScript.ORDER_ATOMIC];
  };

  Blockly.JavaScript.forBlock['maps_create_empty'] = function () {
    return ['{}', Blockly.JavaScript.ORDER_ATOMIC];
  };

  Blockly.JavaScript.forBlock['maps_create_with'] = function (block) {
    const parts = Array(block.itemCount_ - 1);
    for (let i = 1; i < block.itemCount_; i++) {
      parts[i - 1] =
        Blockly.JavaScript.valueToCode(block, 'ADD' + i, Blockly.JavaScript.ORDER_COMMA) || 'null';
    }
    return ['{' + parts.join(', ') + '}', Blockly.JavaScript.ORDER_ATOMIC];
  };

  Blockly.JavaScript.forBlock['maps_length'] = function (block) {
    return [
      (Blockly.JavaScript.valueToCode(block, 'MAP', Blockly.JavaScript.ORDER_NONE) || '{}') +
        '.length',
      Blockly.JavaScript.ORDER_FUNCTION_CALL,
    ];
  };

  Blockly.JavaScript.forBlock['maps_isempty'] = function (block) {
    const map = Blockly.JavaScript.valueToCode(block, 'MAP', Blockly.JavaScript.ORDER_NONE) || '';
    let code = map + '.length == 0';
    if (map === '') code = 'true';
    return [code, Blockly.JavaScript.ORDER_LOGICAL_NOT];
  };

  Blockly.JavaScript.forBlock['maps_create'] = function (block) {
    const val = Blockly.JavaScript.valueToCode(block, 'VAL', Blockly.JavaScript.ORDER_NONE) || 'null';
    const key =
      Blockly.JavaScript.valueToCode(block, 'KEY', Blockly.JavaScript.ORDER_NONE) || '""';
    return [key + ': ' + val, Blockly.JavaScript.ORDER_ATOMIC];
  };

  Blockly.JavaScript.forBlock['maps_getIndex'] = function (block) {
    const mode = block.getFieldValue('MODE') || 'GET';
    const key = Blockly.JavaScript.valueToCode(block, 'KEY', Blockly.JavaScript.ORDER_NONE) || '""';
    const map = Blockly.JavaScript.valueToCode(block, 'MAP', Blockly.JavaScript.ORDER_MEMBER) || '';
    if (mode === 'GET') return [map + '[' + key + ']', Blockly.JavaScript.ORDER_MEMBER];
    if (mode === 'GET_REMOVE') {
      return [
        map + '[' + key + '];\n' + 'delete ' + map + '[' + key + ']',
        Blockly.JavaScript.ORDER_FUNCTION_CALL,
      ];
    }
    if (mode === 'REMOVE') return 'delete ' + map + '[' + key + '];\n';
    throw 'Unhandled combination (maps_getIndex).';
  };

  Blockly.JavaScript.forBlock['maps_setIndex'] = function (block) {
    const map = Blockly.JavaScript.valueToCode(block, 'MAP', Blockly.JavaScript.ORDER_MEMBER) || '{}';
    const val = Blockly.JavaScript.valueToCode(block, 'VAL', Blockly.JavaScript.ORDER_NONE) || 'null';
    const key = Blockly.JavaScript.valueToCode(block, 'KEY', Blockly.JavaScript.ORDER_NONE) || '""';
    return map + '[' + key + '] = ' + val + ';\n';
  };

  Blockly.JavaScript.forBlock['maps_keys'] = function (block) {
    return [
      'Object.keys(' +
        (Blockly.JavaScript.valueToCode(block, 'MAP', Blockly.JavaScript.ORDER_NONE) || '{}') +
        ')',
      Blockly.JavaScript.ORDER_LOGICAL_NOT,
    ];
  };

  // controls_forEachKey reuses the controls_forEach generator (fork parity).
  Blockly.JavaScript.forBlock['controls_forEachKey'] =
    Blockly.JavaScript.forBlock['controls_forEach'];
}