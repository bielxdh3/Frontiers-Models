// Time bar: the visible face of the single simulation clock. Pause, direction and speed are three
// separate controls; the date opens a UTC calendar; the scrubber spans the whole supported range.
import { h, clear, icon, iconButton, openDialog, openMenu, tabView, toast, announce, put } from '../app/dom.js';
import { T, L } from '../i18n.js';
import { TIME_RANGE, DAY_S, JULIAN_YEAR_D } from '../core/units.js';
import { RATE_PRESETS, rateFromSlider, sliderFromRate } from '../core/clock.js';
import { dateUTC, isoUTC, parseDateUTC, rateText, rateShort } from '../core/format.js';
import { EVENT_PRESETS, resolveEvent } from '../data/events.js';
import { LIMITS } from '../app/persist.js';
import { badge, extLink } from './common.js';

const STEP_MS = { hour: 3600e3, day: 86400e3, week: 7 * 86400e3, month: 30 * 86400e3, year: JULIAN_YEAR_D * 86400e3 };
const STEP_NAMES = { hour: { pt: '1 hora', en: '1 hour' }, day: { pt: '1 dia', en: '1 day' }, week: { pt: '1 semana', en: '1 week' }, month: { pt: '30 dias', en: '30 days' }, year: { pt: '1 ano', en: '1 year' } };
const PRESET_NAMES = {
  x1: { pt: '1× (tempo real)', en: '1× (real time)' }, x10: { pt: '10×', en: '10×' }, x100: { pt: '100×', en: '100×' }, x1000: { pt: '1.000×', en: '1,000×' },
  hour: { pt: '1 hora por segundo', en: '1 hour per second' }, day: { pt: '1 dia por segundo', en: '1 day per second' }, week: { pt: '1 semana por segundo', en: '1 week per second' },
  month: { pt: '1 mês (30 dias) por segundo', en: '1 month (30 days) per second' }, year: { pt: '1 ano por segundo', en: '1 year per second' },
};
export const stepMs = (app) => STEP_MS[app.settings.stepUnit] || STEP_MS.day;
const SPAN = TIME_RANGE.MAX_MS - TIME_RANGE.MIN_MS;

export function mountTimebar(app, ui) {
  const { clock, actions } = app;
  const el = h('footer', { class: 'timebar' });
  let dateText, rateOut, slider, scrub, playBtn, dirBtn, tierTag, scrubbing = false, lastDate = '', lastRate = -1;

  function render() {
    clear(el);
    el.setAttribute('aria-label', T('Controle do tempo', 'Time controls'));
    const abtn = (id, ic, extra = {}) => iconButton(ic, { label: actions.title(id), keys: actions.keyHint(id) || null, onclick: () => actions.run(id), ...extra });
    playBtn = abtn('time.toggle', 'play', { class: 'btn-primary tb-play' });
    dirBtn = abtn('time.reverse', 'reverse', { pressed: clock.direction < 0, class: 'tb-dir' });
    const unit = h('select', { class: 'select tb-unit tb-wide', 'aria-label': T('Tamanho do passo', 'Step size'), title: T('Tamanho do passo', 'Step size'), onchange: () => app.setSetting('stepUnit', unit.value) },
      Object.keys(STEP_MS).map((k) => h('option', { value: k, selected: app.settings.stepUnit === k || null }, L(STEP_NAMES[k]))));
    unit.value = app.settings.stepUnit;
    dateText = h('span', { class: 'tb-date-text' });
    tierTag = h('span', { class: 'tb-tier', hidden: true });
    const dateBtn = h('button', { type: 'button', class: 'btn tb-date', onclick: () => actions.run('time.calendar'), title: `${actions.title('time.calendar')} (${actions.keyHint('time.calendar')})` },
      icon('calendar', 16), dateText, tierTag, h('span', { class: 'sr-only', text: T(' — abrir o calendário', ' — open the calendar') }));
    rateOut = h('output', { class: 'tb-rate-out', for: 'tb-rate' });
    slider = h('input', {
      type: 'range', id: 'tb-rate', class: 'range tb-rate', min: 0, max: 1000, step: 1, 'aria-label': T('Velocidade do tempo', 'Speed of time'),
      oninput: () => clock.setRate(snapRate(rateFromSlider(Number(slider.value) / 1000))),
    });
    const presets = iconButton('down', { label: T('Velocidades predefinidas', 'Speed presets'), class: 'btn-ghost tb-presets', size: 15, onclick: () => openMenu(presets, RATE_PRESETS.map((p) => ({
      label: L(PRESET_NAMES[p.id]), checked: Math.abs(clock.rate - p.rate) < 1e-6, run: () => { clock.setRate(p.rate); announce(`${T('Velocidade', 'Speed')}: ${rateText(clock.rate)}`); },
    })), { label: T('Velocidades predefinidas', 'Speed presets') }) });
    presets.setAttribute('aria-haspopup', 'menu'); presets.setAttribute('aria-expanded', 'false');
    const more = iconButton('menu', { label: T('Mais controles de tempo', 'More time controls'), class: 'tb-more', onclick: () => openMenu(more, [
      { label: actions.title('time.now'), keys: actions.keyHint('time.now'), run: () => actions.run('time.now') },
      { label: actions.title('time.events'), keys: actions.keyHint('time.events'), run: () => actions.run('time.events') },
      { label: actions.title('time.bookmark'), run: () => actions.run('time.bookmark') },
      { label: actions.title('time.bookmarks'), run: () => actions.run('time.bookmarks') },
      { separator: true },
      { heading: T('Tamanho do passo', 'Step size') },
      ...Object.keys(STEP_MS).map((k) => ({ label: L(STEP_NAMES[k]), checked: app.settings.stepUnit === k, run: () => app.setSetting('stepUnit', k) })),
      { separator: true },
      { label: actions.title('time.reset'), keys: actions.keyHint('time.reset'), run: () => actions.run('time.reset') },
    ], { label: T('Mais controles de tempo', 'More time controls') }) });
    more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false');
    const text = (id, ic, label) => h('button', { type: 'button', class: 'btn tb-wide', onclick: () => actions.run(id), title: actions.keyHint(id) ? `${actions.title(id)} (${actions.keyHint(id)})` : actions.title(id) }, icon(ic, 16), h('span', { text: label }));

    scrub = h('input', {
      type: 'range', class: 'range tb-scrub', min: 0, max: 1, step: 'any', 'aria-label': T('Linha do tempo, de 1600 a 3000', 'Timeline, from 1600 to 3000'),
      oninput: () => { scrubbing = true; app.jumpTo(TIME_RANGE.MIN_MS + Number(scrub.value) * SPAN, 'scrub'); },
      onchange: () => { scrubbing = false; announce(dateUTC(clock.simMs)); },
      onpointerup: () => { scrubbing = false; }, onblur: () => { scrubbing = false; },
      onkeydown: (e) => {
        const yr = STEP_MS.year, map = { ArrowLeft: -yr, ArrowDown: -yr, ArrowRight: yr, ArrowUp: yr, PageDown: -10 * yr, PageUp: 10 * yr };
        let target = null;
        if (map[e.key]) target = clock.simMs + map[e.key];
        else if (e.key === 'Home') target = TIME_RANGE.MIN_MS; else if (e.key === 'End') target = TIME_RANGE.MAX_MS;
        if (target === null) return;
        e.preventDefault(); e.stopPropagation(); app.jumpTo(target, 'scrub'); announce(dateUTC(clock.simMs, { time: false }));
      },
    });
    const p0 = ((TIME_RANGE.PRIMARY_MIN_MS - TIME_RANGE.MIN_MS) / SPAN) * 100, p1 = ((TIME_RANGE.PRIMARY_MAX_MS - TIME_RANGE.MIN_MS) / SPAN) * 100;
    const track = h('div', { class: 'tb-track', title: T('Faixa clara: 1800–2050, onde as órbitas dos planetas são mais precisas', 'Bright band: 1800–2050, where planetary orbits are most accurate') }, scrub,
      h('div', { class: 'tb-ticks', 'aria-hidden': 'true' }, h('span', { style: { left: '0%' }, text: '1600' }), h('span', { style: { left: `${p0}%` }, text: '1800' }), h('span', { style: { left: `${p1}%` }, text: '2050' }), h('span', { style: { left: '100%' }, text: '3000' })));
    track.style.setProperty('--p0', `${p0}%`); track.style.setProperty('--p1', `${p1}%`);

    put(el, 
      h('div', { class: 'tb-row' },
        h('div', { class: 'tb-group', role: 'group', 'aria-label': T('Reprodução', 'Playback') }, playBtn, dirBtn, abtn('time.stepBack', 'stepBack'), unit, abtn('time.stepFwd', 'stepFwd')),
        dateBtn,
        h('div', { class: 'tb-group tb-speed', role: 'group', 'aria-label': T('Velocidade', 'Speed') }, h('label', { class: 'tb-speed-label', for: 'tb-rate', text: T('Velocidade', 'Speed') }), slider, rateOut, presets),
        h('div', { class: 'tb-group tb-actions' }, text('time.now', 'clock', T('Agora', 'Now')), text('time.events', 'sparkle', T('Eventos', 'Events')), text('time.bookmark', 'pin', T('Marcar', 'Bookmark')), text('time.reset', 'reset', T('Reiniciar', 'Reset')), more)),
      track);
    lastDate = ''; lastRate = -1;
    sync(true);
  }
  // the slider snaps to a preset when it lands very close to one, so "exactly 1 day/s" is reachable by dragging
  function snapRate(r) { for (const p of RATE_PRESETS) if (Math.abs(Math.log(r / p.rate)) < 0.035) return p.rate; return r; }

  function sync(force = false) {
    const playing = clock.playing, back = clock.direction < 0;
    if (force || playBtn._p !== playing) {
      playBtn._p = playing;
      const label = playing ? T('Pausar o tempo', 'Pause time') : T('Reproduzir o tempo', 'Play time');
      playBtn.setAttribute('aria-label', label); playBtn.title = `${label} (${actions.keyHint('time.toggle')})`;
      playBtn.replaceChildren(icon(playing ? 'pause' : 'play', 20, !playing));
      el.classList.toggle('is-paused', !playing);
    }
    if (force || dirBtn._b !== back) {
      dirBtn._b = back; dirBtn.setAttribute('aria-pressed', String(back));
      const label = back ? T('Sentido: para trás. Ativar para voltar a avançar', 'Direction: backwards. Activate to go forwards again') : T('Sentido: para a frente. Ativar para inverter', 'Direction: forwards. Activate to reverse');
      dirBtn.setAttribute('aria-label', label); dirBtn.title = `${label} (${actions.keyHint('time.reverse')})`;
      dirBtn.replaceChildren(icon(back ? 'reverse' : 'forward', 18));
    }
    if (force || lastRate !== clock.rate) {
      lastRate = clock.rate;
      if (document.activeElement !== slider || force) slider.value = String(Math.round(sliderFromRate(clock.rate) * 1000));
      slider.setAttribute('aria-valuetext', rateText(clock.rate));
      rateOut.textContent = rateShort(clock.rate); rateOut.title = rateText(clock.rate);
    }
    const txt = dateUTC(clock.simMs, { seconds: clock.rate < 3600 });
    if (txt !== lastDate) { lastDate = txt; dateText.textContent = txt; scrub.setAttribute('aria-valuetext', txt); }
    if (!scrubbing) scrub.value = String((clock.simMs - TIME_RANGE.MIN_MS) / SPAN);
    const ext = clock.tier === 'extended';
    if (tierTag._e !== ext) { tierTag._e = ext; tierTag.hidden = !ext; tierTag.textContent = T('menos preciso', 'less accurate'); }
  }
  render();
  app.on('tick', () => sync());
  app.on('clock', () => sync());
  app.on('lang', render);
  app.on('settings', (s) => { if (s.key === 'stepUnit' || s.key === '*') render(); });
  return { el };
}

// ---------------------------------------------------------------------------------------------
// Calendar, events and bookmarks
// ---------------------------------------------------------------------------------------------
const ECLIPSE = { total: { pt: 'total', en: 'total' }, partial: { pt: 'parcial', en: 'partial' }, penumbral: { pt: 'penumbral', en: 'penumbral' }, annular: { pt: 'anular', en: 'annular' } };
const SEASON = { march: { pt: 'de março', en: 'March' }, september: { pt: 'de setembro', en: 'September' }, june: { pt: 'de junho', en: 'June' }, december: { pt: 'de dezembro', en: 'December' } };

export function openTimeDialog(app, initial = 'date') {
  const { clock } = app;
  const d = openDialog({ title: T('Tempo da simulação', 'Simulation time'), className: 'dialog-time' });

  function datePanel(p) {
    const iso = isoUTC(clock.simMs);
    const err = h('p', { class: 'field-error', role: 'alert', id: 'td-err' });
    const date = h('input', { type: 'date', class: 'input', id: 'td-date', value: iso.slice(0, 10), min: '1600-01-01', max: '3000-01-01', required: true, 'aria-describedby': 'td-help td-err' });
    const time = h('input', { type: 'time', class: 'input', id: 'td-time', value: iso.slice(11, 16), step: 60, 'aria-describedby': 'td-help' });
    const go = () => {
      const ms = parseDateUTC(date.value, time.value || '00:00');
      let msg = '';
      if (ms === null) msg = T('Data ou hora inválida. Preencha o dia, o mês e o ano (por exemplo, 20/07/1969).', 'Invalid date or time. Fill in the day, month and year (for example, 1969-07-20).');
      else if (ms < TIME_RANGE.MIN_MS || ms > TIME_RANGE.MAX_MS) msg = T('Fora do intervalo suportado: escolha uma data entre 1º de janeiro de 1600 e 1º de janeiro de 3000.', 'Outside the supported range: choose a date between 1 January 1600 and 1 January 3000.');
      err.textContent = msg; date.setAttribute('aria-invalid', String(!!msg));
      if (msg) { date.focus(); return; }
      app.jumpTo(ms, 'calendar'); d.close();
      toast(T(`Relógio ajustado para ${dateUTC(ms)}.`, `Clock set to ${dateUTC(ms)}.`), { kind: 'ok', timeout: 3200 });
    };
    const set = (ms) => { const s = isoUTC(ms); date.value = s.slice(0, 10); time.value = s.slice(11, 16); err.textContent = ''; date.removeAttribute('aria-invalid'); };
    put(p, h('form', { class: 'form', novalidate: true, onsubmit: (e) => { e.preventDefault(); go(); } },
      h('div', { class: 'form-grid' },
        h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'td-date', text: T('Data (UTC)', 'Date (UTC)') }), date),
        h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'td-time', text: T('Hora (UTC)', 'Time (UTC)') }), time)),
      err,
      h('p', { class: 'hint', id: 'td-help', text: T('O relógio usa Tempo Universal Coordenado (UTC), e não o fuso do seu dispositivo. Intervalo suportado: 1600 a 3000. As órbitas dos planetas são mais precisas entre 1800 e 2050.', 'The clock uses Coordinated Universal Time (UTC), not your device\'s time zone. Supported range: 1600 to 3000. Planetary orbits are most accurate between 1800 and 2050.') }),
      h('div', { class: 'btn-row' },
        h('button', { type: 'button', class: 'btn btn-small', onclick: () => set(Date.now()) }, T('Preencher com agora', 'Fill with now')),
        h('button', { type: 'button', class: 'btn btn-small', onclick: () => set(TIME_RANGE.DEFAULT_MS) }, T('Data inicial da simulação', 'Simulation start date')),
        h('button', { type: 'button', class: 'btn btn-small', onclick: () => set(clock.simMs) }, T('Data atual da simulação', 'Current simulation date'))),
      h('div', { class: 'btn-row btn-row-end' }, h('button', { type: 'submit', class: 'btn btn-primary' }, T('Ir para esta data', 'Go to this date')))));
  }

  function eventsPanel(p) {
    const status = h('p', { class: 'field-error', role: 'status' });
    const jump = (preset, dir) => {
      const r = resolveEvent(preset, clock.simMs, dir);
      if (!r) { status.textContent = T(`Nenhum “${L(preset.title)}” encontrado nessa direção dentro do intervalo suportado.`, `No “${L(preset.title)}” found in that direction inside the supported range.`); return; }
      clock.pause('event'); app.jumpTo(r.ms, 'event');
      if (preset.focus) app.select(preset.focus, { focus: true, system: preset.system });
      let what = L(preset.title);
      if (r.eclipse) what += ` ${L(ECLIPSE[r.eclipse])}`;
      if (r.season) what += ` ${L(SEASON[r.season])}`;
      d.close();
      const model = preset.kind === 'model' || preset.kind === 'schematic';
      toast(`${what}: ${dateUTC(r.ms)}. ${model ? T('Instante calculado por este modelo aproximado; o tempo foi pausado.', 'Instant computed by this approximate model; time has been paused.') : T('O tempo foi pausado.', 'Time has been paused.')}`,
        { kind: 'ok', timeout: 9000, action: preset.relative && app.state.scale !== 'relative' && app.state.mode === '3d' ? { label: T('Ver em escala relativa', 'View at relative scale'), run: () => app.setScale('relative') } : null });
    };
    put(p, h('p', { class: 'hint', text: T('Os eventos “calculados pelo modelo” são procurados neste modelo aproximado a partir da data atual da simulação. Fases podem diferir das efemérides oficiais em algumas horas, e um eclipse do modelo pode não coincidir com um eclipse real.', 'Events “computed by the model” are searched in this approximate model starting from the current simulation date. Phases may differ from official ephemerides by a few hours, and a model eclipse may not coincide with a real one.') }), status);
    const list = h('ul', { class: 'event-list' });
    for (const preset of EVENT_PRESETS) {
      const searched = preset.kind === 'model' || preset.kind === 'schematic';
      put(list, h('li', { class: 'event-row' },
        h('div', { class: 'event-info' }, h('strong', { text: L(preset.title) }), badge(preset.kind), preset.url ? extLink(preset.url, T('fonte', 'source')) : null),
        h('div', { class: 'event-btns' }, searched
          ? [h('button', { type: 'button', class: 'btn btn-small', 'aria-label': T(`${L(preset.title)}: anterior`, `${L(preset.title)}: previous`), onclick: () => jump(preset, -1) }, icon('left', 14), T('Anterior', 'Previous')),
            h('button', { type: 'button', class: 'btn btn-small', 'aria-label': T(`${L(preset.title)}: próximo`, `${L(preset.title)}: next`), onclick: () => jump(preset, 1) }, T('Próximo', 'Next'), icon('right', 14))]
          : h('button', { type: 'button', class: 'btn btn-small', 'aria-label': T(`Ir para: ${L(preset.title)}`, `Go to: ${L(preset.title)}`), onclick: () => jump(preset, 1) }, T('Ir para a data', 'Go to date')))));
    }
    put(p, list);
  }

  function bookmarksPanel(p) {
    const name = h('input', { type: 'text', class: 'input', id: 'bm-name', maxlength: LIMITS.name, placeholder: dateUTC(clock.simMs), autocomplete: 'off' });
    const list = h('div');
    const draw = () => {
      clear(list);
      const items = app.data.bookmarks;
      if (!items.length) { put(list, h('div', { class: 'empty' }, icon('pin', 26), h('p', { text: T('Nenhum marcador ainda.', 'No bookmarks yet.') }), h('p', { class: 'hint', text: T('Salve o instante atual para voltar a ele depois. Os marcadores ficam apenas neste navegador.', 'Save the current instant to come back to it later. Bookmarks stay in this browser only.') }))); return; }
      put(list, h('ul', { class: 'item-list' }, items.map((bm) => h('li', { class: 'item-row' },
        h('div', { class: 'item-info' }, h('strong', { text: bm.name }), h('small', { class: 'hint', text: dateUTC(bm.simMs) })),
        h('div', { class: 'item-btns' },
          h('button', { type: 'button', class: 'btn btn-small', 'aria-label': T(`Ir para ${bm.name}`, `Go to ${bm.name}`), onclick: () => { app.jumpTo(bm.simMs, 'bookmark'); d.close(); toast(T(`Relógio em ${dateUTC(bm.simMs)}.`, `Clock at ${dateUTC(bm.simMs)}.`), { kind: 'ok', timeout: 3000 }); } }, T('Ir', 'Go')),
          iconButton('trash', { label: T(`Excluir ${bm.name}`, `Delete ${bm.name}`), class: 'btn-ghost', size: 16, onclick: () => { const r = app.removeItem('bookmarks', bm.id); draw(); if (r) toast(T(`Marcador “${bm.name}” excluído.`, `Bookmark “${bm.name}” deleted.`), { action: { label: T('Desfazer', 'Undo'), run: () => { app.restoreItem('bookmarks', r.item, r.index); if (list.isConnected) draw(); } } }); } }))))));
    };
    put(p, h('form', { class: 'form form-inline', onsubmit: (e) => { e.preventDefault(); const bm = app.addBookmark(name.value); if (!bm) { toast(T(`Limite de ${LIMITS.bookmarks} marcadores atingido. Exclua algum para salvar outro.`, `Limit of ${LIMITS.bookmarks} bookmarks reached. Delete one to save another.`), { kind: 'warn' }); return; } name.value = ''; draw(); announce(T(`Marcador salvo: ${bm.name}.`, `Bookmark saved: ${bm.name}.`)); } },
      h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'bm-name', text: T('Nome do marcador (opcional)', 'Bookmark name (optional)') }), name),
      h('button', { type: 'submit', class: 'btn btn-primary' }, icon('pin', 16), T('Salvar instante atual', 'Save current instant'))), list);
    draw();
  }

  const tv = tabView([
    { id: 'date', label: T('Data', 'Date'), render: datePanel },
    { id: 'events', label: T('Eventos', 'Events'), render: eventsPanel },
    { id: 'bookmarks', label: T('Marcadores', 'Bookmarks'), render: bookmarksPanel },
  ], { initial, label: T('Tempo da simulação', 'Simulation time') });
  put(d.body, tv.el);
  return d;
}
