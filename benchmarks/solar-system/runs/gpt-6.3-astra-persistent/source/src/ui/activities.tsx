import {
  ArrowRight,
  Award,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  Lightbulb,
  NotebookPen,
  Play,
  RotateCcw,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { app as a } from '../controller'
import { type Id, type Pair } from '../science/catalog'
import { Button, Dialog, Icon, Thumb } from './bits'

type Activity = {
  title: Pair
  task: Pair
  hint: Pair
  reason: Pair
  action: Pair
  answers?: Pair[]
  body: Id
}
export const activities: Activity[] = [
  {
    title: ['Ordem dos planetas', 'Planetary order'],
    task: [
      'Parta do Sol e selecione o primeiro planeta depois de Vênus.',
      'Start at the Sun and select the first planet beyond Venus.',
    ],
    hint: [
      'Mercúrio vem primeiro e Vênus em segundo. Procure oceanos azuis.',
      'Mercury comes first and Venus second. Look for blue oceans.',
    ],
    reason: [
      'A Terra é o terceiro planeta do Sol. Comparamos o tamanho das órbitas, pois a posição na tela depende da perspectiva.',
      'Earth is third from the Sun. We use orbital size because screen order depends on perspective.',
    ],
    action: ['Buscar um planeta', 'Find a planet'],
    body: 'earth',
  },
  {
    title: ['Dois mundos rochosos', 'Two rocky worlds'],
    task: [
      'Qual tem maior diâmetro médio, Terra ou Marte? Faça uma previsão antes de medir.',
      'Which has a larger mean diameter, Earth or Mars? Predict before measuring.',
    ],
    answers: [
      ['Terra', 'Earth'],
      ['Marte', 'Mars'],
    ],
    hint: ['O diâmetro de Marte é menor que 7.000 km.', 'Mars is less than 7,000 km wide.'],
    reason: [
      'Marte tem pouco mais da metade do diâmetro terrestre. O diâmetro é uma medida linear.',
      'Mars has just over half the diameter of Earth. Diameter is a linear measure.',
    ],
    action: ['Conferir na comparação', 'Check in comparison'],
    body: 'mars',
  },
  {
    title: ['Um dia maior que um ano', 'A day longer than a year'],
    task: [
      'Abra Dados em Vênus e compare a rotação sideral com o período orbital. Qual leva mais tempo?',
      'Open Data on Venus and compare sidereal spin and orbital period. Which takes longer?',
    ],
    answers: [
      ['Uma órbita', 'One orbit'],
      ['Uma rotação sideral', 'One sidereal spin'],
    ],
    hint: [
      'O dia solar também depende do movimento ao redor do Sol. Use a linha sideral.',
      'Solar day also depends on motion around the Sun. Use the sidereal row.',
    ],
    reason: [
      'Vênus leva cerca de 243 dias para girar e 225 dias para orbitar o Sol. Sua rotação é retrógrada.',
      'Venus takes about 243 days to spin and 225 to orbit the Sun. Its spin is retrograde.',
    ],
    action: ['Ler os dados', 'Read data'],
    body: 'venus',
  },
  {
    title: ['A face iluminada', 'The illuminated face'],
    task: [
      'No laboratório, encontre a fase que mostra a maior parte iluminada da Lua.',
      'Use the lab to find the phase with the greatest illuminated fraction.',
    ],
    hint: ['Mova o controle em direção a 180°.', 'Move the slider toward 180°.'],
    reason: [
      'Na Lua cheia vemos quase toda a metade iluminada. A inclinação normalmente afasta a Lua da sombra terrestre.',
      'At full Moon we see almost all the sunlit half. Inclination usually carries the Moon clear of Earth’s shadow.',
    ],
    action: ['Explorar as fases', 'Explore phases'],
    body: 'moon',
  },
  {
    title: ['Uma volta de Mercúrio', 'One Mercury orbit'],
    task: [
      'Observe um período de Mercúrio. Acompanhe o progresso da volta sem alterar a data.',
      'Watch one Mercury period. Follow the progress without jumping in time.',
    ],
    hint: [
      'A observação para no fim do período. Você pode pausar e continuar.',
      'Observation stops at the end of a period. You can pause and resume.',
    ],
    reason: [
      'Mercúrio completa uma volta em cerca de 88 dias. O planeta mais próximo do Sol viaja mais rapidamente e percorre uma órbita menor que a nossa.',
      'Mercury takes about 88 days. The innermost planet travels faster along a smaller orbit than ours.',
    ],
    action: ['Observar uma órbita', 'Observe one orbit'],
    body: 'mercury',
  },
  {
    title: ['Estações sem inclinação', 'Seasons without tilt'],
    task: [
      'Imagine a Terra com o eixo perpendicular à órbita. Ajuste a inclinação até conseguir essa geometria.',
      'Imagine Earth with its axis perpendicular to the orbit. Adjust tilt to create that geometry.',
    ],
    hint: [
      'O valor procurado é zero em relação à normal ao plano.',
      'Look for zero relative to the plane normal.',
    ],
    reason: [
      'Sem inclinação, a declinação solar fica nula e a duração do dia fora dos polos permanece perto de 12 horas neste modelo.',
      'With zero tilt solar declination vanishes. Outside the poles this model gives about 12 h of daylight throughout the year.',
    ],
    action: ['Mudar a inclinação', 'Change tilt'],
    body: 'earth',
  },
  {
    title: ['A divisão de Cassini', 'The Cassini Division'],
    task: [
      'Observe os anéis de Saturno e encontre a faixa escura entre A e B. O que ela representa?',
      'Inspect Saturn’s rings and find the dark band between A and B. What does it represent?',
    ],
    answers: [
      ['Uma nuvem em Saturno', 'A cloud on Saturn'],
      ['Uma região menos densa dos anéis', 'A less dense region of the rings'],
    ],
    hint: [
      'Gire o sistema. A faixa acompanha o plano dos anéis.',
      'Rotate the view. The band follows the ring plane.',
    ],
    reason: [
      'A divisão de Cassini é mais pobre em partículas que os anéis vizinhos. A transparência do desenho é aproximada.',
      'The Cassini Division has fewer particles than neighboring rings. The displayed transparency is approximate.',
    ],
    action: ['Focar os anéis', 'Focus rings'],
    body: 'saturn',
  },
  {
    title: ['A família de Europa', 'Europa’s family'],
    task: [
      'Selecione o planeta que Europa orbita. Use o catálogo ou localize-o na cena.',
      'Select Europa’s parent planet. Use the catalog or locate it in the scene.',
    ],
    hint: ['Io e Ganimedes também orbitam esse gigante.', 'Io and Ganymede orbit the same giant.'],
    reason: [
      'Europa é uma das quatro grandes luas galileanas de Júpiter. Sua órbita é medida em relação ao centro do planeta.',
      'Europa is one of Jupiter’s four large Galilean moons. Its orbit is measured relative to the planet’s center.',
    ],
    action: ['Procurar o planeta', 'Find the planet'],
    body: 'europa',
  },
  {
    title: ['Massa na Lua', 'Mass on the Moon'],
    task: [
      'No laboratório, calcule o peso de uma massa de 70 kg na Lua.',
      'Use the lab to find the weight of a 70 kg mass on the Moon.',
    ],
    hint: [
      'Vá até Peso e massa e escolha Lua. A massa em kg fica igual.',
      'Go to Weight and mass and choose the Moon. Mass in kg stays constant.',
    ],
    reason: [
      'A massa continua em 70 kg. Com g perto de 1,62 m/s², o peso na Lua é cerca de 113 N.',
      'Mass remains 70 kg. With g near 1.62 m/s², lunar weight is about 113 N.',
    ],
    action: ['Calcular peso', 'Calculate weight'],
    body: 'moon',
  },
  {
    title: ['Um pulso até a Lua', 'A pulse to the Moon'],
    task: [
      'Preveja se a luz leva segundos ou minutos da Terra à Lua. Envie um pulso na régua.',
      'Predict whether light takes seconds or minutes from Earth to the Moon. Send a pulse with the ruler.',
    ],
    hint: [
      'A luz percorre quase 300 mil quilômetros por segundo.',
      'Light travels nearly 300 thousand kilometers per second.',
    ],
    reason: [
      'A distância entre centros corresponde a cerca de 1,3 segundo-luz. A animação de três segundos torna o trajeto fácil de ver.',
      'Center separation is about 1.3 light-seconds. The three-second animation makes the path easy to see.',
    ],
    action: ['Abrir régua Terra–Lua', 'Open Earth–Moon ruler'],
    body: 'earth',
  },
  {
    title: ['Uma maquete com o Sol', 'A model with the Sun'],
    task: [
      'Mude a referência de diâmetro da maquete para o Sol e veja quanto espaço sobra para a Terra.',
      'Switch the scale model’s diameter reference to the Sun and look at how small Earth becomes.',
    ],
    hint: ['O seletor de referência fica abaixo do gráfico.', 'The reference selector is below the chart.'],
    reason: [
      'Cerca de 109 Terras cabem lado a lado no diâmetro do Sol. Se o Sol medir 1 cm, o diâmetro da Terra fica abaixo de 0,1 mm.',
      'About 109 Earths fit across the Sun. With a 1 cm Sun, Earth is less than 0.1 mm across.',
    ],
    action: ['Criar maquete', 'Build model'],
    body: 'sun',
  },
  {
    title: ['Limites do modelo', 'Limits of the model'],
    task: [
      'Consulte as fontes de Plutão. O que acontece ao usar elementos orbitais fixos longe de sua época?',
      'Read Pluto’s sources. What happens when fixed orbital elements are used far from their epoch?',
    ],
    answers: [
      ['A incerteza aumenta', 'Uncertainty grows'],
      ['A posição se torna exata', 'The position becomes exact'],
    ],
    hint: [
      'A gravidade de outros corpos perturba a órbita real.',
      'The gravity of other objects perturbs the actual orbit.',
    ],
    reason: [
      'Um conjunto fixo descreve uma órbita ideal. Interações com outros corpos importam ao longo do tempo.',
      'One fixed set describes an ideal orbit. Interactions with other objects become important over time.',
    ],
    action: ['Inspecionar fontes', 'Inspect sources'],
    body: 'pluto',
  },
]
export function Activities() {
  const { tr, local } = a.l,
    { activities: done, sequence, tours } = a.library
  const milestones = [
    [a.library.visited.length >= 4, tr('Quatro destinos', 'Four destinations')],
    [a.library.discoveries.length === 5, tr('Exploração completa', 'Explorer basics')],
    [tours.length > 0, tr('Viajante', 'Traveler')],
    [done.length >= 6, tr('Investigador', 'Investigator')],
    [done.length === 12, tr('Curador do céu', 'Sky curator')],
  ] as const
  return (
    <Dialog title={tr('Atividades', 'Activities')} kind="wide">
      <div className="stack">
        <div className="between wrap">
          <div>
            <div className="kicker">{tr('Seu progresso', 'Your progress')}</div>
            <h2>{done.length} / 12</h2>
          </div>
          <Button icon={Play} primary onClick={() => a.startLesson(sequence ?? 0, true)}>
            {sequence != null
              ? tr('Continuar sequência', 'Resume sequence')
              : tr('Iniciar sequência', 'Start sequence')}
          </Button>
        </div>
        <progress className="full-progress" value={done.length} max={12} />
        <div className="row">
          {milestones.map(([ok, label]) => (
            <span className={'badge ' + (ok ? '' : 'pending')} key={label}>
              {ok ? <Award size={14} /> : <Circle size={13} />} {label}
            </span>
          ))}
        </div>
        <p>
          {tr(
            'Escolha um desafio ou faça três por vez em sequência. Seu lugar fica salvo neste navegador.',
            'Pick a challenge or follow a sequence of three at a time. Your place is saved in this browser.',
          )}
        </p>
        <div className="activity-grid">
          {activities.map(({ title, body }, i) => (
            <button type="button" className="menu-row" key={i} onClick={() => a.startLesson(i)}>
              <Thumb id={body} size={29} />
              <span>
                <small>
                  {String(i + 1).padStart(2, '0')} ·{' '}
                  {done.includes(i) ? tr('Concluída', 'Completed') : tr('Atividade', 'Activity')}
                </small>
                {local(title)}
              </span>
              {done.includes(i) ? (
                <CheckCircle aria-hidden size={18} />
              ) : (
                <ChevronRight aria-hidden size={16} />
              )}
            </button>
          ))}
        </div>
        <div className="between wrap">
          <Button icon={NotebookPen} onClick={() => a.openLibrary('note')}>
            {tr('Diário de descobertas', 'Discovery journal')}
          </Button>
          <Button
            className="flat"
            icon={RotateCcw}
            onClick={() =>
              a.ask(
                tr(
                  'Zerar apenas as atividades concluídas e a sequência?',
                  'Clear completed activities and sequence only?',
                ),
                () => {
                  a.library.activities = []
                  a.library.sequence = null
                  a.lesson = null
                  a.persist(true)
                  a.update()
                },
              )
            }
          >
            {tr('Zerar atividades', 'Reset activities')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
export function Lesson() {
  const q = a.lesson!,
    { local, tr } = a.l,
    x = activities[q.id]
  const [small, collapse] = useState(false)
  const exit = () => {
    a.lesson = null
    a.update()
  }
  const next = () => {
    exit()
    if (q.sequence && q.id < 11 && (q.id + 1) % 3 !== 0) a.startLesson(q.id + 1, true)
    else a.open('activities')
  }
  const question = !!x.answers && (q.id === 1 ? q.stage === 0 : q.stage > 0)
  const minimal = small || (!!a.ruler && !q.ok)
  if (minimal)
    return (
      <div className="activity-panel slimmed panel" data-cover="">
        <div className="mini-head">
          <button
            type="button"
            className="text-link"
            onClick={() => {
              a.ruler = null
              collapse(false)
              a.update()
            }}
          >
            {local(x.title)}
            <ChevronUp size={15} />
          </button>
          <Icon icon={X} label={tr('Sair da atividade', 'Exit activity')} onClick={exit} />
        </div>
      </div>
    )
  return (
    <section className="activity-panel panel" data-cover="sheet">
      <div className="top-row">
        <div className="kicker">
          {tr('Atividade', 'Activity')} {q.id + 1} / 12
        </div>
        <Icon icon={ChevronDown} label={tr('Recolher', 'Minimize')} onClick={() => collapse(true)} />
        <Icon icon={X} label={tr('Sair da atividade', 'Exit activity')} onClick={exit} />
      </div>
      <h2>{local(x.title)}</h2>
      {q.ok ? (
        <>
          <span className="answer" role="status">
            {tr('Objetivo atingido', 'Goal reached')}
          </span>
          <p>{local(x.reason)}</p>
          <div className="actions">
            <Button onClick={() => a.edit('note')} icon={NotebookPen}>
              {tr('Anotar', 'Take a note')}
            </Button>
            <Button primary onClick={next}>
              {tr('Continuar', 'Continue')}
              <ArrowRight size={16} />
            </Button>
          </div>
        </>
      ) : (
        <>
          <p>
            {q.id === 1 && q.stage
              ? tr(
                  'Confirme a previsão na comparação, selecionando a Terra como referência.',
                  'Confirm the prediction in comparison by selecting Earth as reference.',
                )
              : local(x.task)}
          </p>
          {question ? (
            x.answers!.map((ans, i) => (
              <Button key={i} active={q.choice === i} onClick={() => a.guess(i)}>
                {local(ans)}
              </Button>
            ))
          ) : (
            <Button primary disabled={q.id === 4 && !!a.clock.orbit} onClick={() => a.lessonAction()}>
              {local(x.action)}
              <ArrowRight size={15} />
            </Button>
          )}
          {(q.error || q.hint) && (
            <p className="hint" role="status">
              {q.error ? tr('Tente de novo. ', 'Try again. ') : ''}
              {local(x.hint)}
            </p>
          )}
          {!q.hint && !q.error && (
            <button
              type="button"
              className="text-link"
              onClick={() => {
                q.hint = true
                a.update()
              }}
            >
              <Lightbulb size={15} />
              {tr('Mostrar dica', 'Show hint')}
            </button>
          )}
        </>
      )}
    </section>
  )
}
