// SVG.js example — the library is loaded AT RUNTIME with dynamic import().
//
// `await` needs an async context, but eval() runs a script, so bi_run()
// wraps await-containing generated code in an async IIFE automatically.
//
// The jsDelivr "+esm" build of @svgdotjs/svg.js exposes its factory as the
// named export SVG (no default export), hence the two-step load below.
// NOTE: destructuring (const { SVG } = ...) is not supported by the block
// parser yet, so the named export is read with a member access instead.
//
// The SVG gets EXPLICIT pixel dimensions (like the snapsvg examples) so it is
// visible regardless of pane1's resolved width: size('100%','100%') sets
// width="100%", which collapses to 0 when the container's width has not been
// laid out yet.

var svgmod = await import('https://cdn.jsdelivr.net/npm/@svgdotjs/svg.js@3.2.12/+esm');
var SVG = svgmod.SVG;

var draw = SVG();
draw.addTo(pane1);
draw.size(300, 300);

// A rounded rectangle.
var rect = draw.rect(120, 80);
rect.round(8, 8);
rect.move(40, 30);
rect.fill('#4a90d9');
rect.stroke({ color: '#2c5f8a', width: 3 });

// A circle.
var circle = draw.circle(30);
circle.center(210, 70);
circle.fill('#e67e22');

// A label.
var label = draw.text('SVG.js via import()');
label.move(40, 130);
label.font({ family: 'Verdana', size: 16 });
label.fill('#333333');

console1.log('SVG.js drawn: ' + draw.node.childNodes.length + ' shapes');