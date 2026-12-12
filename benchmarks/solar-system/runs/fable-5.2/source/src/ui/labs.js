// Laboratories: four small, self-contained models with their assumptions stated on screen.
// They never touch the main simulation clock; each one reads its own sliders.
import { h, clear, icon, openDialog, tabView, rangeField, put } from '../app/dom.js';
import { T, L, getLang } from '../i18n.js';
import { BODY } from '../data/catalog.js';
import { AU_KM, C_KMS, DEG } from '../core/units.js';
import {
  solarDeclination, dayLength, noonAltitude, noonInsolation, LAB_BODIES, moonLatitude, lunarEclipseType, solarEclipseType, apparentSizes,
  phaseIndex, PHASE_NAMES, SANDBOX_LIMITS, sandboxOrbit, sandboxState, scaleFactor,
} from '../core/astro.js';
import { fixed, sig, km, duration, degrees, kms, percent, years, lightTime } from '../core/format.js';
import { nameOf, badge } from './common.js';

const INK = '#e8eef8', MUTED = '#a9b8cf', ACCENT = '#7fb4ff', SUN = '#ffd27a', NIGHT = '#0b1220', LINE = 'rgba(140,165,205,0.35)';
const FONT = '12px system-ui, -apple-system, "Segoe UI", sans-serif';

/**
 * A drawing with a real-text caption. The backing store always matches the CSS box (a mismatch would
 * stretch the picture), and captions are HTML so they wrap and scale instead of being squeezed into the bitmap.
 */
function makeCanvas(height, label, caption = '') {
  const canvas = h('canvas', { class: 'lab-canvas', role: 'img', 'aria-label': label });
  canvas.style.height = `${height}px`;
  const cap = h('figcaption', { class: 'lab-cap hint', text: caption });
  const el = h('figure', { class: 'lab-fig' }, canvas, cap);
  const fit = () => {
    const w = Math.max(60, canvas.clientWidth || 560), dpr = Math.min(2, window.devicePixelRatio || 1);
    const ts = Math.min(1.5, Math.max(1, (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16));
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, height);
    ctx.font = FONT.replace('12px', `${Math.round(12 * ts)}px`); ctx.lineJoin = 'round';
    return { ctx, w, h: height };
  };
  return { el, canvas, cap, fit };
}
const out = (rows) => h('dl', { class: 'kvs lab-out', role: 'status', 'aria-live': 'polite' }, rows.map(([k, v, note]) => h('div', { class: 'kv' }, h('dt', { text: k }), h('dd', null, v, note ? h('small', { class: 'kv-note', text: note }) : null))));
const chipBtn = (label, onclick) => h('button', { type: 'button', class: 'chip', onclick }, label);
/** A model length in metres, in the most readable unit. */
function len(m) {
  const a = Math.abs(m);
  if (a < 1e-6) return `${sig(m * 1e9, 3)} nm`;
  if (a < 1e-3) return `${sig(m * 1e6, 3)} µm`;
  if (a < 0.01) return `${sig(m * 1e3, 3)} mm`;
  if (a < 1) return `${sig(m * 100, 3)} cm`;
  if (a < 1000) return `${sig(m, 3)} m`;
  return `${sig(m / 1000, 4)} km`;
}

export function openLabs(app, initial = 'scale') {
  let current = null;
  const stop = () => { if (current && current.stop) current.stop(); };
  // laboratory animations ride on the application's single frame loop (no second requestAnimationFrame loop)
  const offAnimate = app.on('animate', (now) => { if (current && current.animate) current.animate(now); });
  const d = openDialog({ title: T('Laboratórios', 'Laboratories'), className: 'dialog-labs', wide: true, onClose: () => { stop(); offAnimate(); window.removeEventListener('resize', onResize); if (ro) ro.disconnect(); } });
  const onResize = () => { if (current) current.draw(); };
  window.addEventListener('resize', onResize);
  // redraw when the drawings get their real width (first layout, panel resize, text-size change)
  let lastW = 0;
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { const w = d.body.clientWidth; if (w !== lastW) { lastW = w; onResize(); } }) : null;
  if (ro) ro.observe(d.body);
  const mount = (lab) => { stop(); current = lab; lab.draw(); requestAnimationFrame(() => { if (current === lab) lab.draw(); }); };

  // ---- 1. scale model -------------------------------------------------------------------------
  function scaleLab(p) {
    const st = app.labs.scale;
    const OBJECTS = [[0.001, T('grão de areia (1 mm)', 'grain of sand (1 mm)')], [0.008, T('ervilha (8 mm)', 'pea (8 mm)')], [0.016, T('bola de gude (1,6 cm)', 'marble (1.6 cm)')], [0.067, T('bola de tênis (6,7 cm)', 'tennis ball (6.7 cm)')], [0.22, T('bola de futebol (22 cm)', 'football (22 cm)')], [1, T('bola de praia grande (1 m)', 'large beach ball (1 m)')]];
    const refs = ['sun', 'earth', 'jupiter', 'moon'], rows = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
    const cv = makeCanvas(132, T('Duas faixas com as distâncias dos planetas ao Sol em proporção real: do Sol a Netuno e, ampliada, do Sol a Marte', 'Two strips with the planets\' distances from the Sun in true proportion: from the Sun to Neptune and, enlarged, from the Sun to Mars'),
      T('Distâncias em proporção real. Na faixa de cima, os planetas internos se amontoam junto ao Sol; a de baixo amplia esse trecho. Os pontos não estão em tamanho real (seriam invisíveis).', 'Distances in true proportion. On the upper strip the inner planets crowd next to the Sun; the lower one enlarges that stretch. The dots are not to size (they would be invisible).'));
    const ARTICLE = { sun: T('o Sol', 'the Sun'), earth: T('a Terra', 'Earth'), jupiter: T('Júpiter', 'Jupiter'), moon: T('a Lua', 'the Moon') };
    const tableHost = h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': T('Tabela do modelo em escala', 'Scale model table') }), summary = h('p', { class: 'callout', role: 'status', 'aria-live': 'polite' });
    const refSel = h('select', { class: 'select', id: 'lab-ref', onchange: () => { st.ref = refSel.value; st.touched = true; draw(); } }, refs.map((id) => h('option', { value: id, selected: st.ref === id || null }, nameOf(id))));
    const toU = (m) => Math.round(((Math.log10(m) + 3) / 4) * 1000), fromU = (u) => 10 ** ((u / 1000) * 4 - 3);
    const size = rangeField(T('Tamanho do modelo desse corpo', 'Model size of that body'), toU(st.size), { min: 0, max: 1000, step: 1, format: (u) => len(fromU(u)), onInput: (u) => { st.size = fromU(u); st.touched = true; draw(); } });
    const dist = (id) => (id === 'moon' ? LAB_BODIES.dMoonMean : (id === 'sun' ? 0 : app.world.get(id).distSunKm));
    function draw() {
      const f = scaleFactor(st.size, BODY[st.ref].R.mean * 2);                 // model metres per real km
      clear(tableHost);
      put(tableHost, h('table', { class: 'cmp-table' },
        h('caption', { class: 'sr-only', text: T('Tamanhos e distâncias no modelo', 'Sizes and distances in the model') }),
        h('thead', null, h('tr', null, h('th', { scope: 'col', text: T('Corpo', 'Body') }), h('th', { scope: 'col', text: T('Diâmetro no modelo', 'Diameter in the model') }), h('th', { scope: 'col', text: T('Distância no modelo', 'Distance in the model') }))),
        h('tbody', null, rows.map((id) => h('tr', null, h('th', { scope: 'row', text: nameOf(id) }), h('td', { text: len(BODY[id].R.mean * 2 * f) }),
          h('td', { text: id === 'sun' ? '—' : `${len(dist(id) * f)} ${id === 'moon' ? T('da Terra', 'from Earth') : T('do Sol', 'from the Sun')}` }))))));
      const nep = dist('neptune') * f, prox = 268550 * AU_KM * f;
      summary.textContent = T(`Com ${ARTICLE[st.ref]} do tamanho de ${len(st.size)}: Netuno ficaria a ${len(nep)} do Sol, a luz andaria ${len(C_KMS * f)} por segundo e a estrela mais próxima estaria a ${len(prox)}.`, `With ${ARTICLE[st.ref]} the size of ${len(st.size)}: Neptune would be ${len(nep)} from the Sun, light would move ${len(C_KMS * f)} per second and the nearest star would be ${len(prox)} away.`);
      const { ctx, w } = cv.fit(), x0 = 16, x1 = w - 16, yA = 22, yB = 92, max = dist('neptune'), innerMax = 1.7 * AU_KM;
      const INNER = ['sun', 'mercury', 'venus', 'earth', 'mars'], OUTER = ['jupiter', 'saturn', 'uranus', 'neptune'];
      const strip = (y, ids, span, labelled) => {
        ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        for (const id of ids) {
          const x = x0 + (dist(id) / span) * (x1 - x0);
          ctx.fillStyle = id === 'sun' ? SUN : BODY[id].color; ctx.beginPath(); ctx.arc(x, y, id === 'sun' ? 5 : 3.2, 0, 7); ctx.fill();
          if (!labelled.includes(id)) continue;
          const name = nameOf(id), tw = ctx.measureText(name).width;
          ctx.fillStyle = MUTED; ctx.fillText(name, Math.min(Math.max(x, x0 - 8 + tw / 2), x1 + 8 - tw / 2), y + 9);
        }
      };
      strip(yA, [...INNER, ...OUTER], max, ['sun', ...OUTER]);
      // the enlarged stretch: from the Sun out to 1.7 AU
      const xi = x0 + (innerMax / max) * (x1 - x0);
      ctx.strokeStyle = 'rgba(127,180,255,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(x0, yA + 8); ctx.lineTo(x0, yB - 10); ctx.moveTo(xi, yA + 8); ctx.lineTo(x1, yB - 10); ctx.stroke(); ctx.setLineDash([]);
      strip(yB, INNER, innerMax, INNER);
      ctx.fillStyle = ACCENT; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(T('ampliado: do Sol a Marte', 'enlarged: Sun to Mars'), x1, yB - 12);
    }
    put(p, h('p', { text: T('Encolha o Sistema Solar até ele caber no mundo cotidiano. Escolha um corpo e o tamanho que ele teria no modelo: todo o resto segue a mesma proporção.', 'Shrink the Solar System until it fits in the everyday world. Choose a body and the size it would have in the model: everything else follows the same proportion.') }),
      h('div', { class: 'form-grid' }, h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'lab-ref', text: T('Corpo de referência', 'Reference body') }), refSel), size),
      h('div', { class: 'chip-row', role: 'group', 'aria-label': T('Objetos do dia a dia', 'Everyday objects') }, OBJECTS.map(([m, label]) => chipBtn(label, () => { st.size = m; st.touched = true; size.set(toU(m)); draw(); }))),
      summary, cv.el, tableHost,
      h('p', { class: 'hint' }, badge('derived'), ' ', T('Raios médios do catálogo; distâncias ao Sol na data atual da simulação; Lua na distância média.', 'Mean radii from the catalog; distances from the Sun at the current simulation date; Moon at its mean distance.')));
    mount({ draw });
  }

  // ---- 2. seasons -----------------------------------------------------------------------------
  function seasonsLab(p) {
    const st = app.labs.seasons;
    const globe = makeCanvas(220, T('Globo visto de lado, com o Sol à esquerda, o eixo inclinado e a linha da latitude escolhida', 'Globe seen from the side, with the Sun on the left, the tilted axis and the chosen latitude line'),
      T('Linha grossa: a latitude escolhida (amarelo = dia, azul = noite). Linha tracejada: equador.', 'Thick line: the chosen latitude (yellow = day, blue = night). Dashed line: equator.'));
    const chart = makeCanvas(150, T('Gráfico da duração do dia ao longo do ano para a latitude escolhida', 'Chart of day length through the year for the chosen latitude'),
      T('Duração do dia ao longo do ano nessa latitude; o ponto marca a posição escolhida na órbita.', 'Length of day through the year at that latitude; the dot marks the chosen position in the orbit.'));
    const outHost = h('div');
    const touch = (k) => (v) => { st[k] = v; st.touched = true; draw(); };
    const tilt = rangeField(T('Inclinação do eixo', 'Axial tilt'), st.tilt, { min: 0, max: 90, step: 0.01, format: (v) => degrees(v, 1), onInput: touch('tilt'), hint: T('Terra: 23,44°', 'Earth: 23.44°') });
    const lon = rangeField(T('Posição na órbita', 'Position in the orbit'), st.lon, { min: 0, max: 360, step: 1, format: (v) => `${fixed(v, 0)}° · ${when(v)}`, onInput: touch('lon'), hint: T('0° = equinócio de março', '0° = March equinox') });
    const lat = rangeField(T('Latitude do observador', 'Observer latitude'), st.lat, { min: -90, max: 90, step: 0.5, format: (v) => `${degrees(Math.abs(v), 1)} ${v >= 0 ? 'N' : 'S'}`, onInput: touch('lat') });
    function when(v) { const i = Math.round(v / 90) % 4, near = Math.abs(v - Math.round(v / 90) * 90) < 8; const n = [T('equinócio de março', 'March equinox'), T('solstício de junho', 'June solstice'), T('equinócio de setembro', 'September equinox'), T('solstício de dezembro', 'December solstice')][i]; return near ? n : [T('entre março e junho', 'between March and June'), T('entre junho e setembro', 'between June and September'), T('entre setembro e dezembro', 'between September and December'), T('entre dezembro e março', 'between December and March')][Math.floor(v / 90) % 4]; }
    function season() {
      if (st.tilt < 0.25) return T('Sem estações: o Sol fica sempre sobre o equador.', 'No seasons: the Sun always stays over the equator.');
      const q = Math.floor((((st.lon % 360) + 360) % 360) / 90), north = [T('primavera', 'spring'), T('verão', 'summer'), T('outono', 'autumn'), T('inverno', 'winter')], south = [T('outono', 'autumn'), T('inverno', 'winter'), T('primavera', 'spring'), T('verão', 'summer')];
      return T(`Hemisfério norte: ${north[q]} · hemisfério sul: ${south[q]}`, `Northern hemisphere: ${north[q]} · southern hemisphere: ${south[q]}`);
    }
    function draw() {
      const decl = solarDeclination(st.tilt, st.lon), dl = dayLength(st.lat, decl), alt = noonAltitude(st.lat, decl), ins = noonInsolation(st.lat, decl);
      const dayText = dl.state === 'polarDay' ? T('24 h (Sol da meia-noite)', '24 h (midnight Sun)') : dl.state === 'polarNight' ? T('0 h (noite polar)', '0 h (polar night)') : duration(dl.hours / 24, 4);
      clear(outHost);
      put(outHost, out([
        [T('Latitude com o Sol a pino', 'Latitude with the Sun overhead'), `${degrees(Math.abs(decl), 1)} ${decl >= 0 ? 'N' : 'S'}`],
        [T('Duração do dia', 'Length of day'), dayText, T('geométrica: centro do Sol, sem atmosfera', 'geometric: Sun\'s centre, no atmosphere')],
        [T('Altura do Sol ao meio-dia', 'Height of the Sun at noon'), alt < 0 ? T(`${degrees(-alt, 1)} abaixo do horizonte`, `${degrees(-alt, 1)} below the horizon`) : degrees(alt, 1)],
        [T('Luz no chão ao meio-dia', 'Light on the ground at noon'), percent(ins, 0), T('100 % = Sol a pino', '100% = Sun overhead')],
        [T('Estação', 'Season'), season()],
      ]));
      // globe
      { const { ctx, w, h: H } = globe.fit(), cx = w * 0.58, cy = H / 2, R = Math.min(H * 0.31, w * 0.24), dr = decl * DEG;
        ctx.strokeStyle = 'rgba(255,210,122,0.55)'; ctx.fillStyle = SUN; ctx.lineWidth = 1.4;
        for (let i = -2; i <= 2; i++) { const y = cy + i * R * 0.42, x1 = cx - R - 16; ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x1 - 7, y - 4); ctx.lineTo(x1 - 7, y + 4); ctx.fill(); }
        ctx.fillStyle = SUN; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(T('Luz do Sol', 'Sunlight'), 12, 8);
        ctx.fillStyle = '#3f78c9'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
        ctx.fillStyle = NIGHT; ctx.globalAlpha = 0.82; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        const nx = -Math.sin(dr), ny = -Math.cos(dr), px = Math.cos(dr), py = -Math.sin(dr);         // axis (north) and equator directions on the canvas
        ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx - nx * R * 1.28, cy - ny * R * 1.28); ctx.lineTo(cx + nx * R * 1.28, cy + ny * R * 1.28); ctx.stroke();
        ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', cx + nx * R * 1.42, cy + ny * R * 1.42); ctx.fillText('S', cx - nx * R * 1.42, cy - ny * R * 1.42);
        ctx.strokeStyle = 'rgba(232,238,248,0.4)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(cx - px * R, cy - py * R); ctx.lineTo(cx + px * R, cy + py * R); ctx.stroke(); ctx.setLineDash([]);
        const s = Math.sin(st.lat * DEG), c = Math.cos(st.lat * DEG), mx = cx + nx * R * s, my = cy + ny * R * s;
        const ax = mx - px * R * c, ay = my - py * R * c, bx = mx + px * R * c, by = my + py * R * c;
        // the terminator is the vertical line x = cx: split the latitude chord there
        const tt = Math.abs(bx - ax) < 1e-6 ? (ax < cx ? 1 : 0) : Math.min(1, Math.max(0, (cx - ax) / (bx - ax)));
        const tx = ax + (bx - ax) * tt, ty = ay + (by - ay) * tt;
        ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.strokeStyle = SUN; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.strokeStyle = '#5a6f9a'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bx, by); ctx.stroke(); ctx.lineCap = 'butt';
      }
      // year chart
      { const { ctx, w, h: H } = chart.fit(), x0 = 36, x1 = w - 12, y0 = 14, y1 = H - 26;
        ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.fillStyle = MUTED; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
        for (const hr of [0, 12, 24]) { const y = y1 - (hr / 24) * (y1 - y0); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.fillText(`${hr} h`, x0 - 5, y); }
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        [T('mar', 'Mar'), T('jun', 'Jun'), T('set', 'Sep'), T('dez', 'Dec'), T('mar', 'Mar')].forEach((m, i) => ctx.fillText(m, x0 + (i / 4) * (x1 - x0), y1 + 6));
        ctx.strokeStyle = ACCENT; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i <= 180; i++) { const Ld = i * 2, hrs = dayLength(st.lat, solarDeclination(st.tilt, Ld)).hours, x = x0 + (Ld / 360) * (x1 - x0), y = y1 - (hrs / 24) * (y1 - y0); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
        const mx = x0 + ((((st.lon % 360) + 360) % 360) / 360) * (x1 - x0), my = y1 - (dl.hours / 24) * (y1 - y0);
        ctx.strokeStyle = 'rgba(255,210,122,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mx, y0); ctx.lineTo(mx, y1); ctx.stroke();
        ctx.fillStyle = SUN; ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, 7); ctx.fill();
      }
    }
    const preset = (label, t, l) => chipBtn(label, () => { if (t !== null) { st.tilt = t; tilt.set(t); } if (l !== null) { st.lon = l; lon.set(l); } st.touched = true; draw(); });
    put(p, h('p', { text: T('As estações vêm da inclinação do eixo, e não da distância ao Sol: a Terra passa mais perto do Sol no início de janeiro, em pleno inverno do hemisfério norte.', 'Seasons come from the tilt of the axis, not from the distance to the Sun: Earth is closest to the Sun in early January, in the middle of northern winter.') }),
      h('div', { class: 'form-grid' }, tilt, lon, lat),
      h('div', { class: 'chip-row', role: 'group', 'aria-label': T('Atalhos', 'Shortcuts') }, preset(T('Terra real (23,44°)', 'Real Earth (23.44°)'), 23.44, null), preset(T('Sem inclinação (0°)', 'No tilt (0°)'), 0, null), preset(T('Solstício de junho', 'June solstice'), null, 90), preset(T('Solstício de dezembro', 'December solstice'), null, 270), preset(T('Equinócio', 'Equinox'), null, 0)),
      h('div', { class: 'lab-cols' }, h('div', null, globe.el, chart.el), outHost),
      h('p', { class: 'hint', text: T('Modelo: planeta esférico em órbita circular, dia de 24 h, horizonte plano e sem refração. Valores reais do nascer e do pôr do Sol diferem em alguns minutos.', 'Model: spherical planet on a circular orbit, 24 h day, flat horizon and no refraction. Real sunrise and sunset times differ by a few minutes.') }));
    mount({ draw });
  }

  // ---- 3. Moon phases and eclipses --------------------------------------------------------------
  function moonLab(p) {
    const st = app.labs.moon, B = LAB_BODIES;
    let south = getLang() === 'pt';
    const top = makeCanvas(200, T('Vista de cima: Sol à esquerda, Terra no centro e a Lua em sua órbita', 'Top view: Sun on the left, Earth in the centre and the Moon on its orbit'),
      T('Visto de cima do polo norte. Fora de escala.', 'Seen from above the north pole. Not to scale.'));
    const face = makeCanvas(150, T('A Lua como é vista da Terra', 'The Moon as seen from Earth'));
    const target = makeCanvas(150, T('Alinhamento: a sombra e o disco que ela pode cobrir, vistos ao longo da linha do Sol', 'Alignment: the shadow and the disc it can cover, seen along the Sun line'));
    const outHost = h('div');
    const PHASES = { new: T('Lua nova', 'New moon'), waxingCrescent: T('Crescente', 'Waxing crescent'), firstQuarter: T('Quarto crescente', 'First quarter'), waxingGibbous: T('Gibosa crescente', 'Waxing gibbous'), full: T('Lua cheia', 'Full moon'), waningGibbous: T('Gibosa minguante', 'Waning gibbous'), lastQuarter: T('Quarto minguante', 'Last quarter'), waningCrescent: T('Minguante', 'Waning crescent') };
    const ECL = { total: T('total', 'total'), partial: T('parcial', 'partial'), penumbral: T('penumbral', 'penumbral'), annular: T('anular', 'annular') };
    const touch = (k) => (v) => { st[k] = v; st.touched = true; draw(); };
    const elong = rangeField(T('Posição da Lua na órbita (fase)', 'Moon\'s position on its orbit (phase)'), st.elong, { min: 0, max: 360, step: 1, format: (v) => `${fixed(v, 0)}°`, onInput: touch('elong'), hint: T('0° = nova · 90° = quarto crescente · 180° = cheia', '0° = new · 90° = first quarter · 180° = full') });
    const node = rangeField(T('Ângulo desde o nodo da órbita', 'Angle from the orbit\'s node'), st.node, { min: 0, max: 360, step: 0.5, format: (v) => `${fixed(v, 1)}°`, onInput: touch('node'), hint: T('0° ou 180° = a Lua cruza o plano da órbita da Terra', '0° or 180° = the Moon crosses the plane of Earth\'s orbit') });
    const dist = rangeField(T('Distância Terra–Lua', 'Earth–Moon distance'), st.dist, { min: B.dMoonMin, max: B.dMoonMax, step: 100, format: (v) => km(v, 6), onInput: touch('dist'), hint: T('perigeu ≈ 356.500 km · apogeu ≈ 406.700 km', 'perigee ≈ 356,500 km · apogee ≈ 406,700 km') });
    function draw() {
      const e = ((st.elong % 360) + 360) % 360, k = (1 - Math.cos(e * DEG)) / 2, beta = moonLatitude(B.moonInclination, st.node), z = st.dist * Math.sin(beta * DEG);
      const nearFull = Math.abs(e - 180) <= 2, nearNew = e <= 2 || e >= 358;
      let verdict, ecl = null;
      if (nearFull) { ecl = lunarEclipseType(beta, st.dist); verdict = ecl.type === 'none' ? T('Sem eclipse: a Lua cheia passa acima ou abaixo da sombra da Terra.', 'No eclipse: the full Moon passes above or below Earth\'s shadow.') : T(`Eclipse lunar ${ECL[ecl.type]}`, `${ECL[ecl.type][0].toUpperCase()}${ECL[ecl.type].slice(1)} lunar eclipse`); }
      else if (nearNew) { ecl = solarEclipseType(beta, st.dist); verdict = ecl.type === 'none' ? T('Sem eclipse: a sombra da Lua passa acima ou abaixo da Terra.', 'No eclipse: the Moon\'s shadow passes above or below Earth.') : T(`Eclipse solar ${ECL[ecl.type]}`, `${ECL[ecl.type][0].toUpperCase()}${ECL[ecl.type].slice(1)} solar eclipse`); }
      else verdict = T('Sem eclipse: eles só acontecem na Lua nova (solar) ou na Lua cheia (lunar).', 'No eclipse: they only happen at new moon (solar) or full moon (lunar).');
      const sizes = apparentSizes(st.dist);
      clear(outHost);
      put(outHost, out([
        [T('Fase', 'Phase'), PHASES[PHASE_NAMES[phaseIndex(e)]]],
        [T('Fração iluminada', 'Illuminated fraction'), percent(k, 0)],
        [T('A Lua está', 'The Moon is'), T(`${km(Math.abs(z), 4)} ${z >= 0 ? 'acima' : 'abaixo'} do plano da órbita da Terra`, `${km(Math.abs(z), 4)} ${z >= 0 ? 'above' : 'below'} the plane of Earth's orbit`), T(`latitude ${degrees(beta, 2)}; a órbita da Lua é inclinada 5,1°`, `latitude ${degrees(beta, 2)}; the Moon's orbit is tilted 5.1°`)],
        [T('Resultado', 'Outcome'), h('strong', { text: verdict }), ecl && nearFull ? T(`sombra total (umbra): raio de ${km(ecl.umbraKm, 4)}; penumbra: ${km(ecl.penumbraKm, 4)}`, `full shadow (umbra): radius ${km(ecl.umbraKm, 4)}; penumbra: ${km(ecl.penumbraKm, 4)}`) : ecl && nearNew && ecl.type !== 'none' && ecl.type !== 'partial' ? T(`faixa central com cerca de ${km(ecl.pathWidthKm, 3)} de largura`, `central track about ${km(ecl.pathWidthKm, 3)} wide`) : null],
        [T('Tamanho aparente: Lua ÷ Sol', 'Apparent size: Moon ÷ Sun'), fixed(sizes.ratio, 3), sizes.ratio >= 1 ? T('a Lua cobre o Sol inteiro: eclipse total possível', 'the Moon covers the whole Sun: total eclipse possible') : T('a Lua não cobre o Sol inteiro: sobra um anel', 'the Moon does not cover the whole Sun: a ring remains')],
      ]));
      // top view
      { const { ctx, w, h: H } = top.fit(), cx = w * 0.56, cy = H / 2, r = Math.min(H * 0.38, w * 0.3);
        ctx.strokeStyle = 'rgba(255,210,122,0.55)'; ctx.fillStyle = SUN; ctx.lineWidth = 1.4;
        for (let i = -1; i <= 1; i++) { const y = cy + i * r * 0.7, x1 = Math.max(46, cx - r - 34); ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x1 - 7, y - 4); ctx.lineTo(x1 - 7, y + 4); ctx.fill(); }
        ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(T('Luz do Sol', 'Sunlight'), 10, 8);
        ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
        const half = (x, y, rad, col) => { ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, rad, Math.PI / 2, -Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(232,238,248,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.stroke(); };
        half(cx, cy, 13, '#4f86d9');
        const mx = cx - r * Math.cos(e * DEG), my = cy + r * Math.sin(e * DEG);
        half(mx, my, 7, '#d8d5cf');
        ctx.fillStyle = MUTED; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(T('Terra', 'Earth'), cx, cy + 17); ctx.fillText(T('Lua', 'Moon'), mx, my + 11);
      }
      // Moon as seen from Earth
      { const { ctx, w, h: H } = face.fit(), cx = w / 2, cy = H / 2, r = Math.min(H * 0.4, w * 0.4), waxing = e < 180, right = waxing !== south;
        ctx.fillStyle = '#1b2231'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(cx, cy); if (!right) ctx.scale(-1, 1);
        ctx.fillStyle = '#e4e1da'; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false); ctx.ellipse(0, 0, Math.max(0.01, r * Math.abs(Math.cos(e * DEG))), r, 0, Math.PI / 2, -Math.PI / 2, k < 0.5); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(232,238,248,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
        face.cap.textContent = south ? T('A Lua vista do hemisfério sul.', 'The Moon seen from the southern hemisphere.') : T('A Lua vista do hemisfério norte.', 'The Moon seen from the northern hemisphere.');
      }
      // alignment target
      { const { ctx, w, h: H } = target.fit(), cx = w / 2, cy = H / 2;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = MUTED;
        if (!nearFull && !nearNew) {
          ctx.strokeStyle = LINE; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(cx, cy, Math.min(H, w) * 0.3, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          target.cap.textContent = T('Leve a Lua para 0° (nova) ou 180° (cheia) para ver o alinhamento aqui.', 'Move the Moon to 0° (new) or 180° (full) to see the alignment here.');
          return;
        }
        const circle = (y, rad, fill, stroke) => { ctx.beginPath(); ctx.arc(cx, y, Math.max(1.5, rad), 0, 7); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); } };
        const arrow = (up) => { const y0 = up ? 20 : H - 20, y1 = up ? 6 : H - 6; ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx, y1); ctx.lineTo(cx - 5, y1 + (up ? 7 : -7)); ctx.lineTo(cx + 5, y1 + (up ? 7 : -7)); ctx.closePath(); ctx.fill(); };
        if (nearFull) {
          const s = (H * 0.44) / (ecl.penumbraKm + B.rMoon * 0.5), zy = cy - z * s, off = Math.abs(z * s) > H / 2 - 4;
          circle(cy, ecl.penumbraKm * s, 'rgba(70,80,105,0.55)', 'rgba(169,184,207,0.5)'); circle(cy, ecl.umbraKm * s, 'rgba(60,24,20,0.95)', 'rgba(255,140,110,0.6)');
          if (off) arrow(z > 0); else circle(zy, B.rMoon * s, ecl.type === 'total' ? '#b4553f' : '#d8d5cf', 'rgba(232,238,248,0.7)');
          target.cap.textContent = (off ? T(`A Lua passa ${km(Math.abs(z), 3)} ${z > 0 ? 'acima' : 'abaixo'}, fora do desenho. `, `The Moon passes ${km(Math.abs(z), 3)} ${z > 0 ? 'above' : 'below'}, outside the drawing. `) : '')
            + T('Sombra da Terra na distância da Lua (centro escuro = umbra) e o disco da Lua. Em escala.', 'Earth\'s shadow at the Moon\'s distance (dark centre = umbra) and the Moon\'s disc. To scale.');
        } else {
          const s = (H * 0.3) / B.rEarth, zy = cy - z * s, off = Math.abs(z * s) > H / 2 + ecl.penumbraKm * s;
          circle(cy, B.rEarth * s, '#2f5fa8', 'rgba(232,238,248,0.6)');
          if (off) arrow(z > 0);
          else { circle(zy, ecl.penumbraKm * s, 'rgba(10,14,24,0.45)', 'rgba(169,184,207,0.6)'); if (ecl.umbraKm !== null) circle(zy, Math.abs(ecl.umbraKm) * s, ecl.type === 'total' ? '#05070d' : null, ecl.type === 'annular' ? SUN : null); }
          target.cap.textContent = (off ? T(`A sombra da Lua passa ${km(Math.abs(z), 3)} ${z > 0 ? 'acima' : 'abaixo'}, fora do desenho. `, `The Moon's shadow passes ${km(Math.abs(z), 3)} ${z > 0 ? 'above' : 'below'}, outside the drawing. `) : '')
            + T('A Terra vista do Sol e a sombra da Lua sobre ela (penumbra e centro). Em escala.', 'Earth seen from the Sun and the Moon\'s shadow on it (penumbra and centre). To scale.');
        }
      }
    }
    const jump = (label, vals) => chipBtn(label, () => { for (const [k2, v] of Object.entries(vals)) { st[k2] = v; ({ elong, node, dist })[k2].set(v); } st.touched = true; draw(); });
    const southBox = h('input', { type: 'checkbox', checked: south, onchange: () => { south = southBox.checked; draw(); } });
    put(p, h('p', { text: T('A fase depende de onde a Lua está em relação ao Sol. Um eclipse exige mais: a Lua nova ou cheia precisa acontecer perto de um nodo, onde sua órbita inclinada cruza o plano da órbita da Terra. Por isso não há eclipses todo mês.', 'The phase depends on where the Moon is relative to the Sun. An eclipse needs more: the new or full moon must happen near a node, where its tilted orbit crosses the plane of Earth\'s orbit. That is why there is no eclipse every month.') }),
      h('div', { class: 'form-grid' }, elong, node, dist),
      h('div', { class: 'chip-row', role: 'group', 'aria-label': T('Atalhos', 'Shortcuts') }, jump(T('Lua nova', 'New moon'), { elong: 0 }), jump(T('Quarto crescente', 'First quarter'), { elong: 90 }), jump(T('Lua cheia', 'Full moon'), { elong: 180 }), jump(T('Quarto minguante', 'Last quarter'), { elong: 270 }),
        jump(T('No nodo', 'At the node'), { node: 0 }), jump(T('Longe do nodo', 'Far from the node'), { node: 90 }), jump(T('Perigeu', 'Perigee'), { dist: B.dMoonMin }), jump(T('Apogeu', 'Apogee'), { dist: B.dMoonMax })),
      h('label', { class: 'check' }, southBox, h('span', { text: T('Mostrar a Lua como é vista do hemisfério sul', 'Show the Moon as seen from the southern hemisphere') })),
      h('div', { class: 'lab-cols' }, h('div', null, top.el, h('div', { class: 'lab-pair' }, face.el, target.el)), outHost),
      h('p', { class: 'hint', text: T('Modelo geométrico simplificado: corpos esféricos, sem atmosfera, Sol na distância média e alinhamento medido no instante exato da fase. Serve para entender a geometria, e não para prever eclipses reais.', 'Simplified geometric model: spherical bodies, no atmosphere, Sun at its mean distance and alignment measured at the exact instant of the phase. It is for understanding the geometry, not for predicting real eclipses.') }));
    mount({ draw });
  }

  // ---- 4. orbits and gravity --------------------------------------------------------------------
  function keplerLab(p) {
    const st = app.labs.kepler, Lm = SANDBOX_LIMITS;
    let frac = 0.12, playing = false, last = 0;
    const cv = makeCanvas(250, T('Órbita elíptica com a estrela em um dos focos, o planeta e duas áreas iguais varridas em tempos iguais', 'Elliptical orbit with the star at one focus, the planet and two equal areas swept in equal times'),
      T('As duas áreas coloridas são varridas no mesmo tempo (1/12 do período) e têm a mesma área. O traço no planeta indica a velocidade.', 'The two coloured areas are swept in the same time (1/12 of the period) and have the same area. The dash on the planet shows its speed.'));
    const massText = (v) => `${sig(v, 3)} ${Math.abs(v - 1) < 0.005 ? T('massa solar', 'solar mass') : T('massas solares', 'solar masses')}`;
    const outHost = h('div'), err = h('p', { class: 'field-error', role: 'alert' });
    const lg = (min, max) => ({ to: (v) => Math.round((Math.log(v / min) / Math.log(max / min)) * 1000), from: (u) => min * (max / min) ** (u / 1000) });
    const mS = lg(Lm.massMin, Lm.massMax), aS = lg(Lm.aMin, Lm.aMax);
    const touch = () => { st.touched = true; draw(); };
    const mass = rangeField(T('Massa da estrela', 'Mass of the star'), mS.to(st.mass), { min: 0, max: 1000, step: 1, format: (u) => massText(mS.from(u)), onInput: (u) => { st.mass = +mS.from(u).toPrecision(3); touch(); } });
    const a = rangeField(T('Semieixo maior (tamanho da órbita)', 'Semi-major axis (size of the orbit)'), aS.to(st.a), { min: 0, max: 1000, step: 1, format: (u) => `${sig(aS.from(u), 3)} ${T('UA', 'AU')}`, onInput: (u) => { st.a = +aS.from(u).toPrecision(3); touch(); } });
    const ecc = rangeField(T('Excentricidade (alongamento)', 'Eccentricity (elongation)'), st.e, { min: Lm.eMin, max: Lm.eMax, step: 0.005, format: (v) => fixed(v, 3), onInput: (v) => { st.e = v; touch(); } });
    const pos = rangeField(T('Posição do planeta', 'Planet\'s position'), Math.round(frac * 1000), { min: 0, max: 1000, step: 1, format: (u) => T(`${fixed(u / 10, 1)} % do período`, `${fixed(u / 10, 1)}% of the period`), onInput: (u) => { frac = u / 1000; draw(); }, hint: T('tempo desde o periastro (ponto mais próximo da estrela)', 'time since periapsis (the point closest to the star)') });
    const playBtn = h('button', { type: 'button', class: 'btn btn-small', onclick: () => { playing = !playing; last = 0; sync(); } });
    const sync = () => { playBtn.replaceChildren(icon(playing ? 'pause' : 'play', 14, !playing), h('span', { text: playing ? T('Pausar a animação', 'Pause the animation') : T('Animar a órbita', 'Animate the orbit') })); playBtn.setAttribute('aria-pressed', String(playing)); };
    function tick(now) {
      if (!playing || current !== lab) return;
      if (last) { frac = (frac + Math.min(250, now - last) / 8000) % 1; pos.set(Math.round(frac * 1000)); draw(); }
      last = now;
    }
    function draw() {
      let o;
      try { o = sandboxOrbit(st.mass, st.a, st.e); err.textContent = ''; }
      catch { err.textContent = T('Esses valores estão fora do intervalo que este laboratório cobre.', 'Those values are outside the range this laboratory covers.'); return; }
      const s = sandboxState(st.mass, st.a, st.e, frac);
      clear(outHost);
      put(outHost, out([
        [T('Período orbital', 'Orbital period'), o.periodYears >= 2 ? years(o.periodYears, 4) : duration(o.periodDays, 4)],
        [T('Terceira lei de Kepler', 'Kepler\'s third law'), `T² × M = ${sig(o.periodYears ** 2 * st.mass, 4)} · a³ = ${sig(st.a ** 3, 4)}`, T('em anos, massas solares e UA os dois lados são iguais', 'in years, solar masses and AU the two sides are equal')],
        [T('Periastro / apoastro', 'Periapsis / apoapsis'), `${sig(o.periapsisAu, 3)} / ${sig(o.apoapsisAu, 3)} ${T('UA', 'AU')}`],
        [T('Velocidade: periastro / apoastro', 'Speed: periapsis / apoapsis'), `${kms(o.vPeri, 3)} / ${kms(o.vApo, 3)}`, T('mais rápido perto da estrela', 'faster near the star')],
        [T('Agora: distância e velocidade', 'Now: distance and speed'), `${sig(s.rAu, 3)} ${T('UA', 'AU')} · ${kms(s.speed, 3)}`],
        [T('A luz da estrela leva', 'Starlight takes'), lightTime((s.rAu * AU_KM) / C_KMS)],
      ]));
      const { ctx, w, h: H } = cv.fit(), pad = 26, b = st.a * Math.sqrt(1 - st.e * st.e);
      const sc = Math.min((w - pad * 2) / (2 * st.a), (H - pad * 2) / (2 * b)), ox = w / 2 + st.a * st.e * sc, oy = H / 2;
      const X = (x) => ox + x * sc, Y = (y) => oy - y * sc;
      const wedge = (f0, f1, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); for (let i = 0; i <= 24; i++) { const q = sandboxState(st.mass, st.a, st.e, f0 + ((f1 - f0) * i) / 24); ctx.lineTo(X(q.x), Y(q.y)); } ctx.closePath(); ctx.fill(); };
      wedge(-1 / 24, 1 / 24, 'rgba(127,180,255,0.32)'); wedge(0.5 - 1 / 24, 0.5 + 1 / 24, 'rgba(255,210,122,0.3)');
      ctx.strokeStyle = 'rgba(232,238,248,0.75)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(X(-st.a * st.e), Y(0), st.a * sc, b * sc, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = LINE; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(X(-st.a * (1 + st.e)), Y(0)); ctx.lineTo(X(st.a * (1 - st.e)), Y(0)); ctx.stroke(); ctx.setLineDash([]);
      const g = ctx.createRadialGradient(X(0), Y(0), 0, X(0), Y(0), 16); g.addColorStop(0, '#fff6d8'); g.addColorStop(0.45, SUN); g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(0), Y(0), 16, 0, 7); ctx.fill();
      const px = X(s.x), py = Y(s.y), tx = -st.a * Math.sin(s.E), ty = b * Math.cos(s.E), tl = Math.hypot(tx, ty) || 1, vl = 14 + 34 * (s.speed / o.vPeri);
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (tx / tl) * vl, py - (ty / tl) * vl); ctx.stroke();
      ctx.fillStyle = '#4f86d9'; ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
    }
    const real = (label, m, av, ev) => chipBtn(label, () => { st.mass = m; st.a = av; st.e = ev; st.touched = true; mass.set(mS.to(m)); a.set(aS.to(av)); ecc.set(ev); draw(); });
    const lab = { draw, animate: tick, stop: () => { playing = false; last = 0; } };
    // the experiment lives only in this laboratory; "saving" it writes its numbers to the observation journal
    const saved = h('span', { class: 'hint', role: 'status' });
    const saveBtn = h('button', { type: 'button', class: 'btn btn-small', onclick: () => {
      let o; try { o = sandboxOrbit(st.mass, st.a, st.e); } catch { return; }
      const period = o.periodYears >= 2 ? years(o.periodYears, 4) : duration(o.periodDays, 4);
      const note = T(`Órbita hipotética (laboratório): estrela de ${massText(st.mass)}, semieixo maior ${sig(st.a, 3)} UA, excentricidade ${fixed(st.e, 3)}. Período ${period}; periastro ${sig(o.periapsisAu, 3)} UA, apoastro ${sig(o.apoapsisAu, 3)} UA.`,
        `Hypothetical orbit (laboratory): star of ${massText(st.mass)}, semi-major axis ${sig(st.a, 3)} AU, eccentricity ${fixed(st.e, 3)}. Period ${period}; periapsis ${sig(o.periapsisAu, 3)} AU, apoapsis ${sig(o.apoapsisAu, 3)} AU.`);
      const j = app.addJournal(note);
      saved.textContent = j ? T('Parâmetros guardados no diário de observação.', 'Parameters saved to the observation journal.') : T('O diário está cheio: apague anotações antigas para guardar esta.', 'The journal is full: delete old notes to save this one.');
    } }, icon('note', 14), T('Guardar parâmetros no diário', 'Save parameters to the journal'));
    sync();
    put(p, h('p', { text: T('Um planeta de massa desprezível em torno de uma estrela. Mude a massa, o tamanho e o alongamento da órbita e veja as três leis de Kepler aparecerem: órbita elíptica com a estrela em um foco, áreas iguais em tempos iguais e T² proporcional a a³.', 'A planet of negligible mass around a star. Change the mass, size and elongation of the orbit and watch Kepler\'s three laws appear: an elliptical orbit with the star at one focus, equal areas in equal times, and T² proportional to a³.') }),
      h('div', { class: 'form-grid' }, mass, a, ecc, pos),
      h('div', { class: 'chip-row', role: 'group', 'aria-label': T('Órbitas de exemplo', 'Example orbits') }, real(T('Terra', 'Earth'), 1, 1, 0.0167), real(T('Marte', 'Mars'), 1, 1.52, 0.0934), real(T('Júpiter', 'Jupiter'), 1, 5.2, 0.0484), real(T('Cometa didático', 'Teaching comet'), 1, 6, 0.85), app.reducedMotion ? null : playBtn),
      err, h('div', { class: 'lab-cols' }, cv.el, outHost),
      h('div', { class: 'btn-row' }, saveBtn, saved),
      h('p', { class: 'hint', text: T('Esta órbita é só um experimento: nenhum corpo do observatório muda de massa, período ou trajetória.', 'This orbit is only an experiment: no body in the observatory changes its mass, period or path.') }),
      h('p', { class: 'hint', text: T(`Modelo idealizado de dois corpos: não há outros planetas, e a massa do planeta é ignorada. Não é uma simulação de N corpos. Intervalos: ${fixed(Lm.massMin, 1)}–${Lm.massMax} massas solares, ${fixed(Lm.aMin, 1)}–${Lm.aMax} UA, excentricidade até ${fixed(Lm.eMax, 1)}. A animação percorre uma órbita em 8 s, qualquer que seja o período.`, `Idealized two-body model: there are no other planets, and the planet's mass is ignored. It is not an N-body simulation. Ranges: ${Lm.massMin}–${Lm.massMax} solar masses, ${Lm.aMin}–${Lm.aMax} AU, eccentricity up to ${Lm.eMax}. The animation completes one orbit in 8 s, whatever the period.`) }));
    mount(lab);
  }

  put(d.body, tabView([
    { id: 'scale', label: T('Modelo em escala', 'Scale model'), render: scaleLab }, { id: 'seasons', label: T('Estações', 'Seasons'), render: seasonsLab },
    { id: 'moon', label: T('Fases e eclipses', 'Phases and eclipses'), render: moonLab }, { id: 'kepler', label: T('Órbitas e gravidade', 'Orbits and gravity'), render: keplerLab },
  ], { initial, label: T('Laboratórios', 'Laboratories') }).el);
  void L;
  return d;
}
