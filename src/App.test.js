import React from 'react';
import ReactDOM from 'react-dom';
import App from './App';

it('renders without crashing', () => {
  const div = document.createElement('div');
  // Header/Blockly1 query the live document (document.getElementById, refs that
  // read offsetHeight), so the container must be attached to the document for
  // the mount lifecycle to succeed.
  document.body.appendChild(div);
  ReactDOM.render(<App />, div);
  ReactDOM.unmountComponentAtNode(div);
  document.body.removeChild(div);
});
