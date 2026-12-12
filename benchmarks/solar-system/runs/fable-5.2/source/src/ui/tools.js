// Tools: distance measurement and light pulse (HUD cards), body comparison (dialog) and photo mode.
import { h, clear, icon, iconButton, openDialog, toast, announce, downloadBlob, put } from '../app/dom.js';
import { T, L, getLang } from '../i18n.js';
import { BODY, SIMULATED, GROUPS } from '../data/catalog.js';
import { GROUP_NAMES } from '../data/texts.js';
import { GM } from '../data/elements.js';
import { orbitalPeriodDays } from '../core/ephemeris.js';
import { rotationPeriodHours, solarDay, isLocked } from '../core/orientation.js';
import { surfaceGravity, escapeVelocityKms, massFromGM } from '../core/astro.js';
import { AU_KM, C_KMS, G_SI, KM_PER_MILE } from '../core/units.js';
import { fixed, sig, km, miles, auValue, lightTime, duration, kms, massKg, value, dateUTC, temperature, isoUTC } from '../core/format.js';
import { nameOf, subtitleOf, kindOf } from './common.js';

function bodySelect(value, onChange, label, exclude = null) {
  const sel = h('select', { class: 'select', 'aria-label': label, onchange: () => onChange(sel.value) },
    GROUPS.filter((g) => g.id !== 'regions').map((g) => h('optgroup', { label: L(GROUP_NAMES[g.id]) }, SIMULATED.filter((b) => g.kinds.includes(b.kind) && b.id !== exclude).map((b) => h('option', { value: b.id, selected: b.id === value || null }, b.kind === 'moon' ? `${nameOf(b.id)} (${nameOf(b.parent)})` : nameOf(b.id))))));
  sel.value = value;
  return sel;
}

// ---------------------------------------------------------------------------------------------
// Measure + light pulse cards
// ---------------------------------------------------------------------------------------------
export function mountToolCards(app, ui) {
  let card = null, pulseCard = null, a = 'earth', b = 'moon', out = null, prevRate = null, setRate = null;
  ui.measureOpen = false;

  function drawMeasure() {
    if (!card) return;
    clear(card);
    out = { km: h('strong', { class: 'm-big' }), au: h('span'), lt: h('span'), mi: h('span') };
    put(card, 
      h('header', { class: 'card-head' }, icon('ruler', 16), h('h2', { class: 'card-title', text: T('Medir distância', 'Measure distance') }), iconButton('close', { label: T('Fechar a medição', 'Close the measurement'), class: 'btn-ghost', size: 16, onclick: () => ui.closeMeasure() })),
      h('div', { class: 'm-pair' }, bodySelect(a, (v) => { a = v; if (a === b) b = a === 'earth' ? 'moon' : 'earth'; apply(); }, T('De', 'From')),
        iconButton('compare', { label: T('Trocar origem e destino', 'Swap origin and destination'), class: 'btn-ghost', size: 16, onclick: () => { [a, b] = [b, a]; apply(); } }),
        bodySelect(b, (v) => { b = v; if (a === b) a = b === 'earth' ? 'moon' : 'earth'; apply(); }, T('Até', 'To'))),
      h('div', { class: 'm-out', role: 'status', 'aria-live': 'off' }, out.km, h('div', { class: 'm-sub' }, out.au, ' · ', h('span', { class: 'm-lt' }, icon('bolt', 13), out.lt), getLang() === 'en' ? [' · ', out.mi] : null)),
      h('p', { class: 'hint', text: T('Centro a centro, das posições físicas do modelo (não das posições comprimidas da cena). Clique em outro corpo para medir até ele.', 'Centre to centre, from the model\'s physical positions (not the compressed scene positions). Click another body to measure to it.') }),
      h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn btn-small', onclick: () => ui.startPulse() }, icon('bolt', 14), T('Pulso de luz do Sol', 'Light pulse from the Sun'))));
    tickMeasure(true);
  }
  function apply() { app.setMeasure(a, b); }
  function tickMeasure(say = false) {
    if (!card || !out || !app.state.measure) return;
    const d = app.distanceKm(a, b);
    out.km.textContent = km(d, 6); out.au.textContent = auValue(d / AU_KM, 5); out.lt.textContent = ` ${lightTime(d / C_KMS)}`; out.mi.textContent = `${sig(d / KM_PER_MILE, 5)} mi`;
    if (say) announce(T(`De ${nameOf(a)} a ${nameOf(b)}: ${km(d, 5)}, ${lightTime(d / C_KMS)} para a luz.`, `From ${nameOf(a)} to ${nameOf(b)}: ${km(d, 5)}, ${lightTime(d / C_KMS)} for light.`));
  }
  ui.toggleMeasure = (from) => {
    if (ui.measureOpen && !from) { ui.closeMeasure(); return; }
    const start = from || (app.state.selected && app.world.get(app.state.selected) ? app.state.selected : null);
    if (start) { a = start; if (b === a || !from) b = a === 'earth' ? 'moon' : (BODY[a].kind === 'moon' ? BODY[a].parent : (a === 'sun' ? 'earth' : 'sun')); }
    apply();
    if (card) card.querySelector('select').focus();
  };
  ui.closeMeasure = () => { app.setMeasure(null, null); };
  app.on('measure', (m) => {
    if (m) {
      [a, b] = m; ui.measureOpen = true;
      if (!card) { card = h('section', { class: 'hud-card tool-card measure-card', 'aria-label': T('Medição de distância', 'Distance measurement') }); put(ui.cards, card); }
      drawMeasure();
    } else { ui.measureOpen = false; if (card) { card.remove(); card = null; out = null; } }
  });
  app.on('selection', ({ id }) => { if (ui.measureOpen && card && id && app.world.get(id) && id !== a && id !== b && !app.state.tour) { b = id; apply(); } });

  // light pulse
  function drawPulse() {
    if (!pulseCard) return;
    clear(pulseCard);
    const p = app.pulse;
    put(pulseCard, h('header', { class: 'card-head' }, icon('bolt', 16), h('h2', { class: 'card-title', text: T('Pulso de luz', 'Light pulse') }), iconButton('close', { label: T('Encerrar o pulso de luz', 'End the light pulse'), class: 'btn-ghost', size: 16, onclick: () => app.stopPulse() })),
      h('p', { class: 'm-out' }, h('strong', { class: 'm-big', 'data-p': 'r' }), h('span', { class: 'm-sub', 'data-p': 't' })),
      h('ul', { class: 'pulse-list', 'data-p': 'list' }, (p ? p.arrived : []).map((x) => h('li', null, icon('check', 13), `${nameOf(x.id)}: ${lightTime(x.seconds)}`))),
      h('p', { class: 'hint', text: T('A esfera de luz parte do Sol e cresce a 299.792 km/s no tempo da simulação. O anel mostra seu corte no plano dos planetas.', 'The sphere of light leaves the Sun and grows at 299,792 km/s in simulation time. The ring shows its cut through the plane of the planets.') }));
  }
  ui.startPulse = () => {
    prevRate = app.clock.rate; setRate = null;
    if (app.clock.rate > 900) { setRate = 60; app.clock.setRate(60); }
    app.startPulse();
    if (setRate) toast(T('Velocidade ajustada para 1 minuto por segundo, para que dê para acompanhar a luz.', 'Speed set to 1 minute per second so that the light can be followed.'), { kind: 'info', timeout: 5000 });
  };
  app.on('pulse', (e) => {
    if (e.state === 'start') {
      if (!pulseCard) { pulseCard = h('section', { class: 'hud-card tool-card pulse-card', 'aria-label': T('Pulso de luz', 'Light pulse') }); put(ui.cards, pulseCard); }
      drawPulse();
    } else if (e.state === 'arrive') drawPulse();
    else if (e.state === 'stop') {
      if (pulseCard) { pulseCard.remove(); pulseCard = null; }
      if (setRate && app.clock.rate === setRate && prevRate && !app.state.tour) app.clock.setRate(prevRate);
      setRate = null;
      if (!e.silent) announce(T('Pulso de luz encerrado.', 'Light pulse ended.'));
    }
  });
  let last = 0;
  app.on('tick', (now) => {
    if (now - last < 120) return; last = now;
    tickMeasure();
    if (pulseCard && app.pulse) {
      const r = pulseCard.querySelector('[data-p="r"]'), t = pulseCard.querySelector('[data-p="t"]');
      if (r) r.textContent = auValue(app.pulse.km / AU_KM, 3);
      if (t) t.textContent = `${lightTime(app.pulse.elapsed || 0)} ${T('desde a partida do Sol', 'since leaving the Sun')}`;
    }
  });
  app.on('lang', () => { drawMeasure(); drawPulse(); });
}

// ---------------------------------------------------------------------------------------------
// Compare
// ---------------------------------------------------------------------------------------------
const gmOf = (def) => GM[def.id] ?? (Number.isFinite(def.massKg) ? (def.massKg * G_SI) / 1e9 : null);
const massOf = (def) => (Number.isFinite(def.massKg) ? def.massKg : (GM[def.id] ? massFromGM(GM[def.id]) : null));

export function openCompare(app, withId = null) {
  let ids = app.state.compare.filter((id) => BODY[id] && BODY[id].sim === 'full').slice(0, 4);
  const usable = withId && BODY[withId] && BODY[withId].sim === 'full';
  if (ids.length < 2) ids = usable && withId !== 'earth' ? [withId, 'earth'] : ['earth', 'mars'];
  if (usable && !ids.includes(withId)) { if (ids.length < 4) ids.push(withId); else ids[ids.length - 1] = withId; }
  let person = 70;
  const d = openDialog({ title: T('Comparar corpos', 'Compare bodies'), className: 'dialog-compare', wide: true });
  const pick = h('div', { class: 'cmp-pick' }), canvas = h('canvas', { class: 'cmp-canvas', role: 'img' }), cap = h('p', { class: 'hint cmp-cap' }), tableHost = h('div', { class: 'table-wrap', tabindex: '0', role: 'region' }), err = h('p', { class: 'field-error', role: 'alert' });
  const mass = h('input', { type: 'number', class: 'input', id: 'cmp-mass', min: 1, max: 500, step: 1, value: person, inputmode: 'decimal', oninput: () => {
    const v = Number(mass.value);
    if (!Number.isFinite(v) || v < 1 || v > 500) { err.textContent = T('Informe uma massa entre 1 e 500 kg.', 'Enter a mass between 1 and 500 kg.'); mass.setAttribute('aria-invalid', 'true'); return; }
    err.textContent = ''; mass.removeAttribute('aria-invalid'); person = v; drawTable();
  } });
  const set = () => { app.state.compare = ids.slice(); app.emit('compare', ids); drawPick(); drawCanvas(); drawTable(); };
  // size unit for the diameter row; the choice outlives the dialog so that a language change keeps it
  const UNITS = [['km', T('quilômetros', 'kilometres')], ['mi', T('milhas', 'miles')], ['earth', T('Terra = 1', 'Earth = 1')]];
  let unit = UNITS.some(([u]) => u === app.compareUnit) ? app.compareUnit : 'km';
  const diameter = (def) => (unit === 'mi' ? miles(2 * def.R.mean, 5) : unit === 'earth' ? `${sig(def.R.mean / BODY.earth.R.mean, 4)} × ${nameOf('earth')}` : km(2 * def.R.mean, 5));
  const unitSel = h('select', { class: 'select', id: 'cmp-unit', onchange: () => { unit = unitSel.value; app.compareUnit = unit; drawTable(); } }, UNITS.map(([u, label]) => h('option', { value: u, selected: u === unit || null, text: label })));
  const csvCell = (s) => { const t = String(s).replace(/\s+/g, ' ').trim(); return /[",;\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const exportCsv = () => {
    const rows = [...tableHost.querySelectorAll('tr')].map((tr) => [...tr.children].map((c) => csvCell((c.firstChild || c).textContent)).join(';'));   // the first node is the value; the small hint after it is left out
    rows.push('', csvCell(cap.textContent), csvCell(T(`Observatório do Sistema Solar · data da simulação ${dateUTC(app.clock.simMs)} · valores do conjunto de dados deste modelo`, `Solar System Observatory · simulation date ${dateUTC(app.clock.simMs)} · values from this model's dataset`)));
    downloadBlob(new Blob([`﻿${rows.join('\r\n')}\r\n`], { type: 'text/csv;charset=utf-8' }), `${T('comparacao', 'comparison')}-${ids.join('-')}.csv`);
    announce(T('Comparação exportada em CSV.', 'Comparison exported as CSV.'));
  };
  const exportPng = () => canvas.toBlob((blob) => { if (!blob) { toast(T('Não foi possível gerar a imagem.', 'The image could not be created.'), { kind: 'warn' }); return; } downloadBlob(blob, `${T('comparacao', 'comparison')}-${ids.join('-')}.png`); announce(T('Imagem da comparação salva.', 'Comparison image saved.')); }, 'image/png');

  function drawPick() {
    clear(pick);
    ids.forEach((id, i) => put(pick, h('div', { class: 'cmp-slot' }, bodySelect(id, (v) => { if (ids.includes(v)) { const j = ids.indexOf(v); ids[j] = ids[i]; } ids[i] = v; set(); }, T(`Corpo ${i + 1}`, `Body ${i + 1}`)),
      ids.length > 2 ? iconButton('close', { label: T(`Remover ${nameOf(id)} da comparação`, `Remove ${nameOf(id)} from the comparison`), class: 'btn-ghost', size: 15, onclick: () => { ids.splice(i, 1); set(); } }) : null)));
    if (ids.length < 4) put(pick, h('button', { type: 'button', class: 'btn btn-small', onclick: () => { const next = SIMULATED.find((b) => !ids.includes(b.id) && b.kind === 'planet') || SIMULATED.find((b) => !ids.includes(b.id)); ids.push(next.id); set(); } }, icon('plus', 14), T('Adicionar corpo', 'Add body')));
  }
  function drawCanvas() {
    const w = Math.max(280, canvas.clientWidth || 640), hgt = 190, dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(hgt * dpr); canvas.style.height = `${hgt}px`;
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, hgt);
    const R = ids.map((id) => BODY[id].R.mean), max = Math.max(...R);
    const slot = w / ids.length, big = Math.min(hgt * 0.4, slot * 0.44), tiny = [];
    ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ids.forEach((id, i) => {
      const def = BODY[id], r = (R[i] / max) * big, cx = slot * (i + 0.5), cy = hgt * 0.47;
      if (r < 0.75) { tiny.push(nameOf(id)); ctx.fillStyle = def.color; ctx.fillRect(cx - 1, cy - 1, 2, 2); ctx.strokeStyle = 'rgba(232,238,248,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, 7); ctx.stroke(); }
      else {
        ctx.save(); ctx.beginPath(); ctx.rect(cx - slot / 2, 0, slot, hgt - 26); ctx.clip();
        const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.05, cx, cy, r);
        g.addColorStop(0, def.color); g.addColorStop(1, def.color2 || def.color);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = '#e8eef8'; ctx.fillText(nameOf(id), cx, hgt - 8);
    });
    const small = ids[R.indexOf(Math.min(...R))], large = ids[R.indexOf(max)];
    cap.textContent = T(`Tamanhos em proporção real (distâncias não representadas). Raio de ${nameOf(large)} ÷ raio de ${nameOf(small)} = ${sig(max / Math.min(...R), 3)}.`, `Sizes in true proportion (distances not shown). Radius of ${nameOf(large)} ÷ radius of ${nameOf(small)} = ${sig(max / Math.min(...R), 3)}.`) + (tiny.length ? ` ${T('Pequeno demais para desenhar nesta escala (marcado com um círculo)', 'Too small to draw at this scale (marked with a circle)')}: ${tiny.join(', ')}.` : '');
    canvas.setAttribute('aria-label', cap.textContent);
  }
  function drawTable() {
    clear(tableHost);
    tableHost.setAttribute('aria-label', T('Tabela de comparação', 'Comparison table'));
    const jd = app.world.jd, E = BODY.earth, gE = surfaceGravity(GM.earth, E.R.mean);
    const defs = ids.map((id) => BODY[id]);
    const row = (label, fn, note = null) => h('tr', null, h('th', { scope: 'row' }, label, note ? h('small', { class: 'hint', text: note }) : null), defs.map((def) => h('td', null, fn(def))));
    const rot = (def) => { const r = rotationPeriodHours(def.id); if (r === null) return T('Desconhecido', 'Unknown'); return `${duration(Math.abs(r) / 24, 4)}${isLocked(def.id) ? T(' (síncrona)', ' (synchronous)') : r < 0 ? T(' (retrógrada)', ' (retrograde)') : ''}`; };
    const sday = (def) => { const r = rotationPeriodHours(def.id); if (def.id === 'sun' || r === null) return T('Não se aplica', 'Not applicable'); const s = solarDay(r / 24, orbitalPeriodDays(def.kind === 'moon' ? def.parent : def.id, jd)); return s === null ? '—' : duration(Math.abs(s), 4); };
    const temp = (def) => { const t = def.temp; if (!t || t.state) return value(t, temperature); return t.kind === 'range' ? `${fixed(t.lo, 0)} – ${fixed(t.hi, 0)} K` : `${fixed(t.k, 0)} K (${fixed(t.k - 273.15, 0)} °C)`; };
    const grav = (def) => { const gm = gmOf(def); return gm ? surfaceGravity(gm, def.R.mean) : null; };
    put(tableHost, h('table', { class: 'cmp-table' },
      h('caption', { class: 'sr-only', text: T('Comparação de propriedades', 'Comparison of properties') }),
      h('thead', null, h('tr', null, h('th', { scope: 'col', text: T('Propriedade', 'Property') }), defs.map((def) => h('th', { scope: 'col' }, nameOf(def.id), h('small', { class: 'hint', text: kindOf(def.id) }))))),
      h('tbody', null,
        row(T('Diâmetro médio', 'Mean diameter'), diameter, T('2 × raio médio', '2 × mean radius')),
        row(T('Raio médio', 'Mean radius'), (def) => `${km(def.R.mean, 5)}`, null),
        row(T('Raio (Terra = 1)', 'Radius (Earth = 1)'), (def) => sig(def.R.mean / E.R.mean, 3)),
        row(T('Massa', 'Mass'), (def) => { const m = massOf(def); return m ? massKg(m) : T('Não incluída neste conjunto de dados', 'Not included in this dataset'); }),
        row(T('Massa (Terra = 1)', 'Mass (Earth = 1)'), (def) => { const m = massOf(def); return m ? sig(m / E.massKg, 3) : '—'; }),
        row(T('Gravidade', 'Gravity'), (def) => { const g = grav(def); return g === null ? '—' : `${sig(g, 3)} m/s² (${sig(g / 9.80665, 3)} g)`; }, T('no raio médio, calculada', 'at the mean radius, derived')),
        row(T(`Peso de ${fixed(person, 0)} kg`, `Weight of ${fixed(person, 0)} kg`), (def) => { const g = grav(def); if (g === null) return '—'; return `${sig(person * g, 3)} N · ${T('como', 'like')} ${sig((person * g) / gE, 3)} kg ${T('na Terra', 'on Earth')}`; }, T('a massa não muda; o peso sim', 'mass does not change; weight does')),
        row(T('Velocidade de escape', 'Escape velocity'), (def) => { const gm = gmOf(def); return gm ? kms(escapeVelocityKms(gm, def.R.mean), 3) : '—'; }),
        row(T('Densidade média', 'Mean density'), (def) => value(def.density, (x) => `${sig(x, 3)} g/cm³`)),
        row(T('Rotação (sideral)', 'Rotation (sidereal)'), rot),
        row(T('Dia solar', 'Solar day'), sday),
        row(T('Período orbital', 'Orbital period'), (def) => (def.id === 'sun' ? T('Não se aplica', 'Not applicable') : duration(orbitalPeriodDays(def.id, jd), 4)), T('em torno do corpo central', 'around its central body')),
        row(T('Distância ao Sol agora', 'Distance from the Sun now'), (def) => (def.id === 'sun' ? '—' : auValue(app.world.get(def.id).distSunKm / AU_KM, 4)), dateUTC(app.clock.simMs, { time: false })),
        row(T('Temperatura', 'Temperature'), temp),
        row(T('Luas conhecidas', 'Known moons'), (def) => (def.moons && !def.moons.state ? fixed(def.moons.known, 0) : T('Não se aplica', 'Not applicable'))))));
  }
  put(d.body, pick, canvas, cap,
    h('div', { class: 'form form-inline cmp-weight' },
      h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'cmp-unit', text: T('Unidade do diâmetro', 'Diameter unit') }), unitSel),
      h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'cmp-mass', text: T('Massa para calcular o peso (kg)', 'Mass used to compute weight (kg)') }), mass), err),
    tableHost,
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn btn-small', onclick: exportCsv }, icon('download', 14), T('Exportar tabela (CSV)', 'Export table (CSV)')),
      h('button', { type: 'button', class: 'btn btn-small', onclick: exportPng }, icon('camera', 14), T('Salvar gráfico (PNG)', 'Save chart (PNG)'))),
    h('p', { class: 'hint', text: T('Gravidade, peso e velocidade de escape são calculados aqui a partir da massa e do raio médio (aproximação esférica, sem rotação). Em gigantes gasosos e no Sol não há superfície sólida.', 'Gravity, weight and escape velocity are computed here from mass and mean radius (spherical, non-rotating approximation). Gas giants and the Sun have no solid surface.') }));
  app.state.compare = ids.slice(); app.emit('compare', ids);
  drawPick(); drawTable();
  requestAnimationFrame(drawCanvas);
  const onResize = () => drawCanvas();
  window.addEventListener('resize', onResize);
  const close = d.close; d.close = () => { window.removeEventListener('resize', onResize); close(); };
  return d;
}

// ---------------------------------------------------------------------------------------------
// Photo mode
// ---------------------------------------------------------------------------------------------
const ASPECTS = { screen: null, wide: 16 / 9, square: 1, tall: 9 / 16 };
let photo = null;

export function togglePhoto(app, ui, force) {
  const on = force === undefined ? !app.state.photo : !!force;
  if (on === !!app.state.photo) return;
  if (!on) {
    if (photo.rec && photo.stop) photo.stop();          // the recorder belongs to the invocation that opened photo mode
    photo.bar.remove(); photo.off.forEach((f) => f()); photo = null;
    app.state.photo = false; app.state.photoHideLabels = false;
    document.documentElement.classList.remove('photo');
    app.dirty = true; if (app.engine && app.state.mode === '3d') requestAnimationFrame(() => app.engine.resize());
    announce(T('Modo foto encerrado.', 'Photo mode closed.'));
    return;
  }
  app.state.photo = true;
  document.documentElement.classList.add('photo');
  const bar = h('div', { class: 'photo-bar', role: 'toolbar', 'aria-label': T('Modo foto', 'Photo mode') });
  photo = { bar, labels: true, caption: true, aspect: 'screen', res: 2, rec: null, off: [] };
  const src = () => (app.state.mode === '3d' && app.engine ? ui.glCanvas : ui.mapCanvas);
  const status = h('span', { class: 'photo-status', role: 'status', 'aria-live': 'polite' });

  function stamp() { return isoUTC(Date.now()).replace(/[-:]/g, '').replace('T', '-').slice(0, 13); }
  function compose() {
    const st = ui.stage, k = Math.max(0.5, Math.min(photo.res, Math.sqrt(24e6 / (st.clientWidth * st.clientHeight))));   // cap at about 24 megapixels
    const w = Math.round(st.clientWidth * k), hgt = Math.round(st.clientHeight * k);
    const shot = app.capture(w, hgt);
    if (!shot) return null;
    const asp = ASPECTS[photo.aspect];
    let cw = w, ch = hgt, ox = 0, oy = 0;
    if (asp) { if (w / hgt > asp) { cw = Math.round(hgt * asp); ox = Math.round((w - cw) / 2); } else { ch = Math.round(w / asp); oy = Math.round((hgt - ch) / 2); } }
    const out = document.createElement('canvas'); out.width = cw; out.height = ch;
    const ctx = out.getContext('2d');
    ctx.drawImage(shot, -ox, -oy);
    if (photo.labels && app.labels && app.state.mode === '3d' && app.eff.labels) {
      ctx.font = `600 ${Math.round(12.5 * k)}px system-ui, -apple-system, "Segoe UI", sans-serif`; ctx.textBaseline = 'middle';
      for (const v of app.labels.visible()) {
        const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(v.el.style.transform); if (!m) continue;
        const x = Number(m[1]) * k - ox + 6 * k, y = (Number(m[2]) + v.el.offsetHeight / 2) * k - oy, text = nameOf(v.id);
        ctx.lineWidth = 3 * k; ctx.strokeStyle = 'rgba(4,7,13,0.85)'; ctx.strokeText(text, x, y);
        ctx.fillStyle = v.id === app.state.selected ? '#ffd27a' : '#e8eef8'; ctx.fillText(text, x, y);
      }
    }
    if (photo.caption) {
      const fs = Math.max(11, Math.round(cw / 85)), pad = Math.round(fs * 0.9), hBar = Math.round(fs * 3.6);
      const g = ctx.createLinearGradient(0, ch - hBar * 1.6, 0, ch); g.addColorStop(0, 'rgba(4,7,13,0)'); g.addColorStop(0.55, 'rgba(4,7,13,0.72)'); g.addColorStop(1, 'rgba(4,7,13,0.9)');
      ctx.fillStyle = g; ctx.fillRect(0, ch - hBar * 1.6, cw, hBar * 1.6);
      ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#e8eef8'; ctx.font = `600 ${Math.round(fs * 1.15)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      const subject = app.state.selected ? nameOf(app.state.selected) : T('Sistema Solar', 'Solar System');
      ctx.fillText(`${subject} · ${dateUTC(app.clock.simMs)}`, pad, ch - pad - fs * 1.35, cw - pad * 2);
      ctx.fillStyle = 'rgba(200,212,232,0.92)'; ctx.font = `${fs}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      const scale = app.state.mode === '2d' ? T('mapa 2D, distâncias comprimidas', '2D map, compressed distances') : app.state.scale === 'relative' ? T('escala relativa (proporções reais)', 'relative scale (true proportions)') : T('escala de exploração (fora de proporção)', 'exploration scale (not to scale)');
      ctx.fillText(`${T('Observatório do Sistema Solar', 'Solar System Observatory')} · ${scale} · ${T('ilustração gerada por modelo aproximado', 'illustration generated by an approximate model')}`, pad, ch - pad, cw - pad * 2);
    }
    return out;
  }
  const blobOf = (canvas) => new Promise((resolve) => { try { canvas.toBlob((b) => resolve(b), 'image/png'); } catch { resolve(null); } });
  async function capture(share = false) {
    status.textContent = T('Gerando imagem…', 'Rendering image…');
    await new Promise((r) => requestAnimationFrame(r));
    let blob = null, canvas = null;
    try { canvas = compose(); blob = canvas && await blobOf(canvas); } catch (err) { console.error(err); }
    if (!blob) { status.textContent = ''; toast(T('Não foi possível gerar a imagem. Tente uma resolução menor.', 'The image could not be generated. Try a lower resolution.'), { kind: 'error' }); return; }
    const name = `observatorio-${stamp()}.png`;
    app.flags.photo = true;
    if (share) {
      try { await navigator.share({ files: [new File([blob], name, { type: 'image/png' })], title: T('Observatório do Sistema Solar', 'Solar System Observatory') }); status.textContent = T('Imagem compartilhada.', 'Image shared.'); }
      catch (err) { status.textContent = err && err.name === 'AbortError' ? '' : T('O compartilhamento falhou; use “Salvar PNG”.', 'Sharing failed; use “Save PNG”.'); }
      return;
    }
    downloadBlob(blob, name);
    status.textContent = T(`Imagem salva: ${canvas.width} × ${canvas.height} px.`, `Image saved: ${canvas.width} × ${canvas.height} px.`);
  }
  // optional video recording (MediaRecorder + canvas.captureStream), with an honest fallback
  const mime = (() => { if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null; return ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || null; })();
  const recBtn = h('button', { type: 'button', class: 'btn btn-small', disabled: !mime || null, title: mime ? null : T('Gravação de vídeo indisponível neste navegador', 'Video recording is not available in this browser'), onclick: () => (photo.rec ? stopRecording() : startRecording()) }, icon('record', 14), h('span', { text: T('Gravar vídeo', 'Record video') }));
  function startRecording() {
    try {
      const stream = src().captureStream(30), chunks = [];
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: mime.split(';')[0] });
        if (blob.size) { downloadBlob(blob, `observatorio-${stamp()}.${mime.includes('mp4') ? 'mp4' : 'webm'}`); if (photo) status.textContent = T('Vídeo salvo.', 'Video saved.'); }
        else if (photo) status.textContent = T('A gravação não produziu dados.', 'The recording produced no data.');
      };
      rec.start(500);
      const t0 = performance.now();
      photo.rec = { rec, timer: setInterval(() => { const s = Math.floor((performance.now() - t0) / 1000); recBtn.lastChild.textContent = T(`Parar (${s} s)`, `Stop (${s} s)`); app.dirty = true; if (s >= 60) stopRecording(); }, 250) };
      recBtn.classList.add('is-rec'); recBtn.lastChild.textContent = T('Parar (0 s)', 'Stop (0 s)');
      status.textContent = T('Gravando a cena (sem rótulos nem painéis), até 60 s.', 'Recording the scene (no labels or panels), up to 60 s.');
    } catch (err) { console.error(err); status.textContent = T('Não foi possível iniciar a gravação neste navegador.', 'Recording could not be started in this browser.'); }
  }
  function stopRecording() {
    const r = photo && photo.rec; if (!r) return;
    clearInterval(r.timer); photo.rec = null;
    try { r.rec.stop(); } catch { /* already stopped */ }
    recBtn.classList.remove('is-rec'); recBtn.lastChild.textContent = T('Gravar vídeo', 'Record video');
  }
  photo.stop = stopRecording;
  const canShareFiles = (() => { try { return typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([new Blob(['x'])], 'x.png', { type: 'image/png' })] }); } catch { return false; } })();
  const chk = (label, key, onChange) => { const i = h('input', { type: 'checkbox', checked: photo[key], onchange: () => { photo[key] = i.checked; if (onChange) onChange(); } }); return h('label', { class: 'check' }, i, h('span', { text: label })); };
  const sel = (label, key, options) => { const s = h('select', { class: 'select', 'aria-label': label, title: label, onchange: () => { photo[key] = key === 'res' ? Number(s.value) : s.value; } }, options.map(([v, t]) => h('option', { value: v, selected: String(photo[key]) === String(v) || null }, t))); s.value = String(photo[key]); return s; };
  put(bar, 
    h('strong', { class: 'photo-title' }, icon('camera', 16), T('Modo foto', 'Photo mode')),
    chk(T('Rótulos', 'Labels'), 'labels', () => { app.state.photoHideLabels = !photo.labels; app.dirty = true; }),
    chk(T('Legenda', 'Caption'), 'caption'),
    sel(T('Formato', 'Format'), 'aspect', [['screen', T('Tela', 'Screen')], ['wide', '16:9'], ['square', '1:1'], ['tall', '9:16']]),
    sel(T('Resolução', 'Resolution'), 'res', [[1, '1×'], [2, '2×'], [3, '3×']]),
    h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => capture(false) }, icon('download', 14), T('Salvar PNG', 'Save PNG')),
    canShareFiles ? h('button', { type: 'button', class: 'btn btn-small', onclick: () => capture(true) }, icon('share', 14), T('Compartilhar', 'Share')) : null,
    recBtn,
    h('button', { type: 'button', class: 'btn btn-small', onclick: () => togglePhoto(app, ui, false) }, icon('close', 14), T('Sair (Esc)', 'Exit (Esc)')),
    status);
  put(ui.stage, bar);
  if (app.engine && app.state.mode === '3d') requestAnimationFrame(() => app.engine.resize());
  app.dirty = true;
  bar.querySelector('.btn-primary').focus({ preventScroll: true });
  announce(T('Modo foto: a interface foi ocultada. Pressione Esc para sair.', 'Photo mode: the interface is hidden. Press Esc to exit.'));
  photo.off.push(app.on('lang', () => { togglePhoto(app, ui, false); togglePhoto(app, ui, true); }));
}
