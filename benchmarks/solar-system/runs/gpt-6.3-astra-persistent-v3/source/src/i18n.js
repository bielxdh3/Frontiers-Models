import { catalog } from './catalog.js'
export const pt = /^pt\b/i.test(navigator.language)
export const locale = pt ? 'pt-BR' : 'en-US'
export const t = (en, br) => (pt ? br : en)
export const number = (n, d = 0) => new Intl.NumberFormat(locale, { maximumFractionDigits: d }).format(n)
export const name = (b) => b.name || catalog[b.key][pt ? 'pt' : 'en']
export const fact = (b) => catalog[b.key][pt ? 'ptDetail' : 'detail']
export const duration = (seconds, brief = false) => {
  const days = seconds / 86400,
    hours = seconds / 3600
  if (days >= 730) return number(days / 365.25, 1) + ' ' + t('years', 'anos')
  if (days >= 2) return number(days, 1) + ' ' + t('days', 'dias')
  if (days >= 0.9999 && days <= 1.001) return t('1 day', '1 dia')
  if (hours >= 1) {
    const h = Math.floor(hours),
      m = Math.round((hours - h) * 60)
    if (m === 60) return h + 1 + ' h'
    return (brief ? number(hours, 1) : h) + ' h' + (brief || m === 0 ? '' : ' ' + m + ' min')
  }
  if (seconds >= 60) return number(seconds / 60, 1) + ' min'
  return number(seconds, seconds < 10 ? 2 : 1) + ' s'
}
export const controlText = {
  home: [
    'home',
    t('Overview', 'Visão geral'),
    t('Return to the whole system · Home', 'Ver todo o sistema · Home'),
  ],
  explore: [
    '',
    t('Exploration', 'Exploração'),
    t('Enlarge distant worlds for travel', 'Ampliar mundos distantes para explorar'),
  ],
  true: [
    '',
    t('Proportional', 'Proporcional'),
    t('Show true sizes and distances', 'Ver tamanhos e distâncias reais'),
  ],
  sandbox: [
    'sandbox',
    t('Enter sandbox', 'Entrar no sandbox'),
    t('Experiment on a copy of this system', 'Experimente com uma cópia do sistema'),
  ],
  help: ['help', '', t('How to throw a planet', 'Como lançar um planeta')],
  clear: ['clear', t('Clear all', 'Limpar tudo'), t('Start in empty space', 'Começar no espaço vazio')],
  restart: [
    'restart',
    t('Restart', 'Reiniciar'),
    t('Restore your starting copy', 'Restaurar a cópia inicial'),
  ],
  leave: ['leave', t('Leave', 'Sair'), t('Return to observation', 'Voltar à observação')],
  replay: [
    'replay',
    t('Replay', 'Rever'),
    t('Watch the last moments in slow motion', 'Rever os últimos momentos em câmera lenta'),
  ],
  scenarios: [
    'scenarios',
    t('Scenarios', 'Cenários'),
    t('Open the twelve starting scenes', 'Abrir as doze cenas iniciais'),
  ],
}
