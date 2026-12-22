// The tool in hand: routes the pointer and keys to it, runs it every frame and
// lets it draw its preview.

import type { Overlay } from '../../ui/overlay';
import type { ToolContext } from './context';
import { HandTool, LaunchTool, PullTool, SpinTool, CloneTool } from './move';
import { BodiesTool, SwarmTool, RingTool, SculptTool } from './create';
import { LaserTool, SliceTool, BombTool, BlackHoleTool } from './destroy';
import { MassTool, HeatTool, MaterialTool, GravityTool, SupernovaTool, AntimatterTool, XrayTool } from './change';
import type { Tool, ToolId, Pointer } from './types';

/** Movement under this many pixels is a click, not a drag. */
const SLOP = 5;

export class Toolkit {
  private tools: Record<ToolId, Tool>;
  current: Tool;
  private press: { x: number; y: number; dragged: boolean } | null = null;
  private captured = false;
  private lastPointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {
    const list: Tool[] = [
      new HandTool(ctx), new LaunchTool(ctx), new PullTool(ctx), new SpinTool(ctx),
      new BodiesTool(ctx), new SwarmTool(ctx), new RingTool(ctx), new SculptTool(ctx),
      new LaserTool(ctx), new SliceTool(ctx), new BombTool(ctx), new BlackHoleTool(ctx),
      new MassTool(ctx), new HeatTool(ctx), new MaterialTool(ctx), new CloneTool(ctx),
      new GravityTool(ctx), new SupernovaTool(ctx), new AntimatterTool(ctx), new XrayTool(ctx),
    ];
    this.tools = Object.fromEntries(list.map((t) => [t.id, t])) as Record<ToolId, Tool>;
    this.current = this.tools.hand;
  }

  select(id: ToolId): void {
    if (id === this.current.id) return;
    this.release();
    this.current = this.tools[id];
    this.resume();
  }

  /** Lets go of whatever the tool in hand holds. */
  release(): void {
    this.press = null;
    this.captured = false;
    this.current.cancel?.();
    this.current.deactivate?.();
    this.ctx.matter.setFields([]);
  }

  /** Takes the tool up again, for instance after the scene was restarted. */
  resume(): void {
    this.current.activate?.();
    if (this.lastPointer) this.current.hover?.(this.lastPointer);
    this.ctx.host.refresh();
  }

  enter(): void {
    this.current = this.tools.hand;
    this.lastPointer = null;
    this.resume();
  }

  leave(): void {
    this.release();
    this.current = this.tools.hand;
  }

  private pointer(e: PointerEvent | MouseEvent): Pointer {
    const p = this.press;
    if (p && !p.dragged && Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLOP) p.dragged = true;
    const q = { x: e.clientX, y: e.clientY, shift: e.shiftKey, time: e.timeStamp, dragged: p?.dragged ?? false };
    this.lastPointer = q;
    return q;
  }

  /** The pointer left the scene: previews that follow it go away. */
  away(e: PointerEvent): void {
    if (this.captured) return;
    this.lastPointer = null;
    this.current.hover?.({ x: -1e5, y: -1e5, shift: false, time: e.timeStamp, dragged: false });
  }

  /** Shift pressed or released without the pointer moving. */
  shift(down: boolean): void {
    const q = this.lastPointer;
    if (!q || q.shift === down) return;
    const next = { ...q, shift: down, time: performance.now() };
    this.lastPointer = next;
    if (this.captured) this.current.move?.(next);
    else this.current.hover?.(next);
  }

  /** Left button pressed. True when the tool takes it; otherwise the camera may. */
  down(e: PointerEvent): boolean {
    this.press = { x: e.clientX, y: e.clientY, dragged: false };
    this.captured = this.current.down?.(this.pointer(e)) ?? false;
    if (!this.captured) this.press = null;
    return this.captured;
  }

  move(e: PointerEvent): void {
    if (this.captured) this.current.move?.(this.pointer(e));
    else this.current.hover?.(this.pointer(e));
  }

  up(e: PointerEvent): void {
    if (!this.captured) return;
    const p = this.pointer(e);
    this.captured = false;
    this.press = null;
    if (e.type === 'pointercancel') this.current.cancel?.();
    else this.current.up?.(p);
  }

  get holding(): boolean {
    return this.captured;
  }

  click(e: PointerEvent): void {
    this.current.click?.(this.pointer(e));
  }

  dblclick(e: MouseEvent): void {
    this.current.dblclick?.(this.pointer(e));
  }

  frame(dt: number): void {
    const fields = this.current.frame?.(dt) || [];
    this.ctx.matter.setFields(fields);
  }

  draw(o: Overlay): void {
    this.current.draw?.(o);
  }

  pace(): number | null {
    return this.current.pace?.() ?? null;
  }

  /** Escape returns to the Hand. */
  escape(): boolean {
    if (this.current.id === 'hand') {
      const busy = this.captured;
      this.current.cancel?.();
      this.captured = false;
      return busy;
    }
    this.select('hand');
    return true;
  }

  space(): boolean {
    return this.current.space?.() ?? false;
  }
}
