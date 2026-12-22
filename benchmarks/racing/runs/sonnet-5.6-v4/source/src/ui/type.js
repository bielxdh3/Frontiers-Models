// The game's own display lettering (the stroke alphabet in core/glyphs.js):
// inline SVG for menu headings and strokes on the canvas HUD.
import { eachStroke, textStrokes } from '../core/glyphs.js';

const SLANT = 0.2;

export function textWidth(text, height) {
  return (eachStroke(text, true) + 6 * SLANT) * (height / 6);
}

/** Inline SVG of `text` with cap height `height` (px). */
export function svgText(text, { height = 24, weight = 0.95, className = '' } = {}) {
  const { strokes, width } = textStrokes(text, { tabular: true });
  const pad = weight;
  const w = width + 6 * SLANT + pad * 2, h = 6 + pad * 2;
  const unit = height / 6;
  const d = strokes.map((line) => 'M' + line.map(([x, y]) => `${(x + y * SLANT + pad).toFixed(2)} ${(6 - y + pad).toFixed(2)}`).join('L')).join('');
  return `<svg class="glyphs ${className}" role="img" aria-label="${String(text).replace(/[&<>"]/g, '')}" width="${(w * unit).toFixed(1)}" height="${(h * unit).toFixed(1)}" viewBox="0 0 ${w.toFixed(2)} ${h.toFixed(2)}"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="3"/></svg>`;
}

/**
 * Draw `text` on a canvas with its baseline at y. Returns the width drawn.
 * A darker outline keeps it legible over both sunlit sand and a night sky.
 */
export function drawText(ctx, text, x, y, height, { align = 'left', weight = 0.95, color = '#f7f3ea', outline = 'rgba(6,10,20,0.55)' } = {}) {
  const unit = height / 6;
  const total = textWidth(text, height);
  if (align === 'right') x -= total;
  else if (align === 'center') x -= total / 2;
  ctx.beginPath();
  eachStroke(text, true, (line, left) => {
    for (let i = 0; i < line.length; i++) {
      const px = x + (left + line[i][0] + line[i][1] * SLANT) * unit, py = y - line[i][1] * unit;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
  });
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 3;
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = (weight + 0.85) * unit;
    ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = weight * unit;
  ctx.stroke();
  return total;
}

export function formatTime(seconds, { sign = false } = {}) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '-:--.--';
  const prefix = sign ? (seconds < 0 ? '-' : '+') : '';
  const cs = Math.round(Math.abs(seconds) * 100);
  const m = Math.floor(cs / 6000), s = Math.floor(cs / 100) % 60, c = cs % 100;
  const pad = (n) => String(n).padStart(2, '0');
  if (sign && m === 0) return `${prefix}${s}.${pad(c)}`;
  return `${prefix}${m}:${pad(s)}.${pad(c)}`;
}
