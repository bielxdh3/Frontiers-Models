import { ArrowRight, CalendarClock, Play, Rocket, Satellite } from 'lucide-react'
import { useState } from 'react'
import { app as a } from '../controller'
import { calendar } from '../locale'
import { type Id, type Pair, DATA_DATE } from '../science/catalog'
import { Button, Dialog, Link, Note, Row, Select, Thumb } from './bits'
const launch: Pair = ['Lançamento', 'Launch'],
  land: Pair = ['Pouso', 'Landing'],
  orbit: Pair = ['Entrada em órbita', 'Orbit insertion'],
  end: Pair = ['Fim da missão', 'Mission end'],
  fly: Pair = ['Sobrevoo', 'Flyby']
type Mission = {
  name: string
  type: Pair
  agency: string
  source: string
  achievement: Pair
  events: [string, Pair, Id][]
}
const nasa = 'https://science.nasa.gov/mission/'
export const missions: Mission[] = [
  {
    name: 'Apollo 11',
    type: ['Missão tripulada', 'Crewed mission'],
    agency: 'NASA',
    source: 'https://www.nasa.gov/mission/apollo-11/',
    achievement: [
      'Neil Armstrong e Buzz Aldrin caminharam na Lua. Michael Collins permaneceu em órbita lunar.',
      'Neil Armstrong and Buzz Aldrin walked on the Moon while Michael Collins remained in lunar orbit.',
    ],
    events: [
      ['1969-07-16', launch, 'earth'],
      ['1969-07-20', land, 'moon'],
      ['1969-07-24', ['Retorno à Terra', 'Return to Earth'], 'earth'],
    ],
  },
  {
    name: 'Voyager 2',
    type: ['Sobrevoos', 'Flybys'],
    agency: 'NASA / JPL',
    source: nasa + 'voyager/voyager-2/',
    achievement: [
      'A sonda visitou os quatro planetas gigantes e mostrou a diversidade das luas de Urano e Netuno.',
      'The probe visited all four giant planets and revealed the diversity of moons at Uranus and Neptune.',
    ],
    events: [
      ['1977-08-20', launch, 'earth'],
      ['1979-07-09', fly, 'jupiter'],
      ['1981-08-25', fly, 'saturn'],
      ['1986-01-24', fly, 'uranus'],
      ['1989-08-25', fly, 'neptune'],
    ],
  },
  {
    name: 'Cassini–Huygens',
    type: ['Orbitador e sonda', 'Orbiter and probe'],
    agency: 'NASA / ESA / ASI',
    source: nasa + 'cassini/quick-facts/',
    achievement: [
      'Cassini investigou o sistema de Saturno. A Huygens atravessou a atmosfera espessa de Titã e chegou ao solo.',
      'Cassini investigated Saturn’s system. Huygens descended through Titan’s thick atmosphere to its surface.',
    ],
    events: [
      ['1997-10-15', launch, 'earth'],
      ['2004-07-01', orbit, 'saturn'],
      ['2005-01-14', land, 'titan'],
      ['2017-09-15', end, 'saturn'],
    ],
  },
  {
    name: 'Curiosity',
    type: ['Veículo explorador', 'Rover'],
    agency: 'NASA / JPL',
    source: nasa + 'msl-curiosity/',
    achievement: [
      'Rochas na cratera Gale indicam que ambientes antigos de Marte tiveram condições favoráveis à vida microbiana.',
      'Gale crater rocks point to ancient environments on Mars with conditions suitable for microbial life.',
    ],
    events: [
      ['2011-11-26', launch, 'earth'],
      ['2012-08-06', land, 'mars'],
    ],
  },
  {
    name: 'Dawn',
    type: ['Orbitador', 'Orbiter'],
    agency: 'NASA / JPL',
    source: nasa + 'dawn/toolkit/quick-facts/',
    achievement: [
      'A missão colocou a mesma espaçonave em órbita de dois corpos distintos do cinturão principal, Vesta e Ceres.',
      'One spacecraft orbited two separate objects in the main belt, Vesta and Ceres.',
    ],
    events: [
      ['2007-09-27', launch, 'earth'],
      ['2011-07-16', orbit, 'vesta'],
      ['2015-03-06', orbit, 'ceres'],
      ['2018-11-01', end, 'ceres'],
    ],
  },
  {
    name: 'New Horizons',
    type: ['Sobrevoos', 'Flybys'],
    agency: 'NASA / Johns Hopkins APL / SwRI',
    source: nasa + 'new-horizons/',
    achievement: [
      'O primeiro encontro próximo com Plutão revelou montanhas de gelo e uma extensa planície glacial.',
      'The first close encounter with Pluto revealed ice mountains and an extensive glacial plain.',
    ],
    events: [
      ['2006-01-19', launch, 'earth'],
      ['2007-02-28', ['Assistência gravitacional', 'Gravity assist'], 'jupiter'],
      ['2015-07-14', fly, 'pluto'],
    ],
  },
]
export function Missions() {
  const { tr, name, lang, local } = a.l
  const [dest, filter] = useState('all'),
    [era, period] = useState('all'),
    [kind, type] = useState('all')
  const wanted = missions
    .map((m, i) => ({ ...m, i }))
    .filter(
      m =>
        (dest === 'all' || m.events.slice(1).some(e => e[2] === dest)) &&
        (kind === 'all' || local(m.type) === kind) &&
        (era === 'all' || m.events[0][0].slice(0, 3) === era),
    )
  const current = wanted.find(m => m.i === a.mission) || wanted[0]
  const all = tr('Todas', 'All')
  return (
    <Dialog title={tr('Missões espaciais', 'Space missions')} kind="wide">
      <div className="tool-body">
        <div className="row">
          <Select
            label={tr('Destino', 'Destination')}
            value={dest}
            onChange={filter}
            items={[
              ['all', all],
              ...Array.from(new Set(missions.flatMap(m => m.events.slice(1).map(e => e[2])))).map(
                id => [id, name(id)] as [string, string],
              ),
            ]}
          />
          <Select
            label={tr('Década de lançamento', 'Launch decade')}
            value={era}
            onChange={period}
            items={[
              ['all', all],
              ['196', '1960–69'],
              ['197', '1970–79'],
              ['199', '1990–99'],
              ['200', '2000–09'],
              ['201', '2010–19'],
            ]}
          />
          <Select
            label={tr('Tipo', 'Type')}
            value={kind}
            onChange={type}
            items={[
              ['all', all],
              ...Array.from(new Set(missions.map(m => local(m.type)))).map(t => [t, t] as [string, string]),
            ]}
          />
        </div>
        {current ? (
          <div className="mission-grid">
            <div className="col">
              {wanted.map(m => (
                <Row
                  icon={Satellite}
                  key={m.i}
                  onClick={() => {
                    a.mission = m.i
                    a.update()
                  }}
                  active={current.i === m.i}
                  detail={m.events[0][0].slice(0, 4) + ' · ' + local(m.type)}
                >
                  {m.name}
                </Row>
              ))}
            </div>
            <div className="stack">
              <div className="mission-lead stage">
                <div className="kicker">{current.agency}</div>
                <h2>{current.name}</h2>
                <p>{local(current.achievement)}</p>
                <div className="route">
                  {current.events.slice(0, 5).map((e, i) => (
                    <span key={i}>
                      {i > 0 && <ArrowRight size={15} aria-hidden />}
                      <Thumb id={e[2]} size={e[2] === 'saturn' ? 22 : 30} />
                    </span>
                  ))}
                </div>
                <small>{tr('Sequência esquemática de destinos', 'Schematic sequence of destinations')}</small>
              </div>
              <div className="mission-timeline">
                {current.events.map(([date, label, id]) => (
                  <button
                    type="button"
                    key={date}
                    onClick={() => {
                      a.closeTool(true)
                      a.changeTime(Date.parse(date + 'T00:00Z'))
                      a.select(id, true)
                    }}
                  >
                    <CalendarClock aria-hidden size={18} />
                    <span>
                      <b>
                        {local(label)} · {name(id)}
                      </b>
                      <small>{calendar(Date.parse(date + 'T00:00Z'), lang, a.prefs.date)}</small>
                    </span>
                    <ArrowRight size={16} aria-hidden />
                  </button>
                ))}
              </div>
              <small>
                {tr(
                  'Escolha um marco para visitar o astro no início do dia UTC. A hora é uma referência de calendário.',
                  'Select a milestone to visit its object at the start of the UTC day. Time is a calendar reference.',
                )}
              </small>
              <Link href={current.source}>NASA · {current.name}</Link>
            </div>
          </div>
        ) : (
          <div className="empty">
            <Rocket />
            <b>{tr('Não há missões com esses filtros.', 'No missions match those filters.')}</b>
            <Button
              onClick={() => {
                filter('all')
                period('all')
                type('all')
              }}
            >
              {tr('Limpar filtros', 'Clear filters')}
            </Button>
          </div>
        )}
        <Note>
          {tr('Marcos históricos conferidos em ', 'Historical highlights checked on ') + DATA_DATE}.{' '}
          {tr(
            'As posições planetárias são aproximadas. Não há rastreamento ou status ao vivo.',
            'Planetary positions are approximate. No live tracking or current status is provided.',
          )}
        </Note>
        <Button icon={Play} onClick={() => a.startTour(5)}>
          {tr('Siga as descobertas', 'Follow the discoveries')}
        </Button>
      </div>
    </Dialog>
  )
}
