// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import 'codemirror/lib/codemirror.css';
import 'codemirror/mode/javascript/javascript';

// Phase 1: react-codemirror (JedWatson, React 15-only) -> react-codemirror2.
// It has no default export and no getCodeMirror(); the CodeMirror instance is
// captured through the editorDidMount callback (see render below).
import { UnControlled as CodeMirror } from 'react-codemirror2';
//import { walk } from 'acorn/dist/walk.js';

import { parseCode } from '../lib/js2blocks.js';

//var CodeMirror = require('react-codemirror');
//require('codemirror/lib/codemirror.css');
//require('codemirror/mode/javascript/javascript');

//var app_this
class Editor1 extends Component {
  constructor() {
    super();
    //app_this = this;
    this.state = {
      code: window._BIDE.code
    };
  }
  updateCode(newCode) {
    this.setState({
        code: newCode,
    });
    window._BIDE.code = newCode
    parseCode(newCode)
    window._BIDE.code_prev = window._BIDE.code;
  }
  componentDidMount() {
    //console.log(walk)
    //console.log(walk.recursive)
    // window._BIDE.editor1 is captured through the editorDidMount callback in
    // render(): react-codemirror2 exposes no getCodeMirror() (the old JedWatson
    // react-codemirror did). MIGRATION.md §4 step 8.
    // Check if old code == newCOde do not execute. Save old code
    if(window._BIDE.code_prev !== this.state.code){
      parseCode(this.state.code)
      window._BIDE.code_prev = window._BIDE.code;
    }
  }
  render() {
    var style1 = {
      //height: "100vh;", // Full screen 
      height: "300px",
      //"min-height": "100vh",
      width: "100%",
      display: "flex",
      padding: "0px",
      //"align-content": "stretch",
    };
    var style2 = {
      //flex: 1
      //width: "350px", // This is not responding, it does take the value from the css
      //flex: "flex-grow"
    };
    var options = {
      lineNumbers: true,
      mode: "javascript"
    };
    return (
      <div style={style1}>
        <CodeMirror
          style={style2}
          editorDidMount={editor => { window._BIDE.editor1 = editor; }}
          value={this.state.code}
          onChange={(editor, data, value) => {
            // react-codemirror2 calls back (editor, change, value); the old
            // JedWatson react-codemirror called back (value, change) and
            // ignored programmatic setValue edits (change.origin === 'setValue').
            if (data && data.origin !== 'setValue') {
              this.updateCode(value);
            }
          }}
          options={options}
        />
      </div>
    );
  }
}

export default Editor1;