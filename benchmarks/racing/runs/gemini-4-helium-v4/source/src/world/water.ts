import * as THREE from 'three';
import type { Terrain } from './terrain';
import type { TimeOfDay } from '../types';

export interface OceanSystem {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  update(time: number, sunDir: THREE.Vector3, mode: TimeOfDay, camPos: THREE.Vector3): void;
}

/**
 * Commercial-grade Mediterranean coastal sea shader:
 * - Extends seamlessly to the horizon (7000 x 7000 m)
 * - Encodes real baked shoreline seabed depth from the single-source-of-truth Terrain heightfield!
 * - Depth-based absorption: translucent turquoise shallows -> deep cobalt offshore
 * - Multi-frequency animated Gerstner-like wave normals
 * - Animated shoreline & coastal-rock foam bands
 * - Fresnel sky reflection + crisp golden-hour / moonlit sun specular glitter track
 */
export function buildOcean(terrain: Terrain, seaLevel: number): OceanSystem {
  // Bake terrain depth texture (512x512 RGBA DataTexture storing water depth — NOT a primary albedo/normal map!)
  const texSize = 256;
  const depthData = new Uint8Array(texSize * texSize * 4);
  for (let iz = 0; iz < texSize; iz++) {
    const z = terrain.minZ + (iz / (texSize - 1)) * (terrain.maxZ - terrain.minZ);
    for (let ix = 0; ix < texSize; ix++) {
      const x = terrain.minX + (ix / (texSize - 1)) * (terrain.maxX - terrain.minX);
      const h = terrain.sampleHeight(x, z);
      const depth = Math.max(0, seaLevel - h);
      const normDepth = Math.min(1, depth / 14.0);
      const idx = (iz * texSize + ix) * 4;
      depthData[idx] = Math.round(normDepth * 255);
      depthData[idx + 1] = h > seaLevel - 0.15 ? 255 : 0; // shoreline flag
      depthData[idx + 2] = 0;
      depthData[idx + 3] = 255;
    }
  }
  const depthTex = new THREE.DataTexture(depthData, texSize, texSize, THREE.RGBAFormat);
  depthTex.minFilter = THREE.LinearFilter;
  depthTex.magFilter = THREE.LinearFilter;
  depthTex.wrapS = THREE.ClampToEdgeWrapping;
  depthTex.wrapT = THREE.ClampToEdgeWrapping;
  depthTex.needsUpdate = true;

  const uniforms: Record<string, THREE.IUniform> = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.38, 0.14, -0.91).normalize() },
    uSunColor: { value: new THREE.Color('#ffbd76') },
    uSkyHorizon: { value: new THREE.Color('#f7b581') },
    uSkyZenith: { value: new THREE.Color('#2d4d7c') },
    uShallowColor: { value: new THREE.Color('#0f8b91') },
    uDeepColor: { value: new THREE.Color('#062044') },
    uFogColor: { value: new THREE.Color('#e3a77d') },
    uFogDensity: { value: 0.00058 },
    uDepthTex: { value: depthTex },
    uTerrainBounds: { value: new THREE.Vector4(terrain.minX, terrain.minZ, terrain.maxX - terrain.minX, terrain.maxZ - terrain.minZ) },
    uNightFactor: { value: 0.0 },
    uCamPos: { value: new THREE.Vector3() },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // Subtle real vertex swell for close shoreline motion
        float w1 = sin(wp.x * 0.09 + uTime * 1.15) * cos(wp.z * 0.07 + uTime * 0.9) * 0.16;
        float w2 = sin(wp.x * 0.21 - wp.z * 0.18 + uTime * 1.8) * 0.07;
        wp.y += w1 + w2;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSkyZenith;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform sampler2D uDepthTex;
      uniform vec4 uTerrainBounds;
      uniform float uNightFactor;
      uniform vec3 uCamPos;
      varying vec3 vWorldPos;

      float waveHeight(vec2 p, float t) {
        float h = 0.0;
        h += sin(dot(p, vec2(0.18, 0.07)) + t * 1.3) * 0.45;
        h += sin(dot(p, vec2(-0.11, 0.22)) + t * 1.65) * 0.32;
        h += sin(dot(p, vec2(0.39, -0.29)) + t * 2.25) * 0.16;
        h += sin(dot(p, vec2(-0.57, -0.44)) + t * 2.95) * 0.09;
        h += sin(dot(p, vec2(0.95, 0.62)) + t * 3.8) * 0.045;
        return h;
      }

      void main() {
        vec2 wp = vWorldPos.xz;
        float eps = 0.45;
        float hC = waveHeight(wp, uTime);
        float hX = waveHeight(wp + vec2(eps, 0.0), uTime);
        float hZ = waveHeight(wp + vec2(0.0, eps), uTime);
        // Distance-dampen wave normal frequency to eliminate shimmering horizon aliasing
        float dist = length(vWorldPos - uCamPos);
        float nFade = mix(0.28, 0.08, smoothstep(40.0, 900.0, dist));
        vec3 N = normalize(vec3((hC - hX) * nFade / eps, 1.0, (hC - hZ) * nFade / eps));
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Lookup baked seabed depth from terrain heightfield
        vec2 dUv = (wp - uTerrainBounds.xy) / uTerrainBounds.zw;
        float depth = 1.0;
        if (dUv.x >= 0.0 && dUv.x <= 1.0 && dUv.y >= 0.0 && dUv.y <= 1.0) {
          depth = texture2D(uDepthTex, dUv).r;
        }

        // Depth-based color absorption: turquoise shallows -> rich Mediterranean deep blue
        vec3 waterBody = mix(uShallowColor, uDeepColor, smoothstep(0.0, 0.42, depth));
        waterBody *= mix(1.0, 0.24, uNightFactor);

        // Fresnel sky reflection
        float NoV = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.03 + 0.97 * pow(1.0 - NoV, 4.4);
        vec3 R = reflect(-V, N);
        vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.55, max(0.0, R.y)));
        vec3 col = mix(waterBody, skyRefl, fresnel * 0.85);

        // Crisp sun/moon specular glitter track across wavelets!
        vec3 H = normalize(L + V);
        float specSharp = pow(max(0.0, dot(N, H)), mix(380.0, 220.0, uNightFactor));
        float specBroad = pow(max(0.0, dot(N, H)), 28.0) * 0.24;
        col += uSunColor * (specSharp * mix(2.2, 1.15, uNightFactor) + specBroad * mix(0.65, 0.22, uNightFactor));

        // Animated shoreline foam!
        float surfBand = 1.0 - smoothstep(0.0, 0.22, depth);
        float waveRoll = sin(depth * 42.0 - uTime * 2.8 + sin(wp.x * 0.17 + wp.y * 0.13) * 2.2);
        float foamEdge = smoothstep(0.35, 0.85, waveRoll) * surfBand;
        float shoreLine = (1.0 - smoothstep(0.0, 0.055, depth)) * (0.72 + 0.28 * sin(uTime * 3.1 + wp.y * 0.35));
        float foam = clamp(foamEdge * 0.65 + shoreLine * 0.95, 0.0, 1.0);
        vec3 foamCol = mix(vec3(0.95, 0.93, 0.89), vec3(0.32, 0.40, 0.52), uNightFactor);
        col = mix(col, foamCol, foam * 0.88);

        // Aerial perspective fog blending smoothly into horizon
        float fogAmt = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogAmt, 0.0, 0.98));

        // Shallow water transparency revealing wet sand/rocks underneath
        float alpha = mix(0.66, 0.98, smoothstep(0.0, 0.16, depth));
        alpha = max(alpha, foam * 0.92);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const geom = new THREE.PlaneGeometry(7000, 7000, 140, 140);
  geom.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(200, seaLevel, 0);
  mesh.name = 'mediterranean_ocean';
  mesh.renderOrder = 2;

  return {
    mesh,
    uniforms,
    update(time, sunDir, mode, camPos) {
      uniforms.uTime.value = time;
      uniforms.uSunDir.value.copy(sunDir).normalize();
      uniforms.uCamPos.value.copy(camPos);
      if (mode === 'golden_hour') {
        uniforms.uNightFactor.value = 0.0;
        uniforms.uSunColor.value.set('#ffbe78');
        uniforms.uSkyHorizon.value.set('#d98e54');
        uniforms.uSkyZenith.value.set('#1c4070');
        uniforms.uShallowColor.value.set('#1ea6a6');
        uniforms.uDeepColor.value.set('#0a2d54');
        uniforms.uFogColor.value.set('#d99362');
        uniforms.uFogDensity.value = 0.00046;
      } else {
        uniforms.uNightFactor.value = 1.0;
        uniforms.uSunColor.value.set('#9ab8ee');
        uniforms.uSkyHorizon.value.set('#091322');
        uniforms.uSkyZenith.value.set('#02050d');
        uniforms.uShallowColor.value.set('#082330');
        uniforms.uDeepColor.value.set('#020b18');
        uniforms.uFogColor.value.set('#060c18');
        uniforms.uFogDensity.value = 0.00062;
      }
    },
  };
}
