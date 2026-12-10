export function validateWorld(world, { throwOnError = false } = {}) {
  const { track, terrain, obstacles = [], buildings = [], checkpoints = [] } = world;
  const errors = [];
  let maxPoke = 0, maxEdgeGap = 0, maxBank = 0, maxGrade = 0, minRadius = Infinity;
  for (let i = 0; i < track.count; i += 3) {
    const frame = track.samples[i];
    maxBank = Math.max(maxBank, Math.abs(frame.banking));
    const next = track.samples[(i + 3) % track.count];
    const horizontal = Math.hypot(next.position.x - frame.position.x, next.position.z - frame.position.z);
    maxGrade = Math.max(maxGrade, Math.abs(next.position.y - frame.position.y) / Math.max(horizontal, 0.001));
    if (frame.curvature > 0.0001) minRadius = Math.min(minRadius, 1 / frame.curvature);
    for (const lateral of [-frame.width * 0.5, 0, frame.width * 0.5]) {
      const p = frame.position.clone().addScaledVector(frame.right, lateral);
      const roadY = track.roadHeight(frame, lateral);
      const groundY = terrain.sampleHeight(p.x, p.z);
      maxPoke = Math.max(maxPoke, groundY - roadY);
      if (Math.abs(lateral) === frame.width * 0.5) maxEdgeGap = Math.max(maxEdgeGap, Math.abs(groundY - roadY));
    }
  }
  if (maxPoke > 0.02) errors.push(`Terrain pokes above road by ${maxPoke.toFixed(3)} m`);
  if (maxEdgeGap > 0.15) errors.push(`Road/terrain edge gap is ${maxEdgeGap.toFixed(3)} m`);
  if (maxBank > 12 * Math.PI / 180) errors.push(`Banking exceeds 12 degrees`);
  if (maxGrade > 0.14) errors.push(`Longitudinal grade ${(maxGrade * 100).toFixed(1)}% exceeds 14%`);
  if (minRadius < 25) errors.push(`Minimum corner radius ${minRadius.toFixed(1)} m is below 25 m`);
  if (track.length < 2500 || track.length > 3500) errors.push(`Circuit length ${track.length.toFixed(1)} m is outside 2.5–3.5 km`);
  for (const obstacle of obstacles) {
    const near = track.nearest(obstacle.position.x, obstacle.position.z);
    const allowed = near.width * 0.5 + 3 + (obstacle.radius || 0);
    if (near.distance < allowed && obstacle.rigid !== false) errors.push(`Rigid obstacle ${obstacle.id} violates 3 m exclusion zone`);
    if (obstacle.baseY != null && Math.abs(obstacle.baseY - terrain.sampleHeight(obstacle.position.x, obstacle.position.z)) > 0.30 && !obstacle.foundation) {
      errors.push(`Object ${obstacle.id} is floating or buried relative to terrain`);
    }
  }
  for (let i = 0; i < buildings.length; i++) {
    for (let j = i + 1; j < buildings.length; j++) {
      const a = buildings[i], b = buildings[j];
      if (a.bounds && b.bounds && a.bounds.intersectsBox(b.bounds)) errors.push(`Buildings ${a.id} and ${b.id} overlap`);
    }
  }
  checkpoints.forEach((cp, i) => {
    const near = track.nearest(cp.position.x, cp.position.z);
    if (near.distance > near.width * 0.5 || cp.sequence !== i) errors.push(`Checkpoint ${i} is off-track or out of sequence`);
  });
  const report = {
    valid: errors.length === 0, errors,
    metrics: {
      lengthMeters: track.length, samples: track.count,
      maxTerrainPokeMeters: maxPoke, maxRoadEdgeGapMeters: maxEdgeGap,
      maxBankingDegrees: maxBank * 180 / Math.PI, maxGradePercent: maxGrade * 100,
      minimumCornerRadiusMeters: minRadius,
      rigidObstacles: obstacles.length, buildings: buildings.length, checkpoints: checkpoints.length,
    },
  };
  if (throwOnError && errors.length) throw new Error(`World validation failed:\n${errors.join('\n')}`);
  return report;
}
