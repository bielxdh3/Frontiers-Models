// Procedural surface recipes. Each defines `vec4 surface(vec3 p)`: rgb = linear albedo colour,
// a = relief (0.5 = datum). p is the unit direction of the texel in body-local axes:
// +X prime meridian, +Y north pole, east longitude toward -Z. Named features use approximate
// planetographic coordinates; everything else is seeded noise. These are illustrative textures,
// not imagery, and the interface says so.

const mercury = /* glsl */`
vec4 surface(vec3 p) {
  float bright = 0.0, h = 0.0;
  h += craters(p, 5.0, 0.55, 1.0, 0.10, bright) * 0.9;
  h += craters(p, 11.0, 0.62, 2.0, 0.08, bright) * 0.55;
  h += craters(p, 24.0, 0.62, 3.0, 0.05, bright) * 0.3;
  h += craters(p, 52.0, 0.55, 4.0, 0.0, bright) * 0.15;
  float n = fbm(p * 3.0, 5);
  float plains = smoothstep(0.05, 0.3, fbm(p * 1.6 + 9.0, 4));
  vec3 base = mix(vec3(0.27, 0.255, 0.24), vec3(0.40, 0.37, 0.33), plains * 0.6 + n * 0.5 + 0.25);
  base *= 0.85 + 0.3 * fbm(p * 18.0, 4);
  float cal = capMask(p, 170.0, 30.5, 17.0, 0.25);                 // Caloris Planitia
  base = mix(base, vec3(0.45, 0.40, 0.33), cal * 0.5);
  base += vec3(0.30, 0.31, 0.33) * clamp(bright, 0.0, 1.0) * 0.55;
  return vec4(base, 0.5 + h * 0.9 + n * 0.03 - cal * 0.03);
}`;

const venus = /* glsl */`
vec4 surface(vec3 p) {
  float shear = abs(p.y) * 2.4;
  float ca = cos(shear), sa = sin(shear);
  vec3 r = vec3(ca * p.x - sa * p.z, p.y, sa * p.x + ca * p.z);     // recumbent-Y cloud pattern
  float c1 = fbm(warp3(vec3(r.x, r.y * 3.0, r.z) * 2.2, 0.6, 3), 5);
  float c2 = fbm(vec3(r.x, r.y * 6.0, r.z) * 5.0 + 20.0, 4);
  float t = 0.5 + 0.5 * c1 + 0.2 * c2;
  vec3 col = mix(vec3(0.72, 0.63, 0.44), vec3(0.95, 0.90, 0.76), smoothstep(0.2, 0.9, t));
  col = mix(col, vec3(0.93, 0.9, 0.82), smoothstep(0.7, 1.0, abs(p.y)) * 0.5);
  return vec4(col, 0.5);
}`;

const earth = /* glsl */`
float landAt(vec3 p, out float raw) {
  vec2 w = vec2(fbm(p * 9.0 + 3.0, 4), fbm(p * 9.0 + 47.0, 4)) * 0.011 + vec2(fbm(p * 30.0, 3), fbm(p * 30.0 + 9.0, 3)) * 0.0035;
  raw = texture2D(uMask, vUv + w * vec2(1.0 / max(cos(radians(gLat)), 0.2), 1.0)).r;
  return smoothstep(0.44, 0.56, raw);
}
vec4 surface(vec3 p) {
  float m; float land = landAt(p, m);
  float alat = abs(gLat);
  float elev = fbm(p * 6.0 + 11.0, 6) * 0.5 + 0.5;
  float mount = ridged(p * 9.0 + 5.0, 5);
  float humid = fbm(p * 3.5 + 21.0, 5);
  float patchy = fbm(p * 9.0 + 40.0, 5);
  vec3 pw = normalize(p + 0.05 * fbm3(p * 5.0 + 9.0, 4));           // organic outlines for the hand-placed regions
  setLL(pw);
  float belts = 0.0;                                                 // major mountain systems (approximate)
  belts += ellG(88.0, 32.5, 13.0, 4.5);                              // Tibet / Himalaya
  belts += ellG(-70.5, -20.0, 2.6, 24.0);                            // Andes
  belts += ellG(-110.0, 42.0, 6.0, 12.0) * 0.8;                      // Rocky Mountains
  belts += ellG(10.0, 46.5, 5.0, 1.8) * 0.8;                         // Alps
  belts += ellG(44.0, 42.5, 4.5, 1.3) * 0.7;                         // Caucasus
  belts += ellG(-150.0, 62.5, 8.0, 2.5) * 0.7;                       // Alaska Range
  float desert = 0.0;                                                // major deserts (approximate)
  desert += ellG(10.0, 23.5, 29.0, 8.5);                             // Sahara
  desert += ellG(47.0, 23.0, 9.0, 8.0);                              // Arabia
  desert += ellG(57.0, 32.0, 8.0, 5.0) * 0.8;                        // Iranian plateau
  desert += ellG(62.0, 41.5, 12.0, 4.5) * 0.9;                       // Karakum / Kyzylkum
  desert += ellG(84.0, 39.0, 9.0, 3.0);                              // Taklamakan
  desert += ellG(103.0, 42.5, 10.0, 3.5);                            // Gobi
  desert += ellG(72.0, 27.0, 3.5, 3.0) * 0.8;                        // Thar
  desert += ellG(128.0, -25.0, 13.0, 6.0);                           // Australian interior
  desert += ellG(20.0, -24.0, 5.0, 5.0) * 0.9;                       // Kalahari
  desert += ellG(14.5, -23.0, 1.8, 6.0);                             // Namib
  desert += ellG(-112.0, 31.0, 5.5, 5.0) * 0.9;                      // Sonoran / Chihuahuan
  desert += ellG(-116.0, 39.5, 4.0, 3.5) * 0.7;                      // Great Basin
  desert += ellG(-69.5, -23.5, 1.5, 6.0);                            // Atacama
  desert += ellG(-68.0, -44.0, 3.5, 6.0) * 0.6;                      // Patagonian steppe
  desert += ellG(44.0, 6.0, 5.0, 5.0) * 0.6;                         // Horn of Africa
  float greenland = ellG(-41.0, 73.0, 13.0, 9.5);
  setLL(p);
  float high = clamp(smoothstep(0.25, 0.75, belts) * (0.35 + 0.75 * mount) + 0.15 * mount * elev, 0.0, 1.0);
  float arid = smoothstep(0.2, 0.66, desert + patchy * 0.3 - humid * 0.12);
  float tropic = exp(-pow(gLat / 14.0, 2.0)) * (0.75 + humid * 0.5);
  float boreal = exp(-pow((alat - 56.0) / 9.0, 2.0));
  float veg = clamp(0.5 + 0.55 * humid + 0.5 * tropic + 0.45 * boreal + 0.2 * patchy, 0.0, 1.0);
  vec3 forest = mix(vec3(0.045, 0.13, 0.04), vec3(0.02, 0.10, 0.028), tropic);
  vec3 grass = vec3(0.16, 0.20, 0.07);
  vec3 steppe = vec3(0.31, 0.27, 0.13);
  vec3 sand = mix(vec3(0.58, 0.45, 0.27), vec3(0.70, 0.58, 0.39), fbm(p * 25.0, 3) * 0.5 + 0.5);
  vec3 rock = vec3(0.30, 0.26, 0.22);
  vec3 tundra = vec3(0.25, 0.25, 0.18);
  vec3 lc = mix(steppe, grass, smoothstep(0.2, 0.5, veg));
  lc = mix(lc, forest, smoothstep(0.5, 0.9, veg));
  lc = mix(lc, steppe, smoothstep(0.0, 0.55, arid) * 0.85);
  lc = mix(lc, sand, smoothstep(0.4, 1.0, arid));
  lc = mix(lc, tundra, smoothstep(58.0, 70.0, alat + humid * 6.0));
  lc = mix(lc, rock, smoothstep(0.35, 0.85, high) * 0.85);
  float ice = smoothstep(66.0, 76.0, alat + elev * 9.0 - 2.0);
  ice = max(ice, 1.0 - smoothstep(-62.0, -59.0, gLat));              // Antarctic ice sheet
  ice = max(ice, smoothstep(0.34, 0.5, greenland + patchy * 0.1));   // Greenland ice sheet
  ice = max(ice, smoothstep(0.6, 0.9, high) * smoothstep(0.45, 0.8, mount) * 0.9);   // snow follows the ridges
  lc = mix(lc, vec3(0.90, 0.93, 0.96), ice);
  lc *= 0.82 + 0.36 * elev;
  float shallow = smoothstep(0.2, 0.44, m);
  vec3 sea = mix(vec3(0.012, 0.05, 0.155), vec3(0.03, 0.15, 0.26), shallow * 0.8 + 0.15 * fbm(p * 5.0, 3));
  float seaIce = smoothstep(72.0, 80.0, gLat + fbm(p * 12.0, 4) * 6.0) + smoothstep(63.0, 70.0, -gLat + fbm(p * 12.0, 4) * 5.0);
  sea = mix(sea, vec3(0.82, 0.88, 0.93), clamp(seaIce, 0.0, 1.0) * 0.9);
  vec3 col = mix(sea, lc, land);
  float h = land * (0.08 + 0.5 * high + 0.1 * elev);
  return vec4(col, 0.5 + h * 0.5);
}
// R: clouds, G: illustrative night lights, B: water mask (specular)
vec4 aux(vec3 p) {
  float m; float land = landAt(p, m);
  float alat = abs(gLat);
  vec3 q = warp3(p * 2.2 + 100.0, 0.75, 4);
  float big = fbm(q * 1.7, 5);                                       // weather systems
  float mid = fbm(q * 5.5 + 20.0, 5);
  float fine = fbm(p * 24.0 + 55.0, 4);
  float zonal = 0.10 * exp(-pow(gLat / 8.0, 2.0)) + 0.15 * exp(-pow((alat - 52.0) / 14.0, 2.0)) - 0.17 * exp(-pow((alat - 24.0) / 10.0, 2.0));
  float cloud = smoothstep(0.04, 0.42, big * 0.55 + mid * 0.36 + fine * 0.15 + zonal);
  cloud *= 0.55 + 0.45 * smoothstep(-0.35, 0.35, fine + mid * 0.5);
  float sw = ridged(warp3(p * 3.0 + 7.0, 0.9, 3) * 1.4, 4);          // frontal bands at mid-latitudes
  cloud = clamp(cloud + smoothstep(0.64, 0.92, sw) * 0.5 * smoothstep(28.0, 45.0, alat) * (1.0 - smoothstep(62.0, 78.0, alat)), 0.0, 1.0);
  float pop = max(max(ellMask(p, 10.0, 49.0, 22.0, 9.0, 0.7), ellMask(p, 80.0, 23.0, 11.0, 9.0, 0.7)),
              max(max(ellMask(p, 115.0, 33.0, 10.0, 10.0, 0.7), ellMask(p, -84.0, 38.0, 13.0, 8.0, 0.7)),
              max(max(ellMask(p, 137.0, 36.0, 4.0, 4.0, 0.6), ellMask(p, -47.0, -22.0, 6.0, 6.0, 0.7)), max(ellMask(p, -118.0, 36.0, 4.0, 5.0, 0.7), ellMask(p, 31.0, 28.0, 3.0, 4.0, 0.6)))));
  float cl = smoothstep(0.1, 0.5, fbm(p * 60.0, 4)) * smoothstep(0.0, 0.35, fbm(p * 22.0 + 4.0, 4) + 0.1);
  float lights = land * cl * (0.1 + 0.9 * pop) * (1.0 - smoothstep(60.0, 70.0, alat));
  return vec4(cloud, lights, 1.0 - land, 1.0);
}`;

const moon = /* glsl */`
vec4 surface(vec3 p) {
  float bright = 0.0, h = 0.0;
  vec3 pw = normalize(p + 0.07 * fbm3(p * 3.4 + 3.0, 5));           // irregular shorelines for the maria
  setLL(pw);
  float f = 0.0;                                                    // approximate selenographic positions and sizes
  f += ellG(-15.6, 32.8, 19.0, 17.0);                               // Mare Imbrium
  f += ellG(17.5, 28.0, 11.0, 10.5);                                // Serenitatis
  f += ellG(31.4, 8.5, 14.0, 11.0);                                 // Tranquillitatis
  f += ellG(59.1, 17.0, 8.5, 7.0);                                  // Crisium
  f += ellG(51.3, -7.8, 10.0, 12.5);                                // Fecunditatis
  f += ellG(35.5, -15.2, 6.0, 6.0);                                 // Nectaris
  f += ellG(-16.6, -21.3, 12.0, 10.0);                              // Nubium
  f += ellG(-38.6, -24.4, 7.0, 7.0);                                // Humorum
  f += ellG(-57.4, 18.4, 17.0, 30.0);                               // Oceanus Procellarum
  f += ellG(1.4, 56.0, 38.0, 4.5) * 0.95;                           // Frigoris
  f += ellG(3.6, 13.3, 5.0, 4.5);                                   // Vaporum
  f += ellG(-23.1, -10.0, 7.0, 6.0);                                // Cognitum
  f += ellG(-30.9, 7.5, 9.0, 7.0) * 0.9;                            // Insularum
  f += ellG(147.9, 27.3, 4.5, 4.5);                                 // Moscoviense (far side)
  f += ellG(-92.8, -19.4, 4.5, 4.5);                                // Orientale
  f += ellG(87.5, 1.3, 5.5, 6.0);                                   // Smythii
  f += ellG(86.1, 13.3, 5.0, 5.0) * 0.85;                           // Marginis
  f += ellG(93.0, -38.9, 9.0, 8.0) * 0.7;                           // Australe (patchy)
  f += ellG(163.5, -33.7, 4.5, 4.0) * 0.9;                          // Ingenii (far side)
  f += ellG(81.5, 56.8, 4.5, 4.0) * 0.9;                            // Humboldtianum
  float spa = ellG(-169.0, -53.0, 34.0, 30.0);                      // South Pole-Aitken basin
  setLL(p);
  float edge = fbm(p * 7.0 + 4.0, 6);
  float mare = smoothstep(0.33, 0.5, f + edge * 0.3);
  mare *= 0.8 + 0.2 * smoothstep(-0.3, 0.3, fbm(p * 3.0 + 17.0, 4));
  h += craters(p, 4.0, 0.5, 11.0, 0.06, bright) * 0.9;
  h += craters(p, 9.0, 0.62, 12.0, 0.06, bright) * 0.6;
  h += craters(p, 20.0, 0.65, 13.0, 0.05, bright) * 0.32;
  h += craters(p, 44.0, 0.6, 14.0, 0.0, bright) * 0.16;
  h *= mix(1.0, 0.3, mare);
  float rays = rayCrater(p, -11.2, -43.3, 1.4, 16.0, h) * 1.0       // Tycho
             + rayCrater(p, -20.1, 9.6, 1.5, 7.0, h) * 0.8          // Copernicus
             + rayCrater(p, -38.0, 8.1, 0.6, 4.5, h) * 0.6          // Kepler
             + rayCrater(p, -47.4, 23.7, 0.7, 3.5, h) * 0.8;        // Aristarchus
  float n = fbm(p * 14.0, 5);
  vec3 highland = vec3(0.43, 0.42, 0.40) * (0.92 + 0.16 * n + 0.1 * fbm(p * 3.0 + 8.0, 4));
  vec3 basalt = vec3(0.19, 0.185, 0.19) * (0.9 + 0.22 * fbm(p * 9.0 + 2.0, 4));
  vec3 col = mix(highland, basalt, mare);
  col = mix(col, col * 0.76, spa * (1.0 - mare));
  col += vec3(0.36, 0.36, 0.35) * clamp(bright * 0.5 + rays * 0.55, 0.0, 1.0) * mix(1.0, 0.7, mare);
  return vec4(col, 0.5 + h * 0.85 - mare * 0.05 + n * 0.02);
}`;

const mars = /* glsl */`
vec4 surface(vec3 p) {
  float bright = 0.0, h = 0.0;
  float n = fbm(p * 2.2 + 3.0, 6), n2 = fbm(p * 7.0 + 8.0, 5);
  vec3 pw = normalize(p + 0.1 * fbm3(p * 2.6 + 1.0, 5));             // irregular outlines for the albedo features
  setLL(pw);
  float f = 0.0;                                                     // classical albedo features, approximate positions
  f += ellG(69.5, 9.0, 8.0, 14.0);                                   // Syrtis Major
  f += ellG(-24.0, 46.0, 17.0, 11.0);                                // Mare Acidalium
  f += ellG(-32.0, 28.0, 6.0, 7.0) * 0.8;                            // Niliacus Lacus
  f += ellG(112.0, 48.0, 22.0, 8.0) * 0.6;                           // Utopia
  f += ellG(20.0, -8.0, 21.0, 4.5);                                  // Sinus Sabaeus / Meridiani
  f += ellG(-24.0, -10.0, 6.0, 8.0);                                 // Margaritifer Sinus
  f += ellG(-40.0, -26.0, 17.0, 9.0);                                // Mare Erythraeum
  f += ellG(-52.0, -14.0, 8.0, 5.0) * 0.9;                           // Aurorae Sinus
  f += ellG(-86.0, -26.0, 6.0, 4.5);                                 // Solis Lacus
  f += ellG(104.0, -21.0, 17.0, 9.0);                                // Mare Tyrrhenum
  f += ellG(150.0, -26.0, 27.0, 8.0);                                // Mare Cimmerium
  f += ellG(-155.0, -34.0, 22.0, 7.0);                               // Mare Sirenum
  f += ellG(30.0, -38.0, 20.0, 8.0) * 0.6;                           // Noachis / Hellespontus
  f += bandMask(gLat, 66.0, 5.0, 6.0) * 0.5;                         // dark collar around the north polar cap
  float hellas = ellG(70.0, -42.0, 17.0, 12.0), argyre = ellG(-43.0, -50.0, 7.5, 7.0);
  float tharsis = ellG(-108.0, 2.0, 26.0, 26.0);
  setLL(p);
  float dark = smoothstep(0.26, 0.56, f * (0.85 + 0.5 * n2) + n * 0.2 + n2 * 0.1 - 0.5 * hellas - 0.4 * argyre);
  dark *= 0.7 + 0.3 * smoothstep(-0.3, 0.3, fbm(p * 5.0 + 60.0, 5));
  float olympus = capMask(p, -133.8, 18.65, 4.4, 0.6);
  float montes = capMask(p, -120.5, -8.4, 2.6, 0.6) + capMask(p, -112.6, 0.8, 2.4, 0.6) + capMask(p, -104.5, 11.9, 2.4, 0.6);
  float elysium = capMask(p, 147.2, 25.0, 3.2, 0.6);
  float vm = (1.0 - smoothstep(0.7, 2.1, abs(gLat + 10.0 + 2.5 * sin(radians(gLon) * 3.0) + n2 * 3.0)))
           * smoothstep(-100.0, -90.0, gLon) * (1.0 - smoothstep(-50.0, -38.0, gLon));     // Valles Marineris
  float south = 0.3 + 0.7 * smoothstep(-0.2, 0.3, -p.y + n * 0.6);                          // cratered southern highlands
  h += craters(p, 6.0, 0.4, 21.0, 0.0, bright) * 0.7 * south;
  h += craters(p, 15.0, 0.5, 22.0, 0.0, bright) * 0.4 * south;
  h += craters(p, 34.0, 0.5, 23.0, 0.0, bright) * 0.2;
  vec3 ochre = mix(vec3(0.60, 0.33, 0.17), vec3(0.75, 0.48, 0.28), smoothstep(-0.45, 0.45, n + n2 * 0.4));
  vec3 col = mix(ochre, vec3(0.25, 0.15, 0.105), dark * 0.85);
  col = mix(col, vec3(0.80, 0.57, 0.37), smoothstep(0.3, 0.7, max(hellas, argyre)) * 0.6);
  col = mix(col, vec3(0.72, 0.44, 0.25), smoothstep(0.2, 0.8, tharsis) * 0.35);
  col = mix(col, vec3(0.20, 0.11, 0.08), vm * 0.6);
  col *= 0.94 + 0.1 * fbm(p * 22.0, 4);
  float capN = smoothstep(79.0, 84.0, gLat + n2 * 4.0), capS = smoothstep(83.0, 87.0, -gLat + n2 * 3.0 + 1.5);
  col = mix(col, vec3(0.92, 0.9, 0.88), max(capN, capS));
  float relief = smoothstep(0.1, 0.9, tharsis) * 0.16 + olympus * 0.3 + montes * 0.2 + elysium * 0.14
               - smoothstep(0.25, 0.75, hellas) * 0.22 - smoothstep(0.25, 0.75, argyre) * 0.12 - vm * 0.22 + south * 0.06;
  return vec4(col, 0.42 + relief + h * 0.7 + n2 * 0.02);
}`;

const jupiter = /* glsl */`
vec4 surface(vec3 p) {
  vec3 q = vec3(p.x, p.y * 3.0, p.z);
  float turb = fbm(warp3(q * 2.2, 0.5, 3) * vec3(1.0, 2.5, 1.0), 5);
  float fine = fbm(vec3(p.x * 12.0, p.y * 60.0, p.z * 12.0) + 3.0, 4);
  float l = gLat + turb * 2.6 + fine * 0.9;
  float belts = 0.0;
  belts += bandMask(l, 13.0, 5.5, 2.5);                 // North Equatorial Belt
  belts += bandMask(l, -14.0, 5.5, 2.5) * 0.9;          // South Equatorial Belt
  belts += bandMask(l, 30.0, 3.0, 2.0) * 0.6;           // North Temperate Belt
  belts += bandMask(l, -32.0, 3.0, 2.0) * 0.55;         // South Temperate Belt
  belts += bandMask(l, 44.0, 2.5, 2.0) * 0.4 + bandMask(l, -46.0, 2.5, 2.0) * 0.4;
  belts += smoothstep(52.0, 72.0, abs(l)) * 0.55;
  belts = clamp(belts, 0.0, 1.0);
  float streak = fbm(vec3(p.x * 4.0, p.y * 34.0, p.z * 4.0) + 17.0, 5);          // long streaks inside the bands
  belts *= 0.74 + 0.4 * smoothstep(-0.35, 0.35, streak);
  vec3 zone = vec3(0.86, 0.80, 0.68) * (0.94 + 0.1 * streak), belt = vec3(0.50, 0.30, 0.18), pole = vec3(0.40, 0.36, 0.34);
  vec3 col = mix(zone, belt, clamp(belts, 0.0, 1.0));
  col = mix(col, pole, smoothstep(55.0, 80.0, abs(l)) * 0.7);
  col = mix(col, vec3(0.90, 0.86, 0.78), bandMask(l, 0.0, 4.0, 3.0) * 0.35);
  float fest = smoothstep(0.25, 0.6, fbm(vec3(p.x * 9.0, p.y * 4.0, p.z * 9.0) + 31.0, 4)) * bandMask(l, 7.0, 2.0, 2.0);
  col = mix(col, vec3(0.42, 0.46, 0.52), fest * 0.45);
  float dl = mod(gLon + 540.0, 360.0) - 180.0;
  vec2 g = vec2(dl * cos(radians(22.0)), gLat + 22.0) / vec2(9.5, 5.5);                 // Great Red Spot, ~22 S
  float gr = length(g);
  float swirl = fbm(vec3(g * 2.5, 1.0) + atan(g.y, g.x), 3);
  float grs = 1.0 - smoothstep(0.75, 1.0, gr + swirl * 0.12);
  col = mix(col, zone, (1.0 - smoothstep(1.0, 1.6, gr)) * 0.55);
  col = mix(col, mix(vec3(0.64, 0.25, 0.15), vec3(0.78, 0.42, 0.26), smoothstep(0.0, 0.8, gr)), grs * 0.92);
  for (int k = 0; k < 5; k++) {
    float o = ellMask(p, -150.0 + float(k) * 63.0, -33.5, 3.2, 2.0, 0.5);               // white ovals
    col = mix(col, vec3(0.93, 0.9, 0.84), o * 0.8);
  }
  col *= 0.92 + 0.16 * fine;
  return vec4(col, 0.5);
}`;

const saturn = /* glsl */`
vec4 surface(vec3 p) {
  float turb = fbm(vec3(p.x * 2.0, p.y * 7.0, p.z * 2.0), 4);
  float fine = fbm(vec3(p.x * 10.0, p.y * 70.0, p.z * 10.0) + 7.0, 4);
  float l = gLat + turb * 2.2 + fine * 0.6;
  float b = 0.5 + 0.3 * sin(radians(l) * 9.0) + 0.2 * sin(radians(l) * 23.0 + 1.3);
  vec3 col = mix(vec3(0.70, 0.60, 0.42), vec3(0.86, 0.76, 0.56), clamp(b, 0.0, 1.0));
  col = mix(col, vec3(0.93, 0.85, 0.66), bandMask(l, 0.0, 9.0, 6.0) * 0.5);
  col = mix(col, vec3(0.62, 0.62, 0.52), smoothstep(60.0, 85.0, abs(l)) * 0.6);
  float ang = atan(p.z, p.x);
  float hexR = (90.0 - gLat) / (12.0 * (1.0 + 0.045 * cos(6.0 * ang)));                  // north polar hexagon, ~78 N
  float hex = (1.0 - smoothstep(0.86, 1.0, hexR)) * smoothstep(0.0, 1.0, gLat - 70.0);
  col = mix(col, vec3(0.50, 0.50, 0.44), hex * 0.55 * smoothstep(0.55, 0.95, hexR) + hex * 0.2);
  col *= 0.95 + 0.1 * fine;
  return vec4(col, 0.5);
}`;

const uranus = /* glsl */`
vec4 surface(vec3 p) {
  float t = fbm(vec3(p.x * 2.0, p.y * 9.0, p.z * 2.0), 4);
  float l = gLat + t * 2.0;
  vec3 col = vec3(0.58, 0.82, 0.85);
  col = mix(col, vec3(0.70, 0.89, 0.90), smoothstep(40.0, 75.0, l) * 0.6);
  col = mix(col, vec3(0.54, 0.79, 0.84), bandMask(l, -5.0, 8.0, 10.0) * 0.25);
  col *= 0.98 + 0.03 * sin(radians(l) * 14.0) + 0.02 * t;
  return vec4(col, 0.5);
}`;

const neptune = /* glsl */`
vec4 surface(vec3 p) {
  float t = fbm(vec3(p.x * 2.5, p.y * 8.0, p.z * 2.5), 5);
  float fine = fbm(vec3(p.x * 9.0, p.y * 50.0, p.z * 9.0) + 2.0, 4);
  float l = gLat + t * 3.0;
  vec3 col = mix(vec3(0.15, 0.29, 0.72), vec3(0.23, 0.41, 0.84), 0.5 + 0.5 * sin(radians(l) * 7.0));
  col = mix(col, vec3(0.12, 0.22, 0.62), smoothstep(50.0, 85.0, abs(l)) * 0.5);
  float spot = ellMask(p, -30.0, -22.0, 9.0, 5.0, 0.5);
  col = mix(col, vec3(0.07, 0.13, 0.42), spot * 0.7);
  float cirrus = smoothstep(0.38, 0.62, fbm(vec3(p.x * 6.0, p.y * 40.0, p.z * 6.0) + 12.0, 4)) * (bandMask(l, -32.0, 5.0, 5.0) + bandMask(l, 28.0, 4.0, 5.0) * 0.7);
  col = mix(col, vec3(0.86, 0.9, 0.98), clamp(cirrus, 0.0, 1.0) * 0.5);
  col *= 0.95 + 0.1 * fine;
  return vec4(col, 0.5);
}`;

const io = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 3.0, 6), n2 = fbm(p * 11.0 + 5.0, 5);
  vec3 sulfur = mix(vec3(0.78, 0.70, 0.26), vec3(0.88, 0.82, 0.46), n2 * 0.5 + 0.5);
  vec3 col = mix(sulfur, vec3(0.74, 0.42, 0.14), smoothstep(-0.1, 0.4, n + 0.25 * abs(p.y)));
  col = mix(col, vec3(0.90, 0.89, 0.80), smoothstep(0.15, 0.5, fbm(p * 4.0 + 31.0, 5)) * 0.6 * (1.0 - smoothstep(0.5, 0.9, abs(p.y))));
  col = mix(col, vec3(0.45, 0.30, 0.18), smoothstep(0.55, 0.95, abs(p.y)) * 0.6);
  vec3 q = p * 7.0; vec3 ci = floor(q); float dark = 0.0, halo = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 cell = ci + vec3(float(x), float(y), float(z));
    vec3 r = hash33(cell + 5.0);
    if (r.x > 0.35) continue;
    vec3 c = cell + 0.5 + (hash33(cell + 9.0) - 0.5) * 0.7;
    float d = length(q - c);
    dark = max(dark, 1.0 - smoothstep(0.04 + 0.05 * r.y, 0.09 + 0.07 * r.y, d));
    halo = max(halo, (1.0 - smoothstep(0.1, 0.42, d)) * r.z);
  }
  col = mix(col, vec3(0.72, 0.22, 0.08), halo * 0.45);
  col = mix(col, vec3(0.06, 0.05, 0.04), dark);
  float pele = angTo(p, 104.7, -18.7);                                 // Pele and its red plume-deposit ring
  col = mix(col, vec3(0.70, 0.16, 0.07), (1.0 - smoothstep(1.2, 2.6, abs(pele - 9.0))) * 0.7);
  col = mix(col, vec3(0.05, 0.04, 0.03), 1.0 - smoothstep(0.8, 1.6, pele));
  return vec4(col, 0.5 + n2 * 0.04 - dark * 0.1);
}`;

const europa = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 2.5, 5);
  vec3 ice = mix(vec3(0.86, 0.84, 0.78), vec3(0.72, 0.66, 0.56), smoothstep(-0.2, 0.4, n));
  float trailing = smoothstep(-0.2, 0.7, dot(p, sph(90.0, 0.0)));       // trailing hemisphere is browner
  vec3 col = mix(ice, vec3(0.55, 0.38, 0.26), trailing * smoothstep(-0.1, 0.5, fbm(p * 5.0 + 3.0, 5)) * 0.7);
  float lines = 0.0;
  for (int k = 0; k < 4; k++) {
    vec3 ax = normalize(hash33(vec3(float(k) * 7.0 + 2.0)) - 0.5);
    float s = dot(p, ax) * (9.0 + float(k) * 5.0) + fbm(p * 3.0 + float(k) * 13.0, 4) * 2.4;
    float band = abs(fract(s) - 0.5);
    lines = max(lines, (1.0 - smoothstep(0.0, 0.035, band)) * smoothstep(0.1, 0.5, fbm(p * 2.0 + float(k) * 3.1, 3) + 0.25));
  }
  float thin = 1.0 - smoothstep(0.0, 0.05, abs(ridged(p * 6.0 + 20.0, 4) - 0.78));
  col = mix(col, vec3(0.46, 0.27, 0.17), clamp(lines * 0.8 + thin * 0.35, 0.0, 1.0));
  float bright = 0.0;
  float h = craters(p, 9.0, 0.06, 31.0, 0.9, bright) * 0.2;
  col += vec3(0.2) * clamp(bright, 0.0, 1.0) * 0.5;
  return vec4(col, 0.5 + h + lines * 0.04 + n * 0.02);
}`;

const ganymede = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 2.0 + 7.0, 6);
  float darkT = smoothstep(-0.05, 0.25, n + 0.25 * capMask(p, -145.0, 35.0, 38.0, 0.6) - 0.1);   // Galileo Regio
  float grooves = ridged(vec3(p.x * 14.0, p.y * 5.0, p.z * 14.0) + fbm(p * 3.0, 3) * 2.0, 4);
  vec3 light = vec3(0.60, 0.57, 0.52) * (0.85 + 0.3 * grooves);
  vec3 dark = vec3(0.30, 0.26, 0.22) * (0.9 + 0.2 * fbm(p * 12.0, 4));
  vec3 col = mix(light, dark, darkT);
  float bright = 0.0, h = 0.0;
  h += craters(p, 6.0, 0.35, 41.0, 0.35, bright) * 0.5;
  h += craters(p, 14.0, 0.5, 42.0, 0.25, bright) * 0.3;
  h += craters(p, 30.0, 0.5, 43.0, 0.15, bright) * 0.15;
  col += vec3(0.42, 0.42, 0.40) * clamp(bright, 0.0, 1.0) * 0.6;
  col = mix(col, vec3(0.78, 0.78, 0.76), smoothstep(0.62, 0.9, abs(p.y) + n * 0.1) * 0.55);
  return vec4(col, 0.5 + h * 0.8 + (grooves - 0.5) * 0.05 * (1.0 - darkT));
}`;

const callisto = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 5.0, 5);
  vec3 col = vec3(0.21, 0.18, 0.15) * (0.85 + 0.35 * n);
  float bright = 0.0, h = 0.0;
  h += craters(p, 5.0, 0.6, 51.0, 0.4, bright) * 0.6;
  h += craters(p, 11.0, 0.7, 52.0, 0.4, bright) * 0.45;
  h += craters(p, 24.0, 0.7, 53.0, 0.35, bright) * 0.28;
  h += craters(p, 50.0, 0.65, 54.0, 0.3, bright) * 0.14;
  float a = angTo(p, -56.0, 15.0);                                       // Valhalla multi-ring basin
  float aw = a + fbm(p * 9.0 + 3.0, 4) * 2.2;                             // broken, irregular rings
  float val = (1.0 - smoothstep(3.0, 8.0, aw)) * 0.75 + (0.5 + 0.5 * cos(aw * 1.9)) * (1.0 - smoothstep(9.0, 28.0, a)) * smoothstep(7.0, 10.0, a) * 0.13 * (0.6 + 0.8 * fbm(p * 14.0, 3));
  col += vec3(0.45, 0.42, 0.37) * clamp(bright * 0.8 + val, 0.0, 1.0);
  return vec4(col, 0.5 + h * 0.8);
}`;

const titan = /* glsl */`
vec4 surface(vec3 p) {
  float t = fbm(vec3(p.x * 1.5, p.y * 5.0, p.z * 1.5), 4);
  vec3 col = mix(vec3(0.76, 0.50, 0.16), vec3(0.86, 0.62, 0.24), 0.5 + 0.5 * t);
  col = mix(col, vec3(0.64, 0.40, 0.13), smoothstep(0.1, 0.9, p.y + t * 0.2) * 0.35);
  col = mix(col, vec3(0.55, 0.36, 0.16), smoothstep(0.86, 0.98, abs(p.y)) * 0.4);
  return vec4(col, 0.5);
}`;

const enceladus = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 4.0, 5);
  vec3 col = vec3(0.93, 0.94, 0.95) * (0.92 + 0.1 * n);
  float bright = 0.0, h = 0.0;
  float north = smoothstep(-0.15, 0.45, p.y + n * 0.3);
  h += craters(p, 8.0, 0.5, 61.0, 0.0, bright) * 0.45 * north;
  h += craters(p, 18.0, 0.55, 62.0, 0.0, bright) * 0.28 * north;
  float ridges = ridged(p * 9.0 + 3.0, 4);
  col *= 1.0 - (1.0 - north) * (1.0 - smoothstep(0.5, 0.8, ridges)) * 0.10;
  float sp = smoothstep(-0.80, -0.93, p.y);                                // "tiger stripes" at the south pole
  float stripes = (1.0 - smoothstep(0.0, 0.14, abs(fract(p.x * 9.0 + 0.5 * fbm(p * 6.0, 3)) - 0.5))) * sp * step(abs(p.x), 0.24);
  col = mix(col, vec3(0.45, 0.68, 0.80), stripes * 0.75);
  return vec4(col, 0.5 + h * 0.8 + (ridges - 0.5) * 0.04 * (1.0 - north) - stripes * 0.05);
}`;

const triton = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 3.0, 5), n2 = fbm(p * 12.0, 5);
  float capS = smoothstep(0.1, -0.25, p.y + n * 0.35);
  float cant = ridged(p * 16.0, 3);
  vec3 terrain = vec3(0.56, 0.60, 0.60) * (0.85 + 0.25 * cant);
  vec3 cap = mix(vec3(0.86, 0.74, 0.70), vec3(0.93, 0.86, 0.84), n2 * 0.5 + 0.5);
  vec3 col = mix(terrain, cap, capS);
  float st = smoothstep(0.5, 0.8, fbm(vec3(p.x * 30.0, p.y * 6.0, p.z * 30.0) + 5.0, 4)) * capS * smoothstep(-0.95, -0.4, p.y);
  col = mix(col, vec3(0.22, 0.18, 0.18), st * 0.55);
  return vec4(col, 0.5 + (cant - 0.5) * 0.08 * (1.0 - capS) + n2 * 0.02);
}`;

const pluto = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 3.0, 6), n2 = fbm(p * 11.0 + 2.0, 5);
  vec3 col = mix(vec3(0.62, 0.50, 0.38), vec3(0.74, 0.64, 0.52), n2 * 0.5 + 0.5);
  float mac = ellMask(p, 105.0, -7.0, 48.0, 12.0, 0.5) + ellMask(p, -110.0, -8.0, 40.0, 9.0, 0.6) * 0.7;   // dark equatorial maculae
  col = mix(col, vec3(0.20, 0.10, 0.07), smoothstep(0.3, 0.8, mac + n * 0.35));
  float lobeL = ellMask(p, 177.0, 18.0, 13.0, 20.0, 0.3);                // Sputnik Planitia
  float lobeR = ellMask(p, -162.0, 12.0, 12.0, 16.0, 0.45);
  float notch = ellMask(p, -172.0, 38.0, 6.0, 9.0, 0.6);
  float heart = smoothstep(0.35, 0.65, clamp(max(lobeL, lobeR * 0.85) - notch * 0.6, 0.0, 1.0) + n2 * 0.12);
  col = mix(col, vec3(0.93, 0.90, 0.84), heart);
  col = mix(col, vec3(0.80, 0.66, 0.46), smoothstep(0.55, 0.9, p.y + n * 0.1) * 0.7 * (1.0 - heart));
  float bright = 0.0;
  float h = (craters(p, 9.0, 0.4, 71.0, 0.0, bright) * 0.4 + craters(p, 22.0, 0.5, 72.0, 0.0, bright) * 0.2) * (1.0 - heart);
  return vec4(col, 0.5 + h * 0.8 - heart * 0.06 + n2 * 0.03 * (1.0 - heart));
}`;

const charon = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 4.0, 5);
  vec3 col = vec3(0.50, 0.49, 0.48) * (0.88 + 0.25 * n);
  col = mix(col, vec3(0.34, 0.20, 0.16), smoothstep(0.86, 0.97, p.y + n * 0.05));        // Mordor Macula
  float bright = 0.0, h = 0.0;
  h += craters(p, 7.0, 0.45, 81.0, 0.2, bright) * 0.5;
  h += craters(p, 16.0, 0.5, 82.0, 0.15, bright) * 0.3;
  float chasm = 1.0 - smoothstep(1.0, 4.0, abs(gLat - 8.0 - 6.0 * fbm(p * 2.0, 3)));
  col *= 1.0 - chasm * 0.25;
  col += vec3(0.3) * clamp(bright, 0.0, 1.0) * 0.5;
  return vec4(col, 0.5 + h * 0.8 - chasm * 0.1);
}`;

const ceres = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 4.0, 5);
  vec3 col = vec3(0.20, 0.195, 0.19) * (0.85 + 0.3 * n);
  float bright = 0.0, h = 0.0;
  h += craters(p, 5.0, 0.55, 91.0, 0.04, bright) * 0.7;
  h += craters(p, 11.0, 0.6, 92.0, 0.03, bright) * 0.45;
  h += craters(p, 25.0, 0.6, 93.0, 0.0, bright) * 0.25;
  col += vec3(0.25) * clamp(bright, 0.0, 1.0) * 0.4;
  float occ = angTo(p, -120.7, 19.8);                                      // Occator and its bright salt deposits
  h += (occ < 2.6 ? (occ * occ / 6.76 - 1.0) * 0.06 : 0.0) + exp(-pow((occ - 2.6) * 1.6, 2.0)) * 0.03;
  col = mix(col, vec3(0.95, 0.95, 0.92), clamp((1.0 - smoothstep(0.25, 0.6, occ)) + (1.0 - smoothstep(0.1, 0.3, angTo(p, -119.4, 19.6))) * 0.8, 0.0, 1.0));
  return vec4(col, 0.5 + h * 0.85);
}`;

const vesta = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 4.0, 5);
  vec3 col = mix(vec3(0.40, 0.39, 0.37), vec3(0.52, 0.50, 0.46), n * 0.5 + 0.5);
  float bright = 0.0, h = 0.0;
  h += craters(p, 4.0, 0.6, 101.0, 0.08, bright) * 0.8;
  h += craters(p, 9.0, 0.65, 102.0, 0.08, bright) * 0.5;
  h += craters(p, 20.0, 0.6, 103.0, 0.05, bright) * 0.28;
  float rs = angTo(p, 0.0, -75.0);                                         // Rheasilvia basin and central peak
  h += -0.22 * (1.0 - smoothstep(20.0, 42.0, rs)) + 0.2 * (1.0 - smoothstep(0.0, 11.0, rs));
  float troughs = (1.0 - smoothstep(0.0, 1.6, abs(fract(gLat / 5.0 + fbm(p * 2.0, 3) * 0.5) - 0.5) * 5.0)) * bandMask(gLat, -6.0, 10.0, 4.0);
  col *= 1.0 - troughs * 0.18;
  col += vec3(0.3) * clamp(bright, 0.0, 1.0) * 0.5;
  col = mix(col, col * 0.7, smoothstep(0.3, 0.6, fbm(p * 2.0 + 30.0, 4)) * 0.5);
  return vec4(col, 0.5 + h * 0.8 - troughs * 0.05);
}`;

// Small irregular moons (Phobos, Deimos). uP.x = crater relief scale, uP.z > 0.5 adds a Stickney-like crater and grooves.
const smallmoon = /* glsl */`
uniform vec4 uP;
vec4 surface(vec3 p) {
  float n = fbm(p * 5.0 + uSeed, 5);
  vec3 col = vec3(0.21, 0.185, 0.165) * (0.85 + 0.3 * n);
  float bright = 0.0, h = 0.0;
  h += craters(p, 3.0, 0.6, uSeed + 1.0, 0.0, bright) * 0.9;
  h += craters(p, 7.0, 0.65, uSeed + 2.0, 0.0, bright) * 0.5;
  h += craters(p, 16.0, 0.6, uSeed + 3.0, 0.0, bright) * 0.25;
  h *= uP.x;
  if (uP.z > 0.5) {
    float st = angTo(p, -49.0, 1.0);                                       // Stickney
    h += (st < 22.0 ? (st * st / 484.0 - 1.0) * 0.28 : 0.0) + exp(-pow((st - 22.0) / 4.0, 2.0)) * 0.05;
    float grooves = (1.0 - smoothstep(0.0, 0.2, abs(fract(dot(p, normalize(vec3(0.3, 0.2, 1.0))) * 14.0 + fbm(p * 3.0, 3)) - 0.5))) * 0.5;
    h -= grooves * 0.03; col *= 1.0 - grooves * 0.12;
  }
  return vec4(col, 0.5 + h * 0.8);
}`;

// Mid-sized icy moons (the Uranian family). uTone = base colour, uP.y = crater density,
// uP.z = feature style: 1 coronae, 2 rift valleys, 3 bright ring on a crater floor. Illustrative.
const icymoon = /* glsl */`
uniform vec4 uP;
uniform vec3 uTone;
vec4 surface(vec3 p) {
  float n = fbm(p * 4.0 + uSeed, 5);
  vec3 col = uTone * (0.86 + 0.28 * n);
  float bright = 0.0, h = 0.0;
  h += craters(p, 5.0, 0.55 * uP.y, uSeed + 1.0, 0.25, bright) * 0.7;
  h += craters(p, 12.0, 0.6 * uP.y, uSeed + 2.0, 0.2, bright) * 0.42;
  h += craters(p, 27.0, 0.6 * uP.y, uSeed + 3.0, 0.1, bright) * 0.22;
  if (uP.z > 0.5 && uP.z < 1.5) {
    for (int k = 0; k < 3; k++) {
      vec3 hs = hash33(vec3(float(k) * 3.0 + uSeed));
      float a = angTo(p, hs.x * 360.0 - 180.0, hs.y * 120.0 - 60.0);
      float m = 1.0 - smoothstep(24.0, 30.0, a + n * 6.0);
      float rc = 0.5 + 0.5 * cos(a * 1.4 + n * 4.0);
      col = mix(col, uTone * mix(0.62, 1.2, rc), m * 0.8); h += m * (rc - 0.5) * 0.12;
    }
  } else if (uP.z > 1.5 && uP.z < 2.5) {
    float r = 1.0 - smoothstep(0.0, 0.06, abs(ridged(p * 2.2 + uSeed, 4) - 0.72));
    col = mix(col, uTone * 1.25, r * 0.5); h -= r * 0.12;
  } else if (uP.z > 2.5) {
    float a = angTo(p, -86.4, -7.9);
    col = mix(col, vec3(0.75), (1.0 - smoothstep(0.8, 1.6, abs(a - 3.0))) * 0.8);
  }
  col += vec3(0.3) * clamp(bright, 0.0, 1.0) * 0.5 * uP.x;
  return vec4(clamp(col, 0.0, 1.0), 0.5 + h * 0.8);
}`;

// Distant dwarf planets known only as points of light: generic frost-covered surfaces. Illustrative.
const dwarfice = /* glsl */`
uniform vec4 uP;
uniform vec3 uTone;
uniform vec3 uTone2;
vec4 surface(vec3 p) {
  float n = fbm(p * 2.5 + uSeed, 6), n2 = fbm(p * 9.0 + uSeed, 5);
  vec3 col = mix(uTone, uTone2, smoothstep(-0.25, 0.35, n) * uP.x);
  col *= 0.9 + 0.2 * n2;
  if (uP.z > 0.5) col = mix(col, vec3(0.50, 0.22, 0.16), capMask(p, 40.0, 10.0, 22.0, 0.5) * 0.7);
  float bright = 0.0;
  float h = craters(p, 8.0, 0.3 * uP.y, uSeed + 4.0, 0.0, bright) * 0.4;
  return vec4(col, 0.5 + h * 0.7 + n2 * 0.03);
}`;

const comet = /* glsl */`
vec4 surface(vec3 p) {
  float n = fbm(p * 3.0, 6), n2 = ridged(p * 7.0, 4);
  vec3 col = vec3(0.07, 0.065, 0.06) * (0.8 + 0.6 * n2) + vec3(0.03) * n;
  float bright = 0.0;
  float h = craters(p, 4.0, 0.5, 131.0, 0.0, bright) * 0.6;
  col = mix(col, vec3(0.5, 0.52, 0.55), smoothstep(0.62, 0.8, fbm(p * 6.0 + 9.0, 4) + 0.3) * 0.3);
  return vec4(col, 0.5 + h + (n2 - 0.5) * 0.25);
}`;

// Sky background in ecliptic axes: a schematic Milky Way oriented with the real galactic pole and
// galactic-centre directions (ecliptic lon/lat 180.02, +29.81 and 266.84, -5.54 deg).
const milkyway = /* glsl */`
vec4 surface(vec3 p) {
  vec3 gp = sph(180.02, 29.81), gc = sph(266.84, -5.54);
  vec3 gy = normalize(cross(gp, gc));
  float b = asin(clamp(dot(p, gp), -1.0, 1.0));
  float l = atan(dot(p, gy), dot(p, gc));
  vec3 q = vec3(dot(p, gc), dot(p, gy), dot(p, gp));
  float width = mix(0.07, 0.13, exp(-l * l * 0.9));
  float band = exp(-b * b / (2.0 * width * width));
  float bulge = exp(-(l * l * 7.0 + b * b * 34.0));
  float clumps = 0.6 + 0.4 * fbm(q * 4.0 + 5.0, 5);
  float fine = 0.75 + 0.25 * fbm(q * 18.0, 4);
  float dust = smoothstep(0.5, 0.82, ridged(vec3(q.x * 5.0, q.y * 5.0, q.z * 16.0) + fbm(q * 3.0, 3) * 1.5, 5)) * exp(-b * b / 0.006);
  float I = (band * (0.3 + 0.7 * exp(-l * l * 0.3)) * clumps * fine + bulge * 0.7) * (1.0 - 0.7 * dust);
  vec3 col = mix(vec3(0.55, 0.62, 0.85), vec3(1.0, 0.86, 0.66), clamp(bulge * 1.4 + band * exp(-l * l * 0.5) * 0.4, 0.0, 1.0));
  float haze = 0.004 + 0.003 * fbm(p * 3.0, 3);
  return vec4(col * I * 0.075 + vec3(0.6, 0.65, 0.8) * haze, 1.0);
}`;

export const RECIPES = {
  mercury, venus, earth, moon, mars, jupiter, saturn, uranus, neptune, io, europa, ganymede, callisto, titan, enceladus, triton,
  pluto, charon, ceres, vesta, smallmoon, icymoon, dwarfice, comet, milkyway,
};

// Which shared recipe and parameters each catalog recipe name resolves to.
export const RECIPE_PARAMS = {
  phobos: { recipe: 'smallmoon', seed: 111, uP: [1.0, 0, 1, 0] },
  deimos: { recipe: 'smallmoon', seed: 222, uP: [0.45, 0, 0, 0] },
  miranda: { recipe: 'icymoon', seed: 301, uP: [1, 0.8, 1, 0], uTone: [0.52, 0.52, 0.54] },
  ariel: { recipe: 'icymoon', seed: 302, uP: [1, 0.6, 2, 0], uTone: [0.56, 0.55, 0.54] },
  umbriel: { recipe: 'icymoon', seed: 303, uP: [0.5, 1.1, 3, 0], uTone: [0.24, 0.24, 0.25] },
  titania: { recipe: 'icymoon', seed: 304, uP: [0.8, 0.9, 2, 0], uTone: [0.44, 0.42, 0.40] },
  oberon: { recipe: 'icymoon', seed: 305, uP: [0.9, 1.2, 0, 0], uTone: [0.38, 0.35, 0.33] },
  haumea: { recipe: 'dwarfice', seed: 401, uP: [0.25, 0.4, 1, 0], uTone: [0.88, 0.89, 0.90], uTone2: [0.78, 0.80, 0.83] },
  makemake: { recipe: 'dwarfice', seed: 402, uP: [0.9, 0.6, 0, 0], uTone: [0.70, 0.50, 0.38], uTone2: [0.52, 0.33, 0.25] },
  eris: { recipe: 'dwarfice', seed: 403, uP: [0.5, 0.5, 0, 0], uTone: [0.86, 0.85, 0.83], uTone2: [0.74, 0.73, 0.71] },
};

// Coarse hand-authored outlines [east longitude, latitude] used only to place Earth's landmasses.
// They are approximate sketches for an illustrative globe, not cartographic data.
export const EARTH_LAND = [
  // North America
  [[-168, 66], [-156, 71], [-140, 70], [-125, 70], [-110, 68], [-95, 68], [-90, 64], [-94, 59], [-88, 56], [-80, 52], [-79, 58], [-77, 62], [-70, 61], [-64, 60], [-60, 55], [-56, 52], [-60, 47], [-65, 45], [-70, 43], [-74, 40], [-76, 35], [-81, 31], [-80, 26], [-82, 29], [-85, 30], [-90, 29], [-94, 29], [-97, 26], [-97, 22], [-94, 18], [-91, 19], [-90, 21], [-87, 21], [-88, 16], [-84, 15], [-83, 10], [-79, 9], [-77, 8], [-80, 7], [-83, 8], [-86, 11], [-88, 13], [-92, 14], [-96, 16], [-102, 18], [-106, 22], [-108, 25], [-112, 29], [-114, 31], [-110, 23], [-112, 25], [-115, 30], [-117, 33], [-120, 34], [-123, 38], [-124, 43], [-124, 48], [-128, 51], [-132, 55], [-135, 58], [-140, 60], [-148, 60], [-152, 58], [-158, 56], [-163, 55], [-158, 58], [-162, 60], [-166, 62], [-164, 64]],
  // Greenland, Arctic islands
  [[-73, 78], [-60, 82], [-40, 83], [-22, 82], [-18, 76], [-22, 70], [-30, 68], [-40, 65], [-43, 60], [-48, 61], [-52, 65], [-54, 70], [-58, 75], [-68, 76]],
  [[-80, 73], [-72, 71], [-62, 66], [-65, 62], [-72, 63], [-78, 65], [-74, 68], [-82, 70], [-88, 72]],
  [[-90, 76], [-80, 76], [-70, 79], [-62, 82], [-75, 83], [-90, 81], [-100, 79], [-110, 77], [-120, 75], [-115, 73], [-105, 73], [-95, 74]],
  [[-117, 71], [-108, 73], [-102, 71], [-106, 69], [-115, 69]],
  // South America
  [[-77, 8], [-72, 12], [-68, 11], [-62, 11], [-60, 8], [-52, 5], [-50, 1], [-44, -2], [-38, -4], [-35, -7], [-37, -12], [-39, -17], [-41, -22], [-45, -24], [-48, -27], [-50, -31], [-53, -34], [-57, -36], [-58, -39], [-62, -40], [-65, -43], [-66, -46], [-68, -50], [-68, -53], [-71, -54], [-74, -52], [-75, -48], [-73, -42], [-73, -37], [-71, -30], [-70, -23], [-70, -18], [-76, -14], [-79, -8], [-81, -5], [-80, -2], [-80, 1], [-78, 3]],
  // Africa, Madagascar
  [[-17, 15], [-17, 21], [-13, 27], [-10, 30], [-6, 35], [-2, 35], [3, 37], [10, 37], [11, 33], [15, 32], [20, 31], [25, 32], [30, 31], [33, 30], [35, 27], [37, 22], [39, 16], [43, 12], [45, 11], [51, 12], [49, 6], [46, 2], [42, -2], [40, -6], [40, -11], [40, -15], [36, -19], [35, -24], [33, -27], [30, -31], [26, -34], [20, -35], [18, -33], [16, -28], [14, -22], [12, -17], [13, -12], [12, -6], [9, -2], [9, 3], [6, 4], [2, 6], [-4, 5], [-8, 4], [-11, 7], [-14, 10], [-17, 12]],
  [[49, -12], [50, -16], [48, -24], [45, -25], [43, -22], [44, -17], [47, -14]],
  // Eurasia
  [[-9, 37], [-9, 43], [-2, 43.5], [-1, 46], [-4, 48], [1, 50], [4, 52], [8, 54], [8, 57], [10, 55], [13, 54], [19, 54.5], [21, 57], [24, 59], [28, 60], [23, 60], [21, 62], [25, 65], [22, 66], [18, 63], [17, 60], [16, 57], [13, 56], [11, 59], [6, 58], [5, 62], [10, 64], [14, 67], [18, 70], [25, 71], [30, 70], [40, 67], [44, 68], [40, 65], [36, 64], [44, 66], [54, 68], [60, 69], [68, 68], [72, 72], [78, 72], [86, 74], [98, 76], [105, 78], [112, 76], [113, 74], [125, 73], [130, 71], [140, 72], [150, 71], [160, 70], [170, 69], [180, 69], [180, 65], [177, 62], [170, 60], [163, 58], [162, 55], [156, 51], [156, 57], [160, 61], [155, 59], [143, 59], [135, 55], [140, 53], [141, 48], [135, 43], [130, 42], [129, 37], [126, 35], [126, 39], [122, 40], [118, 39], [122, 37], [119, 35], [122, 31], [120, 27], [116, 23], [110, 21], [108, 18], [106, 20], [109, 13], [105, 9], [103, 11], [100, 13], [99, 9], [103, 2], [101, 3], [98, 8], [98, 16], [94, 17], [92, 22], [88, 22], [85, 19], [80, 15], [80, 10], [77, 8], [73, 16], [72, 21], [67, 24], [62, 25], [57, 26], [56, 27], [51, 28], [48, 30], [50, 26], [52, 24], [56, 24], [59, 22], [55, 17], [52, 16], [45, 13], [43, 13], [40, 19], [38, 24], [35, 28], [35, 31], [36, 36], [32, 36], [27, 37], [26, 39], [29, 41], [31, 41], [36, 41], [41, 41], [41, 43], [37, 45], [35, 45], [33, 46], [31, 46], [28, 44], [28, 41], [26, 41], [23, 40], [24, 38], [23, 36], [21, 38], [19, 41], [19, 42], [14, 45], [12, 44], [16, 41], [18, 40], [16, 38], [15, 40], [12, 42], [10, 44], [8, 44], [3, 43], [3, 42], [0, 40], [-1, 37], [-5, 36]],
  [[-180, 65], [-180, 69], [-176, 67.5], [-170, 66], [-172, 64.5], [-178, 63]],
  // Islands of Europe
  [[-5, 50], [1, 51], [0, 53], [-2, 56], [-2, 58], [-5, 58.5], [-6, 56], [-3, 54], [-5, 52]],
  [[-10, 52], [-6, 52], [-6, 55], [-8, 55.5], [-10, 54]],
  [[-24, 65.5], [-18, 66.5], [-14, 65], [-18, 63.5], [-22, 64]],
  [[12, 78], [20, 80], [27, 79.5], [22, 77.5], [15, 77]],
  [[52, 71], [57, 74], [66, 77], [68, 76.5], [60, 73], [56, 70.5]],
  // East and South-East Asia, Oceania
  [[130, 31], [132, 34], [136, 35], [140, 35], [141, 38], [142, 40], [140, 41.5], [140, 39], [137, 37], [133, 35.5], [131, 34]],
  [[140, 42], [142, 45.5], [145, 44], [143, 42]],
  [[142, 46], [143, 50], [143, 54], [142, 54], [142, 50]],
  [[95, 5], [98, 4], [104, -3], [106, -6], [102, -5], [98, 0]],
  [[105, -6], [110, -6.5], [114, -7.5], [114, -8.5], [108, -8], [105, -7]],
  [[109, 1], [112, 3], [115, 5], [117, 7], [119, 5], [118, 1], [116, -4], [114, -4], [110, -3]],
  [[119, -5], [120, 0], [124, 1], [121, -1], [123, -4], [120, -3]],
  [[131, -1], [135, -2], [141, -3], [146, -6], [150, -10], [146, -8], [141, -9], [138, -8], [134, -4]],
  [[120, 14], [121, 18.5], [122, 17], [124, 13], [122, 13.5]],
  [[122, 7], [125, 9.5], [126.5, 7], [125, 5.5]],
  [[80, 9.5], [82, 7.5], [81, 6], [80, 6]],
  [[120, 23], [121.5, 25], [122, 24], [121, 22]],
  [[114, -22], [114, -26], [115, -34], [118, -35], [124, -33], [129, -32], [134, -33], [138, -35], [140, -38], [146, -39], [150, -37], [153, -31], [153, -25], [149, -21], [146, -19], [145, -15], [142, -11], [141, -16], [139, -17], [136, -15], [136, -12], [131, -12], [129, -15], [125, -14], [122, -17], [118, -20]],
  [[145, -41], [148, -41], [148, -43.5], [146, -43.5]],
  [[173, -35], [176, -37], [178, -38], [177, -40], [175, -41.5], [174, -39]],
  [[172, -41], [174, -42], [171, -46], [168, -46.5], [167, -45], [171, -42]],
  // Caribbean
  [[-85, 22], [-80, 23], [-75, 20.5], [-77, 20], [-82, 22]],
  [[-74.5, 19], [-72, 20], [-68.5, 18.5], [-71, 17.5]],
  // Antarctica
  [[-180, -90], [-180, -78], [-165, -78], [-150, -76], [-135, -74], [-120, -74], [-105, -73], [-90, -72], [-75, -71], [-68, -67], [-60, -64], [-57, -63.5], [-60, -67], [-62, -72], [-60, -76], [-45, -78], [-30, -77], [-20, -73], [-10, -70.5], [0, -70], [15, -69.5], [30, -69], [40, -68], [50, -67], [60, -67.5], [70, -68.5], [78, -68], [90, -66.5], [100, -66], [110, -66], [120, -66.5], [130, -66], [140, -66.5], [150, -68], [160, -70], [165, -72], [170, -76], [165, -78], [180, -78], [180, -90]],
];
// Inland seas subtracted from the land mask.
export const EARTH_WATER = [
  [[50, 37], [54, 37], [53, 41], [52, 45], [49, 46], [47, 44], [49, 40]],          // Caspian Sea
  [[-92, 47], [-88, 48.5], [-84, 46.5], [-80, 44.5], [-79, 43], [-83, 42], [-87, 42], [-88, 45]],   // Great Lakes (merged)
];
