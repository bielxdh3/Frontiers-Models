// Application bootstrap: create the App, mount the interface, apply a share link (if any), run the
// loading overlay until the first textures exist, then hand over to the user.
import { App } from './app/app.js';
import { decodeView } from './app/persist.js';
import { toast, announce } from './app/dom.js';
import { mountUI } from './ui/shell.js';
import { maybeOnboard } from './ui/dialogs.js';
import { T } from './i18n.js';

const boot = document.getElementById('boot');
const bootTitle = document.getElementById('boot-title'), bootText = document.getElementById('boot-text'), bootFill = document.getElementById('boot-fill');
const root = document.getElementById('app');
const FIRST_TEXTURES = 11;                 // Sun, planets and Moon come first in the bake order
const BOOT_MAX_MS = 6000;                  // never hold the interface back longer than this

function fatal(err) {
  console.error(err);
  window.__bootError = String(err && err.message ? err.message : err);
  const card = document.createElement('div');
  card.className = 'fatal-card';
  const h = document.createElement('h1'); h.textContent = T('O observatório não pôde iniciar', 'The observatory could not start');
  const p = document.createElement('p'); p.textContent = T('Ocorreu um erro inesperado ao preparar a página. Seus dados salvos não foram alterados.', 'An unexpected error occurred while preparing the page. Your saved data were not changed.');
  const pre = document.createElement('pre'); pre.textContent = window.__bootError;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-primary'; b.textContent = T('Recarregar a página', 'Reload the page'); b.onclick = () => location.reload();
  card.append(h, p, pre, b);
  const panel = document.createElement('div'); panel.className = 'fatal'; panel.setAttribute('role', 'alert'); panel.append(card);
  document.body.append(panel);
  if (boot) boot.remove();
  b.focus();
}

function start() {
  const params = new URLSearchParams(location.search);
  const app = new App(params);
  const title = () => { document.title = T('Observatório do Sistema Solar', 'Solar System Observatory'); };
  title();
  bootTitle.textContent = document.title;
  bootText.textContent = T('Preparando o observatório…', 'Preparing the observatory…');

  const hadHash = location.hash.length > 1;
  const shared = decodeView(location.hash);
  if (shared) app.flags.fromLink = true;

  root.hidden = false;                       // the stage needs real layout before the engine measures its canvas
  const ui = mountUI(app, root);
  app.applySettings();
  if (app.engine) app.engine.resize();
  window.__app = app; window.__ui = ui;

  // initial view: the inner system, or whatever the share link describes
  app.viewPreset('inner');
  if (app.engine) app.rig.settle();
  if (shared) {
    if (app.loadInfo.source === 'stored') delete shared.lang;      // a link never overrides a language the visitor already chose
    app.applyView(shared, { instant: true });
  }
  app.on('lang', title);

  // ---- loading overlay ------------------------------------------------------------------------
  let bootDone = false, t0 = performance.now();
  const finish = () => {
    if (bootDone) return; bootDone = true;
    window.__appReady = true;
    boot.classList.add('out');
    setTimeout(() => boot.remove(), app.reducedMotion ? 0 : 380);
    announce(app.state.mode === '2d' ? T('Observatório pronto, em modo 2D.', 'Observatory ready, in 2D mode.') : T('Observatório pronto.', 'Observatory ready.'));
    notices();
    maybeOnboard(app);
  };
  app.on('bake', (d) => {
    if (bootDone) return;
    if (d.idle) { if (app.ready) finish(); return; }
    const need = Math.min(FIRST_TEXTURES, d.total || FIRST_TEXTURES);
    bootFill.style.width = `${Math.min(100, Math.round((d.done / need) * 100))}%`;
    bootText.textContent = T(`Gerando as superfícies dos planetas… ${Math.min(d.done, need)} de ${need}`, `Generating planet surfaces… ${Math.min(d.done, need)} of ${need}`);
    if (app.ready && d.done >= need) finish();
  });
  app.on('ready', () => {
    if (app.state.mode === '2d' || !app.engine) { finish(); return; }
    const e = app.engine;
    if (app.baked || (!e.baking && e.bakeDone >= e.bakeTotal) || e.bakeDone >= FIRST_TEXTURES) finish();
    else setTimeout(finish, Math.max(0, BOOT_MAX_MS - (performance.now() - t0)));
  });

  function notices() {
    const info = app.loadInfo;
    if (info.source === 'corrupt') toast(T('Os dados salvos neste navegador estavam ilegíveis e foram substituídos pelos padrões.', 'The data saved in this browser were unreadable and were replaced by the defaults.'), { kind: 'warn', timeout: 9000 });
    else if (info.source === 'unavailable') toast(app.persist.reason === 'disabled'
      ? T('Armazenamento desativado pelo endereço da página: nada será salvo nesta sessão.', 'Storage turned off by the page address: nothing will be saved in this session.')
      : T('O armazenamento local não está disponível: tudo funciona, mas preferências e coleções não serão guardadas ao fechar a página.', 'Local storage is not available: everything works, but preferences and collections will not be kept when the page closes.'), { kind: 'info', timeout: 9000 });
    else if (info.issues.length) toast(T(`${info.issues.length} item(ns) salvo(s) estava(m) inválido(s) e foi(ram) ignorado(s).`, `${info.issues.length} saved item(s) were invalid and were ignored.`), { kind: 'info', timeout: 7000 });
    if (shared && shared.issues.length) toast(T('Parte do link de vista não pôde ser lida e foi ignorada.', 'Part of the view link could not be read and was ignored.'), { kind: 'warn', timeout: 7000 });
    else if (shared) toast(T('Vista aberta a partir de um link compartilhado.', 'View opened from a shared link.'), { kind: 'ok', timeout: 3600 });
    else if (hadHash && /(^|[#&])v=/.test(location.hash)) toast(T('O link de vista é inválido ou de uma versão desconhecida. Abrindo a vista padrão.', 'The view link is invalid or from an unknown version. Opening the default view.'), { kind: 'warn', timeout: 7000 });
  }

  // a share link pasted into the address bar of a tab that is already open
  window.addEventListener('hashchange', () => {
    const v = decodeView(location.hash);
    if (!v) return;
    delete v.lang;
    app.applyView(v, { instant: app.reducedMotion });
    toast(T('Vista aberta a partir de um link compartilhado.', 'View opened from a shared link.'), { kind: 'ok', timeout: 3600 });
  });
  // flush the debounced save when the page is hidden or closed
  window.addEventListener('pagehide', () => app.saveNow());
  document.addEventListener('visibilitychange', () => { if (document.hidden) app.saveNow(); });

  app.start();
}

window.addEventListener('unhandledrejection', (e) => { console.error('unhandled rejection', e.reason); });
try { start(); } catch (err) { fatal(err); }
