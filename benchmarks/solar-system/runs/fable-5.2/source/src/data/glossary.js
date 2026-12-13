// Glossary and "About this model" texts (pt-BR and English).
// `try` names an action or scene set-up that lets the reader see the idea in the observatory.

export const GLOSSARY = [
  {
    id: 'au', term: { pt: 'Unidade astronômica (UA)', en: 'Astronomical unit (AU)' },
    def: {
      pt: 'Unidade de distância definida como exatamente 149.597.870,7 km, aproximadamente a distância média entre a Terra e o Sol. É a régua natural do Sistema Solar: Júpiter fica a cerca de 5,2 UA do Sol e Netuno a cerca de 30 UA.',
      en: 'A unit of distance defined as exactly 149,597,870.7 km, roughly the average distance between Earth and the Sun. It is the natural ruler of the Solar System: Jupiter is about 5.2 AU from the Sun and Neptune about 30 AU.',
    },
    try: { action: 'layer.distanceRings', label: { pt: 'Mostrar anéis de distância', en: 'Show distance rings' } },
  },
  {
    id: 'lightTime', term: { pt: 'Tempo-luz', en: 'Light-time' },
    def: {
      pt: 'O tempo que a luz leva para percorrer uma distância, viajando a 299.792,458 km/s. A luz do Sol leva cerca de 8 minutos e 19 segundos para percorrer 1 UA. É também o atraso mínimo de qualquer sinal de rádio entre a Terra e uma sonda.',
      en: 'The time light takes to cover a distance, travelling at 299,792.458 km/s. Sunlight takes about 8 minutes and 19 seconds to cross 1 AU. It is also the minimum delay of any radio signal between Earth and a spacecraft.',
    },
    try: { action: 'tool.measure', label: { pt: 'Abrir a ferramenta de medição', en: 'Open the measuring tool' } },
  },
  {
    id: 'diameter', term: { pt: 'Diâmetro', en: 'Diameter' },
    def: {
      pt: 'A largura de um corpo medida passando pelo centro: o dobro do raio. Planetas que giram depressa são achatados, por isso o diâmetro equatorial é maior que o polar; o raio médio é o de uma esfera com o mesmo volume.',
      en: 'The width of a body measured through its centre: twice the radius. Fast-spinning planets are flattened, so the equatorial diameter is larger than the polar one; the mean radius is that of a sphere with the same volume.',
    },
    try: { action: 'tool.compare', label: { pt: 'Comparar tamanhos', en: 'Compare sizes' } },
  },
  {
    id: 'mass', term: { pt: 'Massa', en: 'Mass' },
    def: {
      pt: 'A quantidade de matéria de um corpo, medida em quilogramas. Não depende do lugar: sua massa é a mesma na Terra e na Lua. A massa dos planetas é obtida do movimento de luas e sondas ao redor deles.',
      en: 'The amount of matter in a body, measured in kilograms. It does not depend on location: your mass is the same on Earth and on the Moon. Planetary masses are obtained from the motion of moons and spacecraft around them.',
    },
  },
  {
    id: 'gravity', term: { pt: 'Gravidade superficial', en: 'Surface gravity' },
    def: {
      pt: 'A aceleração com que um corpo atrai objetos em sua superfície: g = GM / r². Depende da massa e do raio, por isso Saturno, apesar de muito massivo, tem gravidade parecida com a da Terra no nível das nuvens. O peso é a massa multiplicada por g; a massa não muda.',
      en: 'The acceleration with which a body pulls objects at its surface: g = GM / r². It depends on both mass and radius, which is why Saturn, although very massive, has a gravity similar to Earth\'s at its cloud tops. Weight is mass multiplied by g; mass does not change.',
    },
    try: { action: 'tool.compare', label: { pt: 'Ver seu peso em outros mundos', en: 'See your weight on other worlds' } },
  },
  {
    id: 'density', term: { pt: 'Densidade', en: 'Density' },
    def: {
      pt: 'Massa dividida pelo volume. Indica a composição: mundos rochosos têm cerca de 3 a 5,5 g/cm³, mundos gelados cerca de 1 a 2 g/cm³ e Saturno apenas 0,69 g/cm³, menos que a água.',
      en: 'Mass divided by volume. It hints at composition: rocky worlds are about 3 to 5.5 g/cm³, icy worlds about 1 to 2 g/cm³, and Saturn only 0.69 g/cm³, less than water.',
    },
  },
  {
    id: 'rotation', term: { pt: 'Rotação', en: 'Rotation' },
    def: {
      pt: 'O giro de um corpo em torno do próprio eixo. Produz o dia e a noite. Vênus e Urano giram no sentido contrário ao da maioria dos planetas (rotação retrógrada).',
      en: 'The spin of a body about its own axis. It produces day and night. Venus and Uranus spin in the opposite sense to most planets (retrograde rotation).',
    },
    try: { action: 'layer.axes', label: { pt: 'Mostrar o eixo de rotação', en: 'Show the rotation axis' } },
  },
  {
    id: 'revolution', term: { pt: 'Revolução (translação)', en: 'Revolution' },
    def: {
      pt: 'O movimento de um corpo ao redor de outro: os planetas ao redor do Sol, as luas ao redor dos planetas. O tempo de uma volta completa é o período orbital, o "ano" do planeta.',
      en: 'The motion of one body around another: planets around the Sun, moons around planets. The time for one complete lap is the orbital period, the planet\'s "year".',
    },
  },
  {
    id: 'siderealDay', term: { pt: 'Dia sideral', en: 'Sidereal day' },
    def: {
      pt: 'O tempo de uma rotação completa em relação às estrelas distantes. Para a Terra são cerca de 23 h 56 min, um pouco menos que o dia solar.',
      en: 'The time for one full rotation relative to the distant stars. For Earth it is about 23 h 56 min, slightly shorter than the solar day.',
    },
  },
  {
    id: 'solarDay', term: { pt: 'Dia solar', en: 'Solar day' },
    def: {
      pt: 'O tempo entre dois meios-dias seguidos, isto é, para o Sol voltar à mesma posição no céu. Difere do dia sideral porque o planeta avança na órbita enquanto gira. Em Mercúrio um dia solar dura cerca de 176 dias terrestres, o dobro do seu ano.',
      en: 'The time between two successive noons, that is, for the Sun to return to the same position in the sky. It differs from the sidereal day because the planet moves along its orbit while it spins. On Mercury a solar day lasts about 176 Earth days, twice its year.',
    },
  },
  {
    id: 'inclination', term: { pt: 'Inclinação orbital', en: 'Orbital inclination' },
    def: {
      pt: 'O ângulo entre o plano de uma órbita e um plano de referência. Para os planetas a referência é a eclíptica, o plano da órbita da Terra. A órbita da Lua é inclinada cerca de 5,1° em relação à eclíptica, e é por isso que não há eclipses todo mês.',
      en: 'The angle between the plane of an orbit and a reference plane. For planets the reference is the ecliptic, the plane of Earth\'s orbit. The Moon\'s orbit is tilted about 5.1° to the ecliptic, which is why there is not an eclipse every month.',
    },
    try: { action: 'view.side', label: { pt: 'Ver as órbitas de perfil', en: 'See the orbits edge-on' } },
  },
  {
    id: 'eccentricity', term: { pt: 'Excentricidade', en: 'Eccentricity' },
    def: {
      pt: 'Número que mede quanto uma órbita se afasta de um círculo: 0 é um círculo perfeito e valores próximos de 1 são elipses muito alongadas. A órbita da Terra tem excentricidade 0,017; a do cometa didático deste observatório, 0,85.',
      en: 'A number measuring how far an orbit departs from a circle: 0 is a perfect circle and values close to 1 are very elongated ellipses. Earth\'s orbit has an eccentricity of 0.017; this observatory\'s teaching comet, 0.85.',
    },
    try: { action: 'lab.kepler', label: { pt: 'Experimentar no laboratório de órbitas', en: 'Try it in the orbit laboratory' } },
  },
  {
    id: 'axialTilt', term: { pt: 'Inclinação axial (obliquidade)', en: 'Axial tilt (obliquity)' },
    def: {
      pt: 'O ângulo entre o eixo de rotação de um planeta e a perpendicular ao plano de sua órbita. A inclinação de 23,4° da Terra causa as estações: cada hemisfério recebe luz mais direta durante uma parte do ano.',
      en: 'The angle between a planet\'s rotation axis and the perpendicular to its orbital plane. Earth\'s 23.4° tilt causes the seasons: each hemisphere receives more direct light during part of the year.',
    },
    try: { action: 'lab.seasons', label: { pt: 'Abrir o laboratório das estações', en: 'Open the seasons laboratory' } },
  },
  {
    id: 'perihelion', term: { pt: 'Periélio', en: 'Perihelion' },
    def: {
      pt: 'O ponto de uma órbita mais próximo do Sol, onde o corpo se move mais depressa. A Terra passa pelo periélio no início de janeiro, durante o verão do hemisfério sul: a distância ao Sol não é a causa das estações.',
      en: 'The point of an orbit closest to the Sun, where the body moves fastest. Earth passes perihelion in early January, during northern winter: distance from the Sun is not what causes the seasons.',
    },
  },
  {
    id: 'aphelion', term: { pt: 'Afélio', en: 'Aphelion' },
    def: {
      pt: 'O ponto de uma órbita mais distante do Sol, onde o corpo se move mais devagar. Para órbitas em torno de outros corpos os termos gerais são periapse e apoapse (perigeu e apogeu no caso da Terra).',
      en: 'The point of an orbit farthest from the Sun, where the body moves slowest. For orbits around other bodies the general terms are periapsis and apoapsis (perigee and apogee for Earth).',
    },
  },
  {
    id: 'tidalLocking', term: { pt: 'Rotação sincronizada (acoplamento de maré)', en: 'Tidal locking' },
    def: {
      pt: 'Situação em que um corpo gira exatamente uma vez a cada volta ao redor de outro, mostrando sempre a mesma face. É o caso da Lua em relação à Terra e da maioria das grandes luas. Plutão e Caronte estão mutuamente sincronizados.',
      en: 'The situation in which a body spins exactly once for each lap around another, always showing the same face. This is the case for the Moon with respect to Earth and for most large moons. Pluto and Charon are mutually locked.',
    },
    try: { scene: { focus: 'moon', rate: 21600, play: true }, label: { pt: 'Observar a Lua', en: 'Watch the Moon' } },
  },
  {
    id: 'phase', term: { pt: 'Fase', en: 'Phase' },
    def: {
      pt: 'A fração iluminada de um corpo vista por um observador. Metade da Lua está sempre iluminada pelo Sol; a fase depende apenas do ângulo entre Sol, Terra e Lua. A sombra da Terra não participa das fases, apenas dos eclipses lunares.',
      en: 'The illuminated fraction of a body as seen by an observer. Half of the Moon is always lit by the Sun; the phase depends only on the angle between Sun, Earth and Moon. Earth\'s shadow plays no part in the phases, only in lunar eclipses.',
    },
    try: { action: 'lab.moon', label: { pt: 'Abrir o laboratório da Lua', en: 'Open the Moon laboratory' } },
  },
  {
    id: 'eclipse', term: { pt: 'Eclipse', en: 'Eclipse' },
    def: {
      pt: 'Alinhamento em que um corpo passa pela sombra de outro ou encobre o Sol. No eclipse solar a Lua fica entre o Sol e a Terra (Lua nova); no eclipse lunar a Lua atravessa a sombra da Terra (Lua cheia). Só ocorrem quando a Lua nova ou cheia acontece perto do plano da órbita da Terra.',
      en: 'An alignment in which one body passes through the shadow of another or covers the Sun. In a solar eclipse the Moon lies between the Sun and Earth (new moon); in a lunar eclipse the Moon crosses Earth\'s shadow (full moon). They happen only when a new or full moon occurs close to the plane of Earth\'s orbit.',
    },
    try: { action: 'lab.moon', label: { pt: 'Simular eclipses', en: 'Simulate eclipses' } },
  },
  {
    id: 'barycenter', term: { pt: 'Baricentro', en: 'Barycenter' },
    def: {
      pt: 'O centro de massa de um sistema, em torno do qual seus corpos orbitam. O baricentro Terra–Lua fica dentro da Terra, a cerca de 4.700 km do centro. O de Plutão e Caronte fica no espaço entre os dois. Neste observatório, a órbita "da Terra" ao redor do Sol é, a rigor, a órbita do baricentro Terra–Lua.',
      en: 'The centre of mass of a system, around which its bodies orbit. The Earth–Moon barycenter lies inside Earth, about 4,700 km from its centre. The Pluto–Charon barycenter lies in the space between the two. In this observatory, "Earth\'s" orbit around the Sun is strictly the orbit of the Earth–Moon barycenter.',
    },
    try: { scene: { focus: 'pluto', system: true, scale: 'relative', layers: { barycenters: true, labels: true } }, label: { pt: 'Ver o baricentro Plutão–Caronte', en: 'See the Pluto–Charon barycenter' } },
  },
  {
    id: 'frame', term: { pt: 'Referencial', en: 'Reference frame' },
    def: {
      pt: 'O ponto de vista a partir do qual o movimento é descrito. No referencial do Sol os planetas percorrem elipses. No referencial da Terra, o Sol parece girar ao nosso redor e os planetas às vezes parecem andar para trás (movimento retrógrado aparente). O movimento real é o mesmo; muda apenas a descrição.',
      en: 'The point of view from which motion is described. In the Sun\'s frame the planets trace ellipses. In Earth\'s frame the Sun appears to circle us and the planets sometimes appear to move backwards (apparent retrograde motion). The real motion is the same; only the description changes.',
    },
    try: { action: 'frame.toggle', label: { pt: 'Alternar o referencial', en: 'Switch the reference frame' } },
  },
];

/** "About this model": what is simulated, what is approximated, and what is only illustrative. */
export const ABOUT_MODEL = [
  {
    id: 'what', title: { pt: 'O que é este observatório', en: 'What this observatory is' },
    body: {
      pt: [
        'Um modelo educativo e interativo do Sistema Solar que roda inteiramente no seu navegador. Ele não é um instrumento de precisão nem uma ferramenta de navegação: o objetivo é mostrar, com honestidade, como os corpos se movem e como as escalas se comparam.',
        'Nada é enviado pela rede. Não há contas, anúncios, rastreamento nem acesso à sua localização. As preferências e coleções ficam apenas no armazenamento local deste navegador.',
      ],
      en: [
        'An educational, interactive model of the Solar System that runs entirely in your browser. It is not a precision instrument or a navigation tool: the aim is to show, honestly, how the bodies move and how the scales compare.',
        'Nothing is sent over the network. There are no accounts, ads, tracking or access to your location. Preferences and collections stay only in this browser\'s local storage.',
      ],
    },
  },
  {
    id: 'time', title: { pt: 'Tempo', en: 'Time' },
    body: {
      pt: [
        'Há um único relógio de simulação. A velocidade é expressa em tempo simulado por segundo real: 1× é tempo real, e o padrão é 1 dia por segundo (86.400×). Pausa, sentido e velocidade são controles independentes. Quando a aba fica oculta o relógio é suspenso e nada é "compensado" depois.',
        'As datas são exibidas em UTC no calendário gregoriano. O modelo cobre de 1600 a 3000. O instante inicial é sempre o mesmo (12 de dezembro de 2026, 12:00 UTC), para que a mesma configuração apareça em qualquer aparelho; "Agora" usa o relógio do seu dispositivo.',
        'Em velocidades muito altas a rotação dos corpos seria apenas um borrão. Nesses casos o giro exibido é suavizado e a interface avisa; as posições orbitais continuam sendo calculadas para o instante exato.',
      ],
      en: [
        'There is a single simulation clock. Speed is expressed as simulated time per real second: 1× is real time, and the default is 1 day per second (86,400×). Pause, direction and speed are independent controls. When the tab is hidden the clock is suspended and nothing is "caught up" afterwards.',
        'Dates are shown in UTC in the Gregorian calendar. The model covers 1600 to 3000. The starting instant is always the same (12 December 2026, 12:00 UTC), so the same configuration appears on any device; "Now" uses your device\'s clock.',
        'At very high speeds the rotation of the bodies would be only a blur. In those cases the displayed spin is smoothed and the interface says so; orbital positions are still computed for the exact instant.',
      ],
    },
  },
  {
    id: 'orbits', title: { pt: 'Órbitas e validade', en: 'Orbits and validity' },
    body: {
      pt: [
        'Planetas: elementos keplerianos aproximados do JPL (Standish & Williams). Entre 1800 e 2050 os erros típicos vão de dezenas de segundos de arco (planetas internos) a alguns minutos de arco (Júpiter e Saturno). Fora desse intervalo, até 1600 e 3000, usa-se o conjunto estendido, menos preciso. Ao cruzar esse limite o relógio pausa e explica o motivo (o comportamento pode ser desativado nas configurações).',
        'Terra e Lua: a órbita heliocêntrica descreve o baricentro Terra–Lua; a Terra e a Lua são posicionadas em torno dele. A Lua usa a série de baixa precisão do Astronomical Almanac (erros de alguns décimos de grau).',
        'Outras luas: elementos médios do JPL, propagados como órbitas fixas. As fases orbitais são aproximadas e a precessão dos planos não é modelada. Planetas anões e Vesta: elementos osculadores do JPL Small-Body Database, propagados como órbitas de dois corpos, com precisão que diminui longe da época dos elementos.',
        'O cometa é hipotético: foi inventado para fins didáticos e não corresponde a nenhum objeto real. Eventos "encontrados pelo modelo" (luas cheias, oposições, eclipses) são eventos deste modelo aproximado e podem diferir das efemérides oficiais em horas ou, para eclipses, no tipo.',
        'Todas as posições são calculadas em quilômetros, em coordenadas heliocêntricas referidas à eclíptica e ao equinócio J2000. O "norte" da cena é o polo norte da eclíptica. A escala de tempo é o UTC do relógio; a diferença para o Tempo Terrestre (cerca de 69 s) é tratada como constante, o que é desprezível na precisão deste modelo.',
      ],
      en: [
        'Planets: JPL approximate Keplerian elements (Standish & Williams). Between 1800 and 2050 typical errors range from tens of arcseconds (inner planets) to a few arcminutes (Jupiter and Saturn). Outside that interval, back to 1600 and forward to 3000, the less accurate extended set is used. When that boundary is crossed the clock pauses and explains why (this can be turned off in the settings).',
        'Earth and Moon: the heliocentric orbit describes the Earth–Moon barycenter; Earth and the Moon are placed around it. The Moon uses the low-precision series of the Astronomical Almanac (errors of a few tenths of a degree).',
        'Other moons: JPL mean elements, propagated as fixed orbits. Orbital phases are approximate and precession of the orbital planes is not modelled. Dwarf planets and Vesta: osculating elements from the JPL Small-Body Database, propagated as two-body orbits, with accuracy that degrades away from the epoch of the elements.',
        'The comet is hypothetical: it was invented for teaching and does not correspond to any real object. Events "found by the model" (full moons, oppositions, eclipses) are events of this approximate model and may differ from official ephemerides by hours or, for eclipses, in type.',
        'All positions are computed in kilometres, in heliocentric coordinates referred to the ecliptic and equinox of J2000. "North" in the scene is the north ecliptic pole. The time scale is the clock\'s UTC; the offset to Terrestrial Time (about 69 s) is treated as constant, which is negligible at this model\'s accuracy.',
      ],
    },
  },
  {
    id: 'scale', title: { pt: 'Escalas', en: 'Scales' },
    body: {
      pt: [
        'Em escala real o Sistema Solar é quase todo vazio: se a Terra fosse uma bolinha de gude de 1,6 cm, a Lua estaria a cerca de 48 cm e o Sol a quase 190 m. Por isso há dois modos, sempre identificados na tela.',
        'Escala de exploração (padrão): os raios são comprimidos pela raiz quadrada e as distâncias ao Sol também; as luas são aproximadas de seus planetas. Nada está em proporção, mas tudo fica visível e a ordem das distâncias é preservada.',
        'Escala relativa: tamanhos e distâncias na mesma proporção linear (1 unidade de cena = 3.189 km). É a escala verdadeira, e nela os planetas quase desaparecem diante das distâncias. Sombras de eclipses só são desenhadas neste modo, o único em que a geometria desenhada corresponde à real.',
        'As medições (distâncias, tempo-luz, velocidades) usam sempre o modelo físico em quilômetros, nunca as coordenadas de exibição.',
      ],
      en: [
        'At true scale the Solar System is almost entirely empty: if Earth were a 1.6 cm marble, the Moon would be about 48 cm away and the Sun almost 190 m away. That is why there are two modes, always identified on screen.',
        'Exploration scale (default): radii are compressed by a square root and so are distances from the Sun; moons are drawn closer to their planets. Nothing is in proportion, but everything is visible and the order of distances is preserved.',
        'Relative scale: sizes and distances in the same linear proportion (1 scene unit = 3,189 km). This is the true scale, and in it the planets almost vanish against the distances. Eclipse shadows are drawn only in this mode, the only one in which the drawn geometry matches the real one.',
        'Measurements (distances, light-time, speeds) always use the physical model in kilometres, never the display coordinates.',
      ],
    },
  },
  {
    id: 'looks', title: { pt: 'Aparência e rotação', en: 'Appearance and rotation' },
    body: {
      pt: [
        'Todas as texturas são procedurais: são geradas no seu navegador a partir de ruído e de algumas feições posicionadas à mão (continentes, mares lunares, faixas de Júpiter). São ilustrações inspiradas na aparência real, e não mapas. Não use a posição de uma cratera ou de um litoral como referência.',
        'Os eixos de rotação e os meridianos de referência seguem os elementos rotacionais da IAU. Para corpos pouco conhecidos (Éris, Haumea, Makemake, luas de Urano) a orientação e a superfície são ilustrativas e isso é indicado no inspetor.',
        'Cinturões, a heliosfera e a Nuvem de Oort são esquemáticos: partículas representativas e contornos aproximados, nunca objetos catalogados. As estrelas de fundo e a Via Láctea também são procedurais e não reproduzem o céu real.',
      ],
      en: [
        'All textures are procedural: they are generated in your browser from noise and a few hand-placed features (continents, lunar maria, Jupiter\'s bands). They are illustrations inspired by the real appearance, not maps. Do not use the position of a crater or a coastline as a reference.',
        'Rotation axes and prime meridians follow the IAU rotational elements. For poorly known bodies (Eris, Haumea, Makemake, the moons of Uranus) the orientation and surface are illustrative, and the inspector says so.',
        'Belts, the heliosphere and the Oort Cloud are schematic: representative particles and approximate outlines, never catalogued objects. The background stars and the Milky Way are also procedural and do not reproduce the real sky.',
      ],
    },
  },
  {
    id: 'not', title: { pt: 'O que não é modelado', en: 'What is not modelled' },
    body: {
      pt: [
        'Perturbações gravitacionais entre os corpos além do que já está embutido nos elementos; relatividade; aberração e tempo de viagem da luz nas posições exibidas (você vê onde os corpos estão, e não de onde a luz partiu); refração atmosférica; a forma real da heliosfera; trajetórias de sondas. As missões aparecem apenas como datas históricas com a configuração dos corpos nesses dias.',
        'O tempo usa uma diferença fixa entre o Tempo Terrestre e o UTC (69,184 s). Para datas distantes do presente a rotação real da Terra difere disso, o que afeta a orientação exibida da Terra, mas não as órbitas.',
      ],
      en: [
        'Gravitational perturbations between bodies beyond what is already built into the elements; relativity; aberration and light-travel time in the displayed positions (you see where the bodies are, not where their light left from); atmospheric refraction; the real shape of the heliosphere; spacecraft trajectories. Missions appear only as historical dates with the configuration of the bodies on those days.',
        'Time uses a fixed difference between Terrestrial Time and UTC (69.184 s). For dates far from the present Earth\'s real rotation differs from this, which affects Earth\'s displayed orientation but not the orbits.',
      ],
    },
  },
];
