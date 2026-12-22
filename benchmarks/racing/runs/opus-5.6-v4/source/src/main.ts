import * as THREE from 'three';
import { App } from './app/app.ts';
import type { QualityName } from './game.ts';
import type { TimeOfDay } from './render/sky.ts';

const q = new URLSearchParams(location.search), app = new App(document.getElementById('view') as HTMLCanvasElement, document.getElementById('ui') as HTMLElement), w = window as any; w.app = app; w.game = app.game; w.THREE = THREE;
if (q.get('auto')) app.autoPace = Number(q.get('auto')) || 0.9;
app.boot({ tod: (q.get('tod') as TimeOfDay) || undefined, quality: (q.get('quality') as QualityName) || undefined }).then(() => { w.ready = true; }).catch(e => { console.error(e); w.failed = String(e?.stack || e); app.menu.error('Costa Brisa could not start: ' + (e?.message || e)); });
