// Settings, help and onboarding, share link, and the local collections (favourites, viewpoints,
// bookmarks, journal, export/import).
import { h, clear, icon, iconButton, openDialog, confirmDialog, tabView, toggle, selectField, rangeField, toast, announce, downloadBlob, keepFocus, put } from '../app/dom.js';
import { keyLabel } from '../app/actions.js';
import { T, L, getLang } from '../i18n.js';
import { BODY } from '../data/catalog.js';
import { encodeView, LIMITS } from '../app/persist.js';
import { dateUTC, fixed, percent } from '../core/format.js';
import { nameOf, subtitleOf, bodyDot, LAYERS } from './common.js';

const PRESET_INFO = {
  cinematic: { pt: ['Cinematográfico', 'Poucos rótulos, sem órbitas, câmera girando devagar, qualidade alta.'], en: ['Cinematic', 'Few labels, no orbits, slowly turning camera, high quality.'] },
  classroom: { pt: ['Sala de aula', 'Texto maior, muitos rótulos, órbitas, anéis de distância e minimapa.'], en: ['Classroom', 'Larger text, many labels, orbits, distance rings and minimap.'] },
  study: { pt: ['Estudo detalhado', 'Eixos, rastros, baricentros, heliosfera e cores naturais.'], en: ['Detailed Study', 'Axes, trails, barycenters, heliosphere and natural colours.'] },
  lowpower: { pt: ['Baixo consumo', 'Qualidade baixa e sem animações de fundo, para poupar bateria.'], en: ['Low Power', 'Low quality and no background animation, to save battery.'] },
};

// ---------------------------------------------------------------------------------------------
export function openSettings(app, initial = 'general', focusSel = null) {
  let tab = initial;
  const d = openDialog({ title: T('Configurações', 'Settings'), className: 'dialog-settings', wide: true, onClose: () => off.forEach((f) => f()), initialFocus: focusSel });
  const set = (k) => (v) => app.setSetting(k, v);
  const sw = (key, pt, en, hintPt = null, hintEn = null, extra = {}) => toggle(T(pt, en), !!app.eff[key], set(key), { hint: hintPt ? T(hintPt, hintEn) : null, ...extra });

  function general(p) {
    const langField = selectField(T('Idioma', 'Language'), app.settings.lang, [{ value: 'pt', label: 'Português (Brasil)' }, { value: 'en', label: 'English' }], (v) => { app.setSetting('lang', v); }, { id: 'set-lang' });
    put(p, h('div', { class: 'form-grid' }, langField,
      selectField(T('Unidade de distância', 'Distance unit'), app.settings.units, [{ value: 'km', label: T('Quilômetros', 'Kilometres') }, { value: 'au', label: T('Unidades astronômicas (UA)', 'Astronomical units (AU)') }, { value: 'lt', label: T('Tempo-luz', 'Light-time') }], set('units'), { hint: T('Usada no inspetor e na ferramenta de medição.', 'Used in the inspector and in the measuring tool.') }),
      selectField(T('Tamanho do passo de tempo', 'Time step size'), app.settings.stepUnit, [{ value: 'hour', label: T('1 hora', '1 hour') }, { value: 'day', label: T('1 dia', '1 day') }, { value: 'week', label: T('1 semana', '1 week') }, { value: 'month', label: T('30 dias', '30 days') }, { value: 'year', label: T('1 ano', '1 year') }], set('stepUnit'))));
    put(p, h('h3', { class: 'sec-title', text: T('Predefinições', 'Presets') }),
      h('div', { class: 'preset-grid' }, Object.keys(PRESET_INFO).map((k) => { const [name, desc] = L(PRESET_INFO[k]); const on = app.settings.preset === k; return h('button', { type: 'button', class: `preset ${on ? 'is-on' : ''}`, 'aria-pressed': String(on), onclick: () => { app.applyPreset(k); announce(T(`Predefinição aplicada: ${name}.`, `Preset applied: ${name}.`)); } }, h('strong', { text: name }), h('span', { text: desc })); })),
      h('p', { class: 'hint', text: app.settings.preset === 'custom' ? T('Você está usando uma combinação personalizada.', 'You are using a custom combination.') : T('Mudar qualquer opção coberta pela predefinição passa para “personalizado”.', 'Changing any option covered by the preset switches to “custom”.') }));
    put(p, h('h3', { class: 'sec-title', text: T('Tempo', 'Time') }),
      sw('pauseAtBoundary', 'Pausar ao cruzar o limite de precisão', 'Pause when crossing the accuracy limit', 'Ao sair de 1800–2050 (ou voltar), o tempo para e explica a mudança de precisão.', 'When leaving 1800–2050 (or returning), time stops and explains the change in accuracy.'));
  }
  function visual(p) {
    const e = app.engine, forced = app.params.get('q');
    put(p, h('div', { class: 'form-grid' },
      selectField(T('Qualidade gráfica', 'Graphics quality'), app.settings.quality, [{ value: 'auto', label: T('Automática', 'Automatic') }, { value: 'low', label: T('Baixa', 'Low') }, { value: 'medium', label: T('Média', 'Medium') }, { value: 'high', label: T('Alta', 'High') }], set('quality'),
        { hint: e ? `${T('Em uso agora', 'In use now')}: ${{ low: T('baixa', 'low'), medium: T('média', 'medium'), high: T('alta', 'high') }[e.qualityName] || e.qualityName}${forced ? T(' (fixada pelo endereço da página)', ' (pinned by the page address)') : ''}${e.software ? T(' · renderização por software', ' · software rendering') : ''}` : T('A visualização 3D não está disponível: modo 2D em uso.', 'The 3D view is not available: 2D mode in use.') }),
      rangeField(T('Brilho das estrelas', 'Star brightness'), app.eff.starBrightness, { min: 0.2, max: 1.6, step: 0.05, format: (v) => percent(v, 0), onInput: set('starBrightness') }),
      rangeField(T('Luz no lado noturno', 'Light on the night side'), app.eff.ambient, { min: 0, max: 0.3, step: 0.005, format: (v) => percent(v, 1), onInput: set('ambient'), hint: T('0 % é o mais realista: o lado noturno fica escuro.', '0% is the most realistic: the night side is dark.') })));
    put(p, h('h3', { class: 'sec-title', text: T('Camadas', 'Layers') }), h('div', { class: 'switch-grid' }, LAYERS.map(([key, label]) => toggle(L(label), !!app.eff[key], set(key)))),
      h('h3', { class: 'sec-title', text: T('Aparência', 'Appearance') }), h('div', { class: 'switch-grid' },
        sw('nightLights', 'Luzes noturnas na Terra', 'Night lights on Earth', 'Ilustrativas.', 'Illustrative.'),
        sw('naturalColor', 'Cores naturais em Urano e Netuno', 'Natural colours for Uranus and Neptune', 'Netuno fica quase tão pálido quanto Urano (Irwin et al., 2024).', 'Neptune becomes almost as pale as Uranus (Irwin et al., 2024).'),
        sw('eclipseShadows', 'Sombras de eclipses', 'Eclipse shadows', 'Visíveis apenas na escala relativa, onde a geometria é real.', 'Visible only at relative scale, where the geometry is real.'),
        sw('minimap', 'Minimapa', 'Minimap'),
        sw('animate', 'Animações de ambiente', 'Ambient animation', 'Cintilação e movimento das nuvens com o tempo pausado.', 'Twinkle and cloud motion while time is paused.'),
        sw('autoOrbit', 'Girar a câmera devagar quando parada', 'Slowly orbit the camera when idle'),
        sw('sunLock', 'Manter o Sol atrás da câmera ao seguir', 'Keep the Sun behind the camera when following', 'O lado iluminado fica sempre visível.', 'The lit side always stays in view.')));
  }
  function access(p) {
    const speech = typeof window !== 'undefined' && 'speechSynthesis' in window;
    put(p, h('div', { class: 'form-grid' },
      selectField(T('Movimento', 'Motion'), app.settings.motion, [{ value: 'system', label: T('Seguir o sistema', 'Follow the system') }, { value: 'reduce', label: T('Reduzir movimento', 'Reduce motion') }, { value: 'full', label: T('Movimento completo', 'Full motion') }], set('motion'),
        { hint: app.reducedMotion ? T('Movimento reduzido ativo: transições de câmera e de escala são instantâneas.', 'Reduced motion active: camera and scale transitions are instant.') : T('Transições de câmera e de escala são animadas.', 'Camera and scale transitions are animated.') }),
      rangeField(T('Tamanho do texto', 'Text size'), app.settings.textScale, { min: 0.9, max: 1.4, step: 0.05, format: (v) => percent(v, 0), onInput: set('textScale') }),
      selectField(T('Quantidade de rótulos', 'Label density'), app.eff.labelDensity, [{ value: 'few', label: T('Poucos', 'Few') }, { value: 'normal', label: T('Normal', 'Normal') }, { value: 'many', label: T('Muitos', 'Many') }], set('labelDensity'))));
    put(p, h('div', { class: 'switch-grid' },
      sw('contrast', 'Alto contraste', 'High contrast', 'Bordas e texto mais fortes na interface.', 'Stronger borders and text in the interface.'),
      sw('labels', 'Rótulos na cena', 'Labels in the scene'),
      sw('narration', 'Narração dos tours em voz alta', 'Read tours aloud', speech ? 'Usa a voz do próprio navegador; nada é enviado pela rede.' : 'Indisponível: este navegador não oferece síntese de voz. O texto dos tours continua visível.', speech ? 'Uses the browser\'s own voice; nothing is sent over the network.' : 'Unavailable: this browser has no speech synthesis. Tour text is still shown.', { disabled: !speech })));
    put(p, h('p', { class: 'hint', text: T('Tudo o que a cena 3D mostra também pode ser alcançado pelo navegador de corpos, pela busca e pelo inspetor, usando apenas o teclado.', 'Everything the 3D scene shows can also be reached through the body navigator, the search and the inspector, using the keyboard alone.') }));
  }
  function dataTab(p) {
    const ps = app.persist;
    put(p, h('p', { class: ps.available ? 'callout' : 'callout callout-warn' }, icon(ps.available ? 'check' : 'warning', 16), ' ', ps.available
      ? T('Preferências e coleções são salvas apenas neste navegador (armazenamento local). Nada é enviado pela rede.', 'Preferences and collections are saved in this browser only (local storage). Nothing is sent over the network.')
      : (ps.reason === 'disabled' ? T('O armazenamento foi desativado pelo endereço da página (modo de teste): nada será salvo.', 'Storage was turned off by the page address (test mode): nothing will be saved.') : T('O armazenamento local não está disponível neste navegador (modo privado ou bloqueado). Tudo funciona, mas nada é guardado ao fechar a página. Você ainda pode exportar um arquivo.', 'Local storage is not available in this browser (private mode or blocked). Everything works, but nothing is kept when the page closes. You can still export a file.'))));
    if (app.loadInfo.source === 'corrupt') put(p, h('p', { class: 'callout callout-warn', text: T('Os dados salvos anteriormente estavam ilegíveis e foram substituídos pelos padrões.', 'Previously saved data were unreadable and were replaced by the defaults.') }));
    put(p, h('div', { class: 'btn-col' },
      h('button', { type: 'button', class: 'btn', onclick: () => { d.close(); openCollections(app, 'data'); } }, icon('download', 16), T('Exportar ou importar dados…', 'Export or import data…')),
      h('button', { type: 'button', class: 'btn', onclick: async () => {
        if (!await confirmDialog({ title: T('Redefinir configurações?', 'Reset settings?'), message: T('Todas as preferências voltam ao padrão. Favoritos, pontos de vista, marcadores e diário são mantidos.', 'All preferences return to their defaults. Favourites, viewpoints, bookmarks and journal are kept.'), confirmLabel: T('Redefinir', 'Reset') })) return;
        app.resetSettings(); toast(T('Configurações redefinidas.', 'Settings reset.'), { kind: 'ok' });
      } }, icon('reset', 16), T('Redefinir configurações', 'Reset settings')),
      h('button', { type: 'button', class: 'btn', onclick: () => { app.resetView(); toast(T('Vista redefinida.', 'View reset.'), { kind: 'ok', timeout: 2500 }); } }, icon('home', 16), T('Redefinir a vista', 'Reset the view')),
      h('button', { type: 'button', class: 'btn', onclick: () => { app.resetSimulation(); toast(T('Simulação reiniciada na data e velocidade padrão.', 'Simulation reset to the default date and speed.'), { kind: 'ok', timeout: 3000 }); } }, icon('clock', 16), T('Reiniciar a simulação', 'Reset the simulation'))),
    h('p', { class: 'hint', text: T('São quatro ações diferentes: redefinir configurações, redefinir a vista, reiniciar a simulação e “Agora” (que apenas leva o relógio ao instante atual).', 'These are four different actions: reset settings, reset the view, reset the simulation and “Now” (which only takes the clock to the present instant).') }));
  }
  const tv = tabView([
    { id: 'general', label: T('Geral', 'General'), render: general }, { id: 'visual', label: T('Visual', 'Visual'), render: visual },
    { id: 'access', label: T('Acessibilidade', 'Accessibility'), render: access }, { id: 'data', label: T('Dados', 'Data'), render: dataTab },
  ], { initial: tab, onChange: (t) => { tab = t; }, label: T('Configurações', 'Settings') });
  put(d.body, tv.el);
  const off = [
    app.on('lang', () => { d.close(); openSettings(app, tab, '#set-lang'); }),
    app.on('settings', (s) => { if (s.key === 'preset' || s.key === '*' || s.key === 'motion' || s.key === 'quality') keepFocus(tv.panel, () => tv.refresh()); }),
    app.on('quality', () => { if (tab === 'visual') keepFocus(tv.panel, () => tv.refresh()); }),
  ];
  return d;
}

// ---------------------------------------------------------------------------------------------
const HELP_GROUPS = [['time', { pt: 'Tempo', en: 'Time' }], ['view', { pt: 'Vista e câmera', en: 'View and camera' }], ['layers', { pt: 'Camadas', en: 'Layers' }], ['tools', { pt: 'Ferramentas', en: 'Tools' }], ['app', { pt: 'Aplicativo', en: 'App' }]];

export function openHelp(app, initial = 'start') {
  const d = openDialog({ title: T('Ajuda', 'Help'), className: 'dialog-help', wide: true });
  const li = (pt, en) => h('li', { text: T(pt, en) });
  function start(p) {
    put(p, 
      h('h3', { class: 'sec-title', text: T('Mouse', 'Mouse') }), h('ul', { class: 'help-list' },
        li('Arraste para girar a vista em torno do corpo seguido.', 'Drag to rotate the view around the followed body.'), li('Use a roda para aproximar e afastar.', 'Use the wheel to zoom in and out.'),
        li('Arraste com o botão direito (ou com Shift) para deslocar a vista.', 'Drag with the right button (or with Shift) to pan the view.'), li('Clique em um corpo para selecioná-lo; clique duas vezes para ir até ele.', 'Click a body to select it; double-click to travel to it.')),
      h('h3', { class: 'sec-title', text: T('Toque', 'Touch') }), h('ul', { class: 'help-list' },
        li('Arraste com um dedo para girar; use dois dedos para aproximar (pinça) e deslocar.', 'Drag with one finger to rotate; use two fingers to zoom (pinch) and pan.'), li('Toque em um corpo para selecioná-lo; toque duas vezes para ir até ele.', 'Tap a body to select it; double-tap to travel to it.'),
        li('Se vários corpos estiverem juntos, aparece uma lista para você escolher.', 'If several bodies are close together, a list appears for you to choose from.')),
      h('h3', { class: 'sec-title', text: T('Teclado', 'Keyboard') }), h('ul', { class: 'help-list' },
        li('Com o foco na cena: setas giram, Shift + setas deslocam, + e − aproximam.', 'With focus on the scene: arrows rotate, Shift + arrows pan, + and − zoom.'), li('“/” ou Ctrl + K abrem a busca de corpos e comandos.', '“/” or Ctrl + K open the search for bodies and commands.'),
        li('Todos os corpos estão no navegador de corpos (tecla A) e seus dados no inspetor (tecla I).', 'Every body is in the body navigator (A key) and its data in the inspector (I key).'), li('Esc fecha o que estiver aberto e depois limpa a seleção.', 'Esc closes whatever is open and then clears the selection.')),
      h('h3', { class: 'sec-title', text: T('Duas escalas', 'Two scales') }), h('p', { text: T('Na escala de exploração, tamanhos e distâncias são comprimidos para que tudo caiba na tela: nada está em proporção. Na escala relativa, tudo fica em proporção real, e por isso os planetas viram pontos em um espaço quase vazio. O seletor fica no canto superior esquerdo da cena.', 'At exploration scale, sizes and distances are compressed so that everything fits on screen: nothing is in proportion. At relative scale everything is in true proportion, which is why planets become dots in almost empty space. The switch is in the top-left corner of the scene.') }),
      h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn', onclick: () => { d.close(); app.actions.run('learn.tours'); } }, icon('route', 16), T('Fazer um tour guiado', 'Take a guided tour')), h('button', { type: 'button', class: 'btn', onclick: () => { d.close(); app.actions.run('learn.about'); } }, icon('info', 16), T('Sobre este modelo', 'About this model'))));
  }
  function keys(p) {
    for (const [g, label] of HELP_GROUPS) {
      const rows = app.actions.list().filter((a) => a.group === g && a.keys && a.keys.length && a.id !== 'app.escape' && !a.id.startsWith('go.'));
      if (!rows.length) continue;
      put(p, h('h3', { class: 'sec-title', text: L(label) }), h('table', { class: 'keys' }, h('tbody', null, rows.map((a) => h('tr', null, h('th', { scope: 'row', text: app.actions.title(a.id) }), h('td', null, a.keys.map((k, i) => [i ? ' / ' : null, h('kbd', { text: keyLabel(k) })])))))));
    }
    put(p, h('h3', { class: 'sec-title', text: T('Outros', 'Other') }), h('table', { class: 'keys' }, h('tbody', null,
      h('tr', null, h('th', { scope: 'row', text: T('Fechar ou limpar a seleção', 'Close or clear the selection') }), h('td', null, h('kbd', { text: 'Esc' }))),
      h('tr', null, h('th', { scope: 'row', text: T('Ir para o Sol, um planeta (1–8) ou a Lua (9)', 'Go to the Sun, a planet (1–8) or the Moon (9)') }), h('td', null, h('kbd', { text: '0' }), ' – ', h('kbd', { text: '9' }))),
      h('tr', null, h('th', { scope: 'row', text: T('Girar / deslocar / aproximar (foco na cena)', 'Rotate / pan / zoom (focus on the scene)') }), h('td', null, h('kbd', { text: '← ↑ → ↓' }), ' / ', h('kbd', { text: 'Shift + ← ↑ → ↓' }), ' / ', h('kbd', { text: '+ −' }))))),
    h('p', { class: 'hint', text: T('Os atalhos de uma tecla não funcionam enquanto você digita em um campo.', 'Single-key shortcuts do not fire while you are typing in a field.') }));
  }
  put(d.body, tabView([{ id: 'start', label: T('Como usar', 'How to use'), render: start }, { id: 'keys', label: T('Atalhos de teclado', 'Keyboard shortcuts'), render: keys }], { initial, label: T('Ajuda', 'Help') }).el);
  return d;
}

/** First-visit welcome. Skipped for share links, for returning visitors and when ?intro=0 is present. */
export function maybeOnboard(app) {
  if (app.settings.onboardingDone || app.params.get('intro') === '0' || app.flags.fromLink) return null;
  const done = () => { if (!app.settings.onboardingDone) app.setSetting('onboardingDone', true); };
  const d = openDialog({ title: T('Bem-vindo ao Observatório do Sistema Solar', 'Welcome to the Solar System Observatory'), className: 'dialog-welcome', onClose: done, initialFocus: '.btn-primary' });
  const two = app.state.mode === '2d';
  put(d.body, 
    h('p', { class: 'lead', text: T('Um modelo interativo do Sistema Solar que roda inteiro no seu navegador: sem conta, sem anúncios e sem enviar dados.', 'An interactive model of the Solar System that runs entirely in your browser: no account, no ads and no data sent anywhere.') }),
    h('ul', { class: 'welcome-list' },
      h('li', null, icon('pan', 20), h('span', { text: two ? T('Arraste o mapa para mover e use a roda ou a pinça para aproximar.', 'Drag the map to move it and use the wheel or a pinch to zoom.') : T('Arraste para girar, use a roda ou a pinça para aproximar.', 'Drag to rotate, use the wheel or a pinch to zoom.') })),
      h('li', null, icon('target', 20), h('span', { text: T('Clique em um corpo para ver seus dados; clique duas vezes para ir até ele.', 'Click a body to see its data; double-click to travel to it.') })),
      h('li', null, icon('clock', 20), h('span', { text: T('O tempo corre a 1 dia por segundo. Pause, inverta ou mude a velocidade na barra inferior.', 'Time runs at 1 day per second. Pause, reverse or change the speed in the bottom bar.') })),
      h('li', null, icon('scale', 20), h('span', { text: T('Atenção: na escala de exploração nada está em proporção. Troque para a escala relativa para ver as proporções reais.', 'Note: at exploration scale nothing is in proportion. Switch to relative scale to see the true proportions.') }))),
    two ? h('p', { class: 'callout callout-warn', text: T('Este dispositivo não ofereceu gráficos 3D (WebGL): você está no modo 2D, com o mesmo modelo, dados e ferramentas.', 'This device did not provide 3D graphics (WebGL): you are in 2D mode, with the same model, data and tools.') }) : null,
    h('p', { class: 'hint', text: T('Órbitas e posições são aproximações educativas, e as superfícies são ilustrações geradas por código.', 'Orbits and positions are educational approximations, and surfaces are code-generated illustrations.') }));
  put(d.footer, 
    h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { app.setSetting('lang', getLang() === 'pt' ? 'en' : 'pt'); d.close(); app.settings.onboardingDone = false; maybeOnboard(app); } }, icon('globe', 16), T('English', 'Português')),
    h('button', { type: 'button', class: 'btn', onclick: () => { d.close(); app.actions.run('learn.tours'); } }, icon('route', 16), T('Fazer um tour', 'Take a tour')),
    h('button', { type: 'button', class: 'btn btn-primary', onclick: () => d.close() }, T('Começar a explorar', 'Start exploring')));
  return d;
}

// ---------------------------------------------------------------------------------------------
export function openShare(app) {
  const base = location.href.split('#')[0].split('?')[0];
  const url = `${base}#${encodeView(app.currentView())}`;
  const d = openDialog({ title: T('Compartilhar esta vista', 'Share this view'), className: 'dialog-share' });
  const out = h('p', { class: 'field-error', role: 'status' });
  const input = h('input', { type: 'text', class: 'input share-url', id: 'share-url', readonly: true, value: url, onfocus: () => input.select() });
  const copy = async () => {
    let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(url); ok = true; } } catch { ok = false; }
    if (!ok) { try { input.focus(); input.select(); ok = document.execCommand('copy'); } catch { ok = false; } }
    out.textContent = ok ? T('Link copiado para a área de transferência.', 'Link copied to the clipboard.') : T('Não foi possível copiar automaticamente. O link está selecionado: use Ctrl + C (ou ⌘ + C).', 'Could not copy automatically. The link is selected: use Ctrl + C (or ⌘ + C).');
    out.classList.toggle('is-ok', ok);
    if (ok) app.flags.shared = true;
  };
  const canShare = typeof navigator.share === 'function';
  put(d.body, 
    h('p', { text: T('O link reabre o observatório nesta mesma data, câmera, seleção, escala, referencial e velocidade.', 'The link reopens the observatory at this same date, camera, selection, scale, frame and speed.') }),
    h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'share-url', text: T('Link da vista', 'View link') }), input), out,
    h('p', { class: 'hint', text: T('O estado fica todo no próprio link (depois do “#”): nada é enviado a um servidor e nenhum dado pessoal é incluído. Favoritos, diário e configurações não fazem parte do link.', 'The state lives entirely in the link itself (after the “#”): nothing is sent to a server and no personal data is included. Favourites, journal and settings are not part of the link.') }),
    canShare ? null : h('p', { class: 'hint', text: T('O compartilhamento nativo do sistema não está disponível neste navegador; use “Copiar link”.', 'The system\'s native sharing is not available in this browser; use “Copy link”.') }));
  put(d.footer, 
    canShare ? h('button', { type: 'button', class: 'btn', onclick: async () => { try { await navigator.share({ title: T('Observatório do Sistema Solar', 'Solar System Observatory'), text: T(`Vista em ${dateUTC(app.clock.simMs)}`, `View at ${dateUTC(app.clock.simMs)}`), url }); app.flags.shared = true; } catch (err) { if (err && err.name !== 'AbortError') out.textContent = T('O compartilhamento nativo falhou. Copie o link.', 'Native sharing failed. Copy the link instead.'); } } }, icon('share', 16), T('Compartilhar…', 'Share…')) : null,
    h('button', { type: 'button', class: 'btn btn-primary', onclick: copy }, icon('copy', 16), T('Copiar link', 'Copy link')));
  return d;
}

// ---------------------------------------------------------------------------------------------
const IMPORT_ERRORS = {
  'not-json': { pt: 'O arquivo não é um JSON válido.', en: 'The file is not valid JSON.' }, 'not-ours': { pt: 'O arquivo não foi exportado por este observatório.', en: 'The file was not exported by this observatory.' },
  'newer-schema': { pt: 'O arquivo vem de uma versão mais nova deste aplicativo e não pode ser lido aqui.', en: 'The file comes from a newer version of this app and cannot be read here.' },
  'too-large': { pt: 'O arquivo é grande demais (limite de 4 MB).', en: 'The file is too large (4 MB limit).' }, empty: { pt: 'O arquivo está vazio.', en: 'The file is empty.' },
};

export function openCollections(app, initial = 'favorites') {
  const d = openDialog({ title: T('Coleções', 'Collections'), className: 'dialog-collections', wide: true });
  const empty = (ic, title, hint) => h('div', { class: 'empty' }, icon(ic, 28), h('p', { text: title }), h('p', { class: 'hint', text: hint }));
  const undoToast = (kind, r, label, redraw) => { if (r) toast(label, { action: { label: T('Desfazer', 'Undo'), run: () => { app.restoreItem(kind, r.item, r.index); redraw(); } } }); };

  /** Generic list for viewpoints, bookmarks and journal entries. */
  function itemList(host, kind, { title, sub, onGo, goLabel, rename = true }) {
    const draw = () => {
      if (!host.isConnected && host.parentNode === null) return;
      clear(host);
      const items = app.data[kind];
      if (!items.length) return;
      put(host, h('ul', { class: 'item-list' }, items.map((it) => {
        const name = title(it);
        const info = h('div', { class: 'item-info' }, h('strong', { class: 'item-title', text: name }), h('small', { class: 'hint', text: sub(it) }));
        const row = h('li', { class: 'item-row' }, info, h('div', { class: 'item-btns' },
          onGo ? h('button', { type: 'button', class: 'btn btn-small', 'aria-label': `${goLabel}: ${name}`, onclick: () => onGo(it) }, goLabel) : null,
          rename ? iconButton('note', { label: T(`Renomear ${name}`, `Rename ${name}`), class: 'btn-ghost', size: 16, onclick: () => {
            const inp = h('input', { type: 'text', class: 'input', value: it.name, maxlength: LIMITS.name, 'aria-label': T('Novo nome', 'New name') });
            const save = () => { if (app.renameItem(kind, it.id, inp.value)) announce(T('Nome alterado.', 'Name changed.')); draw(); };
            inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); draw(); } });
            info.replaceChildren(inp, h('button', { type: 'button', class: 'btn btn-small', onclick: save }, T('Salvar', 'Save'))); inp.focus(); inp.select();
          } }) : null,
          iconButton('trash', { label: T(`Excluir ${name}`, `Delete ${name}`), class: 'btn-ghost', size: 16, onclick: () => { const r = app.removeItem(kind, it.id); draw(); undoToast(kind, r, T(`“${name}” excluído.`, `“${name}” deleted.`), draw); } })));
        return row;
      })));
    };
    return draw;
  }

  function favorites(p) {
    const host = h('div');
    const draw = () => {
      clear(host);
      const favs = app.data.favorites.filter((id) => BODY[id]);
      if (!favs.length) { put(host, empty('star', T('Nenhum favorito ainda.', 'No favourites yet.'), T('Selecione um corpo e use a estrela no inspetor para guardá-lo aqui.', 'Select a body and use the star in the inspector to keep it here.'))); return; }
      put(host, h('ul', { class: 'item-list' }, favs.map((id) => h('li', { class: 'item-row' },
        h('div', { class: 'item-info item-body' }, bodyDot(id, 16), h('div', null, h('strong', { text: nameOf(id) }), h('small', { class: 'hint', text: subtitleOf(id) }))),
        h('div', { class: 'item-btns' }, h('button', { type: 'button', class: 'btn btn-small', 'aria-label': T(`Ir até ${nameOf(id)}`, `Go to ${nameOf(id)}`), onclick: () => { d.close(); app.select(id, { focus: true }); } }, T('Ir até', 'Go to')),
          iconButton('trash', { label: T(`Remover ${nameOf(id)} dos favoritos`, `Remove ${nameOf(id)} from favourites`), class: 'btn-ghost', size: 16, onclick: () => { app.toggleFavorite(id); draw(); toast(T(`${nameOf(id)} removido dos favoritos.`, `${nameOf(id)} removed from favourites.`), { action: { label: T('Desfazer', 'Undo'), run: () => { if (!app.isFavorite(id)) app.toggleFavorite(id); draw(); } } }); } }))))));
    };
    put(p, host); draw();
  }
  function viewpoints(p) {
    const host = h('div'), name = h('input', { type: 'text', class: 'input', id: 'vp-name', maxlength: LIMITS.name, autocomplete: 'off', placeholder: T('Ex.: Saturno de perfil', 'E.g. Saturn edge-on') });
    const can3d = app.state.mode === '3d' && !!app.engine;
    const drawList = itemList(host, 'viewpoints', { title: (v) => v.name, sub: (v) => `${v.cam.focus ? nameOf(v.cam.focus) : T('câmera livre', 'free camera')} · ${v.simMs !== null ? dateUTC(v.simMs) : '—'} · ${v.scale === 'relative' ? T('escala relativa', 'relative scale') : T('escala de exploração', 'exploration scale')}`,
      goLabel: T('Abrir', 'Open'), onGo: (v) => { d.close(); app.applyViewpoint(v.id); toast(T(`Ponto de vista “${v.name}” aberto (data incluída).`, `Viewpoint “${v.name}” opened (date included).`), { kind: 'ok', timeout: 3200 }); } });
    const draw = () => { drawList(); if (!app.data.viewpoints.length) put(host, empty('camera', T('Nenhum ponto de vista salvo.', 'No saved viewpoints.'), T('Um ponto de vista guarda a câmera, a data, a escala e o referencial.', 'A viewpoint stores the camera, the date, the scale and the frame.'))); };
    put(p, h('form', { class: 'form form-inline', onsubmit: (e) => {
      e.preventDefault();
      const vp = app.addViewpoint(name.value);
      if (!vp) { toast(app.data.viewpoints.length >= LIMITS.viewpoints ? T(`Limite de ${LIMITS.viewpoints} pontos de vista atingido.`, `Limit of ${LIMITS.viewpoints} viewpoints reached.`) : T('Não foi possível salvar esta vista.', 'Could not save this view.'), { kind: 'warn' }); return; }
      name.value = ''; draw(); announce(T(`Ponto de vista salvo: ${vp.name}.`, `Viewpoint saved: ${vp.name}.`));
    } }, h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'vp-name', text: T('Nome do ponto de vista', 'Viewpoint name') }), name),
    h('button', { type: 'submit', class: 'btn btn-primary', disabled: !can3d || null }, icon('camera', 16), T('Salvar vista atual', 'Save current view'))),
    can3d ? null : h('p', { class: 'hint', text: T('Pontos de vista guardam a câmera 3D e não podem ser criados no modo 2D.', 'Viewpoints store the 3D camera and cannot be created in 2D mode.') }), host);
    draw();
  }
  function bookmarks(p) {
    const host = h('div'), name = h('input', { type: 'text', class: 'input', id: 'cbm-name', maxlength: LIMITS.name, autocomplete: 'off', placeholder: dateUTC(app.clock.simMs) });
    const drawList = itemList(host, 'bookmarks', { title: (b) => b.name, sub: (b) => dateUTC(b.simMs), goLabel: T('Ir', 'Go'), onGo: (b) => { d.close(); app.jumpTo(b.simMs, 'bookmark'); toast(T(`Relógio em ${dateUTC(b.simMs)}.`, `Clock at ${dateUTC(b.simMs)}.`), { kind: 'ok', timeout: 3000 }); } });
    const draw = () => { drawList(); if (!app.data.bookmarks.length) put(host, empty('pin', T('Nenhum marcador de tempo.', 'No time bookmarks.'), T('Um marcador guarda um instante da simulação para você voltar a ele.', 'A bookmark stores an instant of the simulation so that you can return to it.'))); };
    put(p, h('form', { class: 'form form-inline', onsubmit: (e) => { e.preventDefault(); const bm = app.addBookmark(name.value); if (!bm) { toast(T(`Limite de ${LIMITS.bookmarks} marcadores atingido.`, `Limit of ${LIMITS.bookmarks} bookmarks reached.`), { kind: 'warn' }); return; } name.value = ''; draw(); announce(T(`Marcador salvo: ${bm.name}.`, `Bookmark saved: ${bm.name}.`)); } },
      h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'cbm-name', text: T('Nome do marcador (opcional)', 'Bookmark name (optional)') }), name),
      h('button', { type: 'submit', class: 'btn btn-primary' }, icon('pin', 16), T('Marcar instante atual', 'Bookmark current instant'))), host);
    draw();
  }
  function journal(p) {
    const host = h('div'), count = h('small', { class: 'hint' });
    // an unsaved note is kept as a draft on the app, so closing the dialog (Escape, rotation, backdrop) never loses it
    const text = h('textarea', { class: 'input textarea', id: 'jn-text', rows: 3, maxlength: LIMITS.note, placeholder: T('O que você observou?', 'What did you observe?'), oninput: () => { app.noteDraft = text.value; count.textContent = `${text.value.length} / ${LIMITS.note}`; } });
    text.value = app.noteDraft || '';
    count.textContent = `${text.value.length} / ${LIMITS.note}${text.value ? T(' · rascunho recuperado', ' · draft restored') : ''}`;
    const drawList = itemList(host, 'journal', { rename: false, title: (j) => j.text, sub: (j) => `${j.simMs !== null ? `${T('Simulação', 'Simulation')}: ${dateUTC(j.simMs)}` : ''}${j.focus ? ` · ${nameOf(j.focus)}` : ''}${j.created ? ` · ${T('anotado em', 'written on')} ${new Date(j.created).toLocaleDateString(getLang() === 'pt' ? 'pt-BR' : 'en-US')}` : ''}`,
      goLabel: T('Rever', 'Revisit'), onGo: (j) => { d.close(); if (j.simMs !== null) app.jumpTo(j.simMs, 'journal'); if (j.focus) app.select(j.focus, { focus: true }); } });
    const draw = () => { drawList(); if (!app.data.journal.length) put(host, empty('note', T('O diário de observação está vazio.', 'The observation journal is empty.'), T('Cada anotação guarda a data da simulação e o corpo selecionado.', 'Each note stores the simulation date and the selected body.'))); };
    put(p, h('form', { class: 'form', onsubmit: (e) => { e.preventDefault(); if (!text.value.trim()) { text.focus(); announce(T('Escreva algo antes de salvar.', 'Write something before saving.'), true); return; } const j = app.addJournal(text.value); if (!j) { toast(T(`Limite de ${LIMITS.journal} anotações atingido.`, `Limit of ${LIMITS.journal} notes reached.`), { kind: 'warn' }); return; } text.value = ''; app.noteDraft = ''; count.textContent = `0 / ${LIMITS.note}`; draw(); announce(T('Anotação salva.', 'Note saved.')); } },
      h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'jn-text', text: T('Nova anotação', 'New note') }), text, count),
      h('div', { class: 'btn-row btn-row-end' }, h('button', { type: 'submit', class: 'btn btn-primary' }, icon('note', 16), T('Salvar anotação', 'Save note')))), host);
    draw();
  }
  function dataTab(p) {
    const report = h('div', { class: 'import-report', role: 'status', 'aria-live': 'polite' });
    const file = h('input', { type: 'file', id: 'imp-file', class: 'input', accept: 'application/json,.json' });
    let mode = 'merge';
    const radio = (value, label, hint) => h('label', { class: 'radio' }, h('input', { type: 'radio', name: 'imp-mode', value, checked: value === mode, onchange: () => { mode = value; } }), h('span', null, label, h('small', { class: 'hint', text: hint })));
    const doImport = async () => {
      clear(report);
      const f = file.files && file.files[0];
      if (!f) { put(report, h('p', { class: 'field-error', text: T('Escolha um arquivo primeiro.', 'Choose a file first.') })); file.focus(); return; }
      if (f.size > 4_000_000) { put(report, h('p', { class: 'field-error', text: L(IMPORT_ERRORS['too-large']) })); return; }
      let text;
      try { text = await f.text(); } catch { put(report, h('p', { class: 'field-error', text: T('Não foi possível ler o arquivo.', 'The file could not be read.') })); return; }
      if (mode === 'replace' && !await confirmDialog({ title: T('Substituir todos os dados?', 'Replace all data?'), message: T('Suas configurações e coleções atuais serão trocadas pelas do arquivo.', 'Your current settings and collections will be replaced by those in the file.'), confirmLabel: T('Substituir', 'Replace'), danger: true })) return;
      const r = app.importData(text, mode);
      if (!r.ok) { put(report, h('p', { class: 'field-error', text: `${T('Importação recusada', 'Import refused')}: ${L(IMPORT_ERRORS[r.error] || IMPORT_ERRORS['not-ours'])} ${T('Nada foi alterado.', 'Nothing was changed.')}` })); return; }
      const dd = r.data;
      put(report, h('p', { class: 'callout' }, icon('check', 16), ' ', T(`Importação concluída: ${dd.favorites.length} favorito(s), ${dd.viewpoints.length} ponto(s) de vista, ${dd.bookmarks.length} marcador(es) e ${dd.journal.length} anotação(ões) lidos do arquivo.`, `Import complete: ${dd.favorites.length} favourite(s), ${dd.viewpoints.length} viewpoint(s), ${dd.bookmarks.length} bookmark(s) and ${dd.journal.length} note(s) read from the file.`)));
      if (r.issues.length) put(report, h('p', { class: 'hint', text: T(`${r.issues.length} item(ns) inválido(s) ou desconhecido(s) foram ignorados: `, `${r.issues.length} invalid or unknown item(s) were ignored: `) + [...new Set(r.issues)].slice(0, 12).join(', ') + (new Set(r.issues).size > 12 ? '…' : '') }));
      file.value = '';
    };
    put(p, 
      h('h3', { class: 'sec-title', text: T('Exportar', 'Export') }),
      h('p', { text: T('Gera um arquivo JSON com suas configurações, favoritos, pontos de vista, marcadores, diário e progresso. O arquivo é criado no seu dispositivo; nada é enviado.', 'Creates a JSON file with your settings, favourites, viewpoints, bookmarks, journal and progress. The file is created on your device; nothing is uploaded.') }),
      h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { downloadBlob(new Blob([app.exportData()], { type: 'application/json' }), `observatorio-dados-${new Date().toISOString().slice(0, 10)}.json`); announce(T('Arquivo exportado.', 'File exported.')); } }, icon('download', 16), T('Exportar arquivo JSON', 'Export JSON file'))),
      h('h3', { class: 'sec-title', text: T('Importar', 'Import') }),
      h('div', { class: 'field' }, h('label', { class: 'field-label', for: 'imp-file', text: T('Arquivo exportado por este observatório (.json)', 'File exported by this observatory (.json)') }), file),
      h('fieldset', { class: 'fieldset' }, h('legend', { text: T('Como importar', 'How to import') }),
        radio('merge', T('Mesclar', 'Merge'), T('Mantém o que você já tem e acrescenta o que há no arquivo.', 'Keeps what you already have and adds what is in the file.')),
        radio('replace', T('Substituir', 'Replace'), T('Troca tudo pelo conteúdo do arquivo.', 'Replaces everything with the contents of the file.'))),
      h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn', onclick: doImport }, icon('upload', 16), T('Importar', 'Import'))), report,
      h('h3', { class: 'sec-title', text: T('Apagar', 'Erase') }),
      h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn btn-danger', onclick: async () => {
        if (!await confirmDialog({ title: T('Apagar todos os dados locais?', 'Erase all local data?'), message: T('Configurações, favoritos, pontos de vista, marcadores, diário e progresso serão apagados deste navegador. Esta ação não pode ser desfeita.', 'Settings, favourites, viewpoints, bookmarks, journal and progress will be erased from this browser. This cannot be undone.'), confirmLabel: T('Apagar tudo', 'Erase everything'), danger: true })) return;
        app.clearData(); toast(T('Dados locais apagados.', 'Local data erased.'), { kind: 'ok' }); d.close();
      } }, icon('trash', 16), T('Apagar todos os dados locais', 'Erase all local data'))),
      app.persist.available ? null : h('p', { class: 'callout callout-warn', text: T('O armazenamento local não está disponível: use a exportação para guardar seus dados.', 'Local storage is not available: use the export to keep your data.') }));
  }
  const n = (k) => (app.data[k].length ? ` (${app.data[k].length})` : '');
  put(d.body, tabView([
    { id: 'favorites', label: T('Favoritos', 'Favourites') + n('favorites'), render: favorites }, { id: 'viewpoints', label: T('Pontos de vista', 'Viewpoints') + n('viewpoints'), render: viewpoints },
    { id: 'bookmarks', label: T('Marcadores', 'Bookmarks') + n('bookmarks'), render: bookmarks }, { id: 'journal', label: T('Diário', 'Journal') + n('journal'), render: journal },
    { id: 'data', label: T('Exportar e importar', 'Export and import'), render: dataTab },
  ], { initial, label: T('Coleções', 'Collections') }).el);
  return d;
}
