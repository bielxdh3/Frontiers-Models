import {
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Orbit,
  Pause,
  Play,
  Rewind,
  RotateCcw,
} from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { rateLabel } from '../locale'
import { app as a } from '../controller'
import { calendar, iso } from '../locale'
import { catalog, DAY, MAX, MIN } from '../science/catalog'
import { MAX_RATE, parseRate, rates, timelineWindow } from '../science/clock'
import { clamp, norm, relative } from '../science/orbit'
import { Button, Heading, Icon, Info, Range, Select, useLive } from './bits'

function Speed() {
  const c = useLive(),
    { tr, n } = a.l
  const [value, setValue] = useState(String(c.rate * c.direction))
  const [error, setError] = useState(false)
  const change = (v: number) => {
    a.rate(v)
    setError(false)
    setValue(String(c.rate * c.direction))
  }
  return (
    <>
      <div className="rate-grid">
        {rates.map((r, i) => (
          <Button key={r} active={c.rate === r} onClick={() => change(c.direction * r)}>
            <span>
              {n(r, 0)}×
              {i >= 4 && (
                <small>
                  {
                    [
                      tr('1 hora/s', '1 hour/s'),
                      tr('1 dia/s', '1 day/s'),
                      tr('1 semana/s', '1 week/s'),
                      tr('30 dias/s', '30 days/s'),
                    ][i - 4]
                  }
                </small>
              )}
            </span>
          </Button>
        ))}
      </div>
      <Range
        label={tr('Velocidade · logarítmica', 'Speed · logarithmic')}
        min={-2}
        max={Math.log10(MAX_RATE)}
        step={0.001}
        value={Math.log10(c.rate)}
        onChange={v => change(Math.min(MAX_RATE, +Math.pow(10, v).toPrecision(5)) * c.direction)}
        display={rateLabel(c.rate, a.prefs.lang)}
      />
      <form
        className="row"
        onSubmit={e => {
          e.preventDefault()
          const v = parseRate(value)
          if (v === null) {
            setError(true)
            return
          }
          change(v)
        }}
      >
        <label className="field grow">
          <span>{tr('Taxa com sinal (×)', 'Signed rate (×)')}</span>
          <input
            type="text"
            autoComplete="off"
            spellCheck="false"
            aria-invalid={error}
            value={value}
            onChange={e => setValue(e.target.value)}
          />
        </label>
        <Button className="align-end" type="submit" primary icon={Check}>
          {tr('Aplicar', 'Apply')}
        </Button>
      </form>
      <small className={error ? 'error' : ''} role={error ? 'alert' : undefined}>
        {tr(
          'Use ±0,01 a ±31.557.600. Zero pausa. O sinal negativo inverte o tempo.',
          'Use ±0.01 to ±31,557,600. Zero pauses. A negative sign reverses time.',
        )}
      </small>
      <div className="actions">
        <Button
          icon={c.direction < 0 ? FastForward : Rewind}
          active={c.direction < 0}
          onClick={() => change(-c.direction * c.rate)}
        >
          {tr('Inverter', 'Reverse')}
        </Button>
        <Button icon={c.paused ? Play : Pause} onClick={() => a.run('play', true)}>
          {c.paused ? tr('Continuar', 'Resume') : tr('Pausar', 'Pause')}
        </Button>
      </div>
      <small>
        {tr(
          '1× = 1 segundo simulado por segundo. Um dia tem 86.400 s. Mês de demonstração = 30 dias.',
          '1× = 1 modeled second per second. One day is 86,400 s. Demonstration month = 30 days.',
        )}
      </small>
    </>
  )
}
function Time() {
  const c = useLive(),
    { tr, lang, name } = a.l
  const [draft, setDate] = useState<string | null>(null)
  const date = draft ?? iso(c.time).slice(0, 19)
  const [center, setCenter] = useState(c.time)
  const [span, setSpan] = useState('30')
  const [step, setStep] = useState('86400')
  const [err, setErr] = useState(false)
  const body = catalog[a.target]
  const go = (t: number, keep = false) => {
    if (t < MIN || t > MAX || !Number.isFinite(t)) {
      setErr(true)
      return
    }
    a.changeTime(t)
    setDate(null)
    setErr(false)
    if (!keep) setCenter(t)
  }
  const { lo, hi } = timelineWindow(center, +span)
  useLayoutEffect(() => {
    if (!err && (c.time < lo || c.time > hi)) setCenter(c.time)
  }, [c.time, lo, hi, err])
  const marks = a.library.entries.filter(e => e.type === 'mark')
  const actions: [string, string][] = [
    ['60', tr('1 minuto', '1 minute')],
    ['3600', tr('1 hora', '1 hour')],
    ['86400', tr('1 dia', '1 day')],
    ['604800', tr('1 semana', '1 week')],
  ]
  if (body.period) actions.push([String(body.period * DAY), tr('Órbita de ', 'Orbit of ') + name(body.id)])
  if (body.spin)
    actions.push([String(Math.abs(body.spin) * DAY), tr('Rotação de ', 'Rotation of ') + name(body.id)])
  const perihelion = () => {
    let min = Infinity,
      t = c.time
    for (let i = 0; i < 367; i++) {
      const probe = c.time + i * DAY * 1000
      if (probe > MAX) break
      const dist = norm(relative('earth', probe))
      if (dist < min) {
        min = dist
        t = probe
      }
    }
    if (
      t + DAY * 1000 > MAX ||
      t - DAY * 1000 < MIN ||
      norm(relative('earth', t + DAY * 1000)) < min ||
      norm(relative('earth', t - DAY * 1000)) < min
    ) {
      setErr(true)
      return
    }
    go(t)
  }
  return (
    <>
      <div className="between">
        <b className="numeric">
          {calendar(c.time, lang, a.prefs.date)} · {iso(c.time).slice(11, 19)} UTC
        </b>
        <Button className="small" onClick={() => go(Date.now())}>
          {tr('Agora', 'Now')}
        </Button>
      </div>
      <small>
        {tr(
          'De 01/01/1800 até 01/01/2050 às 00:00 UTC. A edição pausa o relógio.',
          'From Jan 1, 1800 to Jan 1, 2050 at 00:00 UTC. Editing pauses playback.',
        )}
      </small>
      <form
        className="row"
        noValidate
        onSubmit={e => {
          e.preventDefault()
          go(date ? Date.parse(date + 'Z') : NaN)
        }}
      >
        <input
          aria-label={tr('Data e hora UTC', 'UTC date and time')}
          type="datetime-local"
          step={1}
          className="grow"
          min="1800-01-01T00:00"
          max="2050-01-01T00:00"
          value={date}
          onFocus={() => {
            if (!c.paused) a.run('play', true)
          }}
          onChange={e => {
            if (!c.paused) a.run('play', true)
            setDate(e.target.value)
          }}
        />
        <Button primary type="submit">
          {tr('Ir', 'Go')}
        </Button>
      </form>
      {err && (
        <div className="error" role="alert">
          {tr('Data inválida ou fora do intervalo do modelo.', 'Invalid date or outside the model range.')}
        </div>
      )}
      <div className="actions">
        <Icon
          icon={ChevronLeft}
          label={tr('Passo anterior', 'Step backward')}
          onClick={() => go(c.time - Number(step) * 1000)}
        />
        <Select
          hiddenLabel
          label={tr('Tamanho do passo', 'Step size')}
          items={actions}
          value={step}
          onChange={setStep}
        />
        <Icon
          icon={ChevronRight}
          label={tr('Próximo passo', 'Step forward')}
          onClick={() => go(c.time + Number(step) * 1000)}
        />
      </div>
      <div className="between">
        <b>{tr('Linha do tempo', 'Timeline')}</b>
        <Select
          hiddenLabel
          label={tr('Janela temporal', 'Timeline span')}
          value={span}
          onChange={v => {
            setCenter(c.time)
            setSpan(v)
          }}
          items={[
            ['1', '24 h'],
            ['30', '30 d'],
            ['365.25', '365,25 d'.replace(',', lang === 'pt' ? ',' : '.')],
            ['3652.5', tr('10 anos', '10 years')],
            ['91312.5', tr('250 anos', '250 years')],
          ]}
        />
      </div>
      <div className="scrub">
        <input
          type="range"
          min={lo}
          max={hi}
          step={1000}
          aria-label={tr('Explorar linha do tempo', 'Scrub timeline')}
          aria-valuetext={iso(c.time)}
          value={clamp(c.time, lo, hi)}
          onChange={e => go(+e.target.value, true)}
        />
        <div className="between">
          {[lo, (lo + hi) / 2, hi].map(t => (
            <small key={t}>
              {+span === 1 ? iso(t).slice(11, 16) : calendar(t, lang, a.prefs.date, true)}
            </small>
          ))}
        </div>
      </div>
      {body.period && (
        <Button icon={Orbit} onClick={() => a.orbit(body.id)}>
          {tr('Observar uma órbita', 'Observe one orbit')} · {name(body.id)}
        </Button>
      )}
      <small>
        {tr(
          'Os outros astros continuam em seus próprios períodos. Uma órbita usa o período médio do modelo.',
          'Other objects keep their own periods. One orbit uses the modeled mean period.',
        )}
      </small>
      <div className="actions">
        <Icon
          icon={ChevronLeft}
          label={tr('Marcador anterior', 'Previous bookmark')}
          disabled={!marks.length}
          onClick={() => a.bookmark(-1)}
        />
        <Button icon={BookmarkPlus} onClick={() => a.edit('mark')}>
          {tr('Marcar instante', 'Bookmark instant')}
        </Button>
        <Icon
          icon={ChevronRight}
          label={tr('Marcador seguinte', 'Next bookmark')}
          disabled={!marks.length}
          onClick={() => a.bookmark(1)}
        />
      </div>
      <Info title={tr('Eventos e exemplos', 'Events and examples')}>
        <Button onClick={() => go(Date.UTC(1969, 6, 20))}>
          {tr('Histórico · dia do pouso da Apollo 11', 'History · Apollo 11 landing day')}
        </Button>
        <Button onClick={perihelion}>
          {tr('Modelo · próxima aproximação da Terra ao Sol', 'Model · next Earth perihelion')}
        </Button>
        <small>
          {tr(
            'Busca aproximada em passos de um dia no próximo ano.',
            'Approximate daily sampling over the next year.',
          )}
        </small>
        <Button onClick={() => a.open('phases')}>
          {tr('Esquema · alinhamento lunar', 'Schematic · lunar alignment')}
        </Button>
        <button
          type="button"
          className="text-link"
          onClick={() => {
            a.mission = 0
            a.open('missions')
          }}
        >
          {tr('Fontes das missões', 'Mission sources')}
        </button>
      </Info>
      <Button icon={RotateCcw} onClick={() => a.run('resetTime')}>
        {tr('Reiniciar simulação', 'Reset simulation')}
      </Button>
    </>
  )
}
export function TimePanel() {
  const speed = a.pop === 'speed'
  const ref = useRef<HTMLElement>(null)
  const { tr } = a.l
  const title = speed
    ? tr('Velocidade do tempo', 'Time speed')
    : tr('Calendário e linha do tempo', 'Calendar and timeline')
  useLayoutEffect(() => {
    const original = document.activeElement as HTMLElement
    ref.current?.querySelector<HTMLElement>('button')?.focus()
    return () => {
      if (!a.stopped && original?.isConnected) original.focus({ preventScroll: true })
    }
  }, [])
  return (
    <section data-pop ref={ref} className={'pop panel ' + a.pop} aria-label={title}>
      <Heading small close={() => a.togglePopup(null)}>
        {title}
      </Heading>
      <div className="inner col">
        {speed ? <Speed /> : <Time />}
        <button className="text-link" type="button" onClick={() => a.togglePopup(speed ? 'time' : 'speed')}>
          {speed
            ? tr('Calendário e linha do tempo', 'Calendar and timeline')
            : tr('Ajustar velocidade', 'Adjust speed')}{' '}
          <ChevronRight aria-hidden size={15} />
        </button>
      </div>
    </section>
  )
}
