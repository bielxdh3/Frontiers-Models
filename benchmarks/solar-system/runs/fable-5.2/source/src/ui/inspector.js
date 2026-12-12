// Inspector: what the selected body is, what the model says about it right now, where each value
// comes from, and which values are derived, uncertain or only illustrative.
import { h, clear, icon, iconButton, tabView, put } from '../app/dom.js';
import { T, L } from '../i18n.js';
import { BODY, childrenOf, MOON_COUNT_NOTE, SIMULATED } from '../data/catalog.js';
import { DESCRIPTIONS } from '../data/texts.js';
import { GM, PLANET_ERRORS, SMALL_BODY_ELEMENTS, MOON_MEAN, DATA_CHECKED, EDU_COMET } from '../data/elements.js';
import { helioElements, satelliteElements, orbitalPeriodDays, modelOf, velocityKms, relativeVelocityKms, cometActivity } from '../core/ephemeris.js';
import { rotationPeriodHours, obliquityDeg, isLocked, isIllustrativeOrientation, subsolarPoint, solarDay } from '../core/orientation.js';
import { surfaceGravity, escapeVelocityKms, massFromGM, phaseAngle, illuminatedFraction, elongation } from '../core/astro.js';
import { AU_KM, C_KMS, RAD, G_SI, jdToSimMs, v3 } from '../core/units.js';
import { fixed, sig, sci, km, auValue, distance, lightTime, duration, degrees, kms, percent, temperature, massKg, value, dateUTC } from '../core/format.js';
import { nameOf, subtitleOf, bodyDot, bodyChip, badge, kv, section, sourceItem } from './common.js';

const RANGE_KIND = {
  sunward: { pt: 'lado voltado para o Sol', en: 'sunward side' }, viking1: { pt: 'variação diurna no local da Viking 1', en: 'diurnal range at the Viking 1 site' },
  equatorDiurnal: { pt: 'equador, da noite ao dia', en: 'equator, night to day' }, surface: { pt: 'superfície', en: 'surface' },
};
const TEMP_KIND = {
  effective: { pt: 'Temperatura efetiva', en: 'Effective temperature' }, average: { pt: 'Temperatura média', en: 'Average temperature' },
  oneBar: { pt: 'Temperatura no nível de 1 bar', en: 'Temperature at the 1-bar level' }, range: { pt: 'Temperatura', en: 'Temperature' },
};
const UNCERTAIN = { R: { pt: 'raio', en: 'radius' }, density: { pt: 'densidade', en: 'density' }, shape: { pt: 'formato', en: 'shape' }, massKg: { pt: 'massa', en: 'mass' }, rotation: { pt: 'rotação', en: 'rotation' } };
const MODEL_SRC = { 'jpl-approx': 'jplApprox', 'lunar-series': 'almanac', 'jpl-sat-mean': 'jplSatElem', 'sbdb-osculating': 'sbdb' };

export function mountInspector(app, ui) {
  const content = h('div', { class: 'insp-content' });
  const el = h('aside', { class: 'panel panel-insp', tabindex: '-1' }, content);
  const lives = [];
  let tab = 'overview', shownId;
  const upd = (o) => { let t; try { t = o.fn(); } catch { t = '—'; } if (t !== o.last) { o.last = t; o.el.textContent = t; } };
  const live = (fn) => { const o = { el: h('span', { class: 'live' }), fn, last: null }; lives.push(o); upd(o); return o.el; };
  const dist = (x) => distance(x, app.eff.units);
  const W = () => app.world;
  const act = (id, ic, extra = {}) => h('button', { type: 'button', class: 'btn btn-small', disabled: !app.actions.isEnabled(id) || null, onclick: () => app.actions.run(id, extra.arg), title: app.actions.keyHint(id) ? `${app.actions.title(id)} (${app.actions.keyHint(id)})` : null }, icon(ic, 15), h('span', { text: extra.label || app.actions.title(id) }));

  // ---- tabs -----------------------------------------------------------------------------------
  function overview(p, id) {
    lives.length = 0;
    const def = BODY[id], b = W().get(id), earth = W().get('earth');
    put(p, h('p', { class: 'desc', text: L(DESCRIPTIONS[id]) }));
    const notes = [];
    if (def.hypothetical) notes.push([badge('hypothetical'), T('Objeto hipotético, criado para ensinar como os cometas se comportam. Não é um cometa real.', 'A hypothetical object, made to teach how comets behave. It is not a real comet.')]);
    else if (def.illustrative) notes.push([badge('illustrative'), T('Há poucas imagens detalhadas deste corpo: a aparência mostrada é uma ilustração plausível, e não um mapa.', 'Few detailed images of this body exist: the appearance shown is a plausible illustration, not a map.')]);
    if (def.kind === 'region') notes.push([badge('schematic'), T('Região esquemática: o que é desenhado são pontos e contornos representativos, e não objetos catalogados nem limites exatos.', 'Schematic region: what is drawn are representative points and outlines, not catalogued objects or exact boundaries.')]);
    if (def.uncertain) notes.push([badge('uncertain'), `${T('Valores pouco conhecidos', 'Poorly known values')}: ${def.uncertain.map((k) => L(UNCERTAIN[k])).join(', ')}.`]);
    if (notes.length) put(p, h('ul', { class: 'notes' }, notes.map(([b2, text]) => h('li', null, b2, ' ', text))));
    if (def.kind === 'region') {
      put(p, section(T('Extensão', 'Extent'), h('dl', { class: 'kvs' }, kv(T('Distância ao Sol', 'Distance from the Sun'), `${fixed(def.extentAu[0], 0)} – ${fixed(def.extentAu[1], 0)} ${T('UA', 'AU')}`, { badges: ['schematic'] }),
        kv(T('Tempo-luz do Sol', 'Light-time from the Sun'), `${lightTime(def.extentAu[0] * AU_KM / C_KMS)} – ${lightTime(def.extentAu[1] * AU_KM / C_KMS)}`, { badges: ['derived'] }))));
      return;
    }
    const rows = [];
    if (id !== 'sun') {
      rows.push(kv(T('Distância ao Sol', 'Distance from the Sun'), live(() => dist(b.distSunKm))));
      rows.push(kv(T('Tempo-luz do Sol', 'Light-time from the Sun'), live(() => lightTime(b.distSunKm / C_KMS))));
    }
    if (def.kind === 'moon') rows.push(kv(T(`Distância a ${nameOf(def.parent)}`, `Distance from ${nameOf(def.parent)}`), live(() => dist(v3.len(b.rel))), { note: T('centro a centro', 'centre to centre') }));
    if (id !== 'earth') {
      rows.push(kv(T('Distância à Terra', 'Distance from Earth'), live(() => dist(v3.dist(b.km, earth.km)))));
      rows.push(kv(T('Tempo-luz até a Terra', 'Light-time to Earth'), live(() => lightTime(v3.dist(b.km, earth.km) / C_KMS))));
    }
    if (id !== 'sun') {
      if (def.kind === 'moon') rows.push(kv(T(`Velocidade em torno de ${nameOf(def.parent)}`, `Speed around ${nameOf(def.parent)}`), live(() => kms(v3.len(relativeVelocityKms(id, W().jd)), 3))));
      else rows.push(kv(T('Velocidade em torno do Sol', 'Speed around the Sun'), live(() => kms(v3.len(velocityKms(id, W().jd)), 4))));
    }
    if (id !== 'earth' && id !== 'sun') {
      rows.push(kv(T('Fração iluminada vista da Terra', 'Illuminated fraction seen from Earth'), live(() => { const a = phaseAngle(b.km, earth.km); return a === null ? '—' : percent(illuminatedFraction(a), 0); })));
      rows.push(kv(T('Elongação (ângulo ao Sol, visto da Terra)', 'Elongation (angle from the Sun, seen from Earth)'), live(() => { const a = elongation(b.km, earth.km); return a === null ? '—' : degrees(a * RAD, 1); })));
    }
    if (def.kind === 'planet') rows.push(kv(T('Latitude onde o Sol está a pino', 'Latitude where the Sun is overhead'), live(() => { const la = subsolarPoint(id, W().jd).lat; return `${degrees(Math.abs(la), 1)} ${la >= 0 ? 'N' : 'S'}`; }), { note: id === 'earth' ? T('varia entre 23,4° N e 23,4° S ao longo do ano: é isso que produz as estações', 'ranges between 23.4° N and 23.4° S over the year: that is what produces the seasons') : null }));
    if (def.kind === 'comet') rows.push(kv(T('Atividade (coma e caudas)', 'Activity (coma and tails)'), live(() => percent(cometActivity(b.distSunKm / AU_KM), 0)), { badges: ['illustrative'] }));
    put(p, section(T('Agora no modelo', 'Now in the model'), h('dl', { class: 'kvs' }, rows), h('p', { class: 'hint', text: T(`Calculado para ${dateUTC(app.clock.simMs)} e atualizado com o relógio.`, `Computed for ${dateUTC(app.clock.simMs)} and updated with the clock.`), 'data-when': '1' })));
    lives.push({ el: p.querySelector('[data-when]'), fn: () => T(`Calculado para ${dateUTC(app.clock.simMs)} e atualizado com o relógio.`, `Computed for ${dateUTC(app.clock.simMs)} and updated with the clock.`), last: null });
    put(p, section(T('Como este corpo se move aqui', 'How this body moves here'), modelNote(id)));
  }

  function modelNote(id) {
    const m = modelOf(id), out = [];
    if (m === 'origin') out.push(h('p', { text: T('O Sol é a origem do referencial heliocêntrico deste modelo. Seu pequeno movimento em torno do centro de massa do Sistema Solar não é simulado.', 'The Sun is the origin of this model\'s heliocentric frame. Its small motion around the Solar System\'s centre of mass is not simulated.') }));
    else if (m === 'jpl-approx') {
      const tier = app.clock.tier, e = PLANET_ERRORS[tier][id === 'earth' ? 'emb' : id];
      out.push(h('p', { text: T('Órbita kepleriana com os elementos aproximados do JPL (Standish e Williams), que variam lentamente com o tempo. Não é uma efeméride de precisão.', 'A Keplerian orbit using JPL\'s approximate elements (Standish and Williams), which vary slowly with time. It is not a precision ephemeris.') }));
      out.push(h('p', { class: 'hint' }, badge('sourced'), ' ', tier === 'primary'
        ? T(`Erro declarado para 1800–2050: até ${e[0]}″ em longitude, ${e[1]}″ em latitude e ${fixed(e[2] * 1000, 0)} km em distância.`, `Stated error for 1800–2050: up to ${e[0]}″ in longitude, ${e[1]}″ in latitude and ${fixed(e[2] * 1000, 0)} km in distance.`)
        : T(`Data fora de 1800–2050: vale o conjunto estendido, com erro de até ${e[0]}″ em longitude, ${e[1]}″ em latitude e ${fixed(e[2] * 1000, 0)} km em distância.`, `Date outside 1800–2050: the extended set applies, with errors up to ${e[0]}″ in longitude, ${e[1]}″ in latitude and ${fixed(e[2] * 1000, 0)} km in distance.`)));
      if (id === 'earth') out.push(h('p', { class: 'callout' }, T('Os elementos descrevem o baricentro Terra–Lua, e não o centro da Terra. A Terra é colocada do lado oposto à Lua em relação a esse ponto, a ', 'The elements describe the Earth–Moon barycenter, not Earth\'s centre. Earth is placed on the side of that point opposite the Moon, '),
        live(() => km(W().barycenters.earth.offsetKm)), T(' dele (dentro do planeta).', ' from it (inside the planet).')));
    } else if (m === 'lunar-series') out.push(h('p', { text: T('Posição geocêntrica pela série lunar de baixa precisão do Astronomical Almanac: erro da ordem de 0,3° em longitude e 0,2° em latitude. Boa para fases e geometria, insuficiente para prever o instante exato de um eclipse.', 'Geocentric position from the Astronomical Almanac low-precision lunar series: errors of about 0.3° in longitude and 0.2° in latitude. Good for phases and geometry, not enough to predict the exact time of an eclipse.') }));
    else if (m === 'jpl-sat-mean') out.push(h('p', { text: T('Órbita fixa com os elementos médios de satélites do JPL (época J2000). O JPL avisa que eles não se destinam a efemérides: a posição ao longo da órbita é aproximada e a precessão não é modelada.', 'A fixed orbit from JPL\'s mean satellite elements (epoch J2000). JPL warns they are not meant for ephemerides: the position along the orbit is approximate and precession is not modelled.') }));
    else if (m === 'sbdb-osculating') {
      const s = SMALL_BODY_ELEMENTS[id];
      out.push(h('p', { text: T(`Elementos osculadores do JPL Small-Body Database (época ${dateUTC(jdToSimMs(s.epochJD), { time: false })}, solução ${s.orbitId}), propagados como uma órbita de dois corpos fixa. A precisão cai à medida que a data se afasta da época.`, `Osculating elements from the JPL Small-Body Database (epoch ${dateUTC(jdToSimMs(s.epochJD), { time: false })}, solution ${s.orbitId}), propagated as a fixed two-body orbit. Accuracy degrades as the date moves away from the epoch.`) }));
      if (id === 'pluto') out.push(h('p', { class: 'callout' }, T('Os elementos descrevem o baricentro do sistema de Plutão. Plutão e Caronte giram em torno desse ponto, que fica fora de Plutão, a ', 'The elements describe the barycenter of the Pluto system. Pluto and Charon circle that point, which lies outside Pluto, '),
        live(() => km(W().barycenters.pluto.offsetKm)), T(' do centro dele.', ' from its centre.')));
    } else if (m === 'hypothetical') out.push(h('p', { text: T(`Órbita inventada para fins didáticos: semieixo maior de ${fixed(EDU_COMET.a, 0)} UA, excentricidade ${fixed(EDU_COMET.e, 2)}, inclinação de ${EDU_COMET.i}° e periélio em ${dateUTC(Date.parse(EDU_COMET.tpISO), { time: false })}.`, `An orbit invented for teaching: semi-major axis ${fixed(EDU_COMET.a, 0)} AU, eccentricity ${fixed(EDU_COMET.e, 2)}, inclination ${EDU_COMET.i}° and perihelion on ${dateUTC(Date.parse(EDU_COMET.tpISO), { time: false })}.`) }));
    return out;
  }

  function data(p, id) {
    lives.length = 0;
    const def = BODY[id];
    if (def.kind === 'region') { put(p, h('p', { class: 'empty', text: T('Esta é uma região esquemática: não há dados físicos de um corpo único.', 'This is a schematic region: there are no physical data for a single body.') })); return; }
    const jd = W().jd, R = def.R, unc = def.uncertain || [], der = def.derived || [];
    const gm = GM[id] ?? (Number.isFinite(def.massKg) ? (def.massKg * G_SI) / 1e9 : null);
    const rows = [];
    rows.push(kv(T('Raio médio', 'Mean radius'), `${km(R.mean, 6)}${R.sigma ? ` ± ${R.sigma} km` : ''}`, { badges: unc.includes('R') ? ['uncertain'] : [] }));
    if (R.eq && R.eq !== R.mean) rows.push(kv(T('Raio equatorial', 'Equatorial radius'), km(R.eq, 6)));
    if (R.polar) rows.push(kv(T('Raio polar', 'Polar radius'), km(R.polar, 6)));
    rows.push(kv(T('Diâmetro médio', 'Mean diameter'), km(R.mean * 2, 6), { badges: ['derived'] }));
    if (def.flattening > 0) rows.push(kv(T('Achatamento', 'Flattening'), `${fixed(def.flattening, 5)} (≈ 1/${fixed(1 / def.flattening, 1)})`));
    if (def.shape) rows.push(kv(T('Formato', 'Shape'), T('irregular (elipsoide aproximado)', 'irregular (approximate ellipsoid)'), { badges: unc.includes('shape') ? ['uncertain'] : ['illustrative'] }));
    if (Number.isFinite(def.massKg)) rows.push(kv(T('Massa', 'Mass'), massKg(def.massKg), { badges: unc.includes('massKg') ? ['uncertain'] : [] }));
    else if (GM[id]) rows.push(kv(T('Massa', 'Mass'), massKg(massFromGM(GM[id])), { badges: ['derived'], note: T('GM ÷ G', 'GM ÷ G') }));
    else rows.push(kv(T('Massa', 'Mass'), value(def.massKg, massKg)));
    if (GM[id]) rows.push(kv('GM', `${sig(GM[id], 8)} km³/s²`));
    if (gm) {
      const g = surfaceGravity(gm, R.mean), noSurface = id === 'sun' || def.giant;
      rows.push(kv(noSurface ? T('Gravidade no raio médio', 'Gravity at the mean radius') : T('Gravidade na superfície', 'Surface gravity'), `${sig(g, 3)} m/s² (${sig(g / 9.80665, 3)} g)`, { badges: ['derived'], note: noSurface ? T('não há superfície sólida', 'there is no solid surface') : (def.shape ? T('aproximação esférica', 'spherical approximation') : null) }));
      rows.push(kv(T('Velocidade de escape', 'Escape velocity'), kms(escapeVelocityKms(gm, R.mean), 3), { badges: ['derived'] }));
    }
    rows.push(kv(T('Densidade média', 'Mean density'), value(def.density, (d) => `${sig(d, 4)} g/cm³`), { badges: [...(der.includes('density') ? ['derived'] : []), ...(unc.includes('density') ? ['uncertain'] : [])] }));
    rows.push(kv(T('Albedo geométrico', 'Geometric albedo'), value(def.albedo, (a) => fixed(a, 2))));
    const t = def.temp;
    if (!t || t.state) rows.push(kv(T('Temperatura', 'Temperature'), value(t, temperature)));
    else if (t.kind === 'range') rows.push(kv(L(TEMP_KIND.range), `${fixed(t.lo, 0)} – ${fixed(t.hi, 0)} K (${fixed(t.lo - 273.15, 0)} – ${fixed(t.hi - 273.15, 0)} °C)`, { note: L(RANGE_KIND[t.rangeKind]) }));
    else {
      rows.push(kv(L(TEMP_KIND[t.kind]), temperature(t.k)));
      if (t.lo) rows.push(kv(T('Faixa de temperatura', 'Temperature range'), `${fixed(t.lo, 0)} – ${fixed(t.hi, 0)} K`, { note: L(RANGE_KIND[t.rangeKind]) }));
    }
    if (def.pressureBar !== undefined) rows.push(kv(T('Pressão na superfície', 'Surface pressure'), `${sig(def.pressureBar, 3)} bar`));
    if (def.luminosityW) rows.push(kv(T('Luminosidade', 'Luminosity'), `${sci(def.luminosityW, 4)} W`));
    if (def.spectral) rows.push(kv(T('Tipo espectral', 'Spectral type'), def.spectral));
    put(p, section(T('Características físicas', 'Physical characteristics'), h('dl', { class: 'kvs' }, rows)));

    // rotation
    const rot = [], rotH = rotationPeriodHours(id), locked = isLocked(id), illus = isIllustrativeOrientation(id);
    if (rotH === null) rot.push(kv(T('Período de rotação', 'Rotation period'), T('Desconhecido', 'Unknown')));
    else rot.push(kv(T('Rotação (sideral)', 'Rotation (sidereal)'), duration(Math.abs(rotH) / 24, 6), {
      note: locked ? T(`síncrona: sempre a mesma face voltada para ${nameOf(def.parent)}`, `synchronous: always the same face towards ${nameOf(def.parent)}`) : (rotH < 0 ? T('retrógrada (gira ao contrário da órbita)', 'retrograde (spins opposite to its orbit)') : null),
      badges: unc.includes('rotation') ? ['uncertain'] : [],
    }));
    if (id !== 'sun' && rotH !== null) {
      const orb = orbitalPeriodDays(def.kind === 'moon' ? def.parent : id, jd), sd = solarDay(rotH / 24, orb);
      rot.push(kv(T('Dia solar (de um meio-dia ao seguinte)', 'Solar day (noon to noon)'), sd === null ? T('Não há: rotação travada com o Sol', 'None: rotation locked to the Sun') : duration(Math.abs(sd), 5), { badges: ['derived'], note: sd !== null && sd < 0 ? T('o Sol nasce a oeste', 'the Sun rises in the west') : null }));
    }
    if (illus) rot.push(kv(T('Inclinação do eixo', 'Axial tilt'), T('Não conhecida', 'Not known'), { badges: ['illustrative'], note: T('o eixo é desenhado perpendicular à órbita', 'the axis is drawn perpendicular to the orbit') }));
    else rot.push(kv(id === 'sun' ? T('Inclinação do eixo em relação à eclíptica', 'Axial tilt relative to the ecliptic') : T('Inclinação do eixo em relação à órbita', 'Axial tilt relative to its orbit'), degrees(obliquityDeg(id, jd), 2), { badges: ['derived'], note: T('do modelo de rotação da IAU', 'from the IAU rotation model') }));
    put(p, section(T('Rotação', 'Rotation'), h('dl', { class: 'kvs' }, rot)));

    // orbit
    const orbit = [], el2 = helioElements(id, jd), se = def.kind === 'moon' ? satelliteElements(id) : null;
    if (el2) {
      orbit.push(kv(T('Semieixo maior', 'Semi-major axis'), `${auValue(el2.a / AU_KM, 6)} (${km(el2.a)})`));
      orbit.push(kv(T('Excentricidade', 'Eccentricity'), fixed(el2.e, 5)));
      orbit.push(kv(T('Inclinação em relação à eclíptica', 'Inclination to the ecliptic'), degrees(el2.i * RAD, 3)));
      orbit.push(kv(T('Período orbital', 'Orbital period'), duration(orbitalPeriodDays(id, jd), 6), { badges: ['derived'] }));
      orbit.push(kv(T('Periélio', 'Perihelion'), auValue((el2.a * (1 - el2.e)) / AU_KM, 5), { badges: ['derived'] }));
      orbit.push(kv(T('Afélio', 'Aphelion'), auValue((el2.a * (1 + el2.e)) / AU_KM, 5), { badges: ['derived'] }));
    } else if (se) {
      orbit.push(kv(T('Semieixo maior', 'Semi-major axis'), km(se.a, 6)));
      orbit.push(kv(T('Excentricidade', 'Eccentricity'), fixed(se.e, 4)));
      orbit.push(kv(T('Inclinação', 'Inclination'), degrees(se.i * RAD, 3), { note: se.plane === 'ecliptic' ? T('em relação à eclíptica', 'to the ecliptic') : se.plane === 'equator' ? T(`em relação ao equador de ${nameOf(def.parent)}`, `to the equator of ${nameOf(def.parent)}`) : T('em relação ao plano de Laplace local', 'to the local Laplace plane') }));
      orbit.push(kv(T('Período orbital (sideral)', 'Orbital period (sidereal)'), duration(se.periodD, 6)));
      if (id === 'moon') orbit.push(kv(T('Mês sinódico (ciclo das fases)', 'Synodic month (cycle of phases)'), duration(MOON_MEAN.synodicD, 6)));
    }
    if (orbit.length) put(p, section(def.kind === 'moon' ? T(`Órbita em torno de ${nameOf(def.parent)}`, `Orbit around ${nameOf(def.parent)}`) : T('Órbita em torno do Sol', 'Orbit around the Sun'), h('dl', { class: 'kvs' }, orbit),
      el2 && el2.barycentric ? h('p', { class: 'hint', text: id === 'earth' ? T('Elementos do baricentro Terra–Lua.', 'Elements of the Earth–Moon barycenter.') : T('Elementos do baricentro do sistema de Plutão.', 'Elements of the Pluto-system barycenter.') }) : null,
      el2 && app.clock.tier === 'extended' && modelOf(id) === 'jpl-approx' ? h('p', { class: 'hint', text: T('Valores do conjunto estendido (fora de 1800–2050).', 'Values from the extended set (outside 1800–2050).') }) : null));
    put(p, h('p', { class: 'hint legend' }, badge('derived'), ' ', T('calculado aqui a partir de outros valores', 'computed here from other values'), ' · ', badge('uncertain'), ' ', T('mal determinado', 'poorly determined'), ' · ', badge('illustrative'), ' ', T('suposição visual', 'visual assumption')));
  }

  function system(p, id) {
    lives.length = 0;
    const def = BODY[id];
    const moonRow = (kid) => {
      const k = BODY[kid], s = satelliteElements(kid);
      return h('li', { class: 'moon-row' }, h('button', { type: 'button', class: 'moon-btn', onclick: () => app.select(kid, { focus: true }) }, bodyDot(kid, 11), h('span', { class: 'moon-name', text: nameOf(kid) })),
        h('span', { class: 'moon-meta' }, `${T('raio', 'radius')} ${km(k.R.mean, 4)} · ${T('período', 'period')} ${duration(s.periodD, 4)} · `, live(() => dist(v3.len(W().get(kid).rel)))));
    };
    if (def.kind === 'region') {
      put(p, h('p', { text: id === 'oortCloud' ? T('A Nuvem de Oort nunca foi observada diretamente. O que aparece é uma casca esquemática, desenhada muito mais perto do que a real para caber na cena.', 'The Oort Cloud has never been observed directly. What appears is a schematic shell, drawn far closer than the real one so that it fits the scene.')
        : id === 'heliosphere' ? T('O contorno desenhado é esquemático: a heliosfera real não é uma esfera, e suas fronteiras mudam com a atividade do Sol.', 'The outline drawn is schematic: the real heliosphere is not a sphere, and its boundaries shift with solar activity.')
          : T('Os pontos são representativos. O cinturão real é quase todo espaço vazio, e seus objetos não são simulados individualmente (exceto os corpos do catálogo).', 'The dots are representative. The real belt is almost entirely empty space, and its objects are not simulated individually (apart from the catalogued bodies).') }));
      const inside = SIMULATED.filter((b) => b.parent === 'sun' && b.orbitYears && (() => { const e = helioElements(b.id, W().jd); const a = e.a / AU_KM; return a >= def.extentAu[0] * 0.9 && a <= def.extentAu[1] * 1.1; })());
      if (inside.length) put(p, section(T('Corpos do catálogo nesta região', 'Catalogued bodies in this region'), h('div', { class: 'chip-row' }, inside.map((b) => bodyChip(b.id, () => app.select(b.id, { focus: true }))))));
      return;
    }
    if (id === 'sun') {
      const planets = SIMULATED.filter((b) => b.kind === 'planet');
      put(p, section(T('Planetas', 'Planets'), h('ul', { class: 'moon-list' }, planets.map((b) => h('li', { class: 'moon-row' }, h('button', { type: 'button', class: 'moon-btn', onclick: () => app.select(b.id, { focus: true }) }, bodyDot(b.id, 11), h('span', { class: 'moon-name', text: nameOf(b.id) })), h('span', { class: 'moon-meta' }, live(() => dist(W().get(b.id).distSunKm))))))));
      put(p, section(T('Outros corpos simulados', 'Other simulated bodies'), h('div', { class: 'chip-row' }, SIMULATED.filter((b) => b.parent === 'sun' && b.kind !== 'planet').map((b) => bodyChip(b.id, () => app.select(b.id, { focus: true })))),
        h('p', { class: 'hint', text: T('O catálogo traz 5 planetas anões, 1 asteroide e 1 cometa hipotético: uma amostra, e não um censo do Sistema Solar.', 'The catalog has 5 dwarf planets, 1 asteroid and 1 hypothetical comet: a sample, not a census of the Solar System.') })));
      return;
    }
    if (def.kind === 'moon') {
      const sibs = childrenOf(def.parent).filter((x) => x !== id);
      put(p, section(T('Corpo central', 'Central body'), h('div', { class: 'chip-row' }, bodyChip(def.parent, () => app.select(def.parent, { focus: true })), act('view.system', 'orbit', { label: T('Ver o sistema', 'View the system') }))));
      if (sibs.length) put(p, section(T('Outras luas exibidas deste sistema', 'Other moons shown in this system'), h('ul', { class: 'moon-list' }, sibs.map(moonRow))));
      const pm = BODY[def.parent].moons;
      if (pm && !pm.state) put(p, h('p', { class: 'hint', text: T(`${nameOf(def.parent)} tem ${pm.known} luas conhecidas; ${pm.shown.length} são exibidas aqui.`, `${nameOf(def.parent)} has ${pm.known} known moons; ${pm.shown.length} are shown here.`) }));
      return;
    }
    const m = def.moons;
    if (!m || m.state) { put(p, h('p', { class: 'empty', text: T('Não se aplica a este corpo.', 'Not applicable to this body.') })); return; }
    put(p, h('dl', { class: 'kvs' },
      kv(T('Luas conhecidas', 'Known moons'), fixed(m.known, 0), { badges: m.provisional ? ['sourced', 'uncertain'] : ['sourced'], note: m.provisional ? T(`detecção ainda provisória · contagem de ${MOON_COUNT_NOTE.asOf}`, `detection still provisional · count as of ${MOON_COUNT_NOTE.asOf}`) : T(`contagem de ${MOON_COUNT_NOTE.asOf}; muda com novas descobertas`, `count as of ${MOON_COUNT_NOTE.asOf}; changes with new discoveries`) }),
      kv(T('Luas exibidas', 'Moons shown'), fixed(m.shown.length, 0), { note: T('simuladas e desenhadas neste modelo', 'simulated and drawn in this model') })));
    if (m.shown.length) {
      put(p, h('ul', { class: 'moon-list' }, m.shown.map(moonRow)));
      put(p, h('div', { class: 'btn-row' }, act('view.system', 'orbit', { label: T('Ver o sistema', 'View the system') })));
      if (m.known > m.shown.length) put(p, h('p', { class: 'hint', text: T(`As outras ${m.known - m.shown.length} luas conhecidas não fazem parte deste modelo.`, `The other ${m.known - m.shown.length} known moons are not part of this model.`) }));
    } else if (m.known > 0) put(p, h('p', { class: 'hint', text: T('Nenhuma delas é simulada neste modelo.', 'None of them is simulated in this model.') }));
    else put(p, h('p', { class: 'hint', text: T('Nenhuma lua conhecida.', 'No known moons.') }));
  }

  function sources(p, id) {
    lives.length = 0;
    const def = BODY[id], keys = [...def.src], ms = MODEL_SRC[modelOf(id)];
    if (ms && !keys.includes(ms)) keys.push(ms);
    put(p, section(T('De onde vêm os dados', 'Where the data come from'), h('ul', { class: 'src-list' }, keys.map(sourceItem))));
    if (def.sim === 'full') put(p, section(T('Aparência', 'Appearance'), h('p', { text: T('A superfície é uma textura procedural, gerada no seu navegador por código escrito para este projeto. Não é uma fotografia nem um mapa, e nenhuma imagem externa é carregada.', 'The surface is a procedural texture, generated in your browser by code written for this project. It is not a photograph or a map, and no external image is loaded.') })));
    put(p, h('p', { class: 'hint', text: T(`Conjunto de dados conferido em ${DATA_CHECKED}. Itens marcados como “não reconsultado” citam a referência publicada, mas a página não foi relida nesta compilação.`, `Dataset checked on ${DATA_CHECKED}. Items marked “not re-read” cite the published reference, but the page was not read again for this build.`) }));
    put(p, h('div', { class: 'btn-row' }, act('learn.about', 'info')));
  }

  // ---- frame ----------------------------------------------------------------------------------
  function render() {
    const id = app.state.selected;
    shownId = id; lives.length = 0; clear(content);
    el.setAttribute('aria-label', T('Inspetor', 'Inspector'));
    const close = iconButton('close', { label: T('Fechar o inspetor', 'Close the inspector'), class: 'btn-ghost', onclick: () => ui.setPanel('insp', false) });
    if (!id) {
      put(content, h('header', { class: 'panel-head' }, h('h2', { class: 'panel-title', text: T('Inspetor', 'Inspector') }), close),
        h('div', { class: 'empty' }, icon('target', 28), h('p', { text: T('Nenhum corpo selecionado.', 'No body selected.') }),
          h('p', { class: 'hint', text: T('Clique em um corpo na cena, escolha um no navegador de corpos ou use a busca.', 'Click a body in the scene, pick one in the body navigator or use the search.') }),
          h('div', { class: 'chip-row' }, ['earth', 'moon', 'jupiter', 'saturn', 'comet'].map((x) => bodyChip(x, () => app.select(x, { focus: true }))))));
      return;
    }
    const def = BODY[id], fav = app.isFavorite(id);
    const favBtn = iconButton('star', { label: fav ? T('Remover dos favoritos', 'Remove from favourites') : T('Adicionar aos favoritos', 'Add to favourites'), pressed: fav, filled: fav, class: 'btn-ghost', onclick: () => app.actions.run('tool.favorite') });
    put(content, h('header', { class: 'panel-head insp-head' }, bodyDot(id, 22), h('div', { class: 'insp-title' }, h('h2', { class: 'panel-title', text: nameOf(id) }), h('p', { class: 'insp-sub', text: subtitleOf(id) })), favBtn, close));
    const row = h('div', { class: 'btn-row insp-actions' });
    put(row, act('view.focus', 'target', { label: def.kind === 'region' ? T('Enquadrar', 'Frame it') : T('Ir até', 'Go to') }));
    if (def.sim === 'full') {
      if (def.kind === 'moon' || childrenOf(id).length) put(row, act('view.system', 'orbit', { label: T('Ver sistema', 'View system') }));
      put(row, act('tool.measure', 'ruler', { label: T('Medir', 'Measure'), arg: id }), act('tool.compare', 'compare', { label: T('Comparar', 'Compare'), arg: id }));
    }
    put(content, row);
    const tabs = [
      { id: 'overview', label: T('Visão geral', 'Overview'), render: (p) => overview(p, id) },
      { id: 'data', label: T('Dados', 'Data'), render: (p) => data(p, id) },
      { id: 'system', label: def.kind === 'moon' || def.kind === 'region' || id === 'sun' ? T('Sistema', 'System') : T('Luas', 'Moons'), render: (p) => system(p, id) },
      { id: 'sources', label: T('Fontes', 'Sources'), render: (p) => sources(p, id) },
    ];
    const tv = tabView(tabs, { initial: tab, onChange: (t) => { tab = t; }, label: T(`Informações sobre ${nameOf(id)}`, `Information about ${nameOf(id)}`) });
    put(content, tv.el);
  }
  render();
  let lastLive = 0;
  app.on('tick', (now) => { if (el.hidden || now - lastLive < 240) return; lastLive = now; for (const o of lives) upd(o); });
  app.on('selection', () => render());
  app.on('lang', () => render());
  app.on('collections', (c) => {
    if (c.kind !== 'favorites' && c.kind !== '*') return;
    const onFav = content.contains(document.activeElement) && document.activeElement.hasAttribute('aria-pressed');
    render();
    if (onFav) { const b = content.querySelector('.insp-head [aria-pressed]'); if (b) b.focus({ preventScroll: true }); }
  });
  app.on('settings', (s) => { if (s.key === 'units' || s.key === '*') render(); });
  app.on('clock', (e) => { if (e.type === 'jump' && e.tierChanged && shownId) render(); });
  return { el, focus: () => el.focus({ preventScroll: true }) };
}
