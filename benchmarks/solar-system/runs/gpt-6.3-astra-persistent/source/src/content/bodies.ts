import type { Id, Pair } from '../science/catalog'
// Lead sentence followed by two short observations, grouped with the NASA and JPL routes in the inspector.
export const stories: Record<Id, Pair> = {
  sun: [
    'Uma estrela de plasma mantém os planetas em órbita pela gravidade. | No núcleo, a fusão de hidrogênio libera energia. | A fotosfera é a camada visível. O equador gira mais depressa que os polos.',
    'The gravity of this plasma star keeps the planets in orbit. | Hydrogen fusion releases energy in the core. | The photosphere is the visible layer. The equator spins faster than the poles.',
  ],
  mercury: [
    'Um pequeno mundo rochoso marcado por bilhões de anos de impactos. | Três rotações correspondem a cerca de duas voltas em torno do Sol. | Uma exosfera tênue pouco retém o calor durante a longa noite.',
    'A small rocky world marked by billions of years of impacts. | Three spins take about as long as two trips around the Sun. | A thin exosphere retains little heat during the long night.',
  ],
  venus: [
    'Um manto de nuvens claras envolve o planeta mais quente do sistema. | O gás carbônico da atmosfera densa intensifica o efeito estufa. | Sua rotação retrógrada leva mais tempo que um ano venusiano.',
    'A bright cloud deck surrounds the hottest planet in the system. | Carbon dioxide in its dense atmosphere intensifies the greenhouse effect. | A retrograde spin takes longer than a Venusian year.',
  ],
  earth: [
    'Nosso mundo de oceanos, o terceiro planeta a partir do Sol. | Água líquida cobre cerca de 71% da superfície. | A inclinação do eixo muda a distribuição da luz solar ao longo do ano e dá origem às estações.',
    'Our ocean world, third from the Sun. | Liquid water covers about 71% of the surface. | Axial tilt changes how sunlight is distributed through the year and gives rise to seasons.',
  ],
  mars: [
    'O ferro oxidado na poeira dá cor ao planeta vermelho. | As calotas polares contêm gelo de água e de gás carbônico. | Um dia solar em Marte dura cerca de 24 horas e 39 minutos.',
    'Oxidized iron in fine dust gives the red planet its color. | The polar caps contain water ice and frozen carbon dioxide. | A solar day on Mars lasts about 24 hours and 39 minutes.',
  ],
  jupiter: [
    'O maior dos planetas é um gigante gasoso de hidrogênio e hélio. | Faixas de nuvens correm em sentidos diferentes. | A Grande Mancha Vermelha é uma tempestade persistente. A posição no mapa é ilustrativa.',
    'The largest planet is a gas giant made mostly of hydrogen and helium. | Neighboring cloud belts flow in different directions. | The Great Red Spot is a persistent storm. Its position on this map is illustrative.',
  ],
  saturn: [
    'Os anéis de Saturno reúnem incontáveis partículas, sobretudo de gelo. | A divisão de Cassini separa os anéis A e B. | A densidade média deste gigante gasoso é menor que a da água líquida.',
    'Saturn’s rings contain countless particles, mostly ice. | The Cassini Division separates the A and B rings. | The average density of this gas giant is lower than that of liquid water.',
  ],
  uranus: [
    'O eixo deste gigante de gelo fica quase deitado no plano da órbita. | Perto dos solstícios, cada polo pode passar anos sob luz ou escuridão. | Metano na atmosfera absorve luz vermelha e contribui para o tom ciano.',
    'The spin axis of this ice giant lies nearly in its orbital plane. | Around solstices a pole can spend years in light or darkness. | Atmospheric methane absorbs red light and contributes to the cyan color.',
  ],
  neptune: [
    'O planeta mais distante do Sol completa uma órbita em cerca de 165 anos. | Ventos muito rápidos atravessam sua atmosfera. | O azul intenso de algumas imagens resulta de realce de contraste e cor.',
    'The most distant planet takes about 165 years to orbit the Sun. | Extremely fast winds race across its atmosphere. | The strong blue of some images comes from color and contrast enhancement.',
  ],
  moon: [
    'O satélite natural da Terra nos mostra quase sempre a mesma face. | As manchas escuras são planícies de rocha vulcânica chamadas mares. | As fases revelam quanto da metade iluminada vemos daqui.',
    'Earth’s natural satellite nearly always shows us the same face. | Dark patches are plains of volcanic rock called maria. | Phases reveal how much of the illuminated half we can see from Earth.',
  ],
  phobos: [
    'A maior e mais próxima das duas luas de Marte tem forma irregular. | A cratera Stickney domina sua superfície. | Completa mais de três voltas durante uma rotação de Marte.',
    'The larger and closer of the two Martian moons has an irregular shape. | Stickney crater dominates its surface. | It makes more than three orbits during one Martian rotation.',
  ],
  deimos: [
    'A menor das luas de Marte orbita além de Fobos. | É menos irregular que sua vizinha. | Seu período orbital supera por pouco o dia marciano.',
    'The smaller Martian moon orbits farther out than Phobos. | Its outline is less irregular than its neighbor’s. | Its orbital period slightly exceeds the Martian day.',
  ],
  io: [
    'A lua galileana mais interna é um mundo de vulcões. | A deformação provocada pelas marés aquece seu interior. | Depósitos vulcânicos renovam a superfície colorida.',
    'The innermost Galilean moon is a volcanic world. | Tidal flexing heats its interior. | Volcanic deposits renew the colorful surface.',
  ],
  europa: [
    'Uma crosta de gelo fraturada envolve Europa. | Há fortes indícios de um oceano salgado abaixo dela. | A órbita leva aproximadamente o dobro do tempo da órbita de Io.',
    'A fractured icy crust surrounds Europa. | Strong evidence points to a salty ocean below it. | One orbit takes about twice as long as Io’s.',
  ],
  ganymede: [
    'A maior lua do Sistema Solar ultrapassa Mercúrio em diâmetro. | Ganimedes tem um campo magnético próprio. | Há evidências de água salgada sob o gelo.',
    'The Solar System’s largest moon is wider than Mercury. | Ganymede generates its own magnetic field. | Evidence suggests salty water below the ice.',
  ],
  callisto: [
    'Crateras cobrem a antiga superfície de Calisto. | É a mais distante das quatro luas galileanas. | Seu diâmetro é próximo ao de Mercúrio, mas sua densidade é muito menor.',
    'Craters cover the ancient surface of Callisto. | It is the outermost Galilean moon. | Its diameter approaches Mercury’s, but its density is much lower.',
  ],
  titan: [
    'Névoa espessa esconde a superfície da maior lua de Saturno. | Lagos de metano e etano líquidos pontuam a paisagem. | A sonda Huygens desceu pela atmosfera em 2005.',
    'Thick haze conceals the surface of Saturn’s largest moon. | Lakes of liquid methane and ethane dot its landscape. | Huygens descended through the atmosphere in 2005.',
  ],
  enceladus: [
    'Uma lua gelada com um oceano sob a superfície. | Jatos ricos em água escapam perto do polo sul. | A Cassini estudou material dessas plumas.',
    'A moon with an ocean under its icy surface. | Water-rich jets escape near the south pole. | Cassini studied material in these plumes.',
  ],
  miranda: [
    'Miranda reúne terrenos muito diferentes em uma superfície pequena. | Escarpas e sulcos registram uma história geológica complexa. | É a mais interna das cinco grandes luas de Urano.',
    'Miranda packs varied terrain into a small surface. | Scarps and grooves record a complex geological history. | It is the innermost of the five major Uranian moons.',
  ],
  ariel: [
    'A superfície clara de Ariel é cortada por vales. | Gelo e rocha fazem parte de sua composição. | Sua órbita fica entre as de Miranda e Umbriel.',
    'Valleys cut across Ariel’s bright surface. | Ice and rock make up this moon. | Its orbit lies between Miranda and Umbriel.',
  ],
  umbriel: [
    'Uma lua escura e marcada por impactos. | A Voyager 2 revelou crateras no hemisfério sul. | Seu tamanho é muito parecido com o de Ariel.',
    'A dark moon scarred by impacts. | Voyager 2 revealed craters in the southern hemisphere. | Its size is very close to Ariel’s.',
  ],
  titania: [
    'A maior das luas de Urano guarda sinais de atividade geológica passada. | Grandes falhas atravessam a superfície. | Uma volta demora quase nove dias terrestres.',
    'The largest moon of Uranus shows signs of past geologic activity. | Long faults cross its surface. | An orbit takes nearly nine Earth days.',
  ],
  oberon: [
    'Oberon é a segunda maior lua de Urano. | Sua superfície antiga conserva muitas crateras. | Entre as cinco grandes luas, é a que orbita mais longe.',
    'Oberon is the second largest moon of Uranus. | Its old surface retains many craters. | Of the five major moons, it orbits farthest out.',
  ],
  triton: [
    'Tritão orbita Netuno em sentido contrário à rotação do planeta. | Sua órbita sugere que ele foi capturado. | A Voyager 2 observou plumas acima da superfície gelada.',
    'Triton orbits Neptune against the planet’s spin. | Its orbit suggests capture. | Voyager 2 saw plumes above the frozen surface.',
  ],
  charon: [
    'Caronte mede cerca de metade do diâmetro de Plutão. | A gravidade mantém os dois com as mesmas faces voltadas um para o outro. | A região avermelhada no polo é ilustrativa neste mapa.',
    'Charon is roughly half as wide as Pluto. | Gravity keeps the pair facing one another. | The reddish polar feature on this map is illustrative.',
  ],
  ceres: [
    'O maior corpo do cinturão principal fica entre Marte e Júpiter. | Sais contribuem para os pontos brilhantes de Ceres. | A missão Dawn estudou esse planeta anão em órbita.',
    'The largest object in the main belt lies between Mars and Jupiter. | Salts contribute to bright patches on Ceres. | Dawn studied this dwarf planet from orbit.',
  ],
  pluto: [
    'Plutão faz parte do cinturão de Kuiper. | A missão New Horizons revelou montanhas e planícies de gelo. | Sua órbita é bem mais inclinada e excêntrica que a da Terra.',
    'Pluto belongs to the Kuiper Belt. | New Horizons revealed mountains and plains of ice. | Its orbit is much more tilted and eccentric than Earth’s.',
  ],
  eris: [
    'Uma órbita muito alongada leva Éris a grandes distâncias do Sol. | Disnomia é sua lua conhecida. | O período de rotação é incerto neste conjunto de dados.',
    'A highly elongated orbit takes Eris far from the Sun. | Dysnomia is its known moon. | The rotation period is uncertain in this dataset.',
  ],
  haumea: [
    'A rotação rápida de Haumea acompanha uma forma alongada. | Duas luas conhecidas viajam com ele. | Um diâmetro médio resume dimensões muito diferentes.',
    'Haumea’s fast spin accompanies an elongated shape. | Two known moons travel with it. | A mean diameter summarizes very different dimensions.',
  ],
  makemake: [
    'Um planeta anão gelado que orbita além de Netuno. | Uma pequena lua foi identificada em imagens do Hubble. | A órbita em torno do Sol leva mais de três séculos.',
    'An icy dwarf planet orbiting beyond Neptune. | A small moon was identified in Hubble images. | Its solar orbit takes more than three centuries.',
  ],
  vesta: [
    'Vesta é um grande asteroide rochoso de contorno irregular. | Um grande impacto deixou uma bacia na região polar sul. | Foi o primeiro destino orbital da missão Dawn.',
    'Vesta is a large rocky asteroid with an irregular outline. | A large impact left a basin near the south pole. | It was Dawn’s first orbital destination.',
  ],
  comet: [
    'Um cometa hipotético para investigar a luz e o vento solar. | O núcleo aquecido libera poeira e gás que formam a coma. | A cauda azul de íons aponta para longe do Sol. A poeira forma uma curva ilustrativa.',
    'A hypothetical comet for studying sunlight and the solar wind. | Heating releases dust and gas from the nucleus into the coma. | The blue ion tail points away from the Sun. The dust tail follows an illustrative curve.',
  ],
}
