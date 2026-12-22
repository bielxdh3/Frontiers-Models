// Small portraits for the catalogue. They were photographed inside this very application (tools/make-thumbs.mjs).
import { h } from './dom.ts';
import sheet from './thumbs.webp';

export const THUMBS = ['sun', 'reddwarf', 'bluestar', 'whitedwarf', 'asteroid', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'io', 'europa', 'ganymede', 'callisto', 'saturn', 'enceladus', 'titan', 'uranus', 'neptune', 'triton', 'pluto', 'charon', 'ceres', 'vesta', 'pallas', 'hygiea', 'encke', 'ironball', 'solar'];
const COLS = 6, ROWS = Math.ceil(THUMBS.length / COLS);
export function thumb(id: string): HTMLElement {
  const i = Math.max(0, THUMBS.indexOf(id)); return h('i', { class: 'thumb', style: `background-image:url(${sheet});background-size:${COLS * 100}% ${ROWS * 100}%;background-position:${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%` });
}
