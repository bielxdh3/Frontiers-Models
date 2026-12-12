// Chase + cockpit cameras with collision against the ground, tall barriers (rock walls / facades) and prop/building colliders.
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from './util.js';
import { WALL_HEIGHT } from './track.js';
const _d = new THREE.Vector3(), _t = new THREE.Vector3(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Vector3(), _f = new THREE.Vector3();
export class CameraRig {
  constructor(gfx, world) { this.gfx = gfx; this.world = world; this.mode = 'chase'; this.yaw = 0; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.init = false; this.hint = -1; this.fov = 60; this.shake = 0; this.lookYaw = 0; this.collisions = 0; }
  toggle() { this.mode = this.mode === 'chase' ? 'cockpit' : 'chase'; this.init = false; return this.mode; }
  snap() { this.init = false; }
  update(dt, view, veh) {
    const cam = this.gfx.camera, T = this.world.T; const sp = veh.speed, kmh = sp * 3.6;
    if (this.mode === 'cockpit') {
      const D = view.D; _e.set(D.eye[0], D.eye[1] - view.cgH, D.eye[2]); const look = veh.steer * 0.42; this.lookYaw += (look - this.lookYaw) * Math.min(1, dt * 4);
      // subtle head motion from acceleration
      cam.position.copy(_e).applyQuaternion(view.quat).add(view.pos);
      _q.setFromAxisAngle(_f.set(0, 1, 0), Math.PI + this.lookYaw); cam.quaternion.copy(view.quat).multiply(_q); _q.setFromAxisAngle(_f.set(1, 0, 0), -0.035); cam.quaternion.multiply(_q);
      const fov = 66 + smoothstep(80, 230, kmh) * 8 + (veh.nitroActive ? 4 : 0); this.fov += (fov - this.fov) * Math.min(1, dt * 4); this.gfx.setFov(this.fov); if (cam.near !== 0.06) { cam.near = 0.06; cam.updateProjectionMatrix(); }
      return;
    }
    if (cam.near !== 0.2) { cam.near = 0.2; cam.updateProjectionMatrix(); }
    // heading: blend body forward with velocity direction so slides show the car's angle
    let hy = Math.atan2(view.fwd.x, view.fwd.z); if (sp > 6) { const vy = Math.atan2(veh.v[0], veh.v[2]); let dv = vy - hy; dv = Math.atan2(Math.sin(dv), Math.cos(dv)); if (Math.abs(dv) < 1.2) hy += dv * 0.45; }
    if (!this.init) { this.yaw = hy; }
    let dy = hy - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * lerp(3.2, 5.5, smoothstep(20, 160, kmh)));
    const dist = 5.3 + smoothstep(60, 240, kmh) * 0.9 + (veh.nitroActive ? 0.5 : 0), height = 1.72;
    _d.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); _t.copy(view.pos).addScaledVector(_d, -dist); _t.y = view.pos.y + height - view.cgH + 0.45;
    // ---- collision: props/buildings along the boom -> pull in
    let pull = 1; const q = this.world.queryColliders;
    if (q) for (let k = 1; k <= 6; k++) { const f = k / 6; const x = lerp(view.pos.x, _t.x, f), z = lerp(view.pos.z, _t.z, f); const cols = q(x, z, 1.2); let hit = false;
      for (const c of cols) { if (c.top !== undefined && _t.y - 0.3 > c.top) continue; if (c.box) { const dx = x - c.x, dz = z - c.z; const u = dx * c.c + dz * c.s, w = -dx * c.s + dz * c.c; if (Math.abs(u) < c.hx + 0.5 && Math.abs(w) < c.hz + 0.5) hit = true; } else if (Math.hypot(x - c.x, z - c.z) < c.r + 0.5) hit = true; }
      if (hit) { pull = Math.max(0.3, (k - 1) / 6); this.collisions++; break; } }
    if (pull < 1) { _t.x = lerp(view.pos.x, _t.x, pull); _t.z = lerp(view.pos.z, _t.z, pull); _t.y += (1 - pull) * 1.2; }
    // ---- collision: tall barriers defined along the spline (rock wall, facades): clamp lateral
    const loc = T.locate(_t.x, _t.z, this.hint, 60); if (loc) { this.hint = loc.i; for (const side of [0, 1]) { const off = T.wallOff[side][loc.i], type = T.wallType[side][loc.i]; const wh = WALL_HEIGHT[type]; const lim = off - 0.45; const sgn = side === 0 ? -1 : 1;
        if (type && wh > 1.5 && loc.lat * sgn > lim) { const push = loc.lat * sgn - lim; _t.x -= T.rx[loc.i] * sgn * push; _t.z -= T.rz[loc.i] * sgn * push; this.collisions++; } } }
    // ---- collision: terrain / road surface
    const g = this.world.groundAt(_t.x, _t.z, this.hint); const minY = g.y + 0.75; if (_t.y < minY) _t.y = minY;
    if (!this.init) { this.pos.copy(_t); this.init = true; } else { const k = Math.min(1, dt * 9); this.pos.x += (_t.x - this.pos.x) * k; this.pos.z += (_t.z - this.pos.z) * k; this.pos.y += (_t.y - this.pos.y) * Math.min(1, dt * 5); if (this.pos.y < minY) this.pos.y = minY; }
    // final guarantee on the smoothed position: never inside a rigid volume (slide toward the car until free)
    if (q) for (let it = 0; it < 8; it++) { let inside = false; for (const c of q(this.pos.x, this.pos.z, 0.6)) { if (c.top !== undefined && this.pos.y > c.top) continue; if (c.box) { const dx = this.pos.x - c.x, dz = this.pos.z - c.z; if (Math.abs(dx * c.c + dz * c.s) < c.hx + 0.3 && Math.abs(-dx * c.s + dz * c.c) < c.hz + 0.3) inside = true; } else if (Math.hypot(this.pos.x - c.x, this.pos.z - c.z) < c.r + 0.3) inside = true; if (inside) break; }
      if (!inside) break; this.pos.x += (view.pos.x - this.pos.x) * 0.25; this.pos.z += (view.pos.z - this.pos.z) * 0.25; this.pos.y += 0.2; this.collisions++; }
    cam.position.copy(this.pos); if (this.shake > 0) { cam.position.x += (Math.random() - 0.5) * this.shake; cam.position.y += (Math.random() - 0.5) * this.shake; this.shake = Math.max(0, this.shake - dt * 1.5); }
    this.look.copy(view.pos).addScaledVector(_d, 2.2); this.look.y += 0.75 - view.cgH + 0.45; cam.lookAt(this.look);
    const fov = 58 + smoothstep(50, 240, kmh) * 13 + (veh.nitroActive ? 5 : 0); this.fov += (fov - this.fov) * Math.min(1, dt * 3); this.gfx.setFov(this.fov);
  }
}
