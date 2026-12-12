import { names, type Id, type Pair, type Region } from './science/catalog'
export type Lang = 'pt' | 'en'
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
export const has = (s: string, query: string) => fold(s).includes(fold(query))
const digits: Record<string, Intl.NumberFormat> = {}
const dates: Record<string, Intl.DateTimeFormat> = {}
export function number(n: number, lang: Lang, places = 2) {
  if (!Number.isFinite(n)) return '—'
  const key = lang + places
  return (digits[key] ??= new Intl.NumberFormat(lang === 'pt' ? 'pt-BR' : 'en-US', {
    maximumFractionDigits: places,
  })).format(n)
}
export function sci(n: number, lang: Lang) {
  if (!Number.isFinite(n)) return '—'
  if (n === 0 || (Math.abs(n) >= 0.001 && Math.abs(n) < 1e7)) return number(n, lang, 4)
  const [base, pow] = n.toExponential(4).split('e')
  return (
    number(+base, lang, 4) +
    ' × 10' +
    String(+pow)
      .split('')
      .map(c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)])
      .join('')
  )
}
export const iso = (t: number) => new Date(t).toISOString()
export function calendar(t: number, lang: Lang, format = 'locale', short = false) {
  if (format === 'iso') return iso(t).slice(0, 10)
  const key = lang + (short ? 's' : 'd')
  const r = (dates[key] ??= new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : 'en-GB', {
    day: '2-digit',
    month: short ? '2-digit' : 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })).format(t)
  return r.replaceAll(' de ', ' ').replace('.', '')
}
export function duration(seconds: number, l: Lang, prec = 2) {
  const f = Math.abs(seconds)
  if (f < 0.01) return sci(seconds, l) + ' s'
  return f < 60
    ? number(seconds, l, prec) + ' s'
    : f < 3600
      ? number(seconds / 60, l, prec) + ' min'
      : f < 86400
        ? number(seconds / 3600, l, prec) + ' h'
        : f < 31557600
          ? number(seconds / 86400, l, prec) + ' d'
          : number(seconds / 31557600, l, prec) + (l === 'pt' ? ' a' : ' yr')
}
export const language = (l: Lang) => {
  const pt = l === 'pt'
  const tr = (a: string, b: string) => (pt ? a : b)
  const local = (s: Pair) => s[pt ? 0 : 1]
  const name = (id: Id | Region) => names[id][pt ? 0 : 1]
  const n = (v: number, precision = 2) => number(v, l, precision)
  const au = tr('UA', 'AU')
  return {
    tr,
    local,
    name,
    n,
    pt,
    au,
    lang: l,
    scientific: (x: number) => sci(x, l),
    duration: (s: number, d = 2) => duration(s, l, d),
  }
}
export const convert = (km: number, units: 'km' | 'mi') => (units === 'mi' ? km / 1.609344 : km)

export function rateLabel(rate: number, lang: Lang) {
  const { tr } = language(lang)
  return rate === 1
    ? tr('Tempo real', 'Real time')
    : rate === 3600
      ? tr('1 hora por segundo', '1 hour per second')
      : rate === 86400
        ? tr('1 dia por segundo', '1 day per second')
        : rate === 86400 * 7
          ? tr('1 semana por segundo', '1 week per second')
          : rate === 86400 * 30
            ? tr('30 dias por segundo', '30 days per second')
            : duration(rate, lang, 2) + tr(' por segundo', ' per second')
}
