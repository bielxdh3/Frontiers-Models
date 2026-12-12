// Copies the runtime libraries from node_modules into vendor/ so the game runs offline from any static server.
import fs from 'node:fs'; import path from 'node:path';
const cp = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.cpSync(a, b, { recursive: true }); };
cp('node_modules/three/build/three.module.js', 'vendor/three/build/three.module.js');
if (fs.existsSync('node_modules/three/build/three.core.js')) cp('node_modules/three/build/three.core.js', 'vendor/three/build/three.core.js');
for (const f of ['csm/CSM.js', 'csm/CSMFrustum.js', 'csm/CSMShader.js', 'loaders/RGBELoader.js', 'postprocessing/Pass.js', 'utils/BufferGeometryUtils.js'])
  cp('node_modules/three/examples/jsm/' + f, 'vendor/three/examples/jsm/' + f);
cp('node_modules/three/LICENSE', 'vendor/three/LICENSE');
cp('node_modules/postprocessing/build/index.js', 'vendor/postprocessing/index.js'); cp('node_modules/postprocessing/LICENSE.md', 'vendor/postprocessing/LICENSE.md');
cp('node_modules/n8ao/dist/N8AO.js', 'vendor/n8ao/N8AO.js');
for (const l of ['LICENSE', 'LICENSE.md']) if (fs.existsSync('node_modules/n8ao/' + l)) cp('node_modules/n8ao/' + l, 'vendor/n8ao/' + l);
console.log('vendored');
