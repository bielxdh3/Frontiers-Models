// The smallest DOM helper that keeps the interface code readable.
type Attrs = Record<string, string | number | boolean | EventListener | undefined>;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (Node | string | null | undefined | false)[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k === 'html') n.innerHTML = String(v);
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v as EventListener);
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c) n.append(c);
  return n;
}
export const toggle = (n: Element, cls: string, on: boolean) => { if (n.classList.contains(cls) !== on) n.classList.toggle(cls, on); };
export const setText = (n: Element, s: string) => { if (n.textContent !== s) n.textContent = s; };
export function slider(min: number, max: number, step: number, value: number, on: (v: number) => void, attrs: Attrs = {}): HTMLInputElement & { put(v: number): void } {
  const i = h('input', { type: 'range', min, max, step, ...attrs }) as HTMLInputElement & { put(v: number): void };
  const paint = () => i.style.setProperty('--p', `${((+i.value - min) / (max - min)) * 100}%`);
  i.put = (v) => { if (document.activeElement === i && i.matches(':active')) return; const s = String(v); if (i.value !== s) { i.value = s; paint(); } };
  i.value = String(value); paint();
  i.addEventListener('input', () => { paint(); on(+i.value); });
  i.addEventListener('pointerup', () => i.blur());
  i.addEventListener('keydown', (e) => e.stopPropagation());
  return i;
}
