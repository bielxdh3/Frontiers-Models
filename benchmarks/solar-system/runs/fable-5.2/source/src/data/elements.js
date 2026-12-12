// Raw orbital and rotational datasets. Numbers are transcribed from the cited primary sources
// (fetched and re-checked on DATA_CHECKED). No display strings live here.

export const DATA_CHECKED = '2026-12-12';

// ---------------------------------------------------------------------------------------------
// JPL "Approximate Positions of the Planets" (E. M. Standish & J. G. Williams).
// https://ssd.jpl.nasa.gov/planets/approx_pos.html
// Row = [a (au), e, I (deg), L (deg), long.peri (deg), long.node (deg)] then the rates per Julian century.
// Reference frame: mean ecliptic and equinox of J2000. "emb" is the Earth-Moon barycenter.
// ---------------------------------------------------------------------------------------------
export const PLANET_T1 = { // valid 1800 AD - 2050 AD
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  emb: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};

export const PLANET_T2A = { // valid 3000 BC - 3000 AD (M for Jupiter..Neptune needs the T2B terms)
  mercury: [[0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819], [0.00000000, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182]],
  venus: [[0.72332102, 0.00676399, 3.39777545, 181.97970850, 131.76755713, 76.67261496], [-0.00000026, -0.00005107, 0.00043494, 58517.81560260, 0.05679648, -0.27274174]],
  emb: [[1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389], [-0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.31795260, -0.24123856]],
  mars: [[1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984], [0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431]],
  jupiter: [[5.20248019, 0.04853590, 1.29861416, 34.33479152, 14.27495244, 100.29282654], [-0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619]],
  saturn: [[9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702], [-0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002]],
  uranus: [[19.18797948, 0.04685740, 0.77298127, 314.20276625, 172.43404441, 73.96250215], [-0.00020455, -0.00001550, -0.00180155, 428.49512595, 0.09266985, 0.05739699]],
  neptune: [[30.06952752, 0.00895439, 1.77005520, 304.22289287, 46.68158724, 131.78635853], [0.00006447, 0.00000818, 0.00022400, 218.46515314, 0.01009938, -0.00606302]],
};

export const PLANET_T2B = { // [b, c, s, f] additional terms for M
  jupiter: [-0.00012452, 0.06064060, -0.35635438, 38.35125000],
  saturn: [0.00025899, -0.13434469, 0.87320147, 38.35125000],
  uranus: [0.00058331, -0.97731848, 0.17689245, 7.67025000],
  neptune: [-0.00041348, 0.68346318, -0.10162547, 7.67025000],
};

// Nominal heliocentric errors quoted by JPL: [longitude arcsec, latitude arcsec, distance (1000 km)]
export const PLANET_ERRORS = {
  primary: { mercury: [15, 1, 1], venus: [20, 1, 4], emb: [20, 8, 6], mars: [40, 2, 25], jupiter: [400, 10, 600], saturn: [600, 25, 1500], uranus: [50, 2, 1000], neptune: [10, 1, 200] },
  extended: { mercury: [20, 15, 1], venus: [40, 30, 8], emb: [40, 15, 15], mars: [100, 40, 30], jupiter: [600, 100, 1000], saturn: [1000, 100, 4000], uranus: [2000, 30, 8000], neptune: [400, 15, 4000] },
};

// ---------------------------------------------------------------------------------------------
// JPL Small-Body Database, heliocentric osculating elements, ecliptic J2000 (full precision).
// https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=<name>&full-prec=true  -- propagated here as fixed
// two-body orbits, so accuracy degrades away from the epoch.
// ---------------------------------------------------------------------------------------------
export const SMALL_BODY_ELEMENTS = {
  ceres: { epochJD: 2461200.5, a: 2.765552595034094, e: 0.07969229514816586, i: 10.58802780183462, node: 80.24862682043221, peri: 73.29421453021587, M: 274.4193463761342, n: 0.21430445064843, orbitId: 'JPL 48' },
  vesta: { epochJD: 2461200.5, a: 2.361365965127599, e: 0.09020374382834395, i: 7.143925545058711, node: 103.701293265032, peri: 151.4686478221564, M: 81.19015607686903, n: 0.2716183613599909, orbitId: 'JPL 36' },
  pluto: { epochJD: 2457588.5, a: 39.58862938517124, e: 0.2518378778576892, i: 17.14771140999114, node: 110.2923840543057, peri: 113.7090015158565, M: 38.68366347318184, n: 0.003956838955553025, orbitId: 'JPL 1' },
  eris: { epochJD: 2461200.5, a: 67.93394687853566, e: 0.4382385347971672, i: 43.9258279471791, node: 36.00477044417249, peri: 150.7949235840312, M: 211.774434275007, n: 0.001760247770619088, orbitId: 'JPL 103' },
  haumea: { epochJD: 2461200.5, a: 43.06029023650952, e: 0.1944430148898797, i: 28.20847393040364, node: 121.7860561329425, peri: 240.6905472508661, M: 223.2104118812299, n: 0.003488097731816818, orbitId: 'JPL 132' },
  makemake: { epochJD: 2461200.5, a: 45.57093317300052, e: 0.1588889953992523, i: 29.02785603743067, node: 79.2948338209406, peri: 297.0922733397207, M: 169.9379962048232, n: 0.003203850120050116, orbitId: 'JPL 130' },
};

// A clearly hypothetical comet used for teaching. It is NOT a catalogued object.
// q = 0.9 au, e = 0.85 -> a = 6 au, period ~14.7 years.
export const EDU_COMET = { a: 6.0, e: 0.85, i: 28, node: 60, peri: 110, tpISO: '2027-03-20T00:00:00Z' };

// ---------------------------------------------------------------------------------------------
// JPL "Planetary Satellite Mean Elements" (epoch 2000-01-01.5 TDB), https://ssd.jpl.nasa.gov/sats/elem/
// a (km), e, w (deg), M (deg), i (deg), node (deg). Angles are measured in the stated reference
// plane from its ascending node on the ICRF equator. `pole` is that plane's pole (ICRF RA/Dec, deg).
// `periodD` is the sidereal period used for propagation (see periodSrc): the JPL table's own P
// column is the period of the mean anomaly for resonant moons, so it is not used for Io/Europa.
// JPL warns that these mean elements are not intended for ephemeris computation: phases here are
// approximate and nodal/apsidal precession is not modelled.
// ---------------------------------------------------------------------------------------------
const JUP_LAPLACE = [268.1, 64.5];
const URANUS_SPIN_POLE = [77.311, 15.175];   // angular-momentum pole (the IAU north pole is the opposite direction)
const NEPTUNE_POLE = [299.36, 43.46];
const PLUTO_POLE = [132.993, -6.163];
export const SATELLITE_ELEMENTS = {
  phobos: { a: 9375, e: 0.015, w: 216.3, M: 189.7, i: 1.1, node: 169.2, pole: [317.7, 52.9], plane: 'laplace', periodD: 0.31891, periodSrc: 'nssdc', eph: 'MAR099' },
  deimos: { a: 23457, e: 0.000, w: 0.0, M: 205.0, i: 1.8, node: 54.3, pole: [316.6, 53.5], plane: 'laplace', periodD: 1.26244, periodSrc: 'nssdc', eph: 'MAR099' },
  io: { a: 421800, e: 0.004, w: 49.1, M: 330.9, i: 0.0, node: 0.0, pole: JUP_LAPLACE, plane: 'laplace', periodD: 360 / 203.488955790, periodSrc: 'lieske', eph: 'JUP365' },
  europa: { a: 671100, e: 0.009, w: 45.0, M: 345.4, i: 0.5, node: 184.0, pole: JUP_LAPLACE, plane: 'laplace', periodD: 360 / 101.374724735, periodSrc: 'lieske', eph: 'JUP365' },
  ganymede: { a: 1070400, e: 0.001, w: 198.3, M: 324.8, i: 0.2, node: 58.5, pole: [268.2, 64.6], plane: 'laplace', periodD: 360 / 50.317609207, periodSrc: 'lieske', eph: 'JUP365' },
  callisto: { a: 1882700, e: 0.007, w: 43.8, M: 87.4, i: 0.3, node: 309.1, pole: [268.7, 64.8], plane: 'laplace', periodD: 360 / 21.571071177, periodSrc: 'lieske', eph: 'JUP365' },
  enceladus: { a: 238400, e: 0.005, w: 119.5, M: 57.0, i: 0.0, node: 0.0, pole: [40.6, 83.5], plane: 'laplace', periodD: 1.370218, periodSrc: 'jpl', eph: 'SAT441' },
  titan: { a: 1221900, e: 0.029, w: 78.3, M: 11.7, i: 0.3, node: 78.6, pole: [36.4, 84.0], plane: 'laplace', periodD: 15.945448, periodSrc: 'jpl', eph: 'SAT441' },
  miranda: { a: 129846, e: 0.001, w: 154.8, M: 73.0, i: 4.4, node: 100.9, pole: URANUS_SPIN_POLE, plane: 'equator', periodD: 1.413479, periodSrc: 'jpl', eph: 'URA182' },
  ariel: { a: 190929, e: 0.001, w: 9.6, M: 193.5, i: 0.0, node: 0.0, pole: URANUS_SPIN_POLE, plane: 'equator', periodD: 2.520379, periodSrc: 'jpl', eph: 'URA182' },
  umbriel: { a: 265986, e: 0.004, w: 183.4, M: 253.0, i: 0.1, node: 174.8, pole: URANUS_SPIN_POLE, plane: 'equator', periodD: 4.144177, periodSrc: 'jpl', eph: 'URA182' },
  titania: { a: 436298, e: 0.002, w: 184.0, M: 68.1, i: 0.1, node: 29.5, pole: URANUS_SPIN_POLE, plane: 'equator', periodD: 8.705869, periodSrc: 'jpl', eph: 'URA182' },
  oberon: { a: 583511, e: 0.002, w: 132.2, M: 143.6, i: 0.1, node: 76.8, pole: URANUS_SPIN_POLE, plane: 'equator', periodD: 13.463237, periodSrc: 'jpl', eph: 'URA182' },
  triton: { a: 354800, e: 0.000, w: 0.0, M: 63.0, i: 157.3, node: 177.7, pole: NEPTUNE_POLE, plane: 'equator', periodD: 5.876854, periodSrc: 'nssdc', eph: 'NEP098' },
  charon: { a: 19600, e: 0.000, w: 0.0, M: 304.1, i: 0.0, node: 0.0, pole: PLUTO_POLE, plane: 'equator', periodD: 6.387222, periodSrc: 'jpl', eph: 'PLU060' },
};

// Earth's Moon, JPL mean elements (ecliptic frame) kept for reference/inspector only; the
// simulated position uses the truncated lunar series in core/ephemeris.js instead.
export const MOON_MEAN = { a: 384400, e: 0.0554, i: 5.145, periodD: 27.321662, synodicD: 29.530589, apsisYr: 5.997, nodeYr: 18.600 };

// GM values (km^3/s^2) from JPL satellite physical parameters / planetary ephemerides.
export const GM = {
  sun: 1.32712440041279419e11, mercury: 22031.868551, venus: 324858.592, earth: 398600.436, moon: 4902.800, mars: 42828.37362,
  jupiter: 126686531.9, saturn: 37931206.23, uranus: 5793951.3, neptune: 6835099.97, pluto: 869.3, charon: 106.1, ceres: 62.6284, vesta: 17.2882844,
  phobos: 0.0007087, deimos: 0.0000962, io: 5959.91547, europa: 3202.71210, ganymede: 9887.83275, callisto: 7179.28340,
  enceladus: 7.21037, titan: 8978.13710, miranda: 4.3, ariel: 83.5, umbriel: 85.1, titania: 226.9, oberon: 205.3, triton: 1428.49546,
};
// Moon/(Earth+Moon) and Charon/(Pluto+Charon) mass fractions, used to place each primary relative
// to the system barycenter that the heliocentric elements describe.
export const BARY_FRACTION = { moon: GM.moon / (GM.earth + GM.moon), charon: GM.charon / (GM.pluto + GM.charon) };

// ---------------------------------------------------------------------------------------------
// Rotation models: IAU WGCCRE (Archinal et al. 2018; Seidelmann et al. 2007 for the giant-planet
// rates that the JPL physical-parameter table also cites). Pole = [ra0, raRate/century, dec0,
// decRate/century] in ICRF degrees; W = w0 + wRate * d (degrees, d = days from J2000).
// The sign of wRate carries the rotation sense: there is no separate "retrograde" flag.
// Periodic terms (nutation/libration) are omitted.
// ---------------------------------------------------------------------------------------------
export const ROTATION = {
  sun: { pole: [286.13, 0, 63.87, 0], w0: 84.176, wRate: 14.1844000 },
  mercury: { pole: [281.0103, -0.0328, 61.4155, -0.0049], w0: 329.5988, wRate: 6.1385108 },
  venus: { pole: [272.76, 0, 67.16, 0], w0: 160.20, wRate: -1.4813688 },
  earth: { pole: [0.00, -0.641, 90.00, -0.557], w0: 190.147, wRate: 360.9856235 },
  mars: { pole: [317.68143, -0.1061, 52.88650, -0.0609], w0: 176.630, wRate: 350.89198226 },
  jupiter: { pole: [268.056595, -0.006499, 64.495303, 0.002413], w0: 284.95, wRate: 870.5360000 },
  saturn: { pole: [40.589, -0.036, 83.537, -0.004], w0: 38.90, wRate: 810.7939024 },
  uranus: { pole: [257.311, 0, -15.175, 0], w0: 203.81, wRate: -501.1600928 },
  // Neptune's pole precesses about the Neptune-Triton invariable pole: N = 357.85 + 52.316 T;
  // ra += 0.70 sin N, dec += -0.51 cos N, W += -0.48 sin N.  nut = [N0, Nrate, dRa, dDec, dW]
  neptune: { pole: [299.36, 0, 43.46, 0], w0: 253.18, wRate: 536.3128492, nut: [357.85, 52.316, 0.70, -0.51, -0.48] },
  pluto: { pole: [132.993, 0, -6.163, 0], w0: 302.695, wRate: 56.3625225 },
  ceres: { pole: [291.418, 0, 66.764, 0], w0: 170.650, wRate: 952.1532 },
  vesta: { pole: [309.031, 0, 42.235, 0], w0: 285.39, wRate: 1617.3329428 },
  // Moon: Cassini state. The spin axis is tilted 1.5424 deg from the ecliptic pole, coplanar with the
  // orbit pole and on the opposite side (equivalent to the leading IAU terms -3.8787 sin E1, +1.5419 cos E1).
  moon: { locked: true, cassiniDeg: 1.5424 },
  // Poorly constrained spin axes: orientation is illustrative (spin axis set to the orbit normal).
  eris: { illustrative: true, periodH: 25.9 },
  haumea: { illustrative: true, periodH: 3.9154 },
  makemake: { illustrative: true, periodH: 22.8266 },
  comet: { illustrative: true, periodH: 12.4 },
};
