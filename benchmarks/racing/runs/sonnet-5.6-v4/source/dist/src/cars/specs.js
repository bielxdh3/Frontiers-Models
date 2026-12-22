// Physical and dimensional data shared by physics, AI and the car meshes, so the
// wheels drawn on screen are exactly the wheels the simulation uses.
// Local car axes: +x right, +y up, -z forward.

export const CARS = {
  aurora: {
    id: 'aurora',
    name: 'AURORA GT',
    tagline: 'Mid-engined grand tourer',
    mass: 1290,
    inertia: 1720,
    cgHeight: 0.42,
    a: 1.36,               // CG to front axle
    b: 1.29,               // CG to rear axle
    track: 1.64,           // lateral distance between wheel centres
    wheelRadius: 0.34,
    tireWidthF: 0.27,
    tireWidthR: 0.31,
    length: 4.52,
    width: 1.96,
    height: 1.21,
    power: 196000,
    maxForce: 9000,
    topSpeed: 46,            // m/s, gear limited
    redline: 8200,
    idle: 950,
    gears: [13.2, 19.2, 25.1, 32, 38.8, 46.4],
    grip: 1.0,
    frontGripBias: 0.985,
    brakeForce: 17500,
    drive: 'rwd',
    drag: 0.44,            // 0.5 * rho * CdA
    downforce: 0.9,
    stats: { speed: 0.93, accel: 0.86, grip: 0.82, boost: 0.8 }
  },
  falco: {
    id: 'falco',
    name: 'FALCO RS',
    tagline: 'Widebody sports hatch',
    mass: 1210,
    inertia: 1480,
    cgHeight: 0.46,
    a: 1.20,
    b: 1.42,
    track: 1.62,
    wheelRadius: 0.33,
    tireWidthF: 0.265,
    tireWidthR: 0.265,
    length: 4.22,
    width: 1.92,
    height: 1.37,
    power: 180000,
    maxForce: 8900,
    topSpeed: 44.5,
    redline: 7600,
    idle: 900,
    gears: [12.7, 18.2, 24.1, 30.9, 37.3, 44.9],
    grip: 1.02,
    frontGripBias: 1.0,
    brakeForce: 17000,
    drive: 'awd',
    drag: 0.46,
    downforce: 0.7,
    stats: { speed: 0.86, accel: 0.9, grip: 0.9, boost: 0.78 }
  }
};
