// Records what a player sees and hears: the rendered canvas with the HUD composited on top, plus the limited master bus.
import type { App } from '../app/app.ts';

export class Recorder {
  private app: App; private rec: MediaRecorder | null = null; private parts: Blob[] = []; private hook: ((dt: number) => void) | null = null; private release: (() => void) | null = null; private began = 0; frames = 0; type = ''; private track: any = null;
  constructor(a: App) { this.app = a; }
  /** Starts a real-time capture. Returns the container and codecs in use. */
  start(fps = 60, bits = 16e6) {
    const G = this.app.game, c = document.createElement('canvas'); c.width = G.canvas.width; c.height = G.canvas.height; const x = c.getContext('2d', { alpha: false })!, hud = this.app.hud, shade = document.createElement('canvas'); shade.width = c.width; shade.height = c.height; hud.shade(shade.getContext('2d')!, c.width, c.height);
    const boxes = hud.canvases().map(e => { const r = e.getBoundingClientRect(); return { e, x: r.left, y: r.top, w: r.width, h: r.height }; }); this.frames = 0;
    this.hook = () => { x.drawImage(G.canvas, 0, 0, c.width, c.height); if (hud.visible) { x.drawImage(shade, 0, 0); for (const b of boxes) x.drawImage(b.e, b.x, b.y, b.w, b.h); } this.frames++; }; G.postRender.push(this.hook);
    const s = c.captureStream(fps), au = this.app.audio.stream(); if (au) { for (const t of au.stream.getAudioTracks()) s.addTrack(t); this.release = au.release; } this.track = s.getVideoTracks()[0]; this.type = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) ?? 'video/webm';
    this.parts = []; const r = this.rec = new MediaRecorder(s, { mimeType: this.type, videoBitsPerSecond: bits, audioBitsPerSecond: 192000, videoKeyFrameIntervalDuration: 2000 } as MediaRecorderOptions); r.ondataavailable = e => { if (e.data.size) this.parts.push(e.data); }; r.start(1000); this.began = performance.now(); return { type: this.type, width: c.width, height: c.height, fps };
  }
  async stop() {
    const r = this.rec; if (!r) return null; const seconds = (performance.now() - this.began) / 1000; await new Promise<void>(ok => { r.onstop = () => ok(); r.stop(); }); const G = this.app.game, i = G.postRender.indexOf(this.hook!); if (i >= 0) G.postRender.splice(i, 1); this.track?.stop(); this.release?.(); this.release = null; this.rec = null; const blob = new Blob(this.parts, { type: this.type }); this.parts = []; return { blob, seconds, frames: this.frames };
  }
}
/** Hands a large binary to the test runner in base64 slices. */
export class Outbox { private data: Record<string, Uint8Array> = {}; async put(name: string, b: Blob | ArrayBuffer) { this.data[name] = new Uint8Array(b instanceof Blob ? await b.arrayBuffer() : b); return this.data[name].length; } slice(name: string, from: number, n: number) { const a = this.data[name].subarray(from, from + n); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); } drop(name: string) { delete this.data[name]; } }
