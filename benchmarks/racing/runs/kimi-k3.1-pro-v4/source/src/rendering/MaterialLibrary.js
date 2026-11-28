import * as THREE from 'three';

export class MaterialLibrary {
  constructor() {
    this.materials = {};
    this.manifest = {};
    this.textures = [];
    this.foliageShaders = [];
  }

  async load(renderer, onProgress = () => {}) {
    this.manifest = await fetch('./assets/textures/manifest.json').then(response => {
      if (!response.ok) throw new Error(`Texture manifest: ${response.status}`);
      return response.json();
    });
    const loader = new THREE.TextureLoader();
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    let loaded = 0;
    const jobs = [];
    for (const entry of Object.values(this.manifest)) {
      const maps = {};
      for (const key of ['diffuse', 'normal', 'roughness', 'ao', 'opacity']) {
        if (!entry[key]) continue;
        jobs.push(loader.loadAsync(entry[key]).then(texture => {
          texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
          texture.anisotropy = Math.min(entry.anisotropy, maxAnisotropy);
          texture.colorSpace = key === 'diffuse' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          texture.userData = { fileBacked: true, source: entry[key], generated: false };
          maps[key] = texture;
          this.textures.push(texture);
          onProgress(++loaded / jobs.length, `Textures · ${entry.id}`);
        }));
      }
      entry.maps = maps;
    }
    await Promise.all(jobs);
    const pbr = (name, options = {}) => {
      const entry = this.manifest[name];
      if (!entry) throw new Error(`Unknown PBR set ${name}`);
      const { maps } = entry;
      const material = new THREE.MeshStandardMaterial({
        color: options.color ?? 0xffffff,
        map: maps.diffuse,
        normalMap: maps.normal,
        normalScale: new THREE.Vector2(options.normalScale ?? 0.7, options.normalScale ?? 0.7),
        roughnessMap: maps.roughness,
        aoMap: maps.ao ?? null,
        alphaMap: name.startsWith('leaf') ? maps.opacity : null,
        alphaTest: name.startsWith('leaf') ? 0.36 : 0,
        side: name.startsWith('leaf') ? THREE.DoubleSide : THREE.FrontSide,
        roughness: options.roughness ?? 0.92,
        metalness: options.metalness ?? 0,
        envMapIntensity: options.envMapIntensity ?? 0.55,
        ...options.properties,
      });
      material.name = name;
      material.userData = { primaryPBR: true, source: entry.id, fileBacked: true, generated: false, anisotropy: maps.diffuse.anisotropy };
      return material;
    };
    this.materials = {
      asphalt: pbr('asphalt', { roughness: 0.94, normalScale: 0.72 }),
      shoulder: pbr('gravel', { roughness: 1, color: 0xc0ae8b }),
      terrain: pbr('sand', { roughness: 1, color: 0xcac19d }),
      sand: pbr('sand', { roughness: 0.95, normalScale: 0.65 }),
      wetSand: pbr('sand', { roughness: 0.22, color: 0x716e60, normalScale: 0.28, envMapIntensity: 1 }),
      driftSand: pbr('driftSand', { roughness: 1, color: 0xd2bc8e, properties: { transparent: true, opacity: 0.68, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 } }),
      rock: pbr('rock', { roughness: 0.96, normalScale: 0.9 }),
      stone: pbr('stone', { roughness: 0.94 }),
      plaster: pbr('plaster', { roughness: 0.91 }),
      plasterWarm: pbr('plasterWarm', { roughness: 0.88 }),
      roof: pbr('roof', { roughness: 0.89 }),
      gravel: pbr('gravel', { roughness: 1 }),
      forestFloor: pbr('forestFloor', { roughness: 1 }),
      bark: pbr('bark', { roughness: 1 }),
      wood: pbr('wood', { roughness: 0.82 }),
      foliage: pbr('leafBroad', { roughness: 0.82, color: 0xc4d28d, envMapIntensity: 0.35 }),
      foliageFine: pbr('leafFine', { roughness: 0.78, color: 0xa6bd73, envMapIntensity: 0.35 }),
      line: new THREE.MeshStandardMaterial({ color: 0xe9e3cf, roughness: 0.76, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x6f7b7d, metalness: 0.82, roughness: 0.38 }),
      paint: new THREE.MeshStandardMaterial({ color: 0xe8e1cc, roughness: 0.55, metalness: 0.12 }),
    };
    this.materials.forestFloor.userData.triplanar = true;
    this.materials.forestFloor.onBeforeCompile = shader => {
      shader.vertexShader = `varying vec3 vTerrainWorld; varying vec3 vTerrainNormal;\n${shader.vertexShader}`
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTerrainWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTerrainNormal = normalize(mat3(modelMatrix) * objectNormal);`);
      shader.fragmentShader = `varying vec3 vTerrainWorld; varying vec3 vTerrainNormal;\n${shader.fragmentShader}`
        .replace('#include <map_fragment>', `
#ifdef USE_MAP
        vec3 terrainBlend = pow(abs(normalize(vTerrainNormal)), vec3(4.0));
        terrainBlend /= max(dot(terrainBlend, vec3(1.0)), 0.0001);
        vec4 terrainX = texture2D(map, vTerrainWorld.zy * 0.055);
        vec4 terrainY = texture2D(map, vTerrainWorld.xz * 0.055);
        vec4 terrainZ = texture2D(map, vTerrainWorld.xy * 0.055);
        vec4 terrainTexel = terrainX * terrainBlend.x + terrainY * terrainBlend.y + terrainZ * terrainBlend.z;
        diffuseColor *= terrainTexel;
#endif`);
    };
    this.materials.forestFloor.customProgramCacheKey = () => 'costa-forest-triplanar-v1';
    this.materials.asphalt.onBeforeCompile = shader => {
      shader.vertexShader = `varying vec2 vRoadMacro;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoadMacro = position.xz;');
      shader.fragmentShader = `varying vec2 vRoadMacro;\n${shader.fragmentShader}`.replace('#include <map_fragment>', '#include <map_fragment>\nfloat roadMacro = sin(vRoadMacro.x * 0.019) * sin(vRoadMacro.y * 0.014);\ndiffuseColor.rgb *= 0.94 + roadMacro * 0.055;');
    };
    for (const material of [this.materials.foliage, this.materials.foliageFine]) {
      material.userData.foliage = { radialNormals: true, translucency: true, wind: true };
      material.onBeforeCompile = shader => {
        shader.uniforms.uFoliageTime = { value: 0 };
        shader.vertexShader = `uniform float uFoliageTime;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(uFoliageTime * 1.15 + position.y * 0.7 + position.z * 0.35) * 0.035 * smoothstep(1.0, 9.0, position.y);');
        shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.22, 0.16, 0.065);');
        this.foliageShaders.push(shader);
      };
    }
    this.materials.driftSand.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\nfloat driftFeather = smoothstep(0.0, 0.16, fract(abs(vMapUv.x) * 1.25));\ndiffuseColor.a *= driftFeather;\n#endif');
    };
    onProgress(1, 'Coastal materials ready');
    return this.materials;
  }

  update(time) {
    for (const shader of this.foliageShaders) shader.uniforms.uFoliageTime.value = time;
  }

  getAudit() {
    return Object.entries(this.manifest).map(([name, entry]) => ({
      name, id: entry.id, source: entry.source, license: entry.license,
      albedo: entry.diffuse, normal: entry.normal,
      albedoSize: entry.maps?.diffuse ? [entry.maps.diffuse.image.width, entry.maps.diffuse.image.height] : null,
      normalSize: entry.maps?.normal ? [entry.maps.normal.image.width, entry.maps.normal.image.height] : null,
      anisotropy: entry.maps?.diffuse?.anisotropy ?? 0,
      generated: false,
    }));
  }
}
