// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React, { Component } from 'react';
import 'codemirror/lib/codemirror.css';
import 'codemirror/mode/javascript/javascript';

// Phase 1: react-codemirror (JedWatson, React 15-only) -> react-codemirror2.
// No default export and no getCodeMirror(); the CodeMirror instance is captured
// through the editorDidMount callback (see render below).
import { UnControlled as CodeMirror } from 'react-codemirror2';

//var CodeMirror = require('react-codemirror');
//require('codemirror/lib/codemirror.css');
//require('codemirror/mode/javascript/javascript');

class Editor2 extends Component {
  constructor() {
    super();
    this.state = {
      code: window._BIDE.blockly_code,
    };
  }
  updateCode(newCode) {
      this.setState({
          code: newCode,
      });
  }
  componentDidMount() {
    //console.log("Editor2");
    // window._BIDE.editor2 is captured through the editorDidMount callback in
    // render(): react-codemirror2 exposes no getCodeMirror() (MIGRATION.md §4 step 8).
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
      readOnly: true,
      lineNumbers: true,
      mode: "javascript"
    };
    return (
      <div style={style1}>
        <CodeMirror editorDidMount={editor => { window._BIDE.editor2 = editor; }} style={style2} value={this.state.code}
        options={options} />
      </div>
    );
  }
}

export default Editor2;