import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/trackdef.js', import.meta.url),'utf8');
const m = src.match(/CONTROL_POINTS = (\[[\s\S]*?\]);/);
const points = eval(m[1]);
const out = {name:'Costa Verde Circuit', controlPoints: points, zoneControlBounds:{z1:[0,5],z2:[5,14],z3:[14,22],z4:[22,26]}, bridgeCenter:[-758,475], seaY:0};
fs.writeFileSync(new URL('../track.json', import.meta.url), JSON.stringify(out,null,2));
console.log('wrote track.json', points.length);
