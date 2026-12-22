// Brazilian Portuguese and English, following the browser language.

export type Lang = 'en' | 'pt';

export const lang: Lang = (navigator.languages?.[0] ?? navigator.language ?? 'en').toLowerCase().startsWith('pt') ? 'pt' : 'en';

const STRINGS = {
  overview: { en: 'Overview', pt: 'Visão geral' },
  overviewTip: { en: 'Back to the whole system (H)', pt: 'Voltar ao sistema inteiro (H)' },
  explore: { en: 'Exploration', pt: 'Exploração' },
  exploreTip: { en: 'Bodies enlarged and closer, easy to travel', pt: 'Corpos ampliados e próximos, fácil de viajar' },
  proportional: { en: 'Proportional', pt: 'Proporcional' },
  proportionalTip: { en: 'True sizes and true distances', pt: 'Tamanhos e distâncias reais' },
  play: { en: 'Play (Space)', pt: 'Tocar (Espaço)' },
  pause: { en: 'Pause (Space)', pt: 'Pausar (Espaço)' },
  speed: { en: 'Simulation speed', pt: 'Velocidade da simulação' },
  enterSandbox: { en: 'Enter sandbox', pt: 'Entrar no sandbox' },
  enterSandboxTip: { en: 'Make this system yours', pt: 'Transforme este sistema no seu' },
  paused: { en: 'Paused', pt: 'Pausado' },
  clearAll: { en: 'Clear all', pt: 'Limpar tudo' },
  clearAllTip: { en: 'Remove everything, the Sun included', pt: 'Remove tudo, inclusive o Sol' },
  restart: { en: 'Restart', pt: 'Reiniciar' },
  restartTip: { en: 'Back to the copy you entered with', pt: 'Volta à cópia com que você entrou' },
  leave: { en: 'Leave', pt: 'Sair' },
  leaveTip: { en: 'Return to the untouched observatory', pt: 'Volta ao observatório intacto' },
  loadingMaps: { en: 'Loading planet maps', pt: 'Carregando mapas planetários' },
  loadingStars: { en: 'Charting the stars', pt: 'Mapeando as estrelas' },
  loadingShaders: { en: 'Preparing the light', pt: 'Preparando a luz' },
  loadingMatter: { en: 'Settling planetary interiors', pt: 'Assentando interiores planetários' },
  replay: { en: 'Replay', pt: 'Replay' },
  replayTip: { en: 'Watch the last seconds again, slowly, from any angle', pt: 'Reveja os últimos segundos, devagar, de qualquer ângulo' },
  replayEmptyTip: { en: 'Nothing to watch again yet', pt: 'Ainda não há nada para rever' },
  backToNow: { en: 'Back to now', pt: 'Voltar ao agora' },
  replayCloseTip: { en: 'Return to the present, exactly as it was (Esc)', pt: 'Volta ao presente, exatamente como estava (Esc)' },
  replayScrubTip: { en: 'Drag to any instant of the last seconds', pt: 'Arraste para qualquer instante dos últimos segundos' },
  replaySpeed: { en: 'Playback speed', pt: 'Velocidade do replay' },
  replayHint: { en: 'Drag to look around · scroll to move closer', pt: 'Arraste para olhar em volta · role para aproximar' },
  now: { en: 'now', pt: 'agora' },
  tutorialTip: { en: 'Run the first lesson again', pt: 'Refazer a primeira lição' },
  coachPick: { en: 'Click the practice planet.', pt: 'Clique no planeta de treino.' },
  coachPull: { en: 'Press the small ring beside it, drag away from the Earth and let go.', pt: 'Aperte o pequeno anel ao lado, arraste para longe da Terra e solte.' },
  coachMiss: { en: 'That one misses. It is back in place: aim at the Earth again.', pt: 'Esse passa direto. Ele voltou ao lugar: mire na Terra de novo.' },
  coachWatch: { en: 'The clock slows by itself for the impact. Drag with the right button to look around, scroll to get closer.', pt: 'O relógio desacelera sozinho no impacto. Arraste com o botão direito para olhar em volta, role para aproximar.' },
  coachTools: { en: 'Twenty tools live down here, and each one explains itself in its panel.', pt: 'Vinte ferramentas ficam aqui embaixo, e cada uma se explica no próprio painel.' },
  flyTip: { en: 'Fly there', pt: 'Ir até lá' },
  sceneTip: { en: 'Load this scene', pt: 'Carregar este cenário' },
  coachSkip: { en: 'Skip', pt: 'Pular' },
  coachSkipTip: { en: 'Close the lesson', pt: 'Fechar a lição' },
  coachNext: { en: 'Next', pt: 'Próximo' },
  coachNextTip: { en: 'See where the tools are', pt: 'Ver onde ficam as ferramentas' },
  coachDone: { en: 'Done', pt: 'Concluir' },
  coachDoneTip: { en: 'Close the lesson', pt: 'Fechar a lição' },
  scenarios: { en: 'Scenarios', pt: 'Cenários' },
  scenariosTip: { en: 'Twelve situations, one click each', pt: 'Doze situações, um clique cada' },
  noGpuTitle: { en: 'Orbitarium needs WebGPU', pt: 'O Orbitarium precisa de WebGPU' },
  noGpuBody: {
    en: 'This browser cannot reach your graphics card through WebGPU. Open it in a recent version of Chrome or Edge on a computer with a dedicated graphics card, and keep hardware acceleration turned on.',
    pt: 'Este navegador não consegue usar sua placa de vídeo via WebGPU. Abra em uma versão recente do Chrome ou Edge, num computador com placa de vídeo dedicada, com a aceleração de hardware ligada.',
  },
  lost: { en: 'The graphics device was reset. Restoring…', pt: 'A placa de vídeo foi reiniciada. Restaurando…' },
  failed: { en: 'Something went wrong while starting', pt: 'Algo deu errado ao iniciar' },
  skip: { en: 'Press any key to skip', pt: 'Pressione qualquer tecla para pular' },
} satisfies Record<string, Record<Lang, string>>;

export type Key = keyof typeof STRINGS;
export const t = (key: Key): string => STRINGS[key][lang];



export const stepLabel = (n: number): string => (lang === 'pt' ? `Passo ${n} de 4` : `Step ${n} of 4`);

/** How long ago an instant of the replay was. */
export const agoLabel = (seconds: number): string => {
  if (seconds < 0.05) return t('now');
  const v = seconds.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return lang === 'pt' ? `há ${v} s` : `${v} s ago`;
};

/** A span of simulated time in plain words. */
export function duration(seconds: number): string {
  const s = Math.abs(seconds);
  const pt = lang === 'pt';
  const fmt = (v: number) => {
    const r = v < 10 ? Math.round(v * 10) / 10 : Math.round(v);
    return r.toLocaleString(pt ? 'pt-BR' : 'en-US');
  };
  const unit = (v: number, one: string, many: string) => {
    const r = v < 10 ? Math.round(v * 10) / 10 : Math.round(v);
    return `${fmt(v)} ${r === 1 ? one : many}`;
  };
  if (s < 90) return unit(s, pt ? 'segundo' : 'second', pt ? 'segundos' : 'seconds');
  if (s < 3600 * 0.98) return unit(s / 60, pt ? 'minuto' : 'minute', pt ? 'minutos' : 'minutes');
  if (s < 86400 * 0.98) return unit(s / 3600, pt ? 'hora' : 'hour', pt ? 'horas' : 'hours');
  if (s < 86400 * 29) return unit(s / 86400, pt ? 'dia' : 'day', pt ? 'dias' : 'days');
  if (s < 31557600 * 0.98) return unit(s / 2629800, pt ? 'mês' : 'month', pt ? 'meses' : 'months');
  return unit(s / 31557600, pt ? 'ano' : 'year', pt ? 'anos' : 'years');
}

export const rateLabel = (rate: number): string => `1 ${lang === 'pt' ? 'segundo' : 'second'} = ${duration(rate)}`;
