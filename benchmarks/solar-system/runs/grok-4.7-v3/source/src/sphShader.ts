export const SPH_WGSL = /* wgsl */ `
struct Particle {
  px: f32, py: f32, pz: f32, mass: f32,
  vx: f32, vy: f32, vz: f32, temp: f32,
  dens: f32, pres: f32, body: f32, mat: f32,
  rx: f32, ry: f32, rz: f32, flags: f32,
  rest: f32, pad0: f32, pad1: f32, pad2: f32,
};

struct Body {
  px: f32, py: f32, pz: f32, mass: f32,
  vx: f32, vy: f32, vz: f32, radius: f32,
  kind: f32, pad0: f32, pad1: f32, pad2: f32,
};

struct Params {
  counts: vec4<u32>,
  phys: vec4<f32>,
  mat: vec4<f32>,
  restA: vec4<f32>,
  restB: vec4<f32>,
  tool: vec4<f32>,
  toolMeta: vec4<f32>,
};

@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(1) var<storage, read> bodies: array<Body>;
@group(0) @binding(2) var<uniform> params: Params;
@group(0) @binding(3) var<storage, read_write> densBuf: array<vec2<f32>>;
@group(0) @binding(4) var<storage, read_write> accelBuf: array<vec4<f32>>;

fn restOf(mat: f32) -> f32 {
  if (mat > 0.5 && mat < 1.5) { return params.restA.y; }
  if (mat > 1.5 && mat < 2.5) { return params.restA.z; }
  if (mat > 2.5 && mat < 3.5) { return params.restA.w; }
  if (mat > 3.5) { return params.restB.x; }
  return params.restA.x;
}

fn stiffOf(mat: f32, temp: f32) -> f32 {
  var k = params.mat.y;
  if (mat > 0.5 && mat < 1.5) { k *= 1.7; }
  if (mat > 1.5 && mat < 2.5) { k *= 0.62; }
  if (mat > 2.5 && mat < 3.5) { k *= 0.38; }
  if (mat > 3.5) { k *= 0.16; }
  let melt = clamp((temp - 1100.0) / 1600.0, 0.0, 1.0);
  return k * (1.0 - 0.86 * melt);
}

fn kernelPoly6(r2: f32, h: f32) -> f32 {
  let h2 = h * h;
  if (r2 >= h2) { return 0.0; }
  let x = h2 - r2;
  return 1.5666815 / pow(h, 9.0) * x * x * x;
}

fn kernelSpikyGrad(r: f32, h: f32) -> f32 {
  if (r >= h || r < 1e-5) { return 0.0; }
  let x = h - r;
  return -14.323945 / pow(h, 6.0) * x * x;
}

fn kernelViscLap(r: f32, h: f32) -> f32 {
  if (r >= h) { return 0.0; }
  return 23.873242 / pow(h, 6.0) * (h - r);
}

@compute @workgroup_size(64)
fn density(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.counts.x) { return; }
  let p = particles[i];
  if (p.mass <= 0.0) {
    densBuf[i] = vec2<f32>(1.0, 0.0);
    return;
  }
  let hi = max(p.pad0, params.phys.y);
  var dens = p.mass * kernelPoly6(0.0, hi);
  let pi = vec3<f32>(p.px, p.py, p.pz);
  for (var j = 0u; j < params.counts.x; j++) {
    if (j == i) { continue; }
    let q = particles[j];
    if (q.mass <= 0.0) { continue; }
    let d = vec3<f32>(q.px, q.py, q.pz) - pi;
    let hj = max(hi, max(q.pad0, params.phys.y));
    dens += q.mass * kernelPoly6(dot(d, d), hj);
  }
  dens = max(dens, 1.0);
  let rest = max(p.rest, restOf(p.mat) * 0.15);
  let ratio = dens / rest;
  var pres = stiffOf(p.mat, p.temp) * rest * (pow(ratio, 3.0) - 1.0);
  if (pres < 0.0) { pres *= 0.12; }
  densBuf[i] = vec2<f32>(dens, pres);
}

fn bodyAccel(pos: vec3<f32>) -> vec3<f32> {
  var a = vec3<f32>(0.0);
  for (var b = 0u; b < params.counts.y; b++) {
    let body = bodies[b];
    if (body.kind > 2.5 && body.kind < 3.5) { continue; }
    let d = vec3<f32>(body.px, body.py, body.pz) - pos;
    let r2 = dot(d, d) + 4.0;
    let r = sqrt(r2);
    a += d * (params.phys.z * params.phys.w * body.mass / (r2 * r));
  }
  return a;
}

@compute @workgroup_size(64)
fn forces(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.counts.x) { return; }
  let p = particles[i];
  if (p.mass <= 0.0) {
    accelBuf[i] = vec4<f32>(0.0);
    return;
  }
  let pi = vec3<f32>(p.px, p.py, p.pz);
  let vi = vec3<f32>(p.vx, p.vy, p.vz);
  let di = densBuf[i];
  var acc = bodyAccel(pi);
  var heat = 0.0;
  let ringGrain = p.flags > 1.5 && p.flags < 2.5 && p.body > 69.5 && p.body < 71.5;
  if (ringGrain) {
    accelBuf[i] = vec4<f32>(acc, 0.0);
    return;
  }

  for (var j = 0u; j < params.counts.x; j++) {
    let q = particles[j];
    if (q.mass <= 0.0) { continue; }
    let d = vec3<f32>(q.px, q.py, q.pz) - pi;
    let r2 = dot(d, d);
    let r = sqrt(r2 + 1e-8);
    let dj = densBuf[j];

    let hij = max(max(p.pad0, q.pad0), params.phys.y);
    let soft = hij * 0.28;
    let gden = r2 + soft * soft;
    acc += d * (params.phys.z * params.phys.w * q.mass / (gden * sqrt(gden)));

    if (j == i || r >= hij) { continue; }
    let grad = kernelSpikyGrad(r, hij);
    let dir = d / r;
    let pair = di.y / max(di.x * di.x, 1.0) + dj.y / max(dj.x * dj.x, 1.0);
    acc += dir * (q.mass * pair * grad * 7.2);

    let dv = vec3<f32>(q.vx, q.vy, q.vz) - vi;
    let closing = dot(dv, dir);
    var visc = params.mat.z;
    if (p.mat > 3.5) { visc *= 0.35; }
    if (p.temp > 1800.0) { visc *= 0.42; }
    if (q.body != p.body && abs(closing) > 6.0) { visc *= 0.16; }
    let w = max(0.0, 1.0 - r / hij);
    acc += dv * (0.012 * w);
    if (closing < 0.0) {
      let mu = hij * closing / (r + 0.02 * hij);
      let rho = max(0.5 * (di.x + dj.x), 1.0);
      let piVisc = (-visc * 11.0 * mu + 1.6 * mu * mu) / rho;
      acc -= dir * (q.mass * piVisc * abs(grad));
      if (q.body != p.body) { heat += min(64.0, -closing * 4.2); }
      else if (closing < -1.2) { heat += min(10.0, -closing * 0.4); }
    }
    let contact = hij * 0.72;
    if (q.body != p.body && r < contact) {
      let overlap = contact - r;
      acc -= dir * overlap * 0.018;
      heat += 18.0 + max(0.0, -closing) * 9.0;
    }
  }
  heat = min(heat, 140.0);

  var myCom = pi;
  var myVel = vi;
  var myRad = 1.0;
  var haveCom = false;
  for (var b = 0u; b < params.counts.y; b++) {
    let body = bodies[b];
    if (body.kind > 2.5 && body.kind < 3.5 && abs(body.pad0 - p.body) < 0.5) {
      myCom = vec3<f32>(body.px, body.py, body.pz);
      myVel = vec3<f32>(body.vx, body.vy, body.vz);
      myRad = body.radius;
      haveCom = true;
    }
  }
  if (haveCom) {
    let outward = pi - myCom;
    let outLen = length(outward) + 1e-3;
    for (var b = 0u; b < params.counts.y; b++) {
      let other = bodies[b];
      if (!(other.kind > 2.5 && other.kind < 3.5) || abs(other.pad0 - p.body) < 0.5) { continue; }
      let delta = myCom - vec3<f32>(other.px, other.py, other.pz);
      let sep = length(delta) + 1e-3;
      let overlap = myRad + other.radius - sep;
      if (overlap <= 0.0) { continue; }
      let n = delta / sep;
      let rel = myVel - vec3<f32>(other.vx, other.vy, other.vz);
      let closing = dot(rel, n);
      let facing = max(0.0, dot(outward / outLen, -n));
      if (facing < 0.05) { continue; }
      let closingIn = max(0.0, -closing);
      let push = overlap * 0.00055;
      acc += n * push * facing;
      heat += facing * (80.0 + closingIn * 18.0);
    }
  }

  if (params.counts.w == 1u) {
    let tpos = vec3<f32>(params.tool.x, params.tool.y, params.tool.z);
    let d = tpos - pi;
    let r = length(d) + 1e-4;
    if (r < params.tool.w) {
      let fall = 1.0 - r / params.tool.w;
      let kind = u32(params.toolMeta.x);
      let strength = params.toolMeta.y;
      if (kind == 1u) {
        acc += normalize(d) * strength * fall;
      } else if (kind == 2u) {
        heat += strength * fall * 90.0;
      } else if (kind == 3u) {
        heat += strength * fall * 160.0;
        acc += normalize(pi - tpos) * strength * fall * 0.42;
      } else if (kind == 4u) {
        acc += normalize(pi - tpos) * strength * fall;
        heat += strength * fall * 50.0;
      } else if (kind == 5u) {
        let radial = vec3<f32>(pi.x - tpos.x, 0.0, pi.z - tpos.z);
        acc += vec3<f32>(-radial.z, 0.0, radial.x) * strength * fall * 0.02;
      } else if (kind == 6u) {
        acc += normalize(pi - tpos) * strength * fall * 0.2;
        heat += 40.0 * fall;
      }
    }
  }

  accelBuf[i] = vec4<f32>(acc, heat);
}

@compute @workgroup_size(64)
fn integrate(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.counts.x) { return; }
  var p = particles[i];
  if (p.mass <= 0.0) { return; }
  let a = accelBuf[i];
  let dp = densBuf[i];
  p.dens = dp.x;
  p.pres = dp.y;
  p.vx += a.x * params.phys.x;
  p.vy += a.y * params.phys.x;
  p.vz += a.z * params.phys.x;
  p.vx *= params.mat.x;
  p.vy *= params.mat.x;
  p.vz *= params.mat.x;
  let spd = length(vec3<f32>(p.vx, p.vy, p.vz));
  if (spd > params.mat.w) {
    let s = params.mat.w / spd;
    p.vx *= s; p.vy *= s; p.vz *= s;
  }
  p.temp = clamp(p.temp + a.w * params.phys.x - max(0.0, p.temp - 280.0) * 0.08 * params.phys.x, 40.0, 8000.0);
  p.px += p.vx * params.phys.x;
  p.py += p.vy * params.phys.x;
  p.pz += p.vz * params.phys.x;

  for (var b = 0u; b < params.counts.y; b++) {
    let body = bodies[b];
    let d = vec3<f32>(p.px - body.px, p.py - body.py, p.pz - body.pz);
    let ringGrain = p.flags > 1.5 && p.flags < 2.5 && p.body > 69.5 && p.body < 71.5;
    if (ringGrain && body.kind > 1.5 && body.kind < 2.5) {
      let lim = body.radius * 1.04;
      let r2 = dot(d, d);
      if (r2 < lim * lim && r2 > 1.0) {
        let r = sqrt(r2);
        let n = d / r;
        p.px = body.px + n.x * lim;
        p.py = body.py + n.y * lim;
        p.pz = body.pz + n.z * lim;
        let vn = p.vx * n.x + p.vy * n.y + p.vz * n.z;
        if (vn < 0.0) {
          p.vx -= n.x * vn * 1.2;
          p.vy -= n.y * vn * 1.2;
          p.vz -= n.z * vn * 1.2;
        }
      }
      continue;
    }
    if (body.kind < 0.5 || (body.kind > 1.5 && body.kind < 4.5)) { continue; }
    let lim = select(body.radius * 0.92, body.radius * 1.2, body.kind > 4.5);
    if (dot(d, d) < lim * lim) {
      p.flags = 8.0;
      p.mass = 0.0;
    }
  }
  particles[i] = p;
}
`;
