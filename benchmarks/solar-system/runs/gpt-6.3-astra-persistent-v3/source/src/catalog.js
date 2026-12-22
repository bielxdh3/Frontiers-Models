import {AU,DAY,DEG,TAU,O,X,Y,Z,rotate,add,mul,mad,cross,dot,sub,unit,len} from './math.js'

// The first entries also index the shader's atlas. Physical and drawing data
// are deliberately separate. The last column is a radius in overview pixels.
const catalogue=[
 // key, pt, en, mean radius, GM, sidereal hours, obliquity, material, disk, wide
 ['sun','Sol','Sun',695700,132712440018,609.12,7.25,4,0,39],
 ['mercury','Mercúrio','Mercury',2439.4,22031.8686,1407.51,.034,0,1,7],
 ['venus','Vênus','Venus',6051.8,324858.592,5832.54,177.36,0,2,11],
 ['earth','Terra','Earth',6371,398600.4355,23.93447,23.439,0,3,14],
 ['mars','Marte','Mars',3389.5,42828.3758,24.62296,25.19,0,4,10],
 ['jupiter','Júpiter','Jupiter',69911,126686531.9,9.925,3.13,4,5,29],
 ['saturn','Saturno','Saturn',58232,37931206.23,10.656,26.73,4,6,22],
 ['uranus','Urano','Uranus',25362,5793951.3,17.24,97.77,4,7,17],
 ['neptune','Netuno','Neptune',24622,6835099.97,16.11,28.32,4,8,16],
 ['pluto','Plutão','Pluto',1188.3,869.61,153.293,122.53,2,9,6],
 ['moon','Lua','Moon',1737.4,4902.8,655.72,6.68,0,10,4],
 ['io','Io','Io',1821.49,5959.915,42.459,3.17,0,11,3],
 ['europa','Europa','Europa',1560.8,3202.712,85.228,3.6,2,12,3],
 ['ganymede','Ganimedes','Ganymede',2631.2,9887.832,171.709,3.3,2,13,4],
 ['callisto','Calisto','Callisto',2410.3,7179.283,400.536,3.4,2,14,4],
 ['titan','Titã','Titan',2574.76,8978.138,382.68,26.73,2,15,4],
 ['enceladus','Encélado','Enceladus',252.1,7.211,32.885,26.73,2,16,2.3],
 ['triton','Tritão','Triton',1353.4,1427.598,141.045,156.87,2,17,3],
 ['charon','Caronte','Charon',606,105.88,153.293,122.53,2,18,3],
 ['vesta','Vesta','Vesta',262.7,17.288,5.342,27.47,0,19,3.5],
 ['ceres','Ceres','Ceres',469.7,62.628,9.074,4,2,19,4],
 ['pallas','Palas','Pallas',256,13.63,7.813,84,0,19,3],
 ['comet','Halley','Halley',5.5,.0000147,52.8,17,2,20,4],
 ['dwarf','Anã vermelha','Red dwarf',220000,3.32e10,825,11,4,0,29],
 ['blue','Estrela azul','Blue giant',2300000,9.29e11,79,16,4,0,50],
 ['iron','Esfera de ferro','Iron sphere',2800,48510,40,12,1,19,9],
 ['hole','Buraco negro','Black hole',5100,132712440018,0,24,4,21,20],
 ['remnant','Estrela de nêutrons','Neutron star',14,1.795e11,.00012,6,4,0,9]
]
export const types=Object.fromEntries(catalogue.map(([key,pt,en,r,mu,hours,tilt,mat,map,wide])=>[key,{key,pt,en,r,mu,hours,tilt:tilt*DEG,mat,map,wide}]))
export const keys=Object.keys(types)
export const isStar=b=>b?.map===0
export const isHole=b=>b?.map===21
export const special=b=>isHole(b)||isStar(b)
export const label=(b,pt)=>!b?'':b.fragment?(pt?'Fragmento de '+b.pt:b.en+' fragment'):(pt?b.pt:b.en)
const tales=[
 ['Light leaves here eight minutes before it reaches Earth.','A luz que sai daqui leva oito minutos para chegar à Terra.'],
 ['Dawn to dawn lasts two Mercurian years.','Entre dois amanheceres se passam dois anos de Mercúrio.'],
 ['The Sun rises in the west above a sea of acid clouds.','O Sol nasce no oeste, sobre um mar de nuvens ácidas.'],
 ['All the oceans fit beneath that thin blue line.','Todos os oceanos cabem sob essa fina linha azul.'],
 ['Valles Marineris could stretch across a continent.','O cânion Valles Marineris atravessaria um continente.'],
 ['A storm larger than Earth turns inside the red spot.','Na mancha vermelha gira uma tempestade maior que a Terra.'],
 ['The main rings span nearly 280,000 km and are often just metres thick.','Os anéis principais têm quase 280 mil km de ponta a ponta e só alguns metros de espessura em muitos trechos.'],
 ['Each pole gets about 42 years of continuous daylight.','Cada polo passa cerca de 42 anos sob luz contínua.'],
 ['The winds here can outrun the speed of sound on Earth.','Os ventos daqui podem superar a velocidade do som na Terra.'],
 ['A glacier of nitrogen fills the left half of the bright heart.','Uma geleira de nitrogênio preenche a metade esquerda do coração claro.'],
 ['The same face has watched Earth for billions of years.','A mesma face observa a Terra há bilhões de anos.'],
 ['Jupiter’s tides keep hundreds of volcanoes alive.','As marés de Júpiter mantêm centenas de vulcões ativos.'],
 ['A global ocean lies under the cracked ice.','Um oceano global se esconde sob o gelo rachado.'],
 ['The only moon known to generate its own magnetic field.','A única lua conhecida que gera o próprio campo magnético.'],
 ['Ancient impact scars overlap almost everywhere.','Marcas de impactos antigos se sobrepõem quase por toda parte.'],
 ['Methane rain feeds rivers and lakes beneath the haze.','A chuva de metano alimenta rios e lagos sob a névoa.'],
 ['Ice jets from the south pole feed Saturn’s E ring.','Jatos de gelo do polo sul alimentam o anel E de Saturno.'],
 ['This moon circles Neptune against its spin.','Esta lua orbita Netuno no sentido contrário à rotação do planeta.'],
 ['Pluto and Charon always show each other the same face.','Plutão e Caronte mostram sempre a mesma face um ao outro.'],
 ['A giant crater reshaped the south pole.','Uma cratera gigante remodelou o polo sul.'],
 ['The largest resident of the asteroid belt holds water ice.','O maior corpo do cinturão de asteroides guarda gelo de água.'],
 ['Its steep orbit takes it high above the asteroid belt.','Sua órbita inclinada o leva bem acima do cinturão de asteroides.'],
 ['Both tails point away from the Sun as the ice warms.','As duas caudas se afastam do Sol quando o gelo esquenta.']
]
export function story(b,pt){return tales[keys.indexOf(b.key)]?.[pt?1:0]||''}

// a in AU, eccentricity, inclination, longitude of node, longitude of
// perihelion, mean anomaly at the chosen illustrative epoch. No date claim.
const orbits={
 mercury:[.387099,.205636,7.005,48.33,77.46,336],
 venus:[.723336,.006777,3.395,76.68,131.6,52],
 earth:[1.000003,.016711,0,0,102.94,139],
 mars:[1.52371,.093394,1.85,49.56,336.06,36],
 jupiter:[5.20289,.048386,1.304,100.47,14.73,131],
 saturn:[9.53668,.053862,2.486,113.66,92.60,236],
 uranus:[19.1892,.047257,.773,74.02,170.95,251],
 neptune:[30.06992,.00859,1.77,131.78,44.96,176],
 pluto:[39.482,.24883,17.14,110.3,224.07,157],
 vesta:[2.361,.0887,7.14,103.85,254.9,118],
 ceres:[2.767,.0758,10.59,80.3,153.9,62],
 pallas:[2.772,.2306,34.84,173.1,124.4,316],
 comet:[17.834,.96714,162.26,58.42,169.75,353.5]
}
const moons={
 moon:['earth',384400,.0549,5.145,8],
 io:['jupiter',421800,.0041,.036,67],
 europa:['jupiter',671100,.009,.466,172],
 ganymede:['jupiter',1070400,.0013,.177,342],
 callisto:['jupiter',1882700,.0074,.192,219],
 titan:['saturn',1221870,.0288,.35,75],
 enceladus:['saturn',238020,.0047,.01,182],
 triton:['neptune',354760,.000016,156.865,36],
 charon:['pluto',19596,.0002,0,174]
}
export function body(key,id,p=O,v=O){
  const spec=types[key]
  const axis=rotate(Y,Z,spec.tilt)
  return {...spec,id,p:[...p],v:[...v],axis,spin:spec.hours?TAU/(spec.hours*3600):0,angle:0,
    heat:0,ring:key==='saturn'?[1.113,2.34,2]:null}
}
export function kepler(a,e,incl,node,peri,M,mu){
  let E=M
  for(let j=0;j<12;j++) E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E))
  const P=rotate(rotate(rotate(X,Y,peri-node),X,incl),Y,node)
  const Q=rotate(rotate(rotate([0,0,-1],Y,peri-node),X,incl),Y,node)
  const f=Math.sqrt(1-e*e),s=Math.sin(E),c=Math.cos(E)
  const p=add(mul(P,a*(c-e)),mul(Q,a*f*s))
  const v=mul(add(mul(P,-s),mul(Q,f*c)),Math.sqrt(mu/a)/(1-e*c))
  return {p,v}
}
export function solarSystem(){
  const bodies=keys.slice(0,23).map((key,i)=>body(key,i+1))
  const sun=bodies[0]
  for(const b of bodies.slice(1)){
    let p,v,a
    if(moons[b.key]){
      const [key,d,e,inc,m]=moons[b.key]
      const host=bodies.find(a=>a.key===key)
      ;({p,v}=kepler(d,e,inc*DEG,0,0,m*DEG,host.mu+b.mu))
      if(key!=='earth'){
        p=rotate(p,Z,host.tilt);v=rotate(v,Z,host.tilt)
      }
      b.host=host.id;a=d
      // Include the reflex motion, important to the Pluto–Charon pair.
      host.v=mad(host.v,v,-b.mu/(host.mu+b.mu))
      host.p=mad(host.p,p,-b.mu/(host.mu+b.mu))
      p=add(p,host.p);v=add(v,host.v)
      b.period=TAU*Math.sqrt(a**3/(host.mu+b.mu))
    }else{
      const [d,e,inc,node,peri,m]=orbits[b.key]
      a=d*AU
      ;({p,v}=kepler(a,e,inc*DEG,node*DEG,peri*DEG,m*DEG,sun.mu+b.mu))
      b.period=TAU*Math.sqrt(a**3/(sun.mu+b.mu))
    }
    b.p=p;b.v=v;b.a=a
    b.angle=initialAngle(b)
  }
  let v=[0,0,0],m=0
  for(const b of bodies){v=mad(v,b.v,b.mu);m+=b.mu}
  for(const b of bodies)b.v=mad(b.v,v,-1/m)
  return bodies
}
export function facing(b,sun){
  const illum=sun?unit(sub(sun.p,b.p)):unit([-.87,.35,.58])
  let side=unit(cross(Y,illum))
  let dir=unit(mad(mad(side,illum,.49),Y,.17))
  if(b.key==='saturn')dir=unit(mad(dir,b.axis,.22-dot(dir,b.axis)))
  if(b.key==='enceladus')dir=unit(mad(mad(side,illum,.1),b.axis,-.13-dot(side,b.axis)))
  if(b.key==='pluto'||b.key==='charon')dir=unit(mad(dir,b.axis,-dot(dir,b.axis)*.89))
  return dir
}
function initialAngle(b){
  const dir=facing(b,{p:O})
  const local=rotate(dir,Z,-b.tilt)
  const lon=({jupiter:-34,mars:-80,earth:-155,io:74})[b.key]||0
  return Math.atan2(local[0],local[2])-lon*DEG
}
// Osculating elements also work for arbitrary user-built and captured systems.
export function curve(b,host,g=1){
  const r=sub(b.p,host.p),v=sub(b.v,host.v),mu=(b.mu+host.mu)*g
  const h=cross(r,v),semi=dot(h,h)/mu
  if(!(mu>0&&semi>0))return
  const ev=sub(mul(cross(v,h),1/mu),unit(r)), e=len(ev)
  if(e>=.9999)return
  const P=unit(ev,unit(r)),Q=unit(cross(h,P))
  const a=semi/(1-e*e)
  return {u:mul(P,a),v:mul(Q,Math.sqrt(a*semi)),center:mad(host.p,P,-a*e)}
}