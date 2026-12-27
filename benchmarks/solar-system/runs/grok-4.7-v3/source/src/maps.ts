export class MapCache {
  private maps = new Map<string, { w: number; h: number; data: Uint8ClampedArray }>();
  private pending = new Map<string, Promise<void>>();

  load(name: string): Promise<void> {
    const hit = this.pending.get(name);
    if (hit) return hit;
    const job = new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        const w = Math.min(1024, img.width);
        const h = Math.min(512, img.height);
        c.width = w;
        c.height = h;
        const g = c.getContext("2d", { willReadFrequently: true })!;
        g.drawImage(img, 0, 0, w, h);
        this.maps.set(name, { w, h, data: g.getImageData(0, 0, w, h).data });
        resolve();
      };
      img.onerror = () => resolve();
      img.src = `./textures/${name}`;
    });
    this.pending.set(name, job);
    return job;
  }

  async loadAll(names: string[]): Promise<void> {
    await Promise.all([...new Set(names)].map((n) => this.load(n)));
  }

  sample(name: string, rx: number, ry: number, rz: number): [number, number, number] | null {
    const map = this.maps.get(name);
    if (!map) return null;
    const r = Math.hypot(rx, ry, rz) || 1;
    const lon = Math.atan2(rz, rx);
    const lat = Math.asin(Math.max(-1, Math.min(1, ry / r)));
    const u = lon / (Math.PI * 2) + 0.5;
    const v = 0.5 - lat / Math.PI;
    const x = Math.max(0, Math.min(map.w - 1, Math.floor(u * map.w)));
    const y = Math.max(0, Math.min(map.h - 1, Math.floor(v * map.h)));
    const i = (y * map.w + x) * 4;
    return [map.data[i] / 255, map.data[i + 1] / 255, map.data[i + 2] / 255];
  }
}
