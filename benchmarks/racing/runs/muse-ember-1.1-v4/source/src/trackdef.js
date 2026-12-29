// Single source of truth data: control points [x, y, z, width(m), banking(deg)]
// Order: Z1 Waterfront -> Z2 Cliffside -> Z3 Village -> Z4 Woods/Descent -> Z1
export const CONTROL_POINTS = [
  // Z1 Waterfront start straight (heading +X, sea to the south/+Z)
  [-700, 2, 647, 11, 0],
  [-520, 2, 657, 11, 0],
  [-330, 2.5, 660, 11, 0],
  [-160, 3, 652, 11, 0],
  [-60, 4, 635, 11, 1],
  // Z2 Cliffside climb (turn north, gain >= 40 m, switchbacks)
  [80, 8, 572, 11, 3],
  [185, 15, 468, 10.5, 4],
  [198, 24, 348, 10.5, 5],
  [262, 30, 292, 10.5, 6],
  [335, 36, 238, 10.5, 6],
  [318, 41, 178, 10.5, 5],
  [232, 45, 150, 10.5, 4],
  [88, 48, 172, 10.5, 3],
  [8, 52, 138, 11, 2],
  // Z3 Coastal village (westward plateau street, > 400 m)
  [-112, 52, 105, 11, -2],
  [-242, 50, 62, 11, -3],
  [-345, 48, 98, 11, 2],
  [-452, 46, 48, 11, -2],
  [-562, 44, 18, 11, -2],
  [-652, 42, 58, 11, 1],
  [-718, 39, 132, 11, 3],
  [-748, 36, 218, 11, 3],
  // Z4 Coastal woods descent + bridge gorge, back to Z1
  [-722, 29, 322, 11, 3],
  [-768, 22, 428, 11, 2],
  [-752, 15, 522, 11, 1],
  [-732, 8, 600, 11, 0],
];
export const ZONE_BOUNDS = { z1: [0, 5], z2: [5, 14], z3: [14, 22], z4: [22, 26] }; // control-index ranges [start,end)
export const BRIDGE_CENTER = [-758, 475]; // x,z of gorge/bridge in Z4
export const SEA_Y = 0.0;
