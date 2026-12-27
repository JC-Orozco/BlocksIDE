// Help inspect Blockly blocks generated XML

//foo.split(/\d/)

var workspace = Blockly.getMainWorkspace()

var xmlDom = Blockly.Xml.workspaceToDom(workspace);
var xmlText = Blockly.Xml.domToPrettyText(xmlDom);
console1.log(xmlText);