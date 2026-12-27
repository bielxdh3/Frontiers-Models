import * as THREE from "three/webgpu";
import { MeshBasicNodeMaterial } from "three/webgpu";
import { abs, color, dot, float, normalView, positionViewDirection, pow, texture, uv } from "three/tsl";
import type { Body } from "./sim";
import { PARTICLE_STRIDE } from "./sph";
import { bodyCopy } from "./i18n";
import { MapCache } from "./maps";

export interface VisualBody {
  body: Body;
  group: THREE.Group;
  mesh: THREE.Mesh;
  clouds?: THREE.Mesh;
  atmos?: THREE.Mesh;
  rings?: THREE.Mesh;
  label: THREE.Sprite;
}

const loader = new THREE.TextureLoader();

function tex(path: string, srgb = true): THREE.Texture {
  const t = loader.load(`./textures/${path}`);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export class SpaceView {
  renderer: THREE.WebGPURenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  sunLight: THREE.PointLight;
  sunDir: THREE.DirectionalLight;
  fill: THREE.AmbientLight;
  visuals = new Map<string, VisualBody>();
  particleMesh: THREE.InstancedMesh;
  particleGroups = new Map<number, THREE.InstancedMesh>();
  particleDummy = new THREE.Object3D();
  maps = new MapCache();
  orbits = new THREE.Group();
  particlePoints: THREE.Points;
  private pointPos: Float32Array;
  private pointCol: Float32Array;
  sky: THREE.Mesh;
  sunGlow: THREE.Sprite;
  belt: THREE.InstancedMesh;
  cometTail: THREE.Line;
  ioPlume: THREE.Points;
  encJets: THREE.Points;
  ioPlumeGlow: THREE.Sprite;
  encJetGlow: THREE.Sprite;
  shell: THREE.Mesh;
  shellRim: THREE.Mesh;
  ringIce: THREE.InstancedMesh;
  showParticlesOnly = false;
  private particleCount = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.01, 1e9);
    this.sunLight = new THREE.PointLight(0xfff1d2, 2.2, 0, 0);
    this.sunDir = new THREE.DirectionalLight(0xfff2d8, 2.4);
    this.fill = new THREE.AmbientLight(0x121820, 0.10);
    this.scene.add(this.sunLight, this.sunDir, this.sunDir.target, this.fill);
    this.scene.background = new THREE.Color(0x000000);

    const skyGeo = new THREE.SphereGeometry(1, 48, 32);
    const skyMat = new THREE.MeshBasicMaterial({
      map: tex("milkyway.jpg"),
      side: THREE.BackSide,
      depthWrite: false,
      color: 0x2a3038,
    });
    this.sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.sky);

    this.sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.55,
    }));
    this.scene.add(this.sunGlow);

    const pGeo = new THREE.SphereGeometry(1, 8, 6);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0.02 });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, 1);
    this.particleMesh.count = 0;
    this.particleMesh.visible = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.count = 0;
    this.particleMesh.frustumCulled = false;
    this.particleMesh.visible = false;
    this.pointPos = new Float32Array(24576 * 3);
    this.pointCol = new Float32Array(24576 * 3);
    const pointGeo = new THREE.BufferGeometry();
    pointGeo.setAttribute("position", new THREE.BufferAttribute(this.pointPos, 3));
    pointGeo.setAttribute("color", new THREE.BufferAttribute(this.pointCol, 3));
    this.particlePoints = new THREE.Points(pointGeo, new THREE.PointsMaterial({
      size: 180,
      vertexColors: true,
      sizeAttenuation: true,
      depthWrite: false,
    }));
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints, this.orbits);

    const beltGeo = new THREE.IcosahedronGeometry(1, 0);
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x8a8178, roughness: 0.9 });
    this.belt = new THREE.InstancedMesh(beltGeo, beltMat, 1800);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 1800; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.1 + Math.random() * 1.3;
      dummy.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 0.08, Math.sin(a) * r);
      dummy.scale.setScalar(0.004 + Math.random() * 0.01);
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      dummy.updateMatrix();
      this.belt.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(this.belt);

    this.cometTail = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]),
      new THREE.LineBasicMaterial({ color: 0x88aadd, transparent: true, opacity: 0.55 }),
    );
    this.scene.add(this.cometTail);

    this.ioPlume = makePlume(0xffc27a, 180);
    this.encJets = makePlume(0xf7fcff, 520);
    this.ioPlumeGlow = plumeSprite(0xffb15a, 0.85);
    this.encJetGlow = plumeSprite(0xeaf6ff, 1);
    this.scene.add(this.ioPlume, this.encJets, this.ioPlumeGlow, this.encJetGlow);

    this.shell = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 40),
      new THREE.MeshBasicMaterial({
        color: 0xffc27a,
        transparent: true,
        opacity: 0.06,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.shell.visible = false;
    this.scene.add(this.shell);
    this.shellRim = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1.0, 96),
      new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.shellRim.visible = false;
    this.scene.add(this.shellRim);

    this.ringIce = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0xe7e1d2, roughness: 0.45, metalness: 0.02 }),
      7200,
    );
    this.ringIce.visible = false;
    this.ringIce.frustumCulled = false;
    this.scene.add(this.ringIce);
  }

  async init(): Promise<void> {
    await this.renderer.init();
    const backend = this.renderer.backend as { isWebGPUBackend?: boolean };
    if (!backend.isWebGPUBackend) throw new Error("WebGPU backend required");
  }

  resize(w: number, h: number): void {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  ensureBody(body: Body): VisualBody {
    const existing = this.visuals.get(body.id);
    if (existing) return existing;
    const group = new THREE.Group();
    let mesh: THREE.Mesh;
    if (body.kind === "star") {
      const mat = new MeshBasicNodeMaterial();
      const map = tex(body.map);
      const ndv = abs(dot(normalView, positionViewDirection));
      const limb = pow(ndv, float(0.42)).mul(0.48).add(0.52);
      mat.colorNode = texture(map, uv()).mul(color(1.05, 0.96, 0.78)).mul(limb);
      mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), mat);
    } else if (body.kind === "blackhole") {
      const mat = new THREE.MeshBasicMaterial({ color: 0x000000 });
      mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), mat);
      const disc = new THREE.Mesh(
        new THREE.RingGeometry(1.4, 4.2, 64),
        new THREE.MeshBasicMaterial({ color: 0xff6a2a, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
      );
      disc.rotation.x = Math.PI / 2.15;
      disc.name = "accretion";
      group.add(disc);
      const photon = new THREE.Mesh(
        new THREE.RingGeometry(1.05, 1.28, 64),
        new THREE.MeshBasicMaterial({ color: 0xffd2a0, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
      );
      photon.name = "photon";
      group.add(photon);
    } else {
      const mat = new THREE.MeshStandardMaterial({
        map: tex(body.map),
        normalMap: body.normal ? tex(body.normal, false) : undefined,
        roughness: body.kind === "gas" ? 0.72 : (body.nameId === "earth" || body.id === "earth") ? 0.55 : 0.86,
        metalness: 0.02,
        emissive: new THREE.Color(0x000000),
      });
      if (body.nameId === "earth" || body.id === "earth") {
        mat.roughnessMap = tex("earth_spec.jpg", false);
        mat.emissiveMap = tex("earth_night.jpg");
        mat.emissive = new THREE.Color(0xffc888);
        mat.emissiveIntensity = 0.85;
      }
      if (body.nameId === "enceladus" || body.id === "enceladus") {
        mat.color = new THREE.Color(0.72, 0.78, 0.84);
        mat.roughness = 0.62;
      }
      mesh = new THREE.Mesh(new THREE.SphereGeometry(1, body.radius > 20000 ? 64 : 48, body.radius > 20000 ? 48 : 32), mat);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    }
    group.add(mesh);

    let clouds: THREE.Mesh | undefined;
    if (body.clouds) {
      clouds = new THREE.Mesh(
        new THREE.SphereGeometry(1.012, 48, 32),
        new THREE.MeshStandardMaterial({
          map: tex("earth_clouds.jpg"),
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          roughness: 1,
        }),
      );
      group.add(clouds);
    }
    let atmos: THREE.Mesh | undefined;
    if (body.atmosphere) {
      const [r, g, b] = body.atmosphere;
      const mat = new MeshBasicNodeMaterial();
      mat.transparent = true;
      mat.depthWrite = false;
      mat.blending = THREE.AdditiveBlending;
      mat.side = THREE.FrontSide;
      const ndv = abs(dot(normalView, positionViewDirection));
      const earthLook = body.nameId === "earth" || body.id === "earth";
      const fres = pow(float(1).sub(ndv), float(earthLook ? 5.2 : 4.2));
      mat.colorNode = color(r, g, b).mul(fres.mul(1.35).add(0.04));
      mat.opacityNode = fres.mul(earthLook ? 0.95 : 0.55);
      atmos = new THREE.Mesh(new THREE.SphereGeometry(1.018, 64, 48), mat);
      group.add(atmos);
    }
    let rings: THREE.Mesh | undefined;
    if (body.rings) {
      const geo = new THREE.RingGeometry(1.24, 2.27, 128, 1);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        const rr = Math.hypot(x, y);
        const u = (rr - 1.24) / (2.27 - 1.24);
        uv.setXY(i, u, 0.5);
      }
      rings = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          map: tex("saturn_ring.png"),
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.7,
          depthWrite: false,
        }),
      );
      rings.rotation.x = Math.PI / 2;
      group.add(rings);
    }

    const label = makeLabel(bodyCopy[body.nameId]?.name ?? body.nameId);
    this.scene.add(group, label);
    const vis = { body, group, mesh, clouds, atmos, rings, label };
    this.visuals.set(body.id, vis);
    return vis;
  }

  removeMissing(liveIds: Set<string>): void {
    for (const [id, vis] of this.visuals) {
      if (!liveIds.has(id)) {
        this.scene.remove(vis.group, vis.label);
        this.visuals.delete(id);
      }
    }
  }

  updateParticles(
    data: Float32Array,
    count: number,
    origin: THREE.Vector3,
    distScale: number,
    radiusScale: number,
    colors: Map<number, [number, number, number]>,
    particleOrigin: { x: number; y: number; z: number },
    spacing: number,
    mapsByBody: Map<number, string>,
    xray: boolean,
    hideCore?: Map<number, { x: number; y: number; z: number; r: number }>,
    anchors?: Map<number, { x: number; y: number; z: number; vx: number; vy: number; vz: number }>,
  ): void {
    this.particleCount = count;
    this.particlePoints.visible = false;
    const used = new Map<number, number>();
    for (const mesh of this.particleGroups.values()) mesh.count = 0;
    for (let i = 0; i < count; i++) {
      const o = i * PARTICLE_STRIDE;
      if (data[o + 3] <= 0) continue;
      const wx = data[o] + particleOrigin.x;
      const wy = data[o + 1] + particleOrigin.y;
      const wz = data[o + 2] + particleOrigin.z;
      if (xray && data[o + 12] > 0) continue;
      const bodyId = data[o + 10] | 0;
      const grain = (data[o + 15] | 0) === 2;
      const core = hideCore?.get(bodyId);
      if (core && !grain && !this.showParticlesOnly && !xray) {
        const dx = wx - core.x, dy = wy - core.y, dz = wz - core.z;
        if (dx * dx + dy * dy + dz * dz < core.r * core.r) continue;
      }
      const mesh = this.ensureParticleGroup(bodyId, colors.get(bodyId) ?? [0.7, 0.55, 0.4]);
      const slot = used.get(bodyId) ?? 0;
      used.set(bodyId, slot + 1);
      const localH = data[o + 17] > 1 ? data[o + 17] : spacing;
      const sizeMul = this.showParticlesOnly ? 0.34 : grain ? 0.2 : 0.38;
      const size = Math.max(grain ? 12 : 16, localH * sizeMul) * distScale * radiusScale;
      const anchor = anchors?.get(bodyId) ?? this.nearestAnchor(anchors, wx, wy, wz);
      if (anchor && radiusScale !== 1) {
        this.particleDummy.position.set(
          anchor.vx + (wx - anchor.x) * distScale * radiusScale,
          anchor.vy + (wy - anchor.y) * distScale * radiusScale,
          anchor.vz + (wz - anchor.z) * distScale * radiusScale,
        );
      } else {
        this.particleDummy.position.set(
          (wx - origin.x) * distScale,
          (wy - origin.y) * distScale,
          (wz - origin.z) * distScale,
        );
      }
      this.particleDummy.scale.setScalar(size);
      this.particleDummy.updateMatrix();
      mesh.setMatrixAt(slot, this.particleDummy.matrix);
      mesh.count = slot + 1;
      const base = colors.get(bodyId) ?? [0.7, 0.55, 0.4];
      const sampled = this.maps.sample(mapsByBody.get(bodyId) ?? "", data[o + 12], data[o + 13], data[o + 14]);
      let r = sampled?.[0] ?? base[0];
      let g = sampled?.[1] ?? base[1];
      let b = sampled?.[2] ?? base[2];
      const temp = data[o + 7];
      if (this.showParticlesOnly) {
        r = base[0]; g = base[1]; b = base[2];
      } else if (xray) {
        const rr = Math.hypot(data[o + 12], data[o + 13], data[o + 14]);
        const core = Math.max(0, 1 - rr / 2800);
        const mantle = Math.max(0, 1 - Math.abs(rr - 3800) / 1800);
        const hot = Math.min(1, temp / 3500);
        r = 0.22 + core * 0.78 + mantle * 0.45 + hot * 0.2;
        g = 0.08 + core * 0.42 + mantle * 0.18 + hot * 0.16;
        b = 0.04 + core * 0.08;
      } else if (temp > 980) {
        const t = Math.min(1, (temp - 980) / 2600);
        r = r * (1 - t * 0.82) + 1 * t * 0.82;
        g = g * (1 - t * 0.82) + (0.34 + 0.42 * t) * t * 0.82;
        b = b * (1 - t * 0.82) + (0.06 + 0.16 * t) * t * 0.82;
      }
      mesh.setColorAt(slot, new THREE.Color(r, g, b));
    }
    for (const mesh of this.particleGroups.values()) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.vertexColors = true;
    }
  }

  private nearestAnchor(
    anchors: Map<number, { x: number; y: number; z: number; vx: number; vy: number; vz: number }> | undefined,
    x: number, y: number, z: number,
  ): { x: number; y: number; z: number; vx: number; vy: number; vz: number } | undefined {
    if (!anchors || anchors.size === 0) return undefined;
    let best: { x: number; y: number; z: number; vx: number; vy: number; vz: number } | undefined;
    let bestD = Infinity;
    for (const a of anchors.values()) {
      const d = (a.x - x) ** 2 + (a.y - y) ** 2 + (a.z - z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  private ensureParticleGroup(bodyId: number, color: [number, number, number]): THREE.InstancedMesh {
    const existing = this.particleGroups.get(bodyId);
    if (existing) return existing;
    const mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }),
      24576,
    );
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.scene.add(mesh);
    this.particleGroups.set(bodyId, mesh);
    return mesh;
  }

  placeRingIce(visible: boolean, cx: number, cy: number, cz: number, radius: number): void {
    this.ringIce.visible = visible;
    if (!visible) return;
    const dummy = this.particleDummy;
    for (let i = 0; i < 7200; i++) {
      const a = (i / 7200) * Math.PI * 2 * 19.17 + (i % 7) * 0.11;
      const u = ((i * 17) % 100) / 100;
      const r = radius * (1.26 + u * 1.02);
      dummy.position.set(cx + Math.cos(a) * r, cy + (((i * 13) % 11) - 5) * radius * 0.0018, cz + Math.sin(a) * r);
      dummy.scale.setScalar(radius * (0.007 + (i % 6) * 0.0018));
      dummy.rotation.set(i * 0.2, i * 0.1, 0);
      dummy.updateMatrix();
      this.ringIce.setMatrixAt(i, dummy.matrix);
    }
    this.ringIce.instanceMatrix.needsUpdate = true;
    this.ringIce.count = 7200;
  }

  setOrbits(lines: { radius: number; color: number }[], originScale: number): void {
    while (this.orbits.children.length) {
      const child = this.orbits.children.pop()!;
      this.orbits.remove(child);
    }
    for (const line of lines) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * line.radius * originScale, 0, Math.sin(a) * line.radius * originScale));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: line.color, transparent: true, opacity: 0.28 });
      this.orbits.add(new THREE.Line(geo, mat));
    }
    this.orbits.visible = lines.length > 0;
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}

function glowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 6, 128, 128, 126);
  grd.addColorStop(0, "rgba(255,244,214,0.72)");
  grd.addColorStop(0.18, "rgba(255,214,150,0.28)");
  grd.addColorStop(0.48, "rgba(255,186,96,0.08)");
  grd.addColorStop(1, "rgba(255,160,70,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function makeLabel(text: string): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 256, 64);
  g.font = "28px Outfit, sans-serif";
  g.fillStyle = "rgba(230,226,214,0.9)";
  g.textAlign = "center";
  g.fillText(text, 128, 40);
  const map = new THREE.CanvasTexture(c);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  spr.scale.set(8, 2, 1);
  spr.userData.text = text;
  return spr;
}

function plumeSprite(color: number, opacity: number): THREE.Sprite {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(),
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  sprite.visible = false;
  return sprite;
}

function makePlume(color: number, n: number): THREE.Points {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const h = Math.random();
    pos[i * 3] = (Math.random() - 0.5) * (0.08 + h * 0.22);
    pos[i * 3 + 1] = h;
    pos[i * 3 + 2] = (Math.random() - 0.5) * (0.08 + h * 0.22);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.22, transparent: true, opacity: 0.96, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
}
