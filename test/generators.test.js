// Generator unit tests (MIGRATION.md §5.3): one small case per custom block
// family, asserting the generated JS snippet directly from hand-built Blockly
// XML — no parseCode involved, so a failure pinpoints the generator side of
// the §3 port.
//
// The XML below is the real workspace shape the app produces (captured from
// workspaceToDom on the Phase-1 stack); expectations were captured from the
// same stack, quirks and all (`export   var`, `case "a":  var2 = 1`, the
// trailing `;` on standalone expressions). The Phase-2 port must reproduce
// them; see test/README.md.
//
// Every case also asserts blocks loaded (blockCount > 0): MIGRATION §7.2 —
// modern Blockly swaps domToWorkspace's argument order
// (domToWorkspace(xml, workspace)); a missed swap at a call site silently
// loads zero blocks (invalid XML is ignored too), which these assertions
// catch.
import { describe, it, expect } from 'vitest';
import { xmlToCode, normalize } from './helpers/blockly-stack';

function expectCode(xml, expected) {
  const { code, blockCount } = xmlToCode(xml);
  expect(blockCount, 'blocks must load (domToWorkspace argument order, MIGRATION §7.2)').toBeGreaterThan(0);
  expect(normalize(code)).toBe(expected);
}

// Small XML builders so the snippets stay readable; ids are arbitrary (the
// app's walk1 assigns sequential integers, Blockly only needs them unique).
const NUM = (id, n) => `<block type="math_number" id="${id}"><field name="NUM">${n}</field></block>`;
const NAME = (id, n) => `<block type="bi_field_return" id="${id}"><field name="NAME">${n}</field></block>`;
const VARNAME = (id, n) => `<block type="bi_var_name" id="${id}"><field name="NAME">${n}</field></block>`;
const STR = (id, s) => `<block type="bi_string_return" id="${id}"><field name="NAME">${s}</field></block>`;
const VAR = (id, type, name, val) =>
  `<block type="bi_var" id="${id}"><field name="var_type">${type}</field><field name="var">${name}</field>` +
  (val ? `<value name="val">${val}</value>` : '') +
  '</block>';

describe('bi_assignment', () => {
  it('generates a simple assignment', () => {
    expectCode(
      '<xml><block type="bi_assignment" id="1"><field name="OP">=</field>' +
        `<value name="A">${VARNAME(2, 'x')}</value><value name="B">${NUM(3, 5)}</value></block></xml>`,
      'x = 5',
    );
  });

  it('generates a compound assignment', () => {
    expectCode(
      '<xml><block type="bi_assignment" id="1"><field name="OP">+=</field>' +
        `<value name="A">${VARNAME(2, 'a')}</value><value name="B">${NUM(3, 1)}</value></block></xml>`,
      'a += 1',
    );
  });
});

describe('bi_math_arithmetic', () => {
  it('generates a binary operation (standalone expression gets a ;)', () => {
    expectCode(
      '<xml><block type="bi_math_arithmetic" id="1"><field name="OP">ADD</field>' +
        `<value name="A">${NUM(2, 1)}</value><value name="B">${NUM(3, 2)}</value></block></xml>`,
      '1 + 2;',
    );
  });

  it('generates nested operations with precedence parentheses', () => {
    expectCode(
      '<xml><block type="bi_math_arithmetic" id="1"><field name="OP">MULTIPLY</field>' +
        '<value name="A"><block type="bi_math_arithmetic" id="2"><field name="OP">ADD</field>' +
        `<value name="A">${NUM(3, 1)}</value><value name="B">${NUM(4, 2)}</value></block></value>` +
        `<value name="B">${NUM(5, 3)}</value></block></xml>`,
      '(1 + 2) * 3;',
    );
  });
});

describe('bi_logic_compare', () => {
  it('generates a comparison', () => {
    expectCode(
      '<xml><block type="bi_logic_compare" id="1"><field name="OP">EQ</field>' +
        `<value name="A">${NAME(2, 'a')}</value><value name="B">${NUM(3, 1)}</value></block></xml>`,
      'a == 1;',
    );
  });
});

describe('bi_for / bi_for_in', () => {
  it('generates a C-style for loop', () => {
    expectCode(
      '<xml><block type="bi_for" id="1"><statement name="init">' +
        `${VAR(2, 'var', 'i', NUM(3, 0))}</statement>` +
        `<value name="test"><block type="bi_logic_compare" id="4"><field name="OP">LT</field><value name="A">${NAME(5, 'i')}</value><value name="B">${NUM(6, 10)}</value></block></value>` +
        '<statement name="update"><block type="bi_unary" id="7"><field name="operator">++</field>' +
        `<value name="expression">${NAME(8, 'i')}</value></block></statement>` +
        `<statement name="chain">${VAR(9, 'var', 'var1', NAME(10, 'i'))}</statement></block></xml>`,
      'for( var i = 0; (i < 10); ++i ){\n  var var1 = i\n}',
    );
  });

  it('generates a for-in loop', () => {
    expectCode(
      '<xml><block type="bi_for_in" id="1"><field name="var">j</field><value name="array">' +
        '<block type="lists_create_with" id="2"><mutation items="4"></mutation>' +
        `<value name="items1">${NUM(3, 4)}</value><value name="items2">${NUM(4, 5)}</value><value name="items3">${NUM(5, 6)}</value></block></value>` +
        `<statement name="chain">${VAR(6, 'var', 'var2', NAME(7, 'j'))}</statement></block></xml>`,
      'for(let j in [4, 5, 6]){\n  var var2 = j\n}',
    );
  });
});

describe('controls_if / controls_whileUntil (with bi_ bodies)', () => {
  const COND =
    '<block type="bi_logic_compare" id="2"><field name="OP">EQ</field>' +
    `<value name="A">${NAME(3, 'a')}</value><value name="B">${NUM(4, 1)}</value></block>`;
  const LOG = (id, msgId, msg) =>
    '<block type="bi_field" id="' + id + '"><field name="NAME">console</field><value name="chain">' +
    `<block type="bi_call_editable_return" id="${msgId}"><mutation items="2"></mutation><field name="NAME">log</field>` +
    `<value name="items1">${STR(msgId + 1, msg)}</value></block></value></block>`;

  it('generates an if statement', () => {
    expectCode(
      '<xml><block type="controls_if" id="1"><value name="IF0">' + COND + '</value>' +
      `<statement name="DO0">${LOG(5, 6, 'a==1')}</statement></block></xml>`,
      'if (a == 1) {\n  console.log("a==1")\n}',
    );
  });

  it('generates an if/else statement', () => {
    expectCode(
      '<xml><block type="controls_if" id="1"><mutation else="1"></mutation><value name="IF0">' + COND + '</value>' +
      `<statement name="DO0">${LOG(5, 6, 'a==1')}</statement>` +
      `<statement name="ELSE">${LOG(8, 9, 'a!=1')}</statement></block></xml>`,
      'if (a == 1) {\n  console.log("a==1")\n} else {\n  console.log("a!=1")\n}',
    );
  });

  it('generates a while loop', () => {
    expectCode(
      '<xml><block type="controls_whileUntil" id="1"><field name="MODE">WHILE</field><value name="BOOL">' +
      '<block type="bi_logic_compare" id="2"><field name="OP">LT</field>' +
      `<value name="A">${NAME(3, 'a')}</value><value name="B">${NUM(4, 3)}</value></block></value>` +
      '<statement name="DO"><block type="bi_assignment" id="5"><field name="OP">+=</field>' +
      `<value name="A">${VARNAME(6, 'a')}</value><value name="B">${NUM(7, 1)}</value></block></statement></block></xml>`,
      'while (a < 3) {\n  a += 1\n}',
    );
  });
});

describe('bi_try_catch', () => {
  it('generates try/catch/finally with a throw in the try body', () => {
    expectCode(
      '<xml><block type="bi_try_catch" id="1"><field name="parameter">e</field><statement name="try">' +
      // NOTE: <next> must be a child of the last block in the statement —
      // a sibling <next> is silently ignored by domToWorkspace.
      '<block type="bi_var" id="2"><field name="var_type">var</field><field name="var">a</field>' +
      `<value name="val">${NUM(3, 1)}</value>` +
      `<next><block type="bi_throw" id="4"><value name="throw">${STR(5, 'my throw error test')}</value></block></next>` +
      '</block></statement>' +
      `<statement name="catch">${VAR(6, 'var', 'err', NAME(7, 'e'))}</statement>` +
      `<statement name="finally">${VAR(8, 'var', 'z', NUM(9, 123))}</statement></block></xml>`,
      'try{\n  var a = 1\n  throw "my throw error test"\n\n} catch(e){\n  var err = e\n\n} finally{\n  var z = 123\n}',
    );
  });
});

describe('bi_function', () => {
  it('generates a function declaration', () => {
    expectCode(
      '<xml><block type="bi_function" id="1"><field name="function_type">function </field><field name="name">sum</field><field name="args">x,y</field>' +
      '<statement name="chain"><block type="bi_return" id="2"><value name="ret">' +
      '<block type="bi_math_arithmetic" id="3"><field name="OP">ADD</field>' +
      `<value name="A">${NAME(4, 'x')}</value><value name="B">${NAME(5, 'y')}</value></block></value></block></statement></block></xml>`,
      'function sum(x,y){\n  return (x + y)\n}',
    );
  });
});

describe('bi_class', () => {
  it('generates a class with a constructor method', () => {
    expectCode(
      '<xml><block type="bi_class" id="1"><field name="NAME">Polygon</field><field name="extends"></field><statement name="chain">' +
      '<block type="bi_function" id="2"><field name="function_type"></field><field name="name">constructor</field><field name="args">height,width</field>' +
      '<statement name="chain"><block type="bi_assignment" id="3"><field name="OP">=</field><value name="A">' +
      `<block type="bi_field_return" id="4"><field name="NAME">this</field><value name="chain">${NAME(5, 'height')}</value></block></value>` +
      `<value name="B">${NAME(6, 'height')}</value></block></statement></block></statement></block></xml>`,
      'class Polygon{\n  constructor(height,width){\n    this.height = height\n  }\n}',
    );
  });
});

describe('bi_export / bi_import', () => {
  it('generates an export (note the generator\'s triple space)', () => {
    expectCode(
      '<xml><block type="bi_export" id="1"><statement name="export">' +
      `${VAR(2, 'var', 'a', NUM(3, 10))}</statement></block></xml>`,
      'export   var a = 10',
    );
  });

  it('generates a default import', () => {
    expectCode(
      '<xml><block type="bi_import" id="1"><mutation items="2"></mutation><value name="items1">' +
      `${VARNAME(2, 'myLib1')}</value><value name="from">${STR(3, 'MyModule')}</value></block></xml>`,
      'import myLib1 from "MyModule"',
    );
  });

  it('generates a star import', () => {
    expectCode(
      '<xml><block type="bi_import" id="1"><mutation items="2"></mutation><value name="items1">' +
      '<block type="bi_import_as" id="2"><field name="input">*</field><field name="as">myDefault</field></block></value>' +
      `<value name="from">${STR(3, 'MyModule')}</value></block></xml>`,
      'import * as myDefault from "MyModule"',
    );
  });
});

describe('bi_switch / bi_case / bi_break', () => {
  const CASE = (valueName, caseId, key, assignId, num, breakId) =>
    `<value name="${valueName}"><block type="bi_case" id="${caseId}"><value name="case">${STR(caseId + 1, key)}</value>` +
    `<statement name="statement"><block type="bi_assignment" id="${assignId}"><field name="OP">=</field>` +
    `<value name="A">${VARNAME(assignId + 1, 'var2')}</value><value name="B">${NUM(assignId + 2, num)}</value>` +
    `<next><block type="bi_break" id="${breakId}"></block></next></block></statement></block></value>`;

  it('generates a switch with cases, breaks and a default', () => {
    expectCode(
      '<xml><block type="bi_switch" id="1"><mutation items="3"></mutation><value name="switch">' +
      `${NAME(2, 'var1')}</value>` +
      CASE('items1', 3, 'a', 5, 1, 8) +
      CASE('items2', 9, 'b', 11, 2, 14) +
      '<statement name="default"><block type="bi_assignment" id="15"><field name="OP">=</field>' +
      `<value name="A">${VARNAME(16, 'var2')}</value><value name="B">${NUM(17, 3)}</value></block></statement></block></xml>`,
      'switch(var1){\ncase "a":  var2 = 1\n\n  break\n\ncase "b":  var2 = 2\n\n  break\n\ndefault:   var2 = 3\n}',
    );
  });
});

describe('small families', () => {
  it('bi_unary generates a prefix increment', () => {
    expectCode(
      `<xml><block type="bi_unary" id="1"><field name="operator">++</field><value name="expression">${NAME(2, 'i')}</value></block></xml>`,
      '++i',
    );
  });

  it('bi_yield generates a yield expression', () => {
    expectCode(
      `<xml><block type="bi_yield" id="1"><field name="delegate">FALSE</field><value name="yield">${NAME(2, 'index')}</value></block></xml>`,
      'yield index',
    );
  });

  it('bi_comment generates a // comment block', () => {
    expectCode(
      '<xml><block type="bi_comment" id="1"><comment>var z = a(b,e).d;</comment></block></xml>',
      '// var z = a(b,e).d;',
    );
  });

  it('bi_var generates a declaration without a value', () => {
    expectCode(
      `<xml>${VAR(1, 'var', 'j', null)}</xml>`,
      'var j',
    );
  });

  it('bi_string_return generates a quoted string (standalone expression gets a ;)', () => {
    expectCode(`<xml>${STR(1, 'hello')}</xml>`, '"hello";');
  });
});