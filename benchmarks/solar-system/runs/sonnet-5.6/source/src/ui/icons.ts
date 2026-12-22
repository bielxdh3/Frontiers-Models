// One icon style: 24px grid, 1.6px round strokes, currentColor.

const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  back: svg('<path d="M14.5 6 8.5 12l6 6"/>'),
  play: svg('<path d="M8 5.8v12.4a.8.8 0 0 0 1.2.7l9.6-6.2a.8.8 0 0 0 0-1.4L9.2 5.1a.8.8 0 0 0-1.2.7Z"/>'),
  pause: svg('<path d="M9 6v12M15 6v12"/>'),
  sandbox: svg('<path d="M12 3.5 19.5 8v8L12 20.5 4.5 16V8Z"/><path d="M4.8 8.2 12 12.3l7.2-4.1M12 12.3v8"/>'),
  close: svg('<path d="M7 7l10 10M17 7 7 17"/>'),
  replay: svg('<path d="M5.2 12a6.8 6.8 0 1 0 2.2-5"/><path d="M5 4v4.2h4.2"/><path d="M10.4 9.3v5.4l4.4-2.7Z"/>'),
  scenarios: svg('<circle cx="9.5" cy="14" r="5.5"/><circle cx="17.5" cy="7" r="3"/>'),
  help: svg('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .8-1 1.5v.3M12 16.8v.1"/>'),
};

export type IconName = keyof typeof ICONS;
