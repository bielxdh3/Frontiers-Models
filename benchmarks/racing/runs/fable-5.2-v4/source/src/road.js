// Road ribbon, shoulders, kerbs, sidewalks, barriers and the bridge — all extruded from the track sampler (same data as the physics).
import * as THREE from 'three';
import { GB } from './geo.js';
import { register, patch } from './materials.js';
import { WALL, WALL_HEIGHT } from './track.js';
import { wrap, clamp, smoothstep, hash2 } from './util.js';

export function roadMaterial(assets, T) {
  const s = assets.set('asphalt_04'); const m = new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normalMap, roughnessMap: assets.texture(s.arm), aoMap: assets.texture(s.arm), roughness: 1, metalness: 0, envMapIntensity: 0.8 });
  m.normalScale.set(1.25, 1.25); m.userData.pbrSet = 'asphalt_04'; m.name = 'road-asphalt';
  const a2 = assets.set('asphalt_02'), sand = assets.set('coast_sand_01');
  const U = { tAsph2: { value: a2.map }, tDmg: { value: assets.texture('assets/foliage/AsphaltDamageSet001/AsphaltDamageSet001_Color.jpg', { srgb: true }) }, tDmgOp: { value: assets.texture('assets/foliage/AsphaltDamageSet001/AsphaltDamageSet001_Opacity.jpg') }, tSandR: { value: sand.map }, uStartS: { value: T.startIndex * T.ds }, uLen: { value: T.length } };
  m.userData.extraMaps = ['asphalt_02', 'AsphaltDamageSet001', 'coast_sand_01'];
  patch(m, 'road', sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRoad; attribute vec4 aMark; varying vec4 vRoad; varying vec4 vMark;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRoad = aRoad; vMark = aMark;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tAsph2, tDmg, tDmgOp, tSandR; uniform float uStartS, uLen; varying vec4 vRoad; varying vec4 vMark; float roadRoughMul; float paintAmt;
      float lineAA(float d, float w) { float aa = fwidth(d) * 1.2; return 1.0 - smoothstep(w - aa, w + aa, abs(d)); }`)
      .replace('#include <map_fragment>', `
        float lat = vRoad.x, sM = vRoad.y, hw = vRoad.z; float alat = abs(lat);
        vec3 a1 = texture2D(map, vMapUv).rgb; vec3 a2c = texture2D(tAsph2, vMapUv * 0.73 + 0.37).rgb;
        float macro = texture2D(tDmgOp, vMapUv * 0.031).r; float macro2 = texture2D(map, vMapUv * 0.083).g;
        vec3 alb = mix(a1, a2c * 0.9, smoothstep(0.25, 0.8, macro) * 0.55); alb *= 0.78 + 0.5 * macro2;
        // patched repairs / cracks from a scanned damage atlas
        vec2 duv = vMapUv * vec2(0.19, 0.045) + vec2(0.13, 0.0); float dop = texture2D(tDmgOp, duv).r * smoothstep(0.55, 0.75, texture2D(map, vMapUv * 0.017 + 0.5).r);
        alb = mix(alb, texture2D(tDmg, duv).rgb * 0.55, dop * 0.8);
        // rubbered racing line
        float rub = vMark.x * (1.0 - smoothstep(0.6, 2.4, abs(lat - vMark.y))) * (0.65 + 0.35 * macro2); alb *= 1.0 - 0.42 * rub; roadRoughMul = 1.0 - 0.25 * rub;
        // painted markings (worn by the asphalt grain)
        float wear = smoothstep(0.18, 0.5, a1.g * 1.6 + macro * 0.3);
        float edgeL = lineAA(alat - (hw - 0.32), 0.075);
        float dash = step(fract(sM / 9.0), 0.34); float center = lineAA(lat, 0.06) * dash * vMark.w;
        float ds = sM - uStartS; ds -= uLen * floor(ds / uLen + 0.5);
        float chk = step(0.0, ds) * step(ds, 1.2) * step(alat, hw - 0.4); float cb = mod(floor(lat / 0.4) + floor(ds / 0.4), 2.0);
        // grid boxes (6 slots, staggered)
        float grid = 0.0; for (int k = 0; k < 6; k++) { float gs = -(6.0 + 8.0 * float(k)); float gl = (mod(float(k), 2.0) < 0.5 ? -2.6 : 2.6); float dx = lat - gl, dz = ds - gs;
          float front = lineAA(dz, 0.07) * step(abs(dx), 1.25); float sides = lineAA(abs(dx) - 1.25, 0.06) * step(dz, 0.0) * step(-1.6, dz); grid = max(grid, max(front, sides)); }
        paintAmt = max(max(edgeL, center), grid) * (0.55 + 0.45 * wear);
        alb = mix(alb, vec3(0.86, 0.85, 0.80), paintAmt);
        alb = mix(alb, mix(vec3(0.05), vec3(0.9), cb), chk * 0.92); paintAmt = max(paintAmt, chk);
        // wind-blown sand creeping over the asphalt edge (waterfront)
        float sn = texture2D(tDmgOp, vMapUv * vec2(0.09, 0.021) + 0.4).r + macro2 * 0.6;
        float sandW = vMark.z * smoothstep(hw - 2.6, hw - 0.1, alat + sn * 1.9 - 0.6); sandW = clamp(sandW, 0.0, 1.0);
        alb = mix(alb, texture2D(tSandR, vMapUv * 1.3).rgb, sandW * 0.92); roadRoughMul = mix(roadRoughMul, 1.25, sandW);
        diffuseColor.rgb *= alb;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * roadRoughMul * mix(1.0, 0.72, paintAmt), 0.05, 1.0);');
  });
  return register(m);
}

export function shoulderMaterial(assets) {
  const L = { gravel: assets.set('gravel_floor_02'), sand: assets.set('coast_sand_rocks_02'), forest: assets.set('forest_ground_04') };
  const m = new THREE.MeshStandardMaterial({ map: L.gravel.map, normalMap: L.gravel.normalMap, roughness: 0.95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: 0.5 });
  m.userData.pbrSet = 'shoulder-blend'; m.userData.layers = L; m.name = 'road-shoulder';
  const U = { tS: { value: L.sand.map }, tF: { value: L.forest.map }, nS: { value: L.sand.normalMap }, nF: { value: L.forest.normalMap } };
  patch(m, 'shoulder', sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; varying vec4 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = aW;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tS, tF, nS, nF; varying vec4 vW;')
      .replace('#include <map_fragment>', `vec3 w3 = vW.xyz / max(1e-4, vW.x + vW.y + vW.z);
        vec3 alb = texture2D(map, vMapUv).rgb * w3.x + texture2D(tS, vMapUv).rgb * w3.y + texture2D(tF, vMapUv).rgb * w3.z;
        alb *= 0.75 + 0.5 * texture2D(map, vMapUv * 0.11).g; diffuseColor.rgb *= alb;
        float nz = texture2D(map, vMapUv * 0.37).r; diffuseColor.a *= smoothstep(0.0, 0.55, vW.w + (nz - 0.5) * 0.5 * (1.0 - vW.w));`)
      .replace('#include <normal_fragment_maps>', `vec3 mapN = (texture2D(normalMap, vNormalMapUv).xyz * w3.x + texture2D(nS, vNormalMapUv).xyz * w3.y + texture2D(nF, vNormalMapUv).xyz * w3.z) * 2.0 - 1.0; mapN.xy *= normalScale; normal = normalize(tbn * mapN);`);
  });
  return register(m);
}

export function buildRoad(T, H, assets, scene, aiLine = null) {
  const N = T.N; const group = new THREE.Group(); group.name = 'road'; const stats = {};
  const mats = {
    road: roadMaterial(assets, T), shoulder: shoulderMaterial(assets),
    kerb: assets.pbr('concrete_wall_008', { vertexColors: true, repeat: 1 }),
    sidewalk: assets.pbr('stone_tiles_02', { vertexColors: true }),
    stone: assets.pbr('stone_wall_04', { vertexColors: true }), seawall: assets.pbr('plastered_stone_wall', { vertexColors: true }),
    metal: assets.pbr('metal_plate', { color: 0xb8bcc0, rough: 0.55, metal: 0.85, side: THREE.DoubleSide, arm: false }),
    wood: assets.pbr('weathered_planks', { vertexColors: true }), bridge: assets.pbr('stone_brick_wall_001', { vertexColors: true }),
    concrete: assets.pbr('concrete_wall_008', { color: 0xc9c4b8 }),
  };
  const add = (gb, mat, name, shadow = true) => { if (!gb.count) return null; const mesh = new THREE.Mesh(gb.build(), mat); mesh.name = name; mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; group.add(mesh); stats[name] = gb.triangles; return mesh; };
  // ---------------- asphalt ribbon (chunked for culling)
  const COLS = 10; const CHUNK = 120;
  for (let c0 = 0; c0 < N; c0 += CHUNK) {
    const c1 = Math.min(N, c0 + CHUNK); const rows = c1 - c0 + 1; const n = rows * (COLS + 1);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), aRoad = new Float32Array(n * 4), aMark = new Float32Array(n * 4); const idx = []; let k = 0;
    for (let r = 0; r < rows; r++) {
      const i = wrap(c0 + r, N); const sM = (c0 + r) * T.ds; const hw = T.hw[i]; const g = T.grade[i], b = Math.tan(T.bank[i]);
      let nx = -(T.tx[i] * g) - T.rx[i] * b, nz = -(T.tz[i] * g) - T.rz[i] * b, ny = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const z1 = T.zone[i] === 0 ? 1 : 0; const sandAmt = z1 * smoothstep(T.zoneRanges[0].from, T.zoneRanges[0].from + 40, i) * (1 - smoothstep(T.zoneRanges[0].to - 40, T.zoneRanges[0].to, i));
      const rub = aiLine ? aiLine.rubber[i] : 0, ll = aiLine ? aiLine.lat[i] : 0; const centerOn = (T.zone[i] === 2 || T.bridge[i] > 0.5) ? 0 : 1;
      for (let cI = 0; cI <= COLS; cI++) { const lat = -hw + 2 * hw * cI / COLS; pos[k * 3] = T.x[i] + T.rx[i] * lat; pos[k * 3 + 1] = T.y[i] + lat * b; pos[k * 3 + 2] = T.z[i] + T.rz[i] * lat; nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz; uv[k * 2] = lat / 5.5; uv[k * 2 + 1] = sM / 5.5; aRoad[k * 4] = lat; aRoad[k * 4 + 1] = sM; aRoad[k * 4 + 2] = hw; aRoad[k * 4 + 3] = T.zone[i]; aMark[k * 4] = rub; aMark[k * 4 + 1] = ll; aMark[k * 4 + 2] = sandAmt; aMark[k * 4 + 3] = centerOn; k++; }
    }
    for (let r = 0; r < rows - 1; r++) for (let cI = 0; cI < COLS; cI++) { const a = r * (COLS + 1) + cI, b2 = a + 1, c = a + COLS + 1, d = c + 1; idx.push(a, b2, c, b2, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aRoad', new THREE.BufferAttribute(aRoad, 4)); g.setAttribute('aMark', new THREE.BufferAttribute(aMark, 4)); g.setIndex(idx); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mats.road); mesh.receiveShadow = true; mesh.name = 'asphalt'; mesh.matrixAutoUpdate = false; group.add(mesh);
  }
  stats.asphalt = N * COLS * 2;
  // ---------------- shoulders (alpha-faded onto the terrain), sidewalks, kerbs
  const sh = new GB(), shW = [], swk = new GB(), kerb = new GB(); swk.useColor = true; kerb.useColor = true;
  for (let side = 0; side < 2; side++) {
    const sg = side === 0 ? -1 : 1;
    // shoulder strip: columns at hw, hw+0.5*sh, hw+sh-0.3, hw+sh+1.3 (alpha 0)
    let prev = null;
    for (let r = 0; r <= N; r++) {
      const i = wrap(r, N); const hw = T.hw[i], s2 = T.shoulder[side][i];
      if (T.sidewalk[side][i] || T.bridge[i] > 0.5) { prev = null; continue; }
      const z = T.zone[i]; const wG = z === 1 ? 1 : (z === 3 ? 0.25 : 0.15), wS = z === 0 ? 1 : 0, wF = z === 3 ? 1 : 0;
      const lats = [hw - 0.25, hw + 0.15, hw + s2 * 0.55, hw + s2 + 0.2, hw + s2 + 1.6], al = [0, 1, 1, 0.8, 0]; const row = [];
      for (let q = 0; q < lats.length; q++) { const lat = sg * lats[q]; const y = T.profileY(i, lat) + (q === 0 ? 0.012 : 0.02) - (q === 4 ? 0.02 : 0); const vi = sh.vert(T.x[i] + T.rx[i] * lat, y, T.z[i] + T.rz[i] * lat, 0, 1, 0, lats[q] / 2.6, r * T.ds / 2.6); shW.push(wG, wS, wF, al[q]); row.push(vi); }
      if (prev) for (let q = 0; q < lats.length - 1; q++) { side === 1 ? sh.idx.push(prev[q], prev[q + 1], row[q], prev[q + 1], row[q + 1], row[q]) : sh.idx.push(prev[q], row[q], prev[q + 1], prev[q + 1], row[q], row[q + 1]); }
      prev = row;
    }
    // sidewalks (village): granite curb + stone tiles, raised 0.14 m (same step the physics profile uses)
    prev = null;
    for (let r = 0; r <= N; r++) {
      const i = wrap(r, N); if (!T.sidewalk[side][i]) { prev = null; continue; }
      const hw = T.hw[i], s2 = T.shoulder[side][i]; const lats = [hw - 0.02, hw + 0.02, hw + 0.32, hw + 0.34, hw + s2 + 0.35, hw + s2 + 0.4]; const ys = [-0.02, 0.14, 0.14, 0.14, 0.14, -0.6]; const cols = [0.82, 0.82, 0.82, 1, 1, 0.8]; const row = [];
      for (let q = 0; q < lats.length; q++) { const lat = sg * lats[q]; const y = T.y[i] + lat * Math.tan(T.bank[i]) + ys[q]; swk.color(cols[q] * 0.95, cols[q] * 0.93, cols[q] * 0.9); row.push(swk.vert(T.x[i] + T.rx[i] * lat, y, T.z[i] + T.rz[i] * lat, q === 1 ? -sg * T.rx[i] : 0, q === 1 ? 0.2 : 1, q === 1 ? -sg * T.rz[i] : 0, (lats[q] + (q >= 1 ? 0.16 : 0)) / 1.6, r * T.ds / 1.6)); }
      if (prev) for (let q = 0; q < lats.length - 1; q++) { side === 1 ? swk.idx.push(prev[q], prev[q + 1], row[q], prev[q + 1], row[q + 1], row[q]) : swk.idx.push(prev[q], row[q], prev[q + 1], prev[q + 1], row[q], row[q + 1]); }
      prev = row;
    }
    // racing kerbs: 1 m wide, slightly raised, red / white blocks
    prev = null;
    for (let r = 0; r <= N; r++) {
      const i = wrap(r, N); if (!T.kerb[side][i]) { prev = null; continue; }
      const hw = T.hw[i]; const lats = [hw - 1.05, hw - 0.85, hw - 0.1, hw + 0.12], ys = [0.004, 0.035, 0.05, 0.0]; const red = Math.floor(r / 2) % 2 === 0; const row = [];
      red ? kerb.color(0.62, 0.07, 0.05) : kerb.color(0.86, 0.86, 0.82);
      for (let q = 0; q < 4; q++) { const lat = sg * lats[q]; row.push(kerb.vert(T.x[i] + T.rx[i] * lat, T.y[i] + lat * Math.tan(T.bank[i]) + ys[q], T.z[i] + T.rz[i] * lat, 0, 1, 0, lats[q] / 2, r * T.ds / 2)); }
      if (prev && prev.red === red) for (let q = 0; q < 3; q++) { side === 1 ? kerb.idx.push(prev[q], prev[q + 1], row[q], prev[q + 1], row[q + 1], row[q]) : kerb.idx.push(prev[q], row[q], prev[q + 1], prev[q + 1], row[q], row[q + 1]); }
      else if (prev) { // colour change: duplicate row with previous colour
        prev.red ? kerb.color(0.62, 0.07, 0.05) : kerb.color(0.86, 0.86, 0.82); const row2 = [];
        for (let q = 0; q < 4; q++) { const lat = sg * lats[q]; row2.push(kerb.vert(T.x[i] + T.rx[i] * lat, T.y[i] + lat * Math.tan(T.bank[i]) + ys[q], T.z[i] + T.rz[i] * lat, 0, 1, 0, lats[q] / 2, r * T.ds / 2)); }
        for (let q = 0; q < 3; q++) { side === 1 ? kerb.idx.push(prev[q], prev[q + 1], row2[q], prev[q + 1], row2[q + 1], row2[q]) : kerb.idx.push(prev[q], row2[q], prev[q + 1], prev[q + 1], row2[q], row2[q + 1]); }
      }
      row.red = red; prev = row;
    }
  }
  if (sh.count) { const g = sh.build(); g.setAttribute('aW', new THREE.Float32BufferAttribute(shW, 4)); const mesh = new THREE.Mesh(g, mats.shoulder); mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.name = 'shoulders'; mesh.matrixAutoUpdate = false; group.add(mesh); stats.shoulders = sh.triangles; }
  add(swk, mats.sidewalk, 'sidewalks'); const km = add(kerb, mats.kerb, 'kerbs', false); if (km) { mats.kerb.polygonOffset = true; mats.kerb.polygonOffsetFactor = -1; mats.kerb.polygonOffsetUnits = -1; }
  // ---------------- barriers
  const frame = (i, lat) => { const y = T.profileY(i, lat); return { p: [T.x[i] + T.rx[i] * lat, y, T.z[i] + T.rz[i] * lat], r: [T.rx[i], 0, T.rz[i]], u: [0, 1, 0], t: [T.tx[i], T.grade[i], T.tz[i]] }; };
  const walls = { stone: new GB(), seawall: new GB(), metal: new GB(), wood: new GB(), bridge: new GB(), concrete: new GB() };
  for (const k in walls) { walls[k].uvScale = 2; walls[k].useColor = true; }
  const barrierRuns = [];
  for (let side = 0; side < 2; side++) {
    const sg = side === 0 ? -1 : 1; let r = 0;
    // find a start index where the type changes so runs do not straddle the seam
    let st = 0; for (let i = 0; i < N; i++) if (T.wallType[side][i] !== T.wallType[side][wrap(i - 1, N)]) { st = i; break; }
    while (r < N) {
      const i0 = wrap(st + r, N); const type = T.wallType[side][i0]; let len = 1; while (r + len < N && T.wallType[side][wrap(st + r + len, N)] === type) len++;
      barrierRuns.push({ side, type, from: i0, len });
      const frames = []; const stepN = 2;
      for (let q = 0; q <= len; q += stepN) { const i = wrap(i0 + Math.min(q, len), N); const off = T.wallOff[side][i]; if (off > 1e5) continue; const f = frame(i, sg * off); f.i = i; f.sg = sg; frames.push(f); }
      if (frames.length > 1) {
        if (type === WALL.LOWWALL || type === WALL.SEAWALL || type === WALL.PARAPET) {
          const h = WALL_HEIGHT[type]; const gb = type === WALL.SEAWALL ? walls.seawall : (type === WALL.PARAPET ? walls.bridge : walls.stone); const w = 0.46;
          const c = sg * (w / 2); const prof = [[c - 0.23, -0.5], [c - 0.23, h - 0.12], [c - 0.29, h - 0.12], [c - 0.29, h], [c + 0.29, h], [c + 0.29, h - 0.12], [c + 0.23, h - 0.12], [c + 0.23, -0.5]];
          gb.color(1, 1, 1); gb.extrude(sg > 0 ? prof.slice().reverse().map(p => [p[0], p[1]]) : prof, frames);
          // end caps
          for (const fr of [frames[0], frames[frames.length - 1]]) { const P = (x, y) => [fr.p[0] + fr.r[0] * x, fr.p[1] + y, fr.p[2] + fr.r[2] * x]; const a = P(c - 0.23, -0.5), b = P(c + 0.23, -0.5), cc = P(c + 0.23, h), d = P(c - 0.23, h); gb.quad(a, b, cc, d); gb.quad(b, a, d, cc); }
        } else if (type === WALL.GUARDRAIL) {
          const gb = walls.metal; const x0 = sg * 0.05; const prof = [[x0, 0.44], [x0 - sg * 0.05, 0.49], [x0, 0.56], [x0, 0.63], [x0 - sg * 0.05, 0.70], [x0, 0.75]];
          gb.extrude(prof, frames);
          for (let q = 0; q < frames.length; q++) { const fr = frames[q]; gb.push(); gb.translate(fr.p[0] + fr.r[0] * sg * 0.13, fr.p[1], fr.p[2] + fr.r[2] * sg * 0.13); gb.rotY(Math.atan2(fr.t[0], fr.t[2])); gb.box(0, 0.2, 0, 0.09, 1.1, 0.07, 'b'); gb.pop(); }
          const cg = walls.concrete; cg.color(1, 1, 1); const fp = [[sg * -0.12, -0.3], [sg * -0.12, 0.1], [sg * 0.34, 0.1], [sg * 0.34, -0.3]]; cg.extrude(sg > 0 ? fp.slice().reverse() : fp, frames);
        } else if (type === WALL.FENCE) {
          const gb = walls.wood; gb.color(0.8, 0.74, 0.66);
          for (const yy of [0.42, 0.82]) { const x0 = sg * 0.12; const prof = [[x0 - 0.03, yy - 0.06], [x0 - 0.03, yy + 0.06], [x0 + 0.03, yy + 0.06], [x0 + 0.03, yy - 0.06], [x0 - 0.03, yy - 0.06]]; gb.extrude(sg > 0 ? prof.slice().reverse() : prof, frames); }
          for (let q = 0; q < frames.length; q++) { const fr = frames[q]; gb.push(); gb.translate(fr.p[0] + fr.r[0] * sg * 0.2, fr.p[1], fr.p[2] + fr.r[2] * sg * 0.2); gb.cyl(0, 0, -0.4, 1.02 + 0.06 * hash2(fr.i, 3), 0.075, 0.065, 7, true); gb.pop(); }
        }
      }
      r += len;
    }
  }
  add(walls.stone, mats.stone, 'walls-stone'); add(walls.seawall, mats.seawall, 'walls-sea'); add(walls.metal, mats.metal, 'guardrails'); add(walls.wood, mats.wood, 'fences'); add(walls.concrete, mats.concrete, 'rail-footings');
  // ---------------- bridge structure (stone viaduct): deck sides, piers down to the terrain, arches
  const [b0, b1] = T.bridgeRange; const bg = walls.bridge; bg.color(1, 1, 1);
  const deckFrames = []; for (let i = b0 - 6; i <= b1 + 6; i += 2) deckFrames.push(frame(wrap(i, N), 0));
  for (const sg of [-1, 1]) { const hw = T.hw[b0] + 1.25; const prof = sg < 0 ? [[-hw, 0.0], [-hw, -1.1], [-hw + 0.9, -1.5]] : [[hw - 0.9, -1.5], [hw, -1.1], [hw, 0.0]]; bg.extrude(prof, deckFrames); }
  bg.extrude([[T.hw[b0] + 0.35, -1.5], [-(T.hw[b0] + 0.35), -1.5]], deckFrames);
  const span = 18; const piers = []; for (let i = b0 + 4; i <= b1 - 4; i += span) piers.push(i); const lastGap = b1 - 4 - piers[piers.length - 1]; if (lastGap > 6) piers.push(b1 - 4);
  for (const pi of piers) { const i = wrap(pi, N); const ground = H.heightAt(T.x[i], T.z[i]); const top = T.y[i] - 1.4; if (top - ground < 0.5) continue; bg.push(); bg.translate(T.x[i], 0, T.z[i]); bg.rotY(Math.atan2(T.tx[i], T.tz[i])); const hw = T.hw[i] + 1.0;
    bg.box(0, (top + ground - 2) / 2, 0, hw * 2, top - ground + 2, 2.2, 'b'); bg.box(0, top - 0.25, 0, hw * 2 + 0.5, 0.5, 2.7, ''); bg.box(0, ground + 0.4, 0, hw * 2 + 0.8, 1.6, 3.2, 'b'); bg.pop(); }
  // arches between piers (spandrel walls with a circular intrados)
  for (let q = 0; q < piers.length - 1; q++) {
    const pa = piers[q], pb = piers[q + 1]; const L = pb - pa; const rise = Math.min(L * 0.42, 7.5);
    for (const sg of [-1, 1]) {
      let prevT = null, prevB = null;
      for (let s2 = 0; s2 <= L; s2++) { const i = wrap(pa + s2, N); const t = (s2 / L) * 2 - 1; const lat = sg * (T.hw[i] + 1.0); const yTop = T.y[i] - 1.45; const yBot = yTop - 0.5 - rise * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
        const pT = [T.x[i] + T.rx[i] * lat, yTop, T.z[i] + T.rz[i] * lat], pB = [pT[0], yBot, pT[2]];
        if (prevT) { sg > 0 ? bg.quad(prevB, pB, pT, prevT, [(s2 - 1) / 2, yBot / 2, s2 / 2, yTop / 2]) : bg.quad(pB, prevB, prevT, pT, [(s2 - 1) / 2, yBot / 2, s2 / 2, yTop / 2]); }
        prevT = pT; prevB = pB; }
    }
    let pl = null, pr = null; // intrados
    for (let s2 = 0; s2 <= L; s2++) { const i = wrap(pa + s2, N); const t = (s2 / L) * 2 - 1; const hw = T.hw[i] + 1.0; const yBot = T.y[i] - 1.95 - rise * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
      const l = [T.x[i] - T.rx[i] * hw, yBot, T.z[i] - T.rz[i] * hw], r2 = [T.x[i] + T.rx[i] * hw, yBot, T.z[i] + T.rz[i] * hw]; if (pl) bg.quad(pl, pr, r2, l); pl = l; pr = r2; }
  }
  // abutment wing walls anchoring the deck into the terrain
  for (const [ai, dir] of [[b0, -1], [b1, 1]]) { const i = wrap(ai + dir * 1, N); bg.push(); bg.translate(T.x[i], 0, T.z[i]); bg.rotY(Math.atan2(T.tx[i], T.tz[i])); const hw = T.hw[i] + 1.3; bg.box(0, T.y[i] - 4.2, dir * 2.5, hw * 2 + 1.2, 8, 7, 'bt'); bg.pop(); }
  add(walls.bridge, mats.bridge, 'bridge');
  scene.add(group);
  return { group, mats, stats, barrierRuns };
}
