// Runtime audit: everything here is read from the live scene graph / renderer / audio graph (verification test 8 -> scene-stats.json).
import * as THREE from 'three';
import { texInfo, registry } from './materials.js';

const texDesc = (t) => { if (!t) return null; const img = t.image; const info = texInfo.get(t.uuid); const isCanvas = !!(img && typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement) || !!t.isCanvasTexture; const isData = !!t.isDataTexture;
  return { file: info ? info.file : (img && img.currentSrc ? img.currentSrc.replace(location.origin + '/', '') : null), width: img ? img.width : 0, height: img ? img.height : 0, anisotropy: t.anisotropy, canvas: isCanvas, dataTexture: isData, fileBacked: !!(info ? info.file : img && img.currentSrc) && !isCanvas && !isData }; };
const EXEMPT = /glass|ocean|water|lantern|lamp|glow|head|tail|brake|reverse|cluster|window-lit|particle/i;

export function sceneStats(game) {
  const { gfx, world, G } = game; const r = gfx.renderer; const gl = r.getContext(); const out = { generatedAt: new Date().toISOString(), source: 'live runtime (src/stats.js)' };
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'); out.gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown'; out.userAgent = navigator.userAgent; out.resolution = [r.domElement.width, r.domElement.height]; out.maxAnisotropy = r.capabilities.getMaxAnisotropy();
  // ---- pipeline (live objects, not the config)
  const csm = gfx.csm; const P = out.pipeline = Object.assign({}, gfx.pipeline);
  P.live = { csmCascades: csm ? csm.lights.length : 0, csmShadowMapSize: csm && csm.lights[0] ? csm.lights[0].shadow.mapSize.x : 0, csmLightsCastShadow: csm ? csm.lights.every(l => l.castShadow) : false, aoPass: gfx.ao ? gfx.ao.constructor.name : null, aoEnabled: !!(gfx.ao && gfx.ao.enabled !== false), composerMultisampling: gfx.composer ? gfx.composer.multisampling : 0, composerPasses: gfx.composer ? gfx.composer.passes.map(p => p.name || p.constructor.name) : [], shadowMapEnabled: r.shadowMap.enabled, environmentMap: !!gfx.scene.environment, motionBlur: !!gfx.mb, godRays: !!gfx.godrays };
  // ---- scene graph
  let meshes = 0, tris = 0, instanced = 0, lights = { directional: 0, spot: 0, point: 0, hemisphere: 0, ambient: 0 }; const mats = new Map();
  gfx.scene.traverse(o => { if (o.isLight) { if (o.isDirectionalLight) lights.directional++; else if (o.isSpotLight) lights.spot++; else if (o.isPointLight) lights.point++; else if (o.isHemisphereLight) lights.hemisphere++; else lights.ambient++; }
    if (!o.isMesh && !o.isPoints) return; meshes++; const g = o.geometry; const n = g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0); const c = o.isInstancedMesh ? o.count : 1; if (o.isInstancedMesh) instanced += c; tris += n * c;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { if (!m) continue; const e = mats.get(m) || { mat: m, meshes: 0, tris: 0 }; e.meshes++; e.tris += n * c; mats.set(m, e); } });
  out.scene = { meshes, sceneTriangles: Math.round(tris), instancedObjects: instanced, lights, materials: mats.size, renderInfo: { calls: r.info.render.calls, triangles: r.info.render.triangles, geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: r.info.programs ? r.info.programs.length : 0 } };
  // ---- materials audit (world materials near the track)
  const list = []; let fail = [];
  for (const { mat: m, meshes: mc, tris: mt } of mats.values()) { const name = m.name || m.type; const e = { name, type: m.type, meshes: mc, triangles: Math.round(mt), set: m.userData.pbrSet || null };
    if (m.userData.layers) { e.layers = Object.entries(m.userData.layers).map(([k, l]) => ({ name: k, albedo: texDesc(l.map), normal: texDesc(l.normalMap) })); e.triplanar = !!m.userData.triplanar; }
    else { e.albedo = texDesc(m.map); e.normal = texDesc(m.normalMap); if (m.alphaMap) e.alpha = texDesc(m.alphaMap); }
    e.foliage = !!m.userData.foliage; e.translucency = !!m.userData.foliage && (m.userData.pkeys || []).some(k => /foliage|trans/.test(k)); e.vehicle = /^car-/.test(name) || !!m.userData.vehicle; e.exempt = EXEMPT.test(name) || m.isShaderMaterial || m.isMeshBasicMaterial || e.vehicle || !!m.userData.exempt;
    if (!e.exempt) { const pairs = e.layers ? e.layers.map(l => [l.albedo, l.normal, l.name]) : [[e.albedo, e.normal, name]]; for (const [a, nrm, nm] of pairs) { const minRes = /asphalt/i.test(nm) ? 2048 : 1024; const ok = a && nrm && a.fileBacked && nrm.fileBacked && Math.min(a.width, a.height) >= minRes && Math.min(nrm.width, nrm.height) >= minRes; if (!ok) fail.push(`${name}/${nm}: albedo ${a ? a.file + ' ' + a.width + 'px' : 'none'}, normal ${nrm ? nrm.file + ' ' + nrm.width + 'px' : 'none'} (min ${minRes})`); } }
    list.push(e); }
  list.sort((a, b) => b.triangles - a.triangles); out.materials = list; out.materialAudit = { checked: list.filter(e => !e.exempt).length, exempt: list.filter(e => e.exempt).map(e => e.name), failures: fail };
  const roadMat = list.find(e => /asphalt/i.test(e.name)); out.roadAnisotropy = roadMat && roadMat.albedo ? roadMat.albedo.anisotropy : 0; out.pipeline.anisotropyRoad = out.roadAnisotropy;
  out.triplanarCliff = list.some(e => e.triplanar); out.foliageTranslucency = list.some(e => e.foliage && e.translucency);
  // ---- cars (from the live views, or the showroom car)
  const carStat = (c, model) => { let t = 0; const ms = new Set(); let interior = false; c.root.traverse(o => { if (!o.isMesh) return; const g = o.geometry; t += g.index ? g.index.count / 3 : g.attributes.position.count / 3; ms.add(o.material); if (/interior|seat/i.test(o.material.name || '')) interior = true; });
    const inChassis = (n) => { for (let p = n.parent; p; p = p.parent) if (p === c.chassis) return true; return false; };
    return { model, lod0Triangles: Math.round(t), distinctMaterials: ms.size, materialNames: [...ms].map(m => m.name || m.type), wheels: c.wheels.length, wheelsParentedToChassis: c.wheels.every(w => inChassis(w.hub)), cockpitInterior: interior, steeringWheelNode: c.steeringWheel ? c.steeringWheel.name : null, steeringWheelInScene: !!(c.steeringWheel && inChassis(c.steeringWheel)), steeringWheelAngle: c.steeringWheel ? +c.steeringWheel.rotation.z.toFixed(3) : null }; };
  out.cars = {}; if (G) { for (const v of G.views) if (!out.cars[v.model]) out.cars[v.model] = carStat(v.car, v.model); if (G.showCar && G.showCar.root.parent) out.cars[G.showCar.stats.model] = out.cars[G.showCar.stats.model] || carStat(G.showCar, G.showCar.stats.model); }
  // ---- world content
  const W = world; out.track = { lengthM: +(W.T.N * W.T.ds).toFixed(1), samples: W.T.N, checkpoints: W.T.checkpoints.length, zones: W.T.zoneRanges.map((z, k) => ({ zone: 'Z' + (k + 1), from: z.from, to: z.to, lengthM: Math.round(((z.to - z.from + W.T.N) % W.T.N) * W.T.ds) })) };
  out.village = W.stats.village; out.flora = W.stats.flora; out.props = W.stats.props; out.scatter = W.stats.scatter; out.water = W.stats.water; out.road = W.stats.road; out.nightLights = { lamps: W.lamps.length, pooledPointLights: W.night.pool.length, activePointLights: W.night.pool.filter(p => p.light.visible).length, lampEmissive: W.lampMaterial ? W.lampMaterial.emissiveIntensity : 0 };
  // prop density per 100 m of track, per zone (objects whose nearest track sample is within 40 m)
  { const cnt = [0, 0, 0, 0]; for (const o of W.objects) { const n = W.T.nearest(o.x, o.z, 40); if (n) cnt[W.T.zone[n.i]]++; } out.propDensityPer100m = out.track.zones.map((z, k) => +(cnt[k] / (z.lengthM / 100)).toFixed(1)); }
  if (G && G.audio && G.audio.describe) { const a = G.audio.describe(); a.playerEngine = G.audio.player ? { model: G.race ? G.race.player.model : null, rpmBands: G.audio.player.bands.length, audioBufferLoops: G.audio.player.bands.every(b => b.src.buffer instanceof AudioBuffer && b.src.loop), bufferDurations: G.audio.player.bands.map(b => +b.src.buffer.duration.toFixed(3)) } : null; out.audio = a; }
  out.registryMaterials = registry.size;
  return out;
}
