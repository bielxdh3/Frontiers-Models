import * as THREE from 'three';
import { mulberry32 } from '../core/math.js';
import { createRoadRibbon } from './Road.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPalm } from './Palms.js';

const WATER_LEVEL = 0.02;

function mesh(parent, geometry, material, name, position = null) {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  if (position) object.position.copy(position);
  parent.add(object);
  return object;
}

function box(parent, size, position, material, name, yaw = 0) {
  const object = mesh(parent, new THREE.BoxGeometry(...size), material, name, position);
  object.rotation.y = yaw;
  return object;
}

function terrainRibbon(world, inner, outer, material, name, lift = 0.008) {
  const { track } = world;
  const positions = [], uvs = [], indices = [];
  let vertex = 0;
  for (let i = 0; i < track.count - 2; i += 2) {
    const a = track.samples[i], b = track.samples[i + 2];
    if (a.zone !== 'Z1' || b.zone !== 'Z1') continue;
    for (const [sample, v] of [[a, a.s], [b, b.s]]) {
      for (const distanceFn of [inner, outer]) {
        const distance = typeof distanceFn === 'function' ? distanceFn(sample) : distanceFn;
        const offset = -(sample.width / 2 + distance);
        const x = sample.position.x + sample.right.x * offset;
        const z = sample.position.z + sample.right.z * offset;
        positions.push(x, world.terrain.sampleHeight(x, z) + lift, z);
        uvs.push(distance / 9, v / 9);
      }
    }
    indices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3);
    vertex += 4;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.receiveShadow = true;
  object.userData.conformsToTerrain = true;
  return object;
}

function waterMaterial() {
  return new THREE.ShaderMaterial({
    name: 'Multi-frequency Fresnel depth water', side: THREE.DoubleSide, transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 } },
    vertexShader: `
      uniform float uTime; varying vec3 vWorld;
      void main() {
        vec3 p = position;
        float w1 = sin(p.x * 0.052 + p.y * 0.028 + uTime * 0.85) * 0.12;
        float w2 = sin(p.x * -0.021 + p.y * 0.087 + uTime * 1.31) * 0.055;
        float w3 = sin(p.x * 0.19 + p.y * -0.14 + uTime * 1.8) * 0.018;
        p.z += w1 + w2 + w3;
        vec4 world = modelMatrix * vec4(p, 1.0); vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform float uTime; uniform float uNight; varying vec3 vWorld;
      void main() {
        float shore = 503.0 + sin(vWorld.x / 280.0) * 18.0;
        float depth = smoothstep(0.0, 190.0, max(0.0, vWorld.z - shore));
        vec3 shallow = mix(vec3(0.045, 0.37, 0.35), vec3(0.012, 0.055, 0.09), uNight);
        vec3 deep = mix(vec3(0.018, 0.105, 0.19), vec3(0.004, 0.012, 0.037), uNight);
        vec3 color = mix(shallow, deep, depth);
        float crossWave = sin(vWorld.x * 0.37 + vWorld.z * 0.23 + uTime * 1.2) * sin(vWorld.x * 0.11 - vWorld.z * 0.41 - uTime * 0.7);
        vec3 N = normalize(vec3(0.075 * sin(vWorld.x * 0.13 + uTime) + 0.035 * sin(vWorld.z * 0.47 - uTime * 1.8) + crossWave * 0.045, 1.0, 0.07 * cos(vWorld.z * 0.17 - uTime * 0.8) + crossWave * 0.035));
        color *= 0.96 + crossWave * 0.065;
        vec3 V = normalize(cameraPosition - vWorld);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 sky = mix(vec3(0.46, 0.52, 0.57), vec3(0.055, 0.09, 0.16), uNight);
        color = mix(color, sky, 0.16 + fresnel * 0.62);
        vec3 L = normalize(mix(vec3(-0.82, 0.17, 0.35), vec3(-0.3, 0.7, -0.4), uNight));
        float sparkle = pow(max(dot(reflect(-L, N), V), 0.0), mix(190.0, 340.0, depth));
        color += sparkle * mix(vec3(2.5, 1.35, 0.55), vec3(0.7, 0.9, 1.5), uNight);
        gl_FragColor = vec4(color, mix(0.68, 0.98, depth));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function foamMaterial(ring = false) {
  return new THREE.ShaderMaterial({
    name: ring ? 'Animated rock-edge foam' : 'Animated shoreline foam',
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `
      uniform float uTime; uniform float uNight; varying vec2 vUv;
      void main(){
        float ripple = sin(vUv.y * 1.35 - uTime * 1.7 + sin(vUv.y * 0.19) * 2.0) * 0.5 + 0.5;
        float broken = smoothstep(0.16, 0.65, ripple + sin(vUv.y * 3.7 + uTime) * 0.18);
        float edge = ${ring ? 'smoothstep(0.0,0.2,vUv.x)*(1.0-smoothstep(0.72,1.0,vUv.x))' : 'smoothstep(0.0,0.15,vUv.x)*(1.0-smoothstep(0.55,1.0,vUv.x))'};
        float alpha = edge * (0.24 + broken * 0.64);
        gl_FragColor = vec4(mix(vec3(0.91,0.96,0.91),vec3(0.38,0.53,0.68),uNight),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function buildWaterfront(world, materials) {
  const { track } = world;
  const group = new THREE.Group();
  group.name = 'Z1 Waterfront complete vertical slice';
  const random = mulberry32(track.seed + 101);
  const props = [], animatedMaterials = [], rockPositions = [];
  const rockFoam = new THREE.Group();
  rockFoam.name = 'Rock-edge foam rings';
  group.add(rockFoam);

  const waterlineDistance = sample => {
    let inland = 35, seaward = 150;
    for (let iteration = 0; iteration < 18; iteration++) {
      const distance = (inland + seaward) / 2, offset = -(sample.width / 2 + distance);
      const x = sample.position.x + sample.right.x * offset, z = sample.position.z + sample.right.z * offset;
      if (world.terrain.sampleHeight(x, z) > WATER_LEVEL) inland = distance;
      else seaward = distance;
    }
    return (inland + seaward) / 2;
  };
  const shorelinePoint = (s, seawardOffset = 0) => {
    const frame = track.frameAt(s);
    const offset = -(frame.width / 2 + waterlineDistance(frame) + seawardOffset);
    const position = frame.position.clone().addScaledVector(frame.right, offset);
    position.y = world.terrain.sampleHeight(position.x, position.z);
    return position;
  };
  const getShorelinePose = () => {
    const position = shorelinePoint(160, -15);
    position.y += 1.25;
    const target = shorelinePoint(183, 7);
    target.y = WATER_LEVEL + 0.12;
    return { position, target, fov: 57 };
  };
  group.add(terrainRibbon(world, 13, sample => waterlineDistance(sample) - 9, materials.sand, 'Dry scanned beach sand'));
  group.add(terrainRibbon(world, sample => waterlineDistance(sample) - 11, sample => waterlineDistance(sample) + 8, materials.wetSand, 'Darker wet sand shoreline'));
  const water = mesh(group, new THREE.PlaneGeometry(16000, 9400, 120, 120), waterMaterial(), 'Depth-shaded coastal water');
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER_LEVEL, 5180);
  water.castShadow = water.receiveShadow = false;
  water.userData = { depthShaded: true, animatedWaves: true, fresnel: true };
  animatedMaterials.push(water.material);

  const foamPositions = [], foamUvs = [], foamIndices = [];
  let vertex = 0;
  for (let i = 0; i < track.count - 2; i += 2) {
    const a = track.samples[i], b = track.samples[i + 2];
    if (a.zone !== 'Z1' || b.zone !== 'Z1') continue;
    for (const [sample, v] of [[a, a.s], [b, b.s]]) {
      const shoreline = waterlineDistance(sample) + 0.8;
      for (const distance of [shoreline - 1.8, shoreline + 3.2]) {
        const offset = -(sample.width / 2 + distance);
        foamPositions.push(sample.position.x + sample.right.x * offset, WATER_LEVEL + 0.075, sample.position.z + sample.right.z * offset);
        foamUvs.push((distance - shoreline + 1.8) / 5, v);
      }
    }
    foamIndices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3);
    vertex += 4;
  }
  const foamGeometry = new THREE.BufferGeometry();
  foamGeometry.setAttribute('position', new THREE.Float32BufferAttribute(foamPositions, 3));
  foamGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(foamUvs, 2));
  foamGeometry.setIndex(foamIndices);
  const foam = mesh(group, foamGeometry, foamMaterial(), 'Animated shoreline foam');
  foam.castShadow = false;
  animatedMaterials.push(foam.material);

  const rockGeometry = mergeVertices(new THREE.IcosahedronGeometry(1, 8));
  const pos = rockGeometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const deformation = 0.86 + 0.12 * Math.sin(x * 7.3 + z * 4.7) + 0.06 * Math.cos(y * 9.1 - x * 3.4);
    pos.setXYZ(i, x * deformation, y * deformation, z * deformation);
  }
  rockGeometry.computeVertexNormals();
  for (let s = track.zoneRanges.Z1.start + 35; s < track.zoneRanges.Z1.end; s += 74) {
    const frame = track.frameAt(s), offset = -(frame.width / 2 + waterlineDistance(frame) + 16 + random() * 30);
    const center = frame.position.clone().addScaledVector(frame.right, offset);
    center.y = WATER_LEVEL - 0.8;
    const scale = 2.2 + random() * 3.8;
    const rock = mesh(group, rockGeometry, materials.rock, 'Procedural coastal rock', center);
    rock.scale.set(scale * (0.8 + random() * 0.5), scale * (0.75 + random() * 0.5), scale);
    rock.rotation.set(random(), random() * 6, random() * 0.4);
    const ring = mesh(rockFoam, new THREE.RingGeometry(scale * 0.78, scale * 1.38, 64, 1), foamMaterial(true), 'Animated foam around coastal rock');
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(center.x, WATER_LEVEL + 0.085, center.z);
    ring.castShadow = false;
    animatedMaterials.push(ring.material);
    world.obstacles?.push({ id: `water-rock-${rockPositions.length}`, position: center.clone(), radius: scale * 0.75, rigid: true });
    rockPositions.push([center.x, center.z]);
  }

  for (const side of [-1, 1]) {
    const drift = createRoadRibbon(track,
      sample => side * (sample.width / 2 - (side < 0 ? 0.15 : 0.05)),
      sample => side * (sample.width / 2 + 1.35), materials.driftSand,
      { yOffset: 0.012, filter: sample => sample.zone === 'Z1' && Math.floor(sample.s / 19) % 3 !== 1, name: 'Conforming soft sand-drift road edge' });
    group.add(drift);
  }

  for (let s = track.zoneRanges.Z1.start; s < track.zoneRanges.Z1.end - 8; s += 6.2) {
    if (s > 69 && s < 91) continue;
    const frame = track.frameAt(s), offset = -(frame.width / 2 + 0.55);
    const p = frame.position.clone().addScaledVector(frame.right, offset);
    p.y = world.terrain.sampleHeight(p.x, p.z) + 0.40;
    const yaw = Math.atan2(frame.tangent.x, frame.tangent.z);
    box(group, [0.52, 0.80, 5.95], p, materials.stone, 'Grounded weathered seaside wall', yaw);
    box(group, [0.64, 0.10, 6.0], p.clone().add(new THREE.Vector3(0, 0.43, 0)), materials.stone, 'Seaside wall coping', yaw);
    props.push(p.toArray());
  }

  const lampBulb = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb04b, emissiveIntensity: 0.3 });
  const lampLights = [];
  for (let s = track.zoneRanges.Z1.start + 20; s < track.zoneRanges.Z1.end; s += 38) {
    const frame = track.frameAt(s), side = Math.floor(s / 38) % 2 ? 1 : -1, offset = side * (frame.width / 2 + 3.4);
    const p = frame.position.clone().addScaledVector(frame.right, offset);
    p.y = world.terrain.sampleHeight(p.x, p.z);
    mesh(group, new THREE.CylinderGeometry(0.07, 0.11, 5.1, 10), materials.metal, 'Coastal lamp post', p.clone().add(new THREE.Vector3(0, 2.55, 0)));
    box(group, [0.7, 0.12, 0.32], p.clone().add(new THREE.Vector3(0, 5.05, 0)), materials.metal, 'Lamp hood');
    const lamp = mesh(group, new THREE.SphereGeometry(0.15, 12, 8), lampBulb, 'Warm waterfront lamp', p.clone().add(new THREE.Vector3(0, 4.88, 0)));
    const light = new THREE.PointLight(0xffb660, 0, 24, 2);
    light.position.copy(lamp.position);
    group.add(light);
    lampLights.push(light);
    props.push(p.toArray());
  }

  const flagColors = [0xc9593f, 0xe7c991, 0x347983, 0xefe5cc];
  for (let s = track.zoneRanges.Z1.start + 8, index = 0; s < track.zoneRanges.Z1.end; s += 18, index++) {
    const frame = track.frameAt(s), offset = -(frame.width / 2 + 0.62);
    const p = frame.position.clone().addScaledVector(frame.right, offset);
    p.y = world.terrain.sampleHeight(p.x, p.z) + 1.65;
    mesh(group, new THREE.CylinderGeometry(0.025, 0.035, 2.2, 8), materials.metal, 'Banner pole', p.clone().add(new THREE.Vector3(0, -0.55, 0)));
    const flagMat = new THREE.MeshStandardMaterial({ color: flagColors[index % flagColors.length], roughness: 0.78, side: THREE.DoubleSide });
    const flag = mesh(group, new THREE.PlaneGeometry(1.1, 0.68, 5, 2), flagMat, 'Authored coastal banner', p.clone().add(new THREE.Vector3(0, 0.25, 0)));
    flag.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
    props.push(p.toArray());
  }

  for (let s = track.zoneRanges.Z1.start + 58; s < track.zoneRanges.Z1.end; s += 92) {
    const frame = track.frameAt(s), offset = frame.width / 2 + 4.2;
    const p = frame.position.clone().addScaledVector(frame.right, offset);
    p.y = world.terrain.sampleHeight(p.x, p.z);
    const yaw = Math.atan2(frame.tangent.x, frame.tangent.z);
    for (let z = -0.32; z <= 0.32; z += 0.16) box(group, [1.9, 0.075, 0.12], p.clone().add(new THREE.Vector3(0, 0.52, z)), materials.wood, 'Promenade bench slat', yaw);
    for (const x of [-0.72, 0.72]) box(group, [0.09, 0.50, 0.52], p.clone().add(new THREE.Vector3(x, 0.25, 0)), materials.metal, 'Bench foot', yaw);
    props.push(p.toArray());
  }

  const z1Length = track.zoneRanges.Z1.end - track.zoneRanges.Z1.start;
  for (let index = 0; index < 12; index++) {
    const s = track.zoneRanges.Z1.start + 20 + index * (z1Length - 40) / 11;
    const frame = track.frameAt(s), offset = frame.width / 2 + 9 + random() * 19;
    const p = frame.position.clone().addScaledVector(frame.right, offset);
    p.y = world.terrain.sampleHeight(p.x, p.z);
    const palm = createPalm(materials, track.seed + 300 + index * 37);
    palm.position.copy(p);
    palm.rotation.y = random() * Math.PI * 2;
    group.add(palm);
    world.obstacles?.push({ id: `waterfront-palm-${index}`, position: p.clone(), baseY: p.y, radius: 0.32, rigid: true });
  }

  const gantryFrame = track.frameAt(82), gantry = new THREE.Group();
  gantry.name = 'Illuminated start gantry';
  group.add(gantry);
  const yaw = Math.atan2(gantryFrame.tangent.x, gantryFrame.tangent.z);
  for (const side of [-1, 1]) {
    const p = track.pointAt(82, side * (gantryFrame.width / 2 + 0.95)).position;
    p.y = world.terrain.sampleHeight(p.x, p.z);
    box(gantry, [0.34, 5.8, 0.34], p.clone().add(new THREE.Vector3(0, 2.9, 0)), materials.metal, 'Start gantry pillar');
    box(gantry, [0.85, 0.18, 0.85], p.clone().add(new THREE.Vector3(0, 0.09, 0)), materials.stone, 'Gantry footing');
  }
  box(gantry, [gantryFrame.width + 2.5, 0.28, 0.40], gantryFrame.position.clone().add(new THREE.Vector3(0, 5.65, 0)), materials.metal, 'Start gantry truss', yaw);
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x163d4c, roughness: 0.58, emissive: 0x0c2833, emissiveIntensity: 0.2 });
  box(gantry, [gantryFrame.width * 0.67, 0.92, 0.12], gantryFrame.position.clone().add(new THREE.Vector3(0, 5.08, 0)), bannerMat, 'Costa Azzurra geometric start banner', yaw);
  for (let i = -4; i <= 4; i++) {
    const p = track.pointAt(82, i * 0.78, 5.1).position;
    box(gantry, [0.35, 0.50, 0.14], p, i % 2 ? materials.paint : bannerMat, 'Start banner crest block', yaw);
  }
  props.push(gantryFrame.position.toArray());

  for (const s of [18, 26, 34, 42, 50, 58]) {
    const lane = s % 16 ? 2.35 : -2.35;
    group.add(createRoadRibbon(track, lane - 0.83, lane + 0.83, materials.line, { yOffset: 0.015, filter: sample => sample.s >= s && sample.s <= s + 0.24, name: 'Painted starting grid box' }));
    for (const side of [-1, 1]) group.add(createRoadRibbon(track, lane + side * 0.72, lane + side * 0.85, materials.line, { yOffset: 0.015, filter: sample => sample.s >= s && sample.s <= s + 2.7, name: 'Painted starting grid side' }));
  }

  const audit = () => {
    const localObstacles = world.obstacles?.filter(o => o.id.startsWith('water-rock-')) ?? [];
    const rigidObstacleViolations = localObstacles.filter(o => {
      const near = track.nearest(o.position.x, o.position.z);
      return near.distance < near.width / 2 + 3 + o.radius;
    }).length;
    return {
      depthShadedWater: !!water.userData.depthShaded, animatedWaves: !!water.userData.animatedWaves,
      shorelineFoam: !!group.getObjectByName('Animated shoreline foam'), rockFoam: rockFoam.children.length > 0,
      wetSand: !!group.getObjectByName('Darker wet sand shoreline'), gantry: !!group.getObjectByName('Illuminated start gantry'),
      props: props.length, rocks: rockPositions.length, rigidObstacleViolations,
      rockPositions: rockPositions.map(p => p.map(v => Number(v.toFixed(4)))),
    };
  };
  return {
    group, water, audit, lampLights, getShorelinePose,
    update(time, night = false) {
      for (const material of animatedMaterials) {
        material.uniforms.uTime.value = time;
        material.uniforms.uNight.value = night ? 1 : 0;
      }
      for (const light of lampLights) light.intensity = night ? 34 : 0;
      lampBulb.emissiveIntensity = night ? 5.5 : 0.3;
      bannerMat.emissiveIntensity = night ? 2.4 : 0.2;
    },
  };
}
