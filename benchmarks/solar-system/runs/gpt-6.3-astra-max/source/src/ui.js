import { icons, createElement } from 'lucide'
import { byId as B, bodies, types } from './catalog'
import { fmt } from './model'
import { S } from './store'
export const $ = (s) => document.querySelector(s)
export const tr = (s) => {
  const a = String(s ?? '').split('|')
  return S.p.lang === 'en' && a[1] != null ? a[1] : a[0]
}
export const name = (id) => tr(B[id]?.name)
export const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const norm = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
const cache = {}
export function ic(id) {
  if (!id) return ''
  if (!icons[id]) {
    console.warn('icon', id)
    id = 'Circle'
  }
  return (cache[id] ??= createElement(icons[id], {
    width: 19,
    height: 19,
    'stroke-width': 1.7,
    'aria-hidden': 'true',
  }).outerHTML)
}
export const btn = (a, title, icon = '', body = '', cl = '', value = '', extra = '') =>
  `<button type="button" class="${cl}" data-act="${a}" data-value="${esc(value)}" title="${esc(tr(title))}" aria-label="${esc(tr(title))}" ${extra}>${ic(icon)}${body}</button>`
export const button = (a, t, i = '', cl = '', v = '', extra = '') =>
  btn(a, t, i, '<span>' + esc(tr(t)) + '</span>', cl, v, extra)
export const close = (act = 'close') => btn(act, 'Fechar|Close', 'X', '', 'icon close')
export const field = (k, label, options, val = S.p[k], cl = '') =>
  `<label class="field ${cl}">${tr(label)}<select data-key="${k}" aria-label="${tr(label)}">${Object.entries(
    options,
  )
    .map(([v, t]) => `<option value="${esc(v)}" ${String(val) === v ? 'selected' : ''}>${esc(tr(t))}</option>`)
    .join('')}</select></label>`
export const toggle = (k, t, val = S.p[k]) =>
  `<label class="toggle"><span>${tr(t)}</span><input type="checkbox" role="switch" data-key="${k}" ${val ? 'checked' : ''}></label>`
export const range = (k, t, min, max, v = S.p[k], step = 1, unit = '') =>
  `<label class="slider"><span>${tr(t)} <output>${num(v, 3)}${unit}</output></span><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-key="${k}" data-unit="${unit}"></label>`
export const thumb = (id, size = 30) =>
  `<i class="planet ${id}" style="--sz:${size}px;--c:${B[id].color};${B[id].map ? '--pic:url(/maps/' + id + '-sm.webp)' : ''}"></i>`
export const num = (x, d = 2) => fmt(x, S.p.lang, d)
export const au = () => tr('UA|AU')
export const unitVal = (x) => x * (S.p.units === 'mi' ? 0.621371192 : 1)
export const dist = (x, d = 0) => num(unitVal(x), d) + ' ' + S.p.units
export const period = (x) =>
  x == null ? '—' : x < 2 ? num(x * 24) + ' h' : x > 700 ? num(x / 365.25) + tr(' anos| yr') : num(x, 3) + ' d'
export const date = (t, long = false) =>
  S.p.iso
    ? new Date(t)
        .toISOString()
        .slice(0, long ? 19 : 10)
        .replace('T', ' ')
    : new Date(t)
        .toLocaleString(S.p.lang, {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          ...(long ? { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' } : {}),
          timeZone: 'UTC',
        })
        .replaceAll(' de ', ' ')
        .replaceAll('.', '')
export const choices = (items = bodies) => Object.fromEntries(items.map((b) => [b.id, b.name]))
export const type = (b) => tr(types[b.type]) + (b.parent ? ' · ' + name(b.parent) : '')
export const link = (url, label) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${tr(label)} ↗</a>`
export const row = (key, value) => `<div class="datum"><span>${tr(key)}</span><b>${value}</b></div>`
export const tabs = (act, items, val) =>
  '<div class="tabs">' +
  Object.entries(items)
    .map(([k, t]) => button(act, t, '', k == val ? 'on' : '', k, 'aria-pressed="' + (k == val) + '"'))
    .join('') +
  '</div>'
export const note = (t) => '<p class="note">' + tr(t) + '</p>'
export const bt = (key, title, icon, cl = '') => button('open', title, icon, cl, key)
export const H = (t) => '<h3>' + tr(t) + '</h3>'
export const rates = {
  1: '1 s',
  10: '10 s',
  100: '100 s',
  1000: '1.000 s|1,000 s',
  3600: '1 hora|1 hour',
  86400: '1 dia|1 day',
  604800: '1 semana|1 week',
  2592000: '30 dias|30 days',
}
export const rateDesc = () =>
  (rates[S.clock.rate] ? tr(rates[S.clock.rate]) : num(S.clock.rate) + ' s') + tr(' por segundo| per second')
export const scaleText = () =>
  tr(S.p.relative ? 'Escala relativa|Relative scale' : 'Escala de exploração|Exploration scale')
export function download(filename, content, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
