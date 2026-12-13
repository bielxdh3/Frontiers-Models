// Learning features: guided tours, activities with live completion checks, the encyclopedia
// (glossary, "About this model", sources), the missions layer and the journey beyond Neptune.
import { h, clear, icon, iconButton, openDialog, confirmDialog, tabView, toast, announce, keepFocus, put } from '../app/dom.js';
import { T, L, getLang } from '../i18n.js';
import { BODY, SOURCES } from '../data/catalog.js';
import { fold } from '../data/texts.js';
import { DATA_CHECKED } from '../data/elements.js';
import { TOURS } from '../data/tours.js';
import { ACTIVITIES } from '../data/activities.js';
import { GLOSSARY, ABOUT_MODEL } from '../data/glossary.js';
import { MISSIONS, MISSIONS_CHECKED, missionEventMs, JOURNEY_STOPS, JOURNEY_SPEED_KMS } from '../data/missions.js';
import { AU_KM, C_KMS, JULIAN_YEAR_S } from '../core/units.js';
import { dateUTC, fixed, sig, km, lightTime, years } from '../core/format.js';
import { nameOf, bodyChip, badge, extLink, sourceItem } from './common.js';

const STICKY = ['scale', 'frame', 'rate', 'play', 'dir', 'trail', 'measure'];
const CAMERA = ['focus', 'zoom', 'system', 'az', 'el', 'preset', 'fitAu'];
let player = null;       // set by mountTourCard

// ---------------------------------------------------------------------------------------------
// Tour and activity card (non-modal, lives in the HUD so the scene stays usable)
// ---------------------------------------------------------------------------------------------
export function mountTourCard(app, ui) {
  let card = null, actCard = null, spoken = false;
  const speech = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const hush = () => { if (speech && spoken) { try { window.speechSynthesis.cancel(); } catch { /* ignore */ } spoken = false; } };
  function speak(text) {
    hush();
    if (!speech || !app.settings.narration) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = getLang() === 'pt' ? 'pt-BR' : 'en-US'; u.rate = 1;
      const voice = window.speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(getLang()));
      if (voice) u.voice = voice;
      window.speechSynthesis.speak(u); spoken = true;
    } catch { /* narration is optional */ }
  }

  /** Scene for step i: sticky settings accumulate from the first step, the camera comes from step i alone. */
  function sceneFor(tour, i) {
    const scene = { layers: {} };
    for (let k = 0; k <= i; k++) {
      const s = tour.steps[k];
      for (const key of STICKY) if (key in s) scene[key] = s[key];
      if (s.layers) Object.assign(scene.layers, s.layers);
    }
    const s = tour.steps[i];
    for (const key of CAMERA) if (key in s) scene[key] = s[key];
    if ('select' in s) scene.select = s.select;
    if (s.time) scene.time = s.time;
    scene.pulse = !!s.pulse;
    if (!('measure' in scene)) scene.measure = null;
    if (!('trail' in scene)) scene.trail = null;
    return scene;
  }
  function start(id, step = 0) {
    const tour = TOURS.find((t) => t.id === id); if (!tour) return;
    if (app.state.tour) end(false, true);
    endActivity(true);
    app.state.tour = { id, step: -1, snapshot: { rate: app.clock.rate, direction: app.clock.direction, playing: app.clock.playing, scale: app.state.scale, frame: app.state.frame } };
    card = h('section', { class: 'hud-card tour-card', 'aria-label': T(`Tour guiado: ${L(tour.title)}`, `Guided tour: ${L(tour.title)}`) });
    ui.cards.prepend(card);
    go(Math.min(Math.max(0, step), tour.steps.length - 1), true);
    const next = card.querySelector('.btn-primary'); if (next) next.focus({ preventScroll: true });
    announce(T(`Tour iniciado: ${L(tour.title)}.`, `Tour started: ${L(tour.title)}.`));
  }
  function go(i, first = false) {
    const st = app.state.tour; if (!st) return;
    const tour = TOURS.find((t) => t.id === st.id);
    if (i < 0 || i >= tour.steps.length) return;
    st.step = i;
    app.stopPulse(true);
    app.overrides = {};
    app.applyStep(sceneFor(tour, i));
    st.view = viewTargets();                 // what the stop looks like, for "return to this stop's view"
    app.setProgress('tours', tour.id, { step: i, done: !!(app.data.progress.tours[tour.id] && app.data.progress.tours[tour.id].done) || i === tour.steps.length - 1 });
    if (first) draw(); else keepFocus(card, draw);
    const s = tour.steps[i];
    speak(`${L(s.title)}. ${L(s.text)}`);
  }
  const viewTargets = () => (app.state.mode === '3d' && app.rig ? { az: app.rig.tAz, el: app.rig.tEl } : null);
  /** After the visitor looked around on their own: put the camera, time and layers of the current stop back (no re-narration). */
  function resume() {
    const st = app.state.tour; if (!st) return;
    const tour = TOURS.find((t) => t.id === st.id);
    app.stopPulse(true);
    app.overrides = {};
    app.applyStep(sceneFor(tour, st.step));
    const v = st.view, rig = app.rig;
    if (v && rig && app.state.mode === '3d') {   // a stop that names no orientation keeps the one it was first shown with
      const turn = 2 * Math.PI;
      rig.tAz = v.az + Math.round((rig.az - v.az) / turn) * turn; rig.tEl = v.el; rig.moved = true; app.dirty = true;
    }
    announce(T(`Vista da parada ${st.step + 1} restaurada.`, `View of stop ${st.step + 1} restored.`));
  }
  function end(completed = false, silent = false) {
    const st = app.state.tour; if (!st) return;
    hush();
    const snap = st.snapshot;
    app.state.tour = null;
    app.stopPulse(true); app.state.trail = null; app.setMeasure(null, null);
    app.overrides = {}; app.applySettings(); app.emit('settings', { key: '*' });
    app.clock.setRate(snap.rate); app.clock.setDirection(snap.direction);
    if (snap.playing) app.clock.resume(); else app.clock.pause('tour');
    app.setFrame(snap.frame); app.setScale(snap.scale);
    if (card) { card.remove(); card = null; }
    if (!silent) toast(completed ? T('Tour concluído. Suas camadas, a escala e a velocidade do tempo foram restauradas.', 'Tour complete. Your layers, scale and time speed have been restored.') : T('Tour encerrado. Suas camadas, a escala e a velocidade do tempo foram restauradas.', 'Tour ended. Your layers, scale and time speed have been restored.'), { kind: completed ? 'ok' : 'info', timeout: 5200 });
  }
  function draw() {
    const st = app.state.tour; if (!st || !card) return;
    const tour = TOURS.find((t) => t.id === st.id), s = tour.steps[st.step], n = tour.steps.length, last = st.step === n - 1;
    clear(card);
    const narr = iconButton('speaker', { label: speech ? T('Narração em voz alta', 'Read aloud') : T('Narração indisponível neste navegador', 'Narration is not available in this browser'), pressed: speech && !!app.settings.narration, class: 'btn-ghost', size: 16, disabled: !speech,
      onclick: () => { app.setSetting('narration', !app.settings.narration); if (app.settings.narration) speak(`${L(s.title)}. ${L(s.text)}`); else hush(); keepFocus(card, draw); } });
    put(card, 
      h('header', { class: 'card-head' }, icon('route', 16), h('h2', { class: 'card-title' }, L(tour.title), h('span', { class: 'card-step', text: ` · ${st.step + 1} / ${n}` })), narr,
        iconButton('close', { label: T('Encerrar o tour', 'End the tour'), class: 'btn-ghost', size: 16, onclick: () => end(false) })),
      h('div', { class: 'tour-progress', role: 'progressbar', 'aria-valuemin': '1', 'aria-valuemax': String(n), 'aria-valuenow': String(st.step + 1), 'aria-label': T('Progresso do tour', 'Tour progress') }, h('span', { style: { width: `${((st.step + 1) / n) * 100}%` } })),
      h('div', { class: 'tour-body', 'aria-live': 'polite' }, h('h3', { class: 'tour-title', text: L(s.title) }), h('p', { class: 'tour-text', text: L(s.text) })),
      s.link ? h('button', { type: 'button', class: 'btn btn-small tour-link', onclick: () => app.actions.run(s.link.action) }, icon('flask', 14), L(s.link.label)) : null,
      h('footer', { class: 'card-foot' },
        h('button', { type: 'button', class: 'btn btn-small', disabled: st.step === 0 || null, onclick: () => go(st.step - 1) }, icon('left', 14), T('Anterior', 'Previous')),
        iconButton('target', { label: T('Voltar à vista desta parada', 'Return to this stop\'s view'), class: 'btn-small tour-resume', size: 15, onclick: resume }),
        h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => (last ? end(true) : go(st.step + 1)) }, last ? T('Concluir', 'Finish') : T('Próximo', 'Next'), last ? icon('check', 14) : icon('right', 14))));
  }

  // activities
  function startActivity(id) {
    const act = ACTIVITIES.find((a) => a.id === id); if (!act) return;
    if (app.state.tour) end(false, true);
    endActivity(true);
    app.state.activity = { id, done: false };
    if (act.setup) app.applyStep(act.setup);
    actCard = h('section', { class: 'hud-card tour-card activity-card', tabindex: '-1', 'aria-label': T(`Atividade: ${L(act.title)}`, `Activity: ${L(act.title)}`) });
    ui.cards.prepend(actCard);
    drawActivity();
    actCard.focus({ preventScroll: true });
    announce(T(`Atividade iniciada: ${L(act.title)}. ${L(act.goal)}`, `Activity started: ${L(act.title)}. ${L(act.goal)}`));
  }
  function endActivity(silent = false) {
    if (!app.state.activity) return;
    app.state.activity = null; app.state.trail = null;
    app.overrides = {}; app.applySettings(); app.emit('settings', { key: '*' });      // also refreshes the trail list
    if (actCard) { actCard.remove(); actCard = null; }
    if (!silent) announce(T('Atividade fechada.', 'Activity closed.'));
  }
  function drawActivity() {
    const st = app.state.activity; if (!st || !actCard) return;
    const act = ACTIVITIES.find((a) => a.id === st.id);
    clear(actCard);
    actCard.classList.toggle('is-done', st.done);
    put(actCard, 
      h('header', { class: 'card-head' }, icon(st.done ? 'check' : 'flask', 16), h('h2', { class: 'card-title', text: L(act.title) }), iconButton('close', { label: T('Fechar a atividade', 'Close the activity'), class: 'btn-ghost', size: 16, onclick: () => endActivity() })),
      h('div', { class: 'tour-body' },
        h('p', { class: 'tour-text', text: L(act.goal) }),
        st.done
          ? h('div', { class: 'act-done', role: 'status' }, h('strong', { text: T('Concluída!', 'Completed!') }), h('p', { text: L(act.explain) }))
          : [h('p', { class: 'act-status', role: 'status' }, h('span', { class: 'pulse-dot', 'aria-hidden': 'true' }), T('Em andamento: o observatório reconhece sozinho quando você conseguir.', 'In progress: the observatory notices by itself when you succeed.')),
            h('details', { class: 'act-hint' }, h('summary', { text: T('Preciso de uma dica', 'I need a hint') }), h('p', { text: L(act.hint) }))]),
      h('footer', { class: 'card-foot' },
        act.setup && !st.done ? h('button', { type: 'button', class: 'btn btn-small', onclick: () => app.applyStep(act.setup) }, icon('reset', 14), T('Preparar a cena de novo', 'Set up the scene again')) : h('span'),
        h('button', { type: 'button', class: `btn btn-small ${st.done ? 'btn-primary' : ''}`, onclick: () => { endActivity(true); openActivities(app); } }, icon('list', 14), T('Outras atividades', 'Other activities'))));
  }
  let lastCheck = 0;
  app.on('tick', (now) => {
    const st = app.state.activity;
    if (!st || st.done || now - lastCheck < 300) return;
    lastCheck = now;
    const act = ACTIVITIES.find((a) => a.id === st.id);
    let ok = false;
    try { ok = !!act.check(app.activityContext()); } catch (err) { console.error(err); }
    if (!ok) return;
    st.done = true;
    app.setProgress('activities', act.id, { done: true, at: Date.now() });
    keepFocus(actCard, drawActivity);
    toast(T(`Atividade concluída: ${L(act.title)}.`, `Activity completed: ${L(act.title)}.`), { kind: 'ok', timeout: 6000 });
  });
  app.on('lang', () => { if (card) keepFocus(card, draw); if (actCard) keepFocus(actCard, drawActivity); });
  player = { start, end, go, resume, startActivity, endActivity };
  ui.tour = player;
}

// ---------------------------------------------------------------------------------------------
export function openTours(app) {
  const d = openDialog({ title: T('Tours guiados', 'Guided tours'), className: 'dialog-tours', wide: true });
  put(d.body, h('p', { class: 'hint', text: T('Um tour move a câmera, ajusta o tempo e explica o que você vê. Você continua no controle: pode girar a vista, pausar e sair quando quiser. Ao sair, suas camadas e a velocidade do tempo voltam ao que eram.', 'A tour moves the camera, adjusts time and explains what you see. You stay in control: rotate the view, pause, and leave whenever you like. On exit, your layers and time speed return to what they were.') }),
    h('ul', { class: 'card-grid' }, TOURS.map((t) => {
      const pr = app.data.progress.tours[t.id], n = t.steps.length, resume = pr && !pr.done && pr.step > 0 && pr.step < n - 1;
      return h('li', { class: 'tile' }, h('h3', { class: 'tile-title' }, L(t.title), pr && pr.done ? h('span', { class: 'badge badge-ok' }, icon('check', 12), T('concluído', 'completed')) : null),
        h('p', { text: L(t.summary) }), h('p', { class: 'hint', text: T(`${n} paradas · cerca de ${t.minutes} min`, `${n} stops · about ${t.minutes} min`) }),
        h('div', { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn btn-primary btn-small', 'aria-label': T(`Começar o tour ${L(t.title)}`, `Start the tour ${L(t.title)}`), onclick: () => { d.close(); player.start(t.id, 0); } }, icon('play', 14, true), pr && pr.done ? T('Fazer de novo', 'Take it again') : T('Começar', 'Start')),
          resume ? h('button', { type: 'button', class: 'btn btn-small', 'aria-label': T(`Continuar o tour ${L(t.title)} da parada ${pr.step + 1}`, `Resume the tour ${L(t.title)} at stop ${pr.step + 1}`), onclick: () => { d.close(); player.start(t.id, pr.step); } }, T(`Continuar (parada ${pr.step + 1})`, `Resume (stop ${pr.step + 1})`)) : null));
    })));
  return d;
}

const LEVELS = { 1: { pt: 'Iniciante', en: 'Beginner' }, 2: { pt: 'Intermediário', en: 'Intermediate' }, 3: { pt: 'Avançado', en: 'Advanced' } };
export function openActivities(app) {
  const d = openDialog({ title: T('Atividades de aprendizagem', 'Learning activities'), className: 'dialog-activities', wide: true });
  const host = h('div');
  const draw = () => {
    clear(host);
    const prog = app.data.progress.activities, done = ACTIVITIES.filter((a) => prog[a.id] && prog[a.id].done).length;
    put(host, h('div', { class: 'act-summary' }, h('strong', { text: T(`${done} de ${ACTIVITIES.length} concluídas`, `${done} of ${ACTIVITIES.length} completed`) }),
      h('div', { class: 'tour-progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(ACTIVITIES.length), 'aria-valuenow': String(done), 'aria-label': T('Atividades concluídas', 'Activities completed') }, h('span', { style: { width: `${(done / ACTIVITIES.length) * 100}%` } }))),
    h('p', { class: 'hint', text: T('Cada atividade tem um objetivo que o observatório verifica sozinho, a partir do que você fizer na cena, nas ferramentas e nos laboratórios.', 'Each activity has a goal that the observatory checks by itself, from what you do in the scene, the tools and the laboratories.') }));
    for (const level of [1, 2, 3]) {
      put(host, h('h3', { class: 'sec-title', text: L(LEVELS[level]) }), h('ul', { class: 'item-list' }, ACTIVITIES.filter((a) => a.level === level).map((a) => {
        const ok = prog[a.id] && prog[a.id].done;
        return h('li', { class: `item-row ${ok ? 'is-done' : ''}` }, h('span', { class: 'act-mark', 'aria-hidden': 'true' }, ok ? icon('check', 16) : null),
          h('div', { class: 'item-info' }, h('strong', null, L(a.title), ok ? h('span', { class: 'sr-only', text: T(' (concluída)', ' (completed)') }) : null), h('small', { class: 'hint', text: L(a.goal) })),
          h('div', { class: 'item-btns' }, h('button', { type: 'button', class: `btn btn-small ${ok ? '' : 'btn-primary'}`, 'aria-label': `${ok ? T('Refazer', 'Redo') : T('Começar', 'Start')}: ${L(a.title)}`, onclick: () => { d.close(); player.startActivity(a.id); } }, ok ? T('Refazer', 'Redo') : T('Começar', 'Start'))));
      })));
    }
    if (done) put(host, h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn btn-small', onclick: async () => {
      if (!await confirmDialog({ title: T('Zerar o progresso das atividades?', 'Clear activity progress?'), message: T('As marcas de conclusão serão apagadas. Suas coleções e configurações não mudam.', 'Completion marks will be erased. Your collections and settings do not change.'), confirmLabel: T('Zerar', 'Clear') })) return;
      for (const k of Object.keys(app.data.progress.activities)) delete app.data.progress.activities[k];
      app.save(); app.emit('progress', { kind: 'activities' }); draw();
    } }, T('Zerar progresso', 'Clear progress'))));
  };
  put(d.body, host); draw();
  return d;
}

// ---------------------------------------------------------------------------------------------
export function openEncyclopedia(app, initial = 'glossary', termId = null) {
  const d = openDialog({ title: T('Enciclopédia', 'Encyclopedia'), className: 'dialog-ency', wide: true });
  function glossary(p) {
    const list = h('div', { class: 'gloss-list' }), status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
    const input = h('input', { type: 'search', class: 'input', id: 'gl-filter', autocomplete: 'off', placeholder: T('Filtrar termos…', 'Filter terms…'), oninput: () => draw() });
    const draw = () => {
      clear(list);
      const q = fold(input.value);
      const items = GLOSSARY.filter((g) => !q || fold(L(g.term)).includes(q) || fold(L(g.def)).includes(q));
      status.textContent = q ? T(`${items.length} termo(s)`, `${items.length} term(s)`) : '';
      if (!items.length) { put(list, h('div', { class: 'empty' }, h('p', { text: T(`Nenhum termo contém “${input.value.trim()}”.`, `No term contains “${input.value.trim()}”.`) }))); return; }
      for (const g of items) {
        put(list, h('article', { class: 'gloss', id: `gl-${g.id}` }, h('h3', { class: 'gloss-term', tabindex: '-1', text: L(g.term) }), h('p', { text: L(g.def) }),
          g.try ? h('button', { type: 'button', class: 'btn btn-small', onclick: () => { d.close(); if (g.try.action) app.actions.run(g.try.action); else app.applyStep(g.try.scene); } }, icon('eye', 14), L(g.try.label)) : null));
      }
    };
    put(p, h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'gl-filter', text: T('Glossário: 20 termos essenciais', 'Glossary: 20 essential terms') }), input), status, list);
    draw();
    if (termId) requestAnimationFrame(() => { const t = list.querySelector(`#gl-${termId} .gloss-term`); if (t) { t.scrollIntoView({ block: 'start' }); t.focus({ preventScroll: true }); t.parentNode.classList.add('is-target'); } });
  }
  function about(p) {
    for (const s of ABOUT_MODEL) put(p, h('section', { class: 'sec' }, h('h3', { class: 'sec-title', text: L(s.title) }), (s.body[getLang()] || s.body.pt).map((t) => h('p', { text: t }))));
  }
  function sources(p) {
    put(p, h('p', { text: T(`Os dados físicos e orbitais foram lidos das fontes abaixo. Conjunto conferido em ${DATA_CHECKED}; datas de missões conferidas em ${MISSIONS_CHECKED}.`, `Physical and orbital data were read from the sources below. Dataset checked on ${DATA_CHECKED}; mission dates checked on ${MISSIONS_CHECKED}.`) }),
      h('ul', { class: 'src-list' }, Object.keys(SOURCES).map(sourceItem)),
      h('h3', { class: 'sec-title', text: T('Missões', 'Missions') }), h('ul', { class: 'src-list' }, MISSIONS.map((m) => h('li', { class: 'src' }, h('strong', { text: 'NASA' }), ' — ', extLink(m.url, m.name)))),
      h('h3', { class: 'sec-title', text: T('O que não foi relido nas fontes', 'What was not re-read from the sources') }),
      h('p', { text: T('Alguns valores vêm de referências publicadas citadas de memória pelo autor do código e não foram conferidos página a página nesta compilação: os elementos de rotação da IAU, a série lunar do Astronomical Almanac, as taxas médias de Lieske para as luas de Júpiter, os raios dos anéis, a distância de Proxima Centauri e a velocidade aproximada da Voyager 1, além de fatos gerais citados nos textos dos tours e do glossário. Eles estão marcados como “não reconsultados”.', 'Some values come from published references quoted from memory by the author of the code and were not checked page by page for this build: the IAU rotation elements, the Astronomical Almanac lunar series, Lieske\'s mean rates for Jupiter\'s moons, ring radii, the distance of Proxima Centauri and the approximate speed of Voyager 1, plus general facts quoted in the tour and glossary texts. They are marked “not re-read”.') }),
      h('p', { text: T('Nenhuma imagem, textura, fonte tipográfica ou biblioteca é carregada da rede em tempo de execução. A única biblioteca de terceiros é a three.js (licença MIT), incluída no pacote.', 'No image, texture, typeface or library is loaded from the network at run time. The only third-party library is three.js (MIT licence), bundled with the app.') }));
  }
  put(d.body, tabView([
    { id: 'glossary', label: T('Glossário', 'Glossary'), render: glossary }, { id: 'about', label: T('Sobre este modelo', 'About this model'), render: about }, { id: 'sources', label: T('Fontes', 'Sources'), render: sources },
  ], { initial, label: T('Enciclopédia', 'Encyclopedia') }).el);
  return d;
}

// ---------------------------------------------------------------------------------------------
export function openMissions(app) {
  const d = openDialog({ title: T('Missões espaciais', 'Space missions'), className: 'dialog-missions', wide: true });
  const jump = (m, e) => {
    const ms = missionEventMs(e);
    app.clock.pause('mission'); app.jumpTo(ms, 'mission');
    if (e.fitAu) { app.select(e.focus, { quiet: true }); app.fitAu(e.fitAu); } else app.select(e.focus, { focus: true, system: e.system });
    d.close();
    toast(T(`${m.name} — ${L(e.label)}: ${dateUTC(ms, { time: false })}. A cena mostra onde os corpos estavam segundo o modelo aproximado; a sonda não é simulada. O tempo foi pausado.`, `${m.name} — ${L(e.label)}: ${dateUTC(ms, { time: false })}. The scene shows where the bodies were according to the approximate model; the spacecraft is not simulated. Time has been paused.`), { kind: 'ok', timeout: 9000 });
  };
  put(d.body, h('p', { class: 'callout' }, badge('historical'), ' ', T('As datas vêm das páginas da NASA indicadas em cada missão. As trajetórias das sondas não são simuladas: ao escolher um evento, o relógio vai para aquela data e a cena mostra a configuração dos corpos calculada pelo modelo.', 'Dates come from the NASA pages listed for each mission. Spacecraft trajectories are not simulated: when you choose an event, the clock goes to that date and the scene shows the configuration of the bodies computed by the model.')),
    h('div', { class: 'mission-list' }, MISSIONS.map((m, i) => h('details', { class: 'mission', open: i === 0 || null },
      h('summary', null, h('strong', { text: m.name }), h('span', { class: 'hint', text: ` · ${nameOf(m.target)}` })),
      h('p', { text: L(m.about) }), m.note ? h('p', { class: 'hint', text: L(m.note) }) : null,
      h('ul', { class: 'item-list' }, m.events.map((e) => h('li', { class: 'item-row' }, h('div', { class: 'item-info' }, h('strong', { text: L(e.label) }), h('small', { class: 'hint', text: `${dateUTC(missionEventMs(e), { time: false })} · ${nameOf(e.focus)}` })),
        h('div', { class: 'item-btns' }, h('button', { type: 'button', class: 'btn btn-small', 'aria-label': T(`Ver a data: ${m.name}, ${L(e.label)}`, `View the date: ${m.name}, ${L(e.label)}`), onclick: () => jump(m, e) }, T('Ver esta data', 'View this date')))))),
      h('p', { class: 'hint' }, T('Fonte: ', 'Source: '), extLink(m.url, `NASA — ${m.name}`))))));
  return d;
}

// ---------------------------------------------------------------------------------------------
const J_MAX = 300000, J_LOG = Math.log10(J_MAX);
// Position of each stop on the ruler. Bands use their inner edge, nudged so that the stops stay in
// narrative order (the Kuiper Belt starts at 30 AU, just inside Neptune's 30.1 AU: its stop sits a
// little beyond Neptune, still inside the belt).
const J_POS = [];
for (const s of JOURNEY_STOPS) { const x = Array.isArray(s.au) ? s.au[0] : s.au; J_POS.push(J_POS.length ? Math.max(x, J_POS[J_POS.length - 1] * 1.02) : x); }
const auOf = (s) => J_POS[JOURNEY_STOPS.indexOf(s)];

export function openJourney(app) {
  const d = openDialog({ title: T('Jornada além de Netuno', 'Journey beyond Neptune'), className: 'dialog-journey', wide: true });
  let au = 30.1;                                   // every visit starts at Neptune
  const toU = (x) => Math.round((Math.log10(Math.max(1, x)) / J_LOG) * 1000), fromU = (u) => 10 ** ((u / 1000) * J_LOG);
  const out = h('div', { class: 'j-out', role: 'status', 'aria-live': 'polite' }), stopBox = h('div', { class: 'j-stop' }), marks = h('div', { class: 'j-marks', 'aria-hidden': 'true' });
  const slider = h('input', { type: 'range', class: 'range j-slider', id: 'j-slider', min: 0, max: 1000, step: 1, value: toU(au), oninput: () => { au = fromU(Number(slider.value)); draw(); } });
  const pct = (x) => `${(Math.log10(Math.max(1, x)) / J_LOG) * 100}%`;
  for (const s of JOURNEY_STOPS) {
    if (Array.isArray(s.au)) put(marks, h('span', { class: `j-band j-${s.basis}`, style: { left: pct(s.au[0]), width: `calc(${pct(s.au[1])} - ${pct(s.au[0])})` } }));
    else put(marks, h('span', { class: `j-tick j-${s.basis}`, style: { left: pct(s.au) } }));
  }
  for (const x of [1, 10, 100, 1000, 10000, 100000]) put(marks, h('span', { class: 'j-scale', style: { left: pct(x) }, text: fixed(x, 0) }));
  const current = () => { let cur = JOURNEY_STOPS[0]; for (const s of JOURNEY_STOPS) if (auOf(s) <= au * 1.0005) cur = s; return cur; };
  const setAu = (x) => { au = Math.max(1, Math.min(J_MAX, x)); slider.value = String(toU(au)); draw(); };
  function draw() {
    app.flags.journeyAu = Math.max(app.flags.journeyAu, au);
    const dKm = au * AU_KM, sec = dKm / C_KMS, yrs = dKm / JOURNEY_SPEED_KMS / JULIAN_YEAR_S;
    slider.setAttribute('aria-valuetext', `${sig(au, 4)} ${T('UA', 'AU')}`);
    clear(out);
    put(out, h('strong', { class: 'm-big', text: `${au >= 100 ? fixed(au, 0) : sig(au, 3)} ${T('UA do Sol', 'AU from the Sun')}` }),
      h('dl', { class: 'kvs j-kvs' },
        h('div', { class: 'kv' }, h('dt', { text: T('Em quilômetros', 'In kilometres') }), h('dd', { text: km(dKm, 4) })),
        h('div', { class: 'kv' }, h('dt', { text: T('A luz do Sol leva', 'Sunlight takes') }), h('dd', { text: lightTime(sec) })),
        h('div', { class: 'kv' }, h('dt', { text: T(`Uma sonda a ${JOURNEY_SPEED_KMS} km/s levaria`, `A probe at ${JOURNEY_SPEED_KMS} km/s would take`) }), h('dd', null, years(yrs, 3), ' ', badge('illustrative'))),
        h('div', { class: 'kv' }, h('dt', { text: T('Brilho do Sol comparado ao da Terra', 'Sunlight compared with Earth\'s') }), h('dd', { text: au <= 1.0005 ? T('igual', 'the same') : T(`${sig(au * au, 3)} vezes mais fraco`, `${sig(au * au, 3)} times fainter`) }))));
    const s = current(), i = JOURNEY_STOPS.indexOf(s), src = s.src && SOURCES[s.src];
    clear(stopBox);
    put(stopBox, h('h3', { class: 'sec-title' }, L(s.title), ' ', badge(s.basis)),
      h('p', { class: 'hint', text: Array.isArray(s.au) ? T(`de ${fixed(s.au[0], 0)} a ${fixed(s.au[1], 0)} UA`, `from ${fixed(s.au[0], 0)} to ${fixed(s.au[1], 0)} AU`) : `${s.au >= 100 ? fixed(s.au, 0) : sig(s.au, 3)} ${T('UA', 'AU')}${s.asOf ? T(` (em ${s.asOf})`, ` (as of ${s.asOf})`) : ''}` }),
      h('p', { text: L(s.text) }),
      s.body && app.world.get(s.body) ? h('p', { class: 'hint' }, badge('live'), ' ', T(`${nameOf(s.body)} está agora a ${sig(app.world.get(s.body).distSunKm / AU_KM, 4)} UA do Sol (${dateUTC(app.clock.simMs, { time: false })}).`, `${nameOf(s.body)} is now ${sig(app.world.get(s.body).distSunKm / AU_KM, 4)} AU from the Sun (${dateUTC(app.clock.simMs, { time: false })}).`)) : null,
      src ? h('p', { class: 'hint' }, T('Fonte: ', 'Source: '), src.url ? extLink(src.url, `${src.org} — ${src.title}`) : `${src.org} — ${src.title}`) : (s.url ? h('p', { class: 'hint' }, T('Fonte: ', 'Source: '), extLink(s.url, 'NASA')) : null),
      h('div', { class: 'btn-row' },
        h('button', { type: 'button', class: 'btn btn-small', disabled: i <= 0 || null, onclick: () => setAu(auOf(JOURNEY_STOPS[i - 1])) }, icon('left', 14), T('Parada anterior', 'Previous stop')),
        h('button', { type: 'button', class: 'btn btn-small btn-primary', disabled: i >= JOURNEY_STOPS.length - 1 || null, onclick: () => setAu(auOf(JOURNEY_STOPS[i + 1])) }, T('Próxima parada', 'Next stop'), icon('right', 14)),
        au <= 150 ? h('button', { type: 'button', class: 'btn btn-small', onclick: () => { if (s.layer && !app.eff[s.layer]) app.setSetting(s.layer, true); app.fitAu(Math.max(2, au * 1.2), 0.85); d.close(); } }, icon('eye', 14), T('Ver esta distância na cena', 'See this distance in the scene'))
          : h('span', { class: 'hint', text: T('Longe demais para a cena: o modelo desenha até cerca de 150 UA em escala.', 'Too far for the scene: the model draws to scale out to about 150 AU.') })));
  }
  put(d.body, 
    h('p', { text: T('Netuno fica a 30 UA do Sol, mas o Sistema Solar continua muito além. Arraste a régua (ela é logarítmica: cada marca é dez vezes mais longe) ou avance de parada em parada.', 'Neptune is 30 AU from the Sun, but the Solar System carries on far beyond. Drag the ruler (it is logarithmic: each mark is ten times farther) or step from stop to stop.') }),
    h('div', { class: 'field j-field' }, h('label', { class: 'field-label', for: 'j-slider', text: T('Distância ao Sol (escala logarítmica, em UA)', 'Distance from the Sun (logarithmic scale, in AU)') }), h('div', { class: 'j-track' }, slider, marks)),
    out, stopBox,
    h('ul', { class: 'chip-row j-stops', 'aria-label': T('Paradas', 'Stops') }, JOURNEY_STOPS.map((s) => h('li', null, h('button', { type: 'button', class: 'chip', onclick: () => setAu(auOf(s)) }, L(s.title))))),
    h('p', { class: 'hint legend' }, badge('model'), ' ', badge('sourced'), ' ', badge('schematic'), ' ', badge('definition'), ' ', badge('reference')));
  draw();
  return d;
}
