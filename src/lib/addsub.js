// AddSub machinery compatibility module for Blockly v13
// Ports the fork-only appendAddSub* methods from node-blockly to blockly@13
//
// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
//
// Phase 2 (MIGRATION.md §3): the old node-blockly fork carried ~30 custom
// Block.prototype methods (appendAddSubGroup/Statement/Named, updateAddSub*Shape,
// domToMutationAddSub*, mutationToDomAddSub*, doAdd/RemoveField) plus a
// FieldClickImage field and add/sub PNG data-URLs. None of these exist in
// vanilla Blockly. This module re-installs them on the v13 namespace, adapted:
//   - Blockly.FieldClickImage -> extends Blockly.FieldImage (v13 has native
//     click handling: setOnClickHandler / showEditor_)
//   - Blockly.Events.Change   -> Blockly.Events.BlockChange (v13 events are
//     id-based: new BlockChange(blockId, element, name, oldValue, newValue))
//   - Blockly.ALIGN_RIGHT     -> Blockly.inputs.Align.RIGHT
//   - Blockly.bindEvent_      -> Blockly.browserEvents.bind
//   - Blockly.addClass_       -> Blockly.utils.dom.addClass
//   - Block.prototype.getInputIndex (removed in v13) -> prototype shim
//   - Block.prototype.render (BlockSvg-only) -> guarded
//   - Blockly.Msg.CLICK_ADD_TOOLTIP / CLICK_REMOVE_TOOLTIP (fork-only) -> added
//
// NOTE: this runs against the mutable Blockly facade assembled in src/blockly.js
// (core.default || {...core}), so assigning Blockly.* / prototype methods works.

/**
 * Add/sub machinery constants
 */
const BUMP_DELAY = 250;

/**
 * Add/sub PNG data URLs (extracted from the fork bundle)
 */
const ADD_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABEAAAARCAMAAAAMs7fIAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAyJpVFh0WE1MOmNvbS5hZG9iZS54bXAAAAAAADw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDUuMC1jMDYxIDY0LjE0MDk0OSwgMjAxMC8xMi8wNy0xMDo1NzowMSAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RSZWY9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZVJlZiMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIENTNS4xIFdpbmRvd3MiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6Mzg5MzA1MkQwMjc5MTFFNUEyMEJEOEM2QTBCNDI2RjciIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6Mzg5MzA1MkUwMjc5MTFFNUEyMEJEOEM2QTBCNDI2RjciPiA8eG1wTU06RGVyaXZlZEZyb20gc3RSZWY6aW5zdGFuY2VJRD0ieG1wLmRpZDozODkzMDUyQjAyNzkxMUU1QTIwQkQ4QzZBMEI0MjZGNyIgc3RSZWY6aW5zdGFuY2VJRD0ieG1wLmRpZDozODkzMDUyQzAyNzkxMUU1QTIwQkQ4QzZBMEI0MjZGNyIvPiA8L3JkZjpEZXNjcmlwdGlvbj4gPC9yZGY6UkRGPiA8L3g6eG1wbWV0YT4gPD94cGFja2V0IGVuZD0iciI/Pptr84cAAACHUExURfPz/xoa/+/v//X1/xcX//v7//b2//Hx//z8/1NT//Dw/9jY/0RE/7u7/+np//T0/zs7/62t/wgI/yMj/w0N/x0d/y8v/19f/ykp//Ly/woK/93d/7S0/+zs/56e/xQU/+fn/9ra/yYm/6am//f3/xAQ/yAg/5qa//r6//7+/////wAA/////19oit8AAAAtdFJOU///////////////////////////////////////////////////////////AKXvC/0AAACcSURBVHjabNDZEoIwDAXQW8omyL65465N+P/vk1J06Iz3pcl56CTBoEOABGiqofso6SpRdUlERsJjyyZt6mmh9MHf1GcaJdjomoj0c90OoAMvhAuFYGXJ2kHWTK0Jc5MhLC0pQ0hhSX//8w8VltwUBjwX4vrjhGpf/2beXZTey4vdGdz4bXZX/ikXLPKXr+ZrjPdwpCcdmg70EWAAstQnpKfUzLwAAAAASUVORK5CYII=';

const SUB_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABEAAAARCAMAAAAMs7fIAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAyJpVFh0WE1MOmNvbS5hZG9iZS54bXAAAAAAADw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDUuMC1jMDYxIDY0LjE0MDk0OSwgMjAxMC8xMi8wNy0xMDo1NzowMSAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RSZWY9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZVJlZiMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIENTNS4xIFdpbmRvd3MiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6MkU5MkMxMTAwMjc5MTFFNTgxRDJFMTA3OTA2NTkxNDEiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6MkU5MkMxMTEwMjc5MTFFNTgxRDJFMTA3OTA2NTkxNDEiPiA8eG1wTU06RGVyaXZlZEZyb20gc3RSZWY6aW5zdGFuY2VJRD0ieG1wLmRpZDoyRTkyQzEwRTAyNzkxMUU1ODFEMkUxMDc5MDY1OTE0MSIgc3RSZWY6aW5zdGFuY2VJRD0ieG1wLmRpZDoyRTkyQzEwRTAyNzkxMUU1ODFEMkUxMDc5MDY1OTE0MSIvPiA8L3JkZjpEZXNjcmlwdGlvbj4gPC9yZGY6UkRGPiA8L3g6eG1wbWV0YT4gPD94cGFja2V0IGVuZD0iciI/PlxGqBwAAACHUExURfPz/xoa/+/v//X1/xcX//v7//b2//Hx//z8/1NT//Dw/9jY/0RE/7u7/+np//T0/zs7/62t/wgI/yMj/w0N/x0d/y8v/19f/ykp//Ly/woK/93d/7S0/+zs/56e/xQU/+fn/9ra/yYm/6am//f3/xAQ/yAg/5qa//r6//7+/////wAA/////19oit8AAAAtdFJOU///////////////////////////////////////////////////////////AKXvC/0AAACXSURBVHjabJDXDoMwDEVvCKtQ9ureKzb//31NoLRE6nmyjyzLvugNBEiAhhqmj5KuElWXRDSacN/ySJt6xlB654n6RNoEK/5xWfegHc8pFIKFZZYOsoaZJpibDGFpmTKEFJY53v7socIyV4Uej5lwfX2h2tZfsTkr85cXu9NE/Bp/V/4hFyzyp68+aeg8HOlJh4aA3gIMAL2WJ7aPWKm3AAAAAElFTkSuQmCC';

/**
 * Fork-only tooltip messages (absent from v13's en locale)
 */
const CLICK_ADD_TOOLTIP = 'Add an element';
const CLICK_REMOVE_TOOLTIP = 'Remove this element';

/**
 * Install the AddSub machinery on the Blockly namespace.
 * @param {Object} Blockly The mutable Blockly facade (core.default || {...core})
 */
export function installAddSub(Blockly) {
  // --- v13 alignment / event / DOM shims -----------------------------------
  const ALIGN_RIGHT =
    (Blockly.inputs && Blockly.inputs.Align && Blockly.inputs.Align.RIGHT) || 1;

  // Blockly.Events.Change (fork) -> Blockly.Events.BlockChange (v13, id-based)
  function fireMutationChange(block, name, before, after) {
    const Ev = Blockly.Events;
    if (!Ev) return;
    const Cls = Ev.BlockChange || Ev.Change;
    if (!Cls) return;
    // v13 BlockChange takes (blockId, element, name, oldValue, newValue);
    // the fork's Change took the block object. Use the id form when available.
    try {
      Ev.fire(new Cls(block.id, 'mutation', name, before, after));
    } catch (e) {
      // Headless / non-rendered contexts may not support firing; ignore.
    }
  }

  function getEventGroup() {
    const Ev = Blockly.Events;
    return Ev && typeof Ev.getGroup === 'function' ? Ev.getGroup() : null;
  }
  function setEventGroup(group) {
    const Ev = Blockly.Events;
    if (Ev && typeof Ev.setGroup === 'function') Ev.setGroup(group);
  }

  // --- FieldClickImage: extends v13 FieldImage (native click support) ------
  class FieldClickImage extends Blockly.FieldImage {
    constructor(src, width, height, alt, handler) {
      super(src, width, height, alt);
      this.changeHandler_ = handler;
      this.EDITABLE = true;
      this.SERIALIZABLE = false;
      this.CURSOR = 'default';
    }

    setChangeHandler(handler) {
      this.changeHandler_ = handler;
      // v13 FieldImage exposes setOnClickHandler for click behaviour.
      if (handler && typeof this.setOnClickHandler === 'function') {
        this.setOnClickHandler(() => this.showEditor_());
      }
    }

    showEditor_() {
      if (this.changeHandler_) {
        this.changeHandler_.call(this.sourceBlock_, this);
      }
    }

    setPrivate(data) {
      this.private_ = data;
    }

    getPrivate() {
      return this.private_;
    }
  }

  // --- Block.prototype shims ------------------------------------------------
  // v13 removed Block.prototype.getInputIndex; re-add it.
  if (typeof Blockly.Block.prototype.getInputIndex !== 'function') {
    Blockly.Block.prototype.getInputIndex = function (name) {
      for (let i = 0; i < this.inputList.length; i++) {
        if (this.inputList[i].name === name) return i;
      }
      return -1;
    };
  }

  // v13 removed Block.prototype.render (BlockSvg-only). Guard calls to it.
  function renderBlock(block) {
    if (block.rendered && typeof block.render === 'function') {
      block.render();
    }
  }

  // --- Fork-only messages ---------------------------------------------------
  if (!Blockly.Msg.CLICK_ADD_TOOLTIP) Blockly.Msg.CLICK_ADD_TOOLTIP = CLICK_ADD_TOOLTIP;
  if (!Blockly.Msg.CLICK_REMOVE_TOOLTIP) Blockly.Msg.CLICK_REMOVE_TOOLTIP = CLICK_REMOVE_TOOLTIP;

  // --- Constants / data URLs ------------------------------------------------
  Blockly.Block.prototype.addPng = ADD_PNG;
  Blockly.Block.prototype.subPng = SUB_PNG;

  /**
   * Get the input name for an add/sub field
   */
  Blockly.Block.prototype.getAddSubName = function (name, pos) {
    return name + pos;
  };

  /**
   * Get the item count
   */
  Blockly.Block.prototype.getItemCount = function () {
    return { items: this.itemCount_ };
  };

  /**
   * Set the item count
   */
  Blockly.Block.prototype.setItemCount = function (name, count) {
    if (name === 'items') {
      this.itemCount_ = count;
    }
  };

  /**
   * Append an empty add/sub input
   */
  Blockly.Block.prototype.appendAddSubEmptyInput = function (name, label) {
    const input = this.appendDummyInput(name);
    if (label) {
      input.appendField(label);
    }
    return input;
  };

  /**
   * Append an add/sub input with add/sub buttons
   */
  Blockly.Block.prototype.appendAddSubInput = function (name, pos, label) {
    const inputName = this.getAddSubName(name, pos);
    const itemCount = this.getItemCount();
    let input;

    if (itemCount[name]) {
      if (pos < 1) {
        input = this.appendDummyInput(inputName).appendField(label);
      } else {
        input = this.appendValueInput(inputName);
        if (this.checks_[name]) {
          input.setCheck(this.checks_[name]);
        }
        input.setAlign(ALIGN_RIGHT);
        if (label) {
          input.appendField(label);
        }
      }
    } else {
      let emptyLabel = '';
      if (this.titles_[name]) {
        emptyLabel = this.titles_[name].empty;
      }
      input = this.appendAddSubEmptyInput(inputName, emptyLabel);
    }

    if (pos === 0) {
      const addButton = new FieldClickImage(
        this.addPng,
        17,
        17,
        Blockly.Msg.CLICK_ADD_TOOLTIP
      );
      addButton.setChangeHandler(this.doAddField);
      addButton.setPrivate({ name: name, pos: 0 });
      input.appendField(addButton);
    } else if (itemCount[name] > 1) {
      const removeButton = new FieldClickImage(
        this.subPng,
        17,
        17,
        Blockly.Msg.CLICK_REMOVE_TOOLTIP
      );
      removeButton.setChangeHandler(this.doRemoveField);
      removeButton.setPrivate({ name: name, pos: pos });
      input.appendField(removeButton);
    }

    return [input];
  };

  /**
   * Update the add/sub shape
   */
  Blockly.Block.prototype.updateAddSubShape = function () {
    const itemCount = this.getItemCount();

    for (const name in itemCount) {
      if (itemCount.hasOwnProperty(name)) {
        let count = itemCount[name];
        let inputName = this.getAddSubName(name, count);

        // Remove extra inputs
        while (this.getInput(inputName) !== null) {
          this.removeInput(inputName);
          count++;
          inputName = this.getAddSubName(name, count);
        }

        if (itemCount[name]) {
          // Add inputs
          inputName = this.getAddSubName(name, 0);
          let inputIndex = this.getInputIndex(inputName);

          if (inputIndex === -1) {
            let label = '';
            if (this.titles_[name]) {
              label = this.titles_[name].normal;
            }
            this.appendAddSubInput(name, 0, label);
            inputIndex = this.getInputIndex(inputName);
          }

          if (inputIndex !== -1) {
            inputIndex++;
            for (let i = 1; i < itemCount[name]; i++, inputIndex++) {
              const inName = this.getAddSubName(name, i);
              if (this.getInput(inName) === null) {
                const inputs = this.appendAddSubInput(name, i);
                if (inputIndex < this.inputList.length - 1) {
                  for (let j = 0; j < inputs.length; j++) {
                    this.moveNumberedInputBefore(this.inputList.length - 1, inputIndex);
                  }
                }
              }
            }
          }

          this.getInput(inputName);
          this.getField(inputName + '_sub');
        } else {
          // Remove all inputs
          inputName = this.getAddSubName(name, 0);
          let label = '';
          if (this.titles_[name]) {
            label = this.titles_[name].empty;
          }
          this.removeInput(inputName, true);
          this.appendAddSubInput(name, 0, label);
        }
      }
    }

    renderBlock(this);
    if (this.rendered && typeof this.bumpNeighbours === 'function') {
      this.bumpNeighbours();
    }
  };

  /**
   * Deserialize add/sub mutation state
   */
  Blockly.Block.prototype.domToMutationAddSub = function (xml) {
    const itemCount = this.getItemCount();
    for (const name in itemCount) {
      if (itemCount.hasOwnProperty(name)) {
        this.setItemCount(name, parseInt(xml.getAttribute(name), 10));
      }
    }
    this.updateAddSubShape();
  };

  /**
   * Serialize add/sub mutation state
   */
  Blockly.Block.prototype.mutationToDomAddSub = function () {
    const xml = document.createElement('mutation');
    const itemCount = this.getItemCount();
    for (const name in itemCount) {
      if (itemCount.hasOwnProperty(name)) {
        xml.setAttribute(name, itemCount[name]);
      }
    }
    return xml;
  };

  /**
   * Append an add/sub group
   */
  Blockly.Block.prototype.appendAddSubGroup = function (title, name, checks, emptyTitle) {
    this.domToMutation = this.domToMutationAddSub;
    this.mutationToDom = this.mutationToDomAddSub;
    this.updateShape_ = this.updateAddSubShape;

    if (typeof this.titles_ === 'undefined') {
      this.checks_ = {};
      this.titles_ = {};
    }

    if (emptyTitle) {
      this.titles_[name] = { normal: title, empty: emptyTitle };
    }

    this.setItemCount(name, 1);
    this.checks_[name] = checks;
    this.appendAddSubInput(name, 0, title);
  };

  /**
   * Handle add field click
   */
  Blockly.Block.prototype.doAddField = function (field) {
    const beforeDom = this.mutationToDom();
    const beforeText = beforeDom && Blockly.Xml.domToText(beforeDom);

    const privateData = field.getPrivate();
    const name = privateData.name;

    const itemCount = this.getItemCount();
    itemCount[name]++;
    this.setItemCount(name, itemCount[name]);

    if (itemCount[name] === 1) {
      this.removeInput(this.getAddSubName(name, 0), true);
    }

    this.updateAddSubShape();

    const afterDom = this.mutationToDom();
    const afterText = afterDom && Blockly.Xml.domToText(afterDom);

    if (beforeText !== afterText) {
      fireMutationChange(this, name, beforeText, afterText);

      const group = getEventGroup();
      const block = this;

      setTimeout(function () {
        setEventGroup(group);
        if (typeof block.bumpNeighbours === 'function') block.bumpNeighbours();
        setEventGroup(false);
      }, BUMP_DELAY);
    }
  };

  /**
   * Handle remove field click
   */
  Blockly.Block.prototype.doRemoveField = function (field) {
    const beforeDom = this.mutationToDom();
    const beforeText = beforeDom && Blockly.Xml.domToText(beforeDom);

    const privateData = field.getPrivate();
    const name = privateData.name;
    const pos = privateData.pos;

    const itemCount = this.getItemCount();
    const count = itemCount[name];

    if (itemCount[name] > 1) {
      itemCount[name]--;
      this.setItemCount(name, itemCount[name]);
    }

    if (itemCount[name] === 0) {
      this.removeInput(this.getAddSubName(name, 0), true);
    }

    const input = this.getInput(this.getAddSubName(name, pos));
    if (input && input.connection && input.connection.targetConnection) {
      input.connection.targetConnection.sourceBlock_.unplug(true, true);
    }

    for (let i = pos + 1; i < count; i++) {
      const inp = this.getInput(this.getAddSubName(name, i));
      if (inp !== null) {
        if (inp.connection && inp.connection.targetConnection) {
          const connection = inp.connection.targetConnection;
          connection.sourceBlock_.unplug(false, false);
          inp.connection.connect(connection);
        }
      }
    }

    this.updateAddSubShape();

    const afterDom = this.mutationToDom();
    const afterText = afterDom && Blockly.Xml.domToText(afterDom);

    if (beforeText !== afterText) {
      fireMutationChange(this, name, beforeText, afterText);

      const group = getEventGroup();
      const block = this;

      setTimeout(function () {
        setEventGroup(group);
        if (typeof block.bumpNeighbours === 'function') block.bumpNeighbours();
        setEventGroup(false);
      }, BUMP_DELAY);
    }
  };

  /**
   * Append an empty add/sub statement input
   */
  Blockly.Block.prototype.appendAddSubEmptyStatementInput = function (name, label) {
    const input = this.appendDummyInput(name);
    if (label) {
      input.appendField(label);
    }
    return input;
  };

  /**
   * Append an add/sub statement input with add/sub buttons
   */
  Blockly.Block.prototype.appendAddSubStatementInput = function (name, pos, label) {
    const inputName = this.getAddSubName(name, pos);
    const itemCount = this.getItemCount();
    let input;

    if (itemCount[name]) {
      input = this.appendStatementInput(inputName);
      if (this.checks_[name]) {
        input.setCheck(this.checks_[name]);
      }
      input.setAlign(ALIGN_RIGHT);
    } else {
      let emptyLabel = '';
      if (this.titles_[name]) {
        emptyLabel = this.titles_[name].empty;
      }
      input = this.appendAddSubEmptyStatementInput(inputName, emptyLabel);
    }

    if (itemCount[name] > 0) {
      const removeButton = new FieldClickImage(
        this.subPng,
        17,
        17,
        Blockly.Msg.CLICK_REMOVE_TOOLTIP
      );
      removeButton.setChangeHandler(this.doRemoveStatementField);
      removeButton.setPrivate({ name: name, pos: pos });
      input.appendField(removeButton);
    }

    return [input];
  };

  /**
   * Update the add/sub statement shape
   */
  Blockly.Block.prototype.updateAddSubStatementShape = function () {
    const itemCount = this.getItemCount();

    for (const name in itemCount) {
      if (itemCount.hasOwnProperty(name)) {
        let count = itemCount[name];
        let inputName = this.getAddSubName(name, count);

        // Remove extra inputs
        while (this.getInput(inputName) !== null) {
          this.removeInput(inputName);
          count++;
          inputName = this.getAddSubName(name, count);
        }

        if (itemCount[name]) {
          // Add inputs
          inputName = this.getAddSubName(name, 0);
          let inputIndex = this.getInputIndex(inputName);

          if (inputIndex === -1) {
            let label = '';
            if (this.titles_[name]) {
              label = this.titles_[name].normal;
            }
            this.appendAddSubStatementInput(name, 0, label);
            inputIndex = this.getInputIndex(inputName);
          }

          if (inputIndex !== -1) {
            inputIndex++;
            for (let i = 1; i < itemCount[name]; i++, inputIndex++) {
              const inName = this.getAddSubName(name, i);
              const input = this.getInput(inName);
              if (input === null) {
                const inputs = this.appendAddSubStatementInput(name, i);
                if (inputIndex < this.inputList.length - 1) {
                  for (let j = 0; j < inputs.length; j++) {
                    this.moveNumberedInputBefore(this.inputList.length - 1, inputIndex);
                  }
                }
              }
            }
          }

          const input = this.getInput(inputName);
          const subFieldName = inputName + '_sub';

          if (input && !this.getField(subFieldName)) {
            const removeButton = new FieldClickImage(
              this.subPng,
              17,
              17,
              Blockly.Msg.CLICK_REMOVE_TOOLTIP
            );
            removeButton.setPrivate({ name: name, pos: 0 });
            removeButton.setChangeHandler(this.doRemoveStatementField);
            input.appendField(removeButton, subFieldName);
          }
        } else {
          // Remove all inputs
          inputName = this.getAddSubName(name, 0);
          let label = '';
          if (this.titles_[name]) {
            label = this.titles_[name].empty;
          }
          this.removeInput(inputName, true);
          this.appendAddSubStatementInput(name, 0, label);
        }
      }
    }

    renderBlock(this);
    if (this.rendered && typeof this.bumpNeighbours === 'function') {
      this.bumpNeighbours();
    }
  };

  /**
   * Deserialize add/sub statement mutation state
   */
  Blockly.Block.prototype.domToMutationAddSubStatement = function (xml) {
    const itemCount = this.getItemCount();
    for (const name in itemCount) {
      if (itemCount.hasOwnProperty(name)) {
        this.setItemCount(name, parseInt(xml.getAttribute(name), 10));
      }
    }
    this.updateAddSubStatementShape();
  };

  /**
   * Serialize add/sub statement mutation state
   */
  Blockly.Block.prototype.mutationToDomAddSubStatement = function () {
    const xml = document.createElement('mutation');
    const itemCount = this.getItemCount();
    for (const name in itemCount) {
      if (itemCount.hasOwnProperty(name)) {
        xml.setAttribute(name, itemCount[name]);
      }
    }
    return xml;
  };

  /**
   * Append an add/sub statement
   */
  Blockly.Block.prototype.appendAddSubStatement = function (title, name, checks, emptyTitle) {
    this.domToMutation = this.domToMutationAddSubStatement;
    this.mutationToDom = this.mutationToDomAddSubStatement;
    this.updateShape_ = this.updateAddSubStatementShape;

    if (typeof this.titles_ === 'undefined') {
      this.checks_ = {};
      this.titles_ = {};
    }

    if (emptyTitle) {
      this.titles_[name] = { normal: title, empty: emptyTitle };
    }

    this.setItemCount(name, 1);
    this.checks_[name] = checks;

    const addButton = new FieldClickImage(
      this.addPng,
      17,
      17,
      Blockly.Msg.CLICK_ADD_TOOLTIP
    );
    addButton.setChangeHandler(this.doAddStatementField);
    addButton.setPrivate({ name: name, pos: 0 });
    this.appendDummyInput().appendField(addButton);

    this.appendAddSubStatementInput(name, 0, title);
  };

  /**
   * Handle add statement field click
   */
  Blockly.Block.prototype.doAddStatementField = function (field) {
    const beforeDom = this.mutationToDom();
    const beforeText = beforeDom && Blockly.Xml.domToText(beforeDom);

    const privateData = field.getPrivate();
    const name = privateData.name;

    const itemCount = this.getItemCount();
    itemCount[name]++;
    this.setItemCount(name, itemCount[name]);

    if (itemCount[name] === 1) {
      this.removeInput(this.getAddSubName(name, 0), true);
    }

    this.updateAddSubStatementShape();

    const afterDom = this.mutationToDom();
    const afterText = afterDom && Blockly.Xml.domToText(afterDom);

    if (beforeText !== afterText) {
      fireMutationChange(this, name, beforeText, afterText);

      const group = getEventGroup();
      const block = this;

      setTimeout(function () {
        setEventGroup(group);
        if (typeof block.bumpNeighbours === 'function') block.bumpNeighbours();
        setEventGroup(false);
      }, BUMP_DELAY);
    }
  };

  /**
   * Handle remove statement field click
   */
  Blockly.Block.prototype.doRemoveStatementField = function (field) {
    const beforeDom = this.mutationToDom();
    const beforeText = beforeDom && Blockly.Xml.domToText(beforeDom);

    const privateData = field.getPrivate();
    const name = privateData.name;
    const pos = privateData.pos;

    const itemCount = this.getItemCount();
    const count = itemCount[name];
    let min = 1;

    if (this.titles_[name]) {
      min = 0;
    }

    if (itemCount[name] > min) {
      itemCount[name]--;
      this.setItemCount(name, itemCount[name]);
    }

    if (itemCount[name] === 0) {
      this.removeInput(this.getAddSubName(name, 0), true);
    }

    const input = this.getInput(this.getAddSubName(name, pos));
    if (input && input.connection && input.connection.targetConnection) {
      input.connection.targetConnection.sourceBlock_.unplug(true, true);
    }

    for (let i = pos + 1; i < count; i++) {
      const inp = this.getInput(this.getAddSubName(name, i));
      if (inp !== null) {
        if (inp.connection && inp.connection.targetConnection) {
          const connection = inp.connection.targetConnection;
          connection.sourceBlock_.unplug(false, false);
          inp.connection.connect(connection);
        }
      }
    }

    this.updateAddSubStatementShape();

    const afterDom = this.mutationToDom();
    const afterText = afterDom && Blockly.Xml.domToText(afterDom);

    if (beforeText !== afterText) {
      fireMutationChange(this, name, beforeText, afterText);

      const group = getEventGroup();
      const block = this;

      setTimeout(function () {
        setEventGroup(group);
        if (typeof block.bumpNeighbours === 'function') block.bumpNeighbours();
        setEventGroup(false);
      }, BUMP_DELAY);
    }
  };

  /**
   * Append an empty add/sub named input
   */
  Blockly.Block.prototype.appendAddSubNamedEmptyInput = function (name, label) {
    const input = this.appendDummyInput(name);
    if (label) {
      input.appendField(label);
    }
    return input;
  };

  /**
   * Append an add/sub named input with add/sub buttons
   */
  Blockly.Block.prototype.appendAddSubNamedInput = function (name, pos, label) {
    const inputName = this.getAddSubName(name, pos);

    if (this.getItemCount()[name]) {
      if (pos < 1) {
        this.appendDummyInput(inputName);
      } else {
        const input = this.appendValueInput(inputName);
        if (this.checks_[name]) {
          input.setCheck(this.checks_[name]);
        }
        input.setAlign(ALIGN_RIGHT);
        if (label) {
          input.appendField(label);
        }
        input.appendField(this.names[pos - 1]);
      }
    } else {
      let emptyLabel = '';
      if (this.titles_[name]) {
        emptyLabel = this.titles_[name].empty;
      }
      this.appendAddSubNamedEmptyInput(inputName, emptyLabel);
    }

    return [this.getInput(inputName)];
  };

  /**
   * Update the add/sub named shape
   */
  Blockly.Block.prototype.updateAddSubNamedShape = function () {
    const itemCount = this.getItemCount();

    for (const name in itemCount) {
      if (itemCount.hasOwnProperty(name)) {
        let count = itemCount[name];
        let inputName = this.getAddSubName(name, count);

        // Remove extra inputs
        while (this.getInput(inputName) !== null) {
          this.removeInput(inputName);
          count++;
          inputName = this.getAddSubName(name, count);
        }

        if (itemCount[name]) {
          // Add inputs
          inputName = this.getAddSubName(name, 0);
          let inputIndex = this.getInputIndex(inputName);

          if (inputIndex === -1) {
            let label = '';
            if (this.titles_[name]) {
              label = this.titles_[name].normal;
            }
            this.appendAddSubNamedInput(name, 0, label);
            inputIndex = this.getInputIndex(inputName);
          }

          if (inputIndex !== -1) {
            inputIndex++;
            for (let i = 1; i < itemCount[name]; i++, inputIndex++) {
              const inName = this.getAddSubName(name, i);
              if (this.getInput(inName) === null) {
                const inputs = this.appendAddSubNamedInput(name, i);
                if (inputIndex < this.inputList.length - 1) {
                  for (let j = 0; j < inputs.length; j++) {
                    this.moveNumberedInputBefore(this.inputList.length - 1, inputIndex);
                  }
                }
              }
            }
          }

          this.getInput(inputName);
          this.getField(inputName + '_sub');
        } else {
          // Remove all inputs
          inputName = this.getAddSubName(name, 0);
          let label = '';
          if (this.titles_[name]) {
            label = this.titles_[name].empty;
          }
          this.removeInput(inputName, true);
          this.appendAddSubNamedInput(name, 0, label);
        }
      }
    }

    renderBlock(this);
    if (this.rendered && typeof this.bumpNeighbours === 'function') {
      this.bumpNeighbours();
    }
  };

  /**
   * Deserialize add/sub named mutation state
   */
  Blockly.Block.prototype.domToMutationAddSubNamed = function (xml) {
    const itemCount = this.getItemCount();
    for (const name in itemCount) {
      if (itemCount.hasOwnProperty(name)) {
        this.setItemCount(name, parseInt(xml.getAttribute(name), 10));
      }
    }
    this.names = xml.getAttribute('names').split(',');
    this.updateAddSubNamedShape();
  };

  /**
   * Serialize add/sub named mutation state
   */
  Blockly.Block.prototype.mutationToDomAddSubNamed = function () {
    const xml = document.createElement('mutation');
    const itemCount = this.getItemCount();
    for (const name in itemCount) {
      if (itemCount.hasOwnProperty(name)) {
        xml.setAttribute(name, itemCount[name]);
      }
    }
    xml.setAttribute('names', this.names.toString());
    return xml;
  };

  /**
   * Append an add/sub named input
   */
  Blockly.Block.prototype.appendAddSubNamed = function (title, name, checks, emptyTitle) {
    this.domToMutation = this.domToMutationAddSubNamed;
    this.mutationToDom = this.mutationToDomAddSubNamed;
    this.updateShape_ = this.updateAddSubNamedShape;

    if (typeof this.titles_ === 'undefined') {
      this.checks_ = {};
      this.titles_ = {};
    }

    this.names = [];

    if (emptyTitle) {
      this.titles_[name] = { normal: title, empty: emptyTitle };
    }

    this.setItemCount(name, 0);
    this.checks_[name] = checks;
  };

  // Register FieldClickImage on the namespace (mutable facade)
  Blockly.FieldClickImage = FieldClickImage;
}