import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Focus as FocusIcon,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { tours } from '../content/tours'
import { app as a } from '../controller'
import { canSpeak } from '../media'
import { Button, Dialog, Icon, Select, Switch, Thumb, useLive } from './bits'

export function TourPicker() {
  const { tr, local } = a.l
  return (
    <Dialog title={tr('Tours guiados', 'Guided tours')} kind="wide journeys">
      <div className="stack">
        <p>
          {tr(
            'Escolha uma viagem. Avance no seu ritmo ou ative as paradas automáticas. Mover a câmera pausa o roteiro até você retomá-lo.',
            'Choose a journey. Step through at your pace or enable automatic stops. Moving the camera pauses the tour until you resume.',
          )}
        </p>
        <div className="tour-grid">
          {tours.map((tour, i) => (
            <button key={i} type="button" className="journey" onClick={() => a.startTour(i)}>
              <span className="kicker">
                {tr('Roteiro', 'Route')} 0{i + 1}{' '}
                {a.library.tours.includes(i) && (
                  <CheckCircle2 aria-label={tr('Concluído', 'Completed')} size={16} />
                )}
              </span>
              <span className="journey-title">{local(tour.title)}</span>
              <span className="j-intro">{local(tour.subtitle)}</span>
              <span className="j-start">
                <Play aria-hidden size={13} />
                {tr('Iniciar', 'Start')} · {tour.stops.length} {tr('paradas', 'stops')}
              </span>
              <Thumb
                id={(['saturn', 'earth', 'jupiter', 'uranus', 'sun', 'moon'] as const)[i]}
                size={i === 0 ? 91 : 103}
              />
            </button>
          ))}
        </div>
        <small>
          {tr(
            'A visita usa camadas temporárias. No fim, sua vista volta e as preferências que você tiver escolhido manualmente são mantidas.',
            'Tours use temporary layers. At the end your view returns and any preferences you changed manually are kept.',
          )}
        </small>
      </div>
    </Dialog>
  )
}
function Timer() {
  useLive()
  const t = a.tour!
  return (
    <progress
      aria-label={a.l.tr('Leitura da parada', 'Stop reading progress')}
      value={t.elapsed}
      max={a.tourDuration}
    />
  )
}
export function TourCard() {
  const t = a.tour!,
    { tr, local, name } = a.l,
    tour = tours[t.id],
    stop = tour.stops[t.index]
  const [mini, setMini] = useState(false)
  const resume = () => {
    setMini(false)
    a.resume()
  }
  const exit = () => a.exitTour()
  const play = () => {
    if (t.paused) resume()
    else a.pauseTour()
  }
  const more = (
    {
      inspect: tr('Inspecionar', 'Inspect'),
      system: tr('Ver luas', 'View moons'),
      photo: tr('Fotografar', 'Photograph'),
      scale: tr('Laboratório de escala', 'Scale laboratory'),
      compare: tr('Comparar', 'Compare'),
      seasons: tr('Investigar as estações', 'Investigate seasons'),
      phases: tr('Fases da Lua', 'Moon phases'),
      measure: tr('Medir a luz', 'Measure light-time'),
      model: tr('Sobre o modelo', 'About the model'),
      missions: tr('Ver a missão', 'View mission'),
      kepler: tr('Investigar a órbita', 'Study the orbit'),
      beyond: tr('Além de Netuno', 'Beyond Neptune'),
    } as Record<string, string>
  )[stop.action || 'inspect']
  if (t.finished) {
    const complete = a.library.tours.includes(t.id)
    return (
      <section className="tour-card panel" data-cover="sheet">
        <div className="kicker">{local(tour.title)}</div>
        <h2>
          {complete ? tr('Viagem concluída', 'Journey complete') : tr('Fim do roteiro', 'End of the route')}
        </h2>
        <p>
          {tr('Você visitou ', 'You visited ') +
            t.visited.length +
            tr(' de ', ' of ') +
            tour.stops.length +
            tr(' paradas. Experimente uma atividade sobre o que viu.', ' stops. Try a related activity.')}
        </p>
        <Button primary icon={BookOpen} onClick={() => a.startLesson(tour.lesson)}>
          {tr('Iniciar atividade', 'Start activity')}
        </Button>
        <div className="actions">
          <Button onClick={() => a.gotoStop(0)} icon={RotateCcw}>
            {tr('Recomeçar', 'Restart')}
          </Button>
          <Button icon={X} onClick={exit}>
            {tr('Sair do tour', 'Exit tour')}
          </Button>
        </div>
      </section>
    )
  }
  if ((a.inspector || a.ruler || a.navigator || mini) && t.paused) {
    return (
      <section className="tour-pill panel" data-cover="">
        <span>
          <small>
            {tr('Tour pausado', 'Tour paused')} · {t.index + 1}/{tour.stops.length}
          </small>
          <b>{name(stop.id)}</b>
        </span>
        <Button icon={Play} onClick={resume}>
          {tr('Retomar', 'Resume')}
        </Button>
        <Icon icon={X} label={tr('Sair do tour', 'Exit tour')} onClick={exit} />
      </section>
    )
  }
  const voice = canSpeak() && a.voice.active && !a.prefs.muted && a.prefs.voice && !a.voice.speechFailed
  return (
    <section
      className="tour-card panel"
      data-cover="sheet"
      aria-label={local(tour.title)}
      onPointerEnter={e => {
        if (e.pointerType === 'mouse') t.hover = true
      }}
      onPointerLeave={() => (t.hover = false)}
    >
      <div className="top-row">
        <div className="kicker">
          {local(tour.title)} · {t.index + 1}/{tour.stops.length}
        </div>
        <Icon size={18} icon={X} label={tr('Sair do tour', 'Exit tour')} onClick={exit} />
      </div>
      <div className="tour-progress" aria-hidden>
        {tour.stops.map((_, i) => (
          <i key={i} className={i === t.index ? 'current' : t.visited.includes(i) ? 'done' : ''} />
        ))}
      </div>
      <div className="between">
        <h2>{stop.mode === 'belt' ? name('belt') : name(stop.id)}</h2>
        {t.paused && <span className="badge">{tr('Pausado', 'Paused')}</span>}
        <Icon
          icon={FocusIcon}
          label={tr('Inspecionar parada', 'Inspect stop')}
          onClick={() => a.select(stop.id, false)}
        />
      </div>
      <p>{local(stop.text)}</p>
      <button type="button" className="text-link detail-more" onClick={() => a.deeper()}>
        {more}
        <ArrowRight aria-hidden size={15} />
      </button>
      <div className="tour-controls">
        <Icon
          icon={ChevronLeft}
          label={tr('Parada anterior', 'Previous stop')}
          disabled={t.index === 0}
          onClick={() => a.tourStep(-1)}
        />
        <Icon
          icon={RotateCw}
          size={17}
          label={tr('Reiniciar parada', 'Restart stop')}
          onClick={() => a.gotoStop(t.index)}
        />
        <Button icon={t.paused ? Play : Pause} onClick={play}>
          {t.paused ? tr('Retomar', 'Resume') : tr('Pausar tour', 'Pause tour')}
        </Button>
        <Button primary onClick={() => a.tourStep(1)}>
          {t.index === tour.stops.length - 1 ? tr('Concluir', 'Finish') : tr('Próxima', 'Next')}
          <ChevronRight aria-hidden size={16} />
        </Button>
      </div>
      <Select
        label={tr('Ir para parada', 'Jump to stop')}
        hiddenLabel
        value={String(t.index)}
        onChange={v => a.gotoStop(+v)}
        items={tour.stops.map((s, i) => [String(i), i + 1 + ' · ' + name(s.mode === 'belt' ? 'belt' : s.id)])}
      />
      <div className="between">
        <Switch
          label={tr('Avanço automático', 'Automatic pacing')}
          checked={t.auto}
          onChange={v => {
            t.auto = v
            t.elapsed = 0
            t.hover = false
            a.update()
          }}
        />
        {canSpeak() && !a.voice.speechFailed ? (
          <Icon
            icon={voice ? Volume2 : VolumeX}
            active={voice}
            label={tr('Narração do tour', 'Tour narration')}
            onClick={() => a.sound({ muted: false, voice: !voice })}
          />
        ) : (
          <small>{tr('Texto sem voz', 'Text only')}</small>
        )}
      </div>
      {t.auto && <Timer />}
      {t.paused && (
        <button className="text-link" type="button" onClick={() => setMini(true)}>
          {tr('Recolher roteiro', 'Minimize tour')}
        </button>
      )}
    </section>
  )
}
