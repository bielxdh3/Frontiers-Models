import { ArrowRight, EyeOff, LifeBuoy, Orbit, RefreshCcw, RotateCcw, Settings } from 'lucide-react'
import { useState } from 'react'
import { app as a } from '../controller'
import { canSpeak, hasAudio } from '../media'
import { offline } from '../offline'
import { defaults, type Prefs } from '../state'
import { Button, Dialog, Info, Metrics, Note, Range, Segments, Select, Switch, useLive } from './bits'
type Keys<T> = { [K in keyof Prefs]: Prefs[K] extends T ? K : never }[keyof Prefs]
function Toggle({ field, label, help }: { field: Keys<boolean>; label: string; help?: string }) {
  return (
    <Switch
      label={label}
      checked={a.settings[field]}
      onChange={value => a.prefsPatch({ [field]: value })}
      help={help}
    />
  )
}
function Slider({
  field,
  label,
  max = 1,
  min = 0,
}: {
  field: Keys<number>
  label: string
  max?: number
  min?: number
}) {
  const p = a.settings
  return (
    <Range
      label={label}
      min={min}
      max={max}
      step={0.05}
      value={p[field]}
      display={Math.round(p[field] * 100) + '%'}
      onChange={v => a.prefsPatch({ [field]: v }, false)}
      onFinish={() => a.persist()}
    />
  )
}
export function ScaleMenu() {
  const { tr } = a.l,
    p = a.settings
  return (
    <div className="col">
      <Segments
        value={p.scale}
        onChange={scale => a.prefsPatch({ scale })}
        label={tr('Escala', 'Scale')}
        items={[
          ['explore', tr('Exploração', 'Exploration')],
          ['relative', tr('Relativa', 'Relative')],
        ]}
      />
      <p>
        {p.scale === 'explore'
          ? tr(
              'Discos ampliados e órbitas comprimidas. Nas famílias de luas, o espaçamento segue a ordem orbital. Os anéis mantêm a proporção com o planeta.',
              'Enlarged disks and compressed orbits. Moons are spaced by orbital order. Rings keep their proportions to the planet.',
            )
          : tr(
              'Uma escala única para os raios, anéis e distâncias. Os círculos vazados localizam discos minúsculos. Use Focar para vê-los de perto.',
              'One scale for radii, rings and distances. Hollow circles locate tiny disks. Use Focus for a close view.',
            )}
      </p>
      <Button icon={Orbit} onClick={() => a.open('scale')}>
        {tr('Laboratório de escala', 'Scale laboratory')}
      </Button>
      {a.tool !== 'model' && (
        <button type="button" className="text-link" onClick={() => a.open('model')}>
          {tr('Como as escalas funcionam', 'How scales work')}
          <ArrowRight size={15} aria-hidden />
        </button>
      )}
    </div>
  )
}
export function ScaleHint() {
  const { tr } = a.l
  if (a.hint !== 'scale' || a.pop || a.tool || a.photo || a.inspector || a.tour) return null
  return (
    <div className="scale-hint">
      <span>
        {tr(
          'Na escala real, os círculos localizam astros menores que um pixel.',
          'At true scale, circles locate objects smaller than a pixel.',
        )}
      </span>
      <Button
        className="small"
        onClick={() => {
          a.hint = null
          a.select(a.selected || 'earth', true)
        }}
      >
        {tr('Focar', 'Focus')}
      </Button>
      <button
        type="button"
        className="text-link"
        onClick={() => {
          a.hint = null
          a.update()
        }}
      >
        OK
      </button>
    </div>
  )
}
export function Layers() {
  const { tr, name } = a.l,
    p = a.settings
  const reset = () => a.prefsPatch({ density: 'normal', labels: 'major', paths: 'all' })
  return (
    <div className="col">
      <Select
        label={tr('Nomes', 'Labels')}
        value={p.labels}
        onChange={labels => a.prefsPatch({ labels })}
        items={[
          ['major', tr('Principais e visíveis', 'Major and visible objects')],
          ['system', tr('Sistema selecionado', 'Selected system')],
          ['selection', tr('Apenas seleção', 'Selection only')],
          ['favorites', tr('Favoritos', 'Favorites')],
          ['none', tr('Nenhum', 'None')],
        ]}
      />
      <Select
        label={tr('Densidade dos nomes', 'Label density')}
        value={p.density}
        onChange={density => a.prefsPatch({ density })}
        items={[
          ['low', tr('Baixa', 'Low')],
          ['normal', tr('Normal', 'Normal')],
          ['high', tr('Alta', 'High')],
        ]}
      />
      <Select
        label={tr('Órbitas', 'Orbit paths')}
        value={p.paths}
        onChange={paths => a.prefsPatch({ paths })}
        items={[
          ['all', tr('Todas as visíveis', 'All visible')],
          ['selection', tr('Astro selecionado', 'Selected object')],
          ['system', tr('Sistema selecionado', 'Selected system')],
          ['none', tr('Nenhuma', 'None')],
        ]}
      />
      <button type="button" className="text-link" onClick={reset}>
        <RotateCcw size={14} aria-hidden />
        {tr('Restaurar nomes e órbitas', 'Reset names and orbits')}
      </button>
      {a.selected && (
        <Switch
          label={tr('Mostrar ', 'Show ') + name(a.selected)}
          checked={a.visible.has(a.selected)}
          onChange={v => a.showObject(a.target, v)}
        />
      )}
      <hr />
      <div>
        <Toggle field="moons" label={tr('Luas do catálogo', 'Catalog moons')} />
        <Toggle field="dwarfs" label={tr('Planetas anões', 'Dwarf planets')} />
        <Toggle field="asteroids" label={tr('Cinturão principal e Vesta', 'Main belt and Vesta')} />
        <Toggle field="kuiper" label={tr('Cinturão de Kuiper', 'Kuiper Belt')} />
        <Toggle field="comet" label={tr('Cometa Aurora · hipotético', 'Comet Aurora · hypothetical')} />
        <Toggle field="faint" label={tr('Anéis tênues realçados', 'Enhanced faint rings')} />
        <small>
          {tr(
            'Pontos dos cinturões são amostras ilustrativas. Volte à visão geral para ver todos os grupos.',
            'Belt particles are illustrative samples. Return to the overview to see all groups.',
          )}
        </small>
      </div>
      <Info title={tr('Escala e proporções', 'Scale and proportions')}>
        <ScaleMenu />
      </Info>
      <Info title={tr('Anotações científicas', 'Scientific annotations')}>
        <small>
          {tr(
            'Selecione um astro para ver as anotações. Velocidade relativa ao corpo central, 2 px por km/s, limitada a 12–140 px.',
            'Select an object for annotations. Velocity relative to parent at 2 px per km/s, limited to 12–140 px.',
          )}
        </small>
        <Toggle field="axes" label={tr('Eixo de rotação', 'Spin axis')} />
        <Toggle field="plane" label={tr('Plano orbital', 'Orbital plane')} />
        <Toggle field="apsides" label={tr('Extremos da órbita', 'Orbital extrema')} />
        <Toggle
          field="nodes"
          label={tr('Nós da órbita', 'Orbital nodes')}
          help={tr(
            'Na visão geral, selecione um astro em órbita do Sol com inclinação de pelo menos 0,05°. As setas marcam as travessias da eclíptica.',
            'In overview, select an object orbiting the Sun with at least 0.05° of inclination. Arrows mark ecliptic crossings.',
          )}
        />
        <Toggle field="velocity" label={tr('Vetor de velocidade', 'Velocity vector')} />
        <Toggle field="tidal" label={tr('Face síncrona das luas', 'Synchronous moon face')} />
        <Toggle field="trail" label={tr('Rastro de movimento', 'Motion trail')} />
        {p.trail && (
          <>
            <Range
              label={tr('Janela do rastro', 'Trail window')}
              value={p.trailDays}
              min={1}
              max={3652}
              onChange={trailDays => a.prefsPatch({ trailDays }, false)}
              onFinish={() => a.persist()}
              unit=" d"
            />
            <Toggle field="fade" label={tr('Esmaecer rastro', 'Fade trail')} />
            <small>
              {tr(
                'Em âmbar, posições passadas no referencial do corpo central. Até duas órbitas. Um salto de data recalcula a curva.',
                'Amber shows earlier positions relative to the parent. Up to two orbits. Date jumps resample the curve.',
              )}
            </small>
            <Button onClick={() => a.prefsPatch({ trail: false })}>
              {tr('Limpar rastro', 'Clear trail')}
            </Button>
          </>
        )}
      </Info>
      <Info title={tr('Referências espaciais', 'Spatial references')}>
        {(
          [
            ['grid', tr('Grade', 'Grid')],
            ['ecliptic', tr('Eclíptica', 'Ecliptic')],
            ['cardinal', tr('Direções e norte', 'Directions and north')],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <Toggle field={key} label={label} />
            {p[key] && (
              <Slider
                field={(key + 'Alpha') as Keys<number>}
                label={tr('Opacidade', 'Opacity') + ' · ' + label}
              />
            )}
          </div>
        ))}
        <Toggle field="map" label={tr('Mapa de orientação', 'Orientation map')} />
      </Info>
      <Slider field="bg" label={tr('Intensidade do fundo', 'Background intensity')} max={1.5} />
      {a.tool !== 'settings' && (
        <Button icon={Settings} onClick={() => a.open('settings')}>
          {tr('Configurações', 'Settings')}
        </Button>
      )}
    </div>
  )
}
export function SoundSettings() {
  const { tr } = a.l,
    p = a.prefs,
    active = a.voice.active && !p.muted
  return (
    <div className="col">
      <Switch
        label={tr('Ativar áudio', 'Enable audio')}
        checked={active}
        onChange={enabled =>
          a.sound({
            muted: !enabled,
            ...(enabled && !p.ambient && !p.voice && !p.feedback
              ? { ambient: hasAudio(), voice: !hasAudio() && canSpeak() }
              : {}),
          })
        }
        disabled={!hasAudio() && !canSpeak()}
      />
      <Switch
        label={tr('Ambiente artístico', 'Artistic ambience')}
        checked={active && p.ambient && hasAudio()}
        disabled={!hasAudio()}
        onChange={ambient => a.sound({ muted: false, ambient })}
        help={tr(
          'Som sintetizado. O som comum não se propaga no vácuo.',
          'Synthesized sound. Ordinary sound cannot travel through a vacuum.',
        )}
      />
      <Switch
        label={tr('Sons da interface', 'Interface feedback')}
        checked={active && p.feedback && hasAudio()}
        disabled={!hasAudio()}
        onChange={feedback => a.sound({ muted: false, feedback })}
      />
      <Switch
        label={tr('Narração do tour', 'Tour narration')}
        checked={active && p.voice && canSpeak() && !a.voice.speechFailed}
        disabled={!canSpeak()}
        onChange={voice => a.sound({ muted: false, voice })}
      />
      {(!hasAudio() || a.voice.failed) && (
        <Note tone="warm">
          {tr(
            'Áudio indisponível. Os controles visuais permanecem ativos.',
            'Audio unavailable. Visual controls remain available.',
          )}
        </Note>
      )}
      {!canSpeak() || a.voice.speechFailed ? (
        <Note tone="warm">
          {tr(
            'Voz indisponível. Leia a legenda de cada parada.',
            'Voice unavailable. Read the caption for each stop.',
          )}
        </Note>
      ) : (
        <small>
          {tr(
            'A voz depende do navegador. Ative o áudio a cada visita.',
            'Voices depend on your browser. Enable audio on each visit.',
          )}
        </small>
      )}
    </div>
  )
}
export function LocaleControls() {
  const { tr } = a.l
  return (
    <div className="row">
      <Select
        label={tr('Idioma', 'Language')}
        value={a.prefs.lang}
        onChange={lang => a.prefsPatch({ lang })}
        items={[
          ['pt', 'Português (BR)'],
          ['en', 'English'],
        ]}
      />
      <Select
        label={tr('Distâncias', 'Distances')}
        value={a.prefs.units}
        onChange={units => a.prefsPatch({ units })}
        items={[
          ['km', tr('Quilômetros', 'Kilometers')],
          ['mi', tr('Milhas', 'Miles')],
        ]}
      />
    </div>
  )
}
function Diagnostics() {
  useLive()
  const { tr, n } = a.l,
    stats = a.engine?.stats
  if (!stats) return null
  return (
    <div className="col">
      <Metrics
        items={[
          [tr('Gráficos', 'Graphics'), a.engine?.fallback ? '2D' : 'WebGL 2'],
          [tr('Resolução', 'Resolution'), stats.width + ' × ' + stats.height],
          [tr('Última amostra', 'Last sample'), stats.fps ? n(stats.fps, 0) + ' fps' : '—'],
          [
            tr('Geometrias / texturas', 'Geometries / textures'),
            (stats.geometries ?? '—') + ' / ' + (stats.textures ?? '—'),
          ],
          [tr('Mapas com erro', 'Failed maps'), a.engine?.failures.join(', ') || '0'],
        ]}
      />
      <p>
        {tr(
          'Os dados e mapas são locais. A cópia offline depende do espaço no navegador. Instalação disponível em navegadores compatíveis.',
          'Data and maps are local. Offline caching depends on browser storage. Installation is available in compatible browsers.',
        )}
      </p>
    </div>
  )
}
export function SettingsPanel() {
  const { tr } = a.l,
    p = a.prefs
  const [tab, set] = useState<'general' | 'scene' | 'access' | 'sound'>('general')
  const [preset, mark] = useState('')
  const presets: [string, Partial<Prefs>, string][] = [
    [
      tr('Cinema', 'Cinematic'),
      {
        presentation: 'enhanced',
        quality: 'high',
        paths: 'none',
        labels: 'selection',
        exposure: 1.08,
        bg: 1.08,
      },
      tr(
        'Detalhes altos, sem órbitas e apenas o nome selecionado.',
        'High detail, no paths and selected label only.',
      ),
    ],
    [
      tr('Sala de aula', 'Classroom'),
      {
        presentation: 'enhanced',
        bg: 0.28,
        labels: 'major',
        paths: 'all',
        large: true,
        contrast: true,
        opacity: 1,
      },
      tr('Fundo suave, texto maior e alto contraste.', 'Dim background, larger text and high contrast.'),
    ],
    [
      tr('Estudo detalhado', 'Detailed study'),
      {
        quality: 'high',
        presentation: 'natural',
        labels: 'major',
        paths: 'all',
        axes: true,
        apsides: true,
        map: true,
      },
      tr(
        'Cores naturais, eixos, extremos orbitais e mapa.',
        'Natural colors, axes, orbital extrema and map.',
      ),
    ],
    [
      tr('Economia', 'Low power'),
      { quality: 'low', simple: true, bg: 0.4, lights: false, moons: false, asteroids: false, kuiper: false },
      tr(
        'Resolução reduzida, interface simples, sem cinturões ou luzes noturnas.',
        'Lower resolution, simple interface, no belts or night lights.',
      ),
    ],
  ]
  return (
    <Dialog title={tr('Configurações', 'Settings')} kind="mid">
      <div className="stack">
        <Segments
          label={tr('Preferências', 'Preferences')}
          value={tab}
          onChange={set}
          items={[
            ['general', tr('Geral', 'General')],
            ['scene', tr('Cena', 'Scene')],
            ['access', tr('Exibição', 'Display')],
            ['sound', tr('Som', 'Sound')],
          ]}
        />
        {tab === 'general' && (
          <>
            <LocaleControls />
            <Select
              value={p.date}
              label={tr('Formato da data', 'Date format')}
              items={[
                ['locale', tr('Localizado · UTC', 'Localized · UTC')],
                ['iso', 'ISO 8601 · UTC'],
              ]}
              onChange={date => a.prefsPatch({ date })}
            />
            <hr />
            <h3>{tr('Predefinições', 'Presets')}</h3>
            <div className="preset-grid">
              {presets.map(([name, changes, desc]) => (
                <Button
                  key={name}
                  active={name === preset}
                  onClick={() => {
                    mark(name)
                    a.prefsPatch({
                      ...defaults(),
                      ...changes,
                      lang: p.lang,
                      date: p.date,
                      units: p.units,
                      muted: p.muted,
                      feedback: p.feedback,
                      voice: p.voice,
                      ambient: p.ambient,
                      motion: p.motion,
                      scale: p.scale,
                    })
                  }}
                >
                  <span>
                    {name}
                    <small>{desc}</small>
                  </span>
                </Button>
              ))}
            </div>
            <Button icon={LifeBuoy} onClick={() => a.open('help')}>
              {tr('Ajuda e atalhos', 'Help and shortcuts')}
            </Button>
            <div className="note" data-offline={offline.status}>
              <b>{tr('Acesso offline', 'Offline access')}</b>
              <p>
                {
                  {
                    off: tr(
                      'Cache offline indisponível nesta prévia. A sessão carregada continua funcionando.',
                      'Offline caching unavailable in this preview. The loaded session remains usable.',
                    ),
                    saving: tr('Salvando os recursos locais…', 'Saving local assets…'),
                    cached:
                      tr('Cópia local pronta', 'Local copy ready') +
                      ' · ' +
                      offline.version +
                      ' · ' +
                      (document.querySelector('meta[name="solar-cache"]')
                        ? tr('página carregada do cache', 'page loaded from cache')
                        : tr('página carregada do servidor local', 'page loaded from local server')),
                    packaged: tr(
                      'Edição portátil. Os mapas e o aplicativo estão neste arquivo. Links de referência precisam de internet.',
                      'Portable edition. This file contains the application and maps. External references require a connection.',
                    ),
                    failed: tr(
                      'Não foi possível confirmar a cópia offline. Mantenha a aba aberta.',
                      'Offline cache could not be confirmed. Keep this tab open.',
                    ),
                  }[offline.status]
                }
              </p>
              {offline.install && (
                <Button
                  onClick={async () => {
                    const event = offline.install
                    offline.install = undefined
                    try {
                      await event?.prompt()
                    } catch {
                      a.toast(
                        tr('Use a opção de instalação do navegador.', 'Use your browser’s install option.'),
                      )
                    }
                    a.update()
                  }}
                >
                  {tr('Instalar aplicativo', 'Install application')}
                </Button>
              )}
            </div>
            <Button onClick={() => a.openLibrary('transfer')}>
              {tr('Importar, exportar e apagar dados', 'Import, export and clear data')}
            </Button>
          </>
        )}
        {tab === 'scene' && (
          <>
            <Select
              label={tr('Qualidade visual', 'Visual quality')}
              value={p.quality}
              onChange={quality => a.prefsPatch({ quality })}
              items={[
                ['auto', tr('Adaptativa', 'Adaptive')],
                ['high', tr('Alta', 'High')],
                ['medium', tr('Média', 'Medium')],
                ['low', tr('Baixa', 'Low')],
              ]}
            />
            <Segments
              label={tr('Apresentação', 'Presentation')}
              value={p.presentation}
              items={[
                ['natural', tr('Natural', 'Natural')],
                ['enhanced', tr('Realçada', 'Enhanced')],
              ]}
              onChange={presentation => a.prefsPatch({ presentation })}
            />
            <small>
              {tr(
                'A luz auxiliar e as cores são mais fortes no modo realçado. Ambas as vistas interpretam imagens e iluminação.',
                'Enhanced mode adds fill light and color. Both views interpret imagery and illumination.',
              )}
            </small>
            <Slider
              field="exposure"
              label={tr('Exposição ilustrativa', 'Illustrative exposure')}
              min={0.3}
              max={2.4}
            />
            <Toggle
              field="lights"
              label={tr('Luzes noturnas da Terra', 'Earth night lights')}
              help={tr('Camada de imagem estática.', 'Static imagery layer.')}
            />
            <ScaleMenu />
            <Info title={tr('Camadas e anotações', 'Layers and annotations')}>
              <Layers />
            </Info>
            <Info title={tr('Diagnóstico', 'Diagnostics')}>
              <Diagnostics />
            </Info>
          </>
        )}
        {tab === 'access' && (
          <>
            <Select
              label={tr('Movimento de câmera', 'Camera motion')}
              value={p.motion}
              onChange={motion => a.prefsPatch({ motion })}
              items={[
                ['system', tr('Seguir o dispositivo', 'Use device preference')],
                ['reduce', tr('Reduzido', 'Reduced')],
                ['full', tr('Completo', 'Full')],
              ]}
            />
            <Toggle field="contrast" label={tr('Alto contraste', 'High contrast')} />
            <Toggle field="large" label={tr('Texto maior', 'Larger text')} />
            <Toggle field="simple" label={tr('Interface simplificada', 'Simplified interface')} />
            <Slider field="opacity" label={tr('Opacidade dos painéis', 'Panel opacity')} min={0.65} />
            <Slider field="bg" label={tr('Intensidade do fundo', 'Background intensity')} max={1.5} />
            <Button icon={EyeOff} onClick={() => a.prefsPatch({ bg: 0 })}>
              {tr('Fundo limpo', 'Clean background')}
            </Button>
          </>
        )}
        {tab === 'sound' && <SoundSettings />}
        <hr />
        <Button
          icon={RefreshCcw}
          onClick={() => {
            a.resetVisual()
            mark('')
          }}
        >
          {tr('Restaurar preferências visuais', 'Reset visual preferences')}
        </Button>
      </div>
    </Dialog>
  )
}
