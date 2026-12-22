// What the twenty tools and twelve scenarios are called, and the one line that explains each.
type Pair = readonly [string, string];
export interface ToolText { name: Pair; tip: Pair; line: Pair }

export const GROUPS: { label: Pair; tools: string[] }[] = [
  { label: ['Mover', 'Move'], tools: ['hand', 'launch', 'pull', 'spin'] },
  { label: ['Criar', 'Create'], tools: ['bodies', 'swarm', 'ring', 'sculpt'] },
  { label: ['Destruir', 'Destroy'], tools: ['laser', 'slice', 'bomb', 'hole'] },
  { label: ['Transformar', 'Transform'], tools: ['mass', 'heat', 'material', 'clone'] },
  { label: ['Universo', 'Universe'], tools: ['gravity', 'supernova', 'antimatter', 'xray'] },
];

export const TOOLS: Record<string, ToolText> = {
  hand: { name: ['Mão', 'Hand'], tip: ['Pegue e arremesse qualquer coisa', 'Grab anything and throw it'], line: ['Arraste um corpo e solte em movimento para arremessar.', 'Drag a body and let go while moving to throw it.'] },
  launch: { name: ['Lançar', 'Launch'], tip: ['Um canhão planetário', 'A planetary cannon'], line: ['Aponte para um mundo e dispare.', 'Point at a world and fire.'] },
  pull: { name: ['Puxar', 'Pull'], tip: ['Um raio trator', 'A tractor beam'], line: ['Segure para atrair matéria até o cursor. Com Shift, empurra.', 'Hold to draw matter to the cursor. With Shift it pushes.'] },
  spin: { name: ['Girar', 'Spin'], tip: ['Gire um mundo cada vez mais rápido', 'Turn a world faster and faster'], line: ['Arraste ao redor de um corpo para girá-lo cada vez mais rápido.', 'Drag around a body to spin it faster and faster.'] },
  bodies: { name: ['Corpos', 'Bodies'], tip: ['O catálogo do sistema', 'The catalogue'], line: ['Clique para colocar. Aperte, puxe e solte para arremessar.', 'Click to place. Press, pull and release to throw.'] },
  swarm: { name: ['Enxame', 'Swarm'], tip: ['Pinte uma chuva de asteroides', 'Paint an asteroid storm'], line: ['Pinte rochas no espaço; elas voam na direção do traço.', 'Paint rocks into space; they fly the way you stroke.'] },
  ring: { name: ['Anel', 'Ring'], tip: ['Dê anéis a qualquer mundo', 'Give any world rings'], line: ['Arraste para fora de um corpo para traçar o anel.', 'Drag outward from a body to lay a ring.'] },
  sculpt: { name: ['Esculpir', 'Sculpt'], tip: ['Desenhe com matéria', 'Draw with matter'], line: ['Pinte uma forma no vazio. Depois, solte-a à gravidade.', 'Paint a shape in empty space, then let gravity have it.'] },
  laser: { name: ['Laser', 'Laser'], tip: ['Corte e derreta', 'Cut and melt'], line: ['Segure e varra para cortar e derreter.', 'Hold and sweep to cut and melt.'] },
  slice: { name: ['Fatiar', 'Slice'], tip: ['Um corte limpo', 'One clean cut'], line: ['Trace uma linha sobre um corpo para parti-lo.', 'Draw a line across a body to part it.'] },
  bomb: { name: ['Bomba', 'Bomb'], tip: ['De uma cicatriz ao fim do mundo', 'From a scar to the end of the world'], line: ['Segure para carregar, solte para detonar.', 'Hold to charge, release to detonate.'] },
  hole: { name: ['Buraco negro', 'Black hole'], tip: ['Solte e observe', 'Drop it and watch'], line: ['Clique para soltar um. Clique nele para tirá-lo.', 'Click to drop one. Click it again to take it away.'] },
  mass: { name: ['Massa', 'Mass'], tip: ['Mais pesado, mais leve, maior, menor', 'Heavier, lighter, larger, smaller'], line: ['Clique em um corpo e mude seu peso e seu tamanho.', 'Click a body, then change its weight and size.'] },
  heat: { name: ['Calor', 'Heat'], tip: ['Um maçarico e um congelador', 'A torch and a freezer'], line: ['Segure para aquecer. Com Shift, congela.', 'Hold to heat. With Shift it freezes.'] },
  material: { name: ['Material', 'Material'], tip: ['Do que ele é feito?', 'What is it made of?'], line: ['Escolha do que ele é feito e clique em um corpo.', 'Choose what it is made of, then click a body.'] },
  clone: { name: ['Clonar', 'Clone'], tip: ['Outro, exatamente igual', 'Another one, exactly the same'], line: ['Aperte sobre um corpo e arraste uma cópia para fora.', 'Press on a body and drag out a copy.'] },
  gravity: { name: ['Gravidade', 'Gravity'], tip: ['Um controle para o universo inteiro', 'One dial for the whole universe'], line: ['Um só controle para o universo inteiro.', 'One dial for the whole universe.'] },
  supernova: { name: ['Supernova', 'Supernova'], tip: ['O fim de uma estrela', 'End a star'], line: ['Clique em uma estrela para encerrá-la.', 'Click a star to end it.'] },
  antimatter: { name: ['Antimatéria', 'Antimatter'], tip: ['O que ela toca desaparece', 'Whatever it touches is gone'], line: ['Solte um pedaço; o que ele tocar desaparece.', 'Drop a piece; whatever it touches is gone.'] },
  xray: { name: ['Raio X', 'X-ray'], tip: ['Veja por dentro', 'See inside'], line: ['Clique em um corpo para abri-lo e arraste para girar o corte.', 'Click a body to open it, then drag to turn the cut.'] },
};

export const SCENES: Record<string, { name: Pair; line: Pair }> = {
  slow: { name: ['Encontro lento', 'Slow encounter'], line: ['A Terra e um mundo como Marte, tão devagar quanto a gravidade permite.', 'Earth and a Mars-size world, as slowly as gravity allows.'] },
  graze: { name: ['Golpe de raspão', 'Grazing blow'], line: ['O mesmo par, de lado, a 19 km/s.', 'The same pair, off to the side, at 19 km/s.'] },
  fast: { name: ['De frente, a toda', 'Fast head-on'], line: ['O mesmo par, em cheio, a 48 km/s.', 'The same pair, dead centre, at 48 km/s.'] },
  birth: { name: ['O nascimento da Lua', 'Birth of the Moon'], line: ['O impacto inclinado que pode ter nos dado a Lua.', 'The slanting impact that may have given us the Moon.'] },
  hole: { name: ['Planeta e buraco negro', 'Planet and black hole'], line: ['A Terra passa perto demais de um buraco negro.', 'Earth passes too close to a black hole.'] },
  moonfall: { name: ['A Lua cai', 'The Moon falls'], line: ['Ela para no meio da órbita. E cai.', 'It stops in its orbit. And drops.'] },
  intruder: { name: ['O intruso', 'The intruder'], line: ['Um planeta errante cruza os anéis de Saturno.', 'A rogue planet crosses Saturn’s rings.'] },
  doughnut: { name: ['Mundo-rosquinha', 'Doughnut world'], line: ['Um planeta inteiro de rocha em forma de anel.', 'A planet’s worth of rock in the shape of a ring.'] },
  jupiter: { name: ['A Terra encontra Júpiter', 'Earth meets Jupiter'], line: ['Um mundo pequeno desaparece em um gigante.', 'A small world disappears into a giant.'] },
  storm: { name: ['Tempestade de asteroides', 'Asteroid storm'], line: ['Centenas de rochas a caminho da Terra.', 'Hundreds of rocks on their way to Earth.'] },
  twosuns: { name: ['Dois sóis', 'Two suns'], line: ['Um planeta tentando viver ao redor de um par de estrelas.', 'A planet trying to live around a pair of stars.'] },
  nosun: { name: ['O Sol sumiu', 'The Sun is gone'], line: ['Cada planeta segue em linha reta, para o escuro.', 'Every planet carries on in a straight line, into the dark.'] },
};
