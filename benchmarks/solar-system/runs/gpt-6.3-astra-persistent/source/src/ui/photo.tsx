import {
  Aperture,
  ChevronDown,
  Download,
  Grid3x3,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Video,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { app as a } from '../controller'
import { iso } from '../locale'
import { supportsVideo } from '../media'
import { textureCredit } from '../science/catalog'
import type { Photo } from '../state'
import { Button, Dialog, Heading, Icon, Note, Range, Segments, Select, Switch, useLive } from './bits'
function Frame({ photo }: { photo: Photo }) {
  const { tr, name } = a.l
  useLive()
  const w = innerWidth,
    h = innerHeight
  const [u, v] = photo.aspect.split(':').map(Number)
  const k = u / v || w / h,
    tw = Math.min(h * k, w),
    th = Math.min(w / k, h)
  return (
    <div
      className={'photo-frame ' + (photo.guides ? 'guides' : '')}
      style={{ inset: (h - th) / 2 + 'px ' + (w - tw) / 2 + 'px' }}
    >
      {photo.caption && (
        <div className="frame-caption" style={{ fontSize: Math.min(tw / 30, th / 18, 24) }}>
          <strong>
            {a.camera.mode === 'overview' && !a.selected
              ? tr('Sistema Solar', 'Solar System')
              : name(a.target)}
          </strong>
          <span>
            {iso(a.clock.time).slice(0, 19).replace('T', ' ')} UTC ·{' '}
            {a.settings.scale === 'explore'
              ? tr('Escala de exploração', 'Exploration scale')
              : tr('Escala relativa', 'Relative scale')}{' '}
            ≈
          </span>
          <span>
            {tr('Mapas adaptados', 'Adapted maps')} · {textureCredit}
          </span>
        </div>
      )}
    </div>
  )
}
function RecordingTime() {
  useLive()
  if (!a.capture.recordingNow) return null
  return (
    <strong role="status" className="rec-dot">
      ● REC · {Math.floor(a.capture.elapsed)} / 15 s
    </strong>
  )
}
export function PhotoMode() {
  const { tr } = a.l,
    p = a.photo!,
    capture = a.capture
  const [adjust, show] = useState(false),
    locked = capture.recordingNow || capture.busy
  const change = (props: Partial<Photo>) => {
    Object.assign(p, props)
    a.update()
  }

  const ready = capture.shot
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && adjust && !ready) {
        e.preventDefault()
        e.stopImmediatePropagation()
        show(false)
      }
    }
    window.addEventListener('keydown', close, true)
    return () => window.removeEventListener('keydown', close, true)
  }, [adjust, ready])
  return (
    <>
      <Frame photo={p} />
      <div className="photo-top">
        <button type="button" className="glass mode-id" onClick={() => show(!adjust)}>
          <Aperture aria-hidden size={19} />
          {tr('Modo foto', 'Photo mode')}
          <ChevronDown size={14} aria-hidden />
        </button>
        <RecordingTime />
        <Button className="exit-photo glass" icon={X} onClick={() => a.exitPhoto()}>
          {tr('Sair', 'Exit')}
        </Button>
      </div>
      {adjust && (
        <section className="panel photo-settings">
          <Heading small close={() => show(false)}>
            {tr('Composição', 'Composition')}
          </Heading>
          <div className="scroll col">
            <Select
              value={p.aspect}
              label={tr('Proporção', 'Aspect ratio')}
              disabled={locked}
              onChange={aspect => change({ aspect })}
              items={[
                ['auto', tr('Tela inteira', 'Full canvas')],
                ['16:9', '16:9'],
                ['3:2', '3:2'],
                ['1:1', '1:1'],
                ['4:5', '4:5'],
              ]}
            />
            <Range
              value={p.fov}
              min={8}
              max={64}
              unit="°"
              label={tr('Campo de visão', 'Field of view')}
              onChange={fov => change({ fov })}
            />
            <Range
              value={p.exposure}
              min={0.3}
              max={2.4}
              step={0.05}
              label={tr('Exposição', 'Exposure')}
              onChange={exposure => change({ exposure })}
            />
            <Range
              value={p.bg}
              min={0}
              max={1.5}
              step={0.05}
              label={tr('Intensidade do fundo', 'Background intensity')}
              onChange={bg => change({ bg })}
            />
            <div>
              <Switch
                label={tr('Nomes', 'Labels')}
                checked={p.labels}
                onChange={labels => change({ labels })}
              />
              <Switch
                label={tr('Órbitas', 'Orbits')}
                checked={p.paths}
                onChange={paths => change({ paths })}
              />
              <Switch
                label={tr('Guias de enquadramento', 'Framing guides')}
                checked={p.guides}
                onChange={guides => change({ guides })}
              />
              <Switch
                label={tr('Legenda e crédito', 'Caption and credit')}
                checked={p.caption}
                onChange={caption => change({ caption })}
              />
            </div>
            <Segments
              label={tr('Resolução PNG', 'PNG resolution')}
              value={String(p.size)}
              items={[
                ['1', 'PNG · 1×'],
                ['2', 'PNG · 2×'],
              ]}
              onChange={x => change({ size: x === '1' ? 1 : 2 })}
            />
            <small>
              {tr(
                'Limitado a 12 MP e ao tamanho de textura do dispositivo.',
                'Limited to 12 MP and the device texture size.',
              )}
            </small>
            <hr />
            <h4>{tr('Vistas de cinema', 'Cinematic views')}</h4>
            <Button
              onClick={() => {
                a.photoPreset('earth')
                show(false)
              }}
            >
              {tr('Terra · terminador', 'Earth · terminator')}
            </Button>
            <Button
              onClick={() => {
                a.photoPreset('saturn')
                show(false)
              }}
            >
              {tr('Saturno · sobre os anéis', 'Saturn · above the rings')}
            </Button>
            {!supportsVideo() && (
              <Note>
                {tr(
                  'Vídeo WebM indisponível. Use a captura PNG.',
                  'WebM recording unavailable. Use PNG capture.',
                )}
              </Note>
            )}
            <Button
              icon={RotateCcw}
              onClick={() =>
                change({
                  fov: 22,
                  exposure: a.prefs.exposure,
                  bg: a.prefs.bg,
                  paths: false,
                  labels: false,
                  guides: false,
                  aspect: 'auto',
                })
              }
            >
              {tr('Redefinir composição', 'Reset composition')}
            </Button>
          </div>
        </section>
      )}
      <div className="photo-bar panel">
        <Icon
          icon={SlidersHorizontal}
          label={tr('Ajustar foto', 'Photo settings')}
          active={adjust}
          onClick={() => show(!adjust)}
        />
        <Icon
          icon={Grid3x3}
          label={tr('Guias', 'Guides')}
          active={p.guides}
          onClick={() => change({ guides: !p.guides })}
        />
        <Icon
          icon={p.freeze ? Play : Pause}
          label={p.freeze ? tr('Manter movimento', 'Keep motion') : tr('Congelar tempo', 'Freeze time')}
          onClick={() => {
            a.clock.paused = !p.freeze
            a.clock.last = performance.now()
            change({ freeze: a.clock.paused })
          }}
        />
        <span className="sep" />
        <button
          className="shutter"
          type="button"
          disabled={locked}
          aria-label={tr('Capturar PNG', 'Capture PNG')}
          title={tr('Capturar PNG (P)', 'Capture PNG (P)')}
          onClick={() => a.takePhoto()}
        >
          <span />
        </button>
        <span className="sep" />
        {supportsVideo() ? (
          <Icon
            icon={capture.recordingNow ? Square : Video}
            label={
              capture.recordingNow
                ? tr('Parar vídeo', 'Stop video')
                : tr('Gravar vídeo · 15 s', 'Record video · 15 s')
            }
            disabled={capture.busy}
            active={capture.recordingNow}
            onClick={() => (capture.recordingNow ? capture.stop() : capture.record(a.engine!))}
          />
        ) : (
          <small>PNG</small>
        )}
        <button type="button" className="res" onClick={() => show(true)}>
          {p.aspect === 'auto' ? tr('Tela', 'Screen') : p.aspect} · {p.size}×
        </button>
      </div>
      {ready && (
        <Dialog
          title={ready.video ? tr('Vídeo gravado', 'Video recorded') : tr('Fotografia', 'Photograph')}
          close={() => {
            capture.clear()
            a.update()
          }}
          kind="wide shot"
          footer={
            <>
              <small>
                {ready.width} × {ready.height} · {ready.video ? 'WebM' : 'PNG'}
              </small>
              <a
                className="btn primary"
                download={'observatory-' + a.target + '.' + (ready.video ? 'webm' : 'png')}
                href={ready.url}
              >
                <Download aria-hidden size={17} />
                {ready.video ? tr('Baixar vídeo', 'Download video') : tr('Baixar PNG', 'Download PNG')}
              </a>
            </>
          }
        >
          {ready.video ? (
            <video controls playsInline src={ready.url} />
          ) : (
            <img alt={tr('Prévia da captura', 'Captured image preview')} src={ready.url} />
          )}
          <small>
            {tr('Mapas adaptados', 'Adapted maps')} · {textureCredit}
          </small>
        </Dialog>
      )}
    </>
  )
}
