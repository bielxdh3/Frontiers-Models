import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { app as a } from '../controller'
import { pathFor } from '../scene/assets'
import { catalog, mapped, type Id } from '../science/catalog'

export function useMotion(playing: boolean, speed: number, set: (dt: number) => void) {
  const f = useRef(set)
  f.current = set
  useEffect(() => {
    if (!playing) return
    let elapsed = 0
    const tick = (dt: number) => {
      elapsed += Math.min(dt, 100)
      if (elapsed >= 32) {
        f.current((speed * elapsed) / 1000)
        elapsed = 0
      }
    }
    a.toolTick = tick
    return () => {
      if (a.toolTick === tick) a.toolTick = undefined
    }
  }, [playing, speed])
}
export function Globe({
  id,
  r,
  x,
  y,
  shaded = true,
  outline = false,
}: {
  id: Id
  r: number
  x: number
  y: number
  shaded?: boolean
  outline?: boolean
}) {
  const key = useId().replace(/:/g, '')
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <defs>
        <clipPath id={'clip' + key}>
          <circle r={r} />
        </clipPath>
        <radialGradient id={'day' + key} cx=".31" cy=".3" r=".7">
          <stop stopColor="white" stopOpacity=".12" />
          <stop offset=".55" stopColor="#122038" stopOpacity=".03" />
          <stop offset="1" stopColor="#020719" stopOpacity=".76" />
        </radialGradient>
        <radialGradient id={'glow' + key}>
          <stop stopColor="#fff5ca" />
          <stop offset=".44" stopColor="#ffae40" stopOpacity=".74" />
          <stop offset="1" stopColor="#ff7333" stopOpacity="0" />
        </radialGradient>
      </defs>
      {id === 'sun' && <circle r={r * 2} fill={'url(#glow' + key + ')'} />}
      <circle r={r} fill={catalog[id].color} />
      <g clipPath={'url(#clip' + key + ')'}>
        {mapped.includes(id) && <image href={pathFor(id)} x={-2 * r} y={-r} width={4 * r} height={2 * r} />}
        {id === 'earth' && (
          <image
            href={pathFor('clouds')}
            x={-2 * r}
            y={-r}
            width={4 * r}
            height={2 * r}
            opacity=".62"
            style={{ mixBlendMode: 'screen' }}
          />
        )}
        {shaded && id !== 'sun' && <circle r={r} fill={'url(#day' + key + ')'} />}
      </g>
      {outline && <circle r={r} fill="none" stroke="#92dbf9" strokeWidth="1.4" />}
    </g>
  )
}
export function Diagram({
  label,
  children,
  width = 520,
  height = 320,
}: {
  label: string
  children: ReactNode
  width?: number
  height?: number
}) {
  return (
    <svg className="diagram" viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label={label}>
      <title>{label}</title>
      <defs>
        <marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path fill="#ffc376" d="M0 0L8 4L0 8Z" />
        </marker>
      </defs>
      {children}
    </svg>
  )
}
export function Prediction({
  question,
  answers,
  correct,
  explain,
  onCorrect,
}: {
  question: string
  answers: string[]
  correct: number
  explain: string
  onCorrect?: () => void
}) {
  const [pick, set] = useState<number>()
  const { tr } = a.l
  return (
    <div className="prediction col">
      <b>{question}</b>
      <div className="row">
        {answers.map((answer, i) => (
          <button
            type="button"
            key={answer}
            className={'btn small' + (i === pick ? ' on' : '')}
            aria-pressed={i === pick}
            onClick={() => {
              set(i)
              if (i === correct) onCorrect?.()
            }}
          >
            {answer}
          </button>
        ))}
      </div>
      {pick !== undefined && (
        <p role="status">
          {pick === correct
            ? tr('Isso mesmo. ', 'That’s right. ')
            : tr('Experimente outra vez. ', 'Try again. ')}
          {explain}
        </p>
      )}
    </div>
  )
}
export function LabSignal({ id, task }: { id: number; task: string }) {
  const { tr } = a.l
  return a.lesson?.id === id ? (
    <div role="status" className={'note ' + (a.lesson.ok ? 'good' : '')}>
      {a.lesson.ok
        ? tr('Objetivo atingido. Volte para ver a explicação.', 'Goal reached. Return for the explanation.')
        : task}
    </div>
  ) : null
}
