// One car in the scene graph. Hierarchy: chassis (physics pose) -> sprung body
// (roll, pitch, heave) and, as direct chassis children, four wheel nodes
// (mount + suspension travel + steer yaw) each holding its spinning group.
import * as THREE from 'three';
import { clamp, saturate } from '../core/math.js';
import { bodyFor } from './bodywork.js';
import { DESIGNS } from './designs.js';
import { Arms, Cluster, WHEEL_TILT, interiorFor } from './interior.js';
import { LIVERIES } from './liveries.js';
import { CARS } from './specs.js';
import { wheelGeometry } from './wheels.js';

const PIVOT = 0.34; // the body rolls and pitches about axle height
const SHADOWS = ['paint', 'gloss', 'matte', 'tyre']; // rims hide inside the tyre's shadow

const flameMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { time: { value: 0 }, power: { value: 1 } },
  vertexShader: /* glsl */`
    uniform float time;
    varying vec2 vUv;
    varying vec3 vN, vV;
    void main() {
      vUv = uv;
      vec3 p = position;
      p.xy *= 1.0 + 0.22 * sin(time * 71.0 + p.z * 23.0) * uv.y;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vN = normalize(normalMatrix * normal);
      vV = -mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform float time, power;
    varying vec2 vUv;
    varying vec3 vN, vV;
    void main() {
      float along = vUv.y;                       // 0 at the pipe, 1 at the tip
      float core = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
      float flicker = 0.75 + 0.25 * sin(time * 90.0 - along * 19.0) * sin(time * 57.0 + along * 7.0);
      vec3 color = mix(vec3(0.5, 0.7, 1.0) * 2.6, vec3(0.12, 0.25, 1.0) * 2.2, smoothstep(0.02, 0.22, along));
      color = mix(color, vec3(1.0, 0.42, 0.06) * 2.6, smoothstep(0.18, 0.5, along));
      color = mix(color, vec3(1.0, 0.16, 0.02) * 1.4, smoothstep(0.6, 0.95, along));
      gl_FragColor = vec4(color, core * flicker * power * (1.0 - smoothstep(0.55, 1.0, along)));
    }`
});

// a teardrop of burning gas: swelling just behind the pipe, thin at the tip
const flameGeometry = (r) => new THREE.LatheGeometry(
  [[0.72, 0], [1.2, 0.1], [1.34, 0.22], [1.08, 0.42], [0.6, 0.68], [0.05, 1]].map(([k, t]) => new THREE.Vector2(k * r, t * 0.62)), 18
).rotateX(Math.PI / 2);

// seen from dead astern the cone is all end-on, so each pipe also gets a small
// ragged, flickering fire that always faces the camera
const flareMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { power: { value: 0 }, time: { value: 0 } },
  vertexShader: /* glsl */`
    varying vec2 vP;
    void main() {
      vP = uv * 2.0 - 1.0;
      vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      mv.xy += position.xy;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform float power, time;
    varying vec2 vP;
    void main() {
      float d = length(vP), a = atan(vP.y, vP.x);
      float edge = 0.6 + 0.22 * sin(a * 3.0 + time * 31.0) + 0.16 * sin(a * 7.0 - time * 47.0) * sin(a * 2.0 + time * 13.0);
      float body = smoothstep(edge, edge * 0.4, d), core = smoothstep(0.28, 0.06, d);
      // the core replaces the orange rather than adding to it, which would bleach to white
      vec3 orange = mix(vec3(1.0, 0.14, 0.02), vec3(1.0, 0.45, 0.06), smoothstep(edge, edge * 0.45, d)) * 1.5 * body;
      vec3 color = mix(orange, vec3(0.16, 0.34, 1.0) * 1.5, core);
      gl_FragColor = vec4(color, power * max(body, core));
    }`
});

// lens glare for looking into a headlamp: nothing from behind, a soft core and a
// thin streak that grow as the beam swings toward the camera
const glareMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    varying vec2 vP;
    varying float vFacing;
    void main() {
      vP = uv * 2.0 - 1.0;
      vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vec3 beam = normalize((modelViewMatrix * vec4(0.0, 0.0, -1.0, 0.0)).xyz);
      vFacing = smoothstep(0.86, 0.995, dot(beam, normalize(-mv.xyz)));
      mv.xyz += normalize(-mv.xyz) * 0.45; // clear of the nose it shines from
      mv.xy += position.xy * (0.35 + 0.65 * vFacing);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    varying vec2 vP;
    varying float vFacing;
    void main() {
      float core = exp(-dot(vP, vP) * 22.0), halo = 0.12 * exp(-dot(vP, vP) * 3.5);
      float streak = 0.35 * exp(-abs(vP.y) * 45.0) * exp(-abs(vP.x) * 3.0);
      float edge = 1.0 - smoothstep(0.7, 1.0, length(vP));
      gl_FragColor = vec4(vec3(1.0, 0.92, 0.78) * 1.15, (core + halo + streak) * edge * vFacing);
    }`
});

export class CarRig {
  constructor(carId, liveryIndex, materials, { isPlayer = false } = {}) {
    const design = DESIGNS[carId];
    const spec = CARS[carId];
    const livery = LIVERIES[liveryIndex % LIVERIES.length];
    this.design = design;
    this.spec = spec;
    this.livery = livery;
    this.shared = materials;
    this.isPlayer = isPlayer;

    const { bucket, loft } = bodyFor(design);
    const [ex, ey, ez] = design.interior.eye;
    this.paint = materials.paint(livery, [carId === 'falco' ? 0.12 : -0.08, carId === 'falco' ? 0.64 : 0.55, carId === 'falco' ? 0.78 : 0.24, carId === 'falco' ? 1.36 : 1.2]);
    this.tail = materials.tail();
    this.reverse = materials.reverse();
    const set = { ...materials, paint: this.paint, tail: this.tail, reverse: this.reverse };

    this.group = new THREE.Group();
    this.group.name = `car-${carId}-${livery.id}`;
    this.group.userData.car = carId;
    this.body = new THREE.Group();
    this.body.name = 'body';
    this.body.position.y = PIVOT;
    const shell = new THREE.Group();
    shell.position.y = -PIVOT;
    this.body.add(shell);
    this.group.add(this.body);
    bucket.build(shell, set, { shadows: SHADOWS });
    this.cockpitEye = new THREE.Vector3(ex, ey - PIVOT, ez);

    const inside = interiorFor(design, livery, loft);
    this.cockpit = new THREE.Group();
    this.cockpit.name = 'cockpit-interior';
    inside.cabin.build(this.cockpit, set);
    inside.body.build(this.cockpit, set);
    this.head = new THREE.Group();
    this.head.name = 'driver-head';
    inside.head.build(this.head, set);
    this.cockpit.add(this.head);

    const column = new THREE.Group();
    column.position.set(...design.interior.wheel);
    column.rotation.x = WHEEL_TILT;
    this.steeringWheel = new THREE.Group();
    this.steeringWheel.name = 'steering-wheel';
    inside.wheel.build(this.steeringWheel, set);
    column.add(this.steeringWheel);
    this.cockpit.add(column);

    this.cluster = new Cluster(design, materials);
    inside.face.build(this.cluster.group, set);
    this.cockpit.add(this.cluster.group);
    this.arms = new Arms(design, livery, materials);
    this.cockpit.add(this.arms.group);
    this.arms.update(0);
    shell.add(this.cockpit);
    this.shell = shell;
    this.mirrors = this.#mirrorFaces(shell);

    this.wheels = [[spec.a, -1], [spec.a, 1], [-spec.b, -1], [-spec.b, 1]].map(([along, side], i) => {
      const front = i < 2;
      const parts = wheelGeometry(design, spec, livery, front, side);
      const node = new THREE.Group();
      node.name = `wheel-${front ? 'f' : 'r'}${side < 0 ? 'l' : 'r'}`;
      node.userData.wheel = true;
      node.position.set((side * spec.track) / 2, spec.wheelRadius, -along);
      const spin = new THREE.Group();
      spin.name = 'spin';
      parts.spin.build(spin, set, { shadows: SHADOWS });
      parts.fixed.build(node, set);
      node.add(spin);
      this.group.add(node);
      return { node, spin, front, side, well: design.wells[front ? 0 : 1] };
    });

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(spec.width + 1.1, spec.length + 1.1).rotateX(-Math.PI / 2), materials.shadow.clone());
    shadow.material.uniforms.halfSize.value.set(spec.width / 2 - 0.03, spec.length / 2 - 0.1);
    shadow.position.set(0, 0.016, (loft.zMin + loft.zMax) / 2);
    shadow.renderOrder = 1;
    this.group.add(shadow);

    const flame = flameMaterial();
    const e = design.exhaust;
    this.flames = [-1, 1].map((side) => {
      const m = new THREE.Mesh(flameGeometry(e.r * 0.82), flame);
      m.position.set(side * e.x, e.y, e.z);
      m.visible = false;
      shell.add(m);
      return m;
    });
    this.flame = flame;
    this.flare = flareMaterial();
    this.flares = [-1, 1].map((side) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), this.flare);
      m.position.set(side * e.x, e.y, e.z + 0.09);
      m.visible = false;
      shell.add(m);
      return m;
    });
    this.flameLevel = 0;

    // anchor points (chassis frame) used for the headlamp beams and tail glow
    this.lampAnchor = [-1, 1].map((side) => new THREE.Vector3(side * 0.62, carId === 'falco' ? 0.68 : 0.56, loft.zMin + 0.16));
    this.tailAnchor = new THREE.Vector3(0, 0.66, loft.zMax + 0.45);
    this.braking = false;
    const glare = glareMaterial();
    this.glares = loft.projectors.map((at) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), glare);
      m.position.copy(at);
      m.visible = false;
      this.shell.add(m);
      return m;
    });
  }

  /** Hide the driver's own head when looking out of it. */
  setView(cockpit) { this.head.visible = !cockpit; }

  /** Show `material` (the rear view) on the mirrors, or restore the plain glass. */
  setMirrors(material) {
    for (const m of this.mirrors) m.mesh.material = material ?? m.plain;
  }

  /**
   * Point each mirror face at its slice of the rear view. Image u = 0 is the
   * car's right; box faces run left to right as the driver sees them.
   */
  #mirrorFaces(shell) {
    const list = [];
    shell.traverse((mesh) => {
      if (!mesh.isMesh || mesh.material?.name !== 'car-mirror') return;
      list.push({ mesh, plain: mesh.material });
      const g = mesh.geometry;
      if (g.userData.mirrored) return;
      g.userData.mirrored = true;
      let inside = false;
      for (let p = mesh.parent; p; p = p.parent) if (p === this.cockpit) inside = true;
      const uv = g.attributes.uv, pos = g.attributes.position;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i);
        uv.setX(i, inside ? 1 - u : pos.getX(i) < 0 ? 1 - u * 0.45 : 0.45 - u * 0.45);
      }
      uv.needsUpdate = true;
    });
    return list;
  }

  /** Distant cars drop their cabin contents. */
  setDetail(near) { this.cockpit.visible = near; }

  update(car, dt = 0, time = 0) {
    this.group.position.set(car.x, car.y, car.z);
    this.group.rotation.set(car.pitch, -car.heading, car.roll, 'YXZ');
    this.body.position.y = PIVOT + car.bodyHeave;
    this.body.rotation.set(car.bodyPitch, 0, car.bodyRoll);

    const R = this.spec.wheelRadius;
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i];
      // never let the tyre pass the arch, whatever the body is doing above it
      const lift = car.bodyHeave + w.node.position.x * car.bodyRoll - w.node.position.z * car.bodyPitch;
      w.node.position.y = Math.min(R + car.wheelDrop[i], w.well.y + w.well.r + lift - R - 0.014);
      w.node.rotation.y = w.front ? -car.delta : 0;
      w.spin.rotation.x = -car.wheelSpin;
    }

    const angle = -car.steer * 1.75;
    this.steeringWheel.rotation.z = angle;
    if (this.cockpit.visible) this.arms.update(angle);
    if (this.isPlayer) this.cluster.update(car);

    const night = this.shared.night;
    const reversing = car.forwardSpeed < -0.3;
    this.braking = !reversing && car.brake > 0.08;
    this.tail.emissiveIntensity = this.braking ? (night ? 4.2 : 2.4) : night ? 1.15 : 0.4;
    this.reverse.emissiveIntensity = reversing ? 3 : 0;
    for (const g of this.glares) g.visible = !!night;

    this.flameLevel = saturate(this.flameLevel + (car.nitroActive ? dt * 9 : -dt * 6));
    this.flame.uniforms.time.value = time;
    this.flame.uniforms.power.value = this.flameLevel;
    this.flare.uniforms.time.value = time;
    this.flare.uniforms.power.value = this.flameLevel * (0.8 + 0.2 * Math.sin(time * 57));
    for (const f of this.flares) f.visible = this.flameLevel > 0.01;
    for (const f of this.flames) {
      f.visible = this.flameLevel > 0.01;
      f.scale.set(1, 1, clamp(0.45 + this.flameLevel * 0.6 + Math.sin(time * 43 + f.position.x * 9) * 0.09, 0.2, 1.2));
    }
  }
}
