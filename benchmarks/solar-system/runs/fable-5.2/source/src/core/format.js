// Locale-aware formatting of numbers, units, durations and dates. All dates are UTC.
import { T, locale, getLang } from '../i18n.js';
import { AU_KM, C_KMS, DAY_S, JULIAN_YEAR_D, KM_PER_MILE } from './units.js';

const cache = new Map();
function nf(opts) {
  const key = locale() + JSON.stringify(opts);
  let f = cache.get(key);
  if (!f) { f = new Intl.NumberFormat(locale(), opts); cache.set(key, f); }
  return f;
}
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');

/** Fixed decimals. */
export const fixed = (x, dec = 0) => (Number.isFinite(x) ? nf({ minimumFractionDigits: dec, maximumFractionDigits: dec }).format(x) : '—');
/** Significant digits, without scientific notation. */
export const sig = (x, digits = 4) => (Number.isFinite(x) ? nf({ maximumSignificantDigits: digits }).format(x) : '—');
/** Scientific notation with a real multiplication sign and superscript exponent: 5,972 × 10²⁴ */
export function sci(x, digits = 4) {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  const m = x / 10 ** e;
  return `${nf({ maximumSignificantDigits: digits, minimumSignificantDigits: Math.min(digits, 2) }).format(m)} × 10${sup(e)}`;
}
/** A number that stays readable across magnitudes. */
export function smart(x, digits = 4) {
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a !== 0 && (a >= 1e9 || a < 1e-3)) return sci(x, digits);
  return sig(x, digits);
}

export const auLabel = () => T('UA', 'AU');
export function km(x, digits = 4) {
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a >= 1e9) return `${sig(x / 1e9, digits)} ${T('bilhões de km', 'billion km')}`;
  if (a >= 1e6) return `${sig(x / 1e6, digits)} ${T('milhões de km', 'million km')}`;
  if (a >= 100) return `${fixed(x, 0)} km`;
  return `${sig(x, digits)} km`;
}
export const au = (kmValue, digits = 4) => `${sig(kmValue / AU_KM, digits)} ${auLabel()}`;
export const auValue = (x, digits = 4) => `${sig(x, digits)} ${auLabel()}`;
export const miles = (kmValue, digits = 4) => `${sig(kmValue / KM_PER_MILE, digits)} mi`;
/** Distance in the unit the user prefers ('km' | 'au' | 'lt'). */
export function distance(kmValue, unit = 'km', digits = 4) {
  if (unit === 'au') return au(kmValue, digits);
  if (unit === 'lt') return lightTime(kmValue / C_KMS);
  return km(kmValue, digits);
}

/** Light-travel time from seconds: 1,28 s | 8 min 19 s | 4 h 10 min | 1 d 2 h | 1,58 anos-luz equivalents are not used. */
export function lightTime(seconds) {
  if (!Number.isFinite(seconds)) return '—';
  const s = Math.abs(seconds);
  if (s < 60) return `${sig(s, 3)} s`;
  if (s < 3600) { const m = Math.floor(s / 60); return `${m} min ${fixed(s - m * 60, 0)} s`; }
  if (s < DAY_S) { const h = Math.floor(s / 3600); return `${h} h ${fixed((s - h * 3600) / 60, 0)} min`; }
  if (s < 400 * DAY_S) { const d = Math.floor(s / DAY_S); return `${d} d ${fixed((s - d * DAY_S) / 3600, 0)} h`; }
  return `${sig(s / (JULIAN_YEAR_D * DAY_S), 4)} ${T('anos', 'years')}`;
}

/** Duration given in days, shown in the most natural unit. */
export function duration(days, digits = 4) {
  if (!Number.isFinite(days)) return '—';
  const a = Math.abs(days), sign = days < 0 ? '−' : '';
  if (a < 1 / 24) return `${sign}${sig(a * 1440, 3)} min`;
  if (a < 2) {
    const h = Math.floor(a * 24), m = Math.round((a * 24 - h) * 60);
    return m === 60 ? `${sign}${h + 1} h 0 min` : `${sign}${h} h ${m} min`;
  }
  if (a < 2 * JULIAN_YEAR_D) return `${sign}${sig(a, digits)} ${T('dias', 'days')}`;
  return `${sign}${sig(a / JULIAN_YEAR_D, digits)} ${T('anos', 'years')}`;
}
export const hours = (h, digits = 4) => `${sig(h, digits)} h`;
export const years = (y, digits = 4) => `${sig(y, digits)} ${Math.abs(y) === 1 ? T('ano', 'year') : T('anos', 'years')}`;
export const degrees = (d, dec = 2) => `${fixed(d, dec)}°`;
export const kms = (v, digits = 4) => `${sig(v, digits)} km/s`;
export const percent = (f, dec = 0) => `${fixed(f * 100, dec)} %`;
export function temperature(k) {
  if (!Number.isFinite(k)) return '—';
  return `${fixed(k, 0)} K (${fixed(k - 273.15, 0)} °C)`;
}
export function massKg(kg) { return `${sci(kg, 4)} kg`; }

const MONTHS = {
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
export const MONTH_NAMES = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const p2 = (n) => String(n).padStart(2, '0');
/** 12 dez 2026 · 12:00 UTC */
export function dateUTC(ms, { time = true, seconds = false } = {}) {
  if (!Number.isFinite(ms)) return '—';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '—';
  const date = `${d.getUTCDate()} ${MONTHS[getLang()][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  if (!time) return date;
  return `${date} · ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}${seconds ? ':' + p2(d.getUTCSeconds()) : ''} UTC`;
}
export function timeUTC(ms, seconds = true) {
  const d = new Date(ms);
  return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}${seconds ? ':' + p2(d.getUTCSeconds()) : ''}`;
}
/** ISO form for inputs and exports: 2026-12-12T12:00:00Z */
export function isoUTC(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getUTCFullYear()).padStart(4, '0')}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}T${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}Z`;
}
/** Parse yyyy-mm-dd plus optional hh:mm (UTC). Returns ms or null; rejects impossible dates such as Feb 30. */
export function parseDateUTC(dateStr, timeStr = '00:00') {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr).trim());
  const t = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(timeStr || '00:00').trim());
  if (!m || !t) return null;
  const [y, mo, d, h, mi, s] = [+m[1], +m[2], +m[3], +t[1], +t[2], +(t[3] || 0)];
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null;
  const date = new Date(0);
  date.setUTCFullYear(y, mo - 1, d); date.setUTCHours(h, mi, s, 0);
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date.getTime();
}

/** Human description of a simulation rate (simulated seconds per real second). */
export function rateText(rate) {
  const x = `${rate >= 100 ? fixed(rate, 0) : sig(rate, 3)}×`;
  const per = T('/s', '/s');
  if (rate < 60) return x;
  if (rate < 3600) return `${sig(rate / 60, 3)} min${per} (${x})`;
  if (rate < DAY_S) return `${sig(rate / 3600, 3)} h${per} (${x})`;
  if (rate < 365 * DAY_S) return `${sig(rate / DAY_S, 3)} ${rate / DAY_S === 1 ? T('dia', 'day') : T('dias', 'days')}${per} (${x})`;
  const y = rate / (JULIAN_YEAR_D * DAY_S);
  return `${sig(y, 3)} ${y === 1 ? T('ano', 'year') : T('anos', 'years')}${per} (${x})`;
}
export function rateShort(rate) {
  if (rate < 60) return `${sig(rate, 3)}×`;
  if (rate < 3600) return `${sig(rate / 60, 3)} min/s`;
  if (rate < DAY_S) return `${sig(rate / 3600, 3)} h/s`;
  if (rate < 365 * DAY_S) return `${sig(rate / DAY_S, 3)} ${T('d/s', 'd/s')}`;
  return `${sig(rate / (JULIAN_YEAR_D * DAY_S), 3)} ${T('a/s', 'yr/s')}`;
}

/** Catalog value states: a number is formatted by fmt; markers become honest words, never a zero. */
export function stateText(v) {
  if (v && typeof v === 'object' && v.state) {
    if (v.state === 'na') return T('Não se aplica', 'Not applicable');
    if (v.state === 'unavailable') return T('Não incluído neste conjunto de dados', 'Not included in this dataset');
    return T('Desconhecido', 'Unknown');
  }
  return null;
}
export function value(v, fmt) {
  if (v === undefined || v === null) return T('Não incluído neste conjunto de dados', 'Not included in this dataset');
  return stateText(v) ?? fmt(v);
}
