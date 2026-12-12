// Minimal bilingual layer. pt-BR is the default language; English is complete.
// T(pt, en) picks a literal; L({pt, en}) picks from a content object. No string tables to drift.
let lang = 'pt';
const listeners = new Set();

export const LANGS = ['pt', 'en'];
export const getLang = () => lang;
export function setLang(l) {
  if (!LANGS.includes(l) || l === lang) return;
  lang = l;
  if (typeof document !== 'undefined') document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en';
  for (const f of listeners) f(l);
}
export const onLang = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const T = (pt, en) => (lang === 'pt' ? pt : en);
export const L = (o) => (o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.en ?? o.pt ?? ''));
export const locale = () => (lang === 'pt' ? 'pt-BR' : 'en-US');
