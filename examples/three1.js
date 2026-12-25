// three.js example — the library is loaded AT RUNTIME with dynamic import().
//
// three's ESM build has no default export; everything (Scene,
// WebGLRenderer, Mesh, ...) is a named export, so the module namespace
// itself acts like the classic THREE global: THREE.Scene, THREE.Mesh, ...
//
// bi_run() wraps await-containing generated code in an async IIFE (eval runs
// a script, where a top-level `await` would be a syntax error).
//
// NOTE: the block parser's `new` only supports a plain identifier callee
// (new Foo()), not a member callee (new THREE.Foo()). So each constructor we
// need is aliased to a local name first, then constructed from that.

var THREE = await import('https://cdn.jsdelivr.net/npm/three@0.188.0/+esm');

var Scene = THREE.Scene;
var PerspectiveCamera = THREE.PerspectiveCamera;
var WebGLRenderer = THREE.WebGLRenderer;
var Mesh = THREE.Mesh;
var BoxGeometry = THREE.BoxGeometry;
var MeshBasicMaterial = THREE.MeshBasicMaterial;

var scene = new Scene();
var camera = new PerspectiveCamera(60, 1, 0.1, 100);
camera.position.z = 3;

var renderer = new WebGLRenderer();
renderer.setSize(300, 300);
pane1.appendChild(renderer.domElement);

// A spinning-free static cube (MeshBasicMaterial needs no lights).
var cube = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: 0x4a90d9 }));
scene.add(cube);

renderer.render(scene, camera);

console1.log('three.js r' + THREE.REVISION + ' rendered');