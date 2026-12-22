// Scene, asset and pipeline audit (spec 13.1.8). Everything is read from the
// running game's scene graph, renderer, GL state and audio graph, and written to
// verification/scene-stats.json.
import fs from 'node:fs';
import path from 'node:path';
import { open } from '../lib/harness.mjs';

// remembers each shader's source so a material's live program can be inspected
const KEEP_SOURCES = `(() => {
  const proto = WebGL2RenderingContext.prototype;
  const source = proto.shaderSource, attach = proto.attachShader;
  proto.shaderSource = function (shader, text) { shader.__source = text; return source.call(this, shader, text); };
  proto.attachShader = function (program, shader) { (program.__sources ||= []).push(shader.__source || ''); return attach.call(this, program, shader); };
})();`;

async function auditInPage() {
  const g = window.__game;
  const THREE = await import('three');
  const { N8AOPass } = await import('n8ao');
  const renderer = g.renderer, gl = renderer.getContext();
  g.state.manual = true;
  g.game.startRace({ intro: false });
  g.advance(240); // countdown then racing: every pass and cascade drawn
  g.chase.toggle(); g.advance(5); g.chase.toggle(); g.advance(5);

  const list = (m) => (Array.isArray(m) ? m : [m]);
  const triangles = (mesh) => {
    const geo = mesh.geometry;
    return ((geo.index ? geo.index.count : geo.attributes.position.count) / 3) * (mesh.isInstancedMesh ? mesh.count : 1);
  };
  const program = (material) => (renderer.properties.get(material).currentProgram?.program.__sources || []).join('\n');

  // ------------------------------------------------------------ the two cars
  const cars = {};
  for (const id of ['aurora', 'falco']) {
    const index = g.fleet.rigs.findIndex((r) => r.group.userData.car === id);
    const rig = g.fleet.rigs[index], car = g.race.entries[index].car;
    rig.setDetail(true);
    let tris = 0;
    const materials = new Map();
    rig.group.traverse((o) => {
      const flame = rig.flames.includes(o), contactShadow = o.parent === rig.group && o.geometry?.type === 'PlaneGeometry';
      if (!o.isMesh || flame || contactShadow) return;
      tris += triangles(o);
      for (const m of list(o.material)) materials.set(m.uuid, m.name || m.type);
    });
    const wheelNodes = rig.group.children.filter((c) => c.userData.wheel && c.parent === rig.group);
    const keep = { steer: car.steer, delta: car.delta, spin: car.wheelSpin };
    Object.assign(car, { steer: 1, delta: 0.4, wheelSpin: 1 });
    rig.update(car, 0, 0);
    const a = { wheel: rig.steeringWheel.rotation.z, yaw: wheelNodes[0].rotation.y, spin: wheelNodes[0].children.find((c) => c.name === 'spin').rotation.x };
    Object.assign(car, { steer: -1, delta: -0.4, wheelSpin: 2 });
    rig.update(car, 0, 0);
    const b = { wheel: rig.steeringWheel.rotation.z, yaw: wheelNodes[0].rotation.y, spin: wheelNodes[0].children.find((c) => c.name === 'spin').rotation.x };
    Object.assign(car, { steer: keep.steer, delta: keep.delta, wheelSpin: keep.spin });
    rig.update(car, 0, 0);
    let cockpitTris = 0;
    rig.cockpit.traverse((o) => { if (o.isMesh) cockpitTris += triangles(o); });
    cars[id] = {
      lod0Triangles: Math.round(tris),
      materials: materials.size,
      materialNames: [...new Set(materials.values())],
      wheelNodes: wheelNodes.map((w) => w.name),
      frontWheelSteerRad: +(a.yaw - b.yaw).toFixed(3),
      wheelSpinRad: +(a.spin - b.spin).toFixed(3),
      cockpit: {
        node: rig.cockpit.name,
        triangles: Math.round(cockpitTris),
        steeringWheelNode: !!rig.cockpit.getObjectByName('steering-wheel'),
        steeringWheelSweepRad: +(a.wheel - b.wheel).toFixed(3)
      }
    };
  }

  // ------------------------------------------------------------ pipeline
  const post = g.stage.post, csm = g.stage.atmosphere.csm;
  const ao = post.ao && post.composer.passes.includes(post.ao) && post.ao instanceof N8AOPass && post.ao.enabled !== false;
  const beauty = post.ao?.beautyRenderTarget;
  const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic');
  const gpuAniso = (texture) => {
    const handle = renderer.properties.get(texture).__webglTexture;
    if (!handle) return 0;
    const previous = gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.bindTexture(gl.TEXTURE_2D, handle);
    const value = gl.getTexParameter(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT);
    gl.bindTexture(gl.TEXTURE_2D, previous);
    return value;
  };
  let road = null, cliff = null, leaves = null;
  g.stage.road.traverse((o) => { if (o.isMesh && o.material.map?.userData.source?.includes('asphalt_04')) road = o.material; });
  g.stage.scene.traverse((o) => {
    if (o.isMesh && o.name === 'cliff') cliff = o.material;
    if (o.isMesh && o.material.name === 'foliage') leaves = o.material;
  });
  const pipeline = {
    quality: g.stage.quality,
    csm: { cascades: csm.lights.length, shadowMaps: csm.lights.map((l) => ({ size: l.shadow.mapSize.x, allocated: l.shadow.map?.width ?? 0, casting: l.castShadow })) },
    ambientOcclusion: ao ? { pass: 'N8AO', radius: post.ao.configuration.aoRadius, intensity: post.ao.configuration.intensity, samples: post.ao.configuration.aoSamples } : null,
    toneMapping: { renderer: renderer.toneMapping === THREE.AgXToneMapping ? 'AgX' : renderer.toneMapping, inOutputShader: program(post.grade.material).includes('color = AgXToneMapping(color);'), exposure: renderer.toneMappingExposure },
    antialiasing: { msaaSamples: beauty?.samples ?? 0, gpuMultisampled: !!(beauty && renderer.properties.get(beauty).__webglMultisampledFramebuffer), passes: post.composer.passes.map((p) => p.constructor.name) },
    roadAnisotropy: road ? { texture: road.map.anisotropy, gpu: gpuAniso(road.map), max: renderer.capabilities.getMaxAnisotropy() } : null,
    triplanarCliff: cliff ? { material: cliff.name, inProgram: program(cliff).includes('rockSlope') && program(cliff).includes('rock = cx * bl.x') } : null,
    foliageTranslucency: leaves ? { material: leaves.name, inProgram: program(leaves).includes('float backlit = pow(') } : null
  };

  // ------------------------------------------------------------ materials of the static world
  const rows = new Map();
  const roots = { terrain: g.stage.terrain, road: g.stage.road, barriers: g.stage.barriers, environment: g.stage.environment.group };
  for (const [root, object] of Object.entries(roots)) object.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of list(o.material)) {
      const key = `${root}:${m.uuid}`;
      const row = rows.get(key) || { root, material: m.name || m.type, meshes: 0, triangles: 0, m, mesh: o.name };
      row.meshes++;
      row.triangles += Math.round(triangles(o));
      rows.set(key, row);
    }
  });
  const sources = (textures) => textures.flatMap((t) => t.userData.sources || [t.userData.source || null]);
  // a texture that came from no file, or is a canvas, counts as procedural
  const isProcedural = (t) => !!t && (!(t.userData.source || t.userData.sources) || t.image instanceof HTMLCanvasElement || t.image instanceof OffscreenCanvas);
  const materials = [...rows.values()].map(({ root, material, meshes, triangles: tris, m, mesh }) => {
    const row = { root, material, exampleMesh: mesh, meshes, triangles: tris };
    if (m.isShaderMaterial && m.transparent) return { ...row, excluded: m.name === 'ocean' ? 'water' : 'emissive effect' };
    if (mesh === 'start-light') return { ...row, excluded: 'emissive lamp' };
    const uniforms = renderer.properties.get(m).uniforms || {};
    const albedo = uniforms.aDiff?.value || uniforms.gDiff?.value || m.map;
    const normal = uniforms.aNor?.value || uniforms.gNor?.value || m.normalMap;
    const asphalt = albedo && sources([albedo]).some((s) => s?.includes('asphalt'));
    const size = albedo && normal ? Math.min(albedo.image.width, albedo.image.height, normal.image.width, normal.image.height) : 0;
    const albedoFiles = albedo ? sources([albedo]) : [];
    const normalFiles = normal ? sources([normal]) : [];
    const fileBacked = albedoFiles.length > 0 && normalFiles.length > 0 && [...albedoFiles, ...normalFiles].every((s) => s?.startsWith('assets/'));
    const procedural = isProcedural(albedo) || isProcedural(normal);
    const need = asphalt ? 2048 : 1024;
    return {
      ...row,
      albedo: albedoFiles, normal: normalFiles,
      resolution: size, required: need,
      anisotropy: albedo?.anisotropy ?? 0,
      procedural,
      pass: fileBacked && !procedural && size >= need
    };
  });

  // ------------------------------------------------------------ village and woods
  const track = g.world.track;
  const zoneOf = (x, z) => track.zoneAt(track.project(x, z, -1, {}).s);
  const tally = (items, key) => items.reduce((t, item) => ((t[key(item)] = (t[key(item)] || 0) + 1), t), {});
  const z3 = g.scenery.buildings.filter((b) => track.zoneAt(b.s) === 'Z3');
  const village = {
    units: z3.length,
    distinctUnits: new Set(z3.map((b) => [b.type, b.w.toFixed(1), b.d.toFixed(1), b.floors, b.color, b.roof].join())).size,
    archetypes: tally(z3, (b) => b.type),
    rows: tally(z3, (b) => `row ${b.row}`)
  };
  const inZ4 = (list) => list.filter((o) => zoneOf(o.x, o.z) === 'Z4');
  const woods = {
    trees: tally(inZ4(g.scenery.trees), (t) => t.species),
    shrubs: inZ4(g.scenery.shrubs).length,
    groundcover: inZ4(g.scenery.grass).length
  };

  // non-flora props within 50 m of the road, per 100 m of each zone
  const metres = {}, placed = {};
  for (let s = 0; s < track.length; s++) metres[track.zoneAt(s)] = (metres[track.zoneAt(s)] || 0) + 1;
  for (const o of g.scenery.props) {
    const p = track.project(o.x, o.z, -1, {});
    if (Math.abs(p.d) <= 50) placed[track.zoneAt(p.s)] = (placed[track.zoneAt(p.s)] || 0) + 1;
  }
  const propsPer100m = Object.fromEntries(Object.entries(metres).map(([zone, m]) => [zone, +(((placed[zone] || 0) / m) * 100).toFixed(1)]));

  // ------------------------------------------------------------ engine audio
  const mixer = g.audio.mixer;
  const engines = Object.fromEntries(Object.entries(mixer.manifest.engines).map(([car, e]) => [car, Object.fromEntries(['on', 'off'].map((layer) => [layer,
    e[layer].map((band) => ({ rpm: band.rpm, file: band.file, seconds: +(mixer.buffers[band.file]?.duration ?? 0).toFixed(2), audioBuffer: mixer.buffers[band.file] instanceof AudioBuffer }))]))]));
  const voice = g.audio.voices.find((v) => v.player);
  const layers = voice ? [...voice.motor.on, ...voice.motor.off] : [];
  const audio = {
    engines,
    playerVoice: voice ? {
      car: g.race.player.car.spec.id, onBands: voice.motor.on.length, offBands: voice.motor.off.length,
      loopingBuffers: layers.every((b) => b.loop.source instanceof AudioBufferSourceNode && b.loop.source.loop && b.loop.source.buffer instanceof AudioBuffer)
    } : null
  };

  return {
    generated: new Date().toISOString(),
    renderer: { drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs.length },
    cars, pipeline, materials, village, woods, propsPer100m, audio,
    scenery: Object.fromEntries(Object.entries(g.scenery).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length]))
  };
}

export async function auditSuite(suite, { out }) {
  const session = await open({ query: '?quality=high&time=golden', init: KEEP_SOURCES });
  const { page } = session;
  try {
    await page.keyboard.press('ArrowDown'); // a key press unlocks audio
    await page.waitForFunction(() => window.__game.audio.stats().state === 'running', null, { timeout: 15000 });
    const stats = await page.evaluate(auditInPage);
    fs.writeFileSync(path.join(out, 'scene-stats.json'), JSON.stringify(stats, null, 2));

    for (const [id, car] of Object.entries(stats.cars)) {
      suite.check(`${id}: at least 15,000 LOD0 triangles`, car.lod0Triangles >= 15000, `${car.lod0Triangles}`);
      suite.check(`${id}: at least 6 distinct materials`, car.materials >= 6, `${car.materials}: ${car.materialNames.join(', ')}`);
      suite.check(`${id}: four chassis-parented wheel nodes that steer and spin`, car.wheelNodes.length === 4 && Math.abs(car.frontWheelSteerRad) > 0.5 && Math.abs(car.wheelSpinRad) > 0.5, car.wheelNodes.join(', '));
      suite.check(`${id}: cockpit interior with a rotating steering wheel`, car.cockpit.triangles > 2000 && car.cockpit.steeringWheelNode && Math.abs(car.cockpit.steeringWheelSweepRad) > 2,
        `${car.cockpit.triangles} triangles, wheel sweeps ${car.cockpit.steeringWheelSweepRad} rad`);
    }
    const p = stats.pipeline;
    suite.check('CSM: at least 3 cascades of 2048² or more', p.csm.cascades >= 3 && p.csm.shadowMaps.every((m) => m.size >= 2048 && m.allocated >= 2048 && m.casting), p.csm.shadowMaps.map((m) => m.allocated).join(' / '));
    suite.check('ambient occlusion active (N8AO)', !!p.ambientOcclusion, JSON.stringify(p.ambientOcclusion));
    suite.check('AgX tone mapping', p.toneMapping.renderer === 'AgX' && p.toneMapping.inOutputShader, `renderer ${p.toneMapping.renderer}, applied in the grade pass`);
    suite.check('MSAA with post-processing', p.antialiasing.msaaSamples >= 2 && p.antialiasing.gpuMultisampled, `${p.antialiasing.msaaSamples}x, ${p.antialiasing.passes.join(' > ')}`);
    suite.check('road anisotropy 8x or more', p.roadAnisotropy?.gpu >= 8, JSON.stringify(p.roadAnisotropy));
    suite.check('triplanar cliff shading in the live program', !!p.triplanarCliff?.inProgram, p.triplanarCliff?.material);
    suite.check('foliage translucency in the live program', !!p.foliageTranslucency?.inProgram, p.foliageTranslucency?.material);

    const primary = stats.materials.filter((m) => !m.excluded);
    const failing = primary.filter((m) => !m.pass);
    suite.check('every primary world material has file-backed albedo and normal at full resolution', !failing.length && primary.length > 5,
      failing.length ? failing.map((m) => `${m.root}/${m.material}/${m.exampleMesh} ${m.resolution}px`).join('; ') : `${primary.length} materials, ${stats.materials.length - primary.length} water/emissive excluded`);

    const v = stats.village, rows = Object.values(v.rows).filter((n) => n >= 10).length;
    suite.check('village: 60+ distinct units, 5+ archetypes, several layers deep', v.units >= 60 && v.distinctUnits >= 60 && Object.keys(v.archetypes).length >= 5 && rows >= 2,
      `${v.units} units (${v.distinctUnits} distinct), ${Object.keys(v.archetypes).length} archetypes, ${JSON.stringify(v.rows)}`);
    const w = stats.woods;
    suite.check('woods: 4+ tree species over shrubs and groundcover', Object.keys(w.trees).length >= 4 && w.shrubs > 100 && w.groundcover > 100,
      `${JSON.stringify(w.trees)}, ${w.shrubs} shrubs, ${w.groundcover} grass tufts`);
    suite.check('12 or more non-flora props per 100 m in every zone', Object.values(stats.propsPer100m).every((n) => n >= 12), Object.entries(stats.propsPer100m).map(([z, n]) => `${z} ${n}`).join(', '));
    const bands = Object.values(stats.audio.engines).every((e) => e.on.length >= 4 && [...e.on, ...e.off].every((b) => b.audioBuffer && b.seconds > 0.2));
    suite.check('engine audio: real looping AudioBuffers in 4+ RPM bands', bands && stats.audio.playerVoice?.loopingBuffers && stats.audio.playerVoice.onBands >= 4,
      `player ${stats.audio.playerVoice?.car}: ${stats.audio.playerVoice?.onBands} on-load + ${stats.audio.playerVoice?.offBands} off-load bands`);
    suite.check('no console errors and no external requests', !session.problems.length && !session.external.length, [...session.problems, ...session.external].slice(0, 4).join(' | ') || 'clean');
  } finally {
    await session.close();
  }
}
