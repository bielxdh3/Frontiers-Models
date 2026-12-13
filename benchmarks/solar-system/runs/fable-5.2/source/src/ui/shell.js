// The application chrome: stage (3D canvas or 2D fallback map), top bar, HUD, panels, the shared
// action registry and the global keyboard handling. Feature panels live in their own modules.
import { h, clear, icon, iconButton, initLive, announce, toast, layers, openMenu, isTyping, keepFocus, put } from '../app/dom.js';
import { keyLabel } from '../app/actions.js';
import { T, L, getLang } from '../i18n.js';
import { Controls } from '../render/controls.js';
import { Labels } from '../render/labels.js';
import { Map2D } from '../render/map2d.js';
import { BODY, childrenOf } from '../data/catalog.js';
import { AU_KM, DAY_S, TIME_RANGE, v3 } from '../core/units.js';
import { auLabel, rateText, dateUTC, lightTime } from '../core/format.js';
import { RATE_PRESETS, RATE_MAX, RATE_MIN } from '../core/clock.js';
import { nameOf, subtitleOf, SCALE_NAMES, FRAME_NAMES, LAYERS } from './common.js';
import { mountNavigator } from './navigator.js';
import { mountInspector } from './inspector.js';
import { mountTimebar, openTimeDialog, stepMs } from './timebar.js';
import { openPalette } from './palette.js';
import { openSettings, openHelp, openShare, openCollections } from './dialogs.js';
import { mountToolCards, openCompare, togglePhoto } from './tools.js';
import { openTours, openActivities, openEncyclopedia, openMissions, openJourney, mountTourCard } from './learn.js';
import { openLabs } from './labs.js';

const PLANET_KEYS = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'moon'];

export function mountUI(app, root) {
  const { actions } = app;
  initLive(document.body);
  const narrowMq = matchMedia('(max-width: 899px), (max-height: 520px)');     // panels become sheets over the stage
  const singleMq = matchMedia('(max-width: 1279px), (max-height: 520px)');    // too little room for two side panels and a useful stage
  const ui = { root, app, panels: { nav: false, insp: false }, isNarrow: () => narrowMq.matches, lastInteract: 0 };
  app.ui = ui;

  // ---- stage ----------------------------------------------------------------------------------
  const glCanvas = h('canvas', { class: 'stage-gl', tabindex: '0', role: 'application', 'aria-describedby': 'stage-help' });
  const mapCanvas = h('canvas', { class: 'stage-2d', tabindex: '0', role: 'application', 'aria-describedby': 'stage-help' });
  const labelsHost = h('div', { class: 'labels', 'aria-hidden': 'true' });
  const stageHelp = h('p', { id: 'stage-help', class: 'sr-only' });
  const stageOverlay = h('div', { class: 'stage-overlay' });
  const hud = h('div', { class: 'hud' });
  const stage = h('div', { class: 'stage' }, glCanvas, mapCanvas, labelsHost, hud, stageOverlay, stageHelp);
  ui.stage = stage; ui.glCanvas = glCanvas; ui.mapCanvas = mapCanvas; ui.hud = hud;

  const map = new Map2D(mapCanvas, app.world);
  app.map = map; app.map2dCanvas = mapCanvas;
  const mapOpts = { show: (def) => app.isShown(def), labels: true, grid: false };
  app.map2dDraw = () => {
    if (app.state.mode !== '2d') return;
    map.resize();
    mapOpts.selected = app.state.selected; mapOpts.hovered = app.state.hovered; mapOpts.labels = app.eff.labels; mapOpts.grid = app.eff.distanceRings; mapOpts.rings = app.eff.belts; mapOpts.auLabel = auLabel();
    mapOpts.measure = app.state.measure; mapOpts.pulseKm = app.pulse ? app.pulse.km : 0;
    map.draw(mapOpts);
  };
  app.view2d = (v) => {
    if (v.preset) {
      if (v.preset === 'earthMoon') map.setSystem('earth');
      else { map.setHelio(v.preset === 'inner' ? 2.4 : v.preset === 'outer' ? 62 : 34); map.recenter(); }
    } else if (v.fitAu) { map.setHelio(Math.min(160, Math.max(0.6, v.fitAu))); map.recenter(); }
    else if (v.focus) {
      const def = BODY[v.focus];
      if (def.kind === 'moon') map.setSystem(def.parent);
      else if (v.system && childrenOf(v.focus).length) map.setSystem(v.focus);
      else { map.setHelio(Math.min(160, Math.max(1.2, (app.world.get(v.focus).distSunKm / AU_KM) * 1.5))); map.recenter(); }
    }
    app.dirty = true; ui.refreshHud();
  };

  const has3d = app.initEngine(glCanvas);
  if (has3d) {
    app.controls = new Controls(glCanvas, app.engine, app.rig, {
      onPick: (r, info) => pick(r, info),
      onHover: (id) => app.hover(id),
      onActivate: (id) => { app.select(id, { focus: true }); },
      onInteract: () => { ui.lastInteract = performance.now(); },
    });
    app.labels = new Labels(labelsHost, app.engine, app.world, { onPick: (id) => app.select(id), onHover: (id) => app.hover(id) });
  }
  stage.classList.toggle('is-2d', !has3d);
  const ro = new ResizeObserver(() => { if (app.engine && app.state.mode === '3d') app.engine.resize(); app.dirty = true; if (app.labels) app.labels._measure = true; });
  ro.observe(stage);

  function pick(r, info) {
    ui.lastInteract = performance.now();
    if (r.ambiguous && r.candidates.length > 1) {
      const rect = glCanvas.getBoundingClientRect();
      openMenu({ x: rect.left + info.x + 6, y: rect.top + info.y + 6 }, [
        { heading: T('Vários corpos próximos. Qual deles?', 'Several bodies close together. Which one?') },
        ...r.candidates.slice(0, 6).map((c) => ({ label: nameOf(c.id), hint: subtitleOf(c.id), run: () => app.select(c.id) })),
      ], { label: T('Escolher corpo', 'Choose a body'), className: 'menu-pick' });
      return;
    }
    app.select(r.best || null);
  }

  // 2D explorer input
  {
    const ptr = new Map(); let pinch = 0, lastTap = { t: 0, x: 0, y: 0 };
    const xy = (e) => { const r = mapCanvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    mapCanvas.addEventListener('pointerdown', (e) => { const [x, y] = xy(e); try { mapCanvas.setPointerCapture(e.pointerId); } catch { /* gone */ } ptr.set(e.pointerId, { x, y, sx: x, sy: y, moved: false, type: e.pointerType }); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); a.moved = b.moved = true; } });
    mapCanvas.addEventListener('pointermove', (e) => {
      const [x, y] = xy(e), p = ptr.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse') { const id = map.hit(x, y, 8); app.hover(id); mapCanvas.style.cursor = id ? 'pointer' : ''; } return; }
      const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y;
      if (!p.moved && Math.hypot(x - p.sx, y - p.sy) > 5) p.moved = true;
      if (!p.moved) return;
      if (ptr.size >= 2) { const [a, b] = [...ptr.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 0 && d > 0) map.zoom(pinch / d); pinch = d; }
      else map.panBy(dx, dy);
      app.dirty = true;
    });
    const up = (e, cancel) => {
      const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (ptr.size < 2) pinch = 0;
      if (!p || cancel || p.moved) return;
      const id = map.hit(p.x, p.y, p.type === 'touch' ? 22 : 11), now = performance.now();
      const dbl = now - lastTap.t < 340 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 26;
      lastTap = { t: dbl ? 0 : now, x: p.x, y: p.y };
      if (dbl && id) { app.select(id, { focus: true, system: true }); return; }
      app.select(id || null);
    };
    mapCanvas.addEventListener('pointerup', (e) => up(e, false)); mapCanvas.addEventListener('pointercancel', (e) => up(e, true));
    mapCanvas.addEventListener('wheel', (e) => { e.preventDefault(); map.zoom(Math.exp(Math.max(-240, Math.min(240, e.deltaY)) * 0.0016)); app.dirty = true; ui.refreshHud(); }, { passive: false });
    mapCanvas.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      let used = true;
      switch (e.key) {
        case 'ArrowLeft': map.panBy(40, 0); break; case 'ArrowRight': map.panBy(-40, 0); break;
        case 'ArrowUp': map.panBy(0, 40); break; case 'ArrowDown': map.panBy(0, -40); break;
        case '+': case '=': map.zoom(0.8); break; case '-': case '_': map.zoom(1.25); break;
        case 'Home': map.setHelio(34); map.recenter(); break;
        default: used = false;
      }
      if (used) { e.preventDefault(); e.stopPropagation(); app.dirty = true; ui.refreshHud(); }
    });
    mapCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---- panels ---------------------------------------------------------------------------------
  const workspace = h('div', { class: 'workspace' });
  ui.workspace = workspace;
  ui.setPanel = (name, open, { focus = false } = {}) => {
    if (ui.panels[name] === open) { if (open && focus) ui[name].focus(); return; }
    ui.panels[name] = open;
    if (open && singleMq.matches) ui.panels[name === 'nav' ? 'insp' : 'nav'] = false;
    workspace.classList.toggle('nav-open', ui.panels.nav); workspace.classList.toggle('insp-open', ui.panels.insp);
    ui.nav.el.hidden = !ui.panels.nav; ui.insp.el.hidden = !ui.panels.insp;
    app.emit('panels', ui.panels);
    if (open && focus) ui[name].focus();
    app.dirty = true;
  };
  ui.togglePanel = (name) => ui.setPanel(name, !ui.panels[name], { focus: true });

  // ---- top bar --------------------------------------------------------------------------------
  const topbar = h('header', { class: 'topbar' });
  const item = (id, extra = {}) => ({ label: actions.title(id), keys: actions.keyHint(id) || null, checked: actions.get(id).checked ? actions.isChecked(id) : undefined, disabled: !actions.isEnabled(id), run: () => actions.run(id), ...extra });
  const menus = {
    explore: () => [
      item('panel.nav'), item('app.palette'), { separator: true }, { heading: T('Vistas', 'Views') },
      item('view.inner'), item('view.overview'), item('view.outer'), item('view.earthMoon'), item('view.top'), item('view.side'), item('view.reset'),
      { separator: true }, item('view.back'), item('view.forward'),
      { separator: true }, { heading: T('Escala e referencial', 'Scale and frame') }, item('scale.toggle'), item('frame.toggle'),
    ],
    learn: () => [
      item('learn.tours'), item('learn.activities'), { separator: true }, { heading: T('Laboratórios', 'Laboratories') },
      item('lab.scale'), item('lab.seasons'), item('lab.moon'), item('lab.kepler'),
      { separator: true }, item('learn.encyclopedia'), item('learn.about'), item('app.help'),
    ],
    tools: () => [
      item('tool.measure'), item('tool.pulse'), item('tool.compare'), item('tool.missions'), item('tool.journey'),
      { separator: true }, item('tool.collections'), item('tool.photo'), item('tool.share'), { separator: true }, item('view.describe'),
    ],
  };
  ui.layerMenu = (anchor) => openMenu(anchor, [
    ...LAYERS.map(([key, label, k]) => ({ label: L(label), checked: !!app.eff[key], keys: k || null, keepFocus: false, run: () => { app.toggleSetting(key); announce(`${L(label)}: ${app.eff[key] ? T('ligado', 'on') : T('desligado', 'off')}`); } })),
    { separator: true }, item('app.settings'),
  ], { label: T('Camadas', 'Layers') });
  const renderTopbar = () => keepFocus(topbar, drawTopbar);
  function drawTopbar() {
    clear(topbar);
    const menuBtn = (key, label) => { const b = h('button', { type: 'button', class: 'btn btn-ghost tb-menu', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => openMenu(b, menus[key](), { label }) }, h('span', { text: label }), icon('down', 14)); return b; };
    const all = h('button', { type: 'button', class: 'btn btn-ghost icon-btn tb-compact', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': T('Menu principal', 'Main menu'), title: T('Menu principal', 'Main menu'), onclick: () => openMenu(all, [
      { heading: T('Explorar', 'Explore') }, ...menus.explore(), { separator: true }, { heading: T('Aprender', 'Learn') }, ...menus.learn(),
      { separator: true }, { heading: T('Ferramentas', 'Tools') }, ...menus.tools(),
      { separator: true }, { heading: T('Aplicativo', 'App') }, item('app.lang'), item('app.settings'), item('panel.insp'),
    ], { label: T('Menu principal', 'Main menu'), className: 'menu-tall' }) }, icon('menu', 20));
    const search = h('button', { type: 'button', class: 'btn tb-search', onclick: () => actions.run('app.palette'), 'aria-label': T('Buscar corpos e comandos', 'Search bodies and commands'), title: `${T('Buscar', 'Search')} (${keyLabel('Ctrl+K')})` },
      icon('search', 17), h('span', { class: 'tb-search-text', text: T('Buscar…', 'Search…') }), h('kbd', { class: 'tb-search-key', text: keyLabel('Ctrl+K') }));
    const lang = h('button', { type: 'button', class: 'btn btn-ghost tb-lang', onclick: () => actions.run('app.lang'), 'aria-label': T('Mudar idioma para inglês', 'Switch language to Portuguese'), title: T('English', 'Português') }, icon('globe', 17), h('span', { text: getLang() === 'pt' ? 'PT' : 'EN' }));
    put(topbar, 
      all,
      h('h1', { class: 'brand' }, logo(), h('span', { class: 'brand-name', text: T('Observatório do Sistema Solar', 'Solar System Observatory') })),
      h('nav', { class: 'tb-nav', 'aria-label': T('Menus principais', 'Main menus') }, menuBtn('explore', T('Explorar', 'Explore')), menuBtn('learn', T('Aprender', 'Learn')), menuBtn('tools', T('Ferramentas', 'Tools'))),
      h('div', { class: 'tb-spacer' }), search, lang,
      iconButton('settings', { label: T('Configurações', 'Settings'), class: 'btn-ghost', keys: actions.keyHint('app.settings'), onclick: () => actions.run('app.settings') }),
      iconButton('help', { label: T('Ajuda e atalhos', 'Help and shortcuts'), class: 'btn-ghost tb-help', keys: '?', onclick: () => actions.run('app.help') }),
    );
  }

  // ---- HUD ------------------------------------------------------------------------------------
  const hudTL = h('div', { class: 'hud-tl' }), hudTR = h('div', { class: 'hud-tr' }), hudBL = h('div', { class: 'hud-bl' });
  const chips = h('div', { class: 'chips' }), cards = h('div', { class: 'hud-cards' });
  put(hud, hudTL, hudTR, hudBL, chips, cards);
  ui.cards = cards;
  // Toasts sit over the top of the stage, in the gap between the scale card and the camera tools when there is one,
  // so that a passing message does not cover controls the user may want next.
  const toastHost = document.querySelector('.toasts');
  function placeToasts() {
    if (!toastHost) return;
    const s = stage.getBoundingClientRect(), tl = hudTL.getBoundingClientRect(), tr = hudTR.getBoundingClientRect();
    const left = (tl.width ? tl.right : s.left) + 10, right = (tr.width ? tr.left : s.right) - 10, free = right - left;
    if (s.width > 0 && free >= 280) {
      const width = Math.min(free, 560);
      toastHost.style.left = `${Math.round(left + (free - width) / 2)}px`; toastHost.style.top = `${Math.round(s.top + 10)}px`;
      toastHost.style.width = `${Math.round(width)}px`; toastHost.style.transform = 'none';
    } else { toastHost.style.left = ''; toastHost.style.top = ''; toastHost.style.width = ''; toastHost.style.transform = ''; }
  }
  const miniCanvas = h('canvas', { class: 'minimap-canvas', role: 'img' });
  const mini = new Map2D(miniCanvas, app.world);
  miniCanvas.addEventListener('click', (e) => { const r = miniCanvas.getBoundingClientRect(); const id = mini.hit(e.clientX - r.left, e.clientY - r.top, 10); if (id) app.select(id, { focus: true }); });

  function segmented(label, options, current, onSelect, disabled = false) {
    const group = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label });
    options.forEach((o, i) => put(group, h('button', {
      type: 'button', class: 'seg-btn', role: 'radio', 'aria-checked': String(o.value === current), tabindex: o.value === current ? '0' : '-1', disabled: disabled || null, title: o.title || null,
      onclick: () => onSelect(o.value),
      onkeydown: (e) => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0); if (!d) return;
        e.preventDefault(); e.stopPropagation(); const n = options[(i + d + options.length) % options.length]; onSelect(n.value);
        const b = hudTL.querySelector(`[data-seg="${label}"] [aria-checked="true"]`); if (b) b.focus();   // the HUD was rebuilt synchronously
      },
    }, o.label)));
    group.dataset.seg = label;
    return group;
  }
  const renderHudTL = () => keepFocus(hudTL, drawHudTL);
  const renderHudTR = () => keepFocus(hudTR, drawHudTR);
  function drawHudTL() {
    clear(hudTL);
    const st = app.state, two = st.mode === '2d';
    const scaleLabel = T('Escala', 'Scale'), frameLabel = T('Referencial', 'Frame');
    let note;
    if (two) note = T('Mapa 2D visto de cima: distâncias comprimidas (raiz quadrada).', '2D map seen from above: distances compressed (square root).');
    else if (st.scale === 'relative') note = T('Proporções reais: tamanhos e distâncias na mesma escala.', 'True proportions: sizes and distances at the same scale.');
    else note = T('Tamanhos e distâncias comprimidos. Fora de proporção.', 'Sizes and distances compressed. Not to scale.');
    if (!two && st.frame === 'earth') note += ` ${T('Movimento aparente visto da Terra.', 'Apparent motion as seen from Earth.')}`;
    put(hudTL, h('div', { class: 'hud-card hud-modes' },
      h('div', { class: 'hud-row' }, h('span', { class: 'hud-label', text: scaleLabel }), segmented(scaleLabel, [
        { value: 'exploration', label: L(SCALE_NAMES.exploration), title: T('Escala de exploração: tudo visível, fora de proporção', 'Exploration scale: everything visible, not to scale') },
        { value: 'relative', label: L(SCALE_NAMES.relative), title: T('Escala relativa: proporções reais', 'Relative scale: true proportions') },
      ], st.scale, (v) => actions.run(`scale.${v}`), two)),
      h('div', { class: 'hud-row' }, h('span', { class: 'hud-label', text: frameLabel }), segmented(frameLabel, [
        { value: 'sun', label: L(FRAME_NAMES.sun), title: T('Referencial do Sol (heliocêntrico)', 'Sun-centred frame (heliocentric)') },
        { value: 'earth', label: L(FRAME_NAMES.earth), title: T('Referencial da Terra (geocêntrico, movimento aparente)', 'Earth-centred frame (geocentric, apparent motion)') },
      ], st.frame, (v) => actions.run(`frame.${v}`), two)),
      h('p', { class: 'hud-note', text: note }),
    ));
  }
  function drawHudTR() {
    clear(hudTR);
    const btn = (id, ic, extra = {}) => iconButton(ic, { label: actions.title(id), keys: actions.keyHint(id) || null, onclick: () => actions.run(id), ...extra });
    const views = iconButton('home', { label: T('Vistas', 'Views'), onclick: () => openMenu(views, [
      item('view.inner'), item('view.overview'), item('view.outer'), item('view.earthMoon'), { separator: true }, item('view.top'), item('view.side'), { separator: true }, item('view.reset'),
    ], { label: T('Vistas', 'Views') }) });
    views.setAttribute('aria-haspopup', 'menu'); views.setAttribute('aria-expanded', 'false');
    const lay = iconButton('layers', { label: T('Camadas', 'Layers'), onclick: () => ui.layerMenu(lay) });
    lay.setAttribute('aria-haspopup', 'menu'); lay.setAttribute('aria-expanded', 'false');
    ui.focusBtn = btn('view.focus', 'target');
    ui.panBtn = btn('view.panMode', 'pan', { pressed: !!(app.controls && app.controls.mode === 'pan') });
    ui.backBtn = btn('view.back', 'back', { class: 'hud-wide-only' });
    put(hudTR, h('div', { class: 'hud-card hud-tools', role: 'toolbar', 'aria-label': T('Câmera e camadas', 'Camera and layers'), 'aria-orientation': 'vertical' },
      btn('view.zoomIn', 'plus'), btn('view.zoomOut', 'minus'), views, ui.focusBtn, ui.backBtn, app.state.mode === '3d' ? ui.panBtn : null, lay,
      iconButton('map', { label: actions.title('layer.minimap'), pressed: !!app.eff.minimap, class: 'hud-wide-only', onclick: () => actions.run('layer.minimap') }),
    ));
  }
  function renderHudBL() {
    clear(hudBL);
    if (app.state.mode !== '3d' || !app.eff.minimap) return;
    put(hudBL, h('figure', { class: 'hud-card minimap' }, miniCanvas, h('figcaption', { class: 'minimap-cap', text: T('Mapa · vista de cima · √ da distância', 'Map · top view · √ of distance') })));
  }
  let chipSig = '';
  function renderChips() {
    const st = app.state, list = [];
    const e = app.engine;
    if (st.mode === '3d' && e) {
      if (e.baking || (!app.baked && e.bakeTotal > 0)) list.push(['bake', 'info', T(`Gerando texturas ${Math.min(e.bakeDone, e.bakeTotal)}/${e.bakeTotal}`, `Generating textures ${Math.min(e.bakeDone, e.bakeTotal)}/${e.bakeTotal}`)]);
      else if (e.baker.failures.length) list.push(['bakefail', 'warn', T('Algumas texturas não puderam ser geradas: cores simples em uso.', 'Some textures could not be generated: plain colours in use.')]);
      if (e.spinSmoothed) list.push(['spin', 'info', T('Rotação suavizada nesta velocidade', 'Rotation smoothed at this speed')]);
      if (app.rig.free) list.push(['free', 'info', T('Câmera livre', 'Free camera')]);
      else if (app.rig.isPanned()) list.push(['pan', 'info', T('Vista deslocada', 'View offset'), ['view.recenter', T('Recentrar', 'Recentre')]]);
    }
    if (app.clock.tier === 'extended') list.push(['tier', 'warn', T('Fora de 1800–2050: órbitas menos precisas', 'Outside 1800–2050: less accurate orbits'), ['learn.about', T('Saiba mais', 'Learn more')]]);
    if (Object.keys(app.overrides).length && !st.tour) list.push(['ovr', 'info', T('Camadas temporárias ativas', 'Temporary layers active'), ['layer.clearOverrides', T('Restaurar', 'Restore')]]);
    const sig = list.map((c) => c[0] + c[2]).join('|');
    if (sig === chipSig) return;
    chipSig = sig; clear(chips);
    for (const [key, kind, text, act] of list) {
      put(chips, h('div', { class: `chip chip-${kind}`, 'data-chip': key }, h('span', { text }), act ? h('button', { type: 'button', class: 'chip-btn', onclick: () => actions.run(act[0]) }, act[1]) : null));
    }
  }
  ui.refreshHud = () => { renderHudTL(); renderHudTR(); renderHudBL(); chipSig = ''; renderChips(); updateStageHelp(); placeToasts(); };
  new ResizeObserver(placeToasts).observe(stage);
  app.on('panels', () => requestAnimationFrame(placeToasts));
  function updateStageHelp() {
    const two = app.state.mode === '2d';
    const label = two ? T('Mapa 2D do Sistema Solar', '2D map of the Solar System') : T('Vista 3D do Sistema Solar', '3D view of the Solar System');
    glCanvas.setAttribute('aria-label', label); mapCanvas.setAttribute('aria-label', label);
    stageHelp.textContent = two
      ? T('Setas movem o mapa, mais e menos aproximam. Use o navegador de corpos ou a busca para selecionar.', 'Arrow keys move the map, plus and minus zoom. Use the body navigator or the search to select.')
      : T('Setas giram a câmera, Shift com setas desloca, mais e menos aproximam. Use o navegador de corpos ou a busca para selecionar.', 'Arrow keys rotate the camera, Shift with arrows pans, plus and minus zoom. Use the body navigator or the search to select.');
  }

  // overlay for context loss and for the 2D fallback notice
  let bannerRo = null;
  function renderOverlay() {
    clear(stageOverlay);
    if (bannerRo) { bannerRo.disconnect(); bannerRo = null; }
    stage.style.removeProperty('--banner-h');
    const st = app.state;
    if (st.mode === '3d' && st.gl === 'lost') {
      put(stageOverlay, h('div', { class: 'notice-card', role: 'alert' },
        h('h2', { text: T('A visualização 3D foi interrompida', 'The 3D view was interrupted') }),
        h('p', { text: T('O navegador perdeu o contexto gráfico (isso pode acontecer quando o sistema fica sem memória de vídeo). O relógio e os dados continuam intactos. Normalmente a recuperação é automática.', 'The browser lost its graphics context (this can happen when the system runs short of video memory). The clock and your data are intact. Recovery is normally automatic.') }),
        h('div', { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { try { app.engine.restoreContextForTest(); } catch { /* the browser decides */ } } }, T('Tentar recuperar', 'Try to recover')),
          h('button', { type: 'button', class: 'btn', onclick: () => app.fallbackTo2D('context-lost') }, T('Continuar em 2D', 'Continue in 2D')),
          h('button', { type: 'button', class: 'btn', onclick: () => location.reload() }, T('Recarregar a página', 'Reload the page')),
        )));
    } else if (st.mode === '2d' && !ui.fallbackDismissed) {
      const banner = h('div', { class: 'notice-banner', role: 'status' },
        icon('info', 18),
        h('div', null, h('strong', { text: T('Modo 2D', '2D mode') }), ' — ',
          T('a visualização 3D não está disponível neste navegador ou dispositivo. O mapa, o tempo, os dados e as ferramentas continuam funcionando.', 'the 3D view is not available in this browser or device. The map, time, data and tools still work.')),
        h('button', { type: 'button', class: 'btn btn-small', onclick: () => { const u = new URL(location.href); u.searchParams.delete('nowebgl'); location.href = u.toString(); } }, T('Tentar 3D', 'Try 3D')),
        iconButton('close', { label: T('Dispensar aviso', 'Dismiss notice'), class: 'btn-ghost', size: 16, onclick: () => { ui.fallbackDismissed = true; renderOverlay(); } }));
      put(stageOverlay, banner);
      // the HUD keeps clear of the banner: its bottom padding follows the banner's real height
      bannerRo = new ResizeObserver(() => stage.style.setProperty('--banner-h', `${Math.ceil(banner.offsetHeight) + 8}px`));
      bannerRo.observe(banner);
    }
  }

  // ---- assemble -------------------------------------------------------------------------------
  registerActions(app, ui);                     // first: every component below labels its buttons from the registry
  ui.nav = mountNavigator(app, ui);
  ui.insp = mountInspector(app, ui);
  const time = mountTimebar(app, ui);
  ui.time = time;
  const skip = h('a', { class: 'skip-link', href: '#stage-main', onclick: (e) => { e.preventDefault(); (app.state.mode === '3d' ? glCanvas : mapCanvas).focus(); } }, T('Ir para a cena', 'Skip to the scene'));
  stage.id = 'stage-main';
  put(workspace, ui.nav.el, stage, ui.insp.el);
  const main = h('main', { class: 'main' }, workspace);
  put(root, skip, topbar, main, time.el);
  ui.nav.el.hidden = true; ui.insp.el.hidden = true;
  mountToolCards(app, ui);
  mountTourCard(app, ui);
  renderTopbar(); ui.refreshHud(); renderOverlay();
  if (!ui.isNarrow()) ui.setPanel('nav', true);

  // ---- reactions ------------------------------------------------------------------------------
  app.on('lang', () => { renderTopbar(); ui.refreshHud(); renderOverlay(); skip.textContent = T('Ir para a cena', 'Skip to the scene'); if (app.labels) app.labels.rebuild(); app.dirty = true; });
  app.on('settings', () => { renderHudTR(); renderHudBL(); chipSig = ''; if (app.labels && !app.eff.labels) app.labels.hideAll(); });
  app.on('scale', (mode) => { renderHudTL(); announce(mode === 'relative' ? T('Escala relativa: proporções reais.', 'Relative scale: true proportions.') : T('Escala de exploração: tamanhos e distâncias comprimidos.', 'Exploration scale: sizes and distances compressed.')); });
  app.on('frame', (f) => { renderHudTL(); announce(f === 'earth' ? T('Referencial da Terra: movimento aparente.', 'Earth frame: apparent motion.') : T('Referencial do Sol.', 'Sun frame.')); });
  app.on('mode', () => { stage.classList.toggle('is-2d', app.state.mode === '2d'); if (app.labels) app.labels.hideAll(); ui.refreshHud(); renderOverlay(); app.map2dDraw(); toast(T('Continuando em 2D.', 'Continuing in 2D.'), { kind: 'info' }); });
  let lostTimer = 0;
  app.on('gl', ({ state }) => {
    renderOverlay(); clearTimeout(lostTimer);
    if (state === 'lost') { if (app.labels) app.labels.hideAll(); announce(T('A visualização 3D foi interrompida.', 'The 3D view was interrupted.'), true); }
    else { toast(T('Visualização 3D recuperada. As texturas estão sendo geradas novamente.', '3D view recovered. Textures are being generated again.'), { kind: 'ok' }); }
  });
  app.on('selection', ({ id, quiet }) => {
    // with a tool or tour card up on a small screen the stage is needed: the inspector stays one tap away in the menu
    const cardBusy = ui.isNarrow() && ui.cards.childElementCount > 0;
    if (id) { announce(`${T('Selecionado', 'Selected')}: ${nameOf(id)}, ${subtitleOf(id)}.`); if (!quiet && !cardBusy) ui.setPanel('insp', true); }
    if (ui.focusBtn) ui.focusBtn.disabled = !id;
  });
  // a card that opens on a small screen takes the place of the open sheet
  new MutationObserver((muts) => {
    if (ui.isNarrow() && muts.some((m) => m.addedNodes.length)) { ui.setPanel('nav', false); ui.setPanel('insp', false); }
  }).observe(ui.cards, { childList: true });
  app.on('notice', ({ kind, text }) => toast(text, { kind: kind || 'info' }));
  app.on('fatal', () => toast(T('Ocorreu um erro repetido na visualização. Recarregue a página se a cena parar de responder.', 'A repeated error occurred in the view. Reload the page if the scene stops responding.'), { kind: 'error', sticky: true, action: { label: T('Recarregar', 'Reload'), run: () => location.reload() } }));
  app.on('clock', (e) => {
    const c = app.clock;
    if (e.type === 'play') announce(c.direction < 0 ? T('Tempo em execução, para trás.', 'Time running, backwards.') : T('Tempo em execução.', 'Time running.'));
    else if (e.type === 'pause' && e.reason === 'user') announce(T('Tempo pausado.', 'Time paused.'));
    else if (e.type === 'direction') announce(c.direction < 0 ? T('Sentido do tempo: para trás.', 'Time direction: backwards.') : T('Sentido do tempo: para a frente.', 'Time direction: forwards.'));
    else if (e.type === 'auto-stop') {
      if (e.kind === 'model-boundary') {
        const toExt = e.to === 'extended';
        toast(toExt
          ? T(`O tempo foi pausado em ${dateUTC(e.atMs, { time: false })}. Além desta data as órbitas dos planetas usam o conjunto estendido, menos preciso (1600–3000).`, `Time was paused at ${dateUTC(e.atMs, { time: false })}. Beyond this date planetary orbits use the less accurate extended set (1600–3000).`)
          : T(`O tempo foi pausado em ${dateUTC(e.atMs, { time: false })}. A partir daqui as órbitas voltam ao conjunto mais preciso (1800–2050).`, `Time was paused at ${dateUTC(e.atMs, { time: false })}. From here orbits return to the more accurate set (1800–2050).`),
        { kind: 'warn', sticky: true, action: { label: T('Continuar', 'Continue'), run: () => c.resume() } });
      } else {
        toast(T(`Fim do intervalo suportado (${dateUTC(e.atMs, { time: false })}). O relógio parou.`, `End of the supported range (${dateUTC(e.atMs, { time: false })}). The clock has stopped.`),
          { kind: 'warn', sticky: true, action: { label: T('Inverter o sentido', 'Reverse direction'), run: () => { c.reverse(); c.resume(); } } });
      }
    } else if (e.type === 'blocked') toast(T('O relógio está no limite do intervalo suportado. Inverta o sentido ou escolha outra data.', 'The clock is at the limit of the supported range. Reverse direction or choose another date.'), { kind: 'warn' });
    else if (e.type === 'jump' && e.clamped) toast(T('Data fora do intervalo suportado (1600 a 3000). Foi usado o limite mais próximo.', 'Date outside the supported range (1600 to 3000). The nearest limit was used.'), { kind: 'warn' });
    else if (e.type === 'jump' && e.tierChanged && e.source !== 'step' && e.source !== 'scrub') toast(c.tier === 'extended'
      ? T('Esta data está fora de 1800–2050: as órbitas são menos precisas.', 'This date is outside 1800–2050: orbits are less accurate.')
      : T('De volta ao intervalo de maior precisão (1800–2050).', 'Back inside the more accurate interval (1800–2050).'), { kind: 'info' });
  });
  app.on('pulse', (p) => {
    if (p.state === 'arrive') { const msg = T(`A luz chegou a ${nameOf(p.id)} em ${lightTime(p.seconds)}.`, `Light reached ${nameOf(p.id)} in ${lightTime(p.seconds)}.`); announce(msg); }
  });
  let lastMini = 0;
  app.on('tick', (now) => {
    renderChips();
    if (app.eff.autoOrbit && !app.reducedMotion && app.rig.autoOrbit === 0 && now - ui.lastInteract > 6000 && !app.state.tour) app.rig.autoOrbit = 0.035;
    if (ui.backBtn) ui.backBtn.disabled = !app.rig.canBack();
    if (app.state.mode === '3d' && app.eff.minimap && miniCanvas.isConnected && now - lastMini > 160) {
      lastMini = now;
      const w = app.world, rig = app.rig, hpos = v3.add(rig.pos, w.frameOrigin), len = v3.len(hpos) || 1;
      const km = w.scale.helioDistanceInverseKm(len), camAu = km / AU_KM;
      const f = rig.free ? null : w.get(rig.focusId), focusAu = f ? f.distSunKm / AU_KM : 0;
      mini.setHelio(Math.min(150, Math.max(2.2, Math.max(camAu, focusAu) * 1.35)));
      mini.resize();
      mini.draw({ selected: app.state.selected, focus: rig.free ? null : rig.focusId, show: (def) => app.isShown(def) && def.kind !== 'moon', compact: true, rings: app.eff.belts,
        camera: { x: (hpos[0] / len) * km, y: (-hpos[2] / len) * km, dx: rig.fwd[0], dy: -rig.fwd[2] } });
      miniCanvas.setAttribute('aria-label', T(`Minimapa visto de cima. Câmera a ${camAu.toFixed(1)} UA do Sol${f ? `, seguindo ${nameOf(rig.focusId)}` : ''}.`, `Minimap seen from above. Camera ${camAu.toFixed(1)} AU from the Sun${f ? `, following ${nameOf(rig.focusId)}` : ''}.`));
    }
  });
  const onLayout = () => { if (singleMq.matches && ui.panels.nav && ui.panels.insp) ui.setPanel('nav', false); ui.refreshHud(); };
  narrowMq.addEventListener('change', onLayout); singleMq.addEventListener('change', onLayout);

  // ---- keyboard -------------------------------------------------------------------------------
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.isComposing) return;
    if (e.key === 'Escape') { if (layers.closeTop()) { e.preventDefault(); return; } actions.run('app.escape'); return; }
    if (layers.hasModal()) return;
    if (isTyping(e.target)) return;
    const a = actions.match(e); if (!a) return;
    if ((e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('button, a[href], summary, [role="button"], [role="tab"], [role="menuitem"], [role="radio"], [role="option"]')) return;
    if (layers.size && !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    actions.run(a.id);
  });

  return ui;
}

function logo() {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('class', 'brand-mark'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<circle cx="32" cy="32" r="9" fill="#ffc857"/><ellipse cx="32" cy="32" rx="27" ry="11" fill="none" stroke="#7fb4ff" stroke-width="2.4" transform="rotate(-22 32 32)"/><circle cx="55" cy="22.6" r="3.6" fill="#7fb4ff"/>';
  return s;
}

// ---------------------------------------------------------------------------------------------
// The shared action registry: one definition per command, used by buttons, menus, shortcuts and the palette.
// ---------------------------------------------------------------------------------------------
function registerActions(app, ui) {
  const { actions, clock } = app;
  const A = (id, pt, en, run, extra = {}) => actions.register({ id, title: { pt, en }, run, ...extra });
  const is3d = () => app.state.mode === '3d' && !!app.engine;
  const sayRate = () => announce(`${T('Velocidade', 'Speed')}: ${rateText(clock.rate)}`);

  // time
  A('time.toggle', 'Reproduzir ou pausar o tempo', 'Play or pause time', () => clock.toggle(), { group: 'time', keys: ['Space', 'K'] });
  A('time.reverse', 'Inverter o sentido do tempo', 'Reverse the direction of time', () => clock.reverse(), { group: 'time', keys: ['B'], checked: () => clock.direction < 0 });
  A('time.faster', 'Tempo mais rápido', 'Faster time', () => { const next = RATE_PRESETS.find((p) => p.rate > clock.rate * 1.001); clock.setRate(next ? next.rate : RATE_MAX); sayRate(); }, { group: 'time', keys: [']'] });
  A('time.slower', 'Tempo mais lento', 'Slower time', () => { const prev = [...RATE_PRESETS].reverse().find((p) => p.rate < clock.rate * 0.999); clock.setRate(prev ? prev.rate : RATE_MIN); sayRate(); }, { group: 'time', keys: ['['] });
  A('time.realtime', 'Velocidade: tempo real (1×)', 'Speed: real time (1×)', () => { clock.setRate(1); sayRate(); }, { group: 'time' });
  A('time.dayPerSecond', 'Velocidade: 1 dia por segundo', 'Speed: 1 day per second', () => { clock.setRate(DAY_S); sayRate(); }, { group: 'time' });
  A('time.stepBack', 'Recuar um passo', 'Step back', () => { app.jumpTo(clock.simMs - stepMs(app), 'step'); announce(dateUTC(clock.simMs)); }, { group: 'time', keys: [','] });
  A('time.stepFwd', 'Avançar um passo', 'Step forward', () => { app.jumpTo(clock.simMs + stepMs(app), 'step'); announce(dateUTC(clock.simMs)); }, { group: 'time', keys: ['.'] });
  A('time.now', 'Ir para agora (relógio do dispositivo)', 'Go to now (device clock)', () => { app.goNow(); toast(T(`Agora: ${dateUTC(clock.simMs)}`, `Now: ${dateUTC(clock.simMs)}`), { kind: 'ok', timeout: 3200 }); }, { group: 'time', keys: ['N'] });
  A('time.reset', 'Reiniciar a simulação (data e velocidade padrão)', 'Reset the simulation (default date and speed)', () => { app.resetSimulation(); toast(T(`Simulação reiniciada: ${dateUTC(clock.simMs)}, 1 dia por segundo.`, `Simulation reset: ${dateUTC(clock.simMs)}, 1 day per second.`), { kind: 'ok', timeout: 3600 }); }, { group: 'time', keys: ['Shift+R'] });
  A('time.calendar', 'Ir para uma data…', 'Go to a date…', () => openTimeDialog(app, 'date'), { group: 'time', keys: ['D'] });
  A('time.events', 'Eventos e efemérides do modelo…', 'Events of the model…', () => openTimeDialog(app, 'events'), { group: 'time', keys: ['E'] });
  A('time.bookmarks', 'Marcadores de tempo…', 'Time bookmarks…', () => openTimeDialog(app, 'bookmarks'), { group: 'time' });
  A('time.bookmark', 'Marcar este instante', 'Bookmark this instant', () => { const bm = app.addBookmark(''); toast(bm ? T(`Marcador salvo: ${bm.name}`, `Bookmark saved: ${bm.name}`) : T('Limite de marcadores atingido.', 'Bookmark limit reached.'), { kind: bm ? 'ok' : 'warn' }); }, { group: 'time' });

  // view
  A('view.reset', 'Redefinir a vista', 'Reset the view', () => { app.resetView(); announce(T('Vista redefinida.', 'View reset.')); }, { group: 'view', keys: ['R'] });
  A('view.overview', 'Vista: sistema completo', 'View: whole system', () => app.viewPreset('overview'), { group: 'view', keys: ['H'] });
  A('view.inner', 'Vista: sistema interno', 'View: inner system', () => app.viewPreset('inner'), { group: 'view' });
  A('view.outer', 'Vista: sistema externo e Cinturão de Kuiper', 'View: outer system and Kuiper Belt', () => app.viewPreset('outer'), { group: 'view' });
  A('view.earthMoon', 'Vista: Terra e Lua', 'View: Earth and Moon', () => app.viewPreset('earthMoon'), { group: 'view' });
  A('view.top', 'Vista: de cima', 'View: from above', () => app.viewPreset('top'), { group: 'view', enabled: is3d });
  A('view.side', 'Vista: de perfil', 'View: edge-on', () => app.viewPreset('side'), { group: 'view', enabled: is3d });
  A('view.focus', 'Focar no corpo selecionado', 'Focus on the selected body', () => { if (app.state.selected) app.focus(app.state.selected); }, { group: 'view', keys: ['F'], enabled: () => !!app.state.selected });
  A('view.system', 'Enquadrar o sistema (luas) do selecionado', 'Frame the system (moons) of the selection', () => { const id = app.state.selected; if (!id) return; const def = BODY[id]; app.focus(def.kind === 'moon' ? def.parent : id, { system: true }); }, { group: 'view', enabled: () => { const id = app.state.selected; return !!id && (BODY[id].kind === 'moon' || childrenOf(id).length > 0); } });
  A('view.zoomIn', 'Aproximar', 'Zoom in', () => { if (is3d()) app.rig.zoom(0.7); else { app.map.zoom(0.75); app.dirty = true; } }, { group: 'view', keys: ['+', '='] });
  A('view.zoomOut', 'Afastar', 'Zoom out', () => { if (is3d()) app.rig.zoom(1 / 0.7); else { app.map.zoom(1 / 0.75); app.dirty = true; } }, { group: 'view', keys: ['-'] });
  A('view.back', 'Vista anterior', 'Previous view', () => app.rig.back(), { group: 'view', keys: ['Alt+ArrowLeft'], enabled: () => is3d() && app.rig.canBack() });
  A('view.forward', 'Próxima vista', 'Next view', () => app.rig.forward(), { group: 'view', keys: ['Alt+ArrowRight'], enabled: () => is3d() && app.rig.canForward() });
  A('view.recenter', 'Recentrar a câmera no corpo seguido', 'Recentre the camera on the followed body', () => app.rig.recenter(), { group: 'view', enabled: is3d });
  A('view.panMode', 'Arrastar para deslocar (em vez de girar)', 'Drag to pan (instead of rotate)', () => { app.controls.mode = app.controls.mode === 'pan' ? 'orbit' : 'pan'; ui.panBtn.setAttribute('aria-pressed', String(app.controls.mode === 'pan')); announce(app.controls.mode === 'pan' ? T('Arrastar desloca a vista.', 'Dragging pans the view.') : T('Arrastar gira a vista.', 'Dragging rotates the view.')); }, { group: 'view', enabled: is3d, checked: () => !!app.controls && app.controls.mode === 'pan' });
  A('view.describe', 'Descrever a cena em texto', 'Describe the scene in text', () => { const text = app.describeScene(); announce(text); toast(text, { kind: 'info', timeout: 9000 }); }, { group: 'view' });
  A('select.none', 'Limpar a seleção', 'Clear the selection', () => app.select(null), { group: 'view', enabled: () => !!app.state.selected });

  // scale and frame
  A('scale.exploration', 'Escala de exploração', 'Exploration scale', () => app.setScale('exploration'), { group: 'view', enabled: is3d, checked: () => app.state.scale === 'exploration' });
  A('scale.relative', 'Escala relativa (proporções reais)', 'Relative scale (true proportions)', () => app.setScale('relative'), { group: 'view', enabled: is3d, checked: () => app.state.scale === 'relative' });
  A('scale.toggle', 'Escala relativa (proporções reais)', 'Relative scale (true proportions)', () => app.setScale(app.state.scale === 'relative' ? 'exploration' : 'relative'), { group: 'view', keys: ['G'], enabled: is3d, checked: () => app.state.scale === 'relative', hidden: true });
  // Changing the frame also re-centres the camera on the body that now stands still (and back again), otherwise a
  // camera that follows the Sun would show almost the same picture in both frames.
  const setFrame = (f) => {
    if (!app.setFrame(f)) return;
    const rig = app.rig;
    if (!is3d() || app.state.tour || rig.free) return;
    app._settleScale();
    const keep = { dist: rig.tDist, az: rig.tAz, el: rig.tEl };
    if (f === 'earth' && rig.focusId === 'sun') { ui.frameSwap = true; rig.focus('earth', keep); }
    else if (f === 'sun' && rig.focusId === 'earth' && ui.frameSwap) { ui.frameSwap = false; rig.focus('sun', keep); }
    app.dirty = true;
  };
  A('frame.sun', 'Referencial do Sol', 'Sun reference frame', () => setFrame('sun'), { group: 'view', enabled: is3d, checked: () => app.state.frame === 'sun' });
  A('frame.earth', 'Referencial da Terra (movimento aparente)', 'Earth reference frame (apparent motion)', () => setFrame('earth'), { group: 'view', enabled: is3d, checked: () => app.state.frame === 'earth' });
  A('frame.toggle', 'Referencial da Terra (movimento aparente)', 'Earth reference frame (apparent motion)', () => setFrame(app.state.frame === 'earth' ? 'sun' : 'earth'), { group: 'view', keys: ['V'], enabled: is3d, checked: () => app.state.frame === 'earth', hidden: true });

  // layers
  for (const [key, label, k] of LAYERS) {
    A(`layer.${key}`, `Camada: ${label.pt}`, `Layer: ${label.en}`, () => { app.toggleSetting(key); announce(`${L(label)}: ${app.eff[key] ? T('ligado', 'on') : T('desligado', 'off')}`); }, { group: 'layers', keys: k ? [k] : undefined, checked: () => !!app.eff[key] });
  }
  A('layer.minimap', 'Minimapa', 'Minimap', () => app.toggleSetting('minimap'), { group: 'layers', checked: () => !!app.eff.minimap, enabled: is3d });
  A('layer.clearOverrides', 'Restaurar suas camadas', 'Restore your layers', () => app.clearOverrides(), { group: 'layers', enabled: () => Object.keys(app.overrides).length > 0 });

  // panels and app
  A('panel.nav', 'Navegador de corpos', 'Body navigator', () => ui.togglePanel('nav'), { group: 'app', keys: ['A'], checked: () => ui.panels.nav });
  A('panel.insp', 'Inspetor do corpo selecionado', 'Inspector of the selected body', () => ui.togglePanel('insp'), { group: 'app', keys: ['I'], checked: () => ui.panels.insp });
  A('app.palette', 'Buscar corpos e comandos…', 'Search bodies and commands…', () => openPalette(app, ui), { group: 'app', keys: ['Ctrl+K', '/'] });
  A('app.settings', 'Configurações…', 'Settings…', () => openSettings(app), { group: 'app', keys: ['S'] });
  A('app.help', 'Ajuda e atalhos…', 'Help and shortcuts…', () => openHelp(app), { group: 'app', keys: ['?', 'F1'] });
  A('app.lang', 'Mudar idioma (Português / English)', 'Switch language (Português / English)', () => { app.setSetting('lang', getLang() === 'pt' ? 'en' : 'pt'); announce(T('Idioma: Português.', 'Language: English.')); }, { group: 'app' });
  A('app.escape', 'Fechar ou limpar', 'Close or clear', () => {
    if (app.state.photo) { togglePhoto(app, ui, false); return; }
    if (app.state.measure || ui.measureOpen) { ui.closeMeasure(); return; }
    if (app.state.selected) { app.select(null); return; }
  }, { group: 'app', hidden: true });
  for (const p of ['cinematic', 'classroom', 'study', 'lowpower']) {
    const names = { cinematic: ['Cinematográfico', 'Cinematic'], classroom: ['Sala de aula', 'Classroom'], study: ['Estudo detalhado', 'Detailed Study'], lowpower: ['Baixo consumo', 'Low Power'] }[p];
    A(`preset.${p}`, `Predefinição: ${names[0]}`, `Preset: ${names[1]}`, () => { app.applyPreset(p); toast(T(`Predefinição aplicada: ${names[0]}.`, `Preset applied: ${names[1]}.`), { kind: 'ok', timeout: 3000 }); }, { group: 'app', checked: () => app.settings.preset === p });
  }

  // tools
  A('tool.measure', 'Medir distâncias', 'Measure distances', (from) => ui.toggleMeasure(from), { group: 'tools', keys: ['M'], checked: () => !!ui.measureOpen });
  A('tool.pulse', 'Enviar um pulso de luz a partir do Sol', 'Send a light pulse from the Sun', () => ui.startPulse(), { group: 'tools' });
  A('tool.compare', 'Comparar corpos…', 'Compare bodies…', (withId) => openCompare(app, withId), { group: 'tools', keys: ['C'] });
  A('tool.missions', 'Missões espaciais…', 'Space missions…', () => openMissions(app), { group: 'tools' });
  A('tool.journey', 'Jornada além de Netuno…', 'Journey beyond Neptune…', () => openJourney(app), { group: 'tools' });
  A('tool.collections', 'Coleções: favoritos, vistas, marcadores e diário…', 'Collections: favourites, viewpoints, bookmarks and journal…', () => openCollections(app), { group: 'tools' });
  A('tool.photo', 'Modo foto', 'Photo mode', () => togglePhoto(app, ui), { group: 'tools', keys: ['P'], checked: () => !!app.state.photo });
  A('tool.share', 'Compartilhar esta vista…', 'Share this view…', () => openShare(app), { group: 'tools' });
  A('tool.favorite', 'Favoritar ou desfavoritar o selecionado', 'Add or remove the selection from favourites', () => { const id = app.state.selected; if (!id) return; const on = app.toggleFavorite(id); announce(on ? T(`${nameOf(id)} adicionado aos favoritos.`, `${nameOf(id)} added to favourites.`) : T(`${nameOf(id)} removido dos favoritos.`, `${nameOf(id)} removed from favourites.`)); }, { group: 'tools', enabled: () => !!app.state.selected });

  // learn
  A('learn.tours', 'Tours guiados…', 'Guided tours…', () => openTours(app), { group: 'learn' });
  A('learn.activities', 'Atividades de aprendizagem…', 'Learning activities…', () => openActivities(app), { group: 'learn' });
  A('learn.labs', 'Laboratórios…', 'Laboratories…', () => openLabs(app), { group: 'learn' });
  A('lab.scale', 'Laboratório: modelo em escala', 'Laboratory: scale model', () => openLabs(app, 'scale'), { group: 'learn' });
  A('lab.seasons', 'Laboratório: estações do ano', 'Laboratory: seasons', () => openLabs(app, 'seasons'), { group: 'learn' });
  A('lab.moon', 'Laboratório: fases da Lua e eclipses', 'Laboratory: Moon phases and eclipses', () => openLabs(app, 'moon'), { group: 'learn' });
  A('lab.kepler', 'Laboratório: órbitas e gravidade', 'Laboratory: orbits and gravity', () => openLabs(app, 'kepler'), { group: 'learn' });
  A('learn.encyclopedia', 'Enciclopédia e glossário…', 'Encyclopedia and glossary…', () => openEncyclopedia(app, 'glossary'), { group: 'learn' });
  A('learn.about', 'Sobre este modelo…', 'About this model…', () => openEncyclopedia(app, 'about'), { group: 'learn' });

  // number keys: Sun, the eight planets, the Moon
  PLANET_KEYS.forEach((id, n) => {
    A(`go.${id}`, `Ir para ${app.name(id)}`, `Go to ${id}`, () => app.select(id, { focus: true }), { group: 'view', keys: [String(n)], hidden: true });
    actions.get(`go.${id}`).title = () => T(`Ir para ${nameOf(id)}`, `Go to ${nameOf(id)}`);
  });
}

