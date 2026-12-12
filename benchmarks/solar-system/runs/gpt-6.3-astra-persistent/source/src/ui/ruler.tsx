import {
  ArrowDownToLine,
  ArrowLeftRight,
  BookMarked,
  ChevronRight,
  Locate,
  PenLine,
  Plus,
  Radio,
  Target,
  Timer,
} from 'lucide-react'
import { app as a, type MeasureResult } from '../controller'
import { calendar, iso } from '../locale'
import { csv, saveText } from '../media'
import { BodySelect, Button, Copy, Heading, Icon, Info, Metrics, Note, Switch, useLive } from './bits'
import { SheetToggle } from './navigation'
function summary(m: MeasureResult) {
  const { name, n, au, duration, tr } = a.l
  return (
    name(m.a) +
    ' ↔ ' +
    name(m.b) +
    ' · ' +
    iso(m.time) +
    ' · ≈ ' +
    n(m.km, 1) +
    ' km · ' +
    n(m.au, 7) +
    ' ' +
    au +
    ' · ' +
    duration(m.light, 3) +
    (m.observer && m.degrees != null
      ? ' · ' + tr('Ângulo a partir de ', 'Angle from ') + name(m.observer) + ' ≈ ' + n(m.degrees, 4) + '°'
      : '')
  )
}
function Results() {
  useLive()
  const { tr, n, au, duration } = a.l,
    r = a.ruler!,
    m = a.currentMeasure
  if (!m)
    return (
      <Note tone="warm">
        {tr('Escolha dois centros diferentes para medir.', 'Choose two different centers to measure.')}
      </Note>
    )
  return (
    <div className="col">
      <div className="kicker">
        {r.frozen !== null ? tr('Congelada', 'Frozen') : tr('Ao vivo no modelo', 'Live in model')}
      </div>
      <div className="value-xl numeric">
        ≈ {n(m.km, 1)} <span>km</span>
      </div>
      <small>
        {iso(m.time).slice(0, 19).replace('T', ' ')} UTC · {tr('entre centros', 'center to center')}
      </small>
      <Metrics
        items={[
          [tr('Unidades astronômicas', 'Astronomical units'), n(m.au, 8) + ' ' + au],
          [tr('Luz · só ida', 'Light · one way'), duration(m.light, 3)],
          [
            tr('Separação angular', 'Angular separation'),
            m.degrees != null ? n(m.degrees, 4) + '°' : tr('Observador no alvo', 'Observer at endpoint'),
          ],
        ]}
      />
      {r.pulse !== null && (
        <progress
          aria-label={tr('Percurso do pulso de luz', 'Light pulse progress')}
          value={Math.min(3000, performance.now() - r.pulse)}
          max={3000}
        />
      )}
    </div>
  )
}
function HistoryList() {
  const { tr, lang, name, n, au } = a.l
  return (
    <Info title={tr('Histórico da sessão', 'Session history') + ' · ' + a.measures.length}>
      {!a.measures.length ? (
        <small>
          {tr('Registre uma medida para comparar instantes.', 'Save a measurement to compare instants.')}
        </small>
      ) : (
        <>
          {a.measures.map((m, i) => (
            <div className="reading" key={i}>
              <button
                type="button"
                onClick={() => {
                  Object.assign(a.ruler!, {
                    a: m.a,
                    b: m.b,
                    observer: m.observer ?? a.ruler!.observer,
                    frozen: m.time,
                    pick: null,
                    pulse: null,
                  })
                  a.fitRuler()
                }}
              >
                <span>
                  {name(m.a)} – {name(m.b)}
                  <small>
                    {calendar(m.time, lang, a.prefs.date)} · {n(m.km, 0)} km
                  </small>
                </span>
              </button>
              <Copy text={summary(m)} />
            </div>
          ))}
          <Button
            icon={ArrowDownToLine}
            onClick={() =>
              saveText(
                csv([
                  [
                    tr('Origem', 'From'),
                    tr('Destino', 'To'),
                    'UTC',
                    '≈ km',
                    '≈ ' + au,
                    tr('Luz · ida (s)', 'Light · one-way (s)'),
                    tr('Observador', 'Observer'),
                    tr('Separação (°)', 'Separation (°)'),
                  ],
                  ...a.measures.map(m => [
                    name(m.a),
                    name(m.b),
                    iso(m.time),
                    n(m.km, 3),
                    n(m.au, 9),
                    n(m.light, 6),
                    m.observer ? name(m.observer) : '—',
                    m.degrees != null ? n(m.degrees, 6) : '—',
                  ]),
                ]),
                'distances.csv',
                'text/csv',
              )
            }
          >
            CSV
          </Button>
        </>
      )}
    </Info>
  )
}
export function RulerPanel() {
  const { tr } = a.l
  const r = a.ruler!,
    m = a.currentMeasure
  const reset = () => {
    r.pulse = null
    r.pick = null
    a.update()
  }
  return (
    <aside
      className="panel drawer ruler"
      data-cover="sheet"
      aria-label={tr('Régua de distância', 'Distance ruler')}
    >
      <SheetToggle />
      <Heading
        close={() => {
          a.ruler = null
          a.expanded = false
          a.update()
        }}
      >
        {tr('Medir distância', 'Measure distance')}
      </Heading>
      <div className="scroll stack">
        {(['a', 'b'] as const).map((k, i) => (
          <div className="row" key={k}>
            <BodySelect
              hiddenLabel
              value={r[k]}
              label={i ? tr('Destino', 'To') : tr('Origem', 'From')}
              onChange={v => a.endpoint(k, v)}
            />
            <Icon
              icon={Target}
              label={
                i
                  ? tr('Escolher destino na cena', 'Pick destination in scene')
                  : tr('Escolher origem na cena', 'Pick origin in scene')
              }
              active={r.pick === k}
              onClick={() => {
                r.pick = r.pick === k ? null : k
                a.update()
              }}
            />
            {!i ? (
              <Icon
                label={tr('Trocar extremos', 'Swap endpoints')}
                icon={ArrowLeftRight}
                onClick={() => {
                  ;[r.a, r.b] = [r.b, r.a]
                  reset()
                }}
              />
            ) : (
              <Icon
                icon={Locate}
                label={tr('Enquadrar medição', 'Fit measurement')}
                onClick={() => a.fitRuler()}
              />
            )}
          </div>
        ))}
        {r.pick && (
          <Note>
            {tr('Selecione um astro na cena ou no catálogo.', 'Select a body in the scene or catalog.')}{' '}
            <button type="button" onClick={reset}>
              {tr('Cancelar', 'Cancel')}
            </button>
          </Note>
        )}
        <Results />
        <Switch
          label={tr('Congelar medição', 'Freeze measurement')}
          checked={r.frozen !== null}
          onChange={v => {
            r.frozen = v ? a.clock.time : null
            reset()
          }}
        />
        <BodySelect
          value={r.observer}
          onChange={v => {
            r.observer = v
            a.update()
          }}
          label={tr('Observador para o ângulo', 'Observer for angle')}
        />
        <small>
          {tr(
            'Geometria entre centros no mesmo instante, sem aberração ou tempo-luz no ângulo. A linha visual pode ser comprimida.',
            'Center geometry at one instant, without aberration or light-time in the angle. The displayed line may be compressed.',
          )}
        </small>
        <Button primary icon={Radio} disabled={!m} onClick={() => a.pulseLight()}>
          {tr('Enviar pulso de luz', 'Send light pulse')}
        </Button>
        <small>
          {tr(
            'A demonstração congela os extremos e usa 3 s na tela. O tempo físico está indicado acima.',
            'The demonstration freezes both endpoints and takes 3 s on screen. Physical time is shown above.',
          )}
        </small>
        {m && (
          <div className="actions">
            <Button
              icon={Plus}
              onClick={() => {
                const item = a.currentMeasure
                if (item) {
                  a.measures = [item, ...a.measures].slice(0, 12)
                  a.toast(tr('Medição registrada nesta sessão.', 'Measurement saved for this session.'))
                }
              }}
            >
              {tr('Registrar', 'Save reading')}
            </Button>
            <Copy text={summary(a.currentMeasure!)} />
            <Button
              icon={PenLine}
              onClick={() => {
                a.edit('note')
                a.editor!.note = summary(a.currentMeasure!) + '\n'
              }}
            >
              {tr('Anotar com medida', 'Note with reading')}
            </Button>
          </div>
        )}
        <HistoryList />
        <div className="actions">
          <Button icon={Timer} onClick={() => a.togglePopup('time')}>
            {tr('Data', 'Date')}
          </Button>
          <Button icon={BookMarked} onClick={() => a.openLibrary('mark')}>
            {tr('Marcadores', 'Bookmarks')}
          </Button>
        </div>
        <button type="button" className="text-link" onClick={() => a.term('light')}>
          {tr('O que significa tempo-luz?', 'What is light-time?')}
          <ChevronRight size={16} />
        </button>
      </div>
    </aside>
  )
}
