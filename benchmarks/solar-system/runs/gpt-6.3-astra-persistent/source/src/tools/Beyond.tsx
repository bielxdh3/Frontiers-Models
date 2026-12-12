import { ArrowLeft, ChevronLeft, ChevronRight, Orbit } from 'lucide-react'
import { useState } from 'react'
import { app as a } from '../controller'
import { AU, bodyLink, C, catalog, sources, type Id } from '../science/catalog'
import { Button, Dialog, Link, Metrics, Note, Segments } from '../ui/bits'
import { Diagram, Globe } from './Diagrams'

export function Beyond() {
  const { tr, name, n, au, duration } = a.l,
    [index, set] = useState(0),
    [ref, choose] = useState<'sun' | 'earth'>('sun')
  const stages = [
    {
      name: name('neptune'),
      d: catalog.neptune.a! / AU,
      span: 36,
      body: 'neptune',
      text: tr(
        'Comece pelo semieixo maior de Netuno. A última órbita planetária é só um marco na paisagem solar.',
        'Begin with Neptune’s semi-major axis. The last planetary orbit is just one milestone in the solar landscape.',
      ),
      url: bodyLink('neptune'),
    },
    {
      name: name('kuiper'),
      d: 50,
      span: 60,
      from: 30,
      body: 'pluto',
      text: tr(
        'A faixa principal do cinturão de Kuiper se estende aproximadamente de 30 a 50 UA. Plutão é um dos mundos gelados que viajam por essa região.',
        'The main Kuiper Belt stretches roughly from 30 to 50 AU. Pluto is one of the icy worlds traveling through this region.',
      ),
      url: sources.kuiper,
    },
    {
      name: tr('Heliopausa', 'Heliopause'),
      d: 120,
      span: 145,
      body: 'sun',
      text: tr(
        'O vento solar encontra o meio interestelar. A distância varia com direção e atividade solar. Este valor de referência apenas indica a ordem de grandeza.',
        'Solar wind meets the interstellar medium. Distance varies with direction and solar activity. This example gives only the order of magnitude.',
      ),
      url: sources.oort,
    },
    {
      name: tr('Interior da nuvem de Oort', 'Inner Oort Cloud'),
      d: 5000,
      from: 2000,
      span: 5800,
      body: 'eris',
      text: tr(
        'A região interna hipotética pode começar entre 2.000 e 5.000 UA. Note como as órbitas planetárias encolheram perto da origem.',
        'The hypothesized inner region may begin between 2,000 and 5,000 AU. Notice how the planetary orbits have shrunk near the origin.',
      ),
      url: sources.oort,
    },
    {
      name: name('oort'),
      d: 100000,
      from: 10000,
      span: 115000,
      body: 'sun',
      text: tr(
        'A extensão externa desta reserva teórica de cometas é muito incerta, talvez de 10.000 a 100.000 UA. A influência gravitacional do Sol ultrapassa a região do vento solar.',
        'The outer extent of this proposed comet reservoir is highly uncertain, perhaps 10,000 to 100,000 AU. Solar gravity reaches beyond the solar wind region.',
      ),
      url: sources.oort,
    },
  ] as const
  const s = stages[index],
    start = ref === 'earth' ? 1 : 0,
    d = s.d - start
  const x = (v: number) => 32 + ((v - start) * 442) / s.span
  const outer = 'from' in s
  const back = () => a.closeTool()
  return (
    <Dialog
      title={tr('Além de Netuno', 'Beyond Neptune')}
      kind="wide"
      footer={
        <>
          <Button icon={ArrowLeft} onClick={back}>
            {tr('Voltar aos planetas', 'Return to planets')}
          </Button>
          <div className="line">
            <Button icon={ChevronLeft} disabled={index === 0} onClick={() => set(index - 1)}>
              {tr('Anterior', 'Back')}
            </Button>
            <Button primary onClick={() => set((index + 1) % stages.length)}>
              {index === 4 ? tr('Recomeçar', 'Restart') : tr('Mais longe', 'Farther out')}
              <ChevronRight aria-hidden size={16} />
            </Button>
          </div>
        </>
      }
    >
      <div className="stack">
        <div className="chapter-row">
          {stages.map((v, i) => (
            <button type="button" key={i} aria-pressed={i === index} onClick={() => set(i)}>
              <b>0{i + 1}</b>
              {v.name}
            </button>
          ))}
        </div>
        <div className="stage">
          <div className="stage-title">
            {s.name}
            <span>
              {tr('Linear', 'Linear')} · 0 – {n(s.span)} {au}
            </span>
          </div>
          <Diagram height={206} label={s.name + ' · ' + n(d) + ' ' + au}>
            <path d="M32 95H474" stroke="#b0cced" strokeWidth=".7" />
            {outer && (
              <rect
                x={x(s.from)}
                y={39}
                height={112}
                width={x(s.d) - x(s.from)}
                fill="#6ae0fc1c"
                stroke="#79d7ee"
                strokeDasharray="3 5"
                rx="7"
              />
            )}
            {outer &&
              Array.from({ length: 210 }, (_, i) => (
                <circle
                  key={i}
                  cx={x(s.from + (s.d - s.from) * (0.5 + 0.481 * Math.sin(i * 767.31)))}
                  cy={95 + 47 * Math.cos(i * 147.71)}
                  r={(i % 4) * 0.32 + 0.21}
                  fill="#92d3ff"
                  opacity={0.2 + (i % 5) * 0.12}
                />
              ))}
            {[5.2, 9.54, 19.19, 30.07].map((v, i) => (
              <path key={i} d={'M' + x(v) + ' 82v26'} stroke="#a5bbc8" opacity=".88" />
            ))}
            <Globe id={ref} x={32} y={95} r={12} />
            {index < 2 ? (
              <Globe id={s.body} x={x(s.d)} y={95} r={10} />
            ) : (
              <circle cx={x(s.d)} cy={95} r={6} fill="#65e9ff" />
            )}
            <text x={32} y={56}>
              {name(ref)}
            </text>
            <text x={x(s.d)} y={24}>
              {n(d)} {au}
            </text>
            {[0, 1, 2, 3, 4].map(i => (
              <g key={i} transform={'translate(' + (32 + (i * 442) / 4) + ' 163)'}>
                <path d="M0 0v7" stroke="#a9bdd3" />
                <text y={24}>{n((s.span * i) / 4, 1)}</text>
              </g>
            ))}
          </Diagram>
          <div className="legend">
            {tr(
              'Traços = órbitas dos gigantes · discos e regiões esquemáticos',
              'Ticks = giant orbits · schematic disks and regions',
            )}
          </div>
        </div>
        <div className="split-lab">
          <div className="stack">
            <h2>{s.name}</h2>
            <p>{s.text}</p>
            <Link href={s.url}>NASA · {tr('Fonte e contexto', 'Source and context')}</Link>
          </div>
          <div className="data-block">
            <Segments
              label={tr('Origem', 'Origin')}
              value={ref}
              onChange={choose}
              items={[
                ['sun', name('sun')],
                ['earth', name('earth')],
              ]}
            />
            <Metrics
              items={[
                [tr('Distância ilustrativa', 'Illustrative distance'), '≈ ' + n(d) + ' ' + au],
                [tr('Tempo-luz', 'Light time'), duration((d * AU) / C, 3)],
                [
                  tr('Órbita de Netuno / régua', 'Neptune orbit / ruler'),
                  n((100 * (30.07 - start)) / s.span, 4) + '%',
                ],
              ]}
            />
          </div>
        </div>
        <Note>
          {tr(
            'O marco da Terra fica a 1 UA no mesmo raio. A régua mede uma viagem idealizada em linha reta. As fronteiras dependem do fenômeno escolhido.',
            'Earth’s marker sits at 1 AU on the same ray. The ruler measures an idealized straight journey. Different phenomena define different boundaries.',
          )}
        </Note>
        <div className="row">
          {(['pluto', 'haumea', 'makemake', 'eris'] as Id[]).map(id => (
            <Button icon={Orbit} key={id} onClick={() => a.select(id, true)}>
              {name(id)}
            </Button>
          ))}
        </div>
      </div>
    </Dialog>
  )
}
