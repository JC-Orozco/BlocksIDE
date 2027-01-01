// BlocksIDE is a project to create a complete js Blocks Development Platform
//
// Copyright 2016 Juan Carlos Orozco
//
// BlocksIDE was written by Juan Carlos Orozco and released under an Apache version 2 license.
//
// Git repositories for BlocksIDE are available at
//
// https://github.com/JC-Orozco/BlocksIDE
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

// Phase 1: CJS module.exports -> ESM default export (MIGRATION.md §4 step 7).
export default function(Blockly){

Blockly.JavaScript.forBlock['bi_comment'] = function(block) {
  // TODO: Assemble JavaScript into code variable.
  var code = ''; // '...;\n';
  return code;
};

Blockly.JavaScript.forBlock['bi_assignment'] = function(block) {
  var value_left = Blockly.JavaScript.valueToCode(block, 'A', Blockly.JavaScript.ORDER_ATOMIC);
  var value_right = Blockly.JavaScript.valueToCode(block, 'B', Blockly.JavaScript.ORDER_ATOMIC);
  var text_operator = block.getFieldValue('OP');
  var code = value_left+' '+text_operator+' '+value_right +"\n";
  return code;
};

Blockly.JavaScript.forBlock['bi_assignment_return'] = function(block) {
  var value_left = Blockly.JavaScript.valueToCode(block, 'A', Blockly.JavaScript.ORDER_ATOMIC);
  var value_right = Blockly.JavaScript.valueToCode(block, 'B', Blockly.JavaScript.ORDER_ATOMIC);
  var text_operator = block.getFieldValue('OP');
  var code = value_left+' '+text_operator+' '+value_right;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
};

Blockly.JavaScript.forBlock['bi_math_arithmetic'] = function(block) {
  // Basic arithmetic operators, and power.
  var OPERATORS = {
    'ADD': [' + ', Blockly.JavaScript.ORDER_ADDITION],
    'MINUS': [' - ', Blockly.JavaScript.ORDER_SUBTRACTION],
    'MULTIPLY': [' * ', Blockly.JavaScript.ORDER_MULTIPLICATION],
    'DIVIDE': [' / ', Blockly.JavaScript.ORDER_DIVISION],
    'POWER': [null, Blockly.JavaScript.ORDER_COMMA]  // Handle power separately.
  };
  var tuple = OPERATORS[block.getFieldValue('OP')];
  var operator = ' ';
  var order = Blockly.JavaScript.ORDER_ATOMIC;
  if(tuple){
    operator = tuple[0];
    order = tuple[1];
  }
  var argument0 = Blockly.JavaScript.valueToCode(block, 'A', order) || '0';
  var argument1 = Blockly.JavaScript.valueToCode(block, 'B', order) || '0';
  var code;
  // Power in JavaScript requires a special case since it has no operator.
  if (!operator) {
    code = 'Math.pow(' + argument0 + ', ' + argument1 + ')';
    return [code, Blockly.JavaScript.ORDER_FUNCTION_CALL];
  }
  code = argument0 + operator + argument1;
  return [code, order];
};

Blockly.JavaScript.forBlock['bi_logic_compare'] = function(block) {
  // Comparison operator.
  var OPERATORS = {
    'EQ': '==',
    'NEQ': '!=',
    'LT': '<',
    'LTE': '<=',
    'GT': '>',
    'GTE': '>='
  };
  var operator = OPERATORS[block.getFieldValue('OP')];
  var order = (operator === '==' || operator === '!=') ?
      Blockly.JavaScript.ORDER_EQUALITY : Blockly.JavaScript.ORDER_RELATIONAL;
  var argument0 = Blockly.JavaScript.valueToCode(block, 'A', order) || '0';
  var argument1 = Blockly.JavaScript.valueToCode(block, 'B', order) || '0';
  var code = argument0 + ' ' + operator + ' ' + argument1;
  return [code, order];
};

Blockly.JavaScript.forBlock['bi_logic_operation'] = function(block) {
  // Operations 'and', 'or'.
  var operator = (block.getFieldValue('OP') === 'AND') ? '&&' : '||';
  var order = (operator === '&&') ? Blockly.JavaScript.ORDER_LOGICAL_AND :
      Blockly.JavaScript.ORDER_LOGICAL_OR;
  var argument0 = Blockly.JavaScript.valueToCode(block, 'A', order);
  var argument1 = Blockly.JavaScript.valueToCode(block, 'B', order);
  if (!argument0 && !argument1) {
    // If there are no arguments, then the return value is false.
    argument0 = 'false';
    argument1 = 'false';
  } else {
    // Single missing arguments have no effect on the return value.
    var defaultArgument = (operator === '&&') ? 'true' : 'false';
    if (!argument0) {
      argument0 = defaultArgument;
    }
    if (!argument1) {
      argument1 = defaultArgument;
    }
  }
  var code = argument0 + ' ' + operator + ' ' + argument1;
  return [code, order];
};
  
Blockly.JavaScript.forBlock['bi_try_catch'] = function(block) {
  var statement_try = Blockly.JavaScript.statementToCode(block, 'try');
  var statement_catch = Blockly.JavaScript.statementToCode(block, 'catch');
  var statement_finally = Blockly.JavaScript.statementToCode(block, 'finally');
  var text_parameter = block.getFieldValue('parameter');
  var code = 'try{\n'+statement_try+'\n} catch('+text_parameter+'){\n'+statement_catch+'\n} finally{\n'+statement_finally+"}\n";
  return code;
};

Blockly.JavaScript.forBlock['bi_catch'] = function(block) {
  var statement_catch = Blockly.JavaScript.statementToCode(block, 'catch');
  var text_parameter = block.getFieldValue('parameter');
  var code = 'catch('+text_parameter+'){\n'+statement_catch+'}\n';
  return code;
};

Blockly.JavaScript.forBlock['bi_throw'] = function(block) {
  var value_throw = Blockly.JavaScript.valueToCode(block, 'throw', Blockly.JavaScript.ORDER_ATOMIC);
  var code = 'throw '+value_throw+'\n';
  return code;
};

Blockly.JavaScript.forBlock['bi_yield'] = function(block) {
  var value_yield = Blockly.JavaScript.valueToCode(block, 'yield', Blockly.JavaScript.ORDER_ATOMIC);
  var checkbox_delegate = block.getFieldValue('delegate') === 'TRUE';
  var code = '';
  if(checkbox_delegate){
    code = 'yield* '
  } else{
    code = 'yield '    
  }
  code += value_yield+'\n';
  return code;
};

Blockly.JavaScript.forBlock['bi_yield_return'] = function(block) {
  var value_yield = Blockly.JavaScript.valueToCode(block, 'yield', Blockly.JavaScript.ORDER_ATOMIC);
  var checkbox_delegate = block.getFieldValue('delegate') === 'TRUE';
  var code = '';
  if(checkbox_delegate){
    code = 'yield* '
  } else{
    code = 'yield '    
  }
  code += value_yield;
  //return code;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
};

Blockly.JavaScript.forBlock['bi_export'] = function(block) {
  var statement_chain = Blockly.JavaScript.statementToCode(block, 'export');
  return 'export '+statement_chain
}

Blockly.JavaScript.forBlock['bi_import'] = function(block) {
//  var value_import = Blockly.JavaScript.valueToCode(block, 'import', Blockly.JavaScript.ORDER_ATOMIC);
  var codeArr = new Array(block.itemCount_-1);
  for (var n = 1; n < block.itemCount_; n++) {
    codeArr[n-1] = Blockly.JavaScript.valueToCode(block, 'items' + n,
        Blockly.JavaScript.ORDER_COMMA) || 'null';    
  }
  var value_from = Blockly.JavaScript.valueToCode(block, 'from', Blockly.JavaScript.ORDER_ATOMIC);
  var code = 'import '
  if(block.itemCount_ === 2){
    code += codeArr[0]
  } else{
    code += '{'+codeArr.join(',')+'}'
  }
  code += ' from '+value_from+'\n'
  return code
}

Blockly.JavaScript.forBlock['bi_import_as'] = function(block) {
  var text_import = block.getFieldValue('input');
  var text_as = block.getFieldValue('as');
  var code = text_import+' as '+text_as
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
}

// (b) dynamic import: regenerate `await <argument>` from bi_await.
Blockly.JavaScript.forBlock['bi_await'] = function(block) {
  var value_argument = Blockly.JavaScript.valueToCode(block, 'argument', Blockly.JavaScript.ORDER_ATOMIC);
  var code = 'await '+value_argument;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
}

// (b) dynamic import: regenerate `import(<source>)` from bi_import_dynamic.
Blockly.JavaScript.forBlock['bi_import_dynamic'] = function(block) {
  var value_source = Blockly.JavaScript.valueToCode(block, 'source', Blockly.JavaScript.ORDER_ATOMIC);
  var code = 'import('+value_source+')';
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
}

Blockly.JavaScript.forBlock['bi_code_part'] = function(block) {
  var text_code = block.getFieldValue('code');
  var code = text_code;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
};

Blockly.JavaScript.forBlock['bi_code_line'] = function(block) {
  var text_code = block.getFieldValue('code');
  var code = text_code+"\n";
  return code;
};

Blockly.JavaScript.forBlock['bi_access_field'] = function(block) {
  // Phase 2 (MIGRATION.md §3): v13 removed variableDB_. The fork resolved the
  // variable id via variableDB_.getName(id, NAME_TYPE); v13's field_variable
  // returns the variable name directly. Handle both via a guarded lookup.
  var varValue = block.getFieldValue('variable');
  var nameDB = Blockly.JavaScript.nameDB_ || Blockly.JavaScript.variableDB_;
  var value_variable = nameDB ? nameDB.getName(varValue, 'VARIABLE') : varValue;
  var text_field = block.getFieldValue('field');
  var value_input = Blockly.JavaScript.valueToCode(block, 'input', Blockly.JavaScript.ORDER_ATOMIC);
  var code = value_variable+"."+text_field+" = "+value_input+"\n";
  return code;
};

Blockly.JavaScript.forBlock['bi_set_to'] = function(block) {
  var text_code = block.getFieldValue('code');
  var value_input = Blockly.JavaScript.valueToCode(block, 'input', Blockly.JavaScript.ORDER_ATOMIC);
  var code = text_code+" = "+value_input+"\n";
  return code;
};

// Fix, init statements must be separated by a comma
Blockly.JavaScript.forBlock['bi_for'] = function(block) {
  // Phase 2 (MIGRATION.md §3): Generator.prototype.STATEMENT_PREFIX → JavaScript.STATEMENT_PREFIX (instance property)
  Blockly.JavaScript.STATEMENT_PREFIX = ', '
  var statement_init = Blockly.JavaScript.statementToCode(block, 'init');
  Blockly.JavaScript.STATEMENT_PREFIX = null;
  var value_test = Blockly.JavaScript.valueToCode(block, 'test', Blockly.JavaScript.ORDER_ATOMIC);
  Blockly.JavaScript.STATEMENT_PREFIX = ', '
  var statement_update = Blockly.JavaScript.statementToCode(block, 'update');
  Blockly.JavaScript.STATEMENT_PREFIX = null;
  var statement_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  // g on this REGEX means match all ocurences 
  statement_init = statement_init.replace(', ', '').replace(/\n {2}/g, '').trim();
  statement_update = statement_update.replace(', ', '').replace(/\n {2}/g, '').trim();
  var code = 'for( '+statement_init+'; '+value_test+'; '+statement_update+' ){\n'+statement_chain+'}\n';
  return code;
};

Blockly.JavaScript.forBlock['bi_for_in'] = function(block) {
  var text_var = block.getFieldValue('var');
  var value_array = Blockly.JavaScript.valueToCode(block, 'array', Blockly.JavaScript.ORDER_ATOMIC);
  var statement_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  var code = 'for(let '+text_var+' in '+value_array+'){\n'+statement_chain+'}\n';
  return code;
};

Blockly.JavaScript.forBlock['bi_switch'] = function(block) {
  var value_switch = Blockly.JavaScript.valueToCode(block, 'switch', Blockly.JavaScript.ORDER_ATOMIC);
  var statement_default = Blockly.JavaScript.statementToCode(block, 'default');
  var codeArr = new Array(block.itemCount_-1);
  for (var n = 1; n < block.itemCount_; n++) {
    codeArr[n-1] = Blockly.JavaScript.valueToCode(block, 'items' + n,
        Blockly.JavaScript.ORDER_COMMA) || 'null';    
  }
  var code = 'switch(' + value_switch + '){\n' + codeArr.join('\n') + '\ndefault: ' + statement_default +'}\n';
  return code;
}

Blockly.JavaScript.forBlock['bi_case'] = function(block) {
  var value_case = Blockly.JavaScript.valueToCode(block, 'case', Blockly.JavaScript.ORDER_ATOMIC);
  var statement_st = Blockly.JavaScript.statementToCode(block, 'statement');  
  var code = 'case '+value_case+':' + statement_st //+ '\n';
  return [code, Blockly.JavaScript.ORDER_ATOMIC];  
}

Blockly.JavaScript.forBlock['bi_continue'] = function(block) {
  return '\ncontinue\n'
}

Blockly.JavaScript.forBlock['bi_break'] = function(block) {
  return '\nbreak\n'  
}

Blockly.JavaScript.forBlock['bi_s1'] = function(block) {
  // Create a list with any number of elements of any type.
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var codeArr = new Array(block.itemCount_); // block.itemCount_);
  for (var n = 0; n < block.itemCount_; n++) {
    // code[n] = Blockly.JavaScript.valueToCode(block, 'ADD' + n,
    //     Blockly.JavaScript.ORDER_COMMA) || 'null';
    // TODO: Fix the naming on the AddSubGroup block and use code above
    codeArr[n] = //Blockly.JavaScript.valueToCode(block, 'items' + n,
    //    Blockly.JavaScript.ORDER_COMMA) || 'null';
    Blockly.JavaScript.statementToCode(block, 'items' + n) || '';
  }
  var chain = "";
  if(value_chain !== ""){
    chain = "\n  ."+value_chain.trim();
  }
  //var code = text_name.substr(1, text_name.length-2) + '(' + codeArr.join(', ') + ')' + chain;
  var code = 'for(' + codeArr.join(', ') + '){' + chain+'}\n';
  //return [code, Blockly.JavaScript.ORDER_ATOMIC];
  return code;
};

Blockly.JavaScript.forBlock['bi_call_statement'] = function(block) {
  // Create a list with any number of elements of any type.
  var text_name = block.getFieldValue('NAME');
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var codeArr = new Array(block.itemCount_-1);
  for (var n = 1; n < block.itemCount_; n++) {
    // code[n] = Blockly.JavaScript.valueToCode(block, 'ADD' + n,
    //     Blockly.JavaScript.ORDER_COMMA) || 'null';
    // TODO: Fix the naming on the AddSubGroup block and use code above
    codeArr[n-1] = Blockly.JavaScript.valueToCode(block, 'items' + n,
        Blockly.JavaScript.ORDER_COMMA) || 'null';
  }
  var chain = "";
  if(value_chain !== ""){
    chain = "."+value_chain.trim();
  }
  //var code = text_name.substr(1, text_name.length-2) + '(' + codeArr.join(', ') + ')' + chain;
  var code = text_name + '(' + codeArr.join(', ') + ')' + chain+'\n';
  //return [code, Blockly.JavaScript.ORDER_ATOMIC];
  return code;
};

Blockly.JavaScript.forBlock['bi_call'] = function(block) {
  // Create a list with any number of elements of any type.
  var text_name = block.getFieldValue('NAME');
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var codeArr = new Array(block.itemCount_-1);
  for (var n = 1; n < block.itemCount_; n++) {
    // code[n] = Blockly.JavaScript.valueToCode(block, 'ADD' + n,
    //     Blockly.JavaScript.ORDER_COMMA) || 'null';
    // TODO: Fix the naming on the AddSubGroup block and use code above
    codeArr[n-1] = Blockly.JavaScript.valueToCode(block, 'items' + n,
        Blockly.JavaScript.ORDER_COMMA) || 'null';
  }
  var chain = "";
  if(value_chain !== ""){
    chain = "."+value_chain.trim();
  }
  //var code = text_name.substr(1, text_name.length-2) + '(' + codeArr.join(', ') + ')' + chain;
  var code = text_name + '(' + codeArr.join(', ') + ')' + chain;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_direct_call_editable'] = function(block) {
  var value_function = Blockly.JavaScript.valueToCode(block, 'function', Blockly.JavaScript.ORDER_ATOMIC);
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var codeArr = new Array(block.itemCount_-1); // block.itemCount_);
  for (var n = 1; n < block.itemCount_; n++) {
    // code[n] = Blockly.JavaScript.valueToCode(block, 'ADD' + n,
    //     Blockly.JavaScript.ORDER_COMMA) || 'null';
    // TODO: Fix the naming on the AddSubGroup block and use code above
    codeArr[n-1] = Blockly.JavaScript.valueToCode(block, 'items' + n,
        Blockly.JavaScript.ORDER_COMMA) || 'null';
  }
  var chain = "";
  if(value_chain !== ""){
    chain = "\n  ."+value_chain.trim();
  }
  //var code = text_name.substr(1, text_name.length-2) + '(' + codeArr.join(', ') + ')' + chain;
  var code = '(' + value_function + ')(' + codeArr.join(', ') + ')' + chain+'\n';
  //return [code, Blockly.JavaScript.ORDER_ATOMIC];
  return code;
};

Blockly.JavaScript.forBlock['bi_direct_call_editable_return'] = function(block) {
  var value_function = Blockly.JavaScript.valueToCode(block, 'function', Blockly.JavaScript.ORDER_ATOMIC);
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var codeArr = new Array(block.itemCount_-1); // block.itemCount_);
  for (var n = 1; n < block.itemCount_; n++) {
    // code[n] = Blockly.JavaScript.valueToCode(block, 'ADD' + n,
    //     Blockly.JavaScript.ORDER_COMMA) || 'null';
    // TODO: Fix the naming on the AddSubGroup block and use code above
    codeArr[n-1] = Blockly.JavaScript.valueToCode(block, 'items' + n,
        Blockly.JavaScript.ORDER_COMMA) || 'null';
  }
  var chain = "";
  if(value_chain !== ""){
    chain = "\n  ."+value_chain.trim();
  }
  //var code = text_name.substr(1, text_name.length-2) + '(' + codeArr.join(', ') + ')' + chain;
  var code = '(' + value_function + ')(' + codeArr.join(', ') + ')' + chain;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};
  
Blockly.JavaScript.forBlock['bi_call_editable'] = function(block) {
  var text_name = block.getFieldValue('NAME');
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var codeArr = new Array(block.itemCount_-1); // block.itemCount_);
  for (var n = 1; n < block.itemCount_; n++) {
    // code[n] = Blockly.JavaScript.valueToCode(block, 'ADD' + n,
    //     Blockly.JavaScript.ORDER_COMMA) || 'null';
    // TODO: Fix the naming on the AddSubGroup block and use code above
    codeArr[n-1] = Blockly.JavaScript.valueToCode(block, 'items' + n,
        Blockly.JavaScript.ORDER_COMMA) || 'null';
  }
  var chain = "";
  if(value_chain !== ""){
    chain = "\n  ."+value_chain.trim();
  }
  //var code = text_name.substr(1, text_name.length-2) + '(' + codeArr.join(', ') + ')' + chain;
  var code = text_name + '(' + codeArr.join(', ') + ')' + chain+'\n';
  //return [code, Blockly.JavaScript.ORDER_ATOMIC];
  return code;
};

Blockly.JavaScript.forBlock['bi_call_editable_return'] = function(block) {
  var text_name = block.getFieldValue('NAME');
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var codeArr = new Array(block.itemCount_-1); // block.itemCount_);
  for (var n = 1; n < block.itemCount_; n++) {
    // code[n] = Blockly.JavaScript.valueToCode(block, 'ADD' + n,
    //     Blockly.JavaScript.ORDER_COMMA) || 'null';
    // TODO: Fix the naming on the AddSubGroup block and use code above
    codeArr[n-1] = Blockly.JavaScript.valueToCode(block, 'items' + n,
        Blockly.JavaScript.ORDER_COMMA) || 'null';
  }
  var chain = "";
  if(value_chain !== ""){
    chain = "\n  ."+value_chain.trim();
  }
  //var code = text_name.substr(1, text_name.length-2) + '(' + codeArr.join(', ') + ')' + chain;
  var code = text_name + '(' + codeArr.join(', ') + ')' + chain;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_function_return'] = function(block) {
  //var text_name = block.getFieldValue('name');
  var function_type = block.getFieldValue('function_type');
  var text_name = block.getFieldValue('name');
  var text_args = block.getFieldValue('args');
  var statements_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  var chain = statements_chain;
  var code = function_type+text_name+'(';
  code += text_args + '){\n' + chain +'}\n';

  //return [code, Blockly.JavaScript.ORDER_NONE];
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_function'] = function(block) {
  var text_name = block.getFieldValue('name');
  var function_type = block.getFieldValue('function_type');
  var text_args = block.getFieldValue('args');
  var statements_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  var chain = statements_chain;
  var code = function_type+text_name+'(';    
  code += text_args + '){\n' + chain +'}\n';
  return code;
};

Blockly.JavaScript.forBlock['bi_return'] = function(block) {
  var value_ret = Blockly.JavaScript.valueToCode(block, 'ret', Blockly.JavaScript.ORDER_ATOMIC);
  var code = 'return '+value_ret+'\n';
  //return [code, Blockly.JavaScript.ORDER_ATOMIC];
  return code;
};

Blockly.JavaScript.forBlock['bi_maps_set'] = function(block) {
  var text_name = block.getFieldValue('name');
  var text_val = block.getFieldValue('val');
  var statements_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  var chain = statements_chain;
  var code = 'set '+text_name+'(';
  code += text_val + '){\n' + chain +'}\n';

  //return [code, Blockly.JavaScript.ORDER_NONE];
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_maps_get'] = function(block) {
  var text_name = block.getFieldValue('name');
  var statements_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  var chain = statements_chain;
  var code = 'get ' + text_name+'(';
  code += '){\n' + chain +'}\n';

  //return [code, Blockly.JavaScript.ORDER_NONE];
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};
  
Blockly.JavaScript.forBlock['bi_var'] = function(block) {
  var var_type = block.getFieldValue('var_type');
  var text_var = block.getFieldValue('var');
  var value_val = Blockly.JavaScript.valueToCode(block, 'val', Blockly.JavaScript.ORDER_ATOMIC);
  var code = var_type+' '+text_var;
  if(value_val === ''){
    code += '\n';
  } else{
    code +=' = '+value_val +'\n';
  }
  //return [code, Blockly.JavaScript.ORDER_NONE];
  return code;
};

Blockly.JavaScript.forBlock['bi_var_name'] = function(block) {
  var text_name = block.getFieldValue('NAME');
  var code = text_name;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_new'] = function(block) {
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var chain = value_chain.trim();
  var code = "new "+chain;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_anonymous_class'] = function(block) {
  var text_name = block.getFieldValue('NAME');
  var text_extends = block.getFieldValue('extends');
  var statement_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  var code = 'class '+text_name
  if(text_extends !== '')
    code += ' extends '+text_extends
  code += '{\n'+statement_chain+'}';
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_class'] = function(block) {
  var text_name = block.getFieldValue('NAME');
  var text_extends = block.getFieldValue('extends');
  var statement_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  var code = 'class '+text_name
  if(text_extends !== '')
    code += ' extends '+text_extends
  code += '{\n'+statement_chain+'}\n';
  //return [code, Blockly.JavaScript.ORDER_ATOMIC];
  return code;
};

Blockly.JavaScript.forBlock['bi_static'] = function(block) {
  var statement_chain = Blockly.JavaScript.statementToCode(block, 'static');
  return 'static '+statement_chain
}

Blockly.JavaScript.forBlock['bi_get'] = function(block) {
  var statement_chain = Blockly.JavaScript.statementToCode(block, 'get');
  return 'get '+statement_chain
}

Blockly.JavaScript.forBlock['bi_set'] = function(block) {
  var statement_chain = Blockly.JavaScript.statementToCode(block, 'set');
  return 'set '+statement_chain
}

Blockly.JavaScript.forBlock['bi_field'] = function(block) {
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var text_name = block.getFieldValue('NAME');
  var chain = '';
  if(value_chain !== ''){
    if(value_chain[0] === '['){
      chain = value_chain.trim();
    } else{
      chain = '.'+value_chain.trim();
    }
  }
  var code = text_name+chain+'\n';
  //return [code, Blockly.JavaScript.ORDER_ATOMIC];
  return code;
};

Blockly.JavaScript.forBlock['bi_field_return'] = function(block) {
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var text_name = block.getFieldValue('NAME');
  var chain = '';
  if(value_chain !== ''){
    if(value_chain[0] === '['){
      chain = value_chain.trim();
    } else{
      chain = '.'+value_chain.trim();
    }
  }
  var code = text_name+chain;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_string_return'] = function(block) {
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var text_name = block.getFieldValue('NAME');
  var chain = '';
  if(value_chain !== ''){
    if(value_chain[0] === '['){
      chain = value_chain.trim();
    } else{
      chain = '.'+value_chain.trim();
    }
  }
  var code = '"'+text_name+'"'+chain;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_index'] = function(block) {
  var value_chain = Blockly.JavaScript.valueToCode(block, 'chain', Blockly.JavaScript.ORDER_ATOMIC);
  var value_index = Blockly.JavaScript.valueToCode(block, 'index', Blockly.JavaScript.ORDER_ATOMIC);  
  var chain = '';
  if(value_chain !== ''){
    chain = '.'+value_chain.trim();
  }
  var code = '['+value_index+']'+chain;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_adaptor'] = function(block) {
  var statements_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  var chain = statements_chain.trim();
  var code = chain;
  //var code = statements_chain;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_statement'] = function(block) {
  var statements_chain = Blockly.JavaScript.statementToCode(block, 'chain');
  var chain = statements_chain.trim();
  var code = chain;
  //var code = statements_chain;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_unary'] = function(block) {
  function isLetter(c) {
    return c.toLowerCase() !== c.toUpperCase();
  }
  var value_expression = Blockly.JavaScript.valueToCode(block, 'expression', Blockly.JavaScript.ORDER_ATOMIC);
  var text_operator = block.getFieldValue('operator');
  if(isLetter(text_operator[0])){
    text_operator += ' '; 
  }
  var code = text_operator+value_expression +'\n';
  //return [code, Blockly.JavaScript.ORDER_ATOMIC];
  return code;
};

Blockly.JavaScript.forBlock['bi_unary_return'] = function(block) {
  function isLetter(c) {
    return c.toLowerCase() !== c.toUpperCase();
  }
  var value_expression = Blockly.JavaScript.valueToCode(block, 'expression', Blockly.JavaScript.ORDER_ATOMIC);
  var text_operator = block.getFieldValue('operator');
  if(isLetter(text_operator[0])){
    text_operator += ' '; 
  }
  var code = text_operator+value_expression;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};
  
Blockly.JavaScript.forBlock['bi_unary_postfix'] = function(block) {
  function isLetter(c) {
    return c.toLowerCase() !== c.toUpperCase();
  }
  var value_expression = Blockly.JavaScript.valueToCode(block, 'expression', Blockly.JavaScript.ORDER_ATOMIC);
  var text_operator = block.getFieldValue('operator');
  if(isLetter(text_operator[0])){
    text_operator += ' '; 
  }
  var code = value_expression+text_operator+'\n';
  //return [code, Blockly.JavaScript.ORDER_ATOMIC];
  return code;
};

Blockly.JavaScript.forBlock['bi_unary_postfix_return'] = function(block) {
  function isLetter(c) {
    return c.toLowerCase() !== c.toUpperCase();
  }
  var value_expression = Blockly.JavaScript.valueToCode(block, 'expression', Blockly.JavaScript.ORDER_ATOMIC);
  var text_operator = block.getFieldValue('operator');
  if(isLetter(text_operator[0])){
    text_operator += ' '; 
  }
  var code = value_expression+text_operator;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return code;
};

Blockly.JavaScript.forBlock['bi_spread'] = function(block) {
  var value_name = Blockly.JavaScript.valueToCode(block, 'arg_array', Blockly.JavaScript.ORDER_ATOMIC);
  var code = '...'+value_name;
  return [code, Blockly.JavaScript.ORDER_ATOMIC];
  //return [code, Blockly.JavaScript.ORDER_NONE];
  //return code;
};

// print with a console selector: console.log or console1.log.
Blockly.JavaScript.forBlock['bi_print'] = function(block) {
  var value_text = Blockly.JavaScript.valueToCode(block, 'TEXT', Blockly.JavaScript.ORDER_NONE) || "''";
  var console_name = block.getFieldValue('CONSOLE');
  var code = console_name + '.log(' + value_text + ');\n';
  return code;
};
return Blockly.JavaScript;}
