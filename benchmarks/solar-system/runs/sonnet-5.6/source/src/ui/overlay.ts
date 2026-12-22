// Previews drawn over the scene: what a tool is about to do, where, and how strongly.

export type Point = [number, number];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n = (v: number) => v.toFixed(1);

export class Overlay {
  private parts: string[] = [];
  private last = '';
  private svg = document.getElementById('preview') as unknown as SVGSVGElement;

  begin(): void {
    this.parts = [];
  }

  circle(x: number, y: number, r: number, cls: string): void {
    if (!Number.isFinite(x + y + r) || r <= 0) return;
    this.parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" class="${cls}"/>`);
  }

  line(x1: number, y1: number, x2: number, y2: number, cls: string): void {
    if (!Number.isFinite(x1 + y1 + x2 + y2)) return;
    this.parts.push(`<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" class="${cls}"/>`);
  }

  /** A polyline; NaN or far off-screen points break it. */
  path(points: Point[], cls: string, close = false): void {
    let d = '';
    let pen = false;
    for (const [x, y] of points) {
      if (!Number.isFinite(x + y) || Math.abs(x) > 2e4 || Math.abs(y) > 2e4) {
        pen = false;
        continue;
      }
      d += `${pen ? 'L' : 'M'}${n(x)} ${n(y)}`;
      pen = true;
    }
    if (d) this.parts.push(`<path d="${d}${close ? 'Z' : ''}" class="${cls}"/>`);
  }

  text(x: number, y: number, s: string, cls = 'readout', anchor: 'start' | 'middle' | 'end' = 'start'): void {
    if (!Number.isFinite(x + y)) return;
    this.parts.push(`<text x="${n(x)}" y="${n(y)}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`);
  }

  /** A rounded label with text, kept inside the window. */
  tag(x: number, y: number, s: string): void {
    // a tool parked off-screen (the pointer is over a panel or a name) says nothing
    if (x < -1000 || y < -1000) return;
    const w = s.length * 6.6 + 16;
    const left = Math.min(Math.max(x, 8), window.innerWidth - w - 8);
    // stays clear of the time strip and the hotbar
    const top = Math.min(Math.max(y, 8), window.innerHeight - 190);
    this.parts.push(`<g class="tag"><rect x="${n(left)}" y="${n(top)}" width="${n(w)}" height="22" rx="6"/><text x="${n(left + w / 2)}" y="${n(top + 15)}" text-anchor="middle">${esc(s)}</text></g>`);
  }

  end(): void {
    const out = this.parts.join('');
    if (out !== this.last) {
      this.svg.innerHTML = out;
      this.last = out;
    }
  }
}
