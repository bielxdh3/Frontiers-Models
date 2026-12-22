var st=class extends Error{};async function nr(c){if(!("gpu"in navigator)||!navigator.gpu)throw new st("no navigator.gpu");let e=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!e)throw new st("no adapter");let t=e.limits,s=[],i=e.features.has("timestamp-query");i&&s.push("timestamp-query"),e.features.has("float32-filterable")&&s.push("float32-filterable");let r=await e.requestDevice({requiredFeatures:s,requiredLimits:{maxStorageBuffersPerShaderStage:Math.min(16,t.maxStorageBuffersPerShaderStage),maxStorageBufferBindingSize:Math.min(1<<30,t.maxStorageBufferBindingSize),maxBufferSize:Math.min(1<<30,t.maxBufferSize),maxTextureDimension2D:Math.min(16384,t.maxTextureDimension2D),maxComputeInvocationsPerWorkgroup:Math.min(256,t.maxComputeInvocationsPerWorkgroup),maxComputeWorkgroupStorageSize:Math.min(32768,t.maxComputeWorkgroupStorageSize)}});if(t.maxStorageBuffersPerShaderStage<10)throw new st("adapter limits too small");return r.lost.then(o=>{o.reason!=="destroyed"&&c(o.message||"device lost")}),r.addEventListener("uncapturederror",o=>{console.error("WebGPU error:",o.error.message)}),{adapter:e,device:r,info:e.info,timestamps:i}}var z=(c,e)=>[c[0]+e[0],c[1]+e[1],c[2]+e[2]],x=(c,e)=>[c[0]-e[0],c[1]-e[1],c[2]-e[2]],P=(c,e)=>[c[0]*e,c[1]*e,c[2]*e],R=(c,e,t)=>[c[0]+e[0]*t,c[1]+e[1]*t,c[2]+e[2]*t],L=(c,e)=>c[0]*e[0]+c[1]*e[1]+c[2]*e[2],_=(c,e)=>[c[1]*e[2]-c[2]*e[1],c[2]*e[0]-c[0]*e[2],c[0]*e[1]-c[1]*e[0]],A=c=>Math.hypot(c[0],c[1],c[2]),Z=(c,e)=>Math.hypot(c[0]-e[0],c[1]-e[1],c[2]-e[2]),G=c=>{let e=Math.hypot(c[0],c[1],c[2]);return e>0?[c[0]/e,c[1]/e,c[2]/e]:[0,0,1]},he=(c,e,t)=>[c[0]+(e[0]-c[0])*t,c[1]+(e[1]-c[1])*t,c[2]+(e[2]-c[2])*t];var O=(c,e,t)=>c<e?e:c>t?t:c,Pe=(c,e,t)=>c+(e-c)*t,Y=(c,e,t)=>{let s=O((t-c)/(e-c),0,1);return s*s*(3-2*s)},Be=(c,e,t)=>{let s=O((t-c)/(e-c),0,1);return s*s*s*(s*(s*6-15)+10)};function Se(c){let e=Math.abs(c[2])<.9?[0,0,1]:[1,0,0];return G(_(e,c))}function pe(c,e,t){let s=Math.cos(t),i=Math.sin(t),r=L(e,c),o=_(e,c);return[c[0]*s+o[0]*i+e[0]*r*(1-s),c[1]*s+o[1]*i+e[1]*r*(1-s),c[2]*s+o[2]*i+e[2]*r*(1-s)]}var it=()=>[0,0,0,1];function Ne(c,e){let t=Math.sin(e/2);return[c[0]*t,c[1]*t,c[2]*t,Math.cos(e/2)]}function Te(c,e){return[c[3]*e[0]+c[0]*e[3]+c[1]*e[2]-c[2]*e[1],c[3]*e[1]-c[0]*e[2]+c[1]*e[3]+c[2]*e[0],c[3]*e[2]+c[0]*e[1]-c[1]*e[0]+c[2]*e[3],c[3]*e[3]-c[0]*e[0]-c[1]*e[1]-c[2]*e[2]]}var Ae=c=>[-c[0],-c[1],-c[2],c[3]];function oi(c){let e=Math.hypot(c[0],c[1],c[2],c[3])||1;return[c[0]/e,c[1]/e,c[2]/e,c[3]/e]}function $(c,e){let[t,s,i,r]=c,o=2*(s*e[2]-i*e[1]),n=2*(i*e[0]-t*e[2]),a=2*(t*e[1]-s*e[0]);return[e[0]+r*o+(s*a-i*n),e[1]+r*n+(i*o-t*a),e[2]+r*a+(t*n-s*o)]}function ar(c,e,t){let s=c[0]*e[0]+c[1]*e[1]+c[2]*e[2]+c[3]*e[3],i=s<0?[-e[0],-e[1],-e[2],-e[3]]:e;if(s=Math.abs(s),s>.9995)return oi([c[0]+(i[0]-c[0])*t,c[1]+(i[1]-c[1])*t,c[2]+(i[2]-c[2])*t,c[3]+(i[3]-c[3])*t]);let r=Math.acos(s),o=Math.sin(r),n=Math.sin((1-t)*r)/o,a=Math.sin(t*r)/o;return[c[0]*n+i[0]*a,c[1]*n+i[1]*a,c[2]*n+i[2]*a,c[3]*n+i[3]*a]}function Re(c,e,t){let s=O(L(c,e),-1,1),i=Math.acos(s);if(i<1e-5)return G(he(c,e,t));let r=_(c,e);return A(r)<1e-9&&(r=Se(c)),pe(c,G(r),i*t)}function Lo(){let c=new Float32Array(16);return c[0]=c[5]=c[10]=c[15]=1,c}function lr(c,e,t=new Float32Array(16)){for(let s=0;s<4;s++)for(let i=0;i<4;i++)t[s*4+i]=c[i]*e[s*4]+c[4+i]*e[s*4+1]+c[8+i]*e[s*4+2]+c[12+i]*e[s*4+3];return t}function cr(c,e,t){let s=1/Math.tan(c/2),i=new Float32Array(16);return i[0]=s/e,i[5]=s,i[10]=0,i[11]=-1,i[14]=t,i}function ur(c,e,t){let s=Lo();return s[0]=c[0],s[4]=c[1],s[8]=c[2],s[1]=e[0],s[5]=e[1],s[9]=e[2],s[2]=-t[0],s[6]=-t[1],s[10]=-t[2],s}var De=(c,e,t,s,i,r=[1,1,1],o=.76)=>({height:c,rayleigh:e,rayleighH:t,mie:s,mieH:i,mieColor:r,g:o}),ni=[{id:"sun",kind:"star",name:{en:"Sun",pt:"Sol"},mass:198892e25,radius:6957e5,composition:"gas",rotation:[286.13,63.87,84.176,14.1844],appearance:{map:null,style:"star",color:[1,.82,.55]},blurb:{en:"A star so large that a million Earths would fit inside it.",pt:"Uma estrela t\xE3o grande que caberiam um milh\xE3o de Terras dentro dela."},facts:{en:[["Surface","5,500 \xB0C"],["Core","15 million \xB0C"],["Light to Earth","8 min 20 s"],["Share of all mass","99.86%"]],pt:[["Superf\xEDcie","5.500 \xB0C"],["N\xFAcleo","15 milh\xF5es \xB0C"],["Luz at\xE9 a Terra","8 min 20 s"],["Parte de toda a massa","99,86%"]]}},{id:"mercury",kind:"planet",name:{en:"Mercury",pt:"Merc\xFArio"},parent:"sun",mass:33011e19,radius:2439700,composition:"dense",rotation:[281.0103,61.4155,329.5988,6.1385108],appearance:{map:"mercury",normal:"mercury_normal",cubeSize:1024,style:"rock",color:[.62,.58,.54]},blurb:{en:"The smallest planet, scarred by four billion years of impacts.",pt:"O menor planeta, marcado por quatro bilh\xF5es de anos de impactos."},facts:{en:[["Year","88 days"],["Day and night","176 days"],["Temperature","\u2212180 to 430 \xB0C"],["Iron core","85% of radius"]],pt:[["Ano","88 dias"],["Dia e noite","176 dias"],["Temperatura","\u2212180 a 430 \xB0C"],["N\xFAcleo de ferro","85% do raio"]]}},{id:"venus",kind:"planet",name:{en:"Venus",pt:"V\xEAnus"},parent:"sun",mass:48675e20,radius:6051800,composition:"rocky",rotation:[272.76,67.16,160.2,-1.4813688],appearance:{map:"venus",cubeSize:1024,style:"cloud",color:[.93,.82,.6],atmosphere:De(9e4,[26e-7,29e-7,23e-7],15e3,16e-6,7e3,[1,.9,.68],.7)},blurb:{en:"A furnace wrapped in thick clouds of sulphuric acid.",pt:"Uma fornalha envolta em nuvens densas de \xE1cido sulf\xFArico."},facts:{en:[["Surface","464 \xB0C"],["Pressure","92 \xD7 Earth"],["One turn","243 days"],["Spins","backwards"]],pt:[["Superf\xEDcie","464 \xB0C"],["Press\xE3o","92 \xD7 a da Terra"],["Uma rota\xE7\xE3o","243 dias"],["Gira","ao contr\xE1rio"]]}},{id:"earth",kind:"planet",name:{en:"Earth",pt:"Terra"},parent:"sun",mass:597237e19,radius:6371e3,composition:"rocky",rotation:[0,90,190.147,360.9856235],appearance:{map:"earth_day",night:"earth_night",clouds:"earth_clouds",water:"earth_water",normal:"earth_normal",cubeSize:2048,style:"earth",color:[.42,.56,.86],atmosphere:De(1e5,[58e-7,135e-7,331e-7],8500,4e-6,1200)},blurb:{en:"The only world we know where rivers, clouds and life share one surface.",pt:"O \xFAnico mundo que conhecemos onde rios, nuvens e vida dividem a mesma superf\xEDcie."},facts:{en:[["Year","365.25 days"],["Ocean cover","71%"],["Moon distance","384,400 km"],["Tilt","23.4\xB0"]],pt:[["Ano","365,25 dias"],["Cobertura de oceanos","71%"],["Dist\xE2ncia da Lua","384.400 km"],["Inclina\xE7\xE3o","23,4\xB0"]]}},{id:"moon",kind:"moon",name:{en:"Moon",pt:"Lua"},parent:"earth",mass:7342e19,radius:1737400,composition:"silicate",rotation:[269.9949,66.5392,38.3213,13.17635815],appearance:{map:"moon",normal:"moon_normal",cubeSize:2048,style:"rock",color:[.7,.69,.67]},blurb:{en:"Born from a giant collision, it still keeps the same face toward us.",pt:"Nascida de uma colis\xE3o gigante, ainda mostra sempre a mesma face."},facts:{en:[["Orbit","27.3 days"],["Drifting away","3.8 cm a year"],["Gravity","1/6 of Earth"],["Far side","seen in 1959"]],pt:[["\xD3rbita","27,3 dias"],["Afastando-se","3,8 cm por ano"],["Gravidade","1/6 da Terra"],["Lado oculto","visto em 1959"]]}},{id:"mars",kind:"planet",name:{en:"Mars",pt:"Marte"},parent:"sun",mass:64171e19,radius:3389500,composition:"rocky",rotation:[317.681,52.886,176.63,350.89198226],appearance:{map:"mars",normal:"mars_normal",height:"mars_height",heightScale:29400,cubeSize:2048,style:"rock",color:[.9,.5,.3],atmosphere:De(6e4,[9e-7,7e-7,45e-8],11e3,5e-6,9e3,[1,.72,.5],.72)},blurb:{en:"A cold desert with the largest volcano and deepest canyons known.",pt:"Um deserto frio com o maior vulc\xE3o e os c\xE2nions mais profundos conhecidos."},facts:{en:[["Day","24 h 37 min"],["Olympus Mons","22 km high"],["Valles Marineris","4,000 km long"],["Average","\u221260 \xB0C"]],pt:[["Dia","24 h 37 min"],["Olympus Mons","22 km de altura"],["Valles Marineris","4.000 km"],["M\xE9dia","\u221260 \xB0C"]]}},{id:"vesta",kind:"asteroid",name:{en:"Vesta",pt:"Vesta"},parent:"sun",mass:25908e16,radius:262700,composition:"rocky",rotation:[309.031,42.235,285.39,1617.333],appearance:{map:"vesta",normal:"vesta_normal",height:"vesta_height",heightScale:63e3,cubeSize:512,style:"rock",color:[.68,.64,.58]},blurb:{en:"A protoplanet whose south pole was blasted into a giant basin.",pt:"Um protoplaneta cujo polo sul foi aberto numa bacia gigantesca."},facts:{en:[["Diameter","525 km"],["Year","3.6 years"],["Central peak","22 km"],["Visited","Dawn, 2011"]],pt:[["Di\xE2metro","525 km"],["Ano","3,6 anos"],["Pico central","22 km"],["Visitado","Dawn, 2011"]]}},{id:"ceres",kind:"dwarf",name:{en:"Ceres",pt:"Ceres"},parent:"sun",mass:9393e17,radius:469700,composition:"icy",rotation:[291.43,66.76,170.65,952.15],appearance:{map:"ceres",normal:"ceres_normal",height:"ceres_height",heightScale:113e3,cubeSize:512,style:"rock",color:[.55,.53,.5]},blurb:{en:"The largest body in the asteroid belt, with bright salt spots.",pt:"O maior corpo do cintur\xE3o de asteroides, com manchas claras de sal."},facts:{en:[["Diameter","940 km"],["Year","4.6 years"],["Water ice","about 25%"],["Visited","Dawn, 2015"]],pt:[["Di\xE2metro","940 km"],["Ano","4,6 anos"],["Gelo de \xE1gua","cerca de 25%"],["Visitado","Dawn, 2015"]]}},{id:"pallas",kind:"asteroid",name:{en:"Pallas",pt:"Palas"},parent:"sun",mass:204e18,radius:256e3,composition:"rocky",rotation:[33,-3,38,1105.8],appearance:{map:"pallas",normal:"pallas_normal",height:"pallas_height",heightScale:61e3,cubeSize:512,style:"rock",color:[.6,.62,.66]},blurb:{en:"A battered asteroid on a steeply tilted orbit.",pt:"Um asteroide castigado numa \xF3rbita muito inclinada."},facts:{en:[["Diameter","512 km"],["Year","4.6 years"],["Orbit tilt","35\xB0"],["Found","1802"]],pt:[["Di\xE2metro","512 km"],["Ano","4,6 anos"],["\xD3rbita inclinada","35\xB0"],["Descoberto","1802"]]}},{id:"hygiea",kind:"asteroid",name:{en:"Hygiea",pt:"H\xEDgia"},parent:"sun",mass:87e18,radius:217e3,composition:"icy",rotation:[306,30,0,624],appearance:{map:"hygiea",normal:"hygiea_normal",height:"hygiea_height",heightScale:52e3,cubeSize:512,style:"rock",color:[.5,.46,.42]},blurb:{en:"A dark, almost round asteroid rebuilt after a huge collision.",pt:"Um asteroide escuro e quase redondo, remontado ap\xF3s uma grande colis\xE3o."},facts:{en:[["Diameter","434 km"],["Year","5.6 years"],["Colour","very dark"],["Found","1849"]],pt:[["Di\xE2metro","434 km"],["Ano","5,6 anos"],["Cor","muito escura"],["Descoberto","1849"]]}},{id:"jupiter",kind:"planet",name:{en:"Jupiter",pt:"J\xFApiter"},parent:"sun",mass:189819e22,radius:69911e3,composition:"gas",rotation:[268.056595,64.495303,284.95,870.536],appearance:{map:"jupiter",cubeSize:2048,style:"gas",flattening:.0649,color:[.86,.74,.6],atmosphere:De(5e5,[5e-8,8e-8,13e-8],9e4,13e-8,6e4,[1,.95,.88],.6)},blurb:{en:"A giant of storms that holds more mass than all other planets together.",pt:"Um gigante de tempestades com mais massa que todos os outros planetas juntos."},facts:{en:[["Day","9 h 56 min"],["Great Red Spot","wider than Earth"],["Known moons","more than 90"],["Mass","318 Earths"]],pt:[["Dia","9 h 56 min"],["Grande Mancha","maior que a Terra"],["Luas conhecidas","mais de 90"],["Massa","318 Terras"]]}},{id:"io",kind:"moon",name:{en:"Io",pt:"Io"},parent:"jupiter",mass:89319e18,radius:1821600,composition:"silicate",rotation:[268.05,64.5,200.39,203.4889538],appearance:{map:"io",normal:"io_normal",cubeSize:1024,style:"rock",plume:"io",color:[.92,.82,.42]},blurb:{en:"The most volcanic world known, kneaded by Jupiter\u2019s tides.",pt:"O mundo mais vulc\xE2nico que se conhece, amassado pelas mar\xE9s de J\xFApiter."},facts:{en:[["Active volcanoes","over 400"],["Plumes","up to 400 km"],["Orbit","42 hours"],["Water","almost none"]],pt:[["Vulc\xF5es ativos","mais de 400"],["Plumas","at\xE9 400 km"],["\xD3rbita","42 horas"],["\xC1gua","quase nada"]]}},{id:"europa",kind:"moon",name:{en:"Europa",pt:"Europa"},parent:"jupiter",mass:47998e18,radius:1560800,composition:"icy",rotation:[268.08,64.51,36.022,101.3747235],appearance:{map:"europa",normal:"europa_normal",cubeSize:1024,style:"ice",color:[.86,.8,.72]},blurb:{en:"A shell of cracked ice over an ocean deeper than any on Earth.",pt:"Uma casca de gelo rachado sobre um oceano mais fundo que qualquer um da Terra."},facts:{en:[["Ice shell","15\u201325 km"],["Ocean","2\xD7 Earth\u2019s water"],["Orbit","3.55 days"],["Craters","very few"]],pt:[["Casca de gelo","15\u201325 km"],["Oceano","2\xD7 a \xE1gua da Terra"],["\xD3rbita","3,55 dias"],["Crateras","muito poucas"]]}},{id:"ganymede",kind:"moon",name:{en:"Ganymede",pt:"Ganimedes"},parent:"jupiter",mass:14819e19,radius:2634100,composition:"icy",rotation:[268.2,64.57,44.064,50.3176081],appearance:{map:"ganymede",normal:"ganymede_normal",cubeSize:1024,style:"ice",color:[.66,.62,.56]},blurb:{en:"The largest moon of all, with its own magnetic field.",pt:"A maior lua de todas, com campo magn\xE9tico pr\xF3prio."},facts:{en:[["Diameter","5,268 km"],["Bigger than","Mercury"],["Orbit","7.15 days"],["Ocean","hidden under ice"]],pt:[["Di\xE2metro","5.268 km"],["Maior que","Merc\xFArio"],["\xD3rbita","7,15 dias"],["Oceano","sob o gelo"]]}},{id:"callisto",kind:"moon",name:{en:"Callisto",pt:"Calisto"},parent:"jupiter",mass:10759e19,radius:2410300,composition:"icy",rotation:[268.72,64.83,259.51,21.5710715],appearance:{map:"callisto",normal:"callisto_normal",cubeSize:1024,style:"ice",color:[.45,.4,.34]},blurb:{en:"An ancient surface, saturated with craters.",pt:"Uma superf\xEDcie antiga, coberta de crateras at\xE9 o limite."},facts:{en:[["Orbit","16.7 days"],["Valhalla basin","3,800 km"],["Surface age","4 billion years"],["Radiation","low for Jupiter"]],pt:[["\xD3rbita","16,7 dias"],["Bacia Valhalla","3.800 km"],["Idade da superf\xEDcie","4 bilh\xF5es de anos"],["Radia\xE7\xE3o","baixa para J\xFApiter"]]}},{id:"saturn",kind:"planet",name:{en:"Saturn",pt:"Saturno"},parent:"sun",mass:56834e22,radius:58232e3,composition:"gas",rotation:[40.589,83.537,38.9,810.7939024],appearance:{map:"saturn",cubeSize:1024,style:"gas",flattening:.098,rings:!0,color:[.9,.8,.58],atmosphere:De(45e4,[45e-9,7e-8,11e-8],8e4,14e-8,6e4,[1,.93,.8],.6)},blurb:{en:"Its rings are billions of pieces of ice, thinner than a building is tall.",pt:"Seus an\xE9is s\xE3o bilh\xF5es de peda\xE7os de gelo, mais finos que um pr\xE9dio."},facts:{en:[["Rings span","280,000 km"],["Thickness","about 10 m"],["Day","10 h 33 min"],["Density","less than water"]],pt:[["An\xE9is","280.000 km"],["Espessura","cerca de 10 m"],["Dia","10 h 33 min"],["Densidade","menor que a \xE1gua"]]}},{id:"enceladus",kind:"moon",name:{en:"Enceladus",pt:"Enc\xE9lado"},parent:"saturn",mass:108022e15,radius:252100,composition:"icy",rotation:[40.66,83.52,6.32,262.7318996],appearance:{map:"enceladus",normal:"enceladus_normal",cubeSize:1024,style:"ice",plume:"enceladus",color:[.93,.95,.98]},blurb:{en:"Jets of ice from its south pole feed one of Saturn\u2019s rings.",pt:"Jatos de gelo do polo sul alimentam um dos an\xE9is de Saturno."},facts:{en:[["Diameter","504 km"],["Albedo","reflects 99%"],["Orbit","33 hours"],["Ocean","salty, under ice"]],pt:[["Di\xE2metro","504 km"],["Brilho","reflete 99%"],["\xD3rbita","33 horas"],["Oceano","salgado, sob o gelo"]]}},{id:"titan",kind:"moon",name:{en:"Titan",pt:"Tit\xE3"},parent:"saturn",mass:13452e19,radius:2574700,composition:"icy",rotation:[39.4827,83.4279,186.5855,22.5769768],appearance:{map:"titan",cubeSize:512,style:"cloud",color:[.86,.62,.3],atmosphere:De(4e5,[16e-7,22e-7,36e-7],6e4,7e-6,45e3,[1,.66,.3],.65)},blurb:{en:"A moon with a thick orange sky, and lakes of methane below.",pt:"Uma lua com c\xE9u laranja e espesso, e lagos de metano abaixo."},facts:{en:[["Atmosphere","1.5 \xD7 Earth\u2019s"],["Rain","methane"],["Orbit","16 days"],["Landing","Huygens, 2005"]],pt:[["Atmosfera","1,5 \xD7 a da Terra"],["Chuva","de metano"],["\xD3rbita","16 dias"],["Pouso","Huygens, 2005"]]}},{id:"uranus",kind:"planet",name:{en:"Uranus",pt:"Urano"},parent:"sun",mass:8681e22,radius:25362e3,composition:"icegiant",rotation:[257.311,-15.175,203.81,-501.1600928],appearance:{map:"uranus",cubeSize:512,style:"gas",flattening:.0229,color:[.66,.86,.9],atmosphere:De(3e5,[15e-8,42e-8,56e-8],4e4,1e-7,3e4,[.85,.97,1],.55)},blurb:{en:"An ice giant tipped on its side, rolling around the Sun.",pt:"Um gigante de gelo tombado, rolando em volta do Sol."},facts:{en:[["Tilt","98\xB0"],["Year","84 years"],["Coldest air","\u2212224 \xB0C"],["Visited","once, 1986"]],pt:[["Inclina\xE7\xE3o","98\xB0"],["Ano","84 anos"],["Ar mais frio","\u2212224 \xB0C"],["Visitado","uma vez, 1986"]]}},{id:"neptune",kind:"planet",name:{en:"Neptune",pt:"Netuno"},parent:"sun",mass:102413e21,radius:24622e3,composition:"icegiant",rotation:[299.36,43.46,249.978,541.1397757],appearance:{map:"neptune",cubeSize:512,style:"gas",flattening:.0171,color:[.42,.55,.95],atmosphere:De(3e5,[1e-7,26e-8,7e-7],4e4,1e-7,3e4,[.8,.9,1],.55)},blurb:{en:"The windiest planet, found by mathematics before it was seen.",pt:"O planeta mais ventoso, encontrado pela matem\xE1tica antes de ser visto."},facts:{en:[["Winds","2,100 km/h"],["Year","165 years"],["Found","1846"],["Visited","once, 1989"]],pt:[["Ventos","2.100 km/h"],["Ano","165 anos"],["Descoberto","1846"],["Visitado","uma vez, 1989"]]}},{id:"triton",kind:"moon",name:{en:"Triton",pt:"Trit\xE3o"},parent:"neptune",mass:2139e19,radius:1353400,composition:"icy",rotation:[299.36,41.17,296.53,-61.2572637],appearance:{map:"triton",normal:"triton_normal",cubeSize:1024,style:"ice",color:[.86,.76,.72]},blurb:{en:"A captured world orbiting backwards, with geysers of nitrogen.",pt:"Um mundo capturado que orbita ao contr\xE1rio, com g\xEAiseres de nitrog\xEAnio."},facts:{en:[["Orbit","retrograde"],["Surface","\u2212235 \xB0C"],["Period","5.9 days"],["Fate","spiralling inward"]],pt:[["\xD3rbita","retr\xF3grada"],["Superf\xEDcie","\u2212235 \xB0C"],["Per\xEDodo","5,9 dias"],["Destino","caindo devagar"]]}},{id:"pluto",kind:"dwarf",name:{en:"Pluto",pt:"Plut\xE3o"},parent:"sun",mass:1303e19,radius:1188300,composition:"icy",rotation:[132.993,-6.163,302.695,56.3625225],appearance:{map:"pluto",normal:"pluto_normal",cubeSize:1024,style:"ice",color:[.86,.74,.62],atmosphere:De(2e5,[9e-8,15e-8,34e-8],5e4,4e-8,4e4,[.7,.8,1],.7)},blurb:{en:"A small frozen world with a heart-shaped plain of nitrogen ice.",pt:"Um pequeno mundo gelado com uma plan\xEDcie de nitrog\xEAnio em forma de cora\xE7\xE3o."},facts:{en:[["Year","248 years"],["Sunlight","1,000\xD7 weaker"],["Mountains","water ice, 3 km"],["Visited","2015"]],pt:[["Ano","248 anos"],["Luz do Sol","1.000\xD7 mais fraca"],["Montanhas","de gelo, 3 km"],["Visitado","2015"]]}},{id:"charon",kind:"moon",name:{en:"Charon",pt:"Caronte"},parent:"pluto",mass:1586e18,radius:606e3,composition:"icy",rotation:[132.993,-6.163,122.695,56.3625225],appearance:{map:"charon",normal:"charon_normal",cubeSize:512,style:"ice",color:[.62,.58,.56]},blurb:{en:"So large that Pluto and Charon circle a point between them.",pt:"T\xE3o grande que Plut\xE3o e Caronte giram em torno de um ponto entre eles."},facts:{en:[["Size","half of Pluto"],["Orbit","6.4 days"],["Red north pole","from Pluto\u2019s gas"],["Locked","face to face"]],pt:[["Tamanho","metade de Plut\xE3o"],["\xD3rbita","6,4 dias"],["Polo norte avermelhado","g\xE1s vindo de Plut\xE3o"],["Travados","face a face"]]}},{id:"encke",kind:"comet",name:{en:"Comet Encke",pt:"Cometa Encke"},parent:"sun",mass:7e13,radius:2400,composition:"icy",rotation:[0,60,0,786],appearance:{map:"encke",normal:"encke_normal",height:"encke_height",cubeSize:512,style:"comet",color:[.72,.86,1]},blurb:{en:"The comet that returns most often, trailing gas and dust.",pt:"O cometa que volta com mais frequ\xEAncia, soltando g\xE1s e poeira."},facts:{en:[["Period","3.3 years"],["Nucleus","4.8 km"],["Meteor shower","Taurids"],["Tail","points away from the Sun"]],pt:[["Per\xEDodo","3,3 anos"],["N\xFAcleo","4,8 km"],["Chuva de meteoros","T\xE1uridas"],["Cauda","aponta para longe do Sol"]]}}],W=Object.fromEntries(ni.map(c=>[c.id,c])),qo=[.72,.84,1],xt=[{body:"io",lat:-18.7,lon:104.7,speed:1010,gravity:1.796,spread:.55,color:[.45,.6,1.05],size:22e3,brightness:.07},{body:"io",lat:-1.5,lon:-153.9,speed:520,gravity:1.796,spread:.62,color:[.75,.76,.85],size:12e3,brightness:.05},...[[12,20],[-24,105],[38,190],[-8,265],[55,320]].map(([c,e],t)=>({body:"encke",lat:c,lon:e,speed:11+t%3*3,gravity:.016,spread:.2,color:[.8,.82,.86],size:150,brightness:.045,sunlit:!0})),...[[-83,30],[-86,95],[-81,150],[-88,210],[-82,265],[-85,320],[-79,355]].map(([c,e],t)=>({body:"enceladus",lat:c,lon:e,speed:165+t%3*40,gravity:.11,spread:.09+t%2*.06,color:qo,size:5e3,brightness:.019+t%3*.005,jitter:.75}))];var Io=`
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
struct V { @builtin(position) p: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return V(vec4f(p * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0), p);
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  return textureSampleLevel(src, samp, v.uv, 0.0);
}`,Nt=class{constructor(e){this.device=e;this.sampler=e.createSampler({magFilter:"linear",minFilter:"linear"}),this.module=e.createShaderModule({code:Io})}device;pipelines=new Map;sampler;module;async load(e,t){let s=await fetch(e);if(!s.ok)throw new Error(`missing asset ${e}`);let i=await createImageBitmap(await s.blob(),{colorSpaceConversion:"none",premultiplyAlpha:"none"}),r=t==="gray"?"r8unorm":"rgba8unorm",o=t==="color"?"rgba8unorm-srgb":r,n=Math.floor(Math.log2(Math.max(i.width,i.height)))+1,a=this.device.createTexture({size:[i.width,i.height],format:r,mipLevelCount:n,viewFormats:o!==r?[o]:[],usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT,label:e});return this.device.queue.copyExternalImageToTexture({source:i},{texture:a},[i.width,i.height]),i.close(),this.mipmaps(a,o,n),a.createView({format:o})}solid(e,t="rgba8unorm"){let s=this.device.createTexture({size:[1,1],format:t,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),i=t==="r8unorm"?new Uint8Array([e[0]]):new Uint8Array(e);return this.device.queue.writeTexture({texture:s},i,{bytesPerRow:i.length},[1,1]),s.createView()}pipeline(e){let t=this.pipelines.get(e);return t||(t=this.device.createRenderPipeline({layout:"auto",vertex:{module:this.module,entryPoint:"vs"},fragment:{module:this.module,entryPoint:"fs",targets:[{format:e}]}}),this.pipelines.set(e,t)),t}mipmaps(e,t,s){let i=this.pipeline(t),r=this.device.createCommandEncoder();for(let o=1;o<s;o++){let n=this.device.createBindGroup({layout:i.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView({format:t,baseMipLevel:o-1,mipLevelCount:1})},{binding:1,resource:this.sampler}]}),a=r.beginRenderPass({colorAttachments:[{view:e.createView({format:t,baseMipLevel:o,mipLevelCount:1}),loadOp:"clear",storeOp:"store"}]});a.setPipeline(i),a.setBindGroup(0,n),a.draw(3),a.end()}this.device.queue.submit([r.finish()])}};var Do=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,-1,0],[0,0,1]],[[0,1,0],[-1,0,0],[0,0,1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[0,1,0],[-1,0,0]],[[0,0,-1],[0,1,0],[1,0,0]]];function rt(c,e,t){let s=c.createBuffer({size:e.byteLength,usage:t|GPUBufferUsage.COPY_DST});return c.queue.writeBuffer(s,0,e.buffer,e.byteOffset,e.byteLength),s}function dr(c,e){let{verts:t,idx:s}=ai(e);return{vertex:rt(c,t,GPUBufferUsage.VERTEX),index:rt(c,s,GPUBufferUsage.INDEX),count:s.length}}function ai(c){let e=new Float32Array(6*(c+1)*(c+1)*3),t=new Uint32Array(6*c*c*6),s=0,i=0;for(let r=0;r<6;r++){let[o,n,a]=Do[r],l=s/3;for(let u=0;u<=c;u++){let d=Math.tan((u/c*2-1)*(Math.PI/4));for(let h=0;h<=c;h++){let p=Math.tan((h/c*2-1)*(Math.PI/4)),v=o[0]+n[0]*p+a[0]*d,g=o[1]+n[1]*p+a[1]*d,f=o[2]+n[2]*p+a[2]*d,m=Math.hypot(v,g,f);e[s++]=v/m,e[s++]=g/m,e[s++]=f/m}}for(let u=0;u<c;u++)for(let d=0;d<c;d++){let h=l+u*(c+1)+d;t[i++]=h,t[i++]=h+1,t[i++]=h+c+2,t[i++]=h,t[i++]=h+c+2,t[i++]=h+c+1}}return{verts:e,idx:t}}function hr(c,e,t){let s=new Float32Array((e+1)*(t+1)*2),i=new Uint32Array(e*t*6),r=0,o=0;for(let n=0;n<=t;n++)for(let a=0;a<=e;a++)s[r++]=a/e*Math.PI*2,s[r++]=n/t;for(let n=0;n<t;n++)for(let a=0;a<e;a++){let l=n*(e+1)+a;i[o++]=l,i[o++]=l+1,i[o++]=l+e+2,i[o++]=l,i[o++]=l+e+2,i[o++]=l+e+1}return{vertex:rt(c,s,GPUBufferUsage.VERTEX),index:rt(c,i,GPUBufferUsage.INDEX),count:i.length}}var ie=`
const PI: f32 = 3.14159265358979;
const TAU: f32 = 6.28318530717959;

struct Camera {
  viewProj: mat4x4f,
  right: vec4f,      // w: tan(fovX/2)
  up: vec4f,         // w: tan(fovY/2)
  fwd: vec4f,        // w: near plane
  viewport: vec4f,   // width, height, 1/width, 1/height
  sun: vec4f,        // sun position relative to the camera, drawn radius
  misc: vec4f,       // time (s), exposure, radians per pixel, proportional blend
  sunColor: vec4f,   // rgb light colour, w: disc radiance
  glow: vec4f,       // visible fraction of the sun disc, glare strength, star dimming, has star
};

// quaternions as (xyz, w)
fn qrot(q: vec4f, v: vec3f) -> vec3f {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn qmul(a: vec4f, b: vec4f) -> vec4f {
  return vec4f(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz));
}

fn hash31(p: vec3f) -> f32 {
  var q = fract(p * 0.1031);
  q += dot(q, q.zyx + 31.32);
  return fract((q.x + q.y) * q.z);
}

fn noise3(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash31(i), hash31(i + vec3f(1.0, 0.0, 0.0)), u.x),
                 mix(hash31(i + vec3f(0.0, 1.0, 0.0)), hash31(i + vec3f(1.0, 1.0, 0.0)), u.x), u.y),
             mix(mix(hash31(i + vec3f(0.0, 0.0, 1.0)), hash31(i + vec3f(1.0, 0.0, 1.0)), u.x),
                 mix(hash31(i + vec3f(0.0, 1.0, 1.0)), hash31(i + vec3f(1.0, 1.0, 1.0)), u.x), u.y), u.z);
}

fn fbm3(p: vec3f, octaves: i32) -> f32 {
  var a = 0.5;
  var s = 0.0;
  var q = p;
  for (var i = 0; i < octaves; i++) {
    s += a * noise3(q);
    q = q * 2.03 + vec3f(19.1, 7.7, 3.3);
    a *= 0.5;
  }
  return s;
}

// blackbody-ish colour of glowing rock for a temperature in kelvin
fn heatColor(t: f32) -> vec3f {
  if (t < 600.0) { return vec3f(0.0); }
  let r = smoothstep(600.0, 1100.0, t);
  // molten rock reads orange, turning yellow-white only where hottest
  let g = smoothstep(1100.0, 4200.0, t);
  let b = smoothstep(3000.0, 7500.0, t);
  let base = vec3f(1.0, 0.07 + 0.72 * g, 0.01 + 0.8 * b);
  let power = pow(clamp((t - 600.0) / 2400.0, 0.0, 4.0), 1.6);
  return base * r * (0.06 + power * 3.2);
}
`;var wt=`
struct BodyU {
  model: mat4x4f,
  axisX: vec4f,
  axisY: vec4f,
  axisZ: vec4f,      // ring axis, lighting frame
  sunDir: vec4f,     // to the sun, body frame; w: light intensity
  camObj: vec4f,     // camera position, body frame, radii
  shape: vec4f,      // style, flattening, height scale (radii), height zero
  anim: vec4f,       // time, cloud drift, sun angular radius, spin blur (rad)
  ring: vec4f,       // inner, outer (radii), unused, has ring
  info: vec4f,       // caster count, highlight, airless, seed
  casters: array<vec4f, 6>,
  rayleigh: vec4f,   // scattering per radius, scale height (radii)
  mie: vec4f,        // scattering per radius, scale height (radii)
  atmo: vec4f,       // top (radii), asymmetry g, airglow, has atmosphere
  shineDir: vec4f,   // toward the parent planet, body frame
  shine: vec4f,      // its reflected light (rgb) and strength
  extra: vec4f,      // molten surface (K), frost 0..1, unused, unused
  tint: vec4f,       // rgb multiplier (colour of a star, or of a changed material), w: how much
};
`,li=`
${ie}
${wt}
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var clampSamp: sampler;
@group(1) @binding(0) var<uniform> B: BodyU;
@group(1) @binding(1) var texAlbedo: texture_2d<f32>;
@group(1) @binding(2) var texNormal: texture_2d<f32>;
@group(1) @binding(3) var texAux: texture_2d<f32>;    // height or night lights
@group(1) @binding(4) var texCloud: texture_2d<f32>;
@group(1) @binding(5) var texWater: texture_2d<f32>;
@group(1) @binding(6) var texRing: texture_2d<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,     // surface point in the lighting frame, radii
  @location(1) dir: vec3f,     // rest direction: where the maps are read
  @location(2) rot: vec4f,     // rest frame to lighting frame
  @location(3) heat: f32,      // surface temperature of struck matter, K
  @location(4) tear: f32,      // above 1 the skin has torn apart here
  @location(5) cut: f32,       // above 0: removed by the X-ray plane
};

fn uvOf(d: vec3f) -> vec2f {
  return vec2f(atan2(d.y, d.x) / TAU + 0.5, acos(clamp(d.z, -1.0, 1.0)) / PI);
}

// The surface at rest, relief and flattening included, in body radii.
fn restPoint(dir: vec3f) -> vec3f {
  var p = dir;
  if (B.shape.z > 0.0) {
    let h = textureSampleLevel(texAux, samp, uvOf(dir), 0.0).r;
    p = dir * (1.0 + (h - B.shape.w) * B.shape.z);
  }
  p.z *= 1.0 - B.shape.y;
  return p;
}

struct UV { uv: vec2f, dx: vec2f, dy: vec2f };

fn surfaceUV(d: vec3f) -> UV {
  let ddx = dpdx(d);
  let ddy = dpdy(d);
  let c2 = max(d.x * d.x + d.y * d.y, 1e-6);
  let c = sqrt(c2);
  var u: UV;
  u.uv = uvOf(d);
  u.dx = vec2f((d.x * ddx.y - d.y * ddx.x) / c2 / TAU, -ddx.z / c / PI);
  u.dy = vec2f((d.x * ddy.y - d.y * ddy.x) / c2 / TAU, -ddy.z / c / PI);
  return u;
}

// Samples a map, averaging along longitude when the body turns a visible angle per frame.
fn spun(t: texture_2d<f32>, u: UV, offset: vec2f, grad: f32) -> vec4f {
  let blur = B.anim.w;
  if (blur < 0.012) {
    return textureSampleGrad(t, samp, u.uv + offset, u.dx * grad, u.dy * grad);
  }
  let n = i32(clamp(ceil(blur / 0.012), 4.0, 24.0));
  let span = min(blur, TAU) / TAU;
  let g = vec2f(max(length(u.dx), span / f32(n)), 0.0) * grad;
  var sum = vec4f(0.0);
  for (var i = 0; i < n; i++) {
    let s = (f32(i) + 0.5) / f32(n) - 0.5;
    sum += textureSampleGrad(t, samp, u.uv + offset + vec2f(s * span, 0.0), g, u.dy * grad);
  }
  return sum / f32(n);
}

// Fraction of the solar disc left visible behind a caster of angular radius rc.
fn discVisible(sep: f32, rs: f32, rc: f32) -> f32 {
  if (sep >= rs + rc) { return 1.0; }
  let cover = min(1.0, (rc * rc) / max(rs * rs, 1e-12));
  let inner = abs(rc - rs);
  if (sep <= inner) { return 1.0 - cover; }
  return mix(1.0 - cover, 1.0, smoothstep(inner, rs + rc, sep));
}

fn eclipse(p: vec3f, l: vec3f) -> f32 {
  var s = 1.0;
  let n = u32(B.info.x);
  for (var i = 0u; i < n; i++) {
    let c = B.casters[i];
    let rel = c.xyz - p;
    let d = length(rel);
    if (d <= c.w || dot(rel, l) <= 0.0) { continue; }
    let sep = acos(clamp(dot(rel / d, l), -1.0, 1.0));
    s *= discVisible(sep, B.anim.z, asin(min(c.w / d, 1.0)));
  }
  return s;
}

// Where the ray toward the Sun crosses the ring plane: radius and distance.
fn ringCrossing(p: vec3f, l: vec3f) -> vec2f {
  let n = B.axisZ.xyz;
  let ln = dot(l, n);
  let t = -dot(p, n) / select(ln, 1e-4, abs(ln) < 1e-4);
  return vec2f(length(p + l * t), t);
}

fn ringShadow(crossing: vec2f, footprint: f32, lz: f32) -> f32 {
  if (B.ring.w < 0.5 || crossing.y <= 0.0) { return 1.0; }
  let r = crossing.x;
  if (r <= B.ring.x || r >= B.ring.y) { return 1.0; }
  let span = B.ring.y - B.ring.x;
  // the penumbra widens with distance from the ring
  let width = max(footprint, crossing.y * B.anim.z * 2.0) / span;
  let tau = textureSampleGrad(texRing, clampSamp, vec2f((r - B.ring.x) / span, 0.5), vec2f(width, 0.0), vec2f(0.0, 0.0)).a * 3.0;
  return exp(-tau / max(abs(lz), 0.08));
}

// Long shadows cast by relief when the sun is low (height map only).
fn reliefShadow(d: vec3f, l: vec3f, h0: f32) -> f32 {
  let elev = dot(d, l);
  if (B.shape.z <= 0.0 || elev > 0.5 || elev < -0.05) { return 1.0; }
  var tang = l - d * elev;
  let tl = length(tang);
  if (tl < 1e-4) { return 1.0; }
  tang /= tl;
  let slope = elev / tl;
  var vis = 1.0;
  var s = 0.0015;
  for (var i = 0; i < 14; i++) {
    let q = normalize(d + tang * s);
    let h = (textureSampleLevel(texAux, samp, uvOf(q), 1.0).r - B.shape.w) * B.shape.z;
    let ray = h0 + s * slope + 0.5 * s * s;
    vis = min(vis, 1.0 - smoothstep(0.0, 0.0006 + s * 0.02, h - ray));
    s *= 1.33;
  }
  return vis;
}

fn ggx(n: vec3f, v: vec3f, l: vec3f, rough: f32, f0: f32) -> f32 {
  let h = normalize(v + l);
  let nh = max(dot(n, h), 0.0);
  let nv = max(dot(n, v), 1e-3);
  let nl = max(dot(n, l), 0.0);
  let a = rough * rough;
  let a2 = a * a;
  let d = a2 / (PI * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0));
  let k = a * 0.5;
  let g = (nl / (nl * (1.0 - k) + k)) * (nv / (nv * (1.0 - k) + k));
  let f = f0 + (1.0 - f0) * pow(1.0 - max(dot(v, h), 0.0), 5.0);
  return d * g * f / (4.0 * nv * max(nl, 1e-3)) * nl;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  if (in.tear > 1.0 || in.cut > 0.0) { discard; }
  let d = normalize(in.dir);
  let frost = B.extra.y;
  let squashZ = 1.0 - B.shape.y;
  let turn = normalize(in.rot);
  var n = qrot(turn, normalize(vec3f(d.x, d.y, d.z / max(squashZ, 0.5))));
  if (u32(B.shape.x) == 2u) {
    // a gas giant stays a smooth spheroid: light it by where the surface is, not
    // by how each particle's neighbourhood happens to have turned
    let axis = qrot(turn, vec3f(0.0, 0.0, 1.0));
    n = normalize(in.obj + axis * dot(in.obj, axis) * (1.0 / max(squashZ * squashZ, 0.25) - 1.0));
  }
  let l = B.sunDir.xyz;
  // the Sun seen from the rest frame, where the maps live
  let lr = qrot(vec4f(-turn.xyz, turn.w), l);
  let v = normalize(B.camObj.xyz - in.obj);
  // struck ground loses its clouds and city lights
  let calm = (1.0 - smoothstep(380.0, 750.0, in.heat)) * (1.0 - B.info.w);
  let style = u32(B.shape.x);
  let u = surfaceUV(d);
  let footprint = length(fwidth(d));
  let crossing = ringCrossing(in.obj, l);
  let ringBlur = fwidth(crossing.x);

  let elevation = dot(n, l);
  var light = C.sunColor.rgb * B.sunDir.w;
  if (elevation > -0.12) {
    var vis = eclipse(in.obj, l) * ringShadow(crossing, ringBlur, dot(l, B.axisZ.xyz));
    if (B.shape.z > 0.0) {
      let h0 = (textureSampleLevel(texAux, samp, u.uv, 0.0).r - B.shape.w) * B.shape.z;
      vis *= reliefShadow(d, lr, h0);
    }
    light *= vis;
  }

  var east = vec3f(-d.y, d.x, 0.0);
  let el = length(east);
  east = select(vec3f(0.0, 1.0, 0.0), east / max(el, 1e-6), el > 1e-5);
  let north = cross(d, east);
  let eastW = qrot(turn, east);
  let northW = qrot(turn, north);

  var color = vec3f(0.0);
  let ambient = 0.0045;

  if (style == 2u) {
    // gas giant: banded, slowly flowing clouds with limb darkening
    let lat = asin(clamp(d.z, -1.0, 1.0));
    let drift = 0.0000009 * B.anim.x * (sin(lat * 11.0) + 0.6 * sin(lat * 23.0));
    let t = B.anim.x * 0.00002;
    let w1 = noise3(d * vec3f(9.0, 9.0, 24.0) + vec3f(t, -t, t)) - 0.5;
    let w2 = noise3(d * vec3f(23.0, 23.0, 61.0) - vec3f(t * 2.0, t, -t)) - 0.5;
    let flow = vec2f(fract(drift) + w1 * 0.0035 + w2 * 0.0012, w2 * 0.0016);
    var albedo = spun(texAlbedo, u, flow, 1.0).rgb;
    // fine turbulence revealed as the camera closes in
    let px = length(u.dx) * 6.0 * 4096.0;
    let near = clamp(1.6 - px, 0.0, 1.0) * step(B.anim.w, 0.012);
    if (near > 0.0) {
      let q = d * vec3f(70.0, 70.0, 260.0);
      let warp = vec3f(noise3(q * 0.35), noise3(q * 0.35 + 7.0), noise3(q * 0.35 + 13.0)) * 3.0;
      let turb = fbm3(q + warp, 4) - 0.47;
      albedo *= 1.0 + turb * 0.22 * near;
    }
    let mu = max(dot(n, v), 0.0);
    let mu0 = max(elevation, 0.0);
    let limb = pow(mu + 0.02, 0.22);
    let day = smoothstep(-0.08, 0.22, elevation);
    color = albedo * light * (pow(mu0 + 0.0001, 0.82) * 0.92 + 0.04 * day) * limb + albedo * ambient;
  } else if (style == 4u) {
    // haze-covered worlds: soft wrap lighting, no surface
    let albedo = spun(texAlbedo, u, vec2f(B.anim.y * 2.0, 0.0), 1.6).rgb;
    let wrap = clamp((elevation + 0.22) / 1.22, 0.0, 1.0);
    let mu = max(dot(n, v), 0.0);
    color = albedo * light * pow(wrap, 1.25) * mix(0.72, 1.0, mu) + albedo * ambient;
    color += albedo * B.shine.rgb * B.shine.w * max(dot(n, B.shineDir.xyz) * 0.9 + 0.1, 0.0);
  } else if (style == 1u) {
    // Earth: land, glinting ocean, a cloud layer with soft shadows, city lights
    var albedo = spun(texAlbedo, u, vec2f(0.0), 1.0).rgb;
    let nm = spun(texNormal, u, vec2f(0.0), 1.0).xyz * 2.0 - 1.0;
    var water = spun(texWater, u, vec2f(0.0), 1.0).r;
    if (frost > 0.0) {
      // the oceans freeze first, then ice creeps from the poles over the land
      let cap = smoothstep(1.0 - 1.1 * frost, 1.15 - frost, abs(d.z) + 0.25 * (noise3(d * 9.0) - 0.5));
      let ice = clamp(max(water * smoothstep(0.0, 0.7, frost + 0.25 * (noise3(d * 23.0) - 0.5)), cap), 0.0, 1.0);
      albedo = mix(albedo, vec3f(0.72, 0.79, 0.87) * (0.9 + 0.2 * noise3(d * 120.0)), ice);
      water *= 1.0 - ice;
    }
    // on struck ground the seas boil away and leave the bare floor
    let dry = smoothstep(380.0, 640.0, max(in.heat, B.extra.x));
    albedo = mix(albedo, vec3f(0.11, 0.085, 0.07) * (0.65 + 0.7 * noise3(d * 40.0)), water * dry);
    water *= 1.0 - dry;
    let drift = vec2f(B.anim.y, 0.0);
    var cloud = spun(texCloud, u, drift, 1.0).r;
    cloud = smoothstep(0.02, 0.96, cloud) * calm;
    // shadow of the clouds: look up toward the sun
    let tang = lr - d * dot(lr, d);
    let cdir = normalize(d + tang * (0.0022 / max(dot(d, lr), 0.18)));
    var cs = uvOf(cdir) - u.uv;
    cs.x -= round(cs.x);
    let shade = smoothstep(0.05, 0.9, spun(texCloud, u, drift + cs, 2.4).r);
    let land = 1.0 - water;
    let tn = normalize(nm.x * eastW * land * 1.6 + nm.y * northW * land * 1.6 + n * max(nm.z, 0.2));
    let mu0 = max(dot(tn, l), 0.0) * smoothstep(-0.05, 0.12, elevation);
    // sunlight reddens where it grazes the atmosphere
    let tint = exp(-vec3f(0.012, 0.035, 0.085) / (max(elevation, 0.0) + 0.045));
    var surface = albedo * light * tint * mu0 * (1.0 - 0.62 * shade * (1.0 - cloud));
    let spec = ggx(n, v, l, 0.3, 0.025) * water * (1.0 - cloud) * (1.0 - 0.8 * shade);
    surface += light * tint * spec * smoothstep(-0.02, 0.1, elevation) * 0.9;
    let cloudLit = max(elevation * 0.9 + 0.1, 0.0) * smoothstep(-0.1, 0.16, elevation);
    let cloudColor = vec3f(0.86, 0.87, 0.89) * light * tint * cloudLit + vec3f(0.006, 0.008, 0.012);
    color = mix(surface + albedo * ambient, cloudColor, cloud * 0.97);
    let night = 1.0 - smoothstep(-0.16, 0.04, elevation);
    if (night > 0.0) {
      // the map is stored as sRGB greys: decode before use
      let lum = max(pow(spun(texAux, u, vec2f(0.0), 1.0).r, 2.2) - 0.012, 0.0);
      // below the map's resolution the light breaks into towns and streets
      let fine = 0.6 * noise3(d * 1400.0) + 0.4 * noise3(d * 4100.0);
      let grain = mix(1.0, 0.3 + 2.6 * smoothstep(0.44, 0.78, fine), smoothstep(1.4, 0.35, footprint * 1400.0) * step(B.anim.w, 0.012));
      color += vec3f(1.0, 0.72, 0.4) * pow(lum, 1.05) * 2.8 * grain * night * (1.0 - 0.75 * cloud) * calm;
      // moonlight keeps the night side readable
      color += albedo * vec3f(0.006, 0.009, 0.016) * night * (1.0 - cloud * 0.5) + vec3f(0.0016, 0.0022, 0.0034) * cloud * night;
    }
  } else {
    // rock and ice
    var albedo = spun(texAlbedo, u, vec2f(0.0), 1.0).rgb;
    if (frost > 0.0) {
      let cap = smoothstep(1.0 - 1.1 * frost, 1.2 - frost, abs(d.z) + 0.3 * (noise3(d * 11.0) - 0.5));
      albedo = mix(albedo, vec3f(0.72, 0.77, 0.83), cap);
    }
    let nm = spun(texNormal, u, vec2f(0.0), 1.0).xyz * 2.0 - 1.0;
    var tn = normalize(nm.x * eastW + nm.y * northW + max(nm.z, 0.15) * n);
    if (B.shape.z > 0.0 && style == 5u) {
      // irregular bodies: blend in the true faceted slope
      let g = normalize(cross(dpdx(in.obj), dpdy(in.obj)));
      let gn = select(-g, g, dot(g, v) > 0.0);
      tn = normalize(tn + (gn - n) * 0.85);
    }
    let mu0 = max(dot(tn, l), 0.0);
    let mu = max(dot(tn, v), 0.05);
    // airless regolith darkens less toward the limb than a matte ball
    let airless = B.info.z;
    let ls = 2.0 * mu0 / (mu0 + mu + 1e-4);
    var diff = mix(mu0, mu0 * 0.45 + ls * 0.5, airless);
    diff *= smoothstep(-0.03, 0.1, elevation);
    color = albedo * light * diff + albedo * ambient;
    // planetshine lights the side turned to the parent world
    color += albedo * B.shine.rgb * B.shine.w * max(dot(tn, B.shineDir.xyz), 0.0);
    if (style == 3u) {
      color += light * ggx(tn, v, l, 0.5, 0.02) * 0.35 * smoothstep(-0.02, 0.1, elevation);
    }
  }
  color *= mix(vec3f(1.0), B.tint.rgb, B.tint.a);
  let heat = max(in.heat, B.extra.x);
  // scorched before it glows
  let scorch = smoothstep(560.0, 1050.0, heat) * 0.7;
  color = mix(color, vec3f(1.0, 0.82, 0.68) * dot(color, vec3f(0.3, 0.5, 0.2)) * 0.6, scorch);
  if (heat > 650.0) {
    // a dark crust over glowing rock, brightest along the cracks
    let molten = smoothstep(1100.0, 2400.0, heat);
    let veins = 1.0 - abs(noise3(d * 34.0) * 2.0 - 1.0);
    let fine = noise3(d * 160.0);
    color *= 1.0 - 0.75 * molten;
    color += heatColor(min(heat, 2900.0) * (0.62 + 0.45 * smoothstep(0.55, 0.97, veins) + 0.16 * fine)) * 0.85;
  }
  if (B.info.y > 0.0) {
    color += vec3f(0.25, 0.8, 0.72) * pow(1.0 - max(dot(n, v), 0.0), 3.0) * B.info.y;
  }
  return vec4f(color, 1.0);
}
`,pr=`
${li}
@vertex fn vs(@location(0) dir: vec3f) -> V {
  let p = restPoint(dir);
  var o: V;
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  o.dir = dir;
  o.rot = vec4f(0.0, 0.0, 0.0, 1.0);
  o.heat = 0.0;
  o.tear = 0.0;
  o.cut = -1.0;
  return o;
}
`,ci=`
${ie}
${wt}
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> B: BodyU;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,
};

@vertex fn vs(@location(0) dir: vec3f) -> V {
  var p = dir * (1.0 + B.atmo.x * 1.02);
  p.z *= 1.0 - B.shape.y;
  var o: V;
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  return o;
}

// Chapman function: optical depth factor of an exponential atmosphere.
fn chapman(x: f32, cosChi: f32) -> f32 {
  let c = sqrt(1.5707963 * x);
  if (cosChi >= 0.0) {
    return c / ((c - 1.0) * cosChi + 1.0);
  }
  let sinChi = sqrt(max(0.0, 1.0 - cosChi * cosChi));
  let x0 = x * sinChi;
  let c0 = sqrt(1.5707963 * x0);
  return 2.0 * c0 * exp(min(x - x0, 60.0)) - c / ((c - 1.0) * (-cosChi) + 1.0);
}

// Optical depth toward the sun from a point at radius r (planet radius 1).
fn sunDepth(r: f32, cosChi: f32, H: f32) -> f32 {
  if (cosChi < 0.0 && r * sqrt(max(0.0, 1.0 - cosChi * cosChi)) < 1.0) { return 1e6; }
  return H * exp(-(r - 1.0) / H) * chapman(r / H, cosChi);
}

fn sphereHit(o: vec3f, d: vec3f, r: f32) -> vec2f {
  let b = dot(o, d);
  let c = dot(o, o) - r * r;
  let h = b * b - c;
  if (h < 0.0) { return vec2f(1e9, -1e9); }
  let s = sqrt(h);
  return vec2f(-b - s, -b + s);
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  // work in a frame where an oblate planet is a unit sphere again
  let squash = vec3f(1.0, 1.0, 1.0 / (1.0 - B.shape.y));
  let ro = B.camObj.xyz * squash;
  let rd = normalize(in.obj * squash - ro);
  let l = normalize(B.sunDir.xyz * squash);
  let top = 1.0 + B.atmo.x;
  let t = sphereHit(ro, rd, top);
  if (t.y <= 0.0 || t.x > t.y) { discard; }
  var t0 = max(t.x, 0.0);
  var t1 = t.y;
  let ground = sphereHit(ro, rd, 1.0);
  var hitsGround = false;
  if (ground.x > 0.0 && ground.x < t1) {
    t1 = ground.x;
    hitsGround = true;
  }
  if (t1 <= t0) { discard; }

  let betaR = B.rayleigh.xyz;
  let betaM = B.mie.xyz;
  let Hr = B.rayleigh.w;
  let Hm = B.mie.w;
  let steps = 20;
  let dt = (t1 - t0) / f32(steps);
  var odR = 0.0;
  var odM = 0.0;
  var sumR = vec3f(0.0);
  var sumM = vec3f(0.0);
  var glow = 0.0;
  for (var i = 0; i < steps; i++) {
    // jitter-free midpoint samples keep the thin layers stable
    let p = ro + rd * (t0 + (f32(i) + 0.5) * dt);
    let r = length(p);
    let h = max(r - 1.0, 0.0);
    let dR = exp(-h / Hr) * dt;
    let dM = exp(-h / Hm) * dt;
    odR += dR;
    odM += dM;
    let mu = dot(p / r, l);
    let sR = sunDepth(r, mu, Hr);
    let sM = sunDepth(r, mu, Hm);
    let trans = exp(-(betaR * (odR - dR * 0.5 + sR) + betaM * 1.1 * (odM - dM * 0.5 + sM)));
    // light that has skimmed the limb is faint; keeps the terminator clean
    let dusk = smoothstep(-0.1, 0.12, mu);
    sumR += dR * trans * dusk;
    sumM += dM * trans * dusk;
    if (B.atmo.z > 0.0) {
      let a = (h / B.atmo.x - 0.9) / 0.06;
      glow += exp(-a * a) * dt * smoothstep(0.05, -0.25, mu);
    }
  }
  let cosT = dot(rd, l);
  let phaseR = 3.0 / (16.0 * PI) * (1.0 + cosT * cosT);
  let g = B.atmo.y;
  let phaseM = 3.0 / (8.0 * PI) * (1.0 - g * g) * (1.0 + cosT * cosT) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * cosT, 1.5));
  let sun = C.sunColor.rgb * B.sunDir.w * 9.0;
  var color = sun * (sumR * betaR * phaseR + sumM * betaM * phaseM);
  color += vec3f(0.12, 0.42, 0.2) * glow * B.atmo.z * 0.38;
  let ext = betaR * odR + betaM * 1.1 * odM;
  var alpha = 1.0 - exp(-dot(ext, vec3f(0.2126, 0.7152, 0.0722)));
  if (!hitsGround) { alpha = min(alpha, 0.9); }
  return vec4f(color, alpha) * B.atmo.w;
}
`,fr=`
${ie}
${wt}
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var clampSamp: sampler;
@group(1) @binding(0) var<uniform> B: BodyU;
@group(1) @binding(6) var texRing: texture_2d<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,
};

@vertex fn vs(@location(0) a: vec2f) -> V {
  let r = mix(B.ring.x, B.ring.y, a.y);
  let p = vec3f(cos(a.x) * r, sin(a.x) * r, 0.0);
  var o: V;
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  return o;
}

fn cellHash(a: vec2i) -> f32 {
  var x = (bitcast<u32>(a.x) * 0x8da6b343u) ^ (bitcast<u32>(a.y) * 0xd8163841u);
  x = (x ^ (x >> 15u)) * 0x2c1b3c6du;
  x = (x ^ (x >> 12u)) * 0x297a2d39u;
  return f32(x >> 8u) / 16777215.0;
}

// value noise that stays exact at very large coordinates
fn ringNoise(p: vec2f) -> f32 {
  let i = vec2i(floor(p));
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(cellHash(i), cellHash(i + vec2i(1, 0)), u.x), mix(cellHash(i + vec2i(0, 1)), cellHash(i + vec2i(1, 1)), u.x), u.y);
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r = length(in.obj.xy);
  let span = B.ring.y - B.ring.x;
  let uv = vec2f((r - B.ring.x) / span, 0.5);
  let gx = vec2f(dpdx(r) / span, 0.0);
  let gy = vec2f(dpdy(r) / span, 0.0);
  let px = max(abs(dpdx(r)), abs(dpdy(r)));
  if (uv.x <= 0.0 || uv.x >= 1.0) { discard; }
  let s = textureSampleGrad(texRing, clampSamp, uv, gx, gy);
  var tau = s.a * 3.0;
  if (tau <= 0.0005) { discard; }
  // ringlets finer than the map appear as the camera comes closer
  var freq = 420.0;
  for (var i = 0; i < 5; i++) {
    let w = smoothstep(1.2, 0.35, px * freq);
    if (w > 0.0) {
      tau *= 1.0 + (noise3(vec3f(r * freq, f32(i) * 7.31, 0.5)) - 0.5) * 0.75 * w;
    }
    freq *= 3.7;
  }
  // clumps drawn out along the orbit, down to tens of metres when close
  var grain = 1.0;
  var gf = 58000.0;
  let phi = atan2(in.obj.y, in.obj.x);
  for (var i = 0; i < 3; i++) {
    let w = smoothstep(1.0, 0.3, px * gf);
    if (w > 0.0) {
      let n = ringNoise(vec2f(r * gf, phi * r * gf * 0.3));
      grain *= 1.0 + (n - 0.5) * 0.5 * w;
      tau *= 1.0 + (n - 0.5) * 0.6 * w;
    }
    gf *= 4.0;
  }
  let l = B.sunDir.xyz;
  let v = normalize(B.camObj.xyz - in.obj);
  let mu = max(abs(v.z), 0.02);
  let mu0 = max(abs(l.z), 0.02);
  // shadow of the planet
  let squashZ = 1.0 - B.shape.y;
  let po = vec3f(in.obj.xy, in.obj.z / squashZ);
  let ld = normalize(vec3f(l.xy, l.z / squashZ));
  let tca = -dot(po, ld);
  var shadow = 1.0;
  if (tca > 0.0) {
    let closest = length(po + ld * tca);
    shadow = smoothstep(0.995, 1.006, closest);
  }
  let albedo = s.rgb;
  var color: vec3f;
  let light = C.sunColor.rgb * B.sunDir.w;
  let cosT = -dot(v, l);
  // ice scatters strongly forward, which is why backlit rings glow
  let forward = 0.6 * pow(max(cosT, 0.0), 6.0);
  if (l.z * v.z > 0.0) {
    let refl = mu0 / (mu0 + mu) * (1.0 - exp(-tau * (1.0 / mu + 1.0 / mu0)));
    color = albedo * light * (refl * 1.5 + 0.06 * (1.0 - exp(-tau)));
  } else {
    var trans: f32;
    if (abs(mu - mu0) < 0.005) {
      trans = tau / mu0 * exp(-tau / mu0);
    } else {
      trans = mu0 / (mu0 - mu) * (exp(-tau / mu0) - exp(-tau / mu));
    }
    color = albedo * light * (max(trans, 0.0) * (0.9 + forward * 2.0) + 0.03 * (1.0 - exp(-tau)));
  }
  color *= shadow * grain;
  // ringshine from the planet on the night part
  color += albedo * 0.012;
  var alpha = 1.0 - exp(-tau / mu);
  // close by, the flat sheet gives way to separate pieces of ice
  if (B.ring.z > 0.0) {
    let k = smoothstep(B.ring.z * 0.3, B.ring.z, length(B.camObj.xyz - in.obj));
    alpha *= k;
    color *= k;
  }
  return vec4f(color, alpha);
}
`;var mr=`
${ie}
${wt}
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> B: BodyU;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,
};

@vertex fn vs(@location(0) dir: vec3f) -> V {
  var o: V;
  // a fast spin flattens a star at the poles
  let p = vec3f(dir.xy, dir.z * (1.0 - B.shape.y));
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  return o;
}

// Cellular distance for granulation: bright cell centres, dark lanes.
fn cells(p: vec3f) -> vec2f {
  let i = floor(p);
  let f = fract(p);
  var f1 = 8.0;
  var f2 = 8.0;
  for (var z = -1; z <= 1; z++) {
    for (var y = -1; y <= 1; y++) {
      for (var x = -1; x <= 1; x++) {
        let g = vec3f(f32(x), f32(y), f32(z));
        let c = i + g;
        let h = vec3f(hash31(c), hash31(c + 31.7), hash31(c + 67.3));
        let r = g + h - f;
        let d = dot(r, r);
        if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
      }
    }
  }
  return vec2f(sqrt(f1), sqrt(f2));
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let p = normalize(in.obj);
  let v = normalize(B.camObj.xyz - in.obj);
  let mu = clamp(dot(p, v), 0.0, 1.0);
  let t = B.anim.x * 0.06;
  let px = max(length(dpdx(p)), length(dpdy(p)));

  // supergranular mottling and granules, fading in with resolution
  let flow = vec3f(noise3(p * 5.0 + t * 0.3), noise3(p * 5.0 - t * 0.3 + 9.0), noise3(p * 5.0 + 17.0)) - 0.5;
  var tex = (fbm3(p * 9.0 + flow * 1.6 + vec3f(t * 0.2), 5) - 0.48) * 0.55;
  let mid = fbm3(p * 34.0 + flow * 3.0 - vec3f(t * 0.6), 4) - 0.47;
  tex += mid * 0.42 * smoothstep(0.03, 0.008, px);
  let fine = smoothstep(0.009, 0.002, px);
  if (fine > 0.0) {
    let c = cells(p * 190.0 + flow * 6.0 + vec3f(t * 1.7, -t, t * 1.3));
    let lane = smoothstep(0.02, 0.22, c.y - c.x);
    tex += (lane * 0.34 - 0.2 + (noise3(p * 420.0 + t * 3.0) - 0.5) * 0.18) * fine;
  }

  // active regions: dark spot cores ringed by bright faculae near the limb
  let act = fbm3(p * 2.3 + vec3f(3.1, t * 0.03, 1.7), 4);
  let belt = exp(-pow((abs(p.z) - 0.28) / 0.2, 2.0));
  let region = smoothstep(0.54, 0.68, act) * belt;
  let spot = smoothstep(0.635, 0.7, act + (noise3(p * 40.0) - 0.5) * 0.06) * belt;
  let faculae = region * smoothstep(0.35, 0.75, fbm3(p * 60.0 + flow * 8.0, 3)) * (1.0 - spot);

  // limb darkening, warmer toward the edge
  let limb = 0.16 + 0.84 * pow(mu, 0.6);
  let center = vec3f(1.0, 0.68, 0.21);
  let edge = vec3f(1.0, 0.33, 0.02);
  var color = mix(edge, center, pow(mu, 0.6)) * limb;
  color *= max(1.0 + tex * (1.6 + 0.6 * mu), 0.3);
  color += vec3f(1.0, 0.86, 0.66) * faculae * (0.35 + 1.0 * (1.0 - mu));
  color = mix(color, vec3f(0.42, 0.2, 0.08) * limb, spot * 0.85);
  // other kinds of star: the same granulation in their own colour
  if (B.tint.a > 0.0) {
    let lum = dot(color, vec3f(0.3, 0.55, 0.15));
    color = mix(color, B.tint.rgb * lum * 1.6, B.tint.a);
  }
  return vec4f(color * C.sunColor.w, 1.0);
}
`,vr=`
${ie}
${wt}
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> B: BodyU;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,
};

@vertex fn vs(@location(0) dir: vec3f) -> V {
  let p = dir * 1.14;
  var o: V;
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  return o;
}

// Distance to a loop rising from the surface between two footpoints.
fn loopDensity(q: vec3f, c: vec3f, axis: vec3f, span: f32, height: f32, t: f32) -> f32 {
  let rel = q - c;
  let n = normalize(cross(c, axis));
  let off = dot(rel, n);
  let up = dot(rel, c) ;
  let along = dot(rel, axis);
  let e = vec2f(along / span, (up + 0.004) / height);
  let ring = (length(e) - 1.0) * min(span, height);
  let w = 0.0035 + 0.003 * noise3(q * 90.0 + t);
  let d2 = ring * ring + off * off * 0.6;
  return exp(-d2 / (w * w)) * smoothstep(-0.006, 0.004, up) * (0.35 + 1.3 * noise3(q * 160.0 - t * 4.0));
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let ro = B.camObj.xyz;
  let rd = normalize(in.obj - ro);
  let b = dot(ro, rd);
  let closest = ro - rd * b;
  let r = length(closest);
  // only visible around the limb, and only when close
  if (r < 0.97 || r > 1.14) { discard; }
  let camDist = length(ro);
  let near = smoothstep(14.0, 5.0, camDist);
  if (near <= 0.0) { discard; }
  let t = B.anim.x;
  var glow = 0.0;
  let surfaceHit = r < 1.0;
  for (var i = 0; i < 7; i++) {
    let fi = f32(i);
    let z = hash31(vec3f(fi, 1.0, 2.0)) * 1.6 - 0.8;
    let a = hash31(vec3f(fi, 3.0, 4.0)) * TAU + t * 0.002;
    let c = vec3f(sqrt(1.0 - z * z) * cos(a), sqrt(1.0 - z * z) * sin(a), z);
    var ax = normalize(cross(c, vec3f(0.2, 0.7, 0.4)));
    let span = 0.03 + 0.06 * hash31(vec3f(fi, 5.0, 6.0));
    let height = span * (0.6 + 0.8 * hash31(vec3f(fi, 7.0, 8.0))) * (0.9 + 0.1 * sin(t * 0.3 + fi));
    // sample the view ray around the loop
    let tc = dot(c - ro, rd);
    for (var k = -6; k <= 6; k++) {
      let s = tc + f32(k) * 0.022;
      let q = ro + rd * s;
      if (surfaceHit && s > -b - sqrt(max(0.0, 1.0 - r * r))) { continue; }
      glow += loopDensity(q, c, ax, span, height, t) * 0.022;
    }
  }
  // a thin, ragged chromosphere just above the limb
  let chrom = exp(-max(r - 1.0, 0.0) / 0.0035) * step(1.0, r) * (0.5 + noise3(closest * 300.0 + t));
  let color = vec3f(1.0, 0.38, 0.16) * (glow * 70.0 + chrom * 0.12) * near * min(C.sunColor.w, 2.0);
  return vec4f(color, 0.0);
}
`,gr=`
${ie}
@group(0) @binding(0) var<uniform> C: Camera;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) radius: f32,
};

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  let clip = C.viewProj * vec4f(C.sun.xyz, 1.0);
  var o: V;
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let center = clip.xy / clip.w;
  // radius of the solar disc in pixels
  let dist = length(C.sun.xyz);
  let discPx = tan(asin(min(C.sun.w / dist, 0.99))) / C.misc.z * 1.0;
  let size = min(discPx * 9.0 + 180.0, C.viewport.y * 0.9);
  o.pos = vec4f(center + corner * size * 2.0 * C.viewport.zw, 0.0, 1.0);
  o.offset = corner * size;
  o.radius = discPx;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r = length(in.offset);
  let size = min(in.radius * 9.0 + 180.0, C.viewport.y * 0.9);
  let disc = max(in.radius, 2.0);
  // smooth falloff without rings or rays, reaching zero well inside the quad
  // flat across the disc (which may be partly hidden), then only falls off: no ring, no gap
  let out = max(r - disc, 0.0);
  let core = 1.0 / (1.0 + pow(out / (disc * 0.3 + 3.0), 1.5));
  let halo = exp(-out / (disc * 0.55 + 30.0));
  let window = 1.0 - smoothstep(size * 0.5, size, r);
  let strength = C.glow.y * C.glow.x;
  let color = vec3f(1.0, 0.78, 0.5) * (core * 0.34 + halo * 0.1) * window * strength;
  return vec4f(color, 0.0);
}
`;var br=`
${ie}
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(1) @binding(0) var texSky: texture_2d<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) ndc: vec2f,
};

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0;
  return V(vec4f(p, 0.0, 1.0), p);
}

// J2000 ecliptic to galactic coordinates
fn galactic(d: vec3f) -> vec3f {
  let ce = 0.9174820621;
  let se = 0.3977771559;
  let eq = vec3f(d.x, ce * d.y - se * d.z, se * d.y + ce * d.z);
  return vec3f(
    dot(eq, vec3f(-0.0548755604, -0.8734370902, -0.4838350155)),
    dot(eq, vec3f(0.4941094279, -0.4448296300, 0.7469822445)),
    dot(eq, vec3f(-0.8676661490, -0.1980763734, 0.4559837762)));
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let dir = normalize(C.fwd.xyz + C.right.xyz * in.ndc.x * C.right.w + C.up.xyz * in.ndc.y * C.up.w);
  let g = galactic(dir);
  let uv = vec2f(0.5 - atan2(g.y, g.x) / TAU, 0.5 - asin(clamp(g.z, -1.0, 1.0)) / PI);
  let level = max(0.0, log2(C.misc.z * f32(textureDimensions(texSky).x) / TAU));
  let c = textureSampleLevel(texSky, samp, uv, level).rgb;
  let lum = dot(c, vec3f(0.3, 0.55, 0.15));
  // quiet: faint, slightly desaturated
  let color = mix(vec3f(lum), c, 0.6) * 0.045 * C.glow.z;
  return vec4f(color, 1.0);
}
`,yr=`
${ie}
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<storage, read> stars: array<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) color: vec3f,
};

// colour from the B-V index
fn starColor(bv: f32) -> vec3f {
  let t = clamp((bv + 0.3) / 2.0, 0.0, 1.0);
  let blue = vec3f(0.68, 0.78, 1.0);
  let white = vec3f(1.0, 0.98, 0.96);
  let yellow = vec3f(1.0, 0.86, 0.66);
  let red = vec3f(1.0, 0.68, 0.48);
  if (t < 0.3) { return mix(blue, white, t / 0.3); }
  if (t < 0.6) { return mix(white, yellow, (t - 0.3) / 0.3); }
  return mix(yellow, red, (t - 0.6) / 0.4);
}

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) s: u32) -> V {
  let k = s * 5u;
  let dir = vec3f(stars[k], stars[k + 1u], stars[k + 2u]);
  let mag = stars[k + 3u];
  let bv = stars[k + 4u];
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  var o: V;
  let clip = C.viewProj * vec4f(dir * 1e9, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  // brightness compressed so faint stars stay visible without glaring bright ones
  let flux = pow(10.0, -0.4 * (mag - 1.0));
  let intensity = min(pow(flux, 0.62) * 0.55, 3.0);
  let scale = C.viewport.y / 1080.0;
  let size = clamp(0.95 + intensity * 0.55, 0.95, 2.2) * max(scale, 0.8);
  o.pos = vec4f(clip.xy + corner * (size + 1.0) * C.viewport.zw * 2.0 * clip.w, 0.0, clip.w);
  o.offset = corner * (size + 1.0) / size;
  o.color = starColor(bv) * intensity * 0.5 * C.glow.z;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r2 = dot(in.offset, in.offset);
  let a = exp(-r2 * 2.2);
  return vec4f(in.color * a, 0.0);
}
`,xr=`
${ie}
@group(0) @binding(0) var<uniform> C: Camera;
struct Style { color: vec4f, width: vec4f };
@group(1) @binding(0) var<uniform> S: Style;
@group(1) @binding(1) var<storage, read> points: array<vec4f>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) side: f32,
  @location(1) alpha: f32,
  @location(2) along: f32,
};

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) s: u32) -> V {
  let a = points[s];
  let b = points[s + 1u];
  var o: V;
  if (a.w < 0.0 || b.w < 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  var ca = C.viewProj * vec4f(a.xyz, 1.0);
  var cb = C.viewProj * vec4f(b.xyz, 1.0);
  // clip segments that cross behind the camera
  let near = C.fwd.w * 2.0;
  if (ca.w < near && cb.w < near) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  if (ca.w < near) { ca = mix(cb, ca, (cb.w - near) / (cb.w - ca.w)); }
  if (cb.w < near) { cb = mix(ca, cb, (ca.w - near) / (ca.w - cb.w)); }
  let halfVp = C.viewport.xy * 0.5;
  let pa = ca.xy / ca.w * halfVp;
  let pb = cb.xy / cb.w * halfVp;
  var dir = pb - pa;
  let len = length(dir);
  dir = select(vec2f(1.0, 0.0), dir / len, len > 1e-3);
  let normal = vec2f(-dir.y, dir.x);
  let width = S.width.x * (C.viewport.y / 1080.0) + 1.0;
  let end = select(0.0, 1.0, (i & 2u) != 0u);
  let side = select(-1.0, 1.0, (i & 1u) != 0u);
  var clip = mix(ca, cb, end);
  clip = vec4f(clip.xy + normal * side * width * 0.5 / halfVp * clip.w, clip.zw);
  o.pos = clip;
  o.side = side * width * 0.5;
  o.alpha = mix(a.w, b.w, end);
  o.along = end;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let width = S.width.x * (C.viewport.y / 1080.0);
  let cover = clamp(width * 0.5 - abs(in.side) + 0.5, 0.0, 1.0);
  let a = S.color.a * in.alpha * cover;
  return vec4f(S.color.rgb * a, a);
}
`;var ui=`
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;

struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return V(vec4f(p * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0), p);
}

fn tap(uv: vec2f) -> vec3f {
  return textureSampleLevel(src, samp, uv, 0.0).rgb;
}

@fragment fn down(v: V) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(src));
  let a = tap(v.uv + t * vec2f(-2.0, -2.0));
  let b = tap(v.uv + t * vec2f(0.0, -2.0));
  let c = tap(v.uv + t * vec2f(2.0, -2.0));
  let d = tap(v.uv + t * vec2f(-2.0, 0.0));
  let e = tap(v.uv);
  let f = tap(v.uv + t * vec2f(2.0, 0.0));
  let g = tap(v.uv + t * vec2f(-2.0, 2.0));
  let h = tap(v.uv + t * vec2f(0.0, 2.0));
  let i = tap(v.uv + t * vec2f(2.0, 2.0));
  let j = tap(v.uv + t * vec2f(-1.0, -1.0));
  let k = tap(v.uv + t * vec2f(1.0, -1.0));
  let l = tap(v.uv + t * vec2f(-1.0, 1.0));
  let m = tap(v.uv + t * vec2f(1.0, 1.0));
  var col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  // tame fireflies from very bright sparks
  let peak = max(col.r, max(col.g, col.b));
  if (peak > 40.0) { col *= 40.0 / peak; }
  return vec4f(col, 1.0);
}

@fragment fn up(v: V) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(src));
  var col = tap(v.uv) * 4.0;
  col += (tap(v.uv + vec2f(-t.x, 0.0)) + tap(v.uv + vec2f(t.x, 0.0)) + tap(v.uv + vec2f(0.0, -t.y)) + tap(v.uv + vec2f(0.0, t.y))) * 2.0;
  col += tap(v.uv + vec2f(-t.x, -t.y)) + tap(v.uv + vec2f(t.x, -t.y)) + tap(v.uv + vec2f(-t.x, t.y)) + tap(v.uv + vec2f(t.x, t.y));
  return vec4f(col / 16.0, 1.0);
}
`,wr=`
struct Post { exposure: f32, bloom: f32, time: f32, fade: f32, flash: f32, aspect: f32, pad0: f32, pad1: f32, lens: array<vec4f, 4> };
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var bloomTex: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;
@group(0) @binding(3) var<uniform> P: Post;

struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return V(vec4f(p * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0), p);
}

fn curve(x: vec3f) -> vec3f {
  // filmic shoulder and toe (after J. Hable's published curve)
  let A = 0.22; let B = 0.30; let C = 0.10; let D = 0.20; let E = 0.01; let F = 0.30;
  return ((x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F)) - E / F;
}

fn toSrgb(c: vec3f) -> vec3f {
  return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308));
}

@fragment fn fs(v: V) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(hdr));
  // black holes bend the light that passes them, and swallow what comes too close
  var uv = v.uv;
  var shade = 1.0;
  var ring = vec3f(0.0);
  for (var k = 0; k < 4; k++) {
    let l = P.lens[k];
    if (l.w < 0.5) { continue; }
    var d = (v.uv - l.xy) * vec2f(P.aspect, 1.0);
    let r = max(length(d), 1e-5);
    let s = l.z;
    let bend = s * s * 3.2 / r;
    let fall = smoothstep(14.0 * s, 4.0 * s, r);
    uv -= d / r * bend * fall / vec2f(P.aspect, 1.0);
    shade *= smoothstep(s * 0.97, s * 1.05, r);
    let q = (r - s * 1.16) / (s * 0.07 + 0.0006);
    let q2 = (r - s * 1.55) / (s * 0.3 + 0.001);
    ring += vec3f(1.6, 1.05, 0.6) * exp(-q * q) * 0.55 + vec3f(0.9, 0.45, 0.2) * exp(-q2 * q2) * 0.06;
  }
  uv = clamp(uv, vec2f(0.0), vec2f(1.0));
  let scene = textureLoad(hdr, vec2i(min(uv * size, size - 1.0)), 0).rgb;
  let glow = textureSampleLevel(bloomTex, samp, uv, 0.0).rgb;
  var x = (scene + glow * P.bloom) * P.exposure * shade + ring + vec3f(P.flash) * vec3f(1.0, 0.93, 0.85);
  // very bright light desaturates toward white, like film
  let peak = max(x.r, max(x.g, x.b));
  if (peak > 1.0) {
    x = mix(x, vec3f(peak), smoothstep(1.0, 8.0, peak) * 0.7);
  }
  let white = curve(vec3f(11.2));
  var c = curve(x * 2.6) / white;
  // gentle contrast and saturation in display space
  var s = toSrgb(clamp(c, vec3f(0.0), vec3f(1.0)));
  let lum = dot(s, vec3f(0.2126, 0.7152, 0.0722));
  s = mix(vec3f(lum), s, 1.06);
  // triangular dither against banding in the dark gradients
  let n1 = fract(sin(dot(v.pos.xy + P.time, vec2f(12.9898, 78.233))) * 43758.5453);
  let n2 = fract(sin(dot(v.pos.xy - P.time, vec2f(39.3468, 11.135))) * 24634.6345);
  s += vec3f((n1 + n2 - 1.0) / 255.0);
  return vec4f(s * P.fade, 1.0);
}
`;var F=66743e-15,_o=946727935816e-3,di=23.4392911*Math.PI/180,ue=Math.PI/180,kr=c=>c/1e3-_o;function Fo(c,e){let t=c%(2*Math.PI);t>Math.PI&&(t-=2*Math.PI),t<-Math.PI&&(t+=2*Math.PI);let s=e<.8?t:Math.sign(t||1)*Math.PI;for(let i=0;i<30;i++){let r=(s-e*Math.sin(s)-t)/(1-e*Math.cos(s));if(s-=r,Math.abs(r)<1e-12)break}return s}function We(c,e,t,s,i,r,o){let n=Fo(r,e),a=Math.cos(n),l=Math.sin(n),u=c*Math.sqrt(1-e*e),d=c*(a-e),h=u*l,v=Math.sqrt(o/(c*c*c))/(1-e*a),g=-c*l*v,f=u*a*v,m=Math.cos(s),y=Math.sin(s),w=Math.cos(i),b=Math.sin(i),B=Math.cos(t),k=Math.sin(t),M=[m*w-y*b*B,y*w+m*b*B,b*k],S=[-m*b-y*w*B,-y*b+m*w*B,w*k];return{pos:[M[0]*d+S[0]*h,M[1]*d+S[1]*h,M[2]*d+S[2]*h],vel:[M[0]*g+S[0]*f,M[1]*g+S[1]*f,M[2]*g+S[2]*f]}}var Mt={mercury:[.38709927,37e-8,.20563593,1906e-8,7.00497902,-.00594749,252.2503235,149472.67411175,77.45779628,.16047689,48.33076593,-.12534081],venus:[.72333566,39e-7,.00677672,-4107e-8,3.39467605,-7889e-7,181.9790995,58517.81538729,131.60246718,.00268329,76.67984255,-.27769418],emb:[1.00000261,562e-8,.01671123,-4392e-8,-1531e-8,-.01294668,100.46457166,35999.37244981,102.93768193,.32327364,0,0],mars:[1.52371034,1847e-8,.0933941,7882e-8,1.84969142,-.00813131,-4.55343205,19140.30268499,-23.94362959,.44441088,49.55953891,-.29257343],jupiter:[5.202887,-11607e-8,.04838624,-13253e-8,1.30439695,-.00183714,34.39644051,3034.74612775,14.72847983,.21252668,100.47390909,.20469106],saturn:[9.53667594,-.0012506,.05386179,-50991e-8,2.48599187,.00193609,49.95424423,1222.49362201,92.59887831,-.41897216,113.66242448,-.28867794],uranus:[19.18916464,-.00196176,.04725744,-4397e-8,.77263783,-.00242939,313.23810451,428.48202785,170.9542763,.40805281,74.01692503,.04240589],neptune:[30.06992276,26291e-8,.00859048,5105e-8,1.77004347,35372e-8,-55.12002969,218.45945325,44.96476227,-.32241464,131.78422574,-.00508664],pluto:[39.48211675,-31596e-8,.2488273,517e-7,17.14001206,4818e-8,238.92903833,145.20780515,224.06891629,-.04062942,110.30393684,-.01183482]},fi={moon:{a:3844e5,e:.0549,i:5.145,L0:218.316,n:13.176396,node:125.045,nodeRate:-.0529538,peri:83.353,periRate:.111404,ecliptic:!0},io:{a:4218e5,e:.0041,i:.04,L0:106.07719,n:203.48895579,node:43.977,peri:84.129},europa:{a:6711e5,e:.0094,i:.47,L0:175.73161,n:101.374724735,node:219.106,peri:88.97},ganymede:{a:10704e5,e:.0013,i:.18,L0:120.55883,n:50.317609207,node:63.552,peri:192.417},callisto:{a:18827e5,e:.0074,i:.19,L0:84.44459,n:21.571071177,node:298.848,peri:52.643},enceladus:{a:23804e4,e:.0047,i:.02,L0:200,n:262.7318996,node:0,peri:0},titan:{a:122187e4,e:.0288,i:.35,L0:15,n:22.57697678,node:28.06,peri:180},triton:{a:35476e4,e:16e-6,i:156.9,L0:264,n:61.2572637,node:177.6,peri:0},charon:{a:19591e3,e:2e-4,i:.08,L0:122,n:56.3625225,node:0,peri:0}},Tt={vesta:[2.3615,.0887,7.14,103.85,151.2,341.6,1325],ceres:[2.7675,.0758,10.59,80.3,73.6,6.2,1681.6],pallas:[2.772,.2313,34.84,173.1,310,352,1686],hygiea:[3.14,.112,3.83,283.2,312.3,152,2030],encke:[2.2152,.8483,11.78,334.57,186.55,NaN,1204.4]},Pr=8695*86400;function mi(c){let[e,t,s,i,r,,o]=Tt.encke,n=2*Math.PI/(o*86400)*(c-Pr);return[e*149597870700,t,s*ue,i*ue,r*ue,n,F*W.sun.mass]}function jo(c){let[e,t]=W[c].rotation,s=e*ue,i=t*ue;return No([Math.cos(i)*Math.cos(s),Math.cos(i)*Math.sin(s),Math.sin(i)])}function No(c){let e=Math.cos(di),t=Math.sin(di);return[c[0],e*c[1]+t*c[2],-t*c[1]+e*c[2]]}function He(c,e){return Te(Ne([1,0,0],-di),Te(Ne([0,0,1],(c+90)*ue),Ne([1,0,0],(90-e)*ue)))}function Br(c,e){let t=W[c].rotation;return(t[2]+t[3]*(e/86400))%360*Math.PI/180}function hi(c,e,t){let s=Mt[c],i=e/(36525*86400),r=(s[0]+s[1]*i)*149597870700,o=s[2]+s[3]*i,n=(s[4]+s[5]*i)*ue,a=(s[6]+s[7]*i)*ue,l=(s[8]+s[9]*i)*ue,u=(s[10]+s[11]*i)*ue;return We(r,o,n,u,l-u,a-l,F*(W.sun.mass+t))}function pi(c,e){let t=fi[c],s=W[c],i=W[s.parent],r=e/86400,o=(t.node+(t.nodeRate??0)*r)*ue,n=(t.peri+(t.periRate??0)*r)*ue,a=(t.L0+t.n*r)*ue,l=We(t.a,t.e,t.i*ue,o,n-o,a-n,F*(i.mass+s.mass));if(t.ecliptic)return l;let u=jo(s.parent),d=G(_([0,0,1],u)),h=_(u,d),p=v=>[d[0]*v[0]+h[0]*v[1]+u[0]*v[2],d[1]*v[0]+h[1]*v[1]+u[1]*v[2],d[2]*v[0]+h[2]*v[1]+u[2]*v[2]];return{pos:p(l.pos),vel:p(l.vel)}}function Sr(c,e,t){let[s,i,r,o,n,a,l]=Tt[c],u=2*Math.PI/(l*86400),d=c==="encke"?u*(e-Pr):a*ue+u*e;return We(s*149597870700,O(i,0,.99),r*ue,o*ue,n*ue,d,F*(W.sun.mass+t))}var Mr=(c,e,t)=>({pos:z(c.pos,P(e.pos,t)),vel:z(c.vel,P(e.vel,t))});function Wt(c){let e=new Map;e.set("sun",{pos:[0,0,0],vel:[0,0,0]});for(let s of["mercury","venus","mars","jupiter","saturn","uranus","neptune"])e.set(s,hi(s,c,W[s].mass));let t=(s,i,r)=>{let o=W[s].mass,n=W[i].mass,a=hi(r,c,o+n),l=pi(i,c);e.set(s,Mr(a,l,-n/(o+n))),e.set(i,Mr(a,l,o/(o+n)))};t("earth","moon","emb"),t("pluto","charon","pluto");for(let s of["io","europa","ganymede","callisto","enceladus","titan","triton"]){let i=e.get(W[s].parent),r=pi(s,c);e.set(s,{pos:z(i.pos,r.pos),vel:z(i.vel,r.vel)})}for(let s of Object.keys(Tt))e.set(s,Sr(s,c,W[s].mass));return e}function Ar(c,e,t){let s=W[c],i=fi[c],r=[];if(i){let a=360/i.n;for(let l=0;l<=t;l++)r.push(pi(c,e+l/t*a*86400).pos);return r}let o=c==="earth"?"emb":c,n;Mt[o]?n=36525*86400*360/Mt[o][7]:n=Tt[c][6]*86400;for(let a=0;a<=t;a++){let l=e+a/t*n;r.push(Mt[o]?hi(o,l,s.mass).pos:Sr(c,l,s.mass).pos)}return r}function vi(c){let e=fi[c];if(e)return 360/e.n*86400;let t=c==="earth"?"emb":c;return Mt[t]?36525*86400*360/Mt[t][7]:Tt[c][6]*86400}var ot=c=>$(c,[0,0,1]);var Vr=15e9,Tr=.2*149597870700,gi=12,Wo=.6,Gr=.0092;function $t(c){let e=A(c);return e===0?[0,0,0]:P(c,Vr*Math.log(1+e/Tr)/e)}var $e=c=>O(19*(c/7e7)**-.72,1,600),kt=[[4e9,1],[27e9,.45],[124e9,1.9],[6e11,2.6]];function zr(c){let e=Math.log(Math.max(c,1));if(e<=Math.log(kt[0][0]))return 1;for(let t=1;t<kt.length;t++){let[s,i]=kt[t-1],[r,o]=kt[t];if(e<=Math.log(r)){let n=(e-Math.log(s))/(Math.log(r)-Math.log(s));return Math.exp(Math.log(i)+(Math.log(o)-Math.log(i))*n)}}return kt[kt.length-1][1]}function bi(c,e,t){let s=Math.log(t)/Wo;return Y(0,1,Math.log(Math.max(c,1)/e)/Math.max(s,.001))}function Cr(c,e){let t=(e?2.3:1.35)+.35*Math.log2(Math.max(c,1));return(Math.max(c,1e-6)**-6+t**-6)**(-1/6)}function Ht(c,e,t){if(t<=0)return c;if(t>=1)return e;let s=A(c),i=A(e);if(s<1||i<1)return he(c,e,t);let r=Math.exp(Math.log(s)*(1-t)+Math.log(i)*t);return P(Re(P(c,1/s),P(e,1/i),t),r)}var Pt=c=>c.def.kind==="blackhole"?Math.max(c.radius,4e7):c.radius,Kt=class{proportional=0;target=0;order=[];update(e){let t=1-Math.exp(-e*3.2);this.proportional+=(this.target-this.proportional)*t,Math.abs(this.target-this.proportional)<.001&&(this.proportional=this.target)}compute(e,t,s){let i=e.bodies;this.order=i.slice().sort((n,a)=>a.mass-n.mass);let r=this.order;for(let n of r){if(n.parentBody=null,n.childWeight=0,n.def.kind==="star")continue;let a=0;for(let l of r){if(l===n)break;if(l.def.kind==="star"||l.mass<n.mass*1.2)continue;let u=5.5*Math.cbrt(l.mass),d=Z(l.pos,n.pos);if(d>2*u)continue;let h=(1-Y(u,2*u,d))*Y(1.2,3,l.mass/n.mass);h>a&&(a=h,n.parentBody=l,n.childWeight=h)}}for(let n of r){if(n.parentBody&&n.childWeight>0)continue;let a=A(x(n.dpos,t));for(let l of r)l.parentBody===n&&(a=Math.min(a,A(x(l.dpos,t))+8*n.radius));n.wide=bi(a,gi*n.radius,$e(n.radius))}for(let n of r){let a=n.def.kind==="star",l=$t(n.pos),u;if(n.capped=1,a)u=zr(A(x(n.dpos,t)));else{let h=n.parentBody&&n.childWeight>.999?n.parentBody.wide:bi(A(x(n.dpos,t)),gi*n.radius,$e(n.radius));n.parentBody?u=Math.pow($e(n.radius),h):u=Math.pow($e(n.radius),n.wide);let p=Math.max(1,Gr*A(x(l,t))/n.radius);u>p&&(n.capped=p/u,u=p)}let d=n.parentBody;if(d&&n.childWeight>0){let h=d.wide,p=$e(d.radius),v=O(.6*Math.sqrt(n.radius/d.radius)*d.radius*p/n.radius,p,600),g=Math.max(1,Math.pow(v,h)*d.capped),f=x(n.pos,d.pos),m=A(f),y=m/(d.radius+n.radius);g=Math.exp(Math.log(g)+(Math.log(d.factor)-Math.log(g))*Y(5,2.2,y));let w=Cr(m/d.radius,!!d.def.appearance.rings),b=m>0?Math.exp(Math.log(m)*(1-h)+Math.log(Math.max(m,w*d.radius*p*d.capped))*h):0,B=z(d.dpos,m>0?P(f,b/m):[0,0,0]);l=he(l,B,n.childWeight),u=Math.exp(Math.log(u)+(Math.log(g)-Math.log(u))*n.childWeight),n.wide=h}n.dpos=l,n.factor=u}for(let n=0;n<r.length;n++){let a=r[n];for(let l=n+1;l<r.length;l++){let u=r[l];if(u.parentBody===a)continue;let h=Z(a.pos,u.pos)/(a.radius+u.radius),p=Z(a.dpos,u.dpos)/(a.radius*a.factor+u.radius*u.factor),v=Math.max(Y(2.2,1.3,p),Y(12,6,h));if(v<=0)continue;let g=Math.min(a.factor,u.factor),f=a.mass/(a.mass+u.mass),m=1-f,y=z(P(a.pos,f),P(u.pos,m)),w=z(P(a.dpos,f),P(u.dpos,m));for(let b of[a,u]){let B=z(w,P(x(b.pos,y),g));b.dpos=he(b.dpos,B,v),b.factor=Math.exp(Math.log(b.factor)+(Math.log(g)-Math.log(b.factor))*v)}}}if(s&&s.alive){let n=A(x(s.dpos,t)),a=Pt(s),l=1-Y(Math.log(60*a),Math.log(600*a),Math.log(Math.max(n,1)));if(l>0)for(let u of r){if(u===s||u.def.kind==="star")continue;let d=Z(u.pos,s.pos),h=l*(1-Y(300*a,600*a,d));h<=0||(u.dpos=he(u.dpos,z(s.dpos,x(u.pos,s.pos)),h),u.factor=Math.pow(u.factor,1-h))}}let o=this.proportional;if(o>0){let n=new Map;for(let a of r)n.set(a,a.dpos);for(let a of r){let l=a.parentBody;if(l&&a.childWeight>.5){let u=Ht(x(n.get(a),n.get(l)),x(a.pos,l.pos),o);a.dpos=z(l.dpos,u)}else a.dpos=Ht(a.dpos,a.pos,o);a.factor=Math.pow(a.factor,1-o)}}for(let n of r)n.drawn=n.radius*n.factor}estimate(e,t,s=!1){if(s)return e*zr(t);let i=Math.pow($e(e),bi(t,gi*e,$e(e)));return i=Math.min(i,Math.max(1,Gr*t/e)),e*Math.pow(i,1-this.proportional)}mapPoint(e){return Ht($t(e),e,this.proportional)}mapAround(e,t){let s=A(t);if(s===0)return e.dpos;let i=e.wide,r=$e(e.radius),o=Cr(s/e.radius,!!e.def.appearance.rings),n=Math.exp(Math.log(s)*(1-i)+Math.log(Math.max(s,o*e.radius*r*e.capped))*i),a=Ht(P(t,n/s),t,this.proportional);return z(e.dpos,a)}},yi={k:Vr,r1:Tr};var Ho=`
fn helioMap(x: vec3f, K: f32, R1: f32, prop: f32) -> vec3f {
  let r = max(length(x), 1.0);
  let h = K * log(1.0 + r / R1);
  return x * (exp(mix(log(h), log(r), prop)) / r);
}
`,Rr=`
${ie}
${Ho}
struct Belt {
  cam: vec4f,    // camera display position, time since epoch (s)
  map: vec4f,    // K, R1, proportional blend, fade
  sun: vec4f,    // sun display position, unused
};
struct Rock { p: vec4f, q: vec4f, m: vec4f };
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> B: Belt;
@group(1) @binding(1) var<storage, read> rocks: array<Rock>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) color: vec4f,
};

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V {
  let k = rocks[n];
  let e = k.p.w;
  let M = k.m.x + k.m.y * B.cam.w;
  var E = M + e * sin(M);
  for (var j = 0; j < 3; j++) { E -= (E - e * sin(E) - M) / (1.0 - e * cos(E)); }
  let x = k.p.xyz * (cos(E) - e) + k.q.xyz * sin(E);
  let rel = helioMap(x, B.map.x, B.map.y, B.map.z) + B.sun.xyz - B.cam.xyz;
  var o: V;
  var clip = C.viewProj * vec4f(rel, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  let size = k.m.z * max(C.viewport.y / 1080.0, 0.7);
  o.pos = vec4f(clip.xy + corner * (size + 1.0) * C.viewport.zw * clip.w, clip.zw);
  o.offset = corner * (size + 1.0) / size;
  // lit from the sun: rocks on the near side of the system show their night side
  let view = normalize(-rel);
  let toSun = normalize(B.sun.xyz - B.cam.xyz - rel);
  let phase = 0.45 + 0.55 * max(dot(view, toSun), -0.2);
  let dist = length(rel);
  let near = smoothstep(2.0e8, 2.0e9, dist);
  o.color = vec4f(vec3f(0.66, 0.6, 0.53) * phase, k.m.w * B.map.w * near);
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let a = smoothstep(1.0, 0.35, length(in.offset)) * in.color.a;
  return vec4f(in.color.rgb * a, a);
}
`,Er=`
${ie}
struct Vent {
  pos: vec4f,     // vent relative to camera, drawn body radius
  up: vec4f,      // speed (radii/s)
  east: vec4f,    // gravity (radii/s^2)
  north: vec4f,   // spread from vertical (rad)
  color: vec4f,   // rgb, particle size (radii)
  body: vec4f,    // body centre relative to camera, brightness
  sun: vec4f,     // direction to the sun, time (s)
  fall: vec4f,    // direction the grains are accelerated in
};
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<storage, read> vents: array<Vent>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) color: vec3f,
};

const PER_VENT: u32 = 16000u;

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V {
  let vent = vents[n / PER_VENT];
  let k = n % PER_VENT;
  let seed = f32(n) * 0.7137;
  let h1 = hash31(vec3f(seed, 1.3, 2.1));
  let h2 = hash31(vec3f(seed, 7.7, 0.4));
  let h3 = hash31(vec3f(seed, 3.1, 9.2));
  let h4 = f32(k) / f32(PER_VENT) + hash31(vec3f(seed, 5.5, 4.4)) / f32(PER_VENT);
  let az = h1 * TAU;
  let el = vent.north.w * sqrt(h2);
  let speed = vent.up.w * (1.02 - vent.fall.w * (1.0 - h3));
  let g = vent.east.w;
  let T = 2.0 * speed * cos(el) / g;
  let age = fract(vent.sun.w / T + h4);
  let t = age * T;
  let dir = vent.up.xyz * cos(el) + (vent.east.xyz * cos(az) + vent.north.xyz * sin(az)) * sin(el);
  let R = vent.pos.w;
  let p = vent.pos.xyz + (dir * speed * t + vent.fall.xyz * (0.5 * g * t * t)) * R;

  var o: V;
  let clip = C.viewProj * vec4f(p, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let pixel = C.misc.z;
  let truePx = vent.color.w * R / clip.w / pixel;
  // many faint, overlapping puffs read as a veil rather than as grains
  let size = max(truePx * 1.6, 1.2);
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  o.pos = vec4f(clip.xy + corner * (size * 2.0) * C.viewport.zw * clip.w, clip.zw);
  o.offset = corner * 2.0;

  // in the body's shadow?
  let rel = (p - vent.body.xyz) / R;
  let l = vent.sun.xyz;
  let along = dot(rel, l);
  let lit = select(1.0, 0.04, along < 0.0 && length(rel - l * along) < 1.0);
  // fine dust scatters strongly forward: backlit plumes glow
  let view = normalize(-p);
  let c = dot(-l, view);
  let gg = 0.62;
  let forward = (1.0 - gg * gg) / pow(1.0 + gg * gg - 2.0 * gg * c, 1.5);
  let fade = smoothstep(0.0, 0.05, age) * smoothstep(1.0, 0.75, age);
  let energy = min(1.0, truePx * truePx);
  o.color = vent.color.rgb * (0.16 + 0.55 * forward) * lit * fade * vent.body.w * (0.35 + 0.65 * energy) * 0.2;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let a = exp(-dot(in.offset, in.offset) * 1.4);
  return vec4f(in.color * a, 0.0);
}
`,Ur=`
${ie}
struct Tail {
  color: vec4f,  // rgb, brightness
  info: vec4f,   // spine points, particles, drift rate, time (s)
};
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> T: Tail;
// xyz relative to camera, w: width
@group(1) @binding(1) var<storage, read> spine: array<vec4f>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) color: vec3f,
};

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V {
  let seed = f32(n) * 0.531;
  let h1 = hash31(vec3f(seed, 2.0, 3.0));
  let h2 = hash31(vec3f(seed, 4.0, 5.0));
  let h3 = hash31(vec3f(seed, 6.0, 7.0));
  let h4 = hash31(vec3f(seed, 8.0, 9.0));
  // denser near the head
  let s = pow(fract(h1 + T.info.w * T.info.z), 1.5);
  let count = u32(T.info.x);
  let f = s * f32(count - 1u);
  let j = min(u32(f), count - 2u);
  let a = spine[j];
  let b = spine[j + 1u];
  let p = mix(a.xyz, b.xyz, f - f32(j));
  let width = mix(a.w, b.w, f - f32(j));
  let axis = normalize(b.xyz - a.xyz + vec3f(1e-3, 0.0, 0.0));
  var u = normalize(cross(axis, vec3f(0.37, 0.11, 0.92)));
  let w = cross(axis, u);
  let r = sqrt(-2.0 * log(max(h2, 1e-4))) * 0.45;
  let q = p + (u * cos(h3 * TAU) + w * sin(h3 * TAU)) * r * width;

  var o: V;
  let clip = C.viewProj * vec4f(q, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let px = width * 0.42 / clip.w / C.misc.z;
  let size = clamp(px, 1.0, 60.0);
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  o.pos = vec4f(clip.xy + corner * size * 2.0 * C.viewport.zw * clip.w, clip.zw);
  o.offset = corner * 2.0;
  let fade = (1.0 - s) * (1.0 - s) * smoothstep(0.0, 0.02, s);
  // spread the same light over larger sprites
  let area = 1.0 / (1.0 + size * size * 0.12);
  // nothing right in front of the lens
  let close = smoothstep(0.02, 0.2, clip.w / max(length(a.xyz - spine[count - 1u].xyz), 1.0));
  o.color = T.color.rgb * T.color.w * fade * area * (0.5 + h4) * close;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let a = exp(-dot(in.offset, in.offset) * 1.6);
  return vec4f(in.color * a, 0.0);
}
`,Or=`
${ie}
struct Coma { pos: vec4f, color: vec4f };
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> M: Coma;

struct V { @builtin(position) pos: vec4f, @location(0) offset: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  var o: V;
  let clip = C.viewProj * vec4f(M.pos.xyz, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let px = min(M.pos.w / clip.w / C.misc.z, C.viewport.y * 0.6);
  o.pos = vec4f(clip.xy + corner * px * 3.0 * C.viewport.zw * clip.w, clip.zw);
  o.offset = corner * 3.0;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r = length(in.offset);
  let a = (exp(-r * 2.4) * 0.8 + 0.3 / (1.0 + r * r * 6.0)) * smoothstep(3.0, 1.6, r);
  return vec4f(M.color.rgb * a * M.color.w, 0.0);
}
`,xi=`
${ie}
struct Ring {
  er: vec4f,       // radial axis at the camera (world), camera radius (m)
  et: vec4f,       // along-orbit axis, camera height over the plane (m)
  ez: vec4f,       // ring normal, scale applied to offsets
  sun: vec4f,      // direction to the sun in (radial, along, normal), sun light
  planet: vec4f,   // planet radius (m), inner radius, outer radius, visibility
  cells: vec4f,    // cell sizes of the four levels (m)
  rows: vec4i,     // first row index of each level
};
struct Row { col: i32, offset: f32, dr: f32, tau: f32 };
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(1) @binding(0) var<uniform> R: Ring;
@group(1) @binding(1) var<storage, read> rows: array<Row>;
@group(1) @binding(2) var texRing: texture_2d<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) albedo: vec3f,
  @location(2) frame: vec3f,   // position in (radial, along, normal) relative to the camera
  @location(3) smooth_: vec3f,
  @location(4) obj: vec3f,
};

const GRID: i32 = 72;

fn ihash(a: i32, b: i32, c: i32) -> u32 {
  var x = (bitcast<u32>(a) * 0x8da6b343u) ^ (bitcast<u32>(b) * 0xd8163841u) ^ (bitcast<u32>(c) * 0xcb1ab31fu);
  x ^= x >> 15u;
  x *= 0x2c1b3c6du;
  x ^= x >> 12u;
  x *= 0x297a2d39u;
  x ^= x >> 15u;
  return x;
}
fn rnd(h: ptr<function, u32>) -> f32 {
  *h = *h * 747796405u + 2891336453u;
  let w = ((*h >> ((*h >> 28u) + 4u)) ^ *h) * 277803737u;
  return f32((w >> 22u) ^ w) / 4294967295.0;
}

// icosahedron, optionally split once into 80 faces
const PHI: f32 = 1.618034;
const VERT = array<vec3f, 12>(
  vec3f(-1.0, PHI, 0.0), vec3f(1.0, PHI, 0.0), vec3f(-1.0, -PHI, 0.0), vec3f(1.0, -PHI, 0.0),
  vec3f(0.0, -1.0, PHI), vec3f(0.0, 1.0, PHI), vec3f(0.0, -1.0, -PHI), vec3f(0.0, 1.0, -PHI),
  vec3f(PHI, 0.0, -1.0), vec3f(PHI, 0.0, 1.0), vec3f(-PHI, 0.0, -1.0), vec3f(-PHI, 0.0, 1.0));
const TRI = array<u32, 60>(
  0u, 11u, 5u, 0u, 5u, 1u, 0u, 1u, 7u, 0u, 7u, 10u, 0u, 10u, 11u,
  1u, 5u, 9u, 5u, 11u, 4u, 11u, 10u, 2u, 10u, 7u, 6u, 7u, 1u, 8u,
  3u, 9u, 4u, 3u, 4u, 2u, 3u, 2u, 6u, 3u, 6u, 8u, 3u, 8u, 9u,
  4u, 9u, 5u, 2u, 4u, 11u, 6u, 2u, 10u, 8u, 6u, 7u, 9u, 8u, 1u);
const SUB = array<vec2u, 12>(
  vec2u(0u, 0u), vec2u(0u, 1u), vec2u(2u, 0u), vec2u(0u, 1u), vec2u(1u, 1u), vec2u(1u, 2u),
  vec2u(2u, 0u), vec2u(1u, 2u), vec2u(2u, 2u), vec2u(0u, 1u), vec2u(1u, 2u), vec2u(2u, 0u));

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) n: u32) -> V {
  let level = i32(n) / (GRID * GRID);
  let inner = i32(n) % (GRID * GRID);
  let j = inner / GRID;
  let i = inner % GRID - GRID / 2;
  let row = rows[level * GRID + j];
  let cell = R.cells[level];
  var h = ihash(R.rows[level] + j, row.col + i, level + 17);
  let exists = rnd(&h);
  let jr = rnd(&h) - 0.5;
  let ja = rnd(&h) - 0.5;
  let hz = rnd(&h) - 0.5;
  let sz = rnd(&h);
  let tint = rnd(&h);
  let density = array<f32, 4>(1.5, 1.1, 0.55, 0.3);

  let along = row.offset + (f32(i) + 0.5 + ja * 0.9) * cell;
  let radial = row.dr + jr * 0.9 * cell;
  // a layer about ten metres thick
  let up = hz * min(9.0 + cell * 0.08, 26.0) - R.et.w;
  let centre = vec3f(radial, along, up);
  let dist = length(centre);
  let reach = 34.0 * cell;
  // a coarser level only starts where its big pieces stay small on screen
  let nearer = select(0.0, 20.0 * R.cells[max(level - 1, 0)], level > 0);
  var radius = cell * (0.035 + 0.2 * sz * sz * sz);
  radius *= (1.0 - smoothstep(reach * 0.62, reach, dist)) * smoothstep(nearer * 0.6, nearer, dist);
  radius *= smoothstep(radius * 1.5, radius * 5.0, dist);
  radius *= select(0.0, 1.0, exists < 1.0 - exp(-row.tau * density[level]));
  radius *= R.planet.w;

  var o: V;
  if (radius <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  var i0: u32;
  var i1: u32;
  if (level < 3) {
    let face = vi / 12u;
    let pick = SUB[vi % 12u];
    i0 = TRI[face * 3u + pick.x];
    i1 = TRI[face * 3u + pick.y];
  } else {
    i0 = TRI[vi];
    i1 = i0;
  }
  let dir = normalize(VERT[i0] + VERT[i1]);
  var hv = ihash(i32(min(i0, i1) * 12u + max(i0, i1)), R.rows[level] + j, row.col + i);
  let bumpy = select(0.62 + 0.76 * rnd(&hv), 0.78 + 0.44 * rnd(&hv), i0 != i1);
  // lumpy, elongated, randomly turned
  let stretch = vec3f(1.0 + 0.35 * jr, 0.85 + 0.3 * ja, 0.72 + 0.2 * hz);
  let a = sz * 37.0 + tint * 11.0;
  let ca = cos(a);
  let sa = sin(a);
  let b = ja * 23.0;
  let cb = cos(b);
  let sb = sin(b);
  let s = dir * stretch;
  var q = vec3f(s.x * ca - s.y * sa, s.x * sa + s.y * ca, s.z);
  q = vec3f(q.x, q.y * cb - q.z * sb, q.y * sb + q.z * cb);
  var smoothDir = vec3f(dir.x * ca - dir.y * sa, dir.x * sa + dir.y * ca, dir.z) / stretch;
  smoothDir = vec3f(smoothDir.x, smoothDir.y * cb - smoothDir.z * sb, smoothDir.y * sb + smoothDir.z * cb);
  let local = centre + q * radius * bumpy;
  let world = (R.er.xyz * local.x + R.et.xyz * local.y + R.ez.xyz * local.z) * R.ez.w;

  o.pos = C.viewProj * vec4f(world, 1.0);
  o.world = world;
  o.frame = local;
  o.smooth_ = R.er.xyz * smoothDir.x + R.et.xyz * smoothDir.y + R.ez.xyz * smoothDir.z;
  o.obj = dir + vec3f(tint, sz, exists) * 31.0;
  let u = (R.er.w + radial - R.planet.y) / (R.planet.z - R.planet.y);
  let base = textureSampleLevel(texRing, samp, vec2f(u, 0.5), 2.0).rgb;
  o.albedo = mix(base, vec3f(0.82, 0.86, 0.92), 0.34) * (0.62 + 0.42 * tint);
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  var face = normalize(cross(dpdx(in.world), dpdy(in.world)));
  let view = normalize(-in.world);
  if (dot(face, view) < 0.0) { face = -face; }
  let bump = vec3f(noise3(in.obj * 3.7), noise3(in.obj * 3.7 + 11.3), noise3(in.obj * 3.7 + 23.7)) - 0.5;
  let nrm = normalize(mix(face, normalize(in.smooth_), 0.45) + bump * 0.85);
  let sun = R.er.xyz * R.sun.x + R.et.xyz * R.sun.y + R.ez.xyz * R.sun.z;
  // is this piece in the planet's shadow?
  let p = vec3f(R.er.w + in.frame.x, in.frame.y, in.frame.z + R.et.w);
  let l = R.sun.xyz;
  let along = dot(p, l);
  let miss = length(p - l * along);
  let shadow = select(1.0, smoothstep(R.planet.x * 0.985, R.planet.x * 1.005, miss), along < 0.0);
  // pieces deeper in the layer are shaded by those above them
  let depth = clamp(0.55 + (in.frame.z + R.et.w) * sign(R.sun.z) / 22.0, 0.0, 1.0);
  let light = C.sunColor.rgb * R.sun.w * shadow * (0.4 + 0.6 * depth);
  let diffuse = max(dot(nrm, sun), 0.0);
  // ice passes light through: pieces seen against the sun glow at their edges
  let back = pow(max(dot(-view, sun), 0.0), 3.0);
  let spec = pow(max(dot(nrm, normalize(sun + view)), 0.0), 36.0) * 0.2 * step(0.0, dot(face, sun));
  let dirt = 0.72 + 0.5 * noise3(in.obj * 2.1);
  let shine = max(-nrm.x, 0.0) * 0.12;
  let color = in.albedo * dirt * (light * (diffuse * 0.8 + 0.09 + back * 0.55) + shine * vec3f(1.0, 0.92, 0.75) + 0.03) + light * spec;
  return vec4f(color, 1.0);
}

// ---- the many small pieces, drawn as lit billboards
struct P {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) world: vec3f,
  @location(2) albedo: vec3f,
  @location(3) lit: f32,
  @location(4) seed: f32,
};

const PER_CELL: i32 = 3;

@vertex fn vsPebble(@builtin(vertex_index) vi: u32, @builtin(instance_index) n: u32) -> P {
  let level = i32(n) / (GRID * GRID * PER_CELL);
  let rest = i32(n) % (GRID * GRID * PER_CELL);
  let k = rest / (GRID * GRID);
  let inner = rest % (GRID * GRID);
  let j = inner / GRID;
  let i = inner % GRID - GRID / 2;
  let row = rows[level * GRID + j];
  let cell = R.cells[level];
  var h = ihash(R.rows[level] + j, row.col + i, level + 41 + 7 * k);
  let exists = rnd(&h);
  let jr = rnd(&h) - 0.5;
  let ja = rnd(&h) - 0.5;
  let hz = rnd(&h) - 0.5;
  let sz = rnd(&h);
  let tint = rnd(&h);
  let density = array<f32, 4>(1.6, 1.2, 0.8, 0.5);
  let centre = vec3f(row.dr + jr * cell, row.offset + (f32(i) + 0.5 + ja) * cell, hz * min(10.0 + cell * 0.08, 26.0) - R.et.w);
  let dist = length(centre);
  let reach = 34.0 * cell;
  let nearer = select(0.0, 20.0 * R.cells[max(level - 1, 0)], level > 0);
  var radius = cell * (0.016 + 0.05 * sz * sz);
  radius *= (1.0 - smoothstep(reach * 0.62, reach, dist)) * smoothstep(nearer * 0.6, nearer, dist);
  radius *= smoothstep(radius * 2.0, radius * 8.0, dist);
  radius *= select(0.0, 1.0, exists < 1.0 - exp(-row.tau * density[level])) * R.planet.w;
  var o: P;
  let world = (R.er.xyz * centre.x + R.et.xyz * centre.y + R.ez.xyz * centre.z) * R.ez.w;
  let clip = C.viewProj * vec4f(world, 1.0);
  if (radius <= 0.0 || clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let corner = vec2f(f32(vi & 1u), f32((vi >> 1u) & 1u)) * 2.0 - 1.0;
  let at = world + (C.right.xyz * corner.x + C.up.xyz * corner.y) * radius * R.ez.w;
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.offset = corner;
  o.world = world;
  let u = (R.er.w + centre.x - R.planet.y) / (R.planet.z - R.planet.y);
  let base = textureSampleLevel(texRing, samp, vec2f(u, 0.5), 2.0).rgb;
  o.albedo = mix(base, vec3f(0.82, 0.86, 0.92), 0.3) * (0.6 + 0.45 * tint);
  let depth = clamp(0.55 + (centre.z + R.et.w) * sign(R.sun.z) / 22.0, 0.0, 1.0);
  let p = vec3f(R.er.w + centre.x, centre.y, centre.z + R.et.w);
  let along = dot(p, R.sun.xyz);
  let shadow = select(1.0, smoothstep(R.planet.x * 0.985, R.planet.x * 1.005, length(p - R.sun.xyz * along)), along < 0.0);
  o.lit = shadow * (0.4 + 0.6 * depth);
  o.seed = tint * 91.0;
  return o;
}

@fragment fn fsPebble(in: P) -> @location(0) vec4f {
  // a slightly irregular outline
  let a = atan2(in.offset.y, in.offset.x);
  let edge = 0.82 + 0.1 * sin(a * 3.0 + in.seed) + 0.08 * sin(a * 5.0 + in.seed * 2.3);
  let q = in.offset / edge;
  let r2 = dot(q, q);
  if (r2 > 1.0) { discard; }
  let view = normalize(-in.world);
  let nrm = normalize(C.right.xyz * q.x + C.up.xyz * q.y + view * sqrt(1.0 - r2));
  let sun = R.er.xyz * R.sun.x + R.et.xyz * R.sun.y + R.ez.xyz * R.sun.z;
  let light = C.sunColor.rgb * R.sun.w * in.lit;
  let back = pow(max(dot(-view, sun), 0.0), 3.0);
  let color = in.albedo * (light * (max(dot(nrm, sun), 0.0) * 0.8 + 0.12 + back * 0.55) + 0.03);
  return vec4f(color, 1.0);
}
`;var nt=Math.PI/180,Yt=7200,$o=16e3,at=48,Ko=2600,Yo=3400,Rt=[1.6,9,48,230],Ee=72,Xt=669e5,wi=141e6,Qt=class{constructor(e,t,s){this.device=e;this.cameraBuf=t;this.sampler=s;let i=(r,o)=>e.createBuffer({size:r,usage:o|GPUBufferUsage.COPY_DST});this.beltUniform=i(48,GPUBufferUsage.UNIFORM),this.beltRocks=i(Yt*48,GPUBufferUsage.STORAGE),this.vents=i(xt.length*128,GPUBufferUsage.STORAGE),this.comaUniform=i(32,GPUBufferUsage.UNIFORM),this.ringUniform=i(112,GPUBufferUsage.UNIFORM),this.ringRows=i(this.rowData.byteLength,GPUBufferUsage.STORAGE);for(let r of[Ko,Yo])this.tails.push({uniform:i(32,GPUBufferUsage.UNIFORM),spine:i(at*16,GPUBufferUsage.STORAGE),data:new Float32Array(at*4),particles:r});this.fillBelt()}device;cameraBuf;sampler;beltPipe;plumePipe;tailPipe;comaPipe;chunkPipe;pebblePipe;beltUniform;beltRocks;vents;ventData=new Float32Array(xt.length*32);ventCount=0;tails=[];comaUniform;ringUniform;ringRows;rowData=new ArrayBuffer(Rt.length*Ee*16);tau=new Float32Array(4096);globals=new Map;beltBind;plumeBind;comaBind;chunkBind;pebbleBind;show={belt:!1,comet:!1,chunks:!1};cometDust=null;async init(e,t){let s=this.device,i={color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"zero",dstFactor:"one"}},r={color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},o={format:Ue,depthWriteEnabled:!1,depthCompare:"greater-equal"},n={format:Ue,depthWriteEnabled:!0,depthCompare:"greater"},a=(v,g,f,m="triangle-strip",y="vs",w="fs")=>{let b=s.createShaderModule({code:v});return s.createRenderPipelineAsync({layout:"auto",vertex:{module:b,entryPoint:y},fragment:{module:b,entryPoint:w,targets:[{format:Ge,blend:g}]},primitive:{topology:m,cullMode:"none"},depthStencil:f,multisample:{count:Ke}})};[this.beltPipe,this.plumePipe,this.tailPipe,this.comaPipe,this.chunkPipe,this.pebblePipe]=await Promise.all([a(Rr,r,o),a(Er,i,o),a(Ur,i,o),a(Or,i,o),a(xi,void 0,n,"triangle-list"),a(xi,void 0,n,"triangle-strip","vsPebble","fsPebble")]);let l=(v,g)=>s.createBindGroup({layout:v.getBindGroupLayout(1),entries:g.map((f,m)=>({binding:m,resource:f}))});this.beltBind=l(this.beltPipe,[{buffer:this.beltUniform},{buffer:this.beltRocks}]),this.plumeBind=l(this.plumePipe,[{buffer:this.vents}]),this.comaBind=l(this.comaPipe,[{buffer:this.comaUniform}]);for(let v of this.tails)v.bind=l(this.tailPipe,[{buffer:v.uniform},{buffer:v.spine}]);this.chunkBind=l(this.chunkPipe,[{buffer:this.ringUniform},{buffer:this.ringRows},e]),this.pebbleBind=l(this.pebblePipe,[{buffer:this.ringUniform},{buffer:this.ringRows},e]);let u=await createImageBitmap(await(await fetch(t)).blob(),{premultiplyAlpha:"none"}),h=new OffscreenCanvas(u.width,1).getContext("2d",{willReadFrequently:!0});h.drawImage(u,0,0,u.width,1,0,0,u.width,1);let p=h.getImageData(0,0,u.width,1).data;for(let v=0;v<4096;v++)this.tau[v]=p[Math.min(u.width-1,Math.floor(v*u.width/4096))*4+3]/255*3}global(e,t=!1){let s=this.globals.get(e);if(!s){let i=[{binding:0,resource:{buffer:this.cameraBuf}}];t&&i.push({binding:1,resource:this.sampler}),s=this.device.createBindGroup({layout:e.getBindGroupLayout(0),entries:i}),this.globals.set(e,s)}return s}fillBelt(){let e=new Float32Array(Yt*12),t=9127,s=()=>(t=Math.imul(t,1664525)+1013904223|0,(t>>>0)/4294967296),i=()=>Math.sqrt(-2*Math.log(Math.max(s(),1e-9)))*Math.cos(2*Math.PI*s()),r=[[2.065,.025],[2.502,.035],[2.825,.022],[2.958,.018],[3.279,.04]],o=Wt(0).get("jupiter"),n=Math.atan2(o.pos[1],o.pos[0]),a=F*198892e25;for(let l=0;l<Yt;l++){let u=l<6e3?0:l<6350?1:2,d=0,h=0,p=0,v=s()*2*Math.PI,g=s()*2*Math.PI,f=s()*2*Math.PI;if(u===0){for(;d=2.1+s()*1.22+i()*.04,!(d>2.05&&d<3.4&&!r.some(([k,M])=>Math.abs(d-k)<M*(.6+s()))););h=Math.min(.28,Math.abs(i())*.085),p=Math.abs(i())*6.5*nt}else if(u===1)d=3.97+i()*.02,h=.12+Math.abs(i())*.05,p=Math.abs(i())*5*nt;else{d=5.2+i()*.05,h=Math.abs(i())*.05,p=Math.abs(i())*11*nt;let k=l%2?1:-1;f=n+k*(60*nt)+i()*11*nt-v-g}let m=We(d*149597870700,0,p,v,g,0,a).pos,y=We(d*149597870700,0,p,v,g,Math.PI/2,a).pos,w=Math.sqrt(1-h*h),b=Math.sqrt(a/(d*149597870700)**3),B=s()**6;e.set([m[0],m[1],m[2],h,y[0]*w,y[1]*w,y[2]*w,0,f,b,.55+B*1.1,.2+s()*.35+B*.3],l*12)}this.device.queue.writeBuffer(this.beltRocks,0,e)}prepare(e){let t=new Map;for(let i of e.bodies)i.hidden||t.set(i.id,i);let s=e.sun?e.sun.dpos:[0,0,0];this.show.belt=e.belt&&!!e.sun&&e.wideFade>.01,this.show.belt&&this.device.queue.writeBuffer(this.beltUniform,0,new Float32Array([...e.camPos,e.time,yi.k,yi.r1,e.scale.proportional,e.wideFade,...s,0])),this.prepareVents(e,t),this.prepareComet(e,t.get("encke")),this.prepareRings(e,t.get("saturn"))}prepareVents(e,t){let s=0;for(let i of xt){let r=t.get(i.body);if(!r)continue;let o=x(r.dpos,e.camPos);if(r.drawn/Math.max(A(o),1)/e.pixelAngle<6)continue;let n=r.def.radius,a=i.lat*nt,l=i.lon*nt,u=[Math.cos(a)*Math.cos(l),Math.cos(a)*Math.sin(l),Math.sin(a)],d=$(r.orientation,u),h=G(_([0,0,1],u)),p=$(r.orientation,h),v=_(d,p),g=e.sun?G(x(e.sun.pos,r.pos)):G(P(o,-1)),f=i.brightness,m=P(d,-1),y=.998;if(i.sunlit){if(f*=Y(-.05,.55,L(d,g)),f<=0)continue;m=P(g,-1),y=.8}let w=z(o,P(d,r.drawn*y));this.ventData.set([w[0],w[1],w[2],r.drawn,d[0],d[1],d[2],i.speed/n,p[0],p[1],p[2],i.gravity/n,v[0],v[1],v[2],i.spread,i.color[0],i.color[1],i.color[2],i.size/n,o[0],o[1],o[2],f,g[0],g[1],g[2],e.time%2e5,m[0],m[1],m[2],i.jitter??.2],s*32),s++}this.ventCount=s,s&&this.device.queue.writeBuffer(this.vents,0,this.ventData,0,s*32)}prepareComet(e,t){this.show.comet=!1;let s=e.sun;if(!t||!s)return;let i=x(t.pos,s.pos),r=A(i),o=Y(3*149597870700,.6*149597870700,r);if(o<=.01)return;this.show.comet=!0;let n=G(i),a=x(t.dpos,e.camPos),l=A(a),u=g=>{let f=z(t.dpos,g),m=z(s.dpos,e.scale.mapPoint(z(i,g))),y=Y(Math.log(2e7),Math.log(2e9),Math.log(Math.max(A(g),1))),w=[f[0]+(m[0]-f[0])*y,f[1]+(m[1]-f[1])*y,f[2]+(m[2]-f[2])*y];return x(w,e.camPos)};if(!this.cometDust||Math.abs(this.cometDust.t-e.time)>86400*.05){let g=F*s.mass,f=We(...mi(e.time)).pos,m=[];for(let y=0;y<at;y++){let w=(y/(at-1))**1.3*34*86400,b=We(...mi(e.time-w)),B=A(b.pos),k=-g*.45*w*w/(2*B*B*B),M=[b.pos[0]+b.vel[0]*w+b.pos[0]*k,b.pos[1]+b.vel[1]*w+b.pos[1]*k,b.pos[2]+b.vel[2]*w+b.pos[2]*k];m.push(x(M,f))}this.cometDust={t:e.time,pts:m}}let h=[.42*149597870700*(.4+.6*o),0];for(let g=0;g<2;g++){let f=this.tails[g];for(let y=0;y<at;y++){let w=y/(at-1),b,B;g===0?(b=P(n,w*w*h[0]+w*15e7),B=4e6+w*w*h[0]*.022):(b=this.cometDust.pts[y],B=5e6+A(b)*.11);let k=u(b),M=u(z(b,P(e.camRight,B)));f.data.set([k[0],k[1],k[2],Math.max(A(x(M,k)),l*.0012*(1+w*4))],y*4)}this.device.queue.writeBuffer(f.spine,0,f.data.buffer);let m=g===0?[.3,.52,1,.2*o]:[1,.86,.66,.16*o];this.device.queue.writeBuffer(f.uniform,0,new Float32Array([...m,at,f.particles,g===0?.11:.025,e.realTime%1e3]))}let p=t.drawn*2.2+l*.0045,v=.07+.43*Y(Math.log(30),Math.log(3e3),Math.log(l/t.drawn));this.device.queue.writeBuffer(this.comaUniform,0,new Float32Array([a[0],a[1],a[2],p,.55,.85,.78,v*o]))}prepareRings(e,t){if(this.show.chunks=!1,!t)return;let s=Ae(t.orientation),i=P($(s,x(e.camPos,t.dpos)),1/t.factor),r=Math.hypot(i[0],i[1]),o=i[2];if(r<Xt-8e3||r>wi+8e3||Math.abs(o)>14e3)return;this.show.chunks=!0;let n=Math.atan2(i[1],i[0]),a=$(t.orientation,[Math.cos(n),Math.sin(n),0]),l=$(t.orientation,[-Math.sin(n),Math.cos(n),0]),u=$(t.orientation,[0,0,1]),d=e.sun?G(x(e.sun.pos,t.pos)):[0,0,1],h=[L(d,a),L(d,l),L(d,u)],p=F*t.mass,v=new Int32Array(this.rowData),g=new Float32Array(this.rowData),f=[0,0,0,0],m=Math.PI*2;for(let b=0;b<Rt.length;b++){let B=Rt[b],k=Math.floor(r/B)-Ee/2;f[b]=k;for(let M=0;M<Ee;M++){let S=(k+M+.5)*B,C=Math.sqrt(p/(S*S*S)),E=(n-C*e.time%m)%m;E<0&&(E+=m);let q=E*S,D=Math.floor(q/B),I=(S-Xt)/(wi-Xt),T=I>0&&I<1?this.tau[Math.floor(I*4095)]:0,N=(b*Ee+M)*4;v[N]=D,g[N+1]=D*B-q,g[N+2]=S-r,g[N+3]=T}}this.device.queue.writeBuffer(this.ringRows,0,this.rowData);let y=1.55*O((149597870700/(e.sun?A(x(e.sun.pos,t.pos)):149597870700))**.22,.55,1.5),w=new ArrayBuffer(112);new Float32Array(w,0,24).set([a[0],a[1],a[2],r,l[0],l[1],l[2],o,u[0],u[1],u[2],t.factor,h[0],h[1],h[2],y,t.def.radius,Xt,wi,Y(14e3,8e3,Math.abs(o)),...Rt]),new Int32Array(w,96,4).set(f),this.device.queue.writeBuffer(this.ringUniform,0,w)}drawOpaque(e){if(this.show.chunks){e.setPipeline(this.chunkPipe),e.setBindGroup(0,this.global(this.chunkPipe,!0)),e.setBindGroup(1,this.chunkBind);let t=3*Ee*Ee;e.draw(240,t,0,0),e.draw(60,Ee*Ee,0,t),e.setPipeline(this.pebblePipe),e.setBindGroup(0,this.global(this.pebblePipe,!0)),e.setBindGroup(1,this.pebbleBind),e.draw(4,Rt.length*Ee*Ee*3)}}drawTransparent(e){if(this.show.belt&&(e.setPipeline(this.beltPipe),e.setBindGroup(0,this.global(this.beltPipe)),e.setBindGroup(1,this.beltBind),e.draw(4,Yt)),this.ventCount&&(e.setPipeline(this.plumePipe),e.setBindGroup(0,this.global(this.plumePipe)),e.setBindGroup(1,this.plumeBind),e.draw(4,this.ventCount*$o)),this.show.comet){e.setPipeline(this.comaPipe),e.setBindGroup(0,this.global(this.comaPipe)),e.setBindGroup(1,this.comaBind),e.draw(4),e.setPipeline(this.tailPipe),e.setBindGroup(0,this.global(this.tailPipe));for(let t of this.tails)e.setBindGroup(1,t.bind),e.draw(4,t.particles)}}};var ze=16,Et=4e4,ae={glow:0,rock:1,shell:2,scorch:3,ripple:4,ember:5,haze:6},Zt=class{rocks=new Float32Array(Et*ze);soft=new Float32Array(Et*ze);shells=new Float32Array(16*ze);rockCount=0;softCount=0;shellCount=0;clear(){this.rockCount=this.softCount=this.shellCount=0}add(e,t,s,i,r,o,n,a,l,u=0,d=0,h){let p=this.soft,v=this.softCount;if(e===ae.rock?(p=this.rocks,v=this.rockCount):e===ae.shell&&(p=this.shells,v=this.shellCount),v*ze>=p.length)return;let g=v*ze;p[g]=t,p[g+1]=s,p[g+2]=i,p[g+3]=r,p[g+4]=o,p[g+5]=n,p[g+6]=a,p[g+7]=l,p[g+8]=e,p[g+9]=d,p[g+10]=u,p[g+11]=0,p[g+12]=h?.[0]??0,p[g+13]=h?.[1]??0,p[g+14]=h?.[2]??1,p[g+15]=h?.[3]??0,e===ae.rock?this.rockCount++:e===ae.shell?this.shellCount++:this.softCount++}},Xo=ie+`
struct Sprite { p: vec4f, c: vec4f, e: vec4f, n: vec4f }
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<storage, read> sprites: array<Sprite>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) at: vec3f,
  @location(1) uv: vec2f,
  @location(2) @interpolate(flat) i: u32,
  @location(3) @interpolate(flat) radius: f32,
};

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let s = sprites[ii];
  let kind = u32(s.e.x);
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  var o: V;
  o.i = ii;
  o.uv = corner;
  if (kind == 2u) {
    // a shell covers the whole view, so the camera can be inside it
    o.pos = vec4f(corner, 0.5, 1.0);
    o.at = C.fwd.xyz + C.right.xyz * corner.x * C.right.w + C.up.xyz * corner.y * C.up.w;
    o.radius = s.p.w;
    return o;
  }
  let centre = s.p.xyz;
  let radius = max(s.p.w, length(centre) * C.misc.z * s.e.z);
  var right = C.right.xyz;
  var up = C.up.xyz;
  if (kind == 3u || kind == 5u) {
    let n = normalize(s.n.xyz);
    let a = select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 0.0, 1.0), abs(n.z) < 0.9);
    right = normalize(cross(a, n));
    up = cross(n, right);
  }
  // lumpy rocks reach past their nominal radius
  let at = centre + (right * corner.x + up * corner.y) * radius * select(1.15, 1.34, kind == 1u);
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.at = at;
  o.radius = radius;
  return o;
}

struct Solid { @location(0) colour: vec4f, @builtin(frag_depth) depth: f32 };

@fragment fn fsRock(in: V) -> Solid {
  let s = sprites[in.i];
  let ray = normalize(in.at);
  let b = dot(ray, s.p.xyz);
  // a broken outline: the radius depends on which way round the rock the ray passes
  let off = ray * b - s.p.xyz;
  let side = off / max(length(off), 1e-6 * in.radius);
  let lump = noise3(side * 1.9 + vec3f(s.e.y * 13.0)) * 0.5 + noise3(side * 4.3 + vec3f(s.e.y * 7.0)) * 0.22;
  let reach = in.radius * (0.66 + 0.9 * lump);
  let h = reach * reach - dot(off, off);
  if (h < 0.0) { discard; }
  let hit = ray * (b - sqrt(h));
  var n = (hit - s.p.xyz) / reach;
  // lumpy and faceted, not billiard smooth
  let q = n * 2.6 + vec3f(s.e.y * 17.0);
  let k = noise3(q) * 0.65 + noise3(q * 2.7) * 0.35;
  n = normalize(n + (vec3f(noise3(q * 1.6 + 3.1), noise3(q * 1.6 + 9.4), noise3(q * 1.6 + 5.7)) - 0.5) * 1.5);
  var colour = s.c.rgb * (0.5 + 1.0 * k);
  if (C.glow.w > 0.5) {
    colour *= C.sunColor.rgb * (max(dot(n, normalize(C.sun.xyz - hit)), 0.0) * 1.3 + 0.06);
  } else {
    colour *= 0.35 * (0.45 + 0.55 * max(dot(n, -ray), 0.0));
  }
  // strength below one: lit from the viewer as well, for things still being made
  if (s.c.a < 1.0) { colour += s.c.rgb * (1.0 - s.c.a) * (0.2 + 0.8 * max(dot(n, -ray), 0.0)) * (0.5 + k); }
  // strength above one: freshly torn, still glowing
  if (s.c.a > 1.0) { colour += heatColor(900.0 + (s.c.a - 1.0) * 1400.0) * 0.5; }
  var o: Solid;
  o.colour = vec4f(colour, 1.0);
  let clip = C.viewProj * vec4f(hit, 1.0);
  o.depth = clip.z / clip.w;
  return o;
}

@fragment fn fsSoft(in: V) -> @location(0) vec4f {
  let s = sprites[in.i];
  let kind = u32(s.e.x);
  let r = length(in.uv) * 1.15;
  if (kind == 3u) {
    let n = noise3(vec3f(in.uv * 3.0, s.e.y * 11.0));
    let a = s.c.a * (1.0 - smoothstep(0.35, 0.85 + 0.3 * n, r));
    return vec4f(s.c.rgb * a, a);
  }
  if (kind == 4u) {
    let band = exp(-pow((r - 0.86) / 0.06, 2.0));
    return vec4f(s.c.rgb * s.c.a * band, 0.0);
  }
  if (kind == 6u) {
    let a = s.c.a * (1.0 - smoothstep(0.45, 1.1, r));
    var lit = 0.3;
    if (C.glow.w > 0.5) {
      // sunlight raking the sheet of ice, and the planet's shadow on it
      let mu0 = abs(dot(normalize(s.n.xyz), normalize(C.sun.xyz - s.p.xyz)));
      lit = (0.18 + 1.25 * mu0 / (mu0 + 0.3)) * s.n.w;
    }
    return vec4f(s.c.rgb * C.sunColor.rgb * lit * a, a);
  }
  var a = exp(-4.2 * r * r) - 0.012;
  if (kind == 5u) {
    let n = noise3(vec3f(in.uv * 4.0, s.e.y * 7.0));
    a = (1.0 - smoothstep(0.1, 0.55 + 0.5 * n, r)) * (0.55 + 0.9 * n);
  }
  return vec4f(s.c.rgb * s.c.a * max(a, 0.0), 0.0);
}

// Length of a view ray inside the sphere of this radius, ahead of the camera.
fn through(d: vec3f, c: vec3f, R: f32) -> vec2f {
  let b = dot(d, c);
  let h = b * b - dot(c, c) + R * R;
  if (h <= 0.0) { return vec2f(0.0); }
  let q = sqrt(h);
  return vec2f(max(b - q, 0.0), max(b + q, 0.0));
}

@fragment fn fsShell(in: V) -> @location(0) vec4f {
  let s = sprites[in.i];
  let d = normalize(in.at);
  let R = in.radius;
  let thick = s.e.y;
  let outer = through(d, s.p.xyz, R);
  let inner = through(d, s.p.xyz, R * (1.0 - thick));
  let path = (outer.y - outer.x) - (inner.y - inner.x);
  if (path <= 0.0) { discard; }
  let mid = d * (outer.x + 0.04 * R);
  let n = normalize(mid - s.p.xyz);
  let f = fbm3(n * 7.0, 4) * 1.6 + fbm3(n * 23.0 + 5.0, 3) * 0.7;
  let edge = path / (R * 2.0 * sqrt(1.0 - (1.0 - thick) * (1.0 - thick)));
  let v = s.c.a * pow(clamp(edge, 0.0, 1.0), 1.6) * f * f;
  return vec4f(s.c.rgb * v, 0.0);
}
`,Jt=class{constructor(e,t){this.device=e;this.cameraBuf=t;this.buffer=e.createBuffer({size:Et*ze*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"sprites"})}device;cameraBuf;pipes;buffer;binds=new Map;counts={rock:0,soft:0,shell:0};async init(){let e=this.device,t=e.createShaderModule({code:Xo,label:"sprites"}),s=await t.getCompilationInfo();for(let l of s.messages)if(l.type==="error")throw new Error(`sprites: ${l.lineNum}:${l.linePos} ${l.message}`);let i={color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},r=(l,u,d,h)=>e.createRenderPipelineAsync({layout:"auto",vertex:{module:t,entryPoint:"vs"},fragment:{module:t,entryPoint:l,targets:[{format:Ge,blend:u}]},primitive:{topology:"triangle-strip"},depthStencil:{format:Ue,depthWriteEnabled:d,depthCompare:h},multisample:{count:Ke}}),[o,n,a]=await Promise.all([r("fsRock",void 0,!0,"greater"),r("fsSoft",i,!1,"greater-equal"),r("fsShell",i,!1,"always")]);this.pipes={rock:o,soft:n,shell:a}}upload(e){let t=this.device.queue,s=e.rockCount,i=Math.min(e.softCount,Et-s),r=Math.min(e.shellCount,Et-s-i);this.counts={rock:s,soft:i,shell:r},s&&t.writeBuffer(this.buffer,0,e.rocks,0,s*ze),i&&t.writeBuffer(this.buffer,s*ze*4,e.soft,0,i*ze),r&&t.writeBuffer(this.buffer,(s+i)*ze*4,e.shells,0,r*ze)}bind(e){let t=this.binds.get(e);if(!t){let s=this.device;t=[s.createBindGroup({layout:e.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.cameraBuf}}]}),s.createBindGroup({layout:e.getBindGroupLayout(1),entries:[{binding:0,resource:{buffer:this.buffer}}]})],this.binds.set(e,t)}return t}draw(e,t,s,i){if(!i)return;let[r,o]=this.bind(t);e.setPipeline(t),e.setBindGroup(0,r),e.setBindGroup(1,o),e.draw(4,i,0,s)}drawOpaque(e){this.draw(e,this.pipes.rock,0,this.counts.rock)}drawTransparent(e){this.draw(e,this.pipes.soft,this.counts.rock,this.counts.soft),this.draw(e,this.pipes.shell,this.counts.rock+this.counts.soft,this.counts.shell)}};var ve=8,es=44,ts=class{constructor(e,t,s){this.pos=e;this.cell=s;this.n=Math.ceil(2.6/s)+2,this.heads=new Int32Array(this.n**3).fill(-1),this.next=new Int32Array(e.length/3).fill(-1);for(let i of t){let r=this.index(this.coord(e[i*3]),this.coord(e[i*3+1]),this.coord(e[i*3+2]));this.next[i]=this.heads[r],this.heads[r]=i}}pos;cell;heads;next;n;coord(e){return Math.min(this.n-1,Math.max(0,Math.floor((e+1.3)/this.cell)))}index(e,t,s){return e+this.n*(t+this.n*s)}nearest(e,t,s,i,r,o,n){let a=0,l=this.coord(e),u=this.coord(t),d=this.coord(s),h=(p,v)=>{if(a===i&&v>=n[i-1])return;let g=a===i?i-1:a;for(;g>0&&n[g-1]>v;)n[g]=n[g-1],o[g]=o[g-1],g--;n[g]=v,o[g]=p,a<i&&a++};for(let p=1;p<=this.n;p++){for(let v=-p;v<=p;v++)for(let g=-p;g<=p;g++)for(let f=-p;f<=p;f++){if(p>1&&Math.max(Math.abs(f),Math.abs(g),Math.abs(v))<p)continue;let m=l+f,y=u+g,w=d+v;if(!(m<0||y<0||w<0||m>=this.n||y>=this.n||w>=this.n))for(let b=this.heads[this.index(m,y,w)];b>=0;b=this.next[b]){if(b===r)continue;let B=this.pos[b*3]-e,k=this.pos[b*3+1]-t,M=this.pos[b*3+2]-s;h(b,B*B+k*k+M*M)}}if(a===i&&Math.sqrt(n[i-1])<=p*this.cell)break}return a}};function Qo(c){return c>=16e3?128:c>=5e3?96:64}var Lr=new Map;function qr(c){let e=c.count,t=c.pos,s=c.spacing,i=new Uint8Array(e),r=[],o=[];for(let k=0;k<e;k++)o.push(k),Math.hypot(t[k*3],t[k*3+1],t[k*3+2])>1-1.35*s&&(i[k]=1,r.push(k));let n=new ts(t,o,s*1.3),a=new Uint32Array(e*ve),l=new Int32Array(ve),u=new Float64Array(ve);for(let k=0;k<e;k++){let M=n.nearest(t[k*3],t[k*3+1],t[k*3+2],ve,k,l,u);for(let S=0;S<ve;S++)a[k*ve+S]=l[Math.min(S,M-1)]}let d=Qo(e),h=Lr.get(d);h||(h=ai(d),Lr.set(d,h));let p=h.verts.length/3,v=new ArrayBuffer(p*es),g=new Float32Array(v),f=new Uint32Array(v),m=new ts(t,r,s*1.6),y=new Int32Array(4),w=new Float64Array(4),b=1-.45*s,B=(.75*s)**2;for(let k=0;k<p;k++){let M=h.verts[k*3],S=h.verts[k*3+1],C=h.verts[k*3+2],E=m.nearest(M*b,S*b,C*b,4,-1,y,w),q=0,D=[0,0,0,0];for(let T=0;T<4;T++)D[T]=T<E?Math.exp(-(w[T]-w[0])/B):0,q+=D[T];let I=k*es/4;g[I]=M,g[I+1]=S,g[I+2]=C;for(let T=0;T<4;T++)f[I+3+T]=y[Math.min(T,E-1)],g[I+7+T]=D[T]/q}return{neighbours:a,surface:i,mesh:{vertices:v,indices:h.idx}}}var te={attract:1,repel:2,heat:3,cool:4,laser:5,spin:6,impulse:7,annihilate:8,cut:9,shell:10,grab:11,rebase:12,join:13,twirl:14},ss=`
const TABLE: u32 = 262144u;
const TMASK: u32 = 262143u;
const GROUP: u32 = 32u;
const SUPER: u32 = 8u;
const ETA: f32 = 1.05;

struct Params {
  count: u32,
  dt: f32,
  invCell: f32,
  G: f32,
  gDial: f32,
  cellCap: u32,             // most particles examined in one cell
  nFields: u32,
  damping: f32,
  massUnit: f32,
  superOffset: u32,
  cooling: f32,
  maxGroups: u32,
}

struct Material {
  b0: f32,
  rho0: f32,
  n: f32,
  gamma: f32,
  uMelt: f32,
  uVap: f32,
  pad0: f32,
  pad1: f32,
}

struct Frame {
  head: vec4u,              // x: number of attractors
  att: array<vec4f, 16>,
}

struct Field {
  pos: vec4f,               // xyz (frame-local), radius
  dir: vec4f,               // xyz, strength
  kind: u32,
  frame: u32,
  extra: f32,
  extra2: f32,
}

fn part1by2(v: u32) -> u32 {
  var x = v & 63u;
  x = (x | (x << 8u)) & 0x0300F00Fu;
  x = (x | (x << 4u)) & 0x030C30C3u;
  x = (x | (x << 2u)) & 0x09249249u;
  return x;
}
fn keyOfCell(c: vec3i, frame: u32) -> u32 {
  let u = vec3u(c & vec3i(63));
  let m = part1by2(u.x) | (part1by2(u.y) << 1u) | (part1by2(u.z) << 2u);
  return (m ^ (frame * 0x9000u)) & TMASK;
}
fn frameOf(info: u32) -> u32 { return (info >> 16u) & 3u; }
fn matOf(info: u32) -> u32 { return info & 255u; }
fn hOfVolume(v0: f32) -> f32 { return ETA * pow(v0, 0.33333333); }
fn kernelW(r: f32, h: f32) -> f32 {
  let q = r / h;
  let s = 0.31830989 / (h * h * h);
  if (q < 1.0) { return s * (1.0 - q * q * (1.5 - 0.75 * q)); }
  if (q < 2.0) { let t = 2.0 - q; return s * 0.25 * t * t * t; }
  return 0.0;
}
fn kernelDW(r: f32, h: f32) -> f32 {
  let q = r / h;
  let s = 0.31830989 / (h * h * h * h);
  if (q < 1.0) { return s * q * (-3.0 + 2.25 * q); }
  if (q < 2.0) { let t = 2.0 - q; return -s * 0.75 * t * t; }
  return 0.0;
}
`,Ir=ss+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> posm: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> velu: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> info: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> sVel: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sAux: array<vec4u>;
@group(0) @binding(8) var<storage, read_write> cellCount: array<atomic<u32>>;
@group(0) @binding(9) var<storage, read_write> cellKey: array<u32>;
@group(0) @binding(17) var<storage, read_write> blockSum: array<u32>;

@compute @workgroup_size(64)
fn countKeys(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count) { return; }
  let p = posm[i];
  if (p.w <= 0.0 || (info[i].x & 16777216u) != 0u) { cellKey[i] = 0xffffffffu; return; }
  let k = keyOfCell(vec3i(floor(p.xyz * P.invCell)), frameOf(info[i].x));
  cellKey[i] = k;
  atomicAdd(&cellCount[k], 1u);
}

var<workgroup> scratch: array<u32, 256>;

// Inclusive prefix sum of one block of 256 cell counts.
@compute @workgroup_size(256)
fn scanCells(@builtin(local_invocation_index) li: u32, @builtin(workgroup_id) wg: vec3u) {
  let base = wg.x * 256u;
  scratch[li] = atomicLoad(&cellCount[base + li]);
  workgroupBarrier();
  if (li == 0u) {
    var s = 0u;
    for (var i = 0u; i < 256u; i++) { s += scratch[i]; scratch[i] = s; }
    blockSum[wg.x] = s;
  }
  workgroupBarrier();
  atomicStore(&cellCount[base + li], scratch[li]);
}

// Second level over the 1024 block totals, third level over 4 totals.
@compute @workgroup_size(256)
fn scanBlocks(@builtin(local_invocation_index) li: u32, @builtin(workgroup_id) wg: vec3u) {
  let base = wg.x * 256u;
  scratch[li] = blockSum[base + li];
  workgroupBarrier();
  if (li == 0u) {
    var s = 0u;
    for (var i = 0u; i < 256u; i++) { s += scratch[i]; scratch[i] = s; }
    blockSum[1024u + wg.x] = s;
  }
  workgroupBarrier();
  blockSum[base + li] = scratch[li];
}

@compute @workgroup_size(1)
fn scanTop() {
  var s = 0u;
  for (var i = 0u; i < 4u; i++) { s += blockSum[1024u + i]; blockSum[1024u + i] = s; }
}

@compute @workgroup_size(256)
fn addBlocks(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= 1024u) { return; }
  let b = i / 256u;
  if (b > 0u) { blockSum[i] += blockSum[1024u + b - 1u]; }
}

@compute @workgroup_size(256)
fn addCells(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= TABLE) { return; }
  let b = i / 256u;
  var add = 0u;
  if (b > 0u) { add = blockSum[b - 1u]; }
  let old = atomicAdd(&cellCount[i], add);
  if (i == TABLE - 1u) { atomicStore(&cellCount[TABLE], old + add); }
}

@compute @workgroup_size(64)
fn scatter(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count) { return; }
  let k = cellKey[i];
  if (k == 0xffffffffu) { return; }
  let dst = atomicSub(&cellCount[k], 1u) - 1u;
  let p = posm[i];
  let f = info[i];
  sPos[dst] = vec4f(p.xyz, hOfVolume(bitcast<f32>(f.z)));
  sVel[dst] = velu[i];
  sAux[dst] = vec4u(i, f.x, f.z, bitcast<u32>(p.w));
}
`,Dr=ss+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> posm: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> velu: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> info: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> sVel: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sAux: array<vec4u>;
@group(0) @binding(7) var<storage, read_write> thermo: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> cellCount: array<atomic<u32>>;
@group(0) @binding(11) var<storage, read_write> grav: array<vec4f>;
@group(0) @binding(13) var<storage, read> materials: array<Material>;
@group(0) @binding(14) var<uniform> frames: array<Frame, 4>;
@group(0) @binding(15) var<storage, read_write> stats: array<atomic<u32>>;
@group(0) @binding(16) var<uniform> fields: array<Field, 16>;
@group(0) @binding(18) var<storage, read_write> dens: array<vec4f>; // compression, surface normal

fn liveCount() -> u32 { return atomicLoad(&cellCount[TABLE]); }

@compute @workgroup_size(64)
fn density(@builtin(global_invocation_id) gid: vec3u) {
  let s = gid.x;
  if (s >= liveCount()) { return; }
  let pi = sPos[s];
  let vi = sVel[s];
  let ai = sAux[s];
  let hi = pi.w;
  let fi = frameOf(ai.y);
  let cell = vec3i(floor(pi.xyz * P.invCell));
  var comp = bitcast<f32>(ai.z) * kernelW(0.0, hi);
  var div = 0.0;
  var curl = vec3f(0.0);
  var colour = vec3f(0.0);
  for (var dz = -1; dz <= 1; dz++) {
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        let k = keyOfCell(cell + vec3i(dx, dy, dz), fi);
        let a = atomicLoad(&cellCount[k]);
        // the cap bounds the cost where streams pile up
        let b = min(atomicLoad(&cellCount[k + 1u]), a + P.cellCap);
        for (var j = a; j < b; j++) {
          if (j == s) { continue; }
          let pj = sPos[j];
          let d = pi.xyz - pj.xyz;
          let r2 = dot(d, d);
          let h = 0.5 * (hi + pj.w);
          if (r2 >= 4.0 * h * h) { continue; }
          let aj = sAux[j];
          if (frameOf(aj.y) != fi) { continue; }
          let r = sqrt(r2);
          let vj0 = bitcast<f32>(aj.z);
          comp += vj0 * kernelW(r, h);
          if (r > 0.0) {
            let grad = d * (kernelDW(r, h) / r);
            colour += vj0 * grad;
            let dv = vi.xyz - sVel[j].xyz;
            div -= vj0 * dot(dv, grad);
            curl += vj0 * cross(dv, grad);
          }
        }
      }
    }
  }
  let m = materials[matOf(ai.y)];
  let u = max(vi.w, 0.0);
  let c = comp;
  var cold = 0.0;
  if (c > 1.0) { cold = m.b0 / m.n * (pow(c, m.n) - 1.0); }
  let thermal = m.gamma * m.rho0 * c * u;
  let p = cold + thermal;
  let cs2 = m.b0 / m.rho0 * pow(max(c, 1.0), m.n - 1.0) + m.gamma * (m.gamma + 1.0) * u;
  let cs = sqrt(cs2);
  let adiv = abs(div / max(c, 0.2));
  let acurl = length(curl / max(c, 0.2));
  let balsara = adiv / (adiv + acurl + 1e-4 * cs / hi + 1e-12);
  thermo[s] = vec4f(c, p / max(c * c, 0.04), cs, balsara);
  // outward surface normal, about 1 in length on the surface and 0 deep inside
  dens[ai.x] = vec4f(c, -colour * hi);
}

fn attractorAccel(x: vec3f, f: u32) -> vec3f {
  var a = vec3f(0.0);
  let n = frames[f].head.x;
  for (var k = 0u; k < n; k++) {
    let pr = frames[f].att[k * 2u];
    let gk = frames[f].att[k * 2u + 1u];
    let d = pr.xyz - x;
    let r = max(length(d), pr.w * 0.5);
    a += d * (gk.x / (r * r * r));
    // subtract what the frame origin itself feels (the frame is in free fall)
    let r0 = max(length(pr.xyz), pr.w * 0.5);
    a -= pr.xyz * (gk.x / (r0 * r0 * r0));
  }
  return a;
}

@compute @workgroup_size(64)
fn force(@builtin(global_invocation_id) gid: vec3u) {
  let s = gid.x;
  if (s >= liveCount()) { return; }
  let pi = sPos[s];
  let vi = sVel[s];
  let ai = sAux[s];
  let ti = thermo[s];
  let idx = ai.x;
  let hi = pi.w;
  let v0i = bitcast<f32>(ai.z);
  let mi = bitcast<f32>(ai.w);
  let mat = materials[matOf(ai.y)];
  let rhoi = mat.rho0 * ti.x;
  var acc = vec3f(0.0);
  var du = 0.0;
  var vsig = ti.z * 1.6;
  var smoothing = vec3f(0.0);
  // a fresh grid search keeps every pair symmetric, so momentum is conserved
  let fi = frameOf(ai.y);
  let cell = vec3i(floor(pi.xyz * P.invCell));
  for (var cz = -1; cz <= 1; cz++) {
  for (var cy = -1; cy <= 1; cy++) {
  for (var cx = -1; cx <= 1; cx++) {
  let key = keyOfCell(cell + vec3i(cx, cy, cz), fi);
  let first = atomicLoad(&cellCount[key]);
  let last = min(atomicLoad(&cellCount[key + 1u]), first + P.cellCap);
  for (var j = first; j < last; j++) {
    if (j == s) { continue; }
    let pj = sPos[j];
    let d = pi.xyz - pj.xyz;
    let r2 = dot(d, d);
    let h = 0.5 * (hi + pj.w);
    if (r2 >= 4.0 * h * h || r2 <= 0.0) { continue; }
    let aj = sAux[j];
    if (frameOf(aj.y) != fi) { continue; }
    let r = sqrt(r2);
    let tj = thermo[j];
    let grad = d * (kernelDW(r, h) / r);
    let v0j = bitcast<f32>(aj.z);
    let mj = bitcast<f32>(aj.w);
    let dv = vi.xyz - sVel[j].xyz;
    let vdg = dot(dv, grad);
    // grouped so no intermediate product leaves float32 range (volumes reach 1e18 m^3)
    let pv = v0j * (ti.y + tj.y);
    acc -= grad * (pv * (v0i / mi));
    du += (ti.y * (v0i / mi)) * (v0j * vdg);
    // short-range anti-clumping push when particles get closer than their spacing
    let share = 2.0 * mj / (mi + mj);
    let near = 1.0 - r / (0.72 * h);
    if (near > 0.0) {
      let matj = materials[matOf(aj.y)];
      let stiff = 0.5 * (mat.b0 / mat.rho0 + matj.b0 / matj.rho0);
      acc += d * (stiff * near * near / (r * h) * 0.6 * share);
    }
    let vr = dot(dv, d);
    let rhoj = materials[matOf(aj.y)].rho0 * tj.x;
    let rhoBar = 0.5 * (rhoi + rhoj);
    smoothing -= dv * (min(v0i, v0j) * kernelW(r, h) * share);
    if (vr < 0.0) {
      let mu = h * vr / (r2 + 0.01 * h * h);
      let cbar = 0.5 * (ti.z + tj.z);
      let limiter = max(0.5 * (ti.w + tj.w), 0.15);
      let piij = (-1.0 * cbar * mu + 2.0 * mu * mu) / rhoBar * limiter;
      acc -= grad * (mj * piij);
      du += 0.5 * mj * piij * vdg;
      vsig = max(vsig, ti.z + tj.z - 3.0 * vr / r);
    }
  }
  }}}
  atomicMax(&stats[0], u32(min(vsig, 4.0e9)));

  let x = pi.xyz;
  let f = frameOf(ai.y);
  var u = max(vi.w, 0.0);
  let loose = max(smoothstep(0.15, 0.6, u / max(mat.uMelt, 1.0)), 1.0 - smoothstep(0.55, 0.85, ti.x));
  let mo = 3u + f * 4u;
  let units = f32(max(atomicLoad(&stats[mo + 3u]), 1u));
  let drift = vec3f(
    f32(bitcast<i32>(atomicLoad(&stats[mo]))),
    f32(bitcast<i32>(atomicLoad(&stats[mo + 1u]))),
    f32(bitcast<i32>(atomicLoad(&stats[mo + 2u])))) / (units * 10.0);
  acc += (grav[idx].xyz - drift) * mix(1.0, P.gDial, loose);
  acc += attractorAccel(x, f);

  var v = vi.xyz;
  var dead = false;
  for (var k = 0u; k < P.nFields; k++) {
    let fl = fields[k];
    if (fl.frame != f) { continue; }
    let rel = x - fl.pos.xyz;
    let dl = length(rel);
    let radius = fl.pos.w;
    switch fl.kind {
      case 1u, 2u: { // attract / repel (tractor beam)
        if (dl < radius) {
          let w = 1.0 - smoothstep(0.35, 1.0, dl / radius);
          let dir = select(1.0, -1.0, fl.kind == 1u) * rel / max(dl, 1.0);
          acc += dir * fl.dir.w * w;
          v *= 1.0 - 0.02 * w;
        }
      }
      case 3u: { if (dl < radius) { u += fl.dir.w * P.dt * (1.0 - smoothstep(0.5, 1.0, dl / radius)); } }
      case 4u: { if (dl < radius) { u = max(0.0, u - fl.dir.w * P.dt * (1.0 - smoothstep(0.5, 1.0, dl / radius))); } }
      case 5u: { // laser: a beam from pos along dir
        let t = dot(rel, fl.dir.xyz);
        let lateral = rel - fl.dir.xyz * t;
        let q = length(lateral);
        // only the first stretch of matter the beam reaches is strongly heated
        if (q < radius && t > 0.0 && t < fl.extra) {
          let w = 1.0 - smoothstep(0.3, 1.0, q / radius);
          u += fl.dir.w * P.dt * w;
          if (u > mat.uMelt) {
            let outward = lateral / max(q, 1.0);
            acc += (outward * 0.6 - fl.dir.xyz) * fl.extra2 * w * min(u / mat.uVap, 1.5);
          }
        }
      }
      case 6u: { // spin up around axis dir through pos
        if (dl < radius) { acc += cross(fl.dir.xyz, rel) * fl.dir.w; }
      }
      case 9u: { // cut slab (continuous while the cut is being made)
        let sd = dot(rel, fl.dir.xyz);
        if (abs(sd) < radius && dl < fl.extra) {
          u += fl.dir.w * P.dt;
          v += fl.dir.xyz * sign(sd + 0.001) * fl.extra2 * P.dt;
        }
      }
      case 10u: { // supernova shell
        let inner = radius - fl.extra;
        if (dl < radius && dl > inner) {
          let w = (dl - inner) / fl.extra;
          let dir = rel / max(dl, 1.0);
          acc += dir * fl.dir.w * w;
          u += fl.extra2 * P.dt * w;
        }
      }
      case 11u: { // grab: matter near the cursor follows it
        if (dl < radius) {
          let w = 1.0 - smoothstep(0.4, 1.0, dl / radius);
          v = mix(v, fl.dir.xyz, clamp(w * fl.dir.w * P.dt, 0.0, 1.0));
        }
      }
      default: {}
    }
  }

  // XSPH smoothing keeps quiet matter from buzzing
  v += smoothing * 0.04;
  v += acc * P.dt;
  v *= P.damping;
  var xn = x + v * P.dt;
  u = max(0.0, u + du * P.dt);
  // radiative cooling of exposed matter, much faster when hotter
  let exposed = 1.0 - smoothstep(0.62, 0.95, ti.x);
  if (exposed > 0.0 && P.cooling > 0.0) {
    let r = u / 3.0e6;
    let loss = 200.0 * pow(r, 2.3) * exposed * P.cooling * P.dt;
    u = max(0.0, u - min(loss, u * 0.2));
  }

  // absorption by solid bodies and black holes that are not particles
  let na = frames[f].head.x;
  for (var k = 0u; k < na; k++) {
    let pr = frames[f].att[k * 2u];
    let gk = frames[f].att[k * 2u + 1u];
    if (gk.y > 1.5) { continue; }
    let rel = xn - pr.xyz;
    if (dot(rel, rel) < pr.w * pr.w) {
      let base = 24u + (f * 8u + k) * 8u;
      let units = max(1u, u32(mi / P.massUnit));
      atomicAdd(&stats[base], units);
      let mom = v * (f32(units) / 100.0);
      atomicAdd(&stats[base + 1u], bitcast<u32>(i32(mom.x)));
      atomicAdd(&stats[base + 2u], bitcast<u32>(i32(mom.y)));
      atomicAdd(&stats[base + 3u], bitcast<u32>(i32(mom.z)));
      let dir = normalize(rel) * f32(units);
      atomicAdd(&stats[base + 4u], bitcast<u32>(i32(dir.x)));
      atomicAdd(&stats[base + 5u], bitcast<u32>(i32(dir.y)));
      atomicAdd(&stats[base + 6u], bitcast<u32>(i32(dir.z)));
      dead = true;
    }
  }

  let speed = length(v);
  if (speed > 3.0e6) { v *= 3.0e6 / speed; }
  posm[idx] = vec4f(xn, select(mi, 0.0, dead));
  velu[idx] = vec4f(v, u);
}

// One-shot fields: blasts, annihilation, cut pushes and frame re-basing.
@compute @workgroup_size(64)
fn impulse(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count) { return; }
  var p = posm[i];
  if (p.w <= 0.0 || (info[i].x & 16777216u) != 0u) { return; }
  var vu = velu[i];
  let f = frameOf(info[i].x);
  for (var k = 0u; k < P.nFields; k++) {
    let fl = fields[k];
    if (fl.frame != f) { continue; }
    let rel = p.xyz - fl.pos.xyz;
    let dl = length(rel);
    switch fl.kind {
      case 7u: { // explosion
        if (dl < fl.pos.w) {
          let w = 1.0 - dl / fl.pos.w;
          vu = vec4f(vu.xyz + rel / max(dl, 1.0) * fl.dir.w * sqrt(w), vu.w + fl.extra * w);
        }
      }
      case 8u: { // annihilation
        if (dl < fl.pos.w) {
          atomicAdd(&stats[2], max(1u, u32(p.w / P.massUnit)));
          p.w = 0.0;
        } else if (dl < fl.pos.w * 1.7) {
          let w = 1.0 - (dl / fl.pos.w - 1.0) / 0.7;
          vu = vec4f(vu.xyz + rel / dl * fl.dir.w * w, vu.w + fl.extra * w);
        }
      }
      case 9u: { // slice: push the two halves apart and char the faces
        let sd = dot(rel, fl.dir.xyz);
        if (dl < fl.extra) {
          let side = sign(sd + 0.001);
          vu = vec4f(vu.xyz + fl.dir.xyz * side * fl.dir.w, vu.w);
          if (abs(sd) < fl.pos.w) {
            vu.w += fl.extra2;
          }
        }
      }
      case 12u: { // re-base the frame origin
        p = vec4f(p.xyz - fl.pos.xyz, p.w);
        vu = vec4f(vu.xyz - fl.dir.xyz, vu.w);
      }
      case 14u: { // add rotation about an axis through pos
        if (dl < fl.pos.w) { vu = vec4f(vu.xyz + cross(fl.dir.xyz, rel), vu.w); }
      }
      case 13u: { // join another frame
        p = vec4f(p.xyz - fl.pos.xyz, p.w);
        vu = vec4f(vu.xyz - fl.dir.xyz, vu.w);
        info[i].x = (info[i].x & ~0x30000u) | (u32(fl.extra) << 16u);
      }
      default: {}
    }
  }
  posm[i] = p;
  velu[i] = vu;
}
`,_r=ss+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(4) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sAux: array<vec4u>;
@group(0) @binding(8) var<storage, read_write> cellCount: array<atomic<u32>>;
@group(0) @binding(11) var<storage, read_write> grav: array<vec4f>;
@group(0) @binding(12) var<storage, read_write> nodes: array<vec4f>;
@group(0) @binding(15) var<storage, read_write> stats: array<atomic<u32>>;

fn liveCount() -> u32 { return atomicLoad(&cellCount[TABLE]); }

// Monopole summaries of runs of consecutive sorted particles (spatially compact).
@compute @workgroup_size(64)
fn buildGroups(@builtin(global_invocation_id) gid: vec3u) {
  let g = gid.x;
  let live = liveCount();
  let first = g * GROUP;
  if (g >= P.maxGroups) { return; }
  var com = vec3f(0.0);
  var mass = 0.0;
  let last = min(first + GROUP, live);
  var frame = 99u;
  for (var s = first; s < last; s++) {
    let m = bitcast<f32>(sAux[s].w);
    let f = frameOf(sAux[s].y);
    if (frame == 99u) { frame = f; } else if (frame != f) { frame = 98u; }
    com += sPos[s].xyz * m;
    mass += m;
  }
  if (mass > 0.0) { com /= mass; }
  var rad = 0.0;
  for (var s = first; s < last; s++) { rad = max(rad, distance(sPos[s].xyz, com)); }
  nodes[g * 2u] = vec4f(com, mass);
  nodes[g * 2u + 1u] = vec4f(rad, f32(frame), 0.0, 0.0);
}

@compute @workgroup_size(64)
fn buildSupers(@builtin(global_invocation_id) gid: vec3u) {
  let k = gid.x;
  let groups = (liveCount() + GROUP - 1u) / GROUP;
  let first = k * SUPER;
  if (first >= P.maxGroups) { return; }
  var com = vec3f(0.0);
  var mass = 0.0;
  let last = min(first + SUPER, groups);
  var frame = 99u;
  for (var g = first; g < last; g++) {
    let n = nodes[g * 2u];
    let f = u32(nodes[g * 2u + 1u].y);
    if (frame == 99u) { frame = f; } else if (frame != f) { frame = 98u; }
    com += n.xyz * n.w;
    mass += n.w;
  }
  if (mass > 0.0) { com /= mass; }
  var rad = 0.0;
  for (var g = first; g < last; g++) { rad = max(rad, distance(nodes[g * 2u].xyz, com) + nodes[g * 2u + 1u].x); }
  let o = P.superOffset + k * 2u;
  nodes[o] = vec4f(com, mass);
  nodes[o + 1u] = vec4f(rad, f32(frame), 0.0, 0.0);
}

@compute @workgroup_size(64)
fn gravity(@builtin(global_invocation_id) gid: vec3u) {
  let s = gid.x;
  let live = liveCount();
  if (s >= live) { return; }
  let x = sPos[s].xyz;
  let h = sPos[s].w;
  let f = frameOf(sAux[s].y);
  let eps2 = 0.3 * h * h;
  let groups = (live + GROUP - 1u) / GROUP;
  let supers = (groups + SUPER - 1u) / SUPER;
  var a = vec3f(0.0);
  for (var k = 0u; k < supers; k++) {
    let o = P.superOffset + k * 2u;
    let n = nodes[o];
    let ext = nodes[o + 1u];
    let nf = u32(ext.y);
    if (nf != 98u && nf != f) { continue; }
    let d = n.xyz - x;
    let r2 = dot(d, d);
    if (nf == f && r2 > 3.2 * ext.x * ext.x && r2 > 0.0) {
      let inv = inverseSqrt(r2 + eps2);
      a += d * (n.w * inv * inv * inv);
      continue;
    }
    let g1 = min((k + 1u) * SUPER, groups);
    for (var g = k * SUPER; g < g1; g++) {
      let gn = nodes[g * 2u];
      let ge = nodes[g * 2u + 1u];
      let gf = u32(ge.y);
      if (gf != 98u && gf != f) { continue; }
      let gd = gn.xyz - x;
      let gr2 = dot(gd, gd);
      if (gf == f && gr2 > 3.2 * ge.x * ge.x && gr2 > 0.0) {
        let inv = inverseSqrt(gr2 + eps2);
        a += gd * (gn.w * inv * inv * inv);
        continue;
      }
      let e = min((g + 1u) * GROUP, live);
      for (var j = g * GROUP; j < e; j++) {
        if (frameOf(sAux[j].y) != f) { continue; }
        let dj = sPos[j].xyz - x;
        let inv = inverseSqrt(dot(dj, dj) + eps2);
        a += dj * (bitcast<f32>(sAux[j].w) * inv * inv * inv);
      }
    }
  }
  let g = a * P.G;
  grav[sAux[s].x] = vec4f(g, 0.0);
  // fixed-point sums so the net internal force (a tree artefact) can be removed
  let units = max(1u, u32(bitcast<f32>(sAux[s].w) / P.massUnit * 64.0 + 0.5));
  let mo = 3u + f * 4u;
  // sums wrap modulo 2^32, which is harmless because the true net force is small
  let q = clamp(round(g * (10.0 * f32(units))), vec3f(-2.0e8), vec3f(2.0e8));
  atomicAdd(&stats[mo], bitcast<u32>(i32(q.x)));
  atomicAdd(&stats[mo + 1u], bitcast<u32>(i32(q.y)));
  atomicAdd(&stats[mo + 2u], bitcast<u32>(i32(q.z)));
  atomicAdd(&stats[mo + 3u], units);
}

@compute @workgroup_size(1)
fn resetMomentum() {
  for (var k = 3u; k < 19u; k++) { atomicStore(&stats[k], 0u); }
}
`,Fr=ss+`
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> posm: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> velu: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> info: array<vec4u>;
@group(0) @binding(15) var<storage, read_write> stats: array<atomic<u32>>;
@group(0) @binding(19) var<storage, read_write> tmpPos: array<vec4f>;
@group(0) @binding(20) var<storage, read_write> tmpVel: array<vec4f>;
@group(0) @binding(21) var<storage, read_write> tmpInfo: array<vec4u>;
@group(0) @binding(22) var<storage, read_write> lookup: array<u32>;
@group(0) @binding(23) var<uniform> slotBase: array<vec4u, 16>;

@compute @workgroup_size(64)
fn compact(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count || posm[i].w <= 0.0) { return; }
  let d = atomicAdd(&stats[1], 1u);
  tmpPos[d] = posm[i];
  tmpVel[d] = velu[i];
  tmpInfo[d] = info[i];
}

struct Rigid {
  q: vec4f,
  before: vec4f, // centre when put to sleep, w: first index
  to: vec4f,     // centre now, w: count
  vel: vec4f,    // w: frame
  omega: vec4f,
}
@group(0) @binding(24) var<uniform> wake: Rigid;

fn qrot(q: vec4f, v: vec3f) -> vec3f {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

// Puts a sleeping range back into the simulation where its remnant is now.
@compute @workgroup_size(64)
fn rigid(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x >= u32(wake.to.w)) { return; }
  let i = u32(wake.before.w) + gid.x;
  let p = posm[i];
  if (p.w <= 0.0 || (info[i].x & 16777216u) == 0u) { return; }
  if (((info[i].x >> 25u) & 63u) != u32(wake.omega.w)) { return; }
  let r = qrot(wake.q, p.xyz - wake.before.xyz);
  posm[i] = vec4f(wake.to.xyz + r, p.w);
  velu[i] = vec4f(wake.vel.xyz + cross(wake.omega.xyz, r), velu[i].w);
  info[i].x = (info[i].x & ~(16777216u | 0xfe000000u | 0x30000u)) | (u32(wake.vel.w) << 16u);
}

// template index -> current particle index (+1), per appearance slot
@compute @workgroup_size(64)
fn buildLookup(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count || posm[i].w <= 0.0) { return; }
  let slot = (info[i].x >> 8u) & 255u;
  if (slot >= 64u) { return; }
  let base = slotBase[slot / 4u][slot % 4u];
  if (base == 0xffffffffu) { return; }
  lookup[base + info[i].y] = i + 1u;
}
`;var lt=68,Mi=64,ki=96,Ye=16,we=2147483648,Pi=`
const ASLEEP: u32 = ${16777216}u;
const FRAME_POSE: u32 = ${Mi}u;
const NEIGHBOURS: u32 = ${ve}u;
const DUST: u32 = ${we}u;

struct Skin { q: vec4f, s: vec4f }   // rotation of the neighbourhood; s.x: strain

struct Piece {
  start: u32,
  count: u32,
  flags: u32,        // 1: has a surface skin; 2: follow frozen matter too
  colour: u32,       // body of origin, for the particle view
  radius: f32,       // metres at build time
  spacing: f32,      // particle spacing in radii
  warm: f32,         // kelvin per J/kg of heating: one over the heat capacity
  inner: f32,        // core temperature it started with, K; negative: a gas world
  centre: vec4f,     // lighting reference, camera relative; w: its drawn radius
  core: vec4f,
  mantle: vec4f,
  clip: vec4f,       // X-ray plane normal; w: 0 off, 1 layers, 2 temperature
}

fn poseIndex(x: u32) -> u32 {
  if ((x & ASLEEP) != 0u) { return (x >> 25u) & 63u; }
  return FRAME_POSE + ((x >> 16u) & 3u);
}
`,jr=ie+Pi+`
@group(0) @binding(0) var<storage, read> posm: array<vec4f>;
@group(0) @binding(1) var<storage, read> pinfo: array<vec4u>;
@group(0) @binding(2) var<storage, read> rest: array<vec4f>;
@group(0) @binding(3) var<storage, read> nbr: array<u32>;
@group(0) @binding(4) var<storage, read_write> skin: array<Skin>;
@group(0) @binding(5) var<uniform> piece: Piece;

@compute @workgroup_size(64)
fn follow(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x >= piece.count) { return; }
  let i = piece.start + gid.x;
  let pi = posm[i];
  if (pi.w <= 0.0) { skin[i].s = vec4f(9.0, 0.0, 0.0, 0.0); return; }
  let frame = poseIndex(pinfo[i].x);
  // frozen matter keeps the shape it was frozen with (a replay works it out again)
  if (frame < FRAME_POSE && (piece.flags & 2u) == 0u) { return; }
  let R = piece.radius;
  let Xi = rest[i].xyz * R;
  var A = mat3x3f();
  var strain = 0.0;
  for (var k = 0u; k < NEIGHBOURS; k++) {
    let j = nbr[i * NEIGHBOURS + k];
    let pj = posm[j];
    if (pj.w <= 0.0 || poseIndex(pinfo[j].x) != frame) { strain += 2.0; continue; }
    let dx = pj.xyz - pi.xyz;
    let dX = rest[j].xyz * R - Xi;
    A[0] += dx * dX.x;
    A[1] += dx * dX.y;
    A[2] += dx * dX.z;
    strain += min(abs(length(dx) - length(dX)) / (piece.spacing * R), 2.0);
  }
  strain /= f32(NEIGHBOURS);
  // the rotation part of the deformation, refined from last frame's answer
  var q = skin[i].q;
  if (dot(q, q) < 0.5) { q = vec4f(0.0, 0.0, 0.0, 1.0); }
  for (var it = 0; it < 4; it++) {
    let c0 = qrot(q, vec3f(1.0, 0.0, 0.0));
    let c1 = qrot(q, vec3f(0.0, 1.0, 0.0));
    let c2 = qrot(q, vec3f(0.0, 0.0, 1.0));
    let den = abs(dot(c0, A[0]) + dot(c1, A[1]) + dot(c2, A[2])) + 1.0;
    let w = (cross(c0, A[0]) + cross(c1, A[1]) + cross(c2, A[2])) / den;
    let angle = min(length(w), 1.0);
    if (angle < 1e-6) { break; }
    q = normalize(qmul(vec4f(w / length(w) * sin(angle * 0.5), cos(angle * 0.5)), q));
  }
  skin[i] = Skin(q, vec4f(strain, 0.0, 0.0, 0.0));
}
`,Nr=`
// t.w: display scale; pivot.w: share of heat left; extra: seconds since freeze, GM of the body
struct Pose { q: vec4f, t: vec4f, pivot: vec4f, extra: vec4f }
@group(2) @binding(0) var<storage, read> posm: array<vec4f>;
@group(2) @binding(1) var<storage, read> velu: array<vec4f>;
@group(2) @binding(2) var<storage, read> pinfo: array<vec4u>;
@group(2) @binding(3) var<storage, read> rest: array<vec4f>;     // xyz: rest position in radii; w: 1 surface, 2 core
@group(2) @binding(4) var<storage, read> skin: array<Skin>;
@group(2) @binding(5) var<uniform> poses: array<Pose, ${lt}>;
@group(2) @binding(6) var<uniform> piece: Piece;

fn kelvin(u: f32, left: f32) -> f32 { return 290.0 + u * piece.warm * left; }

// The warmth a particle started with, from the depth it sits at rest (a textbook
// geotherm). The solver only tracks heating on top of it, so it exerts no pressure.
fn geotherm(i: u32) -> f32 {
  let d = clamp(1.0 - length(rest[i].xyz), 0.0, 1.0);
  let share = 0.3 * smoothstep(0.0, 0.07, d) + 0.4 * smoothstep(0.07, 0.45, d) + 0.3 * smoothstep(0.45, 1.0, d);
  return 290.0 + (abs(piece.inner) - 290.0) * share;
}
// what deep matter glows with once it is laid bare; it cools like the rest
fn bared(i: u32) -> f32 {
  if (piece.inner < 0.0) { return 0.0; }
  return max(geotherm(i) - 1300.0, 0.0) * 0.42;
}
`,Wr=li+Pi+Nr+`
@vertex fn vs(@location(0) dir: vec3f, @location(1) ids: vec4u, @location(2) w: vec4f) -> V {
  let p = restPoint(dir);
  var ys: array<vec3f, 4>;
  var pos = vec3f(0.0);
  var turn = vec4f(0.0);
  var first = vec4f(0.0, 0.0, 0.0, 1.0);
  var heat = 0.0;
  var strain = 0.0;
  var scale = 1.0;
  var dead = false;
  for (var k = 0u; k < 4u; k++) {
    let i = piece.start + ids[k];
    let m = posm[i];
    let info = pinfo[i].x;
    let pose = poses[poseIndex(info)];
    let s = pose.t.w;
    let centre = pose.t.xyz + s * qrot(pose.q, m.xyz - pose.pivot.xyz);
    let q = qmul(pose.q, skin[i].q);
    ys[k] = centre + s * piece.radius * qrot(q, p - rest[i].xyz);
    if ((m.w <= 0.0 || (info & DUST) != 0u) && w[k] > 0.05) { dead = true; }
    pos += w[k] * ys[k];
    if (k == 0u) { first = q; }
    turn += w[k] * select(q, -q, dot(q, first) < 0.0);
    heat += w[k] * (kelvin(velu[i].w, pose.pivot.w) + bared(i) * pose.pivot.w);
    strain += w[k] * skin[i].s.x;
    if (k == 0u) { scale = s; }
  }
  // the skin tears where the matter under it has moved apart
  var spread = 0.0;
  for (var k = 0u; k < 4u; k++) {
    if (w[k] > 0.04) { spread = max(spread, distance(ys[k], pos)); }
  }
  var o: V;
  o.pos = C.viewProj * vec4f(pos, 1.0);
  o.obj = (pos - piece.centre.xyz) / piece.centre.w;
  o.cut = select(-1.0, dot(o.obj, piece.clip.xyz), piece.clip.w > 0.5);
  o.dir = dir;
  o.rot = normalize(turn);
  o.heat = heat;
  // broken matter is drawn by what lies under the skin instead
  // gas has no crust to crack: it only opens where the matter has truly parted
  let gas = piece.inner < 0.0;
  let torn = max(spread / (scale * piece.radius * piece.spacing * select(0.9, 3.2, gas)), strain / select(0.42, 2.0, gas));
  o.tear = select(torn, 9.0, dead);
  return o;
}
`,Bi=8,Ut=ie+Pi+`
const GRAINS: u32 = ${Bi}u;
struct BodyU {
  model: mat4x4f,
  axisX: vec4f,
  axisY: vec4f,
  axisZ: vec4f,
  sunDir: vec4f,
}
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(1) @binding(0) var<uniform> B: BodyU;
@group(1) @binding(1) var texAlbedo: texture_2d<f32>;
`+Nr+`
@group(2) @binding(7) var<storage, read> dens: array<vec4f>;
@group(2) @binding(8) var<storage, read> dust: array<vec4f>;    // two per particle: orbit of loose debris

// matter flung thin has expanded, and expanding cools it: applied to the
// temperature it is drawn with, after the cap on how hot it may look
fn thinned(heat: f32, cap: f32, dense: f32) -> f32 {
  return min(heat, cap) * mix(0.52, 1.0, smoothstep(0.01, 0.55, dense));
}

fn uvOf(d: vec3f) -> vec2f {
  return vec2f(atan2(d.y, d.x) / TAU + 0.5, acos(clamp(d.z, -1.0, 1.0)) / PI);
}

// Position of an elliptical orbit: a*(cos E - e) along P, b*sin E along Q.
fn orbit(i: u32, time: f32, gm: f32) -> vec3f {
  let A = dust[2u * i];        // P * a, eccentricity
  let Bq = dust[2u * i + 1u];  // Q * b, mean anomaly at freeze
  if (A.w < 0.0) { return A.xyz + Bq.xyz * time; }   // gone for good
  let a = length(A.xyz);
  let n = sqrt(gm / a) / a;
  let e = A.w;
  let M = fract((Bq.w + n * time) / TAU) * TAU;
  var E = M + e * sin(M);
  for (var k = 0; k < 6; k++) { E -= (E - e * sin(E) - M) / (1.0 - e * cos(E)); }
  return A.xyz * (cos(E) - e) + Bq.xyz * sin(E);
}

struct State {
  ok: bool,
  at: vec3f,         // drawn position, camera relative
  unit: f32,         // drawn particle spacing
  strain: f32,
  dense: f32,        // density over rest density
  surface: bool,
  dust: bool,
  heat: f32,
  colour: vec3f,
}

fn state(i: u32) -> State {
  var st: State;
  let m = posm[i];
  if (m.w <= 0.0) { return st; }
  let info = pinfo[i].x;
  let pose = poses[poseIndex(info)];
  let r = rest[i];
  let flags = u32(r.w + 0.5);
  let s = pose.t.w;
  st.dust = (info & DUST) != 0u;
  if (st.dust) {
    let x = orbit(i, pose.extra.x, pose.extra.y);
    // orbits that dive into the body have landed
    if (length(x) < pose.extra.z) { return st; }
    st.at = pose.t.xyz + s * x;
  } else {
    st.at = pose.t.xyz + s * qrot(pose.q, m.xyz - pose.pivot.xyz);
  }
  st.ok = true;
  st.unit = piece.spacing * piece.radius * s;
  st.strain = skin[i].s.x;
  st.dense = dens[i].x;
  // gas flows: shearing against its first neighbours as it turns breaks nothing,
  // and its open surface always reads thin. Only matter truly flung counts.
  if (piece.inner < 0.0) {
    st.strain *= 0.4;
    st.dense = mix(st.dense, 1.0, smoothstep(0.35, 0.55, st.dense));
  }
  st.surface = (flags & 1u) != 0u;
  let h = hash31(vec3f(f32(i) * 0.37, 1.7, 4.1));
  st.heat = (kelvin(velu[i].w, pose.pivot.w) + bared(i) * pose.pivot.w) * (0.95 + 0.1 * hash31(vec3f(f32(i), 3.1, 0.7)));
  var colour: vec3f;
  let deep = select(piece.mantle.rgb, piece.core.rgb, (flags & 2u) != 0u);
  // a gas world is the same stuff all the way down: its torn insides keep its colours
  let gas = piece.inner < 0.0;
  if (st.surface || gas) {
    colour = textureSampleLevel(texAlbedo, samp, uvOf(normalize(r.xyz)), 2.0).rgb;
    // the oceans and soils are a thin veneer: broken crust shows the rock under it
    colour = mix(colour, piece.mantle.rgb, smoothstep(0.25, 0.8, st.strain));
  } else {
    colour = deep;
  }
  // struck rock is scorched: water and soil colours are gone before it glows
  let scorch = select(smoothstep(500.0, 950.0, st.heat), 0.0, gas);
  colour = mix(colour, vec3f(0.16, 0.12, 0.1) * (0.5 + 1.2 * dot(colour, vec3f(0.3, 0.5, 0.2))), scorch * 0.85);
  // each grain a slightly different shade of rock
  st.colour = colour * (0.88 + 0.24 * h);
  return st;
}
`,Hr=Ut+`
struct V {
  @builtin(position) pos: vec4f,
  @location(0) at: vec3f,
  @location(1) @interpolate(flat) centre: vec3f,
  @location(2) @interpolate(flat) radius: f32,
  @location(3) @interpolate(flat) colour: vec3f,
  @location(4) @interpolate(flat) heat: f32,
  @location(5) @interpolate(flat) restAt: vec3f,   // rest position in particle spacings
  @location(6) @interpolate(flat) unturn: vec4f,
  @location(7) @interpolate(flat) smoothness: f32,   // gas has no grit
  @location(8) @interpolate(flat) sink: f32,         // pushed back along the ray
};

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii;
  let st = state(i);
  var o: V;
  o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
  if (!st.ok || st.dust || st.dense < 0.52) { return o; }
  if (piece.clip.w > 0.5 && dot(st.at - piece.centre.xyz, piece.clip.xyz) > -0.7 * st.unit) { return o; }
  var radius = st.unit * 0.95;
  // the layer right under the crust: hidden by it while it is whole, and the
  // floor seen through it where it has torn
  let floorLayer = !st.surface && (piece.flags & 1u) != 0u && st.strain < 0.35 && 1.0 - length(rest[i].xyz) < 2.8 * piece.spacing;
  if (st.surface && (piece.flags & 1u) != 0u) {
    // the skin tears at 0.42: below that the particle stays under it
    if (st.strain < 0.4) { return o; }
    radius = st.unit * mix(0.55, 1.02, smoothstep(0.4, 0.8, st.strain));
  } else if (floorLayer) {
    // no wider than the particle's own depth, and set back a little: it must
    // never poke through while the skin above it is whole
    let below = (1.0 - length(rest[i].xyz)) / piece.spacing * st.unit;
    radius = clamp(below - 0.15 * st.unit, 0.25 * st.unit, 0.95 * st.unit);
    o.sink = 0.5 * st.unit;
  } else if ((piece.flags & 1u) != 0u) {
    if (st.strain < 0.35 && st.dense > 0.86) { return o; }
    // matter just under an intact skin stays small enough not to poke through
    radius = st.unit * mix(0.55, 0.95, smoothstep(0.35, 0.65, max(st.strain, (0.86 - st.dense) * 2.0)));
  }
  // thin streams stay thin, and a handful of strays does not swell into beads
  if (!floorLayer) { radius *= mix(0.5, 1.0, smoothstep(0.55, 0.95, st.dense)); }
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let at = st.at + (C.right.xyz * corner.x + C.up.xyz * corner.y) * radius * 1.15;
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.at = at;
  o.centre = st.at;
  o.radius = radius;
  o.colour = st.colour;
  if (floorLayer) {
    // fresh rock from below is dark, and darker still where the Sun is below the
    // horizon: a small patch has no reliable surface normal of its own
    let day = dot(normalize(st.at - piece.centre.xyz), normalize(C.sun.xyz - piece.centre.xyz));
    o.colour *= 0.45 * mix(select(1.0, 0.04, C.glow.w > 0.5), 1.0, smoothstep(-0.05, 0.3, day));
  }
  o.heat = st.heat;
  o.restAt = rest[i].xyz / piece.spacing;
  o.smoothness = select(0.0, 0.85, piece.inner < 0.0);
  let q = qmul(poses[poseIndex(pinfo[i].x)].q, skin[i].q);
  o.unturn = vec4f(-q.xyz, q.w);
  return o;
}

struct Out {
  @location(0) depth: vec4f,     // distance along the ray, sphere radius, mottling
  @location(1) colour: vec4f,    // rock colour, kelvin
  @builtin(frag_depth) z: f32,
};

@fragment fn fs(in: V) -> Out {
  let ray = normalize(in.at);
  let b = dot(ray, in.centre);
  let h = b * b - dot(in.centre, in.centre) + in.radius * in.radius;
  if (h < 0.0) { discard; }
  let t = b - sqrt(h);
  // mottling that moves and turns with the matter, finer than the particles
  let at = in.restAt + qrot(in.unturn, (ray * t - in.centre) / in.radius) * 0.9;
  // broad rafts of crust and melt over a few particles, with finer grit on top
  let broad = smoothstep(0.3, 0.7, noise3(in.restAt * 0.23 + vec3f(3.1)));
  let grit = noise3(at * 2.1) * 0.62 + noise3(at * 4.9) * 0.38;
  let k = mix(clamp(0.45 * broad + 0.55 * grit + (grit - 0.5) * 0.3, 0.0, 1.0), 0.5, in.smoothness);
  var o: Out;
  o.depth = vec4f(t + in.sink, in.radius, k, 0.0);
  o.colour = vec4f(in.colour, in.heat);
  let clip = C.viewProj * vec4f(ray * (t + in.sink), 1.0);
  o.z = clip.z / clip.w;
  return o;
}
`,$r=Ut+`
struct V {
  @builtin(position) pos: vec4f,
  @location(0) at: vec3f,
  @location(1) @interpolate(flat) centre: vec3f,
  @location(2) @interpolate(flat) radius: f32,
  @location(3) @interpolate(flat) colour: vec3f,
  @location(4) @interpolate(flat) heat: f32,
  @location(5) @interpolate(flat) seed: f32,
};

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii / GRAINS;
  let sub = ii % GRAINS;
  let st = state(i);
  var o: V;
  o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
  if (!st.ok) { return o; }
  // the X-ray takes away what lies this side of its plane, stones reaching past it too
  if (piece.clip.w > 0.5 && dot(st.at - piece.centre.xyz, piece.clip.xyz) > -st.unit) { return o; }
  // an undisturbed crust, and what lies right under it, looks thin to the solver
  // but is whole under the skin: no stones there
  // (a settled body still jitters: strain below these is noise, not damage)
  let calm = select(0.35, 0.4, st.surface);
  if (!st.dust && (piece.flags & 1u) != 0u && st.strain < calm && st.dense > 0.3) { return o; }
  let loose = st.dense < 0.64 || st.dust;
  // glowing broken matter throws sparks even while it holds together
  let sparks = !loose && st.heat > 2600.0 && st.strain > 0.45 && sub == 1u;
  if (!loose && !sparks) { return o; }
  let h = vec3f(hash31(vec3f(f32(i), f32(sub), 1.0)), hash31(vec3f(f32(i), f32(sub), 2.0)), hash31(vec3f(f32(i), f32(sub), 3.0)));
  let r = hash31(vec3f(f32(sub), f32(i), 7.0));
  // many small stones and a few boulders
  var radius = st.unit * select(0.05 + 0.1 * r * r, 0.15 + 0.2 * r * r * r, sub == 0u);
  // the boulder strays too: particles hardly moved would read as a grid of beads
  var centre = st.at + (h - 0.5) * st.unit * select(2.3, 1.1, sub == 0u);
  if (sparks) {
    radius = st.unit * (0.05 + 0.06 * r);
    centre = st.at + (h - 0.5) * st.unit * 2.6;
  }
  // a grain never shrinks below a pixel, so distant debris stays visible, and
  // one passing close to the camera does not swell into a disc
  let pixel = length(centre) * C.misc.z;
  radius = clamp(radius, pixel * select(0.42, 0.75, sub == 0u), pixel * select(3.5, 8.0, sub == 0u));
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let at = centre + (C.right.xyz * corner.x + C.up.xyz * corner.y) * radius * 1.45;
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.at = at;
  o.centre = centre;
  o.radius = radius;
  o.colour = st.colour * (0.65 + 0.6 * h.x);
  // fragments cool unevenly: some are still bright, others have crusted over
  o.heat = thinned(st.heat, 2600.0, st.dense) * (0.45 + 0.65 * h.y);
  o.seed = h.z * 40.0;
  return o;
}

struct Out {
  @location(0) colour: vec4f,
  @builtin(frag_depth) depth: f32,
};

@fragment fn fs(in: V) -> Out {
  let ray = normalize(in.at);
  let b = dot(ray, in.centre);
  let off = ray * b - in.centre;
  let q = length(off) / in.radius;
  // a ragged outline: broken rock, not beads
  let side = off / max(length(off), 1e-3);
  let outline = 0.6 + 0.8 * noise3(side * 2.2 + vec3f(in.seed));
  if (q > outline) { discard; }
  let size = in.radius * outline;
  let hit = ray * (b - sqrt(max(size * size - dot(off, off), 0.0)));
  var n = (hit - in.centre) / size;
  let face = floor(n * 2.1 + vec3f(in.seed));
  let tilt = vec3f(hash31(face), hash31(face + 3.1), hash31(face + 7.7));
  n = normalize(n + (tilt - 0.5) * 1.1);
  var colour: vec3f;
  if (C.glow.w > 0.5) {
    colour = in.colour * C.sunColor.rgb * max(dot(n, normalize(C.sun.xyz - hit)), 0.0);
  } else {
    colour = in.colour * 0.35 * (0.6 + 0.4 * dot(n, -ray));
  }
  colour += in.colour * (0.012 + 0.05 * max(dot(n, -ray), 0.0));
  if (in.heat > 650.0) {
    colour *= 1.0 - 0.7 * smoothstep(1100.0, 2400.0, in.heat);
    // dark crust on some faces, incandescent cracks on others
    colour += heatColor(min(in.heat, 2600.0)) * (0.16 + 0.62 * tilt.x * tilt.x + 0.16 * max(dot(n, -ray), 0.0));
  }
  var o: Out;
  o.colour = vec4f(colour, 1.0);
  let clip = C.viewProj * vec4f(hit, 1.0);
  o.depth = clip.z / clip.w;
  return o;
}
`,Kr=Ut+`
struct V {
  @builtin(position) pos: vec4f,
  @location(0) q: vec2f,
  @location(1) @interpolate(flat) light: vec3f,
  @location(2) @interpolate(flat) opacity: f32,
};

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii;
  let st = state(i);
  var o: V;
  o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
  if (!st.ok || st.heat < 1600.0 || (!st.dust && st.dense > 0.6)) { return o; }
  // an intact skin covers what lies under it
  if (!st.dust && (piece.flags & 1u) != 0u && st.strain < 0.4 && st.dense > 0.3) { return o; }
  if (piece.clip.w > 0.5 && dot(st.at - piece.centre.xyz, piece.clip.xyz) > -st.unit) { return o; }
  let vapour = smoothstep(1600.0, 3000.0, st.heat) * smoothstep(0.6, 0.35, st.dense);
  if (vapour < 0.02) { return o; }
  let grow = clamp(pow(0.6 / max(st.dense, 0.003), 1.0 / 2.0), 1.0, 3.0);
  let far = length(st.at);
  // flung parcels and small clumps glow as their own grains: only a real cloud
  // of vapour shines, or every clump would be a soft ball of light
  let company = smoothstep(0.22, 0.48, st.dense);
  // a puff never fills the screen when the camera is inside the cloud
  let size = max(min(st.unit * 1.7 * grow * mix(0.45, 1.0, company), far * 0.05), far * C.misc.z * 1.5);
  let jitter = 0.88 + 0.24 * hash31(vec3f(f32(i), 5.3, 2.9));
  // vapour is see-through, so its whole volume shines, not only a skin
  let spread = min(st.unit * st.unit / (size * size), 1.0);
  o.light = heatColor(max(thinned(st.heat, 2500.0, st.dense), 1750.0) * jitter) * (0.42 * vapour * company * spread);
  o.opacity = 0.4 * vapour * company * spread;
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  o.pos = C.viewProj * vec4f(st.at + (C.right.xyz * corner.x + C.up.xyz * corner.y) * size, 1.0);
  o.q = corner;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r2 = dot(in.q, in.q);
  if (r2 > 1.0) { discard; }
  let f = exp(-4.0 * r2) - 0.0183;
  return vec4f(in.light * f, in.opacity * f);
}
`,Yr=ie+`
override AXIS: u32 = 0u;
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var depthIn: texture_2d<f32>;
@group(0) @binding(2) var colourIn: texture_2d<f32>;
@group(0) @binding(3) var depthOut: texture_storage_2d<rgba32float, write>;
@group(0) @binding(4) var colourOut: texture_storage_2d<rgba16float, write>;

@compute @workgroup_size(8, 8)
fn smooth_(@builtin(global_invocation_id) id: vec3u) {
  let size = vec2i(textureDimensions(depthIn));
  let p = vec2i(id.xy);
  if (p.x >= size.x || p.y >= size.y) { return; }
  let c = textureLoad(depthIn, p, 0);
  if (c.x <= 0.0) {
    textureStore(depthOut, p, vec4f(0.0));
    textureStore(colourOut, p, vec4f(0.0));
    return;
  }
  let pixels = clamp(c.y / (c.x * C.misc.z), 1.0, 16.0);
  let reach = i32(pixels * 1.1 + 1.0);
  let dir = select(vec2i(1, 0), vec2i(0, 1), AXIS == 1u);
  let range = c.y * 1.6;
  var sumD = c.x;
  var weight = 1.0;
  var sumC = textureLoad(colourIn, p, 0);
  var near = 1.0;
  let tint = max(2, (reach * 2) / 3);
  for (var k = 1; k <= reach; k++) {
    let g = exp(-2.5 * f32(k * k) / f32(reach * reach));
    for (var side = -1; side <= 1; side += 2) {
      let q = p + dir * (k * side);
      if (q.x < 0 || q.y < 0 || q.x >= size.x || q.y >= size.y) { continue; }
      let n = textureLoad(depthIn, q, 0);
      if (n.x <= 0.0) { continue; }
      let dz = (n.x - c.x) / range;
      if (abs(dz) > 1.0) { continue; }
      let w = g * (1.0 - dz * dz);
      sumD += n.x * w;
      weight += w;
      if (k <= tint) {
        sumC += textureLoad(colourIn, q, 0) * w;
        near += w;
      }
    }
  }
  // the mottling stays sharp
  textureStore(depthOut, p, vec4f(sumD / weight, c.y, c.z, 0.0));
  textureStore(colourOut, p, sumC / near);
}
`,Xr=ie+`
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var depthIn: texture_2d<f32>;
@group(1) @binding(1) var colourIn: texture_2d<f32>;

@vertex fn vs(@builtin(vertex_index) vi: u32) -> @builtin(position) vec4f {
  return vec4f(f32((vi << 1u) & 2u) * 2.0 - 1.0, f32(vi & 2u) * 2.0 - 1.0, 0.0, 1.0);
}

fn rayOf(p: vec2i) -> vec3f {
  let uv = (vec2f(p) + 0.5) * C.viewport.zw;
  let ndc = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  return normalize(C.fwd.xyz + C.right.xyz * ndc.x * C.right.w + C.up.xyz * ndc.y * C.up.w);
}

// the neighbour on whichever side continues the same surface
fn slope(p: vec2i, step_: vec2i, at: vec3f, t: f32) -> vec3f {
  let a = textureLoad(depthIn, p + step_, 0).x;
  let b = textureLoad(depthIn, p - step_, 0).x;
  let useA = a > 0.0 && (b <= 0.0 || abs(a - t) < abs(b - t));
  if (useA) { return rayOf(p + step_) * a - at; }
  if (b > 0.0) { return at - rayOf(p - step_) * b; }
  return vec3f(0.0);
}

struct Out {
  @location(0) colour: vec4f,
  @builtin(frag_depth) z: f32,
};

@fragment fn fs(@builtin(position) pos: vec4f) -> Out {
  let p = vec2i(pos.xy);
  let d = textureLoad(depthIn, p, 0);
  if (d.x <= 0.0) { discard; }
  let ray = rayOf(p);
  let at = ray * d.x;
  var n = cross(slope(p, vec2i(1, 0), at, d.x), slope(p, vec2i(0, 1), at, d.x));
  if (dot(n, n) > 0.0) { n = normalize(n); } else { n = -ray; }
  if (dot(n, ray) > 0.0) { n = -n; }
  var c = textureLoad(colourIn, p, 0);
  // hot rock is mottled: capped first so that the crust and its cracks stay apart
  c = vec4f(c.rgb * (0.5 + d.z), min(c.a, 2100.0) * (0.55 + 0.75 * d.z));
  let facing = max(dot(n, -ray), 0.0);
  var colour: vec3f;
  if (C.glow.w > 0.5) {
    let l = normalize(C.sun.xyz - at);
    colour = c.rgb * C.sunColor.rgb * (max(dot(n, l), 0.0) * 0.95 + 0.012);
  } else {
    colour = c.rgb * 0.35 * (0.45 + 0.55 * facing);
  }
  if (c.a > 650.0) {
    let molten = smoothstep(1100.0, 2400.0, c.a);
    colour *= 1.0 - 0.75 * molten;
    colour += heatColor(min(c.a, 2150.0)) * (0.22 + 0.3 * facing);
  }
  var o: Out;
  o.colour = vec4f(colour, 1.0);
  let clip = C.viewProj * vec4f(at, 1.0);
  o.z = clip.z / clip.w;
  return o;
}
`,Qr=Ut+`
struct V {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) at: vec3f,
  @location(2) @interpolate(flat) colour: vec3f,
  @location(3) @interpolate(flat) rank: f32,
};

// a scale that reads at a glance: cold blue, then red, orange, yellow, white
fn thermal(t: f32) -> vec3f {
  let x = clamp((t - 280.0) / 4200.0, 0.0, 1.0);
  var c = mix(vec3f(0.03, 0.06, 0.16), vec3f(0.12, 0.2, 0.62), smoothstep(0.0, 0.08, x));
  c = mix(c, vec3f(0.62, 0.08, 0.32), smoothstep(0.08, 0.22, x));
  c = mix(c, vec3f(1.0, 0.22, 0.03), smoothstep(0.22, 0.42, x));
  c = mix(c, vec3f(1.6, 0.85, 0.1), smoothstep(0.42, 0.66, x));
  return mix(c, vec3f(2.2, 2.0, 1.6), smoothstep(0.66, 1.0, x));
}

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii;
  var o: V;
  o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
  if (piece.clip.w < 0.5) { return o; }
  let st = state(i);
  if (!st.ok || st.dust) { return o; }
  let n = normalize(piece.clip.xyz);
  let sd = dot(st.at - piece.centre.xyz, n);
  let reach = st.unit * 1.25;
  if (abs(sd) > reach) { return o; }
  let flags = u32(rest[i].w + 0.5);
  let core = (flags & 2u) != 0u;
  // heating in the solver, on top of the warmth it started with
  let pose = poses[poseIndex(pinfo[i].x)];
  let heated = kelvin(velu[i].w, pose.pivot.w);
  var colour: vec3f;
  if (piece.clip.w > 1.5) {
    colour = thermal(geotherm(i) + heated - 290.0);
  } else {
    // layers: metal core, rocky or icy mantle, thin crust on top
    // rocky mantles in deep red, icy ones pale blue, metal cores gold
    let icy = smoothstep(0.02, 0.12, piece.mantle.b - piece.mantle.r);
    let mantle = mix(mix(piece.mantle.rgb, vec3f(0.42, 0.075, 0.035), 0.72), piece.mantle.rgb * 1.4, icy);
    colour = select(mantle, vec3f(1.25, 0.6, 0.11), core);
    if (st.surface) { colour = st.colour * 1.25; }
    if (heated > 1400.0) { colour += heatColor(min(heated, 3200.0)) * 0.45; }
    colour *= 0.86 + 0.28 * hash31(vec3f(f32(i), 2.0, 5.0));
  }
  let a = normalize(cross(n, select(vec3f(0.0, 0.0, 1.0), vec3f(1.0, 0.0, 0.0), abs(n.z) > 0.9)));
  let b = cross(n, a);
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let at = st.at - n * sd + (a * corner.x + b * corner.y) * st.unit * 0.92;
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.uv = corner;
  o.at = at;
  o.colour = colour;
  o.rank = 1.0 - abs(sd) / reach;
  return o;
}

struct Out { @location(0) colour: vec4f, @builtin(frag_depth) depth: f32 };

@fragment fn fs(in: V) -> Out {
  if (dot(in.uv, in.uv) > 1.0) { discard; }
  var o: Out;
  o.colour = vec4f(in.colour, 1.0);
  let clip = C.viewProj * vec4f(in.at, 1.0);
  // the particle nearest the plane wins where discs overlap
  o.depth = clip.z / clip.w * (1.0 + 0.0004 * in.rank);
  return o;
}
`,Zr=Ut+`
struct V {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) colour: vec3f,
};

fn palette(uid: u32) -> vec3f {
  var hues = array<vec3f, 8>(
    vec3f(0.33, 0.72, 1.0), vec3f(1.0, 0.55, 0.22), vec3f(0.45, 0.92, 0.6), vec3f(0.96, 0.4, 0.62),
    vec3f(0.99, 0.84, 0.35), vec3f(0.68, 0.55, 1.0), vec3f(0.35, 0.93, 0.93), vec3f(0.92, 0.92, 0.92));
  return hues[uid % 8u];
}

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii;
  var o: V;
  let m = posm[i];
  if (m.w <= 0.0) {
    o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
    return o;
  }
  let info = pinfo[i];
  let pose = poses[poseIndex(info.x)];
  var centre = pose.t.xyz + pose.t.w * qrot(pose.q, m.xyz - pose.pivot.xyz);
  if ((info.x & DUST) != 0u) { centre = pose.t.xyz + pose.t.w * orbit(i, pose.extra.x, pose.extra.y); }
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let clip = C.viewProj * vec4f(centre, 1.0);
  o.pos = clip + vec4f(corner * C.viewport.zw * 2.4 * clip.w, 0.0, 0.0);
  o.uv = corner;
  o.colour = palette(piece.colour) * select(0.55, 1.0, (u32(rest[i].w + 0.5) & 1u) != 0u);
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let a = 1.0 - smoothstep(0.7, 1.0, length(in.uv));
  if (a <= 0.0) { discard; }
  return vec4f(in.colour * a * 0.85, a);
}
`;var Oe={rock:{name:"rock",kappa:.42,density:1,n:4,gamma:.8,uMelt:2e6,uVap:9e6},iron:{name:"iron",kappa:.75,density:2.2,n:4,gamma:1,uMelt:13e5,uVap:8e6},ice:{name:"ice",kappa:.24,density:.36,n:4,gamma:.55,uMelt:4e5,uVap:26e5},gas:{name:"gas",kappa:.5,density:.3,n:2,gamma:.45,uMelt:1e5,uVap:12e5},lava:{name:"lava",kappa:.3,density:.95,n:4,gamma:.8,uMelt:12e5,uVap:8e6}},ct={rocky:{name:"rocky",core:"iron",mantle:"rock",coreFraction:.3},dense:{name:"dense",core:"iron",mantle:"rock",coreFraction:.65},silicate:{name:"silicate",core:"iron",mantle:"rock",coreFraction:.04},icy:{name:"icy",core:"rock",mantle:"ice",coreFraction:.5},gas:{name:"gas",core:"rock",mantle:"gas",coreFraction:.06},icegiant:{name:"icegiant",core:"rock",mantle:"ice",coreFraction:.22},iron:{name:"iron",core:"iron",mantle:"iron",coreFraction:.5},rock:{name:"rock",core:"rock",mantle:"rock",coreFraction:.3},ice:{name:"ice",core:"ice",mantle:"ice",coreFraction:.3},lava:{name:"lava",core:"iron",mantle:"lava",coreFraction:.2}};var Jr={rock:[.23,.17,.14],iron:[.3,.27,.25],ice:[.68,.76,.84],gas:[.55,.45,.33],lava:[.16,.1,.08]};function Zo(c,e){if(c.skinned===!1)return 290;let t=Math.min(2e4,Math.max(290,5500*(c.mass/5972e21)**.35));return e?-t:t}var is=class{constructor(e){this.device=e;let s=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC;this.rest=e.createBuffer({size:131072*16,usage:s,label:"rest"}),this.skin=e.createBuffer({size:131072*32,usage:s,label:"skin"}),this.nbr=e.createBuffer({size:131072*ve*4,usage:s,label:"nbr"}),this.dust=e.createBuffer({size:131072*32,usage:s,label:"dust"}),this.poses=e.createBuffer({size:lt*Ye*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"poses"})}device;rest;skin;nbr;dust;poses;pieces=new Map;replay=null;replaySkin=null;stamp=0;writes=[];meshes=new Map;follow;skinPipe;grainPipe;vapourPipe;dotsPipe;sectionPipe;fluidPipe;surfacePipe;smoothPipes;surface=null;surfaceLayout;camera;filled=!1;drawLayout;grainLayout;sim=null;attach(e){this.sim=e}async init(e,t,s,i,r,o){let n=this.device;this.camera=s;let a=S=>({binding:S,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}});this.surfaceLayout=n.createBindGroupLayout({entries:[a(0),a(1)]});let l=S=>({binding:S,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),u=S=>({binding:S,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}});this.drawLayout=n.createBindGroupLayout({entries:[l(0),l(1),l(2),l(3),l(4),u(5),u(6)]}),this.grainLayout=n.createBindGroupLayout({entries:[l(0),l(1),l(2),l(3),l(4),u(5),u(6),l(7),l(8)]});let d=async(S,C)=>{let E=n.createShaderModule({code:S,label:C}),q=await E.getCompilationInfo();for(let D of q.messages)if(D.type==="error")throw new Error(`${C}: ${D.lineNum}:${D.linePos} ${D.message}`);return E},[h,p,v,g,f,m,y,w]=await Promise.all([d(jr,"skin"),d(Wr,"skinDraw"),d($r,"grains"),d(Zr,"dots"),d(Hr,"fluid"),d(Yr,"smooth"),d(Xr,"surface"),d(Qr,"section")]),b=S=>n.createPipelineLayout({bindGroupLayouts:[e,t,S]}),B={format:r,depthWriteEnabled:!0,depthCompare:"greater"},k={color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};[this.follow,this.skinPipe,this.grainPipe,this.dotsPipe]=await Promise.all([n.createComputePipelineAsync({layout:"auto",compute:{module:h,entryPoint:"follow"}}),n.createRenderPipelineAsync({layout:b(this.drawLayout),vertex:{module:p,entryPoint:"vs",buffers:[{arrayStride:es,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"uint32x4"},{shaderLocation:2,offset:28,format:"float32x4"}]}]},fragment:{module:p,entryPoint:"fs",targets:[{format:i}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:B,multisample:{count:o}}),n.createRenderPipelineAsync({layout:b(this.grainLayout),vertex:{module:v,entryPoint:"vs"},fragment:{module:v,entryPoint:"fs",targets:[{format:i}]},primitive:{topology:"triangle-strip"},depthStencil:B,multisample:{count:o}}),n.createRenderPipelineAsync({layout:b(this.grainLayout),vertex:{module:g,entryPoint:"vs"},fragment:{module:g,entryPoint:"fs",targets:[{format:i,blend:k}]},primitive:{topology:"triangle-strip"},depthStencil:{format:r,depthWriteEnabled:!1,depthCompare:"always"},multisample:{count:o}})]);let M=await d(Kr,"vapour");this.vapourPipe=await n.createRenderPipelineAsync({layout:b(this.grainLayout),vertex:{module:M,entryPoint:"vs"},fragment:{module:M,entryPoint:"fs",targets:[{format:i,blend:k}]},primitive:{topology:"triangle-strip"},depthStencil:{format:r,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:o}}),this.sectionPipe=await n.createRenderPipelineAsync({layout:b(this.grainLayout),vertex:{module:w,entryPoint:"vs"},fragment:{module:w,entryPoint:"fs",targets:[{format:i}]},primitive:{topology:"triangle-strip"},depthStencil:B,multisample:{count:o}}),[this.fluidPipe,this.surfacePipe]=await Promise.all([n.createRenderPipelineAsync({layout:b(this.grainLayout),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:"rgba32float"},{format:"rgba16float"}]},primitive:{topology:"triangle-strip"},depthStencil:B}),n.createRenderPipelineAsync({layout:n.createPipelineLayout({bindGroupLayouts:[e,this.surfaceLayout]}),vertex:{module:y,entryPoint:"vs"},fragment:{module:y,entryPoint:"fs",targets:[{format:i}]},depthStencil:B,multisample:{count:o}})]),this.smoothPipes=await Promise.all([0,1].map(S=>n.createComputePipelineAsync({layout:"auto",compute:{module:m,entryPoint:"smooth_",constants:{AXIS:S}}})))}resize(e,t){let s=this.device;for(let h of this.surface?.textures??[])h.destroy();let i=[],r=(h,p)=>{let v=s.createTexture({size:[e,t],format:h,usage:p});return i.push(v),v.createView()},o=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING,n=GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING,a=[r("rgba32float",o),r("rgba16float",o)],l=[r("rgba32float",n),r("rgba16float",n)],u=[r("rgba32float",n),r("rgba16float",n)],d=(h,p,v)=>{let g=this.smoothPipes[h],f=s.createBindGroup({layout:g.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.camera}},{binding:1,resource:p[0]},{binding:2,resource:p[1]},{binding:3,resource:v[0]},{binding:4,resource:v[1]}]});return{pipe:g,bind:f}};this.surface={width:e,height:t,textures:i,targets:a,depth:r("depth32float",GPUTextureUsage.RENDER_ATTACHMENT),smooth:[d(0,a,l),d(1,l,u),d(0,u,l),d(1,l,u)],read:s.createBindGroup({layout:this.surfaceLayout,entries:[{binding:0,resource:u[0]},{binding:1,resource:u[1]}]})}}fluid(e,t,s,i){let r=this.surface;if(this.filled=!1,!r||t.particlesOnly||!t.pieces.length)return;let o=e.beginRenderPass({colorAttachments:r.targets.map(a=>({view:a,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]})),depthStencilAttachment:{view:r.depth,depthLoadOp:"clear",depthStoreOp:"discard",depthClearValue:0}});o.setPipeline(this.fluidPipe),o.setBindGroup(0,s);for(let a of t.pieces)o.setBindGroup(1,i(a)),o.setBindGroup(2,this.gpu(a).grainBind),o.draw(4,a.count);o.end();let n=e.beginComputePass();for(let a of r.smooth)n.setPipeline(a.pipe),n.setBindGroup(0,a.bind),n.dispatchWorkgroups(Math.ceil(r.width/8),Math.ceil(r.height/8));n.end(),this.filled=!0}meshFor(e){let t=this.meshes.get(e.key);if(!t){let{vertices:s,indices:i}=e.binding.mesh,r=rt(this.device,new Float32Array(s),GPUBufferUsage.VERTEX),o=rt(this.device,i,GPUBufferUsage.INDEX);t={vertex:r,index:o,count:i.length},this.meshes.set(e.key,t)}return t}register(e,t,s){let i=this.device,r=e.count;this.writes.push({piece:e,start:e.start,end:e.start+r,stamp:++this.stamp}),this.writes.length>512&&this.writes.shift(),i.queue.writeBuffer(this.rest,e.start*16,t);let o=new Uint32Array(r*ve),n=e.binding.neighbours;for(let l=0;l<o.length;l++)o[l]=e.start+n[l];i.queue.writeBuffer(this.nbr,e.start*ve*4,o);let a=new Float32Array(r*8);for(let l=0;l<r;l++)a.set(s,l*8);i.queue.writeBuffer(this.skin,e.start*32,a),e.skinned!==!1&&this.meshFor(e),this.gpu(e)}copySkin(e,t,s){let i=this.device,r=i.createBuffer({size:s*32,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),o=i.createCommandEncoder();o.copyBufferToBuffer(this.skin,e*32,r,0,s*32),o.copyBufferToBuffer(r,0,this.skin,t*32,s*32),i.queue.submit([o.finish()]),r.destroy()}writeDust(e,t){this.device.queue.writeBuffer(this.dust,e*32,t)}release(e){this.pieces.get(e)?.uniform.destroy(),this.pieces.delete(e)}overwritten(e,t){return this.writes.some(s=>s.stamp>t&&e.some(i=>i!==s.piece&&i.start<s.end&&s.start<i.start+i.count))}beginReplay(e){let t=this.device;this.replaySkin??=t.createBuffer({size:this.skin.size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"replay skin"});let s=t.createCommandEncoder();s.copyBufferToBuffer(this.skin,0,this.replaySkin,0,this.skin.size),t.queue.submit([s.finish()]),this.replay={source:e,pieces:new Map}}endReplay(){for(let e of this.replay?.pieces.values()??[])e.uniform.destroy();this.replay=null}gpu(e){let t=this.replay?.pieces??this.pieces,s=t.get(e);if(s)return s;let i=this.device,r=this.replay?.source??this.sim,o=this.replay?this.replaySkin:this.skin,n=i.createBuffer({size:ki,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),a=(p,v)=>({binding:p,resource:{buffer:v}}),l=i.createBindGroup({layout:this.follow.getBindGroupLayout(0),entries:[a(0,r.posm),a(1,r.info),a(2,this.rest),a(3,this.nbr),a(4,o),a(5,n)]}),u=[a(0,r.posm),a(1,r.velu),a(2,r.info),a(3,this.rest),a(4,o),a(5,this.poses),a(6,n)],d=i.createBindGroup({layout:this.drawLayout,entries:u}),h=i.createBindGroup({layout:this.grainLayout,entries:[...u,a(7,r.dens),a(8,this.dust)]});return s={uniform:n,data:new Float32Array(ki/4),skinBind:l,drawBind:d,grainBind:h},t.set(e,s),s}prepare(e,t,s,i){let r=this.device;r.queue.writeBuffer(this.poses,0,t.poses);for(let n of t.pieces){let a=this.gpu(n),l=new Uint32Array(a.data.buffer);l[0]=n.start,l[1]=n.count,l[2]=(n.skinned===!1?0:1)|(t.followFrozen?2:0),l[3]=n.colour,a.data[4]=n.radius,a.data[5]=n.template.spacing;let u=n.proxy;a.data.set([u.dpos[0]-s[0],u.dpos[1]-s[1],u.dpos[2]-s[2],u.drawn],8);let d=ct[n.composition??n.template.composition];a.data[6]=1/(d.mantle==="gas"?13e3:d.mantle==="ice"?2500:1100),a.data[7]=Zo(n,d.mantle==="gas"),a.data.set([...Jr[d.core],1],12),a.data.set([...Jr[d.mantle],1],16);let h=n.clip;a.data.set(h?[h.normal[0],h.normal[1],h.normal[2],h.mode]:[0,0,0,0],20),r.queue.writeBuffer(a.uniform,0,a.data)}if(!t.live||!t.pieces.length)return;let o=e.beginComputePass(i?{timestampWrites:i}:void 0);o.setPipeline(this.follow);for(let n=0;n<(t.followPasses??1);n++)for(let a of t.pieces)o.setBindGroup(0,this.gpu(a).skinBind),o.dispatchWorkgroups(Math.ceil(a.count/64));o.end()}draw(e,t,s){if(t.particlesOnly){e.setPipeline(this.dotsPipe);for(let i of t.pieces)e.setBindGroup(1,s(i)),e.setBindGroup(2,this.gpu(i).grainBind),e.draw(4,i.count);return}e.setPipeline(this.skinPipe);for(let i of t.pieces){if(i.skinned===!1)continue;let r=this.meshFor(i);e.setBindGroup(1,s(i)),e.setBindGroup(2,this.gpu(i).drawBind),e.setVertexBuffer(0,r.vertex),e.setIndexBuffer(r.index,"uint32"),e.drawIndexed(r.count)}}drawLoose(e,t,s){if(!(t.particlesOnly||!t.pieces.length)){this.filled&&(e.setPipeline(this.surfacePipe),e.setBindGroup(1,this.surface.read),e.draw(3)),e.setPipeline(this.grainPipe);for(let i of t.pieces)e.setBindGroup(1,s(i)),e.setBindGroup(2,this.gpu(i).grainBind),e.draw(4,i.count*Bi);for(let i of t.pieces)i.clip&&(e.setPipeline(this.sectionPipe),e.setBindGroup(1,s(i)),e.setBindGroup(2,this.gpu(i).grainBind),e.draw(4,i.count))}}drawVapour(e,t,s){if(!(t.particlesOnly||!t.pieces.length)){e.setPipeline(this.vapourPipe);for(let i of t.pieces)e.setBindGroup(1,s(i)),e.setBindGroup(2,this.gpu(i).grainBind),e.draw(4,i.count)}}};var Ge="rgba16float",Ue="depth32float",Ke=4,Si=104,Ai=4,Jo={rock:0,earth:1,gas:2,ice:3,cloud:4},rs=class{constructor(e,t){this.canvas=t;this.device=e.device,this.context=t.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:this.device,format:this.format,alphaMode:"opaque"}),this.textures=new Nt(this.device),this.cameraBuf=this.device.createBuffer({size:this.cameraData.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.postBuf=this.device.createBuffer({size:(8+Ai*4)*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"clamp-to-edge",maxAnisotropy:16}),this.clampSampler=this.device.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:16})}canvas;device;context;format;textures;lods=[];ringMesh;cameraBuf;cameraData=new Float32Array(48);sampler;clampSampler;globalLayout;bodyLayout;globalBind;planetPipe;atmoPipe;ringPipe;atmoInsidePipe;sunPipe;promPipe;glarePipe;skyPipe;starsPipe;linesPipe;downPipe;upPipe;tonePipe;skyBind;starsBind;starCount=0;lineBuffers=new Map;maps=new Map;blank;bodyGpu=new Map;veils=new WeakMap;thinned=new WeakMap;width=0;height=0;colorMs;hdr;depth;bloom=[];bloomViews=[];downBinds=[];upBinds=[];toneBind;postBuf;exposure=1;effects;sprites;postData=new Float32Array(8+Ai*4);matter;async init(e){let t=["earth_day","earth_night","earth_clouds","earth_water","earth_normal","moon","moon_normal","mars","mars_normal","mars_height","mercury","mercury_normal","venus","jupiter","saturn","uranus","neptune","io","io_normal","europa","europa_normal","ganymede","ganymede_normal","callisto","callisto_normal","titan","enceladus","enceladus_normal","triton","triton_normal","pluto","pluto_normal","charon","charon_normal","vesta","vesta_normal","vesta_height","ceres","ceres_normal","ceres_height","pallas","pallas_normal","pallas_height","hygiea","hygiea_normal","hygiea_height","encke","encke_normal","encke_height"],s=/(_height|_clouds|_water|_night)$/,i=/_normal$/,r=0,o=t.length+3,n=new Map,a=t.slice(),l=async()=>{for(;;){let w=a.shift();if(!w)return;let b=s.test(w)?"gray":i.test(w)?"data":"color";n.set(w,await this.textures.load(`assets/tex/${w}.jpg`,b)),e(++r/o,"maps")}};await Promise.all([l(),l(),l(),l()]);let u=await this.textures.load("assets/tex/ring.png","color"),d=await this.textures.load("assets/tex/milkyway.jpg","color");e(++r/o,"stars");let h=new Float32Array(await(await fetch("assets/stars.bin")).arrayBuffer());e(++r/o,"shaders");let p=this.textures.solid([128,128,255,255]),v=this.textures.solid([0,0,0,255]),g=this.textures.solid([0,0,0,0],"r8unorm"),f=this.textures.solid([180,180,180,255]);this.blank={albedo:f,normal:p,aux:v,cloud:g,water:g,ring:v};let m=(w,b)=>w&&n.get(w)||b;for(let w of t){if(s.test(w)||i.test(w))continue;let b=w==="earth_day"?"earth":w==="earth_night"?"":w;b&&(b==="earth"?this.maps.set("earth_day",{albedo:m("earth_day",f),normal:m("earth_normal",p),aux:m("earth_night",v),cloud:m("earth_clouds",g),water:m("earth_water",g),ring:v}):this.maps.set(b,{albedo:m(b,f),normal:m(`${b}_normal`,p),aux:m(`${b}_height`,g),cloud:g,water:g,ring:b==="saturn"?u:v}))}this.effects=new Qt(this.device,this.cameraBuf,this.sampler),await this.effects.init(u,"assets/tex/ring.png"),this.lods=[12,24,48,96,160,280].map(w=>dr(this.device,w)),this.ringMesh=hr(this.device,720,1),await this.createPipelines(),this.sprites=new Jt(this.device,this.cameraBuf),await this.sprites.init(),this.matter=new is(this.device),await this.matter.init(this.globalLayout,this.bodyLayout,this.cameraBuf,Ge,Ue,Ke),this.width&&this.matter.resize(this.width,this.height),this.skyBind=this.device.createBindGroup({layout:this.skyPipe.getBindGroupLayout(1),entries:[{binding:0,resource:d}]});let y=this.device.createBuffer({size:h.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(y,0,h.buffer),this.starCount=h.length/5,this.starsBind=this.device.createBindGroup({layout:this.starsPipe.getBindGroupLayout(1),entries:[{binding:0,resource:{buffer:y}}]}),e(1,"shaders")}async createPipelines(){let e=this.device,t=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;this.globalLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:t,buffer:{}},{binding:1,visibility:t,sampler:{}},{binding:2,visibility:t,sampler:{}}]});let s=(g,f=t)=>({binding:g,visibility:f,texture:{}});this.bodyLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:t,buffer:{}},s(1),s(2),s(3),s(4),s(5),s(6)]}),this.globalBind=e.createBindGroup({layout:this.globalLayout,entries:[{binding:0,resource:{buffer:this.cameraBuf}},{binding:1,resource:this.sampler},{binding:2,resource:this.clampSampler}]});let i=e.createPipelineLayout({bindGroupLayouts:[this.globalLayout,this.bodyLayout]}),r={count:Ke},o=[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x3"}]}],n=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}],a={color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},l={format:Ue,depthWriteEnabled:!0,depthCompare:"greater"},u={format:Ue,depthWriteEnabled:!1,depthCompare:"greater-equal"},d={format:Ue,depthWriteEnabled:!1,depthCompare:"always"},h=(g,f,m)=>{let y=e.createShaderModule({code:g});return e.createRenderPipelineAsync({layout:f,vertex:{module:y,entryPoint:"vs",buffers:m.buffers},fragment:{module:y,entryPoint:"fs",targets:[{format:Ge,blend:m.blend}],constants:m.constants},primitive:{topology:m.topology??"triangle-list",cullMode:m.cull??"none"},depthStencil:m.depth,multisample:r})};[this.planetPipe,this.atmoPipe,this.atmoInsidePipe,this.ringPipe,this.sunPipe,this.promPipe,this.glarePipe]=await Promise.all([h(pr,i,{buffers:o,depth:l,cull:"back"}),h(ci,i,{buffers:o,blend:a,depth:u,cull:"back"}),h(ci,i,{buffers:o,blend:a,depth:d,cull:"front"}),h(fr,i,{buffers:n,blend:a,depth:u}),h(mr,i,{buffers:o,depth:l,cull:"back"}),h(vr,i,{buffers:o,blend:a,depth:d,cull:"back"}),h(gr,e.createPipelineLayout({bindGroupLayouts:[this.globalLayout]}),{blend:a,depth:d,topology:"triangle-strip"})]),[this.skyPipe,this.starsPipe,this.linesPipe]=await Promise.all([h(br,"auto",{depth:d}),h(yr,"auto",{blend:a,depth:d,topology:"triangle-strip"}),h(xr,"auto",{blend:a,depth:u,topology:"triangle-strip"})]);let p=(g,f,m,y)=>{let w=e.createShaderModule({code:g});return e.createRenderPipelineAsync({layout:"auto",vertex:{module:w,entryPoint:"vs"},fragment:{module:w,entryPoint:f,targets:[{format:m,blend:y}]}})},v={color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}};[this.downPipe,this.upPipe,this.tonePipe]=await Promise.all([p(ui,"down",Ge),p(ui,"up",Ge,v),p(wr,"fs",this.format)]),this.device.queue.writeBuffer(this.cameraBuf,0,this.cameraData)}resize(e,t){if(e===this.width&&t===this.height)return;this.width=e,this.height=t,this.canvas.width=e,this.canvas.height=t;let s=this.device;for(let l of[this.colorMs,this.hdr,this.depth,...this.bloom])l?.destroy();let i=(l,u,d,h,p=1)=>s.createTexture({size:[u,d],format:l,usage:h,sampleCount:p});this.colorMs=i(Ge,e,t,GPUTextureUsage.RENDER_ATTACHMENT,Ke),this.hdr=i(Ge,e,t,GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING),this.depth=i(Ue,e,t,GPUTextureUsage.RENDER_ATTACHMENT,Ke),this.bloom=[];let r=e,o=t;for(let l=0;l<6;l++)r=Math.max(1,r>>1),o=Math.max(1,o>>1),this.bloom.push(i(Ge,r,o,GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING));this.bloomViews=this.bloom.map(l=>l.createView()),this.matter?.resize(e,t);let n=(l,u)=>s.createBindGroup({layout:l.getBindGroupLayout(0),entries:[{binding:0,resource:u},{binding:1,resource:this.clampSampler}]}),a=this.hdr.createView();this.downBinds=this.bloomViews.map((l,u)=>n(this.downPipe,u===0?a:this.bloomViews[u-1])),this.upBinds=this.bloomViews.slice(1).map(l=>n(this.upPipe,l)),this.toneBind=s.createBindGroup({layout:this.tonePipe.getBindGroupLayout(0),entries:[{binding:0,resource:a},{binding:1,resource:this.bloomViews[0]},{binding:2,resource:this.clampSampler},{binding:3,resource:{buffer:this.postBuf}}]})}mapsFor(e){let t=e.def.appearance.map;return{key:t??"",maps:t&&this.maps.get(t)||this.blank}}gpuFor(e){let t=this.bodyGpu.get(e),{key:s,maps:i}=this.mapsFor(e);if(t&&t.mapsKey===s)return t;let r=t?.uniform??this.device.createBuffer({size:Si*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),o=this.device.createBindGroup({layout:this.bodyLayout,entries:[{binding:0,resource:{buffer:r}},{binding:1,resource:i.albedo},{binding:2,resource:i.normal},{binding:3,resource:i.aux},{binding:4,resource:i.cloud},{binding:5,resource:i.water},{binding:6,resource:i.ring}]});return t={uniform:r,bind:o,data:new Float32Array(Si),mapsKey:s},this.bodyGpu.set(e,t),t}collect(e){let t=new Set(e);for(let[s,i]of this.bodyGpu)t.has(s)||(i.uniform.destroy(),this.bodyGpu.delete(s))}ease(e,t,s,i){let r=e.get(t),o=r===void 0?s:r+O(s-r,-i,i);return e.set(t,o),o}writeBody(e,t,s){let i=this.gpuFor(e),r=i.data,o=e.orientation,n=Ae(o),a=$(o,[1,0,0]),l=$(o,[0,1,0]),u=$(o,[0,0,1]),d=e.drawn;r.set([a[0]*d,a[1]*d,a[2]*d,0,l[0]*d,l[1]*d,l[2]*d,0,u[0]*d,u[1]*d,u[2]*d,0,s[0],s[1],s[2],1],0);let h=e.ringPole??[0,0,1];r.set([a[0],a[1],a[2],0,l[0],l[1],l[2],0,h[0],h[1],h[2],0],16);let p=t.sun,v=[0,0,1],g=1,f=.0047;if(p&&p!==e){let K=x(p.pos,e.pos),H=A(K)||1;v=[K[0]/H,K[1]/H,K[2]/H],g=1.55*O((149597870700/H)**.22,.55,1.5),f=Math.asin(Math.min(.9,p.radius/H))}else p||(v=G(x(t.view.pos,e.dpos)),v=G([v[0]+.45,v[1]+.2,v[2]+.55]),g=1);let m=$(n,v);r.set([m[0],m[1],m[2],g],28);let y=$(n,x(t.view.pos,e.dpos));r.set([y[0]/d,y[1]/d,y[2]/d,A(y)/d],32);let w=e.def.appearance,b=e.def.kind==="asteroid"||e.def.kind==="comet"||e.def.kind==="dwarf"&&w.height?5:Jo[w.style]??0,B=0,k=0;w.height==="mars_height"?(B=29400/e.def.radius,k=8200/29400):w.height&&(B=e.def.kind==="comet"?.7025:.2409,k=128/255),r.set([b,w.flattening??0,B,k],36);let M=Math.abs(e.spinRate)*t.simPerFrame,S=b===1?t.time/(86400*14)%1:b===4?t.time/(86400*4)%1:0;r.set([t.realTime,S,f,M],40);let C=!!w.rings;r.set([669e5/58232e3,141e6/58232e3,t.ringFade,C?1:0],44);let E=0;if(p&&e!==p&&!e.matter){let K=[];for(let H of t.bodies){if(H===e||H===p||H.def.kind==="star"||H.hidden)continue;let se=x(H.pos,e.pos),re=A(se),ge=L(se,v);ge<-H.radius||Math.sqrt(Math.max(0,re*re-ge*ge))>H.radius+e.radius+ge*Math.tan(f)*1.2||K.push({d:re,c:H})}K.sort((H,se)=>H.d-se.d);for(let{c:H}of K.slice(0,6)){let se=$(n,x(H.pos,e.pos));r.set([se[0]/e.radius,se[1]/e.radius,se[2]/e.radius,H.radius/e.radius],52+E*4),E++}}let q=w.atmosphere?0:1,D=this.ease(this.veils,e,O(e.hurt*2-.15,0,1),Math.abs(t.simPerFrame)/3e3);r.set([E,0,q,D],48);let I=w.atmosphere,T=e.def.radius;if(I){r.set([I.rayleigh[0]*T,I.rayleigh[1]*T,I.rayleigh[2]*T,I.rayleighH/T],76),r.set([I.mie*I.mieColor[0]*T,I.mie*I.mieColor[1]*T,I.mie*I.mieColor[2]*T,I.mieH/T],80);let K=t.simPerFrame?Math.max(Math.abs(t.simPerFrame)/500,.02):0,H=this.ease(this.thinned,e,Y(.01,.12,e.hurt),K);r.set([I.height/T,I.g,w.style==="earth"?1:0,1-H],84)}else r.fill(0,76,88);r.fill(0,88,Si),r.set([Math.max(w.molten??0,e.glow),e.frost,0,0],96),r.set(w.tint??[1,1,1,0],100);let N=e.parentBody;if(p&&N&&N.def.kind==="planet"){let K=x(N.pos,e.pos),H=A(K)||1,se=[K[0]/H,K[1]/H,K[2]/H],re=$(n,se),ge=.5*(1-L(G(x(p.pos,N.pos)),se)),xe=N.def.appearance.color;r.set([re[0],re[1],re[2],0,xe[0],xe[1],xe[2],.48*(N.radius/H)**2*ge*g],88)}return this.device.queue.writeBuffer(i.uniform,0,r),i}render(e){if(!this.width)return;let t=this.device,s=G(e.view.forward),i=G(_(s,e.view.up)),r=_(i,s),o=Math.tan(e.view.fovY/2),n=o*(this.width/this.height),a=2*o/this.height,l=[],u=1/0;for(let U of e.bodies){if(U.hidden)continue;let j=x(U.dpos,e.view.pos),de=A(j),bt=U.def.appearance.rings?2.45:1.2,yt=U.drawn*bt;if(u=Math.min(u,Math.max(de-U.drawn*1.01,U.drawn*.002)),U.def.appearance.rings){let Uo=$(U.orientation,[0,0,1]),ri=L(j,Uo),or=Math.sqrt(Math.max(0,de*de-ri*ri))/U.drawn,Oo=Math.max(0,66900/58232-or,or-141e3/58232)*U.drawn;u=Math.min(u,Math.max(Math.hypot(ri,Oo),3))}let Vt=L(j,s),To=L(j,i),Ro=L(j,r);if(Vt<-yt||Math.abs(To)>Vt*n+yt*Math.hypot(1,n)||Math.abs(Ro)>Vt*o+yt*Math.hypot(1,o))continue;let Eo=U.drawn/Math.max(de,U.drawn)/a;l.push({b:U,rel:j,dist:de,px:Eo})}l.sort((U,j)=>j.dist-U.dist);let d=O(u*.2,.5,1e4),h=cr(e.view.fovY,this.width/this.height,d),p=lr(h,ur(i,r,s)),v=this.cameraData;v.set(p,0),v.set([i[0],i[1],i[2],n,r[0],r[1],r[2],o,s[0],s[1],s[2],d],16),v.set([this.width,this.height,1/this.width,1/this.height],28);let g=e.sun,f=[0,0,0],m=0,y=8,w=0,b=0;if(g){f=x(g.dpos,e.view.pos),m=g.drawn;let U=Math.asin(Math.min(.99,g.drawn/A(f))),j=Y(Math.log(.008),Math.log(.28),Math.log(U));y=Math.exp(Math.log(3.6)*(1-j)+Math.log(1.15)*j),w=1.5*(1-j)+.22*j,b=this.sunVisibility(e,f,U)}v.set([f[0],f[1],f[2],m],32),v.set([e.realTime,this.exposure,a,e.proportional],36);let B=g?.def.appearance.tint,k=B?[1-B[3]*.5+B[0]*B[3]*.5,.955*(1-B[3]*.5)+B[1]*B[3]*.5,.9*(1-B[3]*.5)+B[2]*B[3]*.5]:[1,.955,.9];v.set([k[0],k[1],k[2],y],40),v.set([b,w,1,g?1:0],44),t.queue.writeBuffer(this.cameraBuf,0,v);let M=new Map;for(let U of l)M.set(U.b,this.writeBody(U.b,e,U.rel));let S=e.matter?.view.pieces??[],C=new Set(S.filter(U=>U.clip).map(U=>U.uid)),E=new Map;for(let U of S)E.set(U,this.writeBody(U.proxy,e,x(U.proxy.dpos,e.view.pos)).bind);let q=[],D=new Set;for(let U of e.lines){if(U.count<2)continue;let j=this.lineBuffers.get(U.key),de=U.count*16;if(!j||j.size<de){j?.points.destroy(),j?.style.destroy();let bt=t.createBuffer({size:de,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),yt=t.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),Vt=t.createBindGroup({layout:this.linesPipe.getBindGroupLayout(1),entries:[{binding:0,resource:{buffer:yt}},{binding:1,resource:{buffer:bt}}]});j={points:bt,style:yt,bind:Vt,size:de},this.lineBuffers.set(U.key,j)}t.queue.writeBuffer(j.points,0,U.points.buffer,U.points.byteOffset,de),D.add(U.key),t.queue.writeBuffer(j.style,0,new Float32Array([...U.color,U.width,0,0,0])),q.push({bind:j.bind,segments:U.count-1})}if(this.bodyGpu.size>e.bodies.length+S.length+24&&this.collect([...e.bodies,...S.map(U=>U.proxy)]),this.lineBuffers.size>D.size*2+16)for(let[U,j]of this.lineBuffers)D.has(U)||(j.points.destroy(),j.style.destroy(),this.lineBuffers.delete(U));this.effects.prepare({camPos:e.view.pos,camRight:i,camForward:s,time:e.time,realTime:e.realTime,bodies:e.bodies.filter(U=>U.hurt<.2),sun:e.sun,scale:e.scale,pixelAngle:a,wideFade:e.wideFade,belt:e.belt}),e.sprites&&this.sprites.upload(e.sprites);let I=t.createCommandEncoder();e.matter&&(e.matter.encode(I),this.matter.prepare(I,e.matter.view,e.view.pos),this.matter.fluid(I,e.matter.view,this.globalBind,U=>E.get(U)));let T=I.beginRenderPass({colorAttachments:[{view:this.colorMs.createView(),resolveTarget:this.hdr.createView(),loadOp:"clear",storeOp:"discard",clearValue:[0,0,0,1]}],depthStencilAttachment:{view:this.depth.createView(),depthLoadOp:"clear",depthStoreOp:"discard",depthClearValue:0}}),N=!!e.matter?.view.particlesOnly;N||(T.setPipeline(this.skyPipe),T.setBindGroup(0,this.globalBindFor(this.skyPipe,!0)),T.setBindGroup(1,this.skyBind),T.draw(3),T.setPipeline(this.starsPipe),T.setBindGroup(0,this.globalBindFor(this.starsPipe,!1)),T.setBindGroup(1,this.starsBind),T.draw(4,this.starCount));let K=(U,j)=>{let de=U>500?4:U>150?3:U>45?2:U>12?1:0;return j.def.appearance.height&&U>20&&(de=Math.max(de,U>700?5:U>250?4:3)),this.lods[de]},H=U=>{T.setVertexBuffer(0,U.vertex),T.setIndexBuffer(U.index,"uint32"),T.drawIndexed(U.count)};T.setBindGroup(0,this.globalBind);for(let U=l.length-1;U>=0;U--){let j=l[U];N||j.px<.3||j.b.matter||j.b.def.kind==="blackhole"||(T.setPipeline(j.b.def.appearance.style==="star"?this.sunPipe:this.planetPipe),T.setBindGroup(0,this.globalBind),T.setBindGroup(1,M.get(j.b).bind),H(K(j.px,j.b)))}if(e.matter&&S.length&&(T.setBindGroup(0,this.globalBind),this.matter.draw(T,e.matter.view,U=>E.get(U))),N||this.effects.drawOpaque(T),e.sprites&&this.sprites.drawOpaque(T),!N&&q.length){T.setPipeline(this.linesPipe),T.setBindGroup(0,this.globalBindFor(this.linesPipe,!1));for(let U of q)T.setBindGroup(1,U.bind),T.draw(4,U.segments)}let se=U=>{let j=U.b.def.appearance;if(N||U.px<1||!j.atmosphere||C.has(U.b.uid))return;let de=U.dist<U.b.drawn*(1+j.atmosphere.height/U.b.def.radius*1.06);T.setPipeline(de?this.atmoInsidePipe:this.atmoPipe),T.setBindGroup(0,this.globalBind),T.setBindGroup(1,M.get(U.b).bind),H(K(U.px,U.b))},re=U=>{let j=U.b.def.appearance;N||U.px<1||(j.rings&&(T.setPipeline(this.ringPipe),T.setBindGroup(0,this.globalBind),T.setBindGroup(1,M.get(U.b).bind),H(this.ringMesh)),j.style==="star"&&U.dist<U.b.drawn*16&&(T.setPipeline(this.promPipe),T.setBindGroup(0,this.globalBind),T.setBindGroup(1,M.get(U.b).bind),H(this.lods[1])))};if(e.matter&&S.length)l.forEach(se),T.setBindGroup(0,this.globalBind),this.matter.drawLoose(T,e.matter.view,U=>E.get(U)),l.forEach(re);else for(let U of l)se(U),re(U);N||this.effects.drawTransparent(T),e.sprites&&this.sprites.drawTransparent(T),e.matter&&S.length&&(T.setBindGroup(0,this.globalBind),this.matter.drawVapour(T,e.matter.view,U=>E.get(U))),!N&&g&&w*b>.001&&(T.setPipeline(this.glarePipe),T.setBindGroup(0,this.globalBind),T.draw(4)),T.end();for(let U=0;U<this.bloom.length;U++){let j=I.beginRenderPass({colorAttachments:[{view:this.bloomViews[U],loadOp:"clear",storeOp:"store"}]});j.setPipeline(this.downPipe),j.setBindGroup(0,this.downBinds[U]),j.draw(3),j.end()}for(let U=this.bloom.length-2;U>=0;U--){let j=I.beginRenderPass({colorAttachments:[{view:this.bloomViews[U],loadOp:"load",storeOp:"store"}]});j.setPipeline(this.upPipe),j.setBindGroup(0,this.upBinds[U]),j.draw(3),j.end()}let ge=this.postData;ge.fill(0),ge.set([this.exposure,.011,e.realTime%100,e.fade,N?0:e.flash??0,this.width/this.height,0,0]);let xe=0;for(let U of N?[]:e.lenses??[]){if(xe>=Ai)break;let j=L(U.rel,s);if(j<=U.radius)continue;let de=.5+L(U.rel,i)/(j*n*2),bt=.5-L(U.rel,r)/(j*o*2);ge.set([de,bt,U.radius/(j*o*2),1],8+xe*4),xe++}t.queue.writeBuffer(this.postBuf,0,ge);let jt=I.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),loadOp:"clear",storeOp:"store"}]});jt.setPipeline(this.tonePipe),jt.setBindGroup(0,this.toneBind),jt.draw(3),jt.end(),t.queue.submit([I.finish()])}autoBinds=new Map;globalBindFor(e,t){let s=this.autoBinds.get(e);if(!s){let i=[{binding:0,resource:{buffer:this.cameraBuf}}];t&&i.push({binding:1,resource:this.sampler}),s=this.device.createBindGroup({layout:e.getBindGroupLayout(0),entries:i}),this.autoBinds.set(e,s)}return s}sunVisibility(e,t,s){let i=A(t),r=G(t),o=1;for(let n of e.bodies){if(n===e.sun||n.hidden)continue;let a=x(n.dpos,e.view.pos),l=A(a);if(l>i)continue;let u=Math.asin(Math.min(1,n.drawn/l)),d=Math.acos(O(L(a,r)/l,-1,1));if(d>=s+u)continue;let h=Math.min(1,u*u/(s*s)),p=Math.abs(u-s),v=d<=p?1-h:1-h+h*Y(p,s+u,d);o*=v}return o}};var en=0,tn=()=>++en;function ye(c,e=c.id){let[t,s,,i]=c.rotation;return{id:e,def:c,mass:c.mass,radius:c.radius,pos:[0,0,0],vel:[0,0,0],frame:He(t,s),spin:0,spinRate:i*Math.PI/180/86400,orientation:[0,0,0,1],dpos:[0,0,0],factor:1,drawn:c.radius,wide:0,parentBody:null,childWeight:0,capped:1,alive:!0,hidden:!1,omega:[0,0,0],uid:tn(),matter:!1,fragment:!1,hurt:0,frost:0,glow:0}}var Xe=class{bodies=[];index=new Map;onRails=!0;serial=0;constructor(e=!0){if(e)for(let t of ni)this.add(ye(t))}add(e){return this.index.has(e.id)&&(e.id=`${e.id}-${++this.serial}`),this.bodies.push(e),this.index.set(e.id,e),e}remove(e){e.alive=!1,this.index.delete(e.id);let t=this.bodies.indexOf(e);t>=0&&this.bodies.splice(t,1)}clear(){for(let e of this.bodies)e.alive=!1;this.bodies=[],this.index.clear()}get(e){return this.index.get(e)}get sun(){let e;for(let t of this.bodies)t.def.kind==="star"&&(!e||t.mass>e.mass)&&(e=t);return e}updateEphemeris(e){let t=Wt(e);for(let s of this.bodies){let i=t.get(s.id);i&&(s.pos=i.pos,s.vel=i.vel,s.spin=Br(s.def.id,e),this.orient(s))}}orient(e){e.orientation=Te(e.frame,Ne([0,0,1],e.spin))}nearest(e){let t=null;for(let s of this.bodies){if(s.hidden)continue;let i=A(x(s.dpos,e))-s.drawn;(!t||i<t.distance)&&(t={body:s,distance:i})}return t}};var Le=[1,60,600,3600,21600,86400,432e3,2592e3,31557600],os=class{time;paused=!1;userRate=null;auto=86400;rate=86400;achieved=86400;ceiling=1/0;slow=1/0;event=null;overruled=!1;constructor(e){this.time=e}reset(e){this.auto=e,this.rate=this.paused?0:e}setRate(e){this.userRate=e,this.slow=1/0,this.event!==null&&(this.overruled=!0),this.event=null}setEvent(e){e===null&&(this.overruled=!1),this.event=this.overruled?null:e}update(e,t){let s=1-Math.exp(-e*1.6);this.auto=Math.exp(Math.log(this.auto)+(Math.log(t)-Math.log(this.auto))*s),Math.abs(this.auto/t-1)<.01&&(this.auto=t);let i=this.event??this.userRate??this.auto;return i=Math.min(i,this.ceiling,this.slow),this.rate=this.paused?0:i,this.rate}advance(e,t){if(this.time+=e,t>0&&!this.paused){let s=e/t;this.achieved=this.achieved<=0||!Number.isFinite(this.achieved)?s:this.achieved+(s-this.achieved)*Math.min(1,t*4)}}stepIndex(e=this.userRate??this.auto){let t=0;for(let s=1;s<Le.length;s++)Math.abs(Math.log(Le[s]/e))<Math.abs(Math.log(Le[t]/e))&&(t=s);return t}};var Qe=40*Math.PI/180,_e=124e9,sn=75e11,Ot=[0,0,1],eo=669e5/58232e3,to=141e6/58232e3;function Gi(c){if(c.def.kind==="star")return .1;if(c.def.kind==="comet")return 2;let e=c.def.appearance,t=e.style==="earth"?.2:e.style==="gas"?.28:e.style==="cloud"?.25:.3;return e.atmosphere&&(t=Math.max(t,e.atmosphere.height/c.def.radius*1.15)),t}var Bt=(c,e)=>[Math.cos(e)*Math.cos(c),Math.cos(e)*Math.sin(c),Math.sin(e)],qe=c=>[Math.atan2(c[1],c[0]),Math.asin(O(c[2]/(A(c)||1),-1,1))],ut=64,ns=class{constructor(e,t){this.world=e;this.scale=t}world;scale;pos=[0,-1e11,5e10];forward=[0,1,0];mode="orbit";target=null;az=-1.95;el=.5;dist=_e;goal=_e;zoom=1;zoomGoal=1;spinAz=0;spinEl=0;dragging=!1;lookBlend=0;lookFrom=[0,1,0];flight=null;vel=[0,0,0];anchor=null;anchorPrev=[0,0,0];anchorWeight=0;aim=[0,0,0];aimGoal=[0,0,0];keys=new Set;pin=null;movedAt=-1e9;up=[0,0,1];save(){let{mode:e,target:t,az:s,el:i,dist:r,goal:o,zoom:n,zoomGoal:a,aim:l,aimGoal:u,pos:d,forward:h,up:p,pin:v,movedAt:g,anchor:f,anchorPrev:m,anchorWeight:y}=this;return()=>{Object.assign(this,{mode:e,target:t,az:s,el:i,dist:r,goal:o,zoom:n,zoomGoal:a,aim:l,aimGoal:u,pos:d,forward:h,up:p,pin:v,movedAt:g,anchor:f,anchorPrev:m,anchorWeight:y}),this.flight=null,this.lookBlend=0,this.spinAz=this.spinEl=0,this.vel=[0,0,0]}}setWorld(e){this.world=e;let t=s=>s?e.get(s.id)??null:null;this.flight&&(this.flight.from=t(this.flight.from),this.flight.to=t(this.flight.to)),this.target=t(this.target),this.anchor=t(this.anchor)}pullBack(e,t){this.mode==="orbit"&&this.target===e&&!this.dragging&&(this.goal=Math.max(this.goal,t))}lead(e){this.aimGoal=e}settleLead(){this.aim=this.aimGoal}centred(){this.aim=[0,0,0],this.aimGoal=[0,0,0]}offset(){let e=this.target,t=A(this.aim);if(!e||t<1)return[0,0,0];let s=Math.max(0,.55*(this.dist-2*this.minDistance(e)));return t>s?P(this.aim,s/t):this.aim}retarget(e){this.mode!=="script"&&(this.flight=null,this.adopt(e))}get dragged(){return this.dragging}follow(e,t){this.mode==="orbit"&&this.target===e&&!this.dragging?this.goal=Math.max(t,this.minDistance(e)):this.mode==="flight"&&this.flight.to===e&&this.flight.custom&&(this.flight.custom.dist=t)}hub(){if(this.pin)return this.pin;let e=this.world.bodies.filter(i=>i.def.kind==="star"&&!i.hidden);if(e.length===1)return e[0].dpos;let t=0,s=[0,0,0];for(let i of e.length?e:this.world.bodies)i.hidden||(s=R(s,i.dpos,i.mass),t+=i.mass);return t>0?P(s,1/t):[0,0,0]}overviewBase(){return Math.exp(Math.log(_e)*(1-this.scale.proportional)+Math.log(sn)*this.scale.proportional)}center(e){return e?e.dpos:this.hub()}minDistance(e){return e.radius*(1+Gi(e))}get flightTarget(){return this.flight?this.flight.to:void 0}focus(){return this.mode==="flight"?this.flight.to:this.mode==="orbit"?this.target:this.anchor}dragGain(){return this.mode==="free"?.0032:this.target?.0052*O(1-this.target.drawn/this.dist,.1,1):.0052}dragStart(){this.movedAt=performance.now(),this.aimGoal=this.aim,this.mode==="flight"&&this.endFlight(),this.dragging=!0,this.spinAz=this.spinEl=0}drag(e,t,s){if(this.mode==="script")return;let i=this.dragGain();if(this.mode==="free"){let o=this.up,n=G(_([0,1,0],o)),a=_(o,n),[l,u]=qe([L(this.forward,n),L(this.forward,a),L(this.forward,o)]),d=Bt(l+e*i,O(u+t*i,-1.52,1.52));this.forward=z(z(P(n,d[0]),P(a,d[1])),P(o,d[2]));return}this.az-=e*i,this.el=O(this.el+t*i,-1.5,1.5);let r=Math.max(s,1/120);this.spinAz=-e*i/r,this.spinEl=t*i/r}dragEnd(){this.dragging=!1}stopSpin(){this.spinAz=this.spinEl=0}wheel(e){if(this.mode==="script")return;this.movedAt=performance.now(),this.aimGoal=this.aim,this.mode==="flight"&&this.endFlight();let t=Math.exp(O(e,-400,400)*.0013);if(this.mode==="free"){let s=this.altitude();this.vel=R(this.vel,this.forward,-Math.sign(e)*O(s*.7,40,3e11));return}if(this.target){let s=Math.max(this.target.radius,Math.min(this.target.drawn,this.goal*.9)),i=this.target.radius*Gi(this.target);this.goal=O(s+Math.max(i,(this.goal-s)*t),this.minDistance(this.target),3e13)}else this.zoomGoal=O(this.zoomGoal*t,.02,3.5)}arrival(e,t){if(!e){let[d]=qe(x(this.pos,this.hub()));return{dir:Bt(d,.5),dist:this.overviewBase()}}let s=G(x(this.pos,e.dpos));if(e.def.kind==="star"){let[d]=qe(s);return{dir:Bt(d,.18),dist:e.radius*4.6}}let i=this.world.sun,r=i?G(x(i.pos,e.pos)):s;if(e.def.appearance.plume)return this.plumeArrival(e,r,t??s,t?.6:.06);if(e.def.appearance.rings){let d=ot(e.frame);L(d,r)<0&&(d=P(d,-1));let h=G(R(r,d,-L(r,d))),p=G(R(P(pe(h,d,.95),Math.cos(.36)),d,Math.sin(.36))),v=G(R(P(pe(h,d,-.95),Math.cos(.36)),d,Math.sin(.36)));return{dir:L(p,s)>L(v,s)?p:v,dist:e.radius*6.4}}let o=G([r[0],r[1],0]),n=G(z(pe(o,Ot,1.08),[0,0,.24])),a=G(z(pe(o,Ot,-1.08),[0,0,.24])),l=L(n,s)>L(a,s)?n:a,u=e.def.kind==="comet"?16:5.2;return{dir:l,dist:e.radius*u}}plumeArrival(e,t,s,i){let r=xt.find(m=>m.body===e.def.id),o=r.lat*Math.PI/180,n=r.lon*Math.PI/180,a=e.def.id==="enceladus",l=a?[0,0,-1]:[Math.cos(o)*Math.cos(n),Math.cos(o)*Math.sin(n),Math.sin(o)],u=$(e.orientation,l),d=e.def.parent?this.world.get(e.def.parent):void 0,h=d?G(x(d.pos,e.pos)):null,p=Math.cos(a?2.45:1.8),v=s,g=-1/0,f=900;for(let m=0;m<f;m++){let y=1-2*(m+.5)/f,w=m*2.399963,b=Math.sqrt(1-y*y),B=[b*Math.cos(w),b*Math.sin(w),y],k=-5*(L(B,u)+.05)**2-2.6*(L(B,t)-p)**2-2*Math.max(0,Math.abs(y)-.55)+i*L(B,s);h&&L(B,h)<-.72&&(k-=1.5),k>g&&(g=k,v=B)}return{dir:v,dist:e.radius*(a?6.4:4.6)}}flyTo(e,t){let s=this.mode==="orbit"?this.target:this.nearestBody(),i=x(this.pos,this.center(s)),r=Math.max(A(i),1),o=t??this.arrival(e),n=A(x(this.center(e),this.center(s))),a=o.dist,l=Math.max(0,Math.log(.55*n/Math.sqrt(r*a))),u=new Float64Array(ut+1),d=p=>Math.exp(Math.log(r)*(1-p)+Math.log(a)*p+l*Math.sin(Math.PI*p));for(let p=1;p<=ut;p++)u[p]=u[p-1]+d((p-.5)/ut);for(let p=1;p<=ut;p++)u[p]/=u[ut];let h=Math.abs(Math.log(a/r))+2*l;this.flight={from:s,to:e,startRel:i,startFwd:this.forward,altitude:r,endDist:a,bulge:l,table:u,t:0,duration:t?O(1.1+.14*h,1.2,2.6):O(1.7+.2*h,1.8,4.6),custom:t},this.mode="flight",this.centred(),this.spinAz=this.spinEl=0,this.lookBlend=0,this.vel=[0,0,0]}endFlight(){let e=this.flight;if(!e)return;this.flight=null;let t=this.center(e.to),s=x(this.pos,t);A(s)<e.endDist*3.5?this.adopt(e.to):(this.mode="free",this.anchor=null)}adopt(e){this.centred();let t=x(this.pos,this.center(e));this.mode="orbit",this.target=e,[this.az,this.el]=qe(t),this.dist=this.goal=A(t),this.zoom=this.zoomGoal=e?1:this.dist/this.overviewBase(),this.lookFrom=this.forward,this.lookBlend=1}place(e,t,s,i){this.centred(),this.flight=null,this.mode="orbit",this.target=e,this.az=t,this.el=s,this.dist=this.goal=i,this.zoom=this.zoomGoal=e?1:i/this.overviewBase(),this.lookBlend=0,this.spinAz=this.spinEl=0,this.vel=[0,0,0]}nearestBody(){let e=null,t=1/0;for(let s of this.world.bodies){if(s.hidden)continue;let i=(A(x(s.dpos,this.pos))-s.drawn)/s.drawn;i<t&&(t=i,e=s)}return t<60?e:null}altitude(){let e=1/0;for(let t of this.world.bodies){if(t.hidden)continue;let s=x(this.pos,t.dpos),i=A(s);if(e=Math.min(e,i-t.drawn),t.def.appearance.rings){let r=ot(t.frame),o=L(s,r),n=A(R(s,r,-o))/t.drawn,a=Math.max(eo-n,n-to,0)*t.drawn;e=Math.min(e,Math.hypot(o,a)+60)}}return Number.isFinite(e)?Math.max(e,1):1e10}shareRingMotion(e){for(let t of this.world.bodies){if(!t.def.appearance.rings||t.hidden)continue;let s=x(this.pos,t.dpos),i=ot(t.frame),r=L(s,i),o=A(R(s,i,-r)),n=o/t.drawn;if(n<eo*.97||n>to*1.03)continue;let a=1-Y(.002,.02,Math.abs(r)/t.drawn);if(a<=0)continue;let l=Math.sqrt(F*t.mass/(o*o*o)),u=pe(s,i,l*e*a);this.pos=z(t.dpos,u),this.forward=pe(this.forward,i,l*e*a),this.mode==="orbit"&&this.target===t&&([this.az,this.el]=qe(u))}}update(e,t){if(this.mode==="script")return;let s=["KeyW","KeyA","KeyS","KeyD","KeyQ","KeyE","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].some(i=>this.keys.has(i));s&&(this.movedAt=performance.now()),s&&this.mode!=="free"&&(this.mode==="flight"&&(this.flight=null),this.mode="free",this.lookBlend=0,this.anchor=this.nearestBody(),this.anchor&&(this.anchorPrev=this.anchor.dpos),this.vel=[0,0,0]),this.mode==="flight"?this.fly(e):this.mode==="orbit"?this.orbit(e):this.drift(e),this.mode!=="flight"&&t!==0&&this.shareRingMotion(t),this.alignUp(e)}alignUp(e){let t=Ot;if(this.mode==="free")for(let i of this.world.bodies){if(!i.def.appearance.rings||i.hidden)continue;let r=x(this.pos,i.dpos),o=ot(i.frame);o[2]<0&&(o=P(o,-1));let n=L(r,o),a=A(R(r,o,-n))/i.drawn,l=(1-Y(.03,.3,Math.abs(n)/i.drawn))*Y(1,1.15,a)*(1-Y(2.4,2.9,a));l>0&&(t=G(z(P(Ot,1-l),P(o,l))))}let s=1-Math.exp(-e*1.3);this.up=G(z(this.up,P(x(t,this.up),s)))}orbit(e){if(this.dragging)this.spinAz*=Math.exp(-e*14),this.spinEl*=Math.exp(-e*14);else{this.az+=this.spinAz*e,this.el=O(this.el+this.spinEl*e,-1.5,1.5);let s=Math.exp(-e*5.5);this.spinAz*=s,this.spinEl*=s}let t=1-Math.exp(-e*9);if(this.target){if(!this.target.alive){this.adopt(null);return}this.goal=Math.max(this.goal,this.minDistance(this.target)),this.dist=Math.exp(Math.log(this.dist)+(Math.log(this.goal)-Math.log(this.dist))*t)}else this.zoom=Math.exp(Math.log(this.zoom)+(Math.log(this.zoomGoal)-Math.log(this.zoom))*t),this.dist=this.overviewBase()*this.zoom;this.lookBlend>0&&(this.lookBlend=Math.max(0,this.lookBlend-e*1.4)),this.aim=R(this.aim,x(this.aimGoal,this.aim),1-Math.exp(-e*2.5)),this.placeOrbit()}placeOrbit(){let e=Bt(this.az,this.el);this.pos=R(z(this.center(this.target),this.offset()),e,this.dist);let t=[-e[0],-e[1],-e[2]];this.forward=this.lookBlend>0?Re(t,this.lookFrom,Be(0,1,this.lookBlend)):t}fly(e){let t=this.flight;if(t.t=Math.min(1,t.t+e/t.duration),this.stepFlight(t),t.t>=1){let s=t.custom??this.arrival(t.to,t.view);this.flight=null,this.mode="orbit",this.target=t.to,[this.az,this.el]=qe(s.dir),this.dist=this.goal=t.custom?t.custom.dist:t.endDist,this.zoom=this.zoomGoal=1,this.lookBlend=0,this.placeOrbit()}}stepFlight(e){let t=Be(0,1,e.t),s=t*ut,i=Math.min(ut-1,Math.floor(s)),r=e.table[i]+(e.table[i+1]-e.table[i])*(s-i),o=e.custom??this.arrival(e.to,e.view);e.to?.def.appearance.plume&&(e.view=o.dir);let n=this.center(e.from),a=this.center(e.to),l=z(n,P(x(a,n),r)),u=Math.exp(Math.log(e.altitude)*(1-t)+Math.log(e.custom?e.custom.dist:e.endDist)*t+e.bulge*Math.sin(Math.PI*t)),d=Re(G(e.startRel),o.dir,t),h=R(l,d,u);for(let v of this.world.bodies){if(v.hidden)continue;let g=x(h,v.dpos),f=A(g),m=v.drawn*1.3;if(m=Math.min(m,A(x(R(n,G(e.startRel),e.altitude),v.dpos))*.97+t*m),f<m*2.5&&m>0){let y=(f**6+m**6)**.16666666666666666;h=z(v.dpos,P(f>1?P(g,1/f):Ot,y))}}this.pos=h;let p=G(x(a,h));this.forward=Re(e.startFwd,p,Be(0,.5,e.t))}drift(e){let t=(p,v)=>this.keys.has(p)||v!==void 0&&this.keys.has(v)?1:0,s=this.forward,i=_(s,this.up);i=A(i)<1e-6?[1,0,0]:G(i);let r=[0,0,0];r=R(r,s,t("KeyW","ArrowUp")-t("KeyS","ArrowDown")),r=R(r,i,t("KeyD","ArrowRight")-t("KeyA","ArrowLeft")),r=R(r,this.up,t("KeyE")-t("KeyQ"));let o=this.altitude(),n=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight")?4:1,a=O(o*.9,45,2e11)*n,l=A(r)>0?P(G(r),a):[0,0,0],u=1-Math.exp(-e*2.4);this.vel=z(this.vel,P(x(l,this.vel),u));let d=Math.max(a*1.6,o*2),h=A(this.vel);h>d&&(this.vel=P(this.vel,d/h)),this.pos=R(this.pos,this.vel,e)}reanchor(){if(this.mode!=="script")if(this.mode==="orbit")this.placeOrbit();else if(this.mode==="flight")this.stepFlight(this.flight);else{this.anchor&&this.anchor.alive&&(this.pos=R(this.pos,x(this.anchor.dpos,this.anchorPrev),this.anchorWeight));let e=this.nearestBody();if(this.anchor=e,e){this.anchorPrev=e.dpos;let t=(A(x(e.dpos,this.pos))-e.drawn)/e.drawn;this.anchorWeight=1-Y(6,40,t)}this.collide()}}collide(){for(let e of this.world.bodies){if(e.hidden)continue;let t=x(this.pos,e.dpos),s=A(t),i=e.drawn*(1+Gi(e));if(s<i){let r=s>1?P(t,1/s):[0,0,1];this.pos=R(e.dpos,r,i);let o=L(this.vel,r);o<0&&(this.vel=R(this.vel,r,-o))}}}};var zi=[.45,.56,.76,.2],so=[.45,.54,.7,.17],Ci=[.5,.52,.58,.04],io=[.42,.62,.8,.14],Vi=[.24,.7,.6,.55],as=class{cache=new Map;wide=1;dim=1;orbit(e,t){let s=this.cache.get(e),i=e==="moon"?vi(e)/40:vi(e)*4;if(!s||Math.abs(t-s.at)>i){let o=Ar(e,t,e==="encke"?720:360);s={samples:o,at:t,buffer:s?.buffer??new Float32Array(o.length*4)},this.cache.set(e,s)}return s}live=new Map;trails=new Map;reset(){this.trails.clear()}paths(e,t,s,i,r,o){for(let n of e.bodies){if(n.hidden||n.fragment||n.mass<1e22||n.parentBody&&n.childWeight>.5)continue;let a=this.trails.get(n);a||this.trails.set(n,a={at:[[...n.pos]],buffer:new Float32Array(513*4)});let l=a.at[a.at.length-1];Z(l,n.pos)>1e8+.01*A(n.pos)&&a.at.push([...n.pos]),a.at.length>511&&(a.at=a.at.filter((h,p)=>p>255||p%2===0));let u=a.at.length+1;if(u<3)continue;for(let h=0;h<u;h++){let p=t.mapPoint(h<u-1?a.at[h]:n.pos),v=p[0]-s[0],g=p[1]-s[1],f=p[2]-s[2];a.buffer[h*4]=v,a.buffer[h*4+1]=g,a.buffer[h*4+2]=f,a.buffer[h*4+3]=.15+.85*(h/(u-1))}let d=i===n?Vi:n.def.kind==="planet"?zi:Ci;o.push({key:`trail-${n.uid}`,points:a.buffer,count:u,color:[d[0],d[1],d[2],Math.max(d[3],.2)*1.6*r],width:1.3})}for(let n of this.trails.keys())n.alive||this.trails.delete(n)}osculating(e,t){let s=x(e.pos,t.pos),i=x(e.vel,t.vel),r=F*(e.mass+t.mass),o=A(s),n=1/(2/o-L(i,i)/r);if(!(n>0)||n>2e13)return null;let a=_(s,i),l=x(P(_(i,a),1/r),P(s,1/o)),u=A(l);if(u>.985)return null;let d=u>1e-6?G(l):G(s),h=G(_(G(a),d)),p=n*Math.sqrt(1-u*u),v=Math.atan2(L(s,h)/p,L(s,d)/n+u),g=this.live.get(e);g||(g={rel:[],buffer:new Float32Array(361*4)},this.live.set(e,g));for(let f=0;f<=360;f++){let m=v+f/360*Math.PI*2;g.rel[f]=z(P(d,n*(Math.cos(m)-u)),P(h,p*Math.sin(m)))}return g}buildLive(e,t,s,i,r){let o=[],n=this.closeness(e,s);if(n<=.002)return o;if(!e.bodies.some(v=>!v.hidden&&(v.def.kind==="star"||v.def.kind==="blackhole"&&v.mass>1e29)))return this.paths(e,t,s,i,n*this.dim,o),o;this.trails.clear();let l=null;for(let v of e.bodies)(!l||v.mass>l.mass)&&(l=v);let u=e.sun??l,d=e.bodies.filter(v=>v.def.kind==="star"&&!v.hidden),h=null;if(d.length===2&&u){let[v,g]=d,f=v.mass+g.mass,m=(y,w)=>P(z(P(y,v.mass),P(w,g.mass)),1/f);h={...u,mass:f,pos:m(v.pos,g.pos),vel:m(v.vel,g.vel),dpos:m(v.dpos,g.dpos)}}let p=d.length===2?Z(d[0].pos,d[1].pos):0;for(let v of e.bodies){if(v.hidden||v===u||v.fragment&&v.radius<4e5&&v!==i)continue;let g=v.parentBody&&v.childWeight>.5?v.parentBody:null,f=g??(h&&v.def.kind!=="star"&&Z(v.pos,h.pos)>2*p?h:u);if(!f||f.mass<v.mass*2)continue;let m=n*this.dim;if(g){let M=A(x(v.dpos,g.dpos))/Math.max(A(x(g.dpos,s)),1)/r;if(m*=Y(28,90,M),m<=.002)continue}let y=this.osculating(v,f);if(!y)continue;let w=i===v?Vi:g?so:v.def.kind==="planet"?zi:v.def.kind==="comet"?io:Ci,b=y.buffer,B=g?.04:.12,k=Math.max(g?A(x(g.dpos,s)):A(x(f.dpos,s)),1);for(let M=0;M<y.rel.length;M++){let S=g?t.mapAround(g,y.rel[M]):t.mapPoint(z(f.pos,y.rel[M])),C=S[0]-s[0],E=S[1]-s[1],q=S[2]-s[2],D=Math.hypot(C,E,q);b[M*4]=C,b[M*4+1]=E,b[M*4+2]=q,b[M*4+3]=O(D/(k*B),0,1)*O((k/D)**.7,.3,1)}o.push({key:`live-${v.uid}`,points:b,count:y.rel.length,color:[w[0],w[1],w[2],w[3]*m],width:i===v?1.5:1.15})}for(let v of this.live.keys())v.alive||this.live.delete(v);return o}closeness(e,t){let s=1/0;for(let r of e.bodies)r.hidden||(s=Math.min(s,A(x(r.dpos,t))/r.drawn));let i=Y(Math.log(14),Math.log(60),Math.log(Math.max(s,1)));return this.wide=i,i}build(e,t,s,i,r,o){let n=[],a=this.closeness(e,i);if(a<=.002)return n;let l=e.sun,u=Math.max(A(x(l?l.dpos:[0,0,0],i)),1);for(let d of e.bodies){if(d.hidden||!d.def.parent||d.def.kind==="star")continue;let h=d.def.kind==="moon",p=h?e.get(d.def.parent):void 0;if(h&&!p)continue;let v=a*this.dim;if(h){let B=A(x(d.dpos,p.dpos))/Math.max(A(x(p.dpos,i)),1)/o;if(v*=Y(28,90,B),v<=.002)continue}let g=this.orbit(d.def.id,s),f=r===d?Vi:h?so:d.def.kind==="planet"?zi:d.def.kind==="comet"?io:Ci,m=g.buffer,y=h?.04:.12,w=h?Math.max(A(x(p.dpos,i)),1):u;for(let b=0;b<g.samples.length;b++){let B=h?t.mapAround(p,g.samples[b]):l?z(l.dpos,t.mapPoint(g.samples[b])):t.mapPoint(g.samples[b]),k=B[0]-i[0],M=B[1]-i[1],S=B[2]-i[2],C=Math.hypot(k,M,S);m[b*4]=k,m[b*4+1]=M,m[b*4+2]=S,m[b*4+3]=O(C/(w*y),0,1)*O((w/C)**.7,.3,1)}n.push({key:d.id,points:m,count:g.samples.length,color:[f[0],f[1],f[2],f[3]*v],width:r===d?1.5:1.15})}return n}};var Fe=5,dt=12.5,pt=Math.PI/180,Ti=1.24,rn=19*pt,on=5*pt,ro={lat:29,lon:34},ht=96;function oo(c,e,t){let s=ot(c.frame),i=Math.asin(1/Ti),r=i+t,o=Math.asin(O(L(e,s),-1,1)),n=Math.acos(O((Math.cos(r)-Math.sin(o)**2)/Math.cos(o)**2,-1,1)),a=pe(e,s,n),l=P(e,-1),u=G(R(l,a,-L(l,a))),d=pe(u,a,-rn),h=i-on,p=G(z(P(a,-Math.cos(h)),P(d,Math.sin(h)))),v=G(z(P(a,Math.cos(14*pt)),P(d,Math.sin(14*pt))));return{n:a,forward:p,ground:v}}function no(c,e){let t=c.get("earth");if(!t)return e;let s=ro.lat*pt,i=ro.lon*pt,r=[Math.cos(s)*Math.cos(i),Math.cos(s)*Math.sin(i),Math.sin(s)],o=Math.floor((e+43200)/86400)*86400-43200,n=e,a=-1/0;for(let l=0;l<144;l++){let u=o+l*600;c.updateEphemeris(u);let d=L($(t.orientation,r),oo(t,G(t.pos),0).ground);d>a&&(a=d,n=u)}return n}var ls=class{constructor(e,t){this.world=e;this.rig=t;let s=e.get("earth");this.focus=s,this.endAz=qe(G(s.pos))[0]+.55;let i=Math.log(s.radius*Ti),r=Math.log(_e);for(let o=1;o<=ht;o++)this.table[o]=this.table[o-1]+Math.exp(i+(r-i)*((o-.5)/ht));for(let o=1;o<=ht;o++)this.table[o]/=this.table[ht];t.mode="script",this.apply()}world;rig;t=0;speed=1;done=!1;focus;table=new Float64Array(ht+1);endAz;get progress(){return Be(Fe,dt,this.t)}get rate(){return this.t<Fe+1.6?20:86400}get hintVisible(){return!this.done&&this.t>1.2&&this.t<Fe+1.5&&this.speed===1}skip(){this.speed=Math.max(this.speed,(dt-this.t)/.9)}update(e){this.done||(this.t=Math.min(dt,this.t+e*this.speed))}apply(){let e=this.t,t=this.world.get("earth"),s=$t(t.pos),i=G(t.pos),r=(-1.7+4.9*Be(0,Fe+1.6,e))*pt,o=oo(t,i,r),n=Be(Fe,dt,e),a=n*ht,l=Math.min(ht-1,Math.floor(a)),u=this.table[l]+(this.table[l+1]-this.table[l])*(a-l),d=z(s,P(x(this.rig.hub(),s),u)),h=Math.exp(Math.log(t.radius*Ti)*(1-n)+Math.log(_e)*n),p=Bt(this.endAz,.5),v=Re(o.n,p,n),g=R(d,v,h);for(let b of this.world.bodies){if(b.hidden||b===t)continue;let B=x(g,b.dpos),k=A(B),M=b.drawn*1.3;k<M&&k>0&&(g=z(b.dpos,P(B,M/k)))}let f=this.rig;f.pos=g;let m=z(d,P(x(this.rig.hub(),d),Be(Fe+2.5,dt-.8,e))),y=G(x(m,g));f.forward=Re(o.forward,y,Be(Fe-.3,Fe+3.2,e));let w=Re(o.n,[0,0,1],Be(Fe,dt-1,e));w=G(R(w,f.forward,-L(w,f.forward))),A(_(w,f.forward))<.001&&(w=[0,0,1]),f.up=w,this.focus=h<t.radius*700?t:null,e>=dt&&!this.done&&(this.done=!0,this.focus=null,f.up=[0,0,1],f.place(null,this.endAz,.5,_e))}};var X=(navigator.languages?.[0]??navigator.language??"en").toLowerCase().startsWith("pt")?"pt":"en",nn={overview:{en:"Overview",pt:"Vis\xE3o geral"},overviewTip:{en:"Back to the whole system (H)",pt:"Voltar ao sistema inteiro (H)"},explore:{en:"Exploration",pt:"Explora\xE7\xE3o"},exploreTip:{en:"Bodies enlarged and closer, easy to travel",pt:"Corpos ampliados e pr\xF3ximos, f\xE1cil de viajar"},proportional:{en:"Proportional",pt:"Proporcional"},proportionalTip:{en:"True sizes and true distances",pt:"Tamanhos e dist\xE2ncias reais"},play:{en:"Play (Space)",pt:"Tocar (Espa\xE7o)"},pause:{en:"Pause (Space)",pt:"Pausar (Espa\xE7o)"},speed:{en:"Simulation speed",pt:"Velocidade da simula\xE7\xE3o"},enterSandbox:{en:"Enter sandbox",pt:"Entrar no sandbox"},enterSandboxTip:{en:"Make this system yours",pt:"Transforme este sistema no seu"},paused:{en:"Paused",pt:"Pausado"},clearAll:{en:"Clear all",pt:"Limpar tudo"},clearAllTip:{en:"Remove everything, the Sun included",pt:"Remove tudo, inclusive o Sol"},restart:{en:"Restart",pt:"Reiniciar"},restartTip:{en:"Back to the copy you entered with",pt:"Volta \xE0 c\xF3pia com que voc\xEA entrou"},leave:{en:"Leave",pt:"Sair"},leaveTip:{en:"Return to the untouched observatory",pt:"Volta ao observat\xF3rio intacto"},loadingMaps:{en:"Loading planet maps",pt:"Carregando mapas planet\xE1rios"},loadingStars:{en:"Charting the stars",pt:"Mapeando as estrelas"},loadingShaders:{en:"Preparing the light",pt:"Preparando a luz"},loadingMatter:{en:"Settling planetary interiors",pt:"Assentando interiores planet\xE1rios"},replay:{en:"Replay",pt:"Replay"},replayTip:{en:"Watch the last seconds again, slowly, from any angle",pt:"Reveja os \xFAltimos segundos, devagar, de qualquer \xE2ngulo"},replayEmptyTip:{en:"Nothing to watch again yet",pt:"Ainda n\xE3o h\xE1 nada para rever"},backToNow:{en:"Back to now",pt:"Voltar ao agora"},replayCloseTip:{en:"Return to the present, exactly as it was (Esc)",pt:"Volta ao presente, exatamente como estava (Esc)"},replayScrubTip:{en:"Drag to any instant of the last seconds",pt:"Arraste para qualquer instante dos \xFAltimos segundos"},replaySpeed:{en:"Playback speed",pt:"Velocidade do replay"},replayHint:{en:"Drag to look around \xB7 scroll to move closer",pt:"Arraste para olhar em volta \xB7 role para aproximar"},now:{en:"now",pt:"agora"},tutorialTip:{en:"Run the first lesson again",pt:"Refazer a primeira li\xE7\xE3o"},coachPick:{en:"Click the practice planet.",pt:"Clique no planeta de treino."},coachPull:{en:"Press the small ring beside it, drag away from the Earth and let go.",pt:"Aperte o pequeno anel ao lado, arraste para longe da Terra e solte."},coachMiss:{en:"That one misses. It is back in place: aim at the Earth again.",pt:"Esse passa direto. Ele voltou ao lugar: mire na Terra de novo."},coachWatch:{en:"The clock slows by itself for the impact. Drag with the right button to look around, scroll to get closer.",pt:"O rel\xF3gio desacelera sozinho no impacto. Arraste com o bot\xE3o direito para olhar em volta, role para aproximar."},coachTools:{en:"Twenty tools live down here, and each one explains itself in its panel.",pt:"Vinte ferramentas ficam aqui embaixo, e cada uma se explica no pr\xF3prio painel."},flyTip:{en:"Fly there",pt:"Ir at\xE9 l\xE1"},sceneTip:{en:"Load this scene",pt:"Carregar este cen\xE1rio"},coachSkip:{en:"Skip",pt:"Pular"},coachSkipTip:{en:"Close the lesson",pt:"Fechar a li\xE7\xE3o"},coachNext:{en:"Next",pt:"Pr\xF3ximo"},coachNextTip:{en:"See where the tools are",pt:"Ver onde ficam as ferramentas"},coachDone:{en:"Done",pt:"Concluir"},coachDoneTip:{en:"Close the lesson",pt:"Fechar a li\xE7\xE3o"},scenarios:{en:"Scenarios",pt:"Cen\xE1rios"},scenariosTip:{en:"Twelve situations, one click each",pt:"Doze situa\xE7\xF5es, um clique cada"},noGpuTitle:{en:"Orbitarium needs WebGPU",pt:"O Orbitarium precisa de WebGPU"},noGpuBody:{en:"This browser cannot reach your graphics card through WebGPU. Open it in a recent version of Chrome or Edge on a computer with a dedicated graphics card, and keep hardware acceleration turned on.",pt:"Este navegador n\xE3o consegue usar sua placa de v\xEDdeo via WebGPU. Abra em uma vers\xE3o recente do Chrome ou Edge, num computador com placa de v\xEDdeo dedicada, com a acelera\xE7\xE3o de hardware ligada."},lost:{en:"The graphics device was reset. Restoring\u2026",pt:"A placa de v\xEDdeo foi reiniciada. Restaurando\u2026"},failed:{en:"Something went wrong while starting",pt:"Algo deu errado ao iniciar"},skip:{en:"Press any key to skip",pt:"Pressione qualquer tecla para pular"}},J=c=>nn[c][X],ao=c=>X==="pt"?`Passo ${c} de 4`:`Step ${c} of 4`,lo=c=>{if(c<.05)return J("now");let e=c.toLocaleString(X==="pt"?"pt-BR":"en-US",{minimumFractionDigits:1,maximumFractionDigits:1});return X==="pt"?`h\xE1 ${e} s`:`${e} s ago`};function an(c){let e=Math.abs(c),t=X==="pt",s=r=>(r<10?Math.round(r*10)/10:Math.round(r)).toLocaleString(t?"pt-BR":"en-US"),i=(r,o,n)=>{let a=r<10?Math.round(r*10)/10:Math.round(r);return`${s(r)} ${a===1?o:n}`};return e<90?i(e,t?"segundo":"second",t?"segundos":"seconds"):e<3600*.98?i(e/60,t?"minuto":"minute",t?"minutos":"minutes"):e<86400*.98?i(e/3600,t?"hora":"hour",t?"horas":"hours"):e<86400*29?i(e/86400,t?"dia":"day",t?"dias":"days"):e<31557600*.98?i(e/2629800,t?"m\xEAs":"month",t?"meses":"months"):i(e/31557600,t?"ano":"year",t?"anos":"years")}var Ri=c=>`1 ${X==="pt"?"segundo":"second"} = ${an(c)}`;function us(c,e){let t=G(c.forward),s=G(_(t,c.up)),i=_(s,t),r=x(e.dpos,c.pos),o=L(r,t),n=A(r),a=c.height/2/Math.tan(c.fovY/2);if(o<=0)return{x:-1e5,y:-1e5,r:0,dist:n,visible:!1};let l=e.drawn/Math.sqrt(Math.max(n*n-e.drawn*e.drawn,e.drawn*e.drawn*1e-4))*a,u=c.width/2+L(r,s)/o*a,d=c.height/2-L(r,i)/o*a;return{x:u,y:d,r:l,dist:n,visible:u>-l&&u<c.width+l&&d>-l&&d<c.height+l}}function ds(c,e,t,s){let i=null,r=1/0;for(let o of c.bodies){if(o.hidden)continue;let n=us(e,o);if(!n.visible)continue;let a=Math.hypot(t-n.x,s-n.y),l=Math.max(n.r,14);if(a>l)continue;let u=a<=n.r?n.dist*1e-30:1+a/l;u<r&&(r=u,i=o)}return i}var ln=(c,e)=>c.x0<e.x1&&c.x1>e.x0&&c.y0<e.y1&&c.y1>e.y0,cs=class{constructor(e,t){this.layer=e;this.onPick=t}layer;onPick;items=new Map;item(e,t){let s=this.items.get(e);if(!s){let i=document.createElement("button");i.className="label",i.tabIndex=-1;let r=document.createElement("i"),o=document.createElement("span");o.textContent=e.def.name[t],o.dataset.tooltip=J("flyTip"),i.append(r,o),i.addEventListener("pointerdown",n=>n.stopPropagation()),i.addEventListener("click",n=>{n.stopPropagation(),this.onPick(e)}),this.layer.append(i),s={el:i,text:o,marker:r,width:0,shown:!1,marked:!1,side:0},this.items.set(e,s)}return s.width||(s.width=s.text.offsetWidth||8*e.def.name[t].length),s}update(e,t,s,i,r,o,n,a){let l=new Map;for(let f of e.bodies)f.hidden||l.set(f,us(t,f));let u=e.sun,d=u?A(x(u.dpos,t.pos)):0,h=f=>(f.def.kind==="star"?100:f.def.kind==="planet"?80:f.def.kind==="comet"?36:f.def.kind==="dwarf"?34:f.def.kind==="moon"?28:20)+Math.log10(f.mass)*.1+(i===f?1e3:0),p=e.bodies.filter(f=>!f.hidden).sort((f,m)=>h(m)-h(f)),v=[...a];for(let[,f]of l)f.visible&&f.r>5&&f.r<t.height&&v.push({x0:f.x-f.r*.8,y0:f.y-f.r*.8,x1:f.x+f.r*.8,y1:f.y+f.r*.8});let g=new Set;for(let f of p){g.add(f);let m=l.get(f),y=this.item(f,s),w=!o&&m.visible&&m.r<t.height*.1;if(f.fragment&&f.radius<4e5&&i!==f&&(w=!1),w&&n&&!(f.parentBody===n||n.parentBody===f||f.def.kind==="star"||n.parentBody&&f.parentBody===n.parentBody&&m.r>2)&&(w=!1),w&&f.def.kind==="moon"&&f.parentBody){let B=l.get(f.parentBody);B&&Math.hypot(B.x-m.x,B.y-m.y)<Math.max(B.r+30,48)&&(w=!1)}if(w&&f.def.kind==="asteroid"&&i!==f&&d>75e9&&r<.5&&m.r<3&&(w=!1),w){for(let[B,k]of l)if(!(B===f||!k.visible||k.dist>=m.dist)&&Math.hypot(k.x-m.x,k.y-m.y)<k.r){w=!1;break}}let b=!1;if(w){let B=Math.max(m.r,3)+7,k=y.width,M=[[m.x+B,m.y-8],[m.x-B-k,m.y-8],[m.x-k/2,m.y+B],[m.x-k/2,m.y-B-16]],S=[y.side,0,1,2,3],C=-1;for(let E of S){let[q,D]=M[E],I={x0:q-3,y0:D-1,x1:q+k+3,y1:D+17};if(!(I.x0<4||I.x1>t.width-4||I.y0<4||I.y1>t.height-4)&&!v.some(T=>ln(T,I))){C=E,v.push(I);break}}if(C<0)w=!1;else{y.side=C,b=m.r<2.6||r>.5&&m.r<5;let[E,q]=M[C];y.el.style.transform=`translate3d(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px, 0)`,y.text.style.transform=`translate3d(${(E-m.x).toFixed(1)}px, ${(q-m.y).toFixed(1)}px, 0)`}}w!==y.shown&&(y.shown=w,y.el.classList.toggle("on",w)),b!==y.marked&&(y.marked=b,y.el.classList.toggle("mark",b))}for(let[f,m]of this.items)g.has(f)||(m.el.remove(),this.items.delete(f))}};var Ze=c=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c}</svg>`,ft={back:Ze('<path d="M14.5 6 8.5 12l6 6"/>'),play:Ze('<path d="M8 5.8v12.4a.8.8 0 0 0 1.2.7l9.6-6.2a.8.8 0 0 0 0-1.4L9.2 5.1a.8.8 0 0 0-1.2.7Z"/>'),pause:Ze('<path d="M9 6v12M15 6v12"/>'),sandbox:Ze('<path d="M12 3.5 19.5 8v8L12 20.5 4.5 16V8Z"/><path d="M4.8 8.2 12 12.3l7.2-4.1M12 12.3v8"/>'),close:Ze('<path d="M7 7l10 10M17 7 7 17"/>'),replay:Ze('<path d="M5.2 12a6.8 6.8 0 1 0 2.2-5"/><path d="M5 4v4.2h4.2"/><path d="M10.4 9.3v5.4l4.4-2.7Z"/>'),scenarios:Ze('<circle cx="9.5" cy="14" r="5.5"/><circle cx="17.5" cy="7" r="3"/>'),help:Ze('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .8-1 1.5v.3M12 16.8v.1"/>')};var oe=c=>document.getElementById(c),hs=class{last={};slider=oe("speed");card=oe("card");cardBody=null;constructor(e){document.documentElement.lang=X==="pt"?"pt-BR":"en";for(let t of document.querySelectorAll("[data-t]"))t.textContent=J(t.dataset.t);for(let t of document.querySelectorAll("[data-tip]"))t.dataset.tooltip=J(t.dataset.tip),t.setAttribute(t.textContent?.trim()?"aria-description":"aria-label",J(t.dataset.tip));for(let t of document.querySelectorAll("[data-label]"))t.setAttribute("aria-label",J(t.dataset.label));for(let t of document.querySelectorAll("[data-icon]"))t.insertAdjacentHTML("afterbegin",ft[t.dataset.icon]);oe("back").addEventListener("click",()=>e.overview()),oe("scale-explore").addEventListener("click",()=>e.setScale(!1)),oe("scale-true").addEventListener("click",()=>e.setScale(!0)),oe("play").addEventListener("click",()=>e.togglePlay()),oe("enter").addEventListener("click",()=>e.enterSandbox()),oe("leave").addEventListener("click",()=>e.leaveSandbox()),oe("restart").addEventListener("click",()=>e.restartSandbox()),oe("clear").addEventListener("click",()=>e.clearSandbox()),this.slider.max=String(Le.length-1),this.slider.addEventListener("input",()=>e.setRate(Le[Number(this.slider.value)])),document.addEventListener("pointerup",t=>{let s=t.target.closest("button, input");s&&setTimeout(()=>s.blur(),0)})}setSandbox(e){document.body.classList.toggle("sandbox",e),oe("session").hidden=!e,oe("enter").hidden=e,oe("replay").hidden=oe("scenarios").hidden=!e}update(e){let t=this.last;if(e.paused!==t.paused){let o=oe("play");o.innerHTML=e.paused?ft.play:ft.pause,o.dataset.tooltip=J(e.paused?"play":"pause"),o.setAttribute("aria-label",o.dataset.tooltip),oe("bar").classList.toggle("paused",e.paused)}let s=e.paused?J("paused"):e.achieved!==null?Ri(e.achieved):Ri(e.rate),i=oe("rate");i.textContent!==s&&(i.textContent=s),i.classList.toggle("slowed",!e.paused&&e.achieved!==null);let r=0;for(let o=1;o<Le.length;o++)Math.abs(Math.log(Le[o]/e.rate))<Math.abs(Math.log(Le[r]/e.rate))&&(r=o);if(document.activeElement!==this.slider&&(this.slider.value=String(r)),this.slider.style.setProperty("--fill",`${Number(this.slider.value)/(Le.length-1)*100}%`),e.replayReady!==t.replayReady){let o=oe("replay");o.disabled=!e.replayReady,o.dataset.tooltip=J(e.replayReady?"replayTip":"replayEmptyTip"),o.setAttribute("aria-description",o.dataset.tooltip)}e.atOverview!==t.atOverview&&(oe("back").disabled=e.atOverview),e.proportional!==t.proportional&&(oe("scale-explore").setAttribute("aria-pressed",String(!e.proportional)),oe("scale-true").setAttribute("aria-pressed",String(e.proportional))),this.last={...e}}showCard(e){if(e===this.cardBody)return;if(this.cardBody=e,!e){this.card.classList.remove("open");return}let t=e.def;this.card.querySelector("h2").textContent=t.name[X],this.card.querySelector("p").textContent=t.blurb[X],this.card.querySelector("dl").replaceChildren(...t.facts[X].flatMap(([i,r])=>{let o=document.createElement("dt");o.textContent=i;let n=document.createElement("dd");n.textContent=r;let a=document.createElement("div");return a.append(o,n),[a]})),this.card.classList.remove("open"),this.card.offsetWidth,this.card.classList.add("open")}};var co=[["hand","launch","pull","spin"],["bodies","swarm","ring","sculpt"],["laser","slice","bomb","blackhole"],["mass","heat","material","clone"],["gravity","supernova","antimatter","xray"]];var cn={hand:["Hand","M\xE3o"],launch:["Launch","Lan\xE7ar"],pull:["Pull","Puxar"],spin:["Spin","Girar"],bodies:["Bodies","Corpos"],swarm:["Swarm","Enxame"],ring:["Ring","Anel"],sculpt:["Sculpt","Esculpir"],laser:["Laser","Laser"],slice:["Slice","Fatiar"],bomb:["Bomb","Bomba"],blackhole:["Black hole","Buraco negro"],mass:["Mass","Massa"],heat:["Heat","Calor"],material:["Material","Material"],clone:["Clone","Clonar"],gravity:["Gravity","Gravidade"],supernova:["Supernova","Supernova"],antimatter:["Antimatter","Antimat\xE9ria"],xray:["X-ray","Raio X"],handHint:["Drag a world and let go while moving to throw it, or pull the small ring beside it to aim.","Arraste um mundo e solte em movimento para lan\xE7\xE1-lo, ou puxe o anel ao lado para mirar."],launchHint:["Click a world to fire at it. Every click fires again.","Clique num mundo para disparar nele. Cada clique dispara de novo."],pullHint:["Hold on a world to draw its matter to the pointer. Shift pushes.","Segure sobre um mundo para puxar sua mat\xE9ria. Shift empurra."],spinHint:["Drag in circles around a world to spin it up.","Arraste em c\xEDrculos ao redor de um mundo para faz\xEA-lo girar."],bodiesHint:["Click to place. Press, pull back and release to throw.","Clique para colocar. Aperte, puxe para tr\xE1s e solte para lan\xE7ar."],swarmHint:["Paint a cloud of rocks: your stroke gives them their speed.","Pinte uma nuvem de rochas: o tra\xE7o d\xE1 a velocidade delas."],ringHint:["Drag outwards from a world to lay a ring around it.","Arraste para fora de um mundo para criar um anel."],sculptHint:["Paint a shape in empty space, then let gravity have it.","Pinte uma forma no vazio e depois solte: a gravidade age."],laserHint:["Hold on a world and sweep to burn a trench into it.","Segure sobre um mundo e varra para abrir uma vala."],sliceHint:["Drag a line across a world to cut it apart.","Arraste uma linha sobre um mundo para cort\xE1-lo."],bombHint:["Press and hold on a world to charge, release to detonate.","Aperte e segure num mundo para carregar; solte para detonar."],blackholeHint:["Click to create one. Click a black hole to remove it.","Clique para criar. Clique num buraco negro para remov\xEA-lo."],massHint:["Click a world to make it heavier, then tune mass and size.","Clique num mundo para pesar mais; ajuste massa e tamanho."],heatHint:["Hold on a world to heat it. Shift cools.","Segure sobre um mundo para aquecer. Shift esfria."],materialHint:["Click a world to remake it of another material.","Clique num mundo para refaz\xEA-lo de outro material."],cloneHint:["Press on a world and drag out a copy of it.","Aperte num mundo e arraste uma c\xF3pia dele."],gravityHint:["Click the sky to switch gravity off and on, or drag up and down.","Clique no c\xE9u para desligar e ligar a gravidade, ou arraste."],supernovaHint:["Click a star to make it explode.","Clique numa estrela para explodi-la."],antimatterHint:["Click a world: whatever it touches vanishes in light.","Clique num mundo: o que ela tocar some em luz."],xrayHint:["Click a world to look inside. Drag to turn the cut.","Clique num mundo para ver por dentro. Arraste para girar o corte."],handTip:["Grab, throw and aim","Pegar, lan\xE7ar e mirar"],launchTip:["Fire worlds at worlds","Dispare mundos em mundos"],pullTip:["Draw matter to the pointer","Atrair mat\xE9ria ao ponteiro"],spinTip:["Spin a world up","Acelerar a rota\xE7\xE3o"],bodiesTip:["Add planets, moons and stars","Criar planetas, luas e estrelas"],swarmTip:["Spray rocks","Espalhar rochas"],ringTip:["Lay a ring","Criar um anel"],sculptTip:["Paint a new world","Pintar um mundo novo"],laserTip:["Burn and carve","Queimar e talhar"],sliceTip:["Cut in two","Cortar em dois"],bombTip:["Charge and detonate","Carregar e detonar"],blackholeTip:["Create or remove one","Criar ou remover"],massTip:["Heavier, lighter, bigger","Mais pesado, leve ou maior"],heatTip:["Melt or freeze","Derreter ou congelar"],materialTip:["Change what it is made of","Mudar o material"],cloneTip:["Copy a world","Copiar um mundo"],gravityTip:["Turn gravity up or off","Aumentar ou desligar"],supernovaTip:["Explode a star","Explodir uma estrela"],antimatterTip:["Annihilate matter","Aniquilar mat\xE9ria"],xrayTip:["Look inside","Ver por dentro"],projectile:["Projectile","Proj\xE9til"],speed:["Impact speed","Velocidade do impacto"],where:["Where to hit","Onde acertar"],centre:["centre","centro"],edge:["edge","borda"],offCentre:["off centre","fora do centro"],strength:["Strength","For\xE7a"],gentle:["Gentle","Suave"],strong:["Strong","Forte"],max:["Maximum","M\xE1xima"],reach:["Reach","Alcance"],small:["Small","Pequeno"],medium:["Medium","M\xE9dio"],large:["Large","Grande"],stopSpin:["Stop spinning","Parar a rota\xE7\xE3o"],body:["Body","Corpo"],solarSystem:["Solar System","Sistema Solar"],inOrbit:["Start in orbit","Come\xE7ar em \xF3rbita"],brush:["Brush","Pincel"],amount:["Amount","Quantidade"],few:["Few","Poucas"],many:["Many","Muitas"],made:["Made of","Feito de"],rock:["Rock","Rocha"],ice:["Ice","Gelo"],iron:["Iron","Ferro"],lava:["Lava","Lava"],gas:["Gas","G\xE1s"],letGo:["Let go","Soltar"],erase:["Erase","Apagar"],power:["Power","Pot\xEAncia"],width:["Width","Largura"],narrow:["Narrow","Fino"],wide:["Wide","Largo"],push:["Push apart","Afastamento"],none:["none","nenhum"],depth:["Depth","Profundidade"],surface:["Surface","Superf\xEDcie"],core:["Deep in the core","No n\xFAcleo"],massOf:["Mass","Massa"],size:["Size","Tamanho"],reset:["Restore","Restaurar"],mode:["Mode","Modo"],warm:["Heat","Aquecer"],cool:["Cool","Esfriar"],normal:["Back to normal","Voltar ao normal"],resetTip:["Back to its real mass and size","Volta \xE0 massa e ao tamanho reais"],normalTip:["Gravity as it really is","Gravidade como ela \xE9"],letgoTip:["Let gravity take the painted matter","Entrega a mat\xE9ria pintada \xE0 gravidade"],eraseTip:["Remove what you painted","Remove o que foi pintado"],stopTip:["Stop its rotation","Para a rota\xE7\xE3o dele"],dragSet:["Drag to adjust","Arraste para ajustar"],turnOn:["Turn on","Ligar"],turnOff:["Turn off","Desligar"],view:["Show","Mostrar"],layers:["Layers","Camadas"],temperature:["Temperature","Temperatura"],held:["held: move to throw","parado: mova para lan\xE7ar"],lift:["lifting","erguendo"],full:["No room for more matter. Clear something first.","Sem espa\xE7o para mais mat\xE9ria. Remova algo antes."],notHole:["Not possible on a black hole.","N\xE3o d\xE1 para fazer isso num buraco negro."],notStar:["Not possible on a star.","N\xE3o d\xE1 para fazer isso numa estrela."],pressWorld:["Press on a world.","Aperte sobre um mundo."],dragCopy:["Drag to pull out a copy.","Arraste para puxar uma c\xF3pia."],impact:["impact","impacto"],day:["A day now lasts","Um dia agora dura"],hours:["h","h"],minutes:["min","min"],gravityNow:["Gravity","Gravidade"],earths:["Earths","Terras"],suns:["Suns","S\xF3is"],layerCrust:["crust","crosta"],layerMantle:["mantle","manto"],layerCore:["core","n\xFAcleo"],layerRadiative:["radiative zone","zona radiativa"],layerConvective:["convective zone","zona convectiva"],replaced:["The Solar System is back.","O Sistema Solar voltou."],brought:["A star was brought in.","Uma estrela foi trazida."],tools:["Tools","Ferramentas"],gravityChip:["Gravity","Gravidade"],particles:["particles","part\xEDculas"]},V=c=>cn[c][X==="pt"?1:0];var le=c=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c}</svg>`,Ei={hand:le('<path d="M8 11.5V6.6a1.4 1.4 0 0 1 2.8 0v4.2"/><path d="M10.8 10.8V5.1a1.4 1.4 0 0 1 2.8 0v5.7"/><path d="M13.6 10.8V6.2a1.4 1.4 0 0 1 2.8 0v5.6"/><path d="M16.4 11.8V8.9a1.4 1.4 0 0 1 2.8 0v5.4a6.2 6.2 0 0 1-6.2 6.2h-.3a6 6 0 0 1-4.9-2.6L4.4 13a1.4 1.4 0 0 1 2.2-1.7L8 12.8"/>'),launch:le('<circle cx="15.5" cy="8.5" r="4.5"/><path d="m4 20 5.8-5.8"/><path d="m4 15 3.2-3.2"/><path d="m9 20 3.2-3.2"/>'),pull:le('<path d="M6 3.5V11a6 6 0 0 0 12 0V3.5h-3.6V11a2.4 2.4 0 0 1-4.8 0V3.5Z"/><path d="M6 7.3h3.6M14.4 7.3H18M8.5 20l-1 1.2M12 20.5v1.3M15.5 20l1 1.2"/>'),spin:le('<circle cx="12" cy="12" r="3.2"/><path d="M19.6 12a7.6 7.6 0 0 1-13.2 5.2"/><path d="M4.4 12a7.6 7.6 0 0 1 13.2-5.2"/><path d="M17.9 3.6v3.5h-3.5"/><path d="M6.1 20.4v-3.5h3.5"/>'),bodies:le('<circle cx="10" cy="14" r="6.5"/><path d="M4 11.8c3.6 1.8 8.4 1.8 12 0"/><path d="M18.5 3v7M15 6.5h7"/>'),swarm:le('<circle cx="7" cy="8" r="2.4"/><circle cx="15.2" cy="5.6" r="1.4"/><circle cx="17" cy="13" r="3"/><circle cx="9" cy="16" r="1.8"/><circle cx="13.5" cy="20" r="1"/><circle cx="4" cy="19" r="1"/>'),ring:le('<circle cx="12" cy="12" r="4.2"/><path d="M7.9 11.3c-3.6 1.2-5.8 2.8-5.3 4.1.7 1.9 6 1.4 11.6-.6s9.500-4.800 8.800-6.700c-.5-1.3-3.200-1.400-6.900-.8"/>'),sculpt:le('<path d="M15.2 3.8a2.2 2.2 0 0 1 3.1 0l1.9 1.9a2.2 2.2 0 0 1 0 3.1L12 17l-5-5Z"/><path d="m7 12-2.4 2.4c-.9.9-.4 2.400-1.600 4.100-.5.700.2 1.600 1 1.3 2.400-.8 3.700-.2 4.800-1.300L12 17"/>'),laser:le('<path d="m3 3 7.6 7.6"/><circle cx="15" cy="15" r="6.2"/><path d="m11 13.600-2.200-.6M13.600 11l-.6-2.200"/>'),slice:le('<path d="M4 20 20 4"/><path d="M4.6 15.4a8 8 0 0 1 10.8-10.8"/><path d="M19.400 8.600A8 8 0 0 1 8.600 19.400"/>'),bomb:le('<circle cx="10.500" cy="14" r="6.500"/><path d="m15 9.500 2-2"/><path d="M17 7.500c.800-1.600 2.400-2 3.600-.8"/><path d="M18.600 2.800v1.400M22 9h-1.4M21.400 3.800l-.9.900"/>'),blackhole:le('<circle cx="12" cy="12" r="3.400" fill="currentColor"/><path d="M3 14.500c3.500 3 14.500 2 18-3"/><path d="M21 9.500c-3.500-3-14.500-2-18 3"/>'),mass:le('<path d="M8.200 9h7.600L19 20H5Z"/><circle cx="12" cy="6.200" r="2.800"/>'),heat:le('<path d="M12 3c.8 3.6 5.800 5.800 5.800 10.800a5.800 5.800 0 0 1-11.6 0c0-2.100 1-3.800 2.300-4.900.3 1.500 1 2.300 1.900 2.300C9.900 8.500 10.500 5.600 12 3Z"/>'),material:le('<path d="m12 3.500 8.500 4.3L12 12 3.500 7.800Z"/><path d="m3.500 12 8.500 4.300 8.500-4.300"/><path d="m3.500 16.2 8.500 4.3 8.500-4.300"/>'),clone:le('<circle cx="9.200" cy="9.200" r="5.700"/><path d="M14.900 9.100a5.700 5.700 0 1 1-5.800 5.800" stroke-dasharray="2.600 2.400"/>'),gravity:le('<circle cx="12" cy="12" r="2.600"/><path d="M12 2.500v5M9.800 5.500 12 7.700l2.2-2.2M12 21.500v-5M9.800 18.500l2.2-2.2 2.2 2.2M2.500 12h5M5.500 9.800 7.700 12l-2.200 2.200M21.500 12h-5M18.500 9.800 16.300 12l2.2 2.200"/>'),supernova:le('<circle cx="12" cy="12" r="3.200"/><path d="M12 2v4.500M12 17.500V22M2 12h4.500M17.500 12H22M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>'),antimatter:le('<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17Z" fill="currentColor"/><path d="M6.500 12h3.500"/>'),xray:le('<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 7a5 5 0 0 1 0 10"/><path d="M12 10a2 2 0 0 1 0 4"/>')};var ne=(c,e="",t="")=>{let s=document.createElement(c);return e&&(s.className=e),t&&(s.textContent=t),s},Lt=c=>document.getElementById(c);function un(c){let e=ne("span","swatch");return c.startsWith("star-")?e.classList.add(c):c==="solar"?(e.classList.add("solar"),e.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="12" cy="12" r="2.6" fill="currentColor"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="10"/><circle cx="17.2" cy="9" r="1.4" fill="currentColor"/></svg>'):e.style.backgroundImage=`url(assets/thumbs/${c}.png)`,e}var ps=class{bar=Lt("hotbar");panel=Lt("panel");toastEl=Lt("toast");chip=Lt("gravity-chip");readoutEl=Lt("readout");tiles=new Map;settings=[];signature="";statusEl=null;hideToast=0;gravity=1;constructor(e,t){this.bar.setAttribute("aria-label",V("tools"));for(let s of co){let i=ne("div","group");for(let r of s){let o=ne("button","tile");o.type="button",o.dataset.tool=r,o.dataset.tooltip=V(`${r}Tip`),o.setAttribute("aria-pressed","false"),o.innerHTML=Ei[r],o.append(ne("span","",V(r))),o.addEventListener("click",()=>e(r)),this.tiles.set(r,o),i.append(o)}this.bar.append(i)}this.chip.addEventListener("click",()=>t())}show(e){this.bar.hidden=!e,this.panel.hidden=!e,e||(this.chip.hidden=!0,this.readout(null),this.toastEl.classList.remove("on")),this.signature=""}render(e){for(let[i,r]of this.tiles)r.setAttribute("aria-pressed",String(i===e.id));let t=e.settings();this.settings=t;let s=`${e.id}|${t.map(i=>`${i.kind}:${i.id}:${i.kind==="choice"?i.options.map(r=>r.id).join():""}`).join(";")}`;s!==this.signature&&(this.signature=s,this.build(e)),this.update(e)}build(e){let t=ne("header");t.innerHTML=Ei[e.id],t.append(ne("h2","",V(e.id)));let s=ne("p","hint",V(`${e.id}Hint`)),i=ne("div","settings");this.settings.forEach((r,o)=>i.append(this.control(e,r,o))),this.statusEl=ne("p","tool-status"),this.panel.replaceChildren(t,s,i,this.statusEl),this.panel.dataset.tool=e.id}at(e,t){let s=this.settings[e];return s?.kind===t?s:null}control(e,t,s){let i=ne("div",`setting k-${t.kind}`);if(i.dataset.id=t.id,t.kind==="choice"){i.append(ne("span","label-text",t.label));let r=ne("div",t.grid?"swatches":"choices");r.setAttribute("role","radiogroup"),r.setAttribute("aria-label",t.label);for(let o of t.options){let n=ne("button",t.grid?"pick":"choice");n.type="button",n.dataset.value=o.id,n.setAttribute("role","radio"),t.grid?(n.append(un(o.swatch??o.id),ne("span","pick-name",o.label)),n.dataset.tooltip=o.label):(n.textContent=o.label,n.dataset.tooltip=`${t.label}: ${o.label}`),n.addEventListener("click",()=>{this.at(s,"choice")?.set(o.id),this.render(e)}),r.append(n)}i.append(r)}else if(t.kind==="range"){let r=ne("span","label-text",t.label);r.append(ne("b","value"));let o=ne("input");o.type="range",o.min=String(t.min),o.max=String(t.max),o.step=String(t.step),o.setAttribute("aria-label",t.label),i.dataset.tooltip=V("dragSet"),o.addEventListener("input",()=>{let n=this.at(s,"range");if(!n)return;let a=Number(o.value);n.set(a),this.paintRange(o,i,n.text(a))}),i.append(r,o)}else if(t.kind==="toggle"){let r=ne("button","switch");r.type="button",r.setAttribute("role","switch"),r.append(ne("span","",t.label),ne("i")),r.addEventListener("click",()=>{let o=this.at(s,"toggle");o&&(o.set(!o.value),this.render(e))}),i.append(r)}else{let r=ne("button","action",t.label);r.type="button",r.dataset.tooltip=V(`${t.id}Tip`),r.addEventListener("click",()=>{this.at(s,"button")?.run(),this.render(e)}),i.append(r)}return i}paintRange(e,t,s){let i=Number(e.min),r=Number(e.max);e.style.setProperty("--fill",`${(Number(e.value)-i)/(r-i)*100}%`),t.querySelector(".value").textContent=s}update(e){let t=this.panel.querySelectorAll(".setting");this.settings.forEach((s,i)=>{let r=t[i];if(r)if(s.kind==="choice")r.querySelectorAll("button").forEach(o=>{let n=o.dataset.value===s.value;o.setAttribute("aria-checked",String(n))});else if(s.kind==="range"){let o=r.querySelector("input");document.activeElement!==o&&(o.value=String(s.value)),this.paintRange(o,r,s.text(Number(o.value)))}else if(s.kind==="toggle"){let o=r.querySelector("button");o.setAttribute("aria-checked",String(s.value)),o.dataset.tooltip=V(s.value?"turnOff":"turnOn")}else r.querySelector("button").disabled=!!s.disabled}),this.status(e)}status(e){if(!this.statusEl)return;let t=e.status?.()??"";this.statusEl.textContent!==t&&(this.statusEl.textContent=t)}toast(e){this.toastEl.textContent=e,this.toastEl.classList.add("on"),window.clearTimeout(this.hideToast),this.hideToast=window.setTimeout(()=>this.toastEl.classList.remove("on"),2600)}setGravity(e){e===this.gravity&&this.chip.hidden===(e===1)||(this.gravity=e,this.chip.hidden=e===1,this.chip.textContent=`${V("gravityChip")} ${e.toLocaleString(X==="pt"?"pt-BR":"en-US",{maximumFractionDigits:2})}\xD7 \xB7 ${V("normal")}`)}readout(e){this.readoutEl.hidden=e===null,e!==null&&this.readoutEl.textContent!==e&&(this.readoutEl.textContent=e)}};var uo=c=>c.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"),fe=c=>c.toFixed(1),fs=class{parts=[];last="";svg=document.getElementById("preview");begin(){this.parts=[]}circle(e,t,s,i){!Number.isFinite(e+t+s)||s<=0||this.parts.push(`<circle cx="${fe(e)}" cy="${fe(t)}" r="${fe(s)}" class="${i}"/>`)}line(e,t,s,i,r){Number.isFinite(e+t+s+i)&&this.parts.push(`<line x1="${fe(e)}" y1="${fe(t)}" x2="${fe(s)}" y2="${fe(i)}" class="${r}"/>`)}path(e,t,s=!1){let i="",r=!1;for(let[o,n]of e){if(!Number.isFinite(o+n)||Math.abs(o)>2e4||Math.abs(n)>2e4){r=!1;continue}i+=`${r?"L":"M"}${fe(o)} ${fe(n)}`,r=!0}i&&this.parts.push(`<path d="${i}${s?"Z":""}" class="${t}"/>`)}text(e,t,s,i="readout",r="start"){Number.isFinite(e+t)&&this.parts.push(`<text x="${fe(e)}" y="${fe(t)}" class="${i}" text-anchor="${r}">${uo(s)}</text>`)}tag(e,t,s){if(e<-1e3||t<-1e3)return;let i=s.length*6.6+16,r=Math.min(Math.max(e,8),window.innerWidth-i-8),o=Math.min(Math.max(t,8),window.innerHeight-190);this.parts.push(`<g class="tag"><rect x="${fe(r)}" y="${fe(o)}" width="${fe(i)}" height="22" rx="6"/><text x="${fe(r+i/2)}" y="${fe(o+15)}" text-anchor="middle">${uo(s)}</text></g>`)}end(){let e=this.parts.join("");e!==this.last&&(this.svg.innerHTML=e,this.last=e)}};var ms=1e16,dn=.04,vs=class{acc=[];dtPair=1/0;accelerations(e,t){let s=e.length,i=this.acc;i.length=s*3,i.fill(0);let r=1/0;for(let o=0;o<s;o++){let n=e[o];for(let a=o+1;a<s;a++){let l=e[a];if(n.mass<ms&&l.mass<ms)continue;let u=l.pos[0]-n.pos[0],d=l.pos[1]-n.pos[1],h=l.pos[2]-n.pos[2],p=u*u+d*d+h*h,v=Math.sqrt(p);if(v<=0)continue;let g=Math.max(p,1e12),f=t*F/(g*v);l.mass>=ms&&(i[o*3]+=u*f*l.mass,i[o*3+1]+=d*f*l.mass,i[o*3+2]+=h*f*l.mass),n.mass>=ms&&(i[a*3]-=u*f*n.mass,i[a*3+1]-=d*f*n.mass,i[a*3+2]-=h*f*n.mass);let m=F*Math.max(t,.001)*(n.mass+l.mass),y=Math.sqrt(p*v/m),w=l.vel[0]-n.vel[0],b=l.vel[1]-n.vel[1],B=l.vel[2]-n.vel[2],k=v/Math.max(Math.hypot(w,b,B),1);r=Math.min(r,y*dn,k*.05)}}this.dtPair=r}advance(e,t,s,i,r){if(t<=0||!e.length)return Math.max(t,0);this.accelerations(e,s);let o=0;for(let n=0;n<i&&o<t;n++){let a=Math.min(t-o,Math.max(this.dtPair,.5)),l=this.acc;for(let d=0;d<e.length;d++){let h=e[d];h.vel=[h.vel[0]+l[d*3]*a*.5,h.vel[1]+l[d*3+1]*a*.5,h.vel[2]+l[d*3+2]*a*.5],h.pos=[h.pos[0]+h.vel[0]*a,h.pos[1]+h.vel[1]*a,h.pos[2]+h.vel[2]*a]}this.accelerations(e,s);let u=this.acc;for(let d=0;d<e.length;d++){let h=e[d];h.vel=[h.vel[0]+u[d*3]*a*.5,h.vel[1]+u[d*3+1]*a*.5,h.vel[2]+u[d*3+2]*a*.5]}if(o+=a,r?.())break}return o}};function gs(c,e,t=1){let s=[e.pos[0]-c.pos[0],e.pos[1]-c.pos[1],e.pos[2]-c.pos[2]],i=[e.vel[0]-c.vel[0],e.vel[1]-c.vel[1],e.vel[2]-c.vel[2]],r=F*Math.max(t,1e-6)*(c.mass+e.mass),o=s[1]*i[2]-s[2]*i[1],n=s[2]*i[0]-s[0]*i[2],a=s[0]*i[1]-s[1]*i[0],l=o*o+n*n+a*a,u=Math.hypot(...s),d=(i[0]*i[0]+i[1]*i[1]+i[2]*i[2])/2-r/u,h=Math.sqrt(Math.max(0,1+2*d*l/(r*r)));return l/(r*(1+h))}var hn=4e3;function Ui(c){return c<1.58?[.35,.55]:c<2.02?[1,1.12]:c<2.1?[.08,.4]:[.78,.9]}var St=class{constructor(e){this.sb=e}sb;rocks=[];rings=[];marks=[];blobs=[];shells=[];embers=[];ripples=[];paint=null;impacts=new Map;flash=0;sinceBite=0;clear(){this.rocks=[],this.rings=[],this.marks=[],this.blobs=[],this.shells=[],this.embers=[],this.ripples=[],this.paint=null,this.impacts.clear(),this.flash=0}get busy(){return this.shells.length>0}addRock(e,t,s,i=!1){this.rocks.length>=hn&&this.rocks.shift(),this.rocks.push({p:e,v:t,size:s,seed:Math.random()*100,ice:i})}addRing(e,t,s,i,r,o,n=!1){!n&&e.def.appearance.rings&&this.breakDisc(e);let a=n?new Float32Array(o):null,l=Se(t),u=_(t,l),d=new Float64Array(o*6),h=Math.max(this.sb.gravity,0),p=0;for(let v=0;v<o;v++){let g=0,f=Math.random()*2*Math.PI;if(n)for(;;){p++;let B=(.5+p*.8191725133961645)%1,k=(.5+p*.6710436067037893)%1,M=(.5+p*.5497004779019703)%1;if(g=Math.sqrt(s*s+B*(i*i-s*s)),f=k*2*Math.PI,M<Ui(g/e.radius)[0])break}else for(let B=0;B<6&&(g=Math.sqrt(s*s+Math.random()*(i*i-s*s)),!(Math.sin(g/e.radius*19)+.6*Math.sin(g/e.radius*47)>-.9||Math.random()<.2));B++);a&&(a[v]=Ui(g/e.radius)[1]*(.85+.3*(v*.6180339%1)));let m=(Math.random()-.5)*e.radius*.004,y=z(P(l,Math.cos(f)),P(u,Math.sin(f))),w=z(P(l,-Math.sin(f)),P(u,Math.cos(f))),b=Math.sqrt(h*F*e.mass/g);d.set([...R(P(y,g),t,m),...P(w,b)],v*6)}this.rings=this.rings.filter(v=>v.host!==e||v.tone&&!n),this.rings.push({host:e,centre:[...e.pos],drift:[...e.vel],normal:t,inner:s,outer:i,ice:r,data:d,alive:new Uint8Array(o).fill(1),count:o,tone:a})}breakDisc(e){e.def={...e.def,appearance:{...e.def.appearance,rings:!1}};let t=e.radius/58232e3;this.addRing(e,$(e.orientation,[0,0,1]),745e5*t,1368e5*t,!0,16e3,!0)}watchDiscs(){let e=this.sb.world.bodies;for(let t of e){if(!t.def.appearance.rings||t.hidden)continue;let s=1368e5*(t.radius/58232e3);(t.matter&&t.hurt>.08||e.some(r=>{if(r===t||r.hidden)return!1;let o=A(x(r.pos,t.pos));return r.def.parent===t.def.id&&r.def.kind==="moon"?o<1.15*s:r.mass>1e19&&o<4*s}))&&this.breakDisc(t)}}addBlob(e,t,s,i){this.blobs.push({pos:e,vel:t,mass:s,initial:s,radius:i,full:i,glow:0})}addShell(e,t,s,i){this.shells.push({centre:e,drift:t,radius:s,speed:i,age:0,struck:new Set,broken:0})}addEmber(e,t){this.embers.length>=2400&&this.embers.shift(),this.embers.push({p:e,v:t,age:0,seed:Math.random()*100})}addRipple(e,t){this.ripples.length>=12||this.ripples.some(s=>s.body===e&&s.age<.25)||this.ripples.push({body:e,dir:t,age:0})}addMark(e,t,s){this.marks.length>900&&this.marks.shift(),this.marks.push({body:e,dir:$(Ae(e.orientation),t),radius:s,age:0,seed:Math.random()*100})}advance(e,t){this.flash=Math.max(0,this.flash-t*1.6);for(let s of this.marks)s.age+=t;this.marks=this.marks.filter(s=>s.body.alive&&!s.body.matter);for(let[s,i]of this.impacts)i.age+=t,(!s.alive||i.age>30)&&this.impacts.delete(s);for(let s of this.sb.world.bodies)s.glow>0&&(s.glow=Math.max(0,s.glow-t*90-s.glow*t*.05));for(let s of this.blobs)s.glow=Math.max(0,s.glow-t*2.5);this.consume(),this.watchDiscs(),this.sinceBite+=t,e>0&&this.sinceBite>.12&&(this.sinceBite=0,this.annihilate());for(let s of this.ripples)s.age+=t;this.ripples=this.ripples.filter(s=>s.age<1.8&&s.body.alive),e>0&&(this.moveEmbers(e,t),this.moveRocks(e),this.moveRings(e),this.moveShells(e)),this.moveBlobs(e)}attractors(){return this.sb.world.bodies.filter(e=>e.mass>1e18&&!e.hidden).sort((e,t)=>t.mass-e.mass).slice(0,24)}pull(e,t,s,i){let r=0,o=0,n=0;for(let a of t){let l=a.pos[0]-a.vel[0]*i-e[0],u=a.pos[1]-a.vel[1]*i-e[1],d=a.pos[2]-a.vel[2]*i-e[2],h=l*l+u*u+d*d;h=Math.max(h,a.radius*a.radius);let p=s*F*a.mass/(h*Math.sqrt(h));r+=l*p,o+=u*p,n+=d*p}return[r,o,n]}moveRocks(e){if(!this.rocks.length)return;let t=this.attractors(),s=this.sb.world.bodies.filter(a=>!a.hidden&&a.radius>3e4),i=O(Math.ceil(e/120),1,14),r=e/i,o=this.sb.gravity,n=[];for(let a of this.rocks){let l=a.p,u=a.v,d=!1;for(let h=0;h<i&&!d;h++){let p=e-(h+1)*r;u=R(u,this.pull(l,t,o,p),r);let v=R(l,u,r);for(let g of s){let f=[g.pos[0]-g.vel[0]*p,g.pos[1]-g.vel[1]*p,g.pos[2]-g.vel[2]*p],m=x(v,l),y=O(L(x(f,l),m)/Math.max(L(m,m),1),0,1),w=R(l,m,y);if(!(A(x(w,f))>g.radius+a.size)){this.land(g,G(x(w,f)),a),d=!0;break}}l=v}!d&&Number.isFinite(l[0])&&A(l)<3e13&&n.push({...a,p:l,v:u})}this.rocks=n}land(e,t,s){if(e.def.kind==="blackhole")return;if(Q(e)){this.sb.flash(R(e.pos,t,e.radius),e.radius*.05,.8,.8);return}let i=O(s.size*26,e.radius*.012,e.radius*.07);e.matter||this.addMark(e,t,i),this.sb.flash(R(e.pos,t,e.radius*1.01),i*1.3,.55,.7);let r=this.impacts.get(e)??{count:0,age:0};if(r.count++,this.impacts.set(e,r),e.hurt=Math.max(e.hurt,O(r.count/160,0,.5)),r.count>=40&&r.count%12===0&&e.radius>2e5){let o=this.sb.matter.clusterOf(e)??this.sb.matter.engage([e],this.sb.world,this.sb.gravity);if(o){r.count===40&&this.sb.linger(`storm:${e.uid}`,3600,600);let n=[t,...this.marks.filter(a=>a.body===e).slice(-5).map(a=>$(e.orientation,a.dir))];this.sb.matter.blast(o,n.slice(0,6).map(a=>({kind:te.impulse,pos:R(e.pos,a,e.radius*.93),radius:e.radius*.2,strength:300,extra:32e5})),12e3)}}}moveEmbers(e,t){if(!this.embers.length)return;let s=this.attractors(),i=this.sb.world.bodies.filter(a=>a.def.kind==="blackhole"),r=O(Math.ceil(e/60),1,12),o=e/r,n=[];for(let a of this.embers){let l=a.p,u=a.v,d=!1;for(let h=0;h<r&&!d;h++)u=R(u,this.pull(l,s,this.sb.gravity,e-(h+1)*o),o),l=R(l,u,o),d=i.some(p=>A(x(l,p.pos))<p.radius);a.age+=t,!d&&a.age<14&&n.push({...a,p:l,v:u})}this.embers=n}moveRings(e){if(!this.rings.length)return;let t=this.sb.gravity,s=this.sb.world.bodies;for(let i of this.rings){let r=i.host&&i.host.alive&&s.includes(i.host)?i.host:null;r?(i.centre=[...r.pos],i.drift=[...r.vel]):(i.host=null,i.centre=R(i.centre,i.drift,e));let o=s.filter(m=>m!==r&&!m.hidden&&m.mass>1e18&&A(x(m.pos,i.centre))<i.outer*30),n=r?s.filter(m=>m!==r&&!m.hidden&&m.mass>1e26&&!o.includes(m)):[],a=o.some(m=>A(x(m.pos,i.centre))<i.outer*4),l=r?t*F*r.mass:0,u=r&&l>0?2*Math.PI*Math.sqrt(i.inner**3/l):1/0,d=Math.ceil(e/Math.min(u/60,900));Number.isFinite(d)||(d=Math.ceil(e/600));let h=i.data;if(r&&!a&&d>10){let m=i.normal;for(let y=0;y<i.count;y++){if(!i.alive[y])continue;let w=[h[y*6],h[y*6+1],h[y*6+2]],b=A(w),B=Math.sqrt(l/(b*b*b))*e,k=Math.cos(B),M=Math.sin(B),S=C=>{let E=L(m,C),q=_(m,C);return[C[0]*k+q[0]*M+m[0]*E*(1-k),C[1]*k+q[1]*M+m[1]*E*(1-k),C[2]*k+q[2]*M+m[2]*E*(1-k)]};h.set([...S(w),...S([h[y*6+3],h[y*6+4],h[y*6+5]])],y*6)}continue}d=O(d,1,14);let p=e/d,v=[...o,...n],g=v.map(m=>{let y=x(m.pos,i.centre),w=A(y);return P(y,t*F*m.mass/(w*w*w))}),f=Math.min(1,p*2e-7);for(let m=0;m<i.count;m++){if(!i.alive[m])continue;let y=h[m*6],w=h[m*6+1],b=h[m*6+2],B=h[m*6+3],k=h[m*6+4],M=h[m*6+5];for(let S=0;S<d;S++){let C=0,E=0,q=0,D=y*y+w*w+b*b,I=Math.sqrt(D);if(r){if(I<r.radius*1.002){i.alive[m]=0;break}let T=-l/(D*I);C=y*T,E=w*T,q=b*T}for(let T=0;T<v.length;T++){let N=v[T],K=N.pos[0]-i.centre[0]-y,H=N.pos[1]-i.centre[1]-w,se=N.pos[2]-i.centre[2]-b,re=K*K+H*H+se*se,ge=Math.sqrt(re);if(ge<N.radius){i.alive[m]=0;break}let xe=t*F*N.mass/(re*ge);C+=K*xe-(r?g[T][0]:0),E+=H*xe-(r?g[T][1]:0),q+=se*xe-(r?g[T][2]:0)}B+=C*p,k+=E*p,M+=q*p,y+=B*p,w+=k*p,b+=M*p}if(r&&l>0&&i.alive[m]){let S=Math.hypot(y,w,b),C=i.normal,E=C[1]*b-C[2]*w,q=C[2]*y-C[0]*b,D=C[0]*w-C[1]*y,I=Math.hypot(E,q,D)||1,T=Math.sqrt(l/S)/I;E*=T,q*=T,D*=T,B+=(E-B)*f,k+=(q-k)*f,M+=(D-M)*f}h[m*6]=y,h[m*6+1]=w,h[m*6+2]=b,h[m*6+3]=B,h[m*6+4]=k,h[m*6+5]=M}}}moveBlobs(e){if(!this.blobs.length||e<=0)return;let t=this.attractors(),s=O(Math.ceil(e/60),1,20),i=e/s;for(let r of this.blobs){for(let o=0;o<s;o++)r.vel=R(r.vel,this.pull(r.pos,t,this.sb.gravity,e-(o+1)*i),i),r.pos=R(r.pos,r.vel,i);for(let o of this.sb.world.bodies){if(o.hidden||Q(o)||A(x(r.pos,o.pos))>o.radius*1.1)continue;let n=Math.min(1,e/500);r.vel=[r.vel[0]+(o.vel[0]-r.vel[0])*n,r.vel[1]+(o.vel[1]-r.vel[1])*n,r.vel[2]+(o.vel[2]-r.vel[2])*n]}}}annihilate(){let e=this.sb;for(let t of this.blobs){for(let s of[...e.world.bodies])if(!(s.hidden||s.def.kind==="blackhole"||A(x(t.pos,s.pos))>t.radius+s.radius)){if(t.glow=1,s.def.kind==="star"){let r=Math.min(t.mass,t.initial*.01);t.mass-=r,s.mass=Math.max(s.mass*.2,s.mass-r),e.flash(R(s.pos,G(x(t.pos,s.pos)),s.radius),t.radius*3,2.2,.6);continue}e.matter.clusterOf(s)===void 0&&e.matter.engage([s],e.world,e.gravity)}for(let s of e.matter.clusters){let i=40*Math.max(...[...s.pieces].map(r=>r.radius),1);A(x(t.pos,s.pos))>i||(e.matter.blast(s,[{kind:te.annihilate,pos:t.pos,radius:t.radius,strength:230,extra:6e5}],12e3),e.flash(t.pos,t.radius*1.3,.8,.3))}}}consume(){let e=this.sb.matter.annihilated;if(this.sb.matter.annihilated=0,e>0&&this.blobs.length){let t=e/this.blobs.length;for(let s of this.blobs)s.mass-=t,s.glow=1}for(let t of this.blobs)t.radius=t.full*Math.cbrt(Math.max(0,t.mass/t.initial));this.blobs=this.blobs.filter(t=>t.mass>t.initial*.03)}moveShells(e){let t=this.sb;for(let s of this.shells){let i=s.radius;s.radius+=s.speed*e,s.age+=e,s.centre=R(s.centre,s.drift,e);let r=t.world.bodies.filter(o=>!o.hidden&&!Q(o)&&!s.struck.has(o.uid)).map(o=>({b:o,d:A(x(o.pos,s.centre))})).filter(o=>o.d-o.b.radius<=s.radius&&o.d+o.b.radius>=i).sort((o,n)=>o.d-n.d);for(let{b:o,d:n}of r)s.struck.add(o.uid),this.strike(s,o,n)}this.shells=this.shells.filter(s=>s.radius<80*149597870700)}strike(e,t,s){let i=this.sb,r=G(x(t.pos,e.centre)),o=O(.75*149597870700/Math.max(s,149597870700*.05),.02,1)**2,n=5200*o;if(t.vel=R(t.vel,r,n),t.hurt=Math.max(t.hurt,O(o*1.6,0,1)),i.thrown.add(t),t.radius>4e5&&e.broken<4&&o>.08){let a=i.matter.clusterOf(t)??i.matter.engage([t],i.world,i.gravity);if(a){e.broken++;let l=Math.sqrt(2*F*t.mass/t.radius);i.matter.blast(a,[{kind:te.impulse,pos:R(t.pos,r,-t.radius*.75),radius:t.radius*1.55,strength:l*(.35+1.2*Math.sqrt(o)),extra:9e6*Math.sqrt(o)}],3e4)}}t.glow=Math.max(t.glow,2600*Math.sqrt(o)),i.flash(R(t.pos,r,-t.radius),t.radius*(1.5+2*o),1.5+o*2,2)}ringFrame(e,t,s){let i=e.host;if(i)return{base:x(i.dpos,t),f:i.factor};let r=s.toDisplay(e.centre),o=s.toDisplay(R(e.centre,s.axes().right,e.outer));return{base:x(r,t),f:A(x(o,r))/e.outer}}get dotCount(){let e=this.rocks.length+this.embers.length;for(let t of this.rings)for(let s=0;s<t.count;s++)e+=t.alive[s];return e}dots(e,t,s){let i=(r,o,n,a)=>e.add(ae.glow,r,o,n,0,a[0],a[1],a[2],.85,2.3);for(let r of this.rocks){let o=x(s.toDisplay(r.p),t);i(o[0],o[1],o[2],[.68,.55,1])}for(let r of this.rings){let{base:o,f:n}=this.ringFrame(r,t,s),a=r.data;for(let l=0;l<r.count;l++)r.alive[l]&&i(o[0]+a[l*6]*n,o[1]+a[l*6+1]*n,o[2]+a[l*6+2]*n,[.35,.93,.93])}for(let r of this.embers){let o=x(s.toDisplay(r.p),t);i(o[0],o[1],o[2],[.92,.92,.92])}}sprites(e,t,s){let i=n=>x(n,t),r=s.axes().right,o=(n,a)=>A(x(s.toDisplay(R(n,r,a)),s.toDisplay(n)));for(let n of this.rocks){let a=i(s.toDisplay(n.p)),l=A(a),u=n.ice?[.74,.8,.9]:[.33,.27,.22];e.add(ae.rock,a[0],a[1],a[2],Math.min(n.size*6,l*.016),u[0],u[1],u[2],.92,1.7,n.seed)}for(let n of this.rings){let a=n.host,{base:l,f:u}=this.ringFrame(n,t,s),d=(a?a.radius:n.inner)*(n.tone?.0075:.0065)*u,h=n.tone?[.52,.45,.34]:n.ice?[.8,.83,.88]:[.55,.45,.36],p=n.data,v=n.tone!==null,g=Math.sqrt(Math.PI*(n.outer**2-n.inner**2)/n.count/1.3)*u,f=d*s.pixelAngle**-1/5,m=v?this.sb.world.bodies.find(b=>b.def.kind==="star"&&!b.hidden):void 0,y=a&&m?G(x(m.pos,n.centre)):null,w=[n.normal[0],n.normal[1],n.normal[2],1];for(let b=0;b<n.count;b++){if(!n.alive[b])continue;let B=n.tone?n.tone[b]:.75+.5*(b*.6180339%1),k=l[0]+p[b*6]*u,M=l[1]+p[b*6+1]*u,S=l[2]+p[b*6+2]*u;if(v&&k*k+M*M+S*S>f*f){if(w[3]=1,y&&a){let q=p[b*6],D=p[b*6+1],I=p[b*6+2],T=q*y[0]+D*y[1]+I*y[2];T<0&&q*q+D*D+I*I-T*T<a.radius*a.radius&&(w[3]=.06)}let C=B*B,E=a?Math.max(Ui(Math.hypot(p[b*6],p[b*6+1],p[b*6+2])/a.radius)[0],.3):1;e.add(ae.haze,k,M,S,g*1.3/Math.sqrt(E),.34*C+.03,.29*C+.02,.22*C+.015,(.14+.28*B)*(.6+.4*E),1.1,0,w)}else e.add(ae.rock,k,M,S,d*(.6+b*.754877%1),h[0]*B,h[1]*B,h[2]*B,1,1.15,b%97)}}for(let n of this.marks){let a=n.body;if(a.hidden)continue;let l=$(a.orientation,n.dir),u=i(R(a.dpos,l,a.drawn*1.0015)),d=n.radius*(a.drawn/a.radius);e.add(ae.scorch,u[0],u[1],u[2],d,.05,.035,.03,.82,0,n.seed,l);let h=Math.exp(-n.age/5);h>.03&&e.add(ae.ember,u[0]*.9999,u[1]*.9999,u[2]*.9999,d*.8,3.2,1.15,.3,h,0,n.seed,l)}for(let n of this.blobs){let a=i(s.toDisplay(n.pos)),l=Math.max(o(n.pos,n.radius),A(a)*.004);e.add(ae.glow,a[0],a[1],a[2],l*2.4,.6,.85,1.4,.55+.45*n.glow,6),e.add(ae.glow,a[0],a[1],a[2],l,2.2,2.6,3.4,.9,3)}for(let n of this.shells){let a=s.toDisplay(n.centre),l=o(n.centre,n.radius),u=i(a),d=O(1.3-n.radius/(45*149597870700),.12,1);e.add(ae.shell,u[0],u[1],u[2],l,1.6,.85,.55,d,0,.055)}for(let n of this.sb.flashes){let a=i(s.toDisplay(n.pos)),l=n.age/n.life,u=Math.max(o(n.pos,n.radius),A(a)*.006)*(.45+.9*Math.min(1,n.age*6)),d=Math.min(2,n.strength)*(1-l)*(1-l);e.add(ae.glow,a[0],a[1],a[2],u*2,1.5,.85,.45,d*.55,3),e.add(ae.glow,a[0],a[1],a[2],u*.55,4,3,2,d,2)}if(this.paint){let n=this.paint,a=o(n.anchor,n.spacing)*.72;for(let l=0;l<n.points.length;l++){let u=i(s.toDisplay(n.points[l])),d=.8+.4*(l*.6180339%1);e.add(ae.rock,u[0],u[1],u[2],a,.55*d,.42*d,.32*d,.55,1,l%89)}}for(let n of this.embers){let a=i(s.toDisplay(n.p)),l=Math.min(1,(14-n.age)/3);e.add(ae.glow,a[0],a[1],a[2],A(a)*.0052,3.2,1.7,.6,.5*l,2.2,n.seed)}for(let n of this.ripples){let a=n.body,l=i(R(a.dpos,n.dir,a.drawn*1.002));e.add(ae.ripple,l[0],l[1],l[2],a.drawn*(.05+.4*n.age),2.6,1.9,1,1-n.age/1.8,0,0,n.dir)}for(let n of this.sb.world.bodies){if(n.def.kind!=="blackhole"||n.hidden)continue;let a=i(n.dpos);e.add(ae.glow,a[0],a[1],a[2],n.drawn*2.3,1.1,.55,.2,.04+.32*O(this.sb.feeding(n),0,1),0)}}};var ce=198892e25,Ce=597237e19,Oi=(c,e,t,s,i,r,o)=>({id:c,kind:"star",name:{en:e,pt:t},mass:s,radius:i,composition:"gas",rotation:[286,64,0,14],appearance:{map:null,style:"star",color:r,tint:o},blurb:{en:"",pt:""},facts:{en:[],pt:[]}}),bs=Oi("reddwarf","Red dwarf","An\xE3 vermelha",.2*ce,153e6,[1,.5,.32],[1,.34,.14,.85]),pn=Oi("bluegiant","Blue giant","Gigante azul",8*ce,28e8,[.68,.8,1],[.56,.72,1.45,.92]),Li=Oi("whitedwarf","White dwarf","An\xE3 branca",.9*ce,6e6,[.85,.9,1],[1.05,1.18,1.6,.95]),Je=c=>3e6*Math.min(2.6,Math.max(.75,Math.cbrt(c/1e30)));function ys(c){return{id:"blackhole",kind:"blackhole",name:{en:"Black hole",pt:"Buraco negro"},mass:c,radius:Je(c),composition:"rock",rotation:[0,90,0,0],appearance:{map:null,style:"rock",color:[.95,.62,.3]},blurb:{en:"",pt:""},facts:{en:[],pt:[]}}}var fn={rock:{density:3300,composition:"rock",from:"moon"},iron:{density:7870,composition:"iron",from:"mercury",tint:[1.05,.86,.68,.8]},ice:{density:1e3,composition:"ice",from:"europa"},lava:{density:3e3,composition:"lava",from:"io",molten:1750},gas:{density:1300,composition:"gas",from:"neptune"}};function ho(c,e){let t=fn[e],s=W[t.from];return{density:t.density,def:{...c,composition:t.composition,appearance:{...s.appearance,flattening:t.composition==="gas"?.02:0,rings:void 0,plume:void 0,height:void 0,clouds:void 0,molten:t.molten,tint:t.tint}}}}var po=(c,e,t,s,i,r,o,n)=>({...W[o],id:c,kind:"asteroid",name:{en:e,pt:t},parent:void 0,mass:s,radius:i,composition:r,appearance:{...W[o].appearance,tint:n},blurb:{en:"",pt:""},facts:{en:[],pt:[]}}),mn=po("rockball","Asteroid","Asteroide",1e20,2e5,"rocky","vesta"),vn=po("ironball","Iron ball","Bola de ferro",7870*4*Math.PI*4e5**3/3,4e5,"iron","mercury",[1.05,.86,.68,.8]),xs={asteroid:mn,ironball:vn,moon:W.moon,mars:W.mars,earth:W.earth,jupiter:W.jupiter},qt={id:"sculpture",kind:"dwarf",name:{en:"Sculpted world",pt:"Mundo esculpido"},mass:1e23,radius:2e6,composition:"rock",rotation:[0,90,0,0],appearance:{map:"moon",style:"rock",color:[.85,.55,.35]},blurb:{en:"",pt:""},facts:{en:[],pt:[]}},qi=[...["sun"].map(c=>({def:W[c],swatch:"star-sun"})),{def:bs,swatch:"star-red"},{def:pn,swatch:"star-blue"},{def:Li,swatch:"star-white"},...["mercury","venus","earth","mars","jupiter","saturn","uranus","neptune","pluto","moon","io","europa","ganymede","callisto","titan","enceladus","triton","charon","ceres","vesta","pallas","hygiea","encke"].map(c=>({def:W[c],swatch:W[c].appearance.map}))];var Q=c=>c.def.kind==="star"||c.def.kind==="blackhole",ws=9e4,At=(c,e)=>c.id.startsWith("fragment-")&&c.mass<.05*e.mass,Ms=class{constructor(e){this.matter=e;this.world.onRails=!1,e.onChange=()=>this.revision++,this.extras=new St(this)}matter;world=new Xe(!1);nbody=new vs;initial=[];gravity=1;flashes=[];revision=0;thrown=new WeakSet;throws=0;markThrown(e){this.thrown.add(e),this.throws++}extras;mapPoint=e=>e;feed=new Map;dtReal=1/60;drained=new Map;watches=new Map;touching=new Set;now=0;enter(e){let t=e.bodies.map(s=>({id:s.id,def:s.def,mass:s.mass,radius:s.radius,pos:[...s.pos],vel:[...s.vel],orientation:[...s.orientation],omega:P($(s.frame,[0,0,1]),s.spinRate),fragment:!1}));this.initial=t,this.load(t)}restart(){this.load(this.initial)}load(e){this.matter.clear(),this.world.clear(),this.forgetEffects();for(let t of e)this.spawn(t);this.gravity=1,this.revision++}forgetEffects(){this.flashes=[],this.extras.clear(),this.feed.clear(),this.drained.clear(),this.watches.clear(),this.touching.clear()}flash(e,t,s,i){this.flashes.length>40&&this.flashes.shift(),this.flashes.push({pos:e,radius:t,strength:s,age:0,life:i})}feeding(e){return this.feed.get(e.uid)??0}spawn(e){let t=ye(e.def,e.id);return t.mass=e.mass,t.radius=e.radius,t.pos=[...e.pos],t.vel=[...e.vel],t.orientation=[...e.orientation],t.frame=[...e.orientation],t.spin=0,t.omega=[...e.omega],t.spinRate=A(e.omega),t.fragment=e.fragment,t.drawn=e.radius,this.world.add(t)}insert(e,t,s,i={}){let r=e.rotation[3]*Math.PI/180/86400,o=i.orientation??He(e.rotation[0],e.rotation[1]),n=this.spawn({id:i.id??e.id,def:e,mass:i.mass??e.mass,radius:i.radius??e.radius,pos:t,vel:s,orientation:o,omega:i.omega??P($(o,[0,0,1]),r),fragment:!0});return this.revision++,n}remove(e){this.matter.forget(e),this.world.remove(e),this.revision++}clearAll(){this.matter.clear(),this.world.clear(),this.forgetEffects(),this.gravity=1,this.revision++}assess(e,t){if(e.hidden||t.hidden)return null;let s=this.matter.clusterOf(e),i=this.matter.clusterOf(t);if(s&&s===i)return null;let[r,o]=e.mass<=t.mass?[e,t]:[t,e],n=Z(e.pos,t.pos),a=e.radius+t.radius,l=1.6*r.radius*Math.cbrt(o.mass/Math.max(r.mass,1));if(n>Math.max(30*a,l))return null;if(Q(e)&&Q(t)){let m=e.def.kind==="blackhole"?e:t.def.kind==="blackhole"?t:null,y=m===e?t:e;return m&&y.def.kind==="star"?n<.35*(m.radius+y.radius)?{merge:[m,y]}:null:n<.8*a?{merge:[o,r]}:null}let u=x(t.pos,e.pos),d=x(t.vel,e.vel),h=L(u,d)<0,p=n<1.08*a;if(!p&&h){let m=O(A(d)*2500,3*a,12*a);n<m&&gs(e,t,this.gravity)<1.1*a&&(p=!0)}let v=this.matter.isFrozen(r),g=r.radius>ws&&this.gravity>0&&n<l*(v?.85:1)&&!Q(r);if(!p&&!g)return null;let f=Q(r)?null:r.radius<ws&&!r.matter?r:null;if(f)return p&&n<1.02*a?{swallow:[o,f]}:null;if(Q(e)||Q(t)){let m=Q(e)?t:e;return this.matter.clusterOf(m)?null:{bodies:[m]}}return!p&&o.mass>5*r.mass?s||i?{bodies:[r,o]}:{bodies:[r]}:{bodies:[r,o]}}encounters(){let e=this.world.bodies,t=[];for(let s=0;s<e.length;s++)for(let i=s+1;i<e.length;i++){let r=this.assess(e[s],e[i]);r&&t.push(r)}for(let s of t)if("merge"in s)this.mergeCompact(...s.merge);else if("swallow"in s)this.swallow(...s.swallow);else{let i=s.bodies.filter(r=>r.alive);i.length&&!(i.length===1&&this.matter.clusterOf(i[0]))&&this.matter.engage(i,this.world,this.gravity)}}urgent(){let e=this.world.bodies;for(let t=0;t<e.length;t++)for(let s=t+1;s<e.length;s++)if(this.assess(e[t],e[s]))return!0;return!1}mergeCompact(e,t){if(!e.alive||!t.alive)return;this.drained.delete(t);let s=e.mass+t.mass;e.pos=P(z(P(e.pos,e.mass),P(t.pos,t.mass)),1/s),e.vel=P(z(P(e.vel,e.mass),P(t.vel,t.mass)),1/s),e.radius=e.def.kind==="blackhole"?Je(s):e.radius*(s/e.mass)**.8,e.mass=s,this.flash(t.pos,e.radius*3,3,2.4),this.remove(t)}swallow(e,t){if(!e.alive||!t.alive)return;let s=e.mass+t.mass;e.vel=P(z(P(e.vel,e.mass),P(t.vel,t.mass)),1/s),e.mass=s;let i=G(x(t.pos,e.pos));this.flash(R(e.pos,i,e.radius*1.005),Math.max(t.radius*30,e.radius*.07),1.4,1.6),e.def.kind==="star"&&this.extras.addRipple(e,i),this.remove(t)}advance(e,t){if(e<=0)return this.matter.placeMembers(t),this.extras.advance(0,this.dtReal),{span:0,steps:0,dt:0};this.encounters();let s=this.matter.plan(e),i=new Set;for(let n of this.matter.clusters)for(let a of n.members)i.add(a);let r=[...this.world.bodies.filter(n=>!i.has(n)),...this.matter.clusters],o=this.nbody.advance(r,s.span,this.gravity,6e3,()=>this.urgent());o<s.span*.999&&(s=this.matter.plan(o)),this.matter.placeMembers(t+o);for(let n of this.world.bodies){if(i.has(n))continue;let a=A(n.omega);a<=0||(n.orientation=oi(Te(Ne(P(n.omega,1/a),a*o%(2*Math.PI)),n.orientation)),n.frame=n.orientation,n.spinRate=a)}return this.drain(o),this.now=t+o,this.extras.advance(o,this.dtReal),this.observe(),{...s,span:o}}linger(e,t,s){this.watches.set(e,{at:this.now,hold:t,rate:s})}impactRate(e,t){let s=e.radius+t.radius,i=Math.max(Z(e.pos,t.pos),s),r=x(t.vel,e.vel),o=Math.sqrt(Math.max(L(r,r)+2*F*this.gravity*(e.mass+t.mass)*(1/s-1/i),9e6)),n=s/o;return{tau:n,rate:O(5*n/7,90,900)}}observe(){let e=this.world.bodies;for(let t=0;t<e.length;t++){let s=e[t];if(!s.hidden)for(let i=t+1;i<e.length;i++){let r=e[i];if(r.hidden)continue;let o=s.uid<r.uid?`${s.uid}:${r.uid}`:`${r.uid}:${s.uid}`,n=s.def.kind==="blackhole"?s:r.def.kind==="blackhole"?r:null;if(n){let d=n===s?r:s;if(Q(d)||d.radius<ws||At(d,n))continue;let h=d.radius*Math.cbrt(n.mass/Math.max(d.mass,1));if(Z(s.pos,r.pos)>1.6*h||this.touching.has(o))continue;this.touching.add(o);let p=Math.sqrt(h**3/(F*Math.max(this.gravity,.1)*n.mass));this.linger(o,3*p,O(p/4,90,400));continue}if(s.radius<7e5||r.radius<7e5||Q(s)&&Q(r)||At(s,r)||At(r,s))continue;let a=s.radius+r.radius,l=Z(s.pos,r.pos),u=this.touching.has(o);if(!u&&l<1.03*a){this.touching.add(o);let{tau:d,rate:h}=this.impactRate(s,r);this.linger(o,6*d,h)}else u&&l>1.3*a&&this.touching.delete(o)}}}watchRate(){let e=1/0;for(let[t,s]of this.watches){let i=this.now-s.at;i<s.hold?e=Math.min(e,s.rate):i<3*s.hold?e=Math.min(e,s.rate*40**((i-s.hold)/(2*s.hold))):this.watches.delete(t)}return e}tidalApproach(){let e=1/0,t=this.world.bodies;for(let s of t)if(!(s.def.kind!=="blackhole"||s.hidden))for(let i of t){if(i===s||i.hidden||Q(i)||i.radius<ws||At(i,s))continue;let r=x(i.pos,s.pos),o=x(i.vel,s.vel),n=L(r,o);if(n>=0)continue;let a=A(r),l=1.6*i.radius*Math.cbrt(s.mass/Math.max(i.mass,1));if(a<l||gs(s,i,this.gravity)>l)continue;let u=(a-l)/Math.max(-n/a,1);u>(this.thrown.has(i)?4e7:2e4)||(e=Math.min(e,Math.max(150,u/2.5)))}return e}drain(e){if(e<=0)return;let t=this.world.bodies.filter(s=>s.def.kind==="blackhole");if(t.length){for(let s of[...this.world.bodies])if(!(s.def.kind!=="star"||!s.alive))for(let i of t){let r=Z(s.pos,i.pos),o=s.radius*Math.cbrt(i.mass/s.mass)*1.7+i.radius;if(r>o)continue;let n=this.drained.get(s)??{mass:s.mass,radius:s.radius};this.drained.set(s,n);let a=O(1.4-r/o,.15,1),l=Math.min(s.mass,n.mass*a*(e/9e3)),u=i.mass+l;i.vel=P(R(P(i.vel,i.mass),s.vel,l),1/u),i.mass=u,i.radius=Je(u),s.mass-=l,s.radius=n.radius*Math.max(.2,s.mass/n.mass)**.8,this.feed.set(i.uid,1);let d=G(x(i.pos,s.pos)),h=G(_(d,[0,0,1])),p=x(i.vel,s.vel);for(let v=0;v<6;v++){let g=()=>(Math.random()-.5)*s.radius*.35,f=[s.pos[0]+d[0]*s.radius+g(),s.pos[1]+d[1]*s.radius+g(),s.pos[2]+d[2]*s.radius+g()*.3],m=Math.sqrt(F*this.gravity*i.mass/Math.max(r,1))*.6;this.extras.addEmber(f,[s.vel[0]+p[0]*.2+h[0]*m*(.7+.5*Math.random()),s.vel[1]+p[1]*.2+h[1]*m*(.7+.5*Math.random()),s.vel[2]+h[2]*m])}if(s.mass<n.mass*.06){this.flash(s.pos,s.radius*4,2,2),i.mass+=s.mass,this.drained.delete(s),this.remove(s);break}}}}absorb(){for(let e of this.matter.absorbed){let t=this.world.bodies.find(r=>r.uid===e.uid);if(!t||!Q(t)||e.mass<=0)continue;let s=t.mass+e.mass,i=G(x(P(e.momentum,1/e.mass),t.vel));t.vel=P(R(e.momentum,t.vel,t.mass),1/s),t.def.kind==="blackhole"?(t.radius=Je(s),this.feed.set(t.uid,Math.min(1,(this.feed.get(t.uid)??0)+e.mass/2e21))):(t.radius*=(s/t.mass)**.8,e.mass>1e19&&this.extras.addRipple(t,P(i,-1))),t.mass=s}this.matter.absorbed=[]}tick(e){this.dtReal=e,this.absorb();for(let[t,s]of this.feed)this.feed.set(t,s*Math.exp(-e*.5));for(let t of this.flashes)t.age+=e;this.flashes=this.flashes.filter(t=>t.age<t.life)}forecast(){let e=null,t=this.world.bodies;for(let s=0;s<t.length;s++){let i=t[s];if(!(i.hidden||i.radius<7e5))for(let r=s+1;r<t.length;r++){let o=t[r];if(o.hidden||o.radius<7e5)continue;let n=x(o.pos,i.pos),a=x(o.vel,i.vel),l=L(n,a);if(l>=0)continue;let u=A(n),d=i.radius+o.radius;if(At(i,o)&&!this.thrown.has(i)||At(o,i)&&!this.thrown.has(o))continue;let h=-l/Math.max(u,1),p=Math.max(0,u-d)/Math.max(h,1);if(e&&p>=e.time||gs(i,o,this.gravity)>1.02*d)continue;let[v,g]=i.mass<=o.mass?[i,o]:[o,i];p>(this.thrown.has(i)||this.thrown.has(o)?4e7:2e4)||(e={big:g,small:v,time:p})}}return e}pace(e){let t=this.matter.busy;if(this.extras.busy)return 2600;if(this.extras.blobs.length)return 450;let s=this.watchRate();if(e&&e.time>0){let r=this.thrown.has(e.big)||this.thrown.has(e.small),o=this.impactRate(e.big,e.small).rate,n=r?e.time>3e4?e.time/.6:Math.max(o,e.time/1.2):Math.max(o,e.time/3);return Math.min(n,s,t?1e9:1/0)}let i=this.tidalApproach();return i<1/0?Math.min(i,s):t?Math.min(s,1e9):s<1/0?s:null}share(){for(let e of this.matter.clusters){let t=this.primaryOf(e);if(!t)continue;let s=t.factor;for(let i of e.members)i!==t&&(i.dpos=z(t.dpos,P(x(i.pos,t.pos),s)),i.factor=s,i.drawn=i.radius*s)}}primaryOf(e){let t=null;for(let s of e.members)(!t||s.mass>t.mass)&&(t=s);return t}display(e){let t=this.primaryOf(e);return t?{at:z(t.dpos,P(x(e.pos,t.pos),t.factor)),scale:t.factor}:{at:this.mapPoint(e.pos),scale:1}}present(e,t){this.matter.present(this.world,e,t,s=>this.display(s))}displayOf=e=>this.display(e)};var ks=class{constructor(e,t,s){this.rig=e;this.scale=t;this.world=s}rig;scale;world;near=[];parents=[];focus=null;focusWeight=0;ignore=new Set;get projection(){return{pos:this.rig.pos,forward:this.rig.forward,up:this.rig.up,fovY:Qe,width:window.innerWidth,height:window.innerHeight}}prepare(){let e=this.world().bodies.filter(s=>!s.hidden&&!this.ignore.has(s));this.parents=e.filter(s=>s.def.kind!=="star"&&s.def.kind!=="asteroid"&&s.def.kind!=="comet"&&s.mass>1e22).sort((s,i)=>i.mass-s.mass),this.focus=this.rig.focus(),this.focusWeight=0;let t=this.focus;if(t&&t.alive){let s=A(x(t.dpos,this.rig.pos)),i=Pt(t);this.focusWeight=1-Y(Math.log(60*i),Math.log(600*i),Math.log(Math.max(s,1)))}this.near=[];for(let s of e){let i=s.radius,r=Se([0,0,1]),o=u=>A(x(this.general(R(s.pos,r,u)),s.dpos)),n=o(1.5*i),a=Math.max(0,s.drawn*1.5-n),l=Math.max((o(3*i)-n)/(1.5*i),.02);this.near.push({body:s,excess:a,fade:Math.max(2.5*a/l,i)})}}general(e){let t=this.scale.mapPoint(e);for(let i of this.parents){let r=5.5*Math.cbrt(i.mass),o=x(e,i.pos),n=A(o);if(n>=2*r)continue;let a=1-Y(r,2*r,n);t=he(t,this.scale.mapAround(i,o),a)}let s=this.focus;if(s&&this.focusWeight>0){let i=A(x(e,s.pos)),r=Pt(s),o=this.focusWeight*(1-Y(300*r,600*r,i));o>0&&(t=he(t,z(s.dpos,x(e,s.pos)),o))}return t}toDisplay(e){let t=this.general(e),s=null,i=80;for(let v of this.near){let g=e[0]-v.body.pos[0],f=e[1]-v.body.pos[1],m=e[2]-v.body.pos[2],y=Math.sqrt(g*g+f*f+m*m)/v.body.radius;y<i&&(i=y,s=v)}if(!s)return t;let r=s.body,o=x(e,r.pos),n=A(o);if(n<1)return r.dpos;let a=x(t,r.dpos),l=A(a),u=r.radius,d=n<=1.5*u?Math.max(l,r.factor*n):l+s.excess*Math.exp(-(n-1.5*u)/s.fade),h=P(o,1/n),p=l>0?G(he(h,P(a,1/l),Y(2*u,20*u,n))):h;return R(r.dpos,p,d)}screenOfDisplay(e){let t=this.projection,s=G(t.forward),i=G(_(s,t.up)),r=_(i,s),o=x(e,t.pos),n=L(o,s),a=t.height/2/Math.tan(t.fovY/2);return n<=0?{x:-1e5,y:-1e5,z:n,ok:!1}:{x:t.width/2+L(o,i)/n*a,y:t.height/2-L(o,r)/n*a,z:n,ok:!0}}screen(e){return this.screenOfDisplay(this.toDisplay(e))}disc(e){return us(this.projection,e)}ray(e,t){let s=this.projection,i=G(s.forward),r=G(_(i,s.up)),o=_(r,i),n=Math.tan(s.fovY/2)/(s.height/2),a=G(z(i,z(P(r,(e-s.width/2)*n),P(o,-(t-s.height/2)*n))));return{origin:s.pos,dir:a}}axes(){let e=G(this.rig.forward),t=G(_(e,this.rig.up));return{forward:e,right:t,up:_(t,e)}}pixelsFor(e,t,s=!1){let i=Math.max(A(x(this.toDisplay(e),this.rig.pos)),1);return this.scale.estimate(t,i,s)/i/this.pixelAngle}get pixelAngle(){return 2*Math.tan(Qe/2)/Math.max(window.innerHeight,1)}onBody(e,t,s,i=0){let{origin:r,dir:o}=this.ray(t,s),n=x(e.dpos,r),a=L(n,o);if(a<=0)return null;let l=L(n,n)-a*a,u=e.drawn,d=u+i*this.pixelAngle*a;if(l>d*d)return null;let h=R(r,o,a-Math.sqrt(Math.max(0,u*u-l))),p=G(x(h,e.dpos));return{point:R(e.pos,p,e.radius),dir:p}}surface(e,t,s=()=>!0){let i=null,r=1/0;for(let o of this.world().bodies){if(o.hidden||this.ignore.has(o)||!s(o))continue;let n=this.onBody(o,e,t,6);if(!n)continue;let a=A(x(o.dpos,this.rig.pos))-o.drawn;a<r&&(r=a,i={body:o,...n})}return i}onPlane(e,t,s,i,r=s){let o=G(i);Math.abs(L(o,G(this.rig.forward)))<.2&&(o=G(this.rig.forward));let n=Se(o),a=_(o,n),l=L(x(r,s),n),u=L(x(r,s),a),d=(g,f)=>z(s,z(P(n,g),P(a,f))),h=(g,f)=>{let m=this.screen(d(g,f));return m.ok?[m.x-e,m.y-t]:[1e5,1e5]},p=h(l,u),v=Math.hypot(p[0],p[1]);for(let g=0;g<40&&v>.4;g++){let f=Math.max(Math.hypot(l,u),A(x(this.rig.pos,this.toDisplay(d(l,u))))*.05,1e4),m=f*1e-4,y=h(l+m,u),w=h(l,u+m),b=(y[0]-p[0])/m,B=(w[0]-p[0])/m,k=(y[1]-p[1])/m,M=(w[1]-p[1])/m,S=b*M-B*k,C,E;Math.abs(S)<1e-30?(C=-(b*p[0]+k*p[1])*f*f,E=-(B*p[0]+M*p[1])*f*f):(C=(-p[0]*M+p[1]*B)/S,E=(-p[1]*b+p[0]*k)/S);let q=Math.hypot(C,E),D=f*1.5;q>D&&(C*=D/q,E*=D/q);let I=1,T=h(l+C,u+E);for(;Math.hypot(T[0],T[1])>v&&I>1/64;)I/=2,T=h(l+C*I,u+E*I);if(Math.hypot(T[0],T[1])>=v)break;l+=C*I,u+=E*I,p=T,v=Math.hypot(p[0],p[1])}return d(l,u)}surfaceCircle(e,t,s,i=40){let r=[],o=Se(t),n=_(t,o),a=O(s/e.radius,.01,1.5);for(let l=0;l<=i;l++){let u=l/i*2*Math.PI,d=z(P(o,Math.cos(u)),P(n,Math.sin(u))),h=z(P(t,Math.cos(a)),P(d,Math.sin(a))),p=R(e.dpos,h,e.drawn*1.01);if(L(h,x(this.rig.pos,p))<0){r.push([NaN,NaN]);continue}let v=this.screenOfDisplay(p);r.push([v.x,v.y])}return r}};function Ii(c,e,t){return c.filter(i=>i.uid!==e.uid&&i.mass>1e18).map(i=>{let r=A(x(i.pos,e.pos));return{g:i,score:t.includes(i.uid)?1/0:i.mass/Math.max(r*r,1)}}).sort((i,r)=>r.score-i.score).slice(0,9).map(i=>i.g)}function Ps(c,e,t,s={}){let i=[{...c,pos:[...c.pos],vel:[...c.vel]},...e.map(b=>({...b,pos:[...b.pos],vel:[...b.vel]}))],r=i[0],o=s.horizon??4e7,n=s.steps??1600,a=s.frame!==void 0?i.find(b=>b.uid===s.frame):void 0,l=a?[...a.pos]:[0,0,0],u=s.watch!==void 0?i.find(b=>b.uid===s.watch):void 0,d=i.map(()=>[0,0,0]),h=()=>{for(let b of d)b[0]=b[1]=b[2]=0;for(let b=0;b<i.length;b++)for(let B=b+1;B<i.length;B++){let k=i[B].pos[0]-i[b].pos[0],M=i[B].pos[1]-i[b].pos[1],S=i[B].pos[2]-i[b].pos[2],C=Math.max(k*k+M*M+S*S,1e12),E=t*F/(C*Math.sqrt(C));d[b][0]+=k*E*i[B].mass,d[b][1]+=M*E*i[B].mass,d[b][2]+=S*E*i[B].mass,d[B][0]-=k*E*i[b].mass,d[B][1]-=M*E*i[b].mass,d[B][2]-=S*E*i[b].mass}},p=[],v=()=>p.push(a&&a!==r?z(x(r.pos,a.pos),l):[...r.pos]);v();let g=null,f=null,m=0,y=0,w=null;h();for(let b=0;b<n&&m<o;b++){let B=o/200;for(let M=1;M<i.length;M++){let S=x(i[M].pos,r.pos),C=A(S),E=A(x(i[M].vel,r.vel)),q=F*Math.max(t,.05)*(i[M].mass+r.mass);B=Math.min(B,.04*C/Math.max(E,1),.05*Math.sqrt(C*C*C/q))}B=O(B,1,o/50);for(let M=0;M<i.length;M++){let S=i[M];S.vel=R(S.vel,d[M],B/2),S.pos=R(S.pos,S.vel,B)}h();for(let M=0;M<i.length;M++)i[M].vel=R(i[M].vel,d[M],B/2);if(m+=B,v(),u){let M=x(r.pos,u.pos),S=A(M);(!g||S<g.distance)&&(g={offset:M,distance:S,time:m})}let k=null;for(let M=1;M<i.length;M++)A(x(i[M].pos,r.pos))<i[M].radius+r.radius&&(k=i[M]);if(k){let M=x(k.pos,r.pos),S=x(r.vel,k.vel),C=A(S);f={uid:k.uid,time:m,speed:C,angle:Math.acos(O(L(G(M),P(S,1/Math.max(C,1))),-1,1))};break}if(a&&a!==r){let M=G(x(r.pos,a.pos));if(w&&(y+=Math.acos(O(L(w,M),-1,1))),w=M,y>Math.PI*2.05)break}}return{points:p,hit:f,closest:g}}var fo=c=>({pos:c.pos,vel:c.vel,mass:c.mass,radius:c.radius,uid:c.uid}),mo=(c,e,t,s,i=1)=>Math.sqrt(2*F*Math.max(i,.2)*(c+e)/(t+s));function gn(c,e,t,s){let i=c.space.disc(e),r=Math.hypot(t,s)||1,o=t/r,n=s/r,a=null,l=1;for(let S of c.world.bodies){if(S===e||S.hidden||S.mass<1e18)continue;let C=c.space.disc(S);if(!C.visible)continue;let E=C.x-i.x,q=C.y-i.y,D=Math.hypot(E,q);if(D<4)continue;let I=Math.acos(O((o*E+n*q)/D,-1,1)),T=Math.max(1.5*Math.atan((i.r+C.r)/D),.17);if(I/T<l){l=I/T;let N=(o*E+n*q)/(D*D);a={target:S,off:I/T,px:o-E*N,py:n-q*N}}}if(!a)return null;let u=a.target,d=G(x(u.pos,e.pos)),h=_(d,[0,0,1]);h=A(h)<1e-6?Se(d):G(h);let p=G(_(h,d)),v=2*u.radius+e.radius,g=c.space.screen(u.pos),f=c.space.screen(R(u.pos,h,v)),m=c.space.screen(R(u.pos,p,v)),y=f.x-g.x,w=m.x-g.x,b=f.y-g.y,B=m.y-g.y,k=y*B-w*b,M=h;return Math.abs(k)>1e-6&&(M=G(z(P(h,(B*a.px-w*a.py)/k),P(p,(y*a.py-b*a.px)/k)))),{target:u,off:a.off,side:M}}function mt(c,e,t,s,i,r=c.orbitVelocity(e.pos,e.mass,e)){let o=c.sb.gravity,n=gn(c,e,t,s),a=c.world.bodies.filter(T=>!T.hidden&&T!==e).map(fo),l=fo(e);if(!n){let T=c.worldDirection(e.pos,t,s),N=z(r,P(T,i)),K=c.dominantOf(e.pos,e.mass,e),H=K?A(x(e.pos,K.pos)):1e11,se=K?Math.min(4e7,2*Math.PI*Math.sqrt(H**3/(F*Math.max(o,.05)*K.mass))*1.2):4*H/Math.max(i,1e3),re=Ps({...l,vel:N},Ii(a,l,K?[K.uid]:[]),o,{frame:K?.uid,horizon:se});return{vel:N,path:re,target:null,label:et(i)}}let{target:u,side:d}=n,h=x(u.pos,e.pos),p=A(h),v=G(h),g=e.radius+u.radius,f=F*o*(e.mass+u.mass),m=Math.max(i,300),y=Math.sqrt(Math.max(m*m+2*f*(1/g-1/p),1)),w=O(n.off,0,.96),b=O(w*g*y/(p*m),0,.9),B=G(_(v,d)),k=pe(v,B,Math.asin(b)),M=z(u.vel,P(k,m)),S=Ii(a,l,[u.uid]),C=O(3*p/m,2e3,4e7),E=Ps({...l,vel:M},S,o,{frame:u.uid,watch:u.uid,horizon:C});for(let T=0;T<3&&!(E.hit?.uid===u.uid&&Math.abs(Math.sin(E.hit.angle)-w)<.1);T++){let N=E.closest;if(!N)break;let K=N.offset,H=P(G(K),w*g*.9),se=x(K,E.hit?.uid===u.uid?P(G(K),N.distance*(w/Math.max(Math.sin(E.hit.angle),.05))):H);M=R(M,se,-.85/Math.max(N.time,1)),E=Ps({...l,vel:M},S,o,{frame:u.uid,watch:u.uid,horizon:C})}k=G(x(M,u.vel));let q=E.hit?.uid===u.uid?E.hit:null,D=q?q.angle*180/Math.PI:Math.asin(w)*180/Math.PI,I=`${V("impact")} ${et(q?q.speed:y)} \xB7 ${Math.round(D)}\xB0`;return{vel:M,path:E,target:u,label:L(k,v)>0?I:et(m)}}function bn(c,e,t){let s=Math.max(1,Math.floor(t.points.length/420)),i=[];for(let o=0;o<t.points.length;o+=s){let n=c.space.screen(t.points[o]);i.push(n.ok?[n.x,n.y]:[NaN,NaN])}let r=c.space.screen(t.points[t.points.length-1]);r.ok&&i.push([r.x,r.y]),e.path(i,"aim-path"),t.hit&&r.ok&&e.circle(r.x,r.y,5,"aim-hit")}function Gt(c,e,t,s,i){if(bn(c,e,t.path),t.target){let r=c.space.disc(t.target);e.circle(r.x,r.y,r.r+9,"target")}e.tag(s+16,i+12,t.label)}var Di=[0,0,1],et=c=>{let e=c/1e3;return`${(e<10?Math.round(e*10)/10:Math.round(e)).toLocaleString(X==="pt"?"pt-BR":"en-US")} km/s`},Bs=class{constructor(e,t,s,i,r){this.sb=e;this.space=t;this.clock=s;this.rig=i;this.host=r}sb;space;clock;rig;host;get world(){return this.sb.world}get matter(){return this.sb.matter}get extras(){return this.sb.extras}bodyAt(e,t,s=14,i=()=>!0){let r=null,o=1/0;for(let n of this.world.bodies){if(n.hidden||!i(n))continue;let a=this.space.disc(n);if(!a.visible)continue;let l=Math.hypot(e-a.x,t-a.y);if(l>Math.max(a.r,s))continue;let u=A(x(n.dpos,this.rig.pos)),d=(l<=a.r?0:1e18)+u;d<o&&(o=d,r=n)}return r}surfaceAt(e,t){return this.space.surface(e,t)}looseAt(e,t){if(!this.matter.busy)return null;let s=this.space.ray(e,t);return this.matter.probe(s.origin,s.dir,this.space.pixelAngle*7,this.sb.displayOf)}dominantOf(e,t,s){let i=this.world.bodies.filter(l=>!l.hidden&&l!==s&&l.mass>1e18);if(!i.length)return null;let r=i.filter(Q),o=(r.length?r:i).reduce((l,u)=>u.mass>l.mass?u:l),n=o,a=1/0;for(let l of i){if(l===o||l.mass<Math.max(3*t,1e20))continue;let u=Z(l.pos,o.pos)*Math.cbrt(l.mass/(3*o.mass));u<a&&Z(e,l.pos)<.6*u&&(n=l,a=u)}return n}orbitVelocity(e,t,s){let i=this.dominantOf(e,t,s);if(!i)return[0,0,0];let r=x(e,i.pos),o=A(r);if(o<i.radius||this.sb.gravity<=0)return[...i.vel];let n=_(Di,r);return n=A(n)<1e-6*o?Se(G(r)):G(n),z(i.vel,P(n,Math.sqrt(this.sb.gravity*F*(i.mass+t)/o)))}restVelocity(e,t,s){let i=this.dominantOf(e,t,s);return i?[...i.vel]:[0,0,0]}planePoint(e,t,s,i=s){return this.space.onPlane(e,t,s,Di,i)}planeOrigin(){let e=this.rig.focus();if(e&&e.alive)return e.pos;let t=this.world.sun;return t?t.pos:[0,0,0]}worldDirection(e,t,s){let i=this.space.screen(e),r=Math.hypot(t,s)||1,o=this.planePoint(i.x+t/r*48,i.y+s/r*48,e),n=x(o,e);if(A(n)>0)return G(n);let a=this.space.axes();return G(z(P(a.right,t/r),P(a.up,-s/r)))}live(e){if(Q(e))return null;let t=this.matter.clusterOf(e);return!t&&(t=this.matter.engage([e],this.world,this.sb.gravity)??void 0,!t)?(this.host.toast(V("full")),null):(t.quiet=0,t)}insert(e,t,s,i={}){let r=this.sb.insert(e,t,s,i);return r.dpos=this.space.toDisplay(t),r}beside(e,t,s,i){let r=this.space.disc(e),o=Math.hypot(s-r.x,i-r.y)>r.r*.15?this.worldDirection(e.pos,s-r.x,i-r.y):this.space.axes().right;return o=[o[0],o[1],0],o=A(o)>.05?G(o):[1,0,0],z(e.pos,P(o,Math.max(1.9*(t+e.radius),e.radius+t+2e5)))}clearOf(e,t){let s=e;for(let i of this.world.bodies){if(i.hidden)continue;let r=t+i.radius,o=x(s,i.pos);if(A(o)>=1.5*r)continue;let n=[o[0],o[1],0];A(n)<.1*r&&(n=[this.space.axes().right[0],this.space.axes().right[1],0]),s=z(i.pos,P(G(n),1.9*r))}return s}anchorFor(e){let t=ye(e.def,`anchor-${e.uid}`);return t.radius=e.radius,t.pos=[...e.pos],t.dpos=[...e.dpos],t.factor=e.factor,t.drawn=e.drawn,t.orientation=e.orientation,t.frame=e.frame,t}},It=class{constructor(e){this.ctx=e}ctx;body=null;ready=!1;offset=[0,0];origin=[0,0,0];samples=[];wasPaused=!1;followed=!1;released=null;shot=null;solvedAt=0;get active(){return this.body!==null}async start(e,t,s=this.ctx.clock.paused){let i=this.ctx;this.body=e,this.ready=!1,this.released=null,this.shot=null,this.samples=[{x:t.x,y:t.y,t:t.time}],this.wasPaused=s,i.clock.paused=!0;let r=i.space.screenOfDisplay(e.dpos);if(this.offset=[r.x-t.x,r.y-t.y],this.followed=i.rig.focus()===e,this.followed&&i.rig.retarget(i.anchorFor(e)),i.space.ignore.add(e),i.matter.keep.add(e),i.matter.clusterOf(e)&&!await i.matter.detach(i.world,e)){this.finish();return}this.body===e&&(this.origin=[...e.pos],this.ready=!0,this.released?this.release(this.released):this.move(t))}move(e){for(this.samples.push({x:e.x,y:e.y,t:e.time});this.samples.length>2&&e.time-this.samples[0].t>140;)this.samples.shift();let t=this.body;if(!t||!this.ready||!t.alive)return;let s=this.ctx.space,i=e.x+this.offset[0],r=e.y+this.offset[1];if(e.shift){let o=s.axes().forward,n=s.onPlane(i,r,t.pos,G([o[0],o[1],0]),t.pos);t.pos=[t.pos[0],t.pos[1],n[2]],this.origin=[this.origin[0],this.origin[1],n[2]]}else{let o=this.ctx.planePoint(i,r,this.origin,t.pos),n=Math.abs(s.axes().forward[2])<.2;t.pos=n?o:[o[0],o[1],this.origin[2]]}t.vel=[0,0,0]}gesture(e){let t=this.samples.filter(n=>e-n.t<120);if(t.length<2||e-this.samples[this.samples.length-1].t>90)return{speed:0,dx:0,dy:0};let s=t[0],i=t[t.length-1],r=Math.max(i.t-s.t,16),o=Math.hypot(i.x-s.x,i.y-s.y)/r*1e3;return o<90?{speed:0,dx:0,dy:0}:{speed:6e4*Math.pow(Math.min(o,3e3)/3e3,1.4),dx:i.x-s.x,dy:i.y-s.y}}release(e){let t=this.body;if(t){if(!this.ready){this.released=e;return}if(t.alive){let s=this.ctx,{speed:i,dx:r,dy:o}=this.gesture(e.time);i>0?(t.vel=mt(s,t,r,o,i).vel,s.sb.markThrown(t)):(t.vel=s.orbitVelocity(t.pos,t.mass,t),this.beside(t))}this.finish()}}beside(e){let t=this.ctx,s=t.space.disc(e);for(let i of t.world.bodies){if(i===e||i.hidden)continue;let r=t.space.disc(i),o=e.radius+i.radius;if(!(Z(e.pos,i.pos)<1.15*o||r.r>2&&Math.hypot(s.x-r.x,s.y-r.y)<(s.r+r.r)*.55))continue;let a=x(e.pos,i.pos);a=[a[0],a[1],0],a=A(a)>o*.1?G(a):G([t.space.axes().right[0],t.space.axes().right[1],0]),e.pos=z(i.pos,P(a,O(1.9*o,o+2e5,40*o))),e.vel=t.orbitVelocity(e.pos,e.mass,e),r.r<70&&t.rig.flyTo(i,{dir:this.sideView(i,a),dist:Math.max(i.radius,e.radius)*8});return}}sideView(e,t){let s=this.ctx.world.sun,i=s&&s!==e?G(x(s.pos,e.pos)):[.5,-.6,.6],r=G(_(t,Di));return L(r,i)<0&&(r=P(r,-1)),G(z(z(P(r,.8),P(i,.6)),[0,0,.45]))}finish(){let e=this.body,t=this.ctx;this.body=null,this.ready=!1,t.clock.paused=this.wasPaused,e&&(t.space.ignore.delete(e),t.matter.keep.delete(e),this.followed&&e.alive&&t.rig.retarget(e))}cancel(){this.body&&this.finish()}frame(){let e=this.body,t=performance.now();if(!e||!this.ready||t-this.solvedAt<70)return;this.solvedAt=t;let{speed:s,dx:i,dy:r}=this.gesture(t);this.shot=s>0?mt(this.ctx,e,i,r,s):null}draw(e,t){let s=this.body;if(!s||!this.ready)return;let i=this.ctx.space.disc(s);e.circle(i.x,i.y,i.r+6,"mark"),this.shot?Gt(this.ctx,e,this.shot,t.x,t.y):e.tag(t.x+18,t.y+16,V(t.shift?"lift":"held"))}};var _i=c=>({x:c.x+c.r*.72+16,y:c.y-c.r*.72-16}),Ss=class{constructor(e){this.ctx=e;this.carry=new It(e)}ctx;id="hand";carry;press=null;aim=null;last={x:0,y:0,shift:!1,time:0,dragged:!1};settings(){return[]}get carrying(){return this.carry.active}handle(){let e=this.ctx.host.selected;if(!e||!e.alive||e.hidden||this.carry.active||e.hurt>.05&&this.ctx.matter.clusterOf(e))return null;let t=this.ctx.space.disc(e);return!t.visible||t.r>260?null:{..._i(t),body:e}}down(e){this.last=e;let t=this.handle();if(t&&Math.hypot(e.x-t.x,e.y-t.y)<16)return this.aim={body:t.body,pointer:e,shot:null,at:0},!0;let s=this.ctx.bodyAt(e.x,e.y,16);return s?(this.press={body:s,x:e.x,y:e.y},!0):this.ctx.matter.busy&&this.ctx.looseAt(e.x,e.y)?(this.press={body:null,x:e.x,y:e.y},!0):!1}move(e){if(this.last=e,this.aim){this.aim.pointer=e;return}if(this.carry.active){this.carry.move(e);return}let t=this.press;if(!(!t||!e.dragged||t.grabbing))if(t.body)this.carry.start(t.body,e);else{t.grabbing=!0;let s=this.ctx.space.ray(t.x,t.y),i=this.ctx.clock.paused;this.ctx.clock.paused=!0,this.ctx.matter.grabAt(this.ctx.world,s.origin,s.dir,this.ctx.space.pixelAngle*8,this.ctx.sb.displayOf).then(r=>{r&&this.press===t?(r.dpos=this.ctx.space.toDisplay(r.pos),r.drawn=r.radius,this.carry.start(r,this.last,i)):this.ctx.clock.paused=i})}}up(e){if(this.last=e,this.aim){this.fire(e);return}this.carry.active?(this.carry.release(e),this.ctx.host.select(this.press?.body??null,!1)):this.press?.body&&!e.dragged&&this.ctx.host.select(this.press.body,!1),this.press=null}click(){this.ctx.host.select(null,!1)}dblclick(e){let t=this.ctx.bodyAt(e.x,e.y,16);t&&this.ctx.host.select(t,!0)}cancel(){this.carry.cancel(),this.aim=null,this.press=null}hover(e){this.last=e}fire(e){let t=this.aim;this.aim=null;let s=this.ctx.space.disc(t.body);if(Math.hypot(e.x-s.x,e.y-s.y)<14||!t.shot)return;let i=t.body,r=[...t.shot.vel];this.ctx.host.select(null,!1);let o=()=>{i.alive&&(i.vel=r,this.ctx.sb.markThrown(i))};this.ctx.matter.clusterOf(i)?this.ctx.matter.detach(this.ctx.world,i).then(n=>n&&o()):o()}frame(){this.carry.frame();let e=this.aim;if(!e)return;let t=performance.now();if(t-e.at<70)return;e.at=t;let s=this.ctx.space.disc(e.body),i=e.pointer.x-s.x,r=e.pointer.y-s.y,o=Math.hypot(i,r);if(o<14){e.shot=null;return}let n=6e4*Math.pow(Math.min(1,o/380),1.4);e.shot=mt(this.ctx,e.body,-i,-r,n)}pace(){return null}draw(e){if(this.carry.active){this.carry.draw(e,this.last);return}let t=this.aim;if(t){let i=this.ctx.space.disc(t.body);e.line(i.x,i.y,t.pointer.x,t.pointer.y,"band"),e.circle(t.pointer.x,t.pointer.y,6,"knob"),t.shot&&Gt(this.ctx,e,t.shot,t.pointer.x,t.pointer.y);return}let s=this.handle();if(s){let i=this.ctx.space.disc(s.body);e.circle(i.x,i.y,i.r+5,"mark");let r=Math.hypot(this.last.x-s.x,this.last.y-s.y)<16;e.circle(s.x,s.y,r?10:8,"knob"),e.circle(s.x,s.y,2.5,"knob-dot")}}},As=class{constructor(e){this.ctx=e}ctx;id="launch";projectile="moon";factor=1;where=0;press=null;target=null;pending=null;speedFor(e){let t=xs[this.projectile],s=e??this.ctx.world.get("earth")??null,i=s?.mass??597e22,r=s?.radius??6371e3;return this.factor*mo(t.mass,i,t.radius,r,this.ctx.sb.gravity)}settings(){return[{kind:"choice",id:"projectile",label:V("projectile"),value:this.projectile,options:Object.entries(xs).map(([e,t])=>({id:e,label:t.name[X]})),set:e=>{this.projectile=e,this.ctx.host.refresh()}},{kind:"range",id:"speed",label:V("speed"),min:1,max:6,step:.1,value:this.factor,text:e=>et(e/this.factor*this.speedFor(this.target)),set:e=>this.factor=e},{kind:"range",id:"where",label:V("where"),min:0,max:1,step:.05,value:this.where,text:e=>e<.03?V("centre"):e>.97?V("edge"):V("offCentre"),set:e=>this.where=e}]}down(e){return this.press=this.ctx.bodyAt(e.x,e.y,20),this.press!==null}up(e){let t=this.press;this.press=null,!(!t?.alive||e.dragged)&&this.fire(t,e)}hover(e){let t=this.ctx.bodyAt(e.x,e.y,20);t&&t!==this.target&&(this.target=t,this.ctx.host.refresh())}fire(e,t){let s=xs[this.projectile],i=this.ctx.space.disc(e);this.target=e;let r={target:e,def:s,sx:t.x-i.x,sy:t.y-i.y,wait:1.5};if(i.r<80||this.ctx.rig.focus()!==e){let o=Math.max(e.radius,s.radius);this.ctx.rig.flyTo(e,{dir:this.ctx.rig.arrival(e).dir,dist:o*10}),this.pending=r}else this.spawn(r)}spawn(e){let{target:t,def:s}=e;if(!t.alive)return;let i=this.ctx.space.axes(),r=G([i.right[0],i.right[1],0]),o=P(r,e.sx<0?-1:1),n=[0,0,e.sy<=0?1:-1],a=s.radius+t.radius,l=Math.max(s.radius,t.radius),u=a+3.6*l,d=this.ctx.sb.gravity,h=this.speedFor(t),p=this.where*.96,v=F*d*(s.mass+t.mass),g=Math.sqrt(Math.max(h*h+2*v*(1/a-1/u),1)),f=O(p*a*g/(u*h),0,.85),m=G(R(P(o,-Math.sqrt(1-f*f)),n,f)),y=this.ctx.insert(s,R(t.pos,o,u),z(t.vel,P(m,h)),{id:s.id});this.ctx.sb.markThrown(y),this.ctx.clock.paused=!1}frame(e){let t=this.pending;t&&(t.wait-=e,(this.ctx.rig.mode!=="flight"||t.wait<=0)&&(this.pending=null,this.spawn(t)))}status(){return null}draw(e){let t=this.target;if(!t||!t.alive||t.hidden)return;let s=this.ctx.space.disc(t);s.visible&&(e.circle(s.x,s.y,Math.max(s.r+6,12),"target"),e.circle(s.x,s.y,Math.max(s.r*this.where,2),"brush"))}cancel(){this.press=null,this.pending=null}deactivate(){this.cancel(),this.target=null}},Gs=class{constructor(e){this.ctx=e}ctx;id="pull";strength="gentle";active=null;pointer=null;settings(){return[{kind:"choice",id:"strength",label:V("strength"),value:this.strength,options:[{id:"gentle",label:V("gentle")},{id:"strong",label:V("strong")}],set:e=>{this.strength=e,this.ctx.host.refresh()}}]}down(e){return this.pointer=e,this.ctx.surfaceAt(e.x,e.y)||this.beside(e)||this.ctx.looseAt(e.x,e.y)||this.tugged(e).length?(this.active=e,!0):!1}move(e){this.pointer=e,this.active&&(this.active=e)}hover(e){this.pointer=e}up(){this.active=null}cancel(){this.active=null}deactivate(){this.active=null,this.pointer=null}beside(e){let t=null,s=1/0;for(let i of this.ctx.world.bodies){if(i.hidden||Q(i))continue;let r=this.ctx.space.disc(i);if(!r.visible||r.r<40)continue;let o=e.x-r.x,n=e.y-r.y,a=Math.hypot(o,n)-r.r;if(a<=0||a>Math.max(260,r.r*1.2)||a>=s)continue;let l=this.ctx.space.axes(),u=G(z(P(l.right,o),P(l.up,-n))),d=(a+r.r)/r.r;t={body:i,dir:u,point:R(i.pos,u,i.radius*d),reach:d},s=a}return t}tugged(e){return this.ctx.world.bodies.filter(t=>{if(t.hidden||Q(t)||this.ctx.matter.clusterOf(t))return!1;let s=this.ctx.space.disc(t);return s.visible&&s.r<40&&Math.hypot(e.x-s.x,e.y-s.y)<220})}pace(){let e=this.active;return e?this.ctx.surfaceAt(e.x,e.y)||this.beside(e)?500:1800:null}frame(e){let t=this.active;if(!t)return[];let s=this.strength==="strong",i=[],r=this.ctx.surfaceAt(t.x,t.y),o=r?null:this.beside(t),n=r??o;if(n&&!Q(n.body)){let d=this.ctx.live(n.body);if(!d)return[];let h=n.body.radius,p=F*n.body.mass/(h*h),v=o?o.point:z(n.point,P(n.dir,h*.3)),g=o?Math.max(1.3,(o.reach-1)*1.9):1;return i.push({kind:t.shift?te.repel:te.attract,frame:d.frame,pos:x(v,d.pos),radius:h*g*(s?1.35:1.1),strength:p*(s?3.2:1.7)}),i.push({kind:te.heat,frame:d.frame,pos:x(o?R(n.body.pos,n.dir,h):n.point,d.pos),radius:h*.35,strength:s?1800:700}),i}if(r){for(let d=0;d<(s?5:2);d++){let h=G(z(r.dir,[Math.random()-.5,Math.random()-.5,Math.random()-.5])),p=Math.sqrt(F*r.body.mass/r.body.radius)*(.55+.3*Math.random());this.ctx.extras.addEmber(R(r.body.pos,h,r.body.radius*1.01),z(r.body.vel,P(h,p)))}return[]}let a=this.ctx.looseAt(t.x,t.y);if(a){for(let d of this.ctx.matter.clusters){let h=Math.max(...[...d.pieces].map(p=>p.radius),1e6);A(x(a,d.pos))>h*12||(d.quiet=0,i.push({kind:t.shift?te.repel:te.attract,frame:d.frame,pos:x(a,d.pos),radius:h*.8,strength:s?14:6}))}return i}let l=(s?4:.8)*(t.shift?-1:1),u=e*(this.ctx.clock.paused?0:this.ctx.clock.rate);for(let d of this.tugged(t)){let h=this.ctx.planePoint(t.x,t.y,d.pos),p=x(h,d.pos);A(p)>d.radius&&(d.vel=R(d.vel,G(p),l*u))}return[]}draw(e){let t=this.pointer;if(!t)return;let s=this.ctx.surfaceAt(t.x,t.y),i=s??this.beside(t);if(i){if(e.path(this.ctx.space.surfaceCircle(i.body,i.dir,i.body.radius*(this.strength==="strong"?.55:.4)),this.active?"brush-on":"brush"),!s){let r=this.ctx.space.screen(R(i.body.pos,i.dir,i.body.radius));e.line(r.x,r.y,t.x,t.y,"tether"),e.circle(t.x,t.y,this.active?10:14,this.active?"brush-on":"brush")}return}if(e.circle(t.x,t.y,this.active?14:20,this.active?"brush-on":"brush"),this.active)for(let r of this.tugged(this.active)){let o=this.ctx.space.disc(r);e.line(o.x,o.y,t.x,t.y,"tether")}}},zs=class{constructor(e){this.ctx=e}ctx;id="spin";drag=null;pending=[0,0,0];wait=0;last=null;settings(){return[{kind:"button",id:"stop",label:V("stopSpin"),disabled:!this.last?.alive,run:()=>this.stop()}]}angleOf(e,t){let s=this.ctx.space.disc(e);return Math.atan2(t.y-s.y,t.x-s.x)}down(e){let t=this.ctx.bodyAt(e.x,e.y,30);if(!t){let s=220;for(let i of this.ctx.world.bodies){if(i.hidden)continue;let r=this.ctx.space.disc(i),o=Math.hypot(e.x-r.x,e.y-r.y)-r.r;r.visible&&o<s&&(s=o,t=i)}}return t?t.def.kind==="blackhole"?(this.ctx.host.toast(V("notHole")),!1):(this.drag={body:t,angle:this.angleOf(t,e)},this.last=t,this.ctx.host.refresh(),!0):!1}move(e){let t=this.drag;if(!t||!t.body.alive)return;let s=this.angleOf(t.body,e),i=s-t.angle;i>Math.PI&&(i-=2*Math.PI),i<-Math.PI&&(i+=2*Math.PI),t.angle=s;let r=t.body,o=.36*Math.sqrt(F*r.mass/r.radius**3)*(i/(2*Math.PI)),n=P(this.ctx.space.axes().forward,o),a=1.15*Math.sqrt(F*r.mass/r.radius**3),l=z(r.omega,n);A(l)>a&&(n=x(P(G(l),a),r.omega)),this.pending=z(this.pending,n),r.omega=z(r.omega,n),r.spinRate=A(r.omega),r.def.kind==="star"&&this.flatten(r)}flatten(e){let t=O(1.25*A(e.omega)**2*e.radius**3/(F*e.mass),0,.45);e.def={...e.def,appearance:{...e.def.appearance,flattening:t}},A(e.omega)>0&&(e.frame=e.orientation)}up(){this.drag=null,this.ctx.host.refresh()}cancel(){this.drag=null}stop(){let e=this.last;if(!e?.alive)return;let t=[...e.omega];e.omega=[0,0,0],e.spinRate=0,e.def.kind==="star"&&this.flatten(e);let s=this.ctx.matter.clusterOf(e);s&&this.ctx.matter.blast(s,[{kind:te.twirl,pos:e.pos,radius:e.radius*1.8,dir:P(t,-1)}],12e3),this.ctx.host.refresh()}frame(e){if(this.wait-=e,this.wait>0||A(this.pending)===0)return;this.wait=.12;let t=this.pending;this.pending=[0,0,0];let s=this.last;if(!s?.alive||Q(s))return;let i=this.ctx.matter.clusterOf(s),r=this.ctx.live(s);r&&i&&this.ctx.matter.blast(r,[{kind:te.twirl,pos:s.pos,radius:s.radius*1.8,dir:t}],12e3)}pace(){return this.drag?900:null}status(){let e=this.last;if(!e?.alive)return null;let t=A(e.omega);if(t<1e-7)return null;let s=2*Math.PI/t/3600,i=s>=1?`${(Math.round(s*10)/10).toLocaleString(X==="pt"?"pt-BR":"en-US")} ${V("hours")}`:`${Math.round(s*60)} ${V("minutes")}`;return`${V("day")} ${i}`}draw(e){let t=this.drag?.body;if(!t)return;let s=this.ctx.space.disc(t);e.circle(s.x,s.y,s.r+26,"orbit-guide");let i=this.status();i&&e.tag(s.x-80,s.y+s.r+36,i)}},Cs=class{constructor(e){this.ctx=e;this.carry=new It(e)}ctx;id="clone";carry;press=null;making=!1;last={x:0,y:0,shift:!1,time:0,dragged:!1};settings(){return[]}down(e){return this.last=e,this.press=this.ctx.bodyAt(e.x,e.y,16),!this.press&&this.ctx.matter.busy&&this.ctx.looseAt(e.x,e.y)&&this.ctx.host.toast(V("pressWorld")),this.press!==null}move(e){if(this.last=e,this.carry.active){this.carry.move(e);return}if(!this.press||!e.dragged||this.making)return;this.making=!0;let t=this.press,s=this.ctx.clock.paused;this.ctx.clock.paused=!0,this.copy(t).then(i=>{this.making=!1,i&&this.press===t?this.carry.start(i,this.last,s):(this.ctx.clock.paused=s,i&&this.ctx.sb.remove(i))})}async copy(e){let t=this.ctx,s=t.insert(e.def,[...e.pos],[...e.vel],{mass:e.mass,radius:e.radius,omega:[...e.omega],orientation:[...e.orientation],id:e.def.id});return s.fragment=e.fragment,s.hurt=e.hurt,s.frost=e.frost,s.glow=e.glow,s.dpos=[...e.dpos],s.factor=e.factor,s.drawn=e.drawn,(t.matter.clusterOf(e)||t.matter.isFrozen(e))&&!await t.matter.copyBody(t.world,e,s)?(t.sb.remove(s),t.host.toast(V("full")),null):s}up(e){this.last=e,this.carry.active?this.carry.release(e):this.press&&!e.dragged&&this.ctx.host.toast(V("dragCopy")),this.press=null}cancel(){this.carry.cancel(),this.press=null}hover(e){this.last=e}frame(){this.carry.frame()}draw(e){if(this.carry.active){this.carry.draw(e,this.last);return}let t=this.ctx.bodyAt(this.last.x,this.last.y,16);if(t){let s=this.ctx.space.disc(t);e.circle(s.x,s.y,s.r+6,"mark"),e.circle(s.x+s.r*.3+6,s.y-s.r*.3-6,s.r+6,"mark-faint")}}};function vo(c){if(c.length<2)return{px:0,dx:0,dy:0};let e=c[0],t=c[c.length-1],s=t.x-e.x,i=t.y-e.y;return{px:Math.hypot(s,i)/Math.max(t.t-e.t,16)*1e3,dx:s,dy:i}}var je=()=>Math.random()*2-1,Vs=class{constructor(e){this.ctx=e}ctx;id="bodies";choice="mars";inOrbit=!1;press=null;aim=null;pointer=null;solved=0;get def(){return qi.find(e=>e.def.id===this.choice)?.def??null}settings(){return[{kind:"choice",id:"catalogue",label:V("body"),grid:!0,value:this.choice,options:[{id:"solar",label:V("solarSystem"),swatch:"solar"},...qi.map(e=>({id:e.def.id,label:e.def.name[X],swatch:e.swatch}))],set:e=>{this.choice=e,this.ctx.host.refresh()}},{kind:"toggle",id:"orbit",label:V("inOrbit"),value:this.inOrbit,set:e=>this.inOrbit=e}]}status(){return this.def?.name[X]??V("solarSystem")}spot(e,t,s){let i=this.ctx.surfaceAt(e,t);return i?this.ctx.beside(i.body,s,e,t):this.ctx.clearOf(this.ctx.planePoint(e,t,this.ctx.planeOrigin()),s)}ghostAt(e,t){let s=this.def;if(!s)return null;let i=ye(s,"ghost");return i.pos=this.spot(e,t,s.radius),i.dpos=this.ctx.space.toDisplay(i.pos),i}down(e){return this.pointer=e,this.aim=null,this.press={x:e.x,y:e.y,preview:this.ghostAt(e.x,e.y)},!0}move(e){this.pointer=e}hover(e){this.pointer=e}pulled(e){return this.press?Math.hypot(e.x-this.press.x,e.y-this.press.y):0}solve(){let e=this.press,t=this.pointer,s=e?.preview;if(!e||!t||!s)return;let i=this.pulled(t);if(i<14){this.aim=null;return}let r=6e4*Math.pow(Math.min(1,i/380),1.4),o=this.inOrbit?this.ctx.orbitVelocity(s.pos,s.mass):this.ctx.restVelocity(s.pos,s.mass);this.aim=mt(this.ctx,s,e.x-t.x,e.y-t.y,r,o)}frame(){if(!this.press||!this.pointer)return;let e=performance.now();e-this.solved<70||(this.solved=e,this.solve())}up(e){this.pointer=e;let t=this.press;t&&this.pulled(e)>=14&&this.solve(),this.press=null;let s=this.aim;if(this.aim=null,!t)return;if(!t.preview){this.pulled(e)<14&&(this.ctx.host.restart(),this.ctx.host.toast(V("replaced")));return}let i=this.def,r=t.preview.pos,o=s!==null&&Math.hypot(e.x-t.x,e.y-t.y)>=14,n=o?s.vel:this.inOrbit?this.ctx.orbitVelocity(r,i.mass):this.ctx.restVelocity(r,i.mass),a=this.ctx.insert(i,r,n);o&&this.ctx.sb.markThrown(a)}cancel(){this.press=null,this.aim=null}deactivate(){this.cancel(),this.pointer=null}draw(e){let t=this.pointer,s=this.def;if(!t||!s)return;let i=this.press?.preview,r=i?i.pos:this.spot(t.x,t.y,s.radius),o=this.ctx.space.screen(r);if(!o.ok)return;let n=Math.max(5,this.ctx.space.pixelsFor(r,s.radius,s.kind==="star"));if(e.circle(o.x,o.y,n,"ghost"),!this.press){this.inOrbit&&e.text(o.x,o.y+n+16,V("inOrbit"),"note","middle");return}let a=this.aim;a&&(e.line(o.x,o.y,t.x,t.y,"band"),e.circle(t.x,t.y,6,"knob"),Gt(this.ctx,e,a,t.x,t.y))}},Ts=class{constructor(e){this.ctx=e}ctx;id="swarm";amount="many";made="rock";brush="medium";stroke=null;pointer=null;settings(){return[{kind:"choice",id:"brush",label:V("brush"),value:this.brush,options:[{id:"small",label:V("small")},{id:"medium",label:V("medium")},{id:"large",label:V("large")}],set:e=>{this.brush=e,this.ctx.host.refresh()}},{kind:"choice",id:"amount",label:V("amount"),value:this.amount,options:[{id:"few",label:V("few")},{id:"many",label:V("many")}],set:e=>{this.amount=e,this.ctx.host.refresh()}},{kind:"choice",id:"made",label:V("made"),value:this.made,options:[{id:"rock",label:V("rock")},{id:"ice",label:V("ice")}],set:e=>{this.made=e,this.ctx.host.refresh()}}]}get brushPx(){return this.brush==="small"?26:this.brush==="large"?90:52}reach(e,t,s){return Math.max(2e5,Z(e,this.ctx.planePoint(t+this.brushPx,s,e)))}size(){return 16e3+Math.random()**3*7e4}puff(e,t,s,i){let r=25+A(s)*.025;for(let o=0;o<i;o++){let n;do n=[je(),je(),je()];while(A(n)>1);let a=z(e,[n[0]*t,n[1]*t,n[2]*t*.3]);this.ctx.extras.addRock(a,z(s,[je()*r,je()*r,je()*r*.3]),this.size(),this.made==="ice")}}storm(e,t,s){let i=Math.max(this.ctx.sb.gravity,.3),r=Math.sqrt(2*66743e-15*i*e.mass/e.radius),o=G(x(this.ctx.rig.pos,e.dpos)),n=G(z(t,P(o,.6)));for(let a=0;a<s;a++){let l;do l=[je(),je(),je()];while(A(l)>1);let u=G(z(n,P(l,.55))),d=e.radius*(2.2+2.2*Math.random()),h=R(e.pos,u,d),p=R(e.pos,G(z(u,P(l,.3))),e.radius*.9),v=r*(.7+.5*Math.random());this.ctx.extras.addRock(h,R(e.vel,G(x(p,h)),v),this.size(),this.made==="ice")}}down(e){return this.pointer=e,this.stroke={lx:e.x,ly:e.y,owed:0,samples:[{x:e.x,y:e.y,t:e.time}]},!0}velocityAt(e){let t=this.stroke,s=vo(t.samples),i=this.ctx.orbitVelocity(e,1e15);if(s.px<60)return{vel:i,speed:0};let r=25e3*Math.pow(Math.min(s.px,2200)/2200,1.2);return{vel:R(i,this.ctx.worldDirection(e,s.dx,s.dy),r),speed:r}}move(e){this.pointer=e;let t=this.stroke;if(!t||!e.dragged)return;for(t.samples.push({x:e.x,y:e.y,t:e.time});t.samples.length>2&&e.time-t.samples[0].t>140;)t.samples.shift();let s=Math.hypot(e.x-t.lx,e.y-t.ly);t.lx=e.x,t.ly=e.y,t.owed+=s/6*(this.amount==="many"?4:1.2);let i=Math.min(40,Math.floor(t.owed));if(i<1)return;t.owed-=i;let r=this.ctx.surfaceAt(e.x,e.y),o=r?R(r.body.pos,r.dir,r.body.radius*1.5):this.ctx.planePoint(e.x,e.y,this.ctx.planeOrigin()),{vel:n}=this.velocityAt(o);this.puff(o,this.reach(o,e.x,e.y),n,i)}up(e){this.pointer=e;let t=this.stroke;if(this.stroke=null,!t||e.dragged)return;let s=this.amount==="many",i=this.ctx.surfaceAt(e.x,e.y);if(i){this.storm(i.body,i.dir,s?260:80);return}let r=this.ctx.planePoint(e.x,e.y,this.ctx.planeOrigin());this.puff(r,this.reach(r,e.x,e.y)*1.6,this.ctx.orbitVelocity(r,1e15),s?320:90)}hover(e){this.pointer=e}cancel(){this.stroke=null}deactivate(){this.stroke=null,this.pointer=null}draw(e){let t=this.pointer;if(!t)return;let s=this.ctx.surfaceAt(t.x,t.y);if(e.circle(t.x,t.y,this.brushPx,this.stroke?"brush-on":"brush"),this.stroke&&t.dragged){let i=vo(this.stroke.samples);if(i.px>60){let r=25e3*Math.pow(Math.min(i.px,2200)/2200,1.2),o=Math.min(90,i.px*.06)/Math.max(Math.hypot(i.dx,i.dy),1);e.line(t.x,t.y,t.x+i.dx*o,t.y+i.dy*o,"band"),e.tag(t.x+16,t.y+14,et(r))}}else s&&e.path(this.ctx.space.surfaceCircle(s.body,s.dir,s.body.radius*.45),"brush")}},Rs=class{constructor(e){this.ctx=e}ctx;id="ring";made="ice";drag=null;pointer=null;settings(){return[{kind:"choice",id:"made",label:V("made"),value:this.made,options:[{id:"ice",label:V("ice")},{id:"rock",label:V("rock")}],set:e=>{this.made=e,this.ctx.host.refresh()}}]}hostAt(e){let t=this.ctx.bodyAt(e.x,e.y,30);if(t)return t;let s=null,i=260;for(let r of this.ctx.world.bodies){if(r.hidden)continue;let o=this.ctx.space.disc(r),n=Math.hypot(e.x-o.x,e.y-o.y)-o.r;o.visible&&n<i&&(i=n,s=r)}return s}normalOf(e){return G($(e.orientation,[0,0,1]))}radiusAt(e,t,s,i){let{origin:r,dir:o}=this.ctx.space.ray(s,i),n=L(o,t);if(Math.abs(n)>.08){let l=L(x(e.dpos,r),t)/n;if(l>0)return A(x(R(r,o,l),e.dpos))/e.factor}let a=this.ctx.space.disc(e);return Math.hypot(s-a.x,i-a.y)/Math.max(a.r,1)*e.radius}radii(e,t,s,i){let r=e.radius;if(!i)return[1.4*r,2.3*r];let o=O(Math.min(t,s),1.2*r,30*r);return[o,O(Math.max(t,s),o*1.1,40*r)]}down(e){this.pointer=e;let t=this.hostAt(e);if(!t)return this.ctx.host.toast(V("pressWorld")),!1;let s=this.normalOf(t),i=this.radiusAt(t,s,e.x,e.y);return this.drag={host:t,normal:s,r0:i,r1:i},!0}move(e){this.pointer=e;let t=this.drag;t&&t.host.alive&&(t.r1=this.radiusAt(t.host,t.normal,e.x,e.y))}hover(e){this.pointer=e}up(e){this.pointer=e;let t=this.drag;if(this.drag=null,!t||!t.host.alive)return;let[s,i]=this.radii(t.host,t.r0,t.r1,e.dragged&&Math.abs(t.r1-t.r0)>t.host.radius*.15);this.ctx.extras.addRing(t.host,t.normal,s,i,this.made==="ice",9e3)}cancel(){this.drag=null}deactivate(){this.drag=null,this.pointer=null}circle(e,t,s){let i=G(_(t,Math.abs(t[2])<.9?[0,0,1]:[1,0,0])),r=_(t,i),o=[],n=s*e.factor;for(let a=0;a<=72;a++){let l=a/72*2*Math.PI,u=z(e.dpos,z(P(i,Math.cos(l)*n),P(r,Math.sin(l)*n))),d=this.ctx.space.screenOfDisplay(u);o.push(d.ok?[d.x,d.y]:[NaN,NaN])}return o}draw(e){let t=this.drag,s=this.pointer,i=t?.host??(s?this.hostAt(s):null);if(!i||!i.alive)return;let r=t?.normal??this.normalOf(i),[o,n]=t&&s?this.radii(i,t.r0,t.r1,s.dragged):this.radii(i,0,0,!1),a=t?"aim-path":"brush";e.path(this.circle(i,r,o),a,!0),e.path(this.circle(i,r,n),a,!0)}},vt=24e4,yn=16e3,Es=class{constructor(e){this.ctx=e}ctx;id="sculpt";brush="medium";canvas=null;before=null;resume=null;stroke=null;pointer=null;get reach(){return this.brush==="small"?6e5:this.brush==="large"?2e6:11e5}settings(){let e=(this.ctx.extras.paint?.points.length??0)>0;return[{kind:"choice",id:"brush",label:V("brush"),value:this.brush,options:[{id:"small",label:V("small")},{id:"medium",label:V("medium")},{id:"large",label:V("large")}],set:t=>{this.brush=t,this.ctx.host.refresh()}},{kind:"button",id:"letgo",label:V("letGo"),disabled:!e,run:()=>this.release()},{kind:"button",id:"erase",label:V("erase"),disabled:!e,run:()=>this.erase()}]}hold(){this.resume===null&&(this.resume=this.ctx.clock.paused),this.ctx.clock.paused=!0}unhold(){this.resume!==null&&(this.ctx.clock.paused=this.resume),this.resume=null}prepare(e){let t=this.ctx,s=t.rig.focus(),i;if(e)i=e;else if(s&&s.alive&&s.def.kind!=="star"){let n=t.space.axes(),a=G([n.right[0],n.right[1],0]);i=R(s.pos,a,Math.max(45*s.radius,6e7))}else{i=t.planePoint(window.innerWidth/2,window.innerHeight/2,t.planeOrigin());let n=t.world.sun;if(n&&Z(i,n.pos)<6e10){let a=x(i,n.pos);i=R(n.pos,A(a)>1e6?G(a):[.6,-.8,0],13e10)}}i=t.clearOf(i,12e6);let r=ye(qt,"canvas");r.radius=r.drawn=3e6,r.pos=i,r.dpos=t.space.toDisplay(i),this.before=t.rig.focus(),this.canvas=r;let o=G(x(t.rig.pos,r.dpos));t.rig.flyTo(r,{dir:G([o[0],o[1],O(o[2],.25,.8)]),dist:42e6})}activate(){this.hold(),this.ctx.extras.paint||this.prepare(null)}atCanvas(){return!!this.canvas&&this.ctx.rig.focus()===this.canvas}down(e){if(this.pointer=e,this.hold(),!this.atCanvas()){let i=this.ctx.extras.paint;return i&&i.points.length?this.prepare(i.anchor):this.prepare(this.ctx.planePoint(e.x,e.y,this.ctx.planeOrigin())),!0}if(this.ctx.rig.mode==="flight")return!0;let t=this.ctx.space.axes(),s=this.pointAt(e.x,e.y,t.forward);return s?(this.stroke={at:s,right:t.right,up:t.up,normal:t.forward},this.dab(s),this.ctx.host.refresh(),!0):!1}pointAt(e,t,s){let i=this.canvas,{origin:r,dir:o}=this.ctx.space.ray(e,t),n=L(o,s);if(Math.abs(n)<.05)return null;let a=L(x(i.dpos,r),s)/n;return a<=0?null:z(i.pos,x(R(r,o,a),i.dpos))}dab(e){let t=this.ctx.extras.paint;t||(t={anchor:this.canvas.pos,spacing:vt,points:[],keys:new Set},this.ctx.extras.paint=t);let s=this.reach,i=Math.ceil(s/vt),r=x(e,t.anchor),o=r.map(n=>Math.round(n/vt));for(let n=-i;n<=i;n++)for(let a=-i;a<=i;a++)for(let l=-i;l<=i;l++){let u=(o[0]+n)*vt,d=(o[1]+a)*vt,h=(o[2]+l)*vt;if((u-r[0])**2+(d-r[1])**2+(h-r[2])**2>s*s)continue;let p=`${o[0]+n},${o[1]+a},${o[2]+l}`;if(t.keys.has(p))continue;if(t.points.length>=yn){this.ctx.host.toast(V("full"));return}t.keys.add(p);let v=()=>(Math.random()-.5)*vt*.3;t.points.push(z(t.anchor,[u+v(),d+v(),h+v()]))}}move(e){this.pointer=e;let t=this.stroke;if(!t)return;let s=this.pointAt(e.x,e.y,t.normal);if(!s)return;let i=Z(s,t.at),r=this.reach*.45;if(!(i<r*.5)){for(let o=r;o<i;o+=r)this.dab(R(t.at,G(x(s,t.at)),o));this.dab(s),t.at=s}}hover(e){this.pointer=e}up(){this.stroke=null,this.ctx.host.refresh()}cancel(){this.stroke=null}erase(){this.ctx.extras.paint=null,this.ctx.host.refresh()}space(){return this.ctx.extras.paint?.points.length?(this.release(),!0):!1}release(){let e=this.ctx,t=e.extras.paint;if(this.stroke=null,!t||!t.points.length)return;e.extras.paint=null;let s=t.points.length,i=[0,0,0];for(let u of t.points)i=z(i,u);i=P(i,1/s);let r=s*t.spacing**3,o=3e3*r,n=Math.cbrt(3*r/(4*Math.PI)),a=new Float32Array(s*3);t.points.forEach((u,d)=>a.set(x(u,i),d*3));let l=e.insert(qt,i,e.orbitVelocity(i,o),{mass:o,radius:n,omega:[0,0,0],orientation:[0,0,0,1]});if(l.dpos=e.space.toDisplay(i),l.drawn=n,l.glow=0,!e.matter.addShape(e.world,l,a,t.spacing,Oe.rock.uMelt*.8,e.sb.gravity)){e.sb.remove(l),e.host.toast(V("full"));return}this.resume=null,e.clock.paused=!1,e.sb.linger(`shape:${l.uid}`,3e3,500),this.atCanvas()&&e.rig.retarget(l),this.canvas=null,e.host.refresh()}frame(){!this.ctx.clock.paused&&this.ctx.extras.paint?.points.length&&this.release()}pace(){return 600}deactivate(){this.stroke=null,this.pointer=null,this.ctx.extras.paint?.points.length?this.release():(this.ctx.extras.paint=null,this.unhold(),this.atCanvas()&&this.ctx.rig.retarget(this.before&&this.before.alive?this.before:null)),this.resume=null,this.canvas=null}draw(e){let t=this.pointer;if(!t||!this.atCanvas()||this.ctx.rig.mode==="flight")return;let s=Math.max(A(x(this.canvas.dpos,this.ctx.rig.pos)),1),i=this.reach/s/this.ctx.space.pixelAngle;e.circle(t.x,t.y,i,this.stroke?"brush-on":"brush"),this.ctx.extras.paint?.points.length||e.text(window.innerWidth/2,window.innerHeight*.2,V("sculptHint"),"note","middle")}};var Fi=c=>Math.sqrt(2*F*c.mass/c.radius);function Ni(c,e){let t=[];for(let s of c.matter.clusters){let i=Math.max(...[...s.pieces].map(r=>r.radius),1e6);A(x(e,s.pos))<i*14&&t.push({c:s,size:i})}return t}function ji(c,e,t){let s=c.surfaceAt(e,t);if(s)return s;let i=c.looseAt(e,t);return i?{body:null,point:i,dir:G(x(c.rig.pos,c.space.toDisplay(i)))}:null}function Wi(c,e,t,s,i){let r=Math.sqrt(F*e.mass/e.radius);for(let o=0;o<s;o++){let n=G(z(t,[(Math.random()-.5)*.45,(Math.random()-.5)*.45,(Math.random()-.5)*.45])),a=r*i*(.75+.5*Math.random());c.extras.addEmber(R(e.pos,n,e.radius*1.01),z(e.vel,P(n,a)))}}var Us=class{constructor(e){this.ctx=e}ctx;id="laser";power="strong";width="narrow";pointer=null;on=!1;held=0;settings(){return[{kind:"choice",id:"power",label:V("power"),value:this.power,options:[{id:"gentle",label:V("gentle")},{id:"strong",label:V("strong")},{id:"max",label:V("max")}],set:e=>{this.power=e,this.ctx.host.refresh()}},{kind:"choice",id:"width",label:V("width"),value:this.width,options:[{id:"narrow",label:V("narrow")},{id:"wide",label:V("wide")}],set:e=>{this.width=e,this.ctx.host.refresh()}}]}down(e){this.pointer=e;let t=ji(this.ctx,e.x,e.y);return t?t.body?.def.kind==="blackhole"?(this.ctx.host.toast(V("notHole")),!1):(this.on=!0,this.held=0,this.ctx.clock.paused=!1,!0):!1}move(e){this.pointer=e}hover(e){this.pointer=e}up(){this.on=!1}cancel(){this.on=!1}deactivate(){this.on=!1,this.pointer=null}pace(){return this.on?450:null}frame(e){let t=this.pointer;if(!this.on||!t)return[];this.held+=e;let s=ji(this.ctx,t.x,t.y);if(!s)return[];let i=this.ctx.space.ray(t.x,t.y).dir,r=this.power==="gentle"?12e3:this.power==="max"?9e4:35e3,o=[],n=s.body;if(n?.def.kind==="star")return Wi(this.ctx,n,s.dir,this.power==="max"?8:4,.55),this.ctx.sb.flash(s.point,n.radius*.07,1.1,.2),[];if(n&&!Q(n)){let a=this.ctx.live(n);if(!a)return[];let l=n.radius,u=F*n.mass/(l*l),d=l*(this.width==="wide"?.13:.065),h=l*(.3+.25+Math.min(2.2,this.held*(this.power==="max"?.7:.35)));return o.push({kind:te.laser,frame:a.frame,pos:x(R(s.point,i,-l*.3),a.pos),radius:d,dir:i,strength:r,extra:h,extra2:u*1.7}),this.ctx.sb.flash(s.point,l*.035,.85,.12),o}for(let{c:a,size:l}of Ni(this.ctx,s.point)){a.quiet=0;let u=l*(this.width==="wide"?.13:.065);o.push({kind:te.laser,frame:a.frame,pos:x(R(s.point,i,-l),a.pos),radius:u,dir:i,strength:r,extra:l*3,extra2:3})}return this.ctx.sb.flash(s.point,2e5,.7,.12),o}draw(e){let t=this.pointer;if(!t)return;if(this.on){let i=t.x+window.innerWidth*.16,r=-30;e.line(i,r,t.x,t.y,"beam"),e.line(i,r,t.x,t.y,"beam-core"),e.circle(t.x,t.y,4,"beam-spot");return}let s=this.ctx.surfaceAt(t.x,t.y);s&&!Q(s.body)?e.path(this.ctx.space.surfaceCircle(s.body,s.dir,s.body.radius*(this.width==="wide"?.13:.065)),"cut"):e.circle(t.x,t.y,5,"cut")}},Os=class{constructor(e){this.ctx=e}ctx;id="slice";push=.45;line=null;flashes=[];pointer=null;settings(){return[{kind:"range",id:"push",label:V("push"),min:0,max:1.3,step:.05,value:this.push,text:e=>e<.03?V("none"):`${Math.round(e*100)}%`,set:e=>this.push=e}]}down(e){return this.pointer=e,this.line={x0:e.x,y0:e.y,x1:e.x,y1:e.y},!0}move(e){this.pointer=e,this.line&&(this.line.x1=e.x,this.line.y1=e.y)}hover(e){this.pointer=e}crossed(e){let t=e.x1-e.x0,s=e.y1-e.y0,i=Math.max(t*t+s*s,1);return this.ctx.world.bodies.filter(r=>{if(r.hidden)return!1;let o=this.ctx.space.disc(r);if(!o.visible||o.r<3)return!1;let n=O(((o.x-e.x0)*t+(o.y-e.y0)*s)/i,0,1);return Math.hypot(e.x0+t*n-o.x,e.y0+s*n-o.y)<o.r*.96})}up(e){this.pointer=e;let t=this.line;this.line=null,!(!t||Math.hypot(t.x1-t.x0,t.y1-t.y0)<18)&&this.cut(t)}cut(e){let t=this.ctx,s=t.space.ray(e.x0,e.y0),i=t.space.ray(e.x1,e.y1),r=G(_(s.dir,i.dir)),o=t.space.ray((e.x0+e.x1)/2,(e.y0+e.y1)/2),n=!1;for(let a of this.crossed(e)){if(a.def.kind==="blackhole"){t.host.toast(V("notHole"));continue}if(a.def.kind==="star"){t.host.toast(V("notStar")),Wi(t,a,G(x(t.rig.pos,a.dpos)),60,.6);continue}let l=t.live(a);if(!l)continue;n=!0;let u=a.radius,d=L(x(o.origin,a.dpos),r)/a.factor,h=R(a.pos,r,d);t.matter.blast(l,[{kind:te.cut,pos:h,dir:r,radius:u*.055,extra:u*1.7,strength:this.push*Fi(a)*.55,extra2:32e5}],Math.max(8e3,Fi(a)));for(let p=-2;p<=2;p++){let v=G(_(r,o.dir)),g=R(h,v,p/2*u*.85);t.sb.flash(R(g,o.dir,-Math.sqrt(Math.max(0,u*u-(p/2*u*.85)**2))),u*.09,1.3,.5)}}if(!n&&t.matter.busy){let a=t.looseAt((e.x0+e.x1)/2,(e.y0+e.y1)/2);if(a)for(let{c:l,size:u}of Ni(t,a))n=!0,t.matter.blast(l,[{kind:te.cut,pos:a,dir:r,radius:u*.055,extra:u*3,strength:this.push*1500,extra2:32e5}])}n&&this.flashes.push({...e,age:0})}cancel(){this.line=null}deactivate(){this.line=null,this.pointer=null,this.flashes=[]}pace(){return this.flashes.length?400:null}frame(e){for(let t of this.flashes)t.age+=e;this.flashes=this.flashes.filter(t=>t.age<.45)}draw(e){for(let i of this.flashes)e.line(i.x0,i.y0,i.x1,i.y1,i.age<.2?"slash":"slash-fade");let t=this.line;if(t){e.line(t.x0,t.y0,t.x1,t.y1,"cut"),e.circle(t.x0,t.y0,3,"knob-dot"),e.circle(t.x1,t.y1,3,"knob-dot");for(let i of this.crossed(t)){let r=this.ctx.space.disc(i);e.circle(r.x,r.y,r.r+6,"target")}return}let s=this.pointer;s&&e.line(s.x-12,s.y+7,s.x+12,s.y-7,"cut")}},Ls=class{constructor(e){this.ctx=e}ctx;id="bomb";depth="surface";charge=null;pointer=null;settings(){return[{kind:"choice",id:"depth",label:V("depth"),value:this.depth,options:[{id:"surface",label:V("surface")},{id:"core",label:V("core")}],set:e=>{this.depth=e,this.ctx.host.refresh()}}]}level(){return this.charge?O(this.charge.t/2.4,.04,1):0}down(e){this.pointer=e;let t=ji(this.ctx,e.x,e.y);return t?t.body?.def.kind==="blackhole"?(this.ctx.host.toast(V("notHole")),!1):(this.charge={body:t.body,dir:t.body?$(Ae(t.body.orientation),t.dir):t.dir,point:t.point,t:0},!0):!1}move(e){this.pointer=e}hover(e){this.pointer=e}frame(e){this.charge&&(this.charge.t+=e)}up(){let e=this.charge;if(!e)return;let t=this.level();this.charge=null,this.ctx.clock.paused=!1,this.detonate(e.body,e.body?$(e.body.orientation,e.dir):e.dir,e.point,t)}detonate(e,t,s,i){let r=this.ctx;if(!(e&&!e.alive)){if(e?.def.kind==="star"){Wi(r,e,t,Math.round(40+260*i),.5+.55*i),r.sb.flash(R(e.pos,t,e.radius),e.radius*(.2+.5*i),2.5,1.4),r.extras.addRipple(e,t);return}if(e){let o=r.live(e);if(!o)return;let n=e.radius,a=Fi(e),l=this.depth==="core",u=l?e.pos:R(e.pos,t,n*.9),d=l?n*1.15:n*(.16+.66*i*i);r.matter.blast(o,[{kind:te.impulse,pos:u,radius:d,strength:a*(l?.25+1.35*i:.3+1.1*i),extra:65e5*(.3+.7*i)}],Math.max(12e3,a*2)),r.sb.flash(R(e.pos,t,n*1.02),n*(.3+.9*i),2.2+i,1.1),i>.6&&(r.extras.flash=Math.max(r.extras.flash,l?.5:.3));return}for(let{c:o,size:n}of Ni(r,s))r.matter.blast(o,[{kind:te.impulse,pos:s,radius:n*(.3+i),strength:600+5e3*i,extra:5e6*i}]);r.sb.flash(s,4e5+3e6*i,2,.9)}}cancel(){this.charge=null}deactivate(){this.charge=null,this.pointer=null}pace(){return this.charge?300:null}draw(e){let t=this.pointer;if(!t)return;let s=this.charge,i=this.level(),r=s?s.body:this.ctx.surfaceAt(t.x,t.y)?.body??null,o=s?.body?$(s.body.orientation,s.dir):s?s.dir:this.ctx.surfaceAt(t.x,t.y)?.dir;if(r&&o&&!Q(r)){let n=this.ctx.space.disc(r);this.depth==="core"?(e.circle(n.x,n.y,n.r*1.08,s?"brush-on":"brush"),e.circle(n.x,n.y,Math.max(3,n.r*.2*(.3+i)),"charge")):e.path(this.ctx.space.surfaceCircle(r,o,r.radius*(.16+.66*(s?i*i:.1))),s?"brush-on":"brush")}else e.circle(t.x,t.y,8+22*i,s?"brush-on":"brush");s&&e.tag(t.x+16,t.y+14,`${Math.round(i*100)}%`)}},qs=class{constructor(e){this.ctx=e}ctx;id="blackhole";dial=.48;pointer=null;press=null;get mass(){return Math.exp(Math.log(Ce*.2)+(Math.log(ce*20)-Math.log(Ce*.2))*this.dial)}massText(e){let t=X==="pt"?"pt-BR":"en-US";if(e>ce*.05)return`${(Math.round(e/ce*10)/10).toLocaleString(t)} ${V("suns")}`;let s=e/Ce;return`${(s<10?Math.round(s*10)/10:Math.round(s)).toLocaleString(t)} ${V("earths")}`}settings(){return[{kind:"range",id:"mass",label:V("massOf"),min:0,max:1,step:.01,value:this.dial,text:e=>this.massText(Math.exp(Math.log(Ce*.2)+(Math.log(ce*20)-Math.log(Ce*.2))*e)),set:e=>this.dial=e}]}hole(e,t){return this.ctx.bodyAt(e,t,18,s=>s.def.kind==="blackhole")}down(e){return this.pointer=e,this.press=this.hole(e.x,e.y),!0}hover(e){this.pointer=e}up(e){if(this.pointer=e,e.dragged)return;let t=this.press;if(this.press=null,t&&t.alive){this.ctx.sb.remove(t);return}let s=this.mass,i=Je(s),r=this.ctx.surfaceAt(e.x,e.y),o=r?this.ctx.beside(r.body,i,e.x,e.y):this.ctx.planePoint(e.x,e.y,this.ctx.planeOrigin()),n=this.ctx.insert(ys(s),o,this.ctx.orbitVelocity(o,s),{mass:s,radius:i});this.ctx.sb.flash(o,i*6,1.6,.9),n.drawn=i,this.ctx.clock.paused=!1}cancel(){this.press=null}deactivate(){this.press=null,this.pointer=null}draw(e){let t=this.pointer;if(!t)return;let s=this.hole(t.x,t.y);if(s){let o=this.ctx.space.disc(s),n=Math.max(14,o.r*3);e.circle(o.x,o.y,n,"target"),e.line(o.x-5,o.y-5,o.x+5,o.y+5,"cross"),e.line(o.x+5,o.y-5,o.x-5,o.y+5,"cross");return}let i=this.ctx.planePoint(t.x,t.y,this.ctx.planeOrigin()),r=Math.max(9,this.ctx.space.pixelsFor(i,Je(this.mass)));e.circle(t.x,t.y,r,"ghost"),e.circle(t.x,t.y,r*2.6,"orbit-guide"),e.tag(t.x+r+8,t.y+r+4,this.massText(this.mass))}};var yo=()=>X==="pt"?"pt-BR":"en-US",Is=(c,e=1)=>(c>=100?Math.round(c):Math.round(c*10**e)/10**e).toLocaleString(yo()),go=c=>c>ce*.05?`${Is(c/ce,2)} ${V("suns")}`:`${Is(c/Ce,c<Ce*.1?3:2)} ${V("earths")}`,Ds=class{constructor(e){this.ctx=e}ctx;id="mass";body=null;base={mass:1,radius:1};mf=0;sf=0;press=null;applying=!1;pending=!1;pointer=null;get mass(){return this.base.mass*10**this.mf}get radius(){return this.base.radius*2**this.sf}settings(){return this.body?.alive?[{kind:"range",id:"mass",label:V("massOf"),min:-1,max:2,step:.05,value:this.mf,text:e=>go(this.base.mass*10**e),set:e=>{this.mf=e,this.apply()}},{kind:"range",id:"size",label:V("size"),min:-1,max:1.6,step:.05,value:this.sf,text:e=>`${Math.round(this.base.radius*2**e/1e3).toLocaleString(yo())} km`,set:e=>{this.sf=e,this.apply()}},{kind:"button",id:"reset",label:V("reset"),disabled:this.mf===0&&this.sf===0,run:()=>{this.mf=this.sf=0,this.apply(),this.ctx.host.refresh()}}]:[]}status(){let e=this.body;return e?.alive?e.def.name[X]:null}choose(e){this.body=e,this.base={mass:e.mass,radius:e.radius},this.mf=this.sf=0,this.ctx.host.select(e,!1)}apply(){let e=this.body;if(!e?.alive)return;if(this.applying){this.pending=!0;return}this.applying=!0;let t=this.mass,s=this.radius;(async()=>{try{!await this.ctx.matter.scaleBody(this.ctx.world,e,t,s)&&e.alive&&(e.mass=t,e.radius=s),this.ctx.sb.revision++}finally{this.applying=!1,this.pending&&(this.pending=!1,this.apply())}})()}down(e){return this.pointer=e,this.press=this.ctx.bodyAt(e.x,e.y,18),this.press!==null}up(e){let t=this.press;if(this.press=null,!(!t?.alive||e.dragged)&&t!==this.body){this.choose(t),this.mf=Math.log10(5),this.apply();let s=G(x(this.ctx.rig.pos,t.dpos));this.ctx.sb.flash(R(t.pos,s,t.radius),t.radius*.9,.7,.8),this.ctx.clock.paused=!1,this.ctx.host.refresh()}}hover(e){this.pointer=e}cancel(){this.press=null}deactivate(){this.body=null,this.press=null,this.pointer=null}draw(e){let t=this.pointer,s=t?this.ctx.bodyAt(t.x,t.y,18):null;for(let i of[s,this.body]){if(!i?.alive)continue;let r=this.ctx.space.disc(i);e.circle(r.x,r.y,r.r+7,i===this.body?"target":"mark")}if(this.body?.alive){let i=this.ctx.space.disc(this.body);e.tag(i.x+i.r+10,i.y-10,go(this.body.mass))}}},_s=class{constructor(e){this.ctx=e}ctx;id="heat";mode="heat";reach="medium";pointer=null;on=!1;settings(){return[{kind:"choice",id:"mode",label:V("mode"),value:this.mode,options:[{id:"heat",label:V("warm")},{id:"cool",label:V("cool")}],set:e=>{this.mode=e,this.ctx.host.refresh()}},{kind:"choice",id:"reach",label:V("reach"),value:this.reach,options:[{id:"small",label:V("small")},{id:"medium",label:V("medium")},{id:"large",label:V("large")}],set:e=>{this.reach=e,this.ctx.host.refresh()}}]}get share(){return this.reach==="small"?.3:this.reach==="large"?1.25:.6}cooling(){return this.mode==="cool"||!!this.pointer?.shift}down(e){this.pointer=e;let t=this.ctx.surfaceAt(e.x,e.y);return t?.body.def.kind==="blackhole"?(this.ctx.host.toast(V("notHole")),!1):!t&&!this.ctx.looseAt(e.x,e.y)?!1:(this.on=!0,this.ctx.clock.paused=!1,!0)}move(e){this.pointer=e}hover(e){this.pointer=e}up(){this.on=!1}cancel(){this.on=!1}deactivate(){this.on=!1,this.pointer=null}pace(){return this.on?420:null}frame(e){let t=this.pointer;if(!this.on||!t)return[];let s=this.cooling(),i=s?te.cool:te.heat,r=s?15e3:6500,o=this.ctx,n=o.surfaceAt(t.x,t.y);if(n){let u=n.body;if(u.def.kind==="star"){for(let h=0;h<3;h++){let p=G(z(n.dir,[Math.random()-.5,Math.random()-.5,Math.random()-.5]));o.extras.addEmber(R(u.pos,p,u.radius*1.01),z(u.vel,P(p,Math.sqrt(F*u.mass/u.radius)*.5)))}return o.sb.flash(n.point,u.radius*.12,1.2,.2),[]}if(u.def.kind==="blackhole")return[];let d=o.live(u);if(!d)return[];u.frost=O(u.frost+(s?e*.3:-e*.7),0,1),u.glow=s?0:u.glow;for(let h of o.matter.piecesOf(u))h.proxy.frost=u.frost;return s||o.sb.flash(n.point,u.radius*.07,.35,.15),[{kind:i,frame:d.frame,pos:x(n.point,d.pos),radius:u.radius*this.share,strength:r}]}let a=o.looseAt(t.x,t.y);if(!a)return[];let l=[];for(let u of o.matter.clusters){let d=Math.max(...[...u.pieces].map(h=>h.radius),1e6);A(x(a,u.pos))>d*14||(u.quiet=0,l.push({kind:i,frame:u.frame,pos:x(a,u.pos),radius:d*this.share,strength:r}))}return l}draw(e){let t=this.pointer;if(!t)return;let s=this.cooling()?"cold":"hot",i=this.ctx.surfaceAt(t.x,t.y);i&&!Q(i.body)?e.path(this.ctx.space.surfaceCircle(i.body,i.dir,i.body.radius*Math.min(this.share,1.2)),this.on?`${s}-on`:s):e.circle(t.x,t.y,16,this.on?`${s}-on`:s)}},Fs=class{constructor(e){this.ctx=e}ctx;id="material";material="lava";press=null;pointer=null;settings(){return[{kind:"choice",id:"material",label:V("made"),value:this.material,options:[{id:"rock",label:V("rock")},{id:"iron",label:V("iron")},{id:"ice",label:V("ice")},{id:"lava",label:V("lava")},{id:"gas",label:V("gas")}],set:e=>{this.material=e,this.ctx.host.refresh()}}]}down(e){return this.pointer=e,this.press=this.ctx.bodyAt(e.x,e.y,16),this.press!==null}up(e){let t=this.press;if(this.press=null,!(!t?.alive||e.dragged)){if(t.def.kind==="blackhole"){this.ctx.host.toast(V("notHole"));return}if(t.def.kind==="star"){this.ctx.host.toast(V("notStar"));return}this.apply(t)}}async apply(e){let t=this.ctx,{def:s,density:i}=ho(e.def,this.material),r=i*4*Math.PI*e.radius**3/3,o=G(x(t.rig.pos,e.dpos));t.sb.flash(R(e.pos,o,e.radius),e.radius*1.2,.8,.9),t.clock.paused=!1,!((t.matter.clusterOf(e)||t.matter.isFrozen(e))&&await t.matter.rematerial(t.world,e,s,r))&&e.alive&&(e.def=s,e.mass=r,e.glow=s.appearance.molten??0,e.frost=0,t.sb.revision++)}hover(e){this.pointer=e}cancel(){this.press=null}deactivate(){this.press=null,this.pointer=null}draw(e){let t=this.pointer;if(!t)return;let s=this.ctx.bodyAt(t.x,t.y,16);if(s&&!Q(s)){let i=this.ctx.space.disc(s);e.circle(i.x,i.y,i.r+6,"target"),e.tag(i.x+i.r+10,i.y-8,`\u2192 ${V(this.material)}`)}}},js=class c{constructor(e){this.ctx=e}ctx;id="gravity";press=null;static gravityOf(e){let t=e<=.5?e*2:1+(e-.5)*18;return Math.round(t*20)/20}static dialOf(e){return e<=1?e/2:.5+(e-1)/18}set(e){this.ctx.sb.gravity=O(e,0,10),this.ctx.clock.paused=!1,this.ctx.host.refresh()}settings(){return[{kind:"range",id:"gravity",label:V("gravityNow"),min:0,max:1,step:.005,value:c.dialOf(this.ctx.sb.gravity),text:e=>`${Is(c.gravityOf(e),2)}\xD7`,set:e=>{this.ctx.sb.gravity=c.gravityOf(e),this.ctx.clock.paused=!1}},{kind:"button",id:"normal",label:V("normal"),disabled:this.ctx.sb.gravity===1,run:()=>this.set(1)}]}down(e){return this.press={y:e.y,value:c.dialOf(this.ctx.sb.gravity)},!0}move(e){!this.press||!e.dragged||(this.ctx.sb.gravity=c.gravityOf(O(this.press.value+(this.press.y-e.y)/360,0,1)),this.ctx.clock.paused=!1)}up(e){let t=this.press;this.press=null,t&&(e.dragged?this.ctx.host.refresh():this.set(this.ctx.sb.gravity>0?0:1))}cancel(){this.press=null}draw(e){e.text(window.innerWidth/2,96,`${V("gravityNow")} ${Is(this.ctx.sb.gravity,2)}\xD7`,"big","middle")}},Ns=class{constructor(e){this.ctx=e}ctx;id="supernova";imploding=null;pointer=null;settings(){return[]}starAt(e,t){return this.ctx.bodyAt(e,t,40,s=>s.def.kind==="star")}down(e){if(this.pointer=e,this.imploding)return!0;let t=this.starAt(e.x,e.y);if(t)return this.begin(t,0),!0;if(!this.ctx.world.bodies.some(s=>s.def.kind==="star")){let s=W.sun,i=this.ctx.clearOf(this.ctx.planePoint(e.x,e.y,this.ctx.planeOrigin()),s.radius),r=this.ctx.insert(s,i,this.ctx.restVelocity(i,s.mass));return this.ctx.host.toast(V("brought")),this.begin(r,1.4),!0}return this.ctx.host.toast(V("supernovaHint")),!1}begin(e,t){let s=this.ctx;this.imploding={star:e,t:0,wait:t,radius:e.radius},s.clock.paused=!1;let i=s.space.disc(e),r=i.visible&&Math.abs(i.x-window.innerWidth/2)<window.innerWidth*.35&&Math.abs(i.y-window.innerHeight/2)<window.innerHeight*.35,o=A(x(e.dpos,s.rig.pos));(!r||o<2e10)&&s.rig.flyTo(e,{dir:G(z(G(x(s.rig.pos,e.dpos)),[0,0,.55])),dist:9e10})}frame(e){let t=this.imploding;if(!t)return;if(!t.star.alive){this.imploding=null;return}if(t.wait>0){t.wait-=e;return}t.t+=e;let s=Math.min(1,t.t/1.3);t.star.radius=t.radius*(1-.72*s*s),s>=1&&this.explode(t.star,t.radius)}explode(e,t){let s=this.ctx;this.imploding=null;let i=[...e.pos],r=[...e.vel],o=e.mass,n=s.rig.focus()===e;s.sb.remove(e);let a=s.insert(Li,i,r,{mass:o*.34,radius:65e5,orientation:He(286,64)});n&&s.rig.retarget(a),s.extras.addShell(i,r,t*1.4,12e6),s.extras.flash=1,s.sb.flash(i,t*7,3,2.8);for(let l=0;l<500;l++){let u=G([Math.random()-.5,Math.random()-.5,Math.random()-.5]);s.extras.addEmber(R(i,u,t),z(r,P(u,4e5*(.3+Math.random()))))}}hover(e){this.pointer=e}cancel(){}deactivate(){let e=this.imploding;e&&e.star.alive&&this.explode(e.star,e.radius),this.pointer=null}pace(){return this.imploding?300:null}draw(e){let t=this.pointer;if(!t||this.imploding)return;let s=this.starAt(t.x,t.y);if(s){let i=this.ctx.space.disc(s);e.circle(i.x,i.y,i.r+10,"target"),e.circle(i.x,i.y,i.r*2.2+18,"orbit-guide")}else e.circle(t.x,t.y,14,"brush")}},bo={small:[.22,6e5],medium:[.36,12e5],large:[.54,24e5]},xn=c=>4500*(4/3)*Math.PI*c**3,Ws=class{constructor(e){this.ctx=e}ctx;id="antimatter";size="medium";pointer=null;settings(){return[{kind:"choice",id:"size",label:V("size"),value:this.size,options:[{id:"small",label:V("small")},{id:"medium",label:V("medium")},{id:"large",label:V("large")}],set:e=>{this.size=e,this.ctx.host.refresh()}}]}down(e){return this.pointer=e,!0}up(e){if(this.pointer=e,e.dragged)return;let t=this.ctx,s=t.surfaceAt(e.x,e.y),[i,r]=bo[this.size],o=s?i*s.body.radius:r,n=xn(o),a,l;if(s){if(s.body.def.kind==="blackhole"){t.host.toast(V("notHole"));return}let u=s.body.radius;a=R(s.body.pos,s.dir,u+o*.55),l=R(s.body.vel,s.dir,-Math.sqrt(2*F*s.body.mass/u)*.12)}else a=t.planePoint(e.x,e.y,t.planeOrigin()),l=t.restVelocity(a,n);t.extras.addBlob(a,l,n,o),t.sb.flash(a,o*2.5,1.4,.7),t.clock.paused=!1}hover(e){this.pointer=e}deactivate(){this.pointer=null}draw(e){let t=this.pointer;if(!t)return;let[s,i]=bo[this.size],r=this.ctx.surfaceAt(t.x,t.y);if(r&&!Q(r.body)){e.path(this.ctx.space.surfaceCircle(r.body,r.dir,s*r.body.radius),"anti");return}let o=this.ctx.planePoint(t.x,t.y,this.ctx.planeOrigin());e.circle(t.x,t.y,Math.max(7,this.ctx.space.pixelsFor(o,i)),"anti")}},Hs=class{constructor(e){this.ctx=e}ctx;id="xray";view="layers";target=null;normal=[0,0,1];drag=null;pointer=null;settings(){return[{kind:"choice",id:"view",label:V("view"),value:this.view,options:[{id:"layers",label:V("layers")},{id:"temperature",label:V("temperature")}],set:e=>{this.view=e,this.apply(),this.ctx.host.refresh()}}]}status(){return this.target?.alive?this.target.def.name[X]:null}apply(){let e=this.target;if(e)for(let t of this.ctx.matter.piecesOf(e))t.clip={normal:this.normal,mode:this.view==="temperature"?2:1}}close(){let e=this.target;if(e)for(let t of this.ctx.matter.piecesOf(e))t.clip=null;this.target=null,this.ctx.host.refresh()}open(e){let t=this.ctx;if(this.close(),e.def.kind==="blackhole"){t.host.toast(V("notHole"));return}if(e.def.kind!=="star"&&!t.live(e))return;this.target=e;let s=G(x(t.rig.pos,e.dpos)),i=t.space.axes();this.normal=G(pe(pe(s,i.up,.55),i.right,-.2)),this.apply(),t.space.disc(e).r<90&&t.rig.flyTo(e,{dir:this.normal,dist:e.radius*4.6}),t.host.refresh()}down(e){this.pointer=e;let t=this.ctx.bodyAt(e.x,e.y,16)??this.ctx.surfaceAt(e.x,e.y)?.body??null;return t?(t!==this.target&&this.open(t),this.drag={x:e.x,y:e.y},!0):(this.close(),!1)}move(e){this.pointer=e;let t=this.drag;if(!t||!this.target)return;let s=this.ctx.space.axes(),i=G(pe(pe(this.normal,s.up,(e.x-t.x)*.008),s.right,(e.y-t.y)*.008)),r=G(x(this.ctx.rig.pos,this.target.dpos)),o=Math.acos(O(L(i,r),-1,1));o>1.15&&(i=G(z(P(i,Math.sin(1.15)),P(r,Math.sin(o-1.15))))),this.normal=i,t.x=e.x,t.y=e.y,this.apply()}up(){this.drag=null}hover(e){this.pointer=e}frame(){let e=this.target;if(!e)return;if(!e.alive){this.target=null,this.ctx.host.refresh();return}if(e.def.kind==="star")return;let t=this.ctx.matter.clusterOf(e);!t&&!this.ctx.matter.isFrozen(e)&&(t=this.ctx.live(e)??void 0),t&&(t.quiet=0),this.apply()}cancel(){this.drag=null}deactivate(){this.close(),this.drag=null,this.pointer=null}draw(e){let t=this.target;if(t?.alive){let r=this.ctx.space.disc(t);if(t.def.kind==="star")for(let[o,n,a]of[[.98,"layer-outer","layerConvective"],[.7,"layer-mid","layerRadiative"],[.25,"layer-core","layerCore"]])e.circle(r.x,r.y,r.r*o,n),e.text(r.x,r.y-r.r*o+18,V(a),"note","middle");return}let s=this.pointer,i=s?this.ctx.bodyAt(s.x,s.y,16):null;if(i&&i.def.kind!=="blackhole"){let r=this.ctx.space.disc(i);e.circle(r.x,r.y,r.r+6,"mark"),e.line(r.x-r.r-6,r.y,r.x+r.r+6,r.y,"cut")}}};var wn=5,$s=class{constructor(e){this.ctx=e;let t=[new Ss(e),new As(e),new Gs(e),new zs(e),new Vs(e),new Ts(e),new Rs(e),new Es(e),new Us(e),new Os(e),new Ls(e),new qs(e),new Ds(e),new _s(e),new Fs(e),new Cs(e),new js(e),new Ns(e),new Ws(e),new Hs(e)];this.tools=Object.fromEntries(t.map(s=>[s.id,s])),this.current=this.tools.hand}ctx;tools;current;press=null;captured=!1;lastPointer=null;select(e){e!==this.current.id&&(this.release(),this.current=this.tools[e],this.resume())}release(){this.press=null,this.captured=!1,this.current.cancel?.(),this.current.deactivate?.(),this.ctx.matter.setFields([])}resume(){this.current.activate?.(),this.lastPointer&&this.current.hover?.(this.lastPointer),this.ctx.host.refresh()}enter(){this.current=this.tools.hand,this.lastPointer=null,this.resume()}leave(){this.release(),this.current=this.tools.hand}pointer(e){let t=this.press;t&&!t.dragged&&Math.hypot(e.clientX-t.x,e.clientY-t.y)>wn&&(t.dragged=!0);let s={x:e.clientX,y:e.clientY,shift:e.shiftKey,time:e.timeStamp,dragged:t?.dragged??!1};return this.lastPointer=s,s}away(e){this.captured||(this.lastPointer=null,this.current.hover?.({x:-1e5,y:-1e5,shift:!1,time:e.timeStamp,dragged:!1}))}shift(e){let t=this.lastPointer;if(!t||t.shift===e)return;let s={...t,shift:e,time:performance.now()};this.lastPointer=s,this.captured?this.current.move?.(s):this.current.hover?.(s)}down(e){return this.press={x:e.clientX,y:e.clientY,dragged:!1},this.captured=this.current.down?.(this.pointer(e))??!1,this.captured||(this.press=null),this.captured}move(e){this.captured?this.current.move?.(this.pointer(e)):this.current.hover?.(this.pointer(e))}up(e){if(!this.captured)return;let t=this.pointer(e);this.captured=!1,this.press=null,e.type==="pointercancel"?this.current.cancel?.():this.current.up?.(t)}get holding(){return this.captured}click(e){this.current.click?.(this.pointer(e))}dblclick(e){this.current.dblclick?.(this.pointer(e))}frame(e){let t=this.current.frame?.(e)||[];this.ctx.matter.setFields(t)}draw(e){this.current.draw?.(e)}pace(){return this.current.pace?.()??null}escape(){if(this.current.id==="hand"){let e=this.captured;return this.current.cancel?.(),this.captured=!1,e}return this.select("hand"),!0}space(){return this.current.space?.()??!1}};function zt(c){return c.insert(W.sun,[0,0,0],[0,0,0]),{pos:[149597870700,0,0],vel:[0,Math.sqrt(F*ce/149597870700),0]}}function xo(c,e,t,s,i,r){let o=e*(1+t),n=-Math.acos(O((o/s-1)/t,-1,1)),a=Math.sqrt(c/o);return{pos:P(z(P(i,Math.cos(n)),P(r,Math.sin(n))),s),vel:P(z(P(i,-Math.sin(n)),P(r,t+Math.cos(n))),a)}}function wo(c,e,t,s,i,r){let o=zt(c),n=e.mass,a=t.mass,l=F*(n+a),u=e.radius+t.radius,d=s*Math.sqrt(2*l/u),h=Math.sqrt(Math.max(d*d-2*l/u+2*l/r,0)),p=i*Math.PI/180,v=u*d*Math.sin(p)/r,g=-Math.sqrt(Math.max(h*h-v*v,0)),f=G([.18,-1,0]),m=G(_([0,0,1],f)),y=P(f,r),w=z(P(f,g),P(m,v)),b=c.insert(e,R(o.pos,y,-a/(n+a)),R(o.vel,w,-a/(n+a))),B=c.insert(t,R(o.pos,y,n/(n+a)),R(o.vel,w,n/(n+a)));return[b,B]}function $i(c,e,t){let s=!1;return()=>{let i=e.radius,r=t.alive?x(t.pos,e.pos):[0,0,0],o=A(r);if((!t.alive||o<1.15*(e.radius+t.radius))&&(s=!0),!s)return{dist:Math.max(1.15*o+4*i,5.2*i),lead:P(r,.45)};let n=c.matter.clusterOf(e)?.spread??0,a=O(1.1*o+5*i,7.5*i,18*i);return{dist:Math.max(a,Math.min(6*n,60*i)),lead:P(r,o<14*i&&n<3*i?.3:0)}}}var Mn=G([-.55,-.05,.83]),Hi=Math.PI,kn={...W.mars,id:"theia",name:{en:"Theia",pt:"Teia"}};function Ks(c,e,t=W.mars){return s=>{let[i,r]=wo(s,W.earth,t,c,e,55e6);return{target:i,dir:Mn,dist:9e7,rate:600,frame:$i(s,i,r)}}}var Mo=[{id:"slow",name:{en:"Slow encounter",pt:"Encontro lento"},blurb:{en:"A Mars-sized world meets Earth head-on, as gently as gravity allows.",pt:"Um mundo como Marte bate de frente na Terra, bem devagar."},set:Ks(1,0)},{id:"grazing",name:{en:"Grazing blow",pt:"Golpe de rasp\xE3o"},blurb:{en:"Twice the escape speed, off to one side: will it stay or leave?",pt:"O dobro da velocidade de escape, de lado: fica ou vai embora?"},set:Ks(2,55)},{id:"fast",name:{en:"Fast head-on",pt:"Frontal veloz"},blurb:{en:"Five times the escape speed, dead centre.",pt:"Cinco vezes a velocidade de escape, bem no centro."},set:Ks(5,0)},{id:"moon-birth",name:{en:"Birth of the Moon",pt:"Nascimento da Lua"},blurb:{en:"A glancing blow at 45\xB0, the likely origin of our Moon.",pt:"Um golpe obl\xEDquo a 45\xB0, a origem prov\xE1vel da nossa Lua."},set:Ks(1,45,kn)},{id:"black-hole",name:{en:"Planet and black hole",pt:"Planeta e buraco negro"},blurb:{en:"Earth swings past a black hole of one solar mass, far too close.",pt:"A Terra passa perto demais de um buraco negro de uma massa solar."},set(c){let e=zt(c),t=c.world.get("sun"),s=F*ce,i=Math.sqrt(2*s/149597870700)/2;t.vel=[0,-i,0];let r=c.insert(ys(ce),e.pos,[0,i,0]),o=W.earth,n=xo(F*(ce+o.mass),265e6,1,11e8,[1,0,0],[0,1,0]),a=c.insert(o,z(e.pos,n.pos),z(r.vel,n.vel)),l=!1;return{target:r,dir:G([-.8,-.15,.58]),dist:14e8,rate:600,frame:()=>{let u=a.alive?x(a.pos,r.pos):[0,0,0],d=A(u);return d<4e8&&(l=!0),l?d>7e8?{dist:O(1.02*d,7e8,46e8),lead:P(u,.55)}:{dist:65e7,lead:P(u,.4)}:{dist:O(1.3*d,6e8,14e8),lead:P(u,.45)}}}}},{id:"moon-falls",name:{en:"The Moon falls",pt:"A Lua cai"},blurb:{en:"The Moon stops in its orbit. Gravity does the rest.",pt:"A Lua para na \xF3rbita. A gravidade faz o resto."},set(c){let e=zt(c),t=c.insert(W.earth,e.pos,e.vel),s=c.insert(W.moon,z(e.pos,P(G([.15,-1,0]),3844e5)),[...e.vel]);return{target:t,dir:G([-.5,-.05,.87]),dist:47e7,rate:43200,frame:$i(c,t,s)}}},{id:"intruder",name:{en:"The intruder",pt:"O intruso"},blurb:{en:"A rogue planet crosses the rings of Saturn.",pt:"Um planeta errante atravessa os an\xE9is de Saturno."},set(c){let e=zt(c),t=c.insert(W.saturn,e.pos,e.vel),s=G($(t.orientation,[0,0,1])),i=G(x([0,0,0],e.pos)),r=G(R(i,s,-L(i,s))),o=G(z(P(_(s,r),Math.cos(.7)),P(s,Math.sin(.7)))),n={...W.mars,id:"rogue",name:{en:"Rogue planet",pt:"Planeta errante"},mass:2*Ce,radius:77e5,appearance:{...W.mercury.appearance,tint:[.62,.66,.8,.7]}},a=F*(t.mass+n.mass),l=105e6,u=9e3,d=xo(a,l,1+l*u*u/a,32e7,r,o),h=c.insert(n,z(e.pos,d.pos),z(e.vel,d.vel)),p=G(z(z(P(s,.55),P(i,.7)),P(_(s,i),.45))),v=1/0,g=!1;return{target:t,dir:p,dist:54e7,rate:1800,frame:()=>{let f=h.alive?x(h.pos,t.pos):[0,0,0],m=A(f);return v=Math.min(v,m),(!h.alive||v<16e7&&m>22e7)&&(g=!0),g?{dist:46e7,lead:[0,0,0]}:{dist:O(m+4*t.radius,4.5*t.radius,6e8),lead:P(f,.35)}}}}},{id:"doughnut",name:{en:"Doughnut world",pt:"Mundo rosquinha"},blurb:{en:"A planet's worth of rock in a ring shape, let go.",pt:"Um planeta inteiro de rocha em forma de anel, solto no espa\xE7o."},set(c){let e=zt(c),t=125e5,s=3e6,i=2*Hi*Hi*t*s*s,r=Math.cbrt(i/26e3),o=[],n=Math.ceil((t+s)/r),a=Math.ceil(s/r);for(let p=-n;p<=n;p++)for(let v=-n;v<=n;v++)for(let g=-a;g<=a;g++){let f=p*r,m=v*r,y=g*r,w=Math.hypot(f,m)-t;if(w*w+y*y>s*s)continue;let b=()=>(Math.random()-.5)*r*.3;o.push(f+b(),m+b(),y+b())}let u=o.length/3*r**3,d={...qt,name:{en:"Doughnut world",pt:"Mundo rosquinha"}},h=c.insert(d,e.pos,e.vel,{mass:3e3*u,radius:Math.cbrt(3*u/(4*Hi)),omega:[0,0,0],orientation:[0,0,0,1]});return h.drawn=h.radius,c.matter.addShape(c.world,h,new Float32Array(o),r,Oe.rock.uMelt*.18,c.gravity),c.linger(`shape:${h.uid}`,3600,500),{target:h,dir:G([-.45,-.25,.86]),dist:64e6,rate:600}}},{id:"jupiter",name:{en:"Earth meets Jupiter",pt:"A Terra encontra J\xFApiter"},blurb:{en:"A small world falls into a giant.",pt:"Um mundo pequeno cai num gigante."},set(c){let[e,t]=wo(c,W.jupiter,W.earth,1,25,34e7);return{target:e,dir:G([-.6,.45,.66]),dist:67e7,rate:900,frame:$i(c,e,t)}}},{id:"storm",name:{en:"Asteroid storm",pt:"Chuva de asteroides"},blurb:{en:"A dense swarm is on its way to Earth.",pt:"Um enxame denso est\xE1 a caminho da Terra."},set(c){let e=zt(c),t=c.insert(W.earth,e.pos,e.vel),s=G([-.35,-1,.15]),i=R(e.pos,s,95e6),r=()=>Math.random()*2-1,o=()=>{let a;do a=[r(),r(),r()];while(A(a)>1);return a};for(let a=0;a<1800;a++){let l=z(i,P(o(),22e6)),u=z(e.pos,P(o(),t.radius*1.4)),d=15e3*(.92+.16*Math.random()),h=16e3+Math.random()**3*8e4;c.extras.addRock(l,R(e.vel,G(x(u,l)),d),h,Math.random()<.15)}let n=!1;return{target:t,dir:G([-.85,.3,.42]),dist:16e7,rate:900,frame:()=>{let a=c.extras.rocks,l=[0,0,0];for(let h of a)l=z(l,h.p);let u=a.length?x(P(l,1/a.length),t.pos):[0,0,0],d=A(u);return(a.length<900||d<35e6)&&(n=!0),n?{dist:42e6,lead:[0,0,0]}:{dist:O(1.3*d+4*t.radius,6e7,16e7),lead:P(u,.4)}}}}},{id:"two-suns",name:{en:"Two suns",pt:"Dois s\xF3is"},blurb:{en:"A planet trying to live around a pair of stars.",pt:"Um planeta tentando viver em torno de um par de estrelas."},set(c){let e=.2*149597870700,t={...bs,id:"orangedwarf",name:{en:"Orange dwarf",pt:"An\xE3 laranja"},mass:.55*ce,radius:42e7,appearance:{...bs.appearance,color:[1,.7,.42],tint:[1,.6,.28,.9]}},s=ce+t.mass,i=Math.sqrt(F*s/e);c.insert(W.sun,[-(e*t.mass)/s,0,0],[0,-(i*t.mass)/s,0]),c.insert(t,[e*ce/s,0,0],[0,i*ce/s,0]);let r=.66*149597870700,o=W.earth,n=Math.sqrt(F*(s+o.mass)/r);return c.insert(o,[0,-r,0],[n,0,0],{orientation:He(o.rotation[0],o.rotation[1])}),{target:null,dir:G([.1,-.6,.8]),dist:75e9,rate:432e3}}},{id:"sun-gone",name:{en:"The Sun is gone",pt:"O Sol sumiu"},blurb:{en:"Every planet carries on in a straight line into the dark.",pt:"Cada planeta segue em linha reta para o escuro."},set(c){c.restart();let e=c.world.get("sun");return e&&c.remove(e),{target:null,dir:G([.12,-.42,.9]),dist:13e11,rate:864e3,proportional:!0,pin:[0,0,0]}}}];var Me=c=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c}</svg>`,Pn={slow:Me('<circle cx="9" cy="13.5" r="5.5"/><circle cx="17" cy="8.5" r="3.6"/>'),grazing:Me('<circle cx="10" cy="15" r="5.5"/><path d="M3 5.5h15"/><path d="m15.5 2.5 3.5 3-3.5 3"/>'),fast:Me('<circle cx="12" cy="12" r="4"/><path d="M2 12h4M18 12h4M3.8 9.4 6.4 12l-2.6 2.6M20.2 9.4 17.6 12l2.6 2.6"/>'),"moon-birth":Me('<circle cx="9.5" cy="14" r="5.5"/><circle cx="18.5" cy="5.5" r="2.2"/><path d="M13.5 5.2h.01M17 11h.01M18.5 14.5h.01M16.6 17.8h.01M20.6 9.4h.01"/>'),"black-hole":Me('<circle cx="14" cy="13" r="3" fill="currentColor"/><ellipse cx="14" cy="13" rx="8" ry="3" transform="rotate(-20 14 13)"/><path d="M2.5 4.5c3.4.4 6 1.8 7.6 4.6"/>'),"moon-falls":Me('<circle cx="8.5" cy="15.5" r="5.5"/><circle cx="18.5" cy="5.5" r="2.4"/><path d="m16.6 7.4-3.3 3.3M13.2 7.9v2.9h2.9"/>'),intruder:Me('<circle cx="10.5" cy="13" r="4.2"/><ellipse cx="10.5" cy="13" rx="9" ry="3" transform="rotate(-18 10.5 13)"/><circle cx="19.5" cy="4.5" r="2"/><path d="m18 6-2.4 2.6"/>'),doughnut:Me('<ellipse cx="12" cy="12.5" rx="9.5" ry="6.5"/><path d="M8 11.5c.9 1.4 2.3 2.1 4 2.1s3.1-.7 4-2.1M9.2 12.8c.7-1 1.7-1.5 2.8-1.5s2.1.5 2.8 1.5"/>'),jupiter:Me('<circle cx="14" cy="12" r="8"/><path d="M6.4 9.5h15.2M6.4 14.5h15.2"/><circle cx="3" cy="17" r="1.6"/>'),storm:Me('<circle cx="15.5" cy="15.5" r="5.5"/><path d="M4 4h.01M8 6h.01M4.5 9.5h.01M11 3.5h.01M9 10h.01M12.5 7h.01M3.5 14h.01"/>'),"two-suns":Me('<circle cx="8.5" cy="12" r="3.4"/><circle cx="16" cy="12" r="2.4"/><ellipse cx="12" cy="12" rx="10" ry="7.5" stroke-dasharray="1.5 3"/>'),"sun-gone":Me('<circle cx="12" cy="12" r="4.5" stroke-dasharray="2 2.8"/><circle cx="19" cy="5" r="1.4"/><circle cx="5" cy="19" r="1.4"/><path d="m16.8 7.2-1.4 1.4M7.2 16.8l1.4-1.4"/>')},Ys=class{menu=document.getElementById("scenario-menu");button=document.getElementById("scenarios");constructor(e){this.menu.setAttribute("aria-label",J("scenarios"));for(let t of Mo){let s=document.createElement("button");s.type="button",s.className="scene",s.setAttribute("role","menuitem"),s.dataset.scenario=t.id,s.dataset.tooltip=J("sceneTip"),s.innerHTML=Pn[t.id];let i=document.createElement("span"),r=document.createElement("b");r.textContent=t.name[X];let o=document.createElement("small");o.textContent=t.blurb[X],i.append(r,o),s.append(i),s.addEventListener("click",()=>{this.close(),e(t)}),this.menu.append(s)}this.button.addEventListener("click",()=>this.toggle(!this.open)),window.addEventListener("pointerdown",t=>{!this.open||this.menu.contains(t.target)||this.button.contains(t.target)||(this.close(),t.button===0&&t.target.closest("#view, #labels")&&t.stopPropagation())},!0)}get open(){return!this.menu.hidden}close(){this.toggle(!1)}toggle(e){this.menu.hidden=!e,this.button.setAttribute("aria-expanded",String(e)),document.body.classList.toggle("menu-open",e)}};var Ct=c=>document.getElementById(c),Xs=class{bar=Ct("replaybar");hint=Ct("replay-hint");play=Ct("replay-play");scrub=Ct("replay-scrub");ago=Ct("replay-ago");speeds=[...document.querySelectorAll("#replaybar [data-speed]")];replay=null;resume=null;shownPlaying=null;constructor(e){Ct("replay-close").addEventListener("click",e),this.play.addEventListener("click",()=>this.toggle()),this.scrub.addEventListener("pointerdown",()=>{this.replay&&(this.resume=this.replay.playing,this.replay.playing=!1)}),this.scrub.addEventListener("input",()=>this.replay?.seek(Number(this.scrub.value)/1e3));let t=()=>{this.replay&&this.resume!==null&&(this.replay.playing=this.resume),this.resume=null};this.scrub.addEventListener("pointerup",t),this.scrub.addEventListener("pointercancel",t);for(let s of this.speeds)s.addEventListener("click",()=>{this.replay&&(this.replay.speed=Number(s.dataset.speed)),this.pressed(s.dataset.speed)})}pressed(e){for(let t of this.speeds)t.setAttribute("aria-pressed",String(t.dataset.speed===e))}toggle(){let e=this.replay;e&&(!e.playing&&e.progress>=.999&&e.seek(0),e.playing=!e.playing)}open(e){this.replay=e,this.resume=null,this.shownPlaying=null,this.pressed(String(e.speed)),this.bar.hidden=this.hint.hidden=!1,this.update()}close(){this.replay=null,this.bar.hidden=this.hint.hidden=!0}update(){let e=this.replay;if(!e)return;e.playing!==this.shownPlaying&&(this.shownPlaying=e.playing,this.play.innerHTML=e.playing?ft.pause:ft.play,this.play.dataset.tooltip=J(e.playing?"pause":"play"),this.play.setAttribute("aria-label",this.play.dataset.tooltip)),this.resume===null&&(this.scrub.value=String(Math.round(e.progress*1e3))),this.scrub.style.setProperty("--fill",`${Number(this.scrub.value)/10}%`);let t=lo(e.ago);this.ago.textContent!==t&&(this.ago.textContent=t)}};var ko="orbitarium.lesson",Bn=600,Sn={...W.mars,id:"practice",name:{en:"Practice planet",pt:"Planeta de treino"}},An={pick:1,pull:2,miss:2,watch:3,tools:4},Gn={pick:"coachPick",pull:"coachPull",miss:"coachMiss",watch:"coachWatch",tools:"coachTools"},Dt=class{constructor(e){this.stage=e;document.getElementById("coach-skip").addEventListener("click",()=>this.end()),this.next.addEventListener("click",()=>this.step==="watch"?this.go("tools"):this.end())}stage;step=null;planet=null;earth=null;apart=[0,0,0];throws=0;entered=0;framed=0;struck=0;count=0;back=null;clockWas={paused:!1,rate:null};card=document.getElementById("coach");next=document.getElementById("coach-next");static get seen(){try{return localStorage.getItem(ko)!==null}catch{return!0}}start(){this.end();try{localStorage.setItem(ko,"1")}catch{}let{sb:e,rig:t,clock:s}=this.stage;this.stage.hand(),this.stage.select(null),this.clockWas={paused:s.paused,rate:s.userRate},this.back=t.save(),this.count++;let i=e.world.sun,r=e.world.get("earth");if(!r||r.hidden||e.matter.clusterOf(r)){let n=i?z(i.pos,[45e10,0,4e10]):[45e10,0,4e10];r=e.insert(W.earth,n,i?[...i.vel]:[0,0,0],{id:`practice-earth-${this.count}`})}this.earth=r;let o=i?G(x(i.pos,r.pos)):[1,0,0];this.apart=z(P(G(_([0,0,1],o)),9*r.radius),[0,0,1.2*r.radius]),this.planet=e.insert(Sn,z(r.pos,this.apart),[...r.vel],{id:`practice-${this.count}`}),e.thrown.delete(r),this.throws=e.throws,s.paused=!0,t.flyTo(r,{dir:G(z(o,[0,0,.55])),dist:15*r.radius}),this.framed=performance.now(),this.go("pick")}get unthrown(){return this.step==="pick"||this.step==="pull"||this.step==="miss"}end(){if(!this.step)return;let{sb:e}=this.stage,t=this.unthrown,s=this.back;this.drop(),t&&(this.planet&&e.remove(this.planet),this.earth?.id.startsWith("practice-")&&e.remove(this.earth),this.stage.select(null),s?.())}drop(){if(!this.step)return;let{clock:e}=this.stage;this.unthrown&&(e.paused=this.clockWas.paused),e.userRate=this.clockWas.rate,this.step=null,this.back=null,this.card.hidden=!0,document.body.classList.remove("coach-tools")}go(e){this.step=e,this.entered=performance.now(),this.card.hidden=!1,this.card.classList.toggle("low",e==="tools"),document.body.classList.toggle("coach-tools",e==="tools"),this.card.querySelector(".count").textContent=ao(An[e]),this.card.querySelector(".text").textContent=J(Gn[e]);let t=e==="tools";this.next.hidden=!t&&e!=="watch",this.next.textContent=J(t?"coachDone":"coachNext"),this.next.dataset.tooltip=J(t?"coachDoneTip":"coachNextTip")}update(){let e=this.step;if(!e||e==="tools")return;let{sb:t,rig:s,clock:i}=this.stage,r=this.planet,o=this.earth,n=performance.now();if(e==="watch"){!this.struck&&(t.matter.clusterOf(r)||t.matter.clusterOf(o))&&(this.struck=n),(this.struck&&n-this.struck>8e3||n-this.entered>3e4)&&this.go("tools");return}if(this.stage.tool!=="hand"||!t.world.bodies.includes(r)||!t.world.bodies.includes(o)){this.drop();return}if(s.movedAt<this.framed&&s.target===o&&s.lead(P(x(r.dpos,o.dpos),.5)),t.throws!==this.throws&&(this.throws=t.throws,t.thrown.has(r)||t.thrown.has(o))){this.hits(r,o)?(i.userRate=Bn,i.paused=!1,this.struck=0,this.go("watch")):this.go("miss");return}e==="miss"?n-this.entered>2600&&(r.pos=z(o.pos,this.apart),r.vel=[...o.vel],t.thrown.delete(r),t.thrown.delete(o),i.paused=!0,this.go("pick")):e==="pick"&&this.stage.selected===r?this.go("pull"):e==="pull"&&this.stage.selected!==r&&!this.stage.holding&&this.go("pick")}hits(e,t){let s=x(e.pos,t.pos),i=x(e.vel,t.vel);if(L(s,i)>=0)return!1;let r=F*Math.max(this.stage.sb.gravity,.01)*(e.mass+t.mass),o=L(i,i)/2-r/A(s),n=A(_(s,i)),a=Math.sqrt(Math.max(1+2*o*n*n/(r*r),0));return n*n/(r*(1+a))<e.radius+t.radius}draw(e){if(this.step!=="pick"&&this.step!=="pull")return;let{space:t}=this.stage,s=t.disc(this.planet);if(!s.visible)return;if(this.step==="pick"){e.circle(s.x,s.y,s.r+8+4*(.5+.5*Math.sin(performance.now()/260)),"coach-ring");return}let i=t.disc(this.earth);if(this.stage.holding||!i.r)return;let r=Math.hypot(s.x-i.x,s.y-i.y)||1,o=(s.x-i.x)/r,n=(s.y-i.y)/r,a=_i(s),l=[a.x+o*20,a.y+n*20],u=[a.x+o*140,a.y+n*140];e.path([l,u],"coach-arrow"),e.path([[u[0]-11*o+7*n,u[1]-11*n-7*o],u,[u[0]-11*o-7*n,u[1]-11*n+7*o]],"coach-head")}};var ke=66743e-15,Zs=class{constructor(e,t=131072){this.device=e;this.max=t;let s=e,i=GPUBufferUsage.STORAGE,r=GPUBufferUsage.COPY_DST,o=GPUBufferUsage.COPY_SRC,n=GPUBufferUsage.UNIFORM,a=(l,u,d)=>s.createBuffer({size:l,usage:u,label:d});this.posm=a(t*16,i|r|o|GPUBufferUsage.VERTEX,"posm"),this.velu=a(t*16,i|r|o,"velu"),this.info=a(t*16,i|r|o,"info"),this.lookup=a(t*4*2,i|r,"lookup"),this.sPos=a(t*16,i|o,"sPos"),this.sVel=a(t*16,i,"sVel"),this.sAux=a(t*16,i,"sAux"),this.thermo=a(t*16,i|o,"thermo"),this.cellCount=a(262145*4,i|r|o,"cellCount"),this.cellKey=a(t*4,i,"cellKey"),this.grav=a(t*16,i|r|o,"grav"),this.dens=a(t*16,i|r|o,"dens"),this.nodes=a((Math.ceil(t/32)+Math.ceil(t/32/8))*32+64,i,"nodes"),this.blockSum=a(1032*4,i,"blockSum"),this.materialsBuf=a(this.materials.byteLength,i|r,"materials"),this.framesBuf=a(this.frames.byteLength,n|r,"frames"),this.fieldsBuf=a(this.fieldData.byteLength,n|r,"fields"),this.impulseBuf=a(this.fieldData.byteLength,n|r,"impulses"),this.paramsBuf=a(48,n|r,"params"),this.impulseParamsBuf=a(48,n|r,"impulseParams"),this.statsBuf=a(280*4,i|r|o,"stats"),this.slotBaseBuf=a(256,n|r,"slotBase"),this.tmpPos=a(t*16,i|o|r,"tmpPos"),this.tmpVel=a(t*16,i|o|r,"tmpVel"),this.tmpInfo=a(t*16,i|o|r,"tmpInfo");for(let l=0;l<4;l++)this.statsRing.push({buf:a(280*4,GPUBufferUsage.MAP_READ|r,"statsRead"),busy:!1});this.wakeBuf=a(80,n|r,"wake"),s.queue.writeBuffer(this.slotBaseBuf,0,new Uint32Array(64).fill(4294967295))}device;max;count=0;maxV0=1;minV0=1;massUnit=1e18;dirtyGravity=!0;stepCounter=0;posm;velu;info;lookup;sPos;sVel;sAux;thermo;cellCount;cellKey;grav;dens;nodes;blockSum;materialsBuf;framesBuf;fieldsBuf;impulseBuf;paramsBuf;impulseParamsBuf;statsBuf;slotBaseBuf;tmpPos;tmpVel;tmpInfo;statsRing=[];wakeBuf;materials=new Float32Array(1024);frames=new ArrayBuffer(4*272);fieldData=new ArrayBuffer(768);nFields=0;attractorSlots=[];pipelines;groups=new Map;async init(){let e=this.device,t={grid:e.createShaderModule({code:Ir,label:"grid"}),sph:e.createShaderModule({code:Dr,label:"sph"}),gravity:e.createShaderModule({code:_r,label:"gravity"}),util:e.createShaderModule({code:Fr,label:"util"})};for(let n of Object.values(t)){let a=await n.getCompilationInfo();for(let l of a.messages)if(l.type==="error")throw new Error(`${n.label}: ${l.lineNum}:${l.linePos} ${l.message}`)}let s=[["countKeys",t.grid],["scanCells",t.grid],["scanBlocks",t.grid],["scanTop",t.grid],["addBlocks",t.grid],["addCells",t.grid],["scatter",t.grid],["density",t.sph],["force",t.sph],["impulse",t.sph],["buildGroups",t.gravity],["buildSupers",t.gravity],["gravity",t.gravity],["resetMomentum",t.gravity],["compact",t.util],["buildLookup",t.util],["rigid",t.util]],i=await Promise.all(s.map(([n,a])=>e.createComputePipelineAsync({label:n,layout:"auto",compute:{module:a,entryPoint:n}})));this.pipelines=Object.fromEntries(s.map(([n],a)=>[n,i[a]]));let r=(n,a)=>{this.groups.set(n,e.createBindGroup({label:n,layout:this.pipelines[n].getBindGroupLayout(0),entries:Object.entries(a).map(([l,u])=>({binding:Number(l),resource:{buffer:u}}))}))},o=this.paramsBuf;r("countKeys",{0:o,1:this.posm,3:this.info,8:this.cellCount,9:this.cellKey}),r("scanCells",{8:this.cellCount,17:this.blockSum}),r("scanBlocks",{17:this.blockSum}),r("scanTop",{17:this.blockSum}),r("addBlocks",{17:this.blockSum}),r("addCells",{8:this.cellCount,17:this.blockSum}),r("scatter",{0:o,1:this.posm,2:this.velu,3:this.info,4:this.sPos,5:this.sVel,6:this.sAux,8:this.cellCount,9:this.cellKey}),r("density",{0:o,4:this.sPos,5:this.sVel,6:this.sAux,7:this.thermo,8:this.cellCount,13:this.materialsBuf,18:this.dens}),r("force",{0:o,1:this.posm,2:this.velu,4:this.sPos,5:this.sVel,6:this.sAux,7:this.thermo,8:this.cellCount,11:this.grav,13:this.materialsBuf,14:this.framesBuf,15:this.statsBuf,16:this.fieldsBuf}),r("impulse",{0:this.impulseParamsBuf,1:this.posm,2:this.velu,3:this.info,15:this.statsBuf,16:this.impulseBuf}),r("buildGroups",{0:o,4:this.sPos,6:this.sAux,8:this.cellCount,12:this.nodes}),r("buildSupers",{0:o,8:this.cellCount,12:this.nodes}),r("gravity",{0:o,4:this.sPos,6:this.sAux,8:this.cellCount,11:this.grav,12:this.nodes,15:this.statsBuf}),r("resetMomentum",{15:this.statsBuf}),r("compact",{0:o,1:this.posm,2:this.velu,3:this.info,15:this.statsBuf,19:this.tmpPos,20:this.tmpVel,21:this.tmpInfo}),r("buildLookup",{0:o,1:this.posm,3:this.info,22:this.lookup,23:this.slotBaseBuf}),r("rigid",{1:this.posm,2:this.velu,3:this.info,24:this.wakeBuf})}setMaterial(e,t){this.materials.set([t.b0,t.rho0,t.n,t.gamma,t.uMelt,t.uVap,0,0],e*8),this.device.queue.writeBuffer(this.materialsBuf,e*32,this.materials.buffer,e*32,32)}material(e){let t=e*8,s=this.materials;return{b0:s[t],rho0:s[t+1],n:s[t+2],gamma:s[t+3],uMelt:s[t+4],uVap:s[t+5]}}append(e,t,s){let i=e.length/4;if(this.count+i>this.max)throw new Error("particle capacity exceeded");let r=this.count;return this.device.queue.writeBuffer(this.posm,r*16,e),this.device.queue.writeBuffer(this.velu,r*16,t),this.device.queue.writeBuffer(this.info,r*16,s),this.device.queue.writeBuffer(this.grav,r*16,new Float32Array(i*4)),this.count+=i,this.dirtyGravity=!0,r}put(e,t,s,i){let r=t.length/4;if(e+r>this.max)throw new Error("particle capacity exceeded");this.device.queue.writeBuffer(this.posm,e*16,t),this.device.queue.writeBuffer(this.velu,e*16,s),this.device.queue.writeBuffer(this.info,e*16,i),this.device.queue.writeBuffer(this.grav,e*16,new Float32Array(r*4));let o=new Float32Array(r*4);for(let n=0;n<r;n++)o[n*4]=1;this.device.queue.writeBuffer(this.dens,e*16,o),this.count=Math.max(this.count,e+r),this.dirtyGravity=!0}erase(e,t){this.device.queue.writeBuffer(this.posm,e*16,new Float32Array(t*4)),e+t>=this.count&&(this.count=e),this.dirtyGravity=!0}wake(e,t,s,i,r,o,n,a,l){this.device.queue.writeBuffer(this.wakeBuf,0,new Float32Array([...i,r[0],r[1],r[2],e,o[0],o[1],o[2],t,n[0],n[1],n[2],l,a[0],a[1],a[2],s]));let u=this.device.createCommandEncoder(),d=u.beginComputePass();this.run(d,"rigid",Math.ceil(t/64)),d.end(),this.device.queue.submit([u.finish()]),this.dirtyGravity=!0}clear(){let e=this.device.createCommandEncoder();e.clearBuffer(this.posm),e.clearBuffer(this.velu),e.clearBuffer(this.lookup),e.clearBuffer(this.statsBuf),this.device.queue.submit([e.finish()]),this.count=0,this.maxV0=1,this.minV0=1}setFrameAttractors(e,t,s=[]){let i=272,r=new Uint32Array(this.frames,e*i,4),o=new Float32Array(this.frames,e*i+16,64);r[0]=Math.min(t.length,8),o.fill(0),t.slice(0,8).forEach((n,a)=>o.set([n.pos[0],n.pos[1],n.pos[2],n.radius,n.gm,n.kind,0,0],a*8)),this.attractorSlots[e]=s,this.device.queue.writeBuffer(this.framesBuf,e*i,this.frames,e*i,i)}packFields(e){let t=new Float32Array(this.fieldData),s=new Uint32Array(this.fieldData);t.fill(0);let i=Math.min(e.length,16);for(let r=0;r<i;r++){let o=e[r],n=r*12;t.set([o.pos[0],o.pos[1],o.pos[2],o.radius],n),t.set([o.dir?.[0]??0,o.dir?.[1]??0,o.dir?.[2]??0,o.strength??0],n+4),s[n+8]=o.kind,s[n+9]=o.frame,t[n+10]=o.extra??0,t[n+11]=o.extra2??0}return i}setFields(e){this.nFields=this.packFields(e),this.device.queue.writeBuffer(this.fieldsBuf,0,this.fieldData)}writeParams(e,t,s){let i=new ArrayBuffer(48),r=new Uint32Array(i),o=new Float32Array(i),n=1.05*Math.cbrt(this.maxV0);r[0]=this.count,o[1]=t.dt,o[2]=1/(2*n*1.001),o[3]=ke,o[4]=t.gDial??1,r[5]=Math.min(2048,Math.max(96,Math.round(48*this.maxV0/Math.max(this.minV0,1)))),r[6]=s,o[7]=t.damping??1,o[8]=this.massUnit,r[9]=Math.ceil(this.count/32)*2,o[10]=t.cooling??1,r[11]=Math.ceil(this.count/32),this.device.queue.writeBuffer(e,0,i)}applyImpulses(e){if(!this.count||!e.length)return;let t=this.packFields(e);this.device.queue.writeBuffer(this.impulseBuf,0,this.fieldData),this.writeParams(this.impulseParamsBuf,{dt:0,substeps:1},t);let s=this.device.createCommandEncoder(),i=s.beginComputePass();this.run(i,"impulse",Math.ceil(this.count/64)),i.end(),this.device.queue.submit([s.finish()])}run(e,t,s){s<=0||(e.setPipeline(this.pipelines[t]),e.setBindGroup(0,this.groups.get(t)),e.dispatchWorkgroups(s))}encodeGrid(e,t){e.clearBuffer(this.cellCount);let s=e.beginComputePass(t),i=Math.ceil(this.count/64);return this.run(s,"countKeys",i),this.run(s,"scanCells",262144/256),this.run(s,"scanBlocks",4),this.run(s,"scanTop",1),this.run(s,"addBlocks",4),this.run(s,"addCells",262144/256),this.run(s,"scatter",i),s}step(e,t,s){if(!this.count)return;this.writeParams(this.paramsBuf,t,this.nFields);let i=Math.ceil(this.count/64),r=Math.ceil(this.count/32),o=t.gravityEvery??2;for(let n=0;n<t.substeps;n++){let a=n===0,l=n===t.substeps-1,u=s&&(a||l)?{querySet:s,...a?{beginningOfPassWriteIndex:0}:{},...l?{endOfPassWriteIndex:1}:{}}:void 0,d=this.encodeGrid(e,u?{timestampWrites:u}:void 0);(this.dirtyGravity||this.stepCounter%o===0)&&(this.run(d,"buildGroups",Math.ceil(r/64)),this.run(d,"buildSupers",Math.ceil(Math.ceil(r/8)/64)),this.run(d,"resetMomentum",1),this.run(d,"gravity",i),this.dirtyGravity=!1),this.run(d,"density",i),this.run(d,"force",i),d.end(),this.stepCounter++}}encodeLookup(e){if(!this.count)return;e.clearBuffer(this.lookup),this.writeParams(this.paramsBuf,{dt:0,substeps:1},0);let t=e.beginComputePass();this.run(t,"buildLookup",Math.ceil(this.count/64)),t.end()}setSlotBases(e){this.device.queue.writeBuffer(this.slotBaseBuf,0,e)}compact(){if(!this.count)return;this.writeParams(this.paramsBuf,{dt:0,substeps:1},0);let e=this.device.createCommandEncoder();e.clearBuffer(this.statsBuf,4,4),e.clearBuffer(this.tmpPos,0,this.count*16),e.clearBuffer(this.tmpVel,0,this.count*16),e.clearBuffer(this.tmpInfo,0,this.count*16);let t=e.beginComputePass();this.run(t,"compact",Math.ceil(this.count/64)),t.end(),e.copyBufferToBuffer(this.tmpPos,0,this.posm,0,this.count*16),e.copyBufferToBuffer(this.tmpVel,0,this.velu,0,this.count*16),e.copyBufferToBuffer(this.tmpInfo,0,this.info,0,this.count*16),this.device.queue.submit([e.finish()]),this.dirtyGravity=!0}readStats(){let e=this.statsRing.find(r=>!r.busy);if(!e)return Promise.resolve(null);e.busy=!0;let t=this.device.createCommandEncoder();t.copyBufferToBuffer(this.statsBuf,0,e.buf,0,280*4),t.clearBuffer(this.statsBuf,0,12),t.clearBuffer(this.statsBuf,96),this.device.queue.submit([t.finish()]);let s=this.massUnit,i=this.attractorSlots.map(r=>r.slice());return e.buf.mapAsync(GPUMapMode.READ).then(()=>{let r=new Uint32Array(e.buf.getMappedRange().slice(0));e.buf.unmap(),e.busy=!1;let o=new Int32Array(r.buffer),n={maxSignalSpeed:r[0],annihilatedUnits:r[2]*s,absorbed:[]};for(let a=0;a<4;a++)for(let l=0;l<8;l++){let u=24+(a*8+l)*8;if(!r[u])continue;let d=r[u];n.absorbed.push({frame:a,slot:i[a]?.[l]??-1,mass:d*s,momentum:[o[u+1]*100*s,o[u+2]*100*s,o[u+3]*100*s],direction:[o[u+4]/d,o[u+5]/d,o[u+6]/d]})}return n},()=>(e.busy=!1,null))}async readParticles(){let e=this.count,t=Math.max(16,e*16),s=this.device.createBuffer({size:t*3,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),i=this.device.createCommandEncoder();i.copyBufferToBuffer(this.posm,0,s,0,t),i.copyBufferToBuffer(this.velu,0,s,t,t),i.copyBufferToBuffer(this.info,0,s,t*2,t),this.device.queue.submit([i.finish()]),await s.mapAsync(GPUMapMode.READ);let r=s.getMappedRange().slice(0);return s.destroy(),{count:e,posm:new Float32Array(r,0,e*4),velu:new Float32Array(r,t,e*4),info:new Uint32Array(r,t*2,e*4)}}writeRange(e,t,s,i){t&&this.device.queue.writeBuffer(this.posm,e*16,t),s&&this.device.queue.writeBuffer(this.velu,e*16,s),i&&this.device.queue.writeBuffer(this.info,e*16,i),this.dirtyGravity=!0}destroy(){for(let e of Object.values(this))e instanceof GPUBuffer&&e.destroy();for(let e of this.statsRing)e.buf.destroy()}};function Xi(c,e,t,s=1){let i=t*Math.cbrt(s),r=ke*e*e/i**4,o=e/i**3;return[0,1].map(n=>{let a=c.materials[n];return{b0:c.b0[n]*r,rho0:c.rho0[n]*o,n:a.n,gamma:a.gamma,uMelt:a.uMelt,uVap:a.uVap}})}function Qi(c,e,t){let s=e.count,i=t.volume??1,r=e.v0*t.radius**3*i,o=t.mass/(t.radius**3*i),[n,a]=Xi(e,t.mass,t.radius,i);c.setMaterial(t.slot*2,n),c.setMaterial(t.slot*2+1,a);let l=new Float32Array(s*4),u=new Float32Array(s*4),d=new Uint32Array(s*4),h=new Float32Array(d.buffer),{pos:p,vel:v,rotation:g,spin:f}=t,m=t.heat??0,y=0;for(let B=0;B<s;B++)y+=e.rho0[e.layer[B]];let w=t.mass/(y*o*r);for(let B=0;B<s;B++){let k=e.layer[B],M=[e.pos[B*3]*t.radius,e.pos[B*3+1]*t.radius,e.pos[B*3+2]*t.radius],S=$(g,M),C=e.rho0[k]*o*r*w;l[B*4]=p[0]+S[0],l[B*4+1]=p[1]+S[1],l[B*4+2]=p[2]+S[2],l[B*4+3]=C,u[B*4]=v[0]+f[1]*S[2]-f[2]*S[1],u[B*4+1]=v[1]+f[2]*S[0]-f[0]*S[2],u[B*4+2]=v[2]+f[0]*S[1]-f[1]*S[0],u[B*4+3]=m,d[B*4]=t.slot*2+k|t.slot<<8|t.frame<<16|k<<20,d[B*4+1]=B,h[B*4+2]=r,d[B*4+3]=t.source}let b=t.start;return b===void 0?b=c.append(l,u,d):c.put(b,l,u,d),{start:b,count:s,v0:r,info:d}}var zn=24e3,Ie=(c,e)=>e.map(t=>({key:`${c}-${t}`,composition:c,count:t})),Cu=[...Ie("rocky",[28e3,16e3,9e3,5e3,3e3,1600]),...Ie("dense",[9e3,4e3,1600]),...Ie("silicate",[12e3,6e3,3e3,1600]),...Ie("icy",[12e3,6e3,3e3,1600]),...Ie("gas",[24e3,12e3,5e3]),...Ie("icegiant",[16e3,8e3,3e3]),...Ie("iron",[9e3,3e3,1600]),...Ie("rock",[16e3,6e3,3e3,1600]),...Ie("ice",[9e3,3e3,1600]),...Ie("lava",[9e3,3e3])];function Zi(c,e,t){let s,i=1/0;for(let[r,o]of c){if(o.composition!==e)continue;let n=Math.abs(Math.log(o.count/t));n<i&&(i=n,s=[r,o])}if(!s)throw new Error(`no template for ${e}`);return s}async function So(){let[c,e]=await Promise.all([fetch("assets/templates.json").then(s=>s.json()),fetch("assets/templates.bin").then(s=>s.arrayBuffer())]),t=new Map;for(let s of c){let i=new Int16Array(e,s.offset,s.count*3),r=new Float32Array(s.count*3);for(let a=0;a<r.length;a++)r[a]=i[a]/zn;let o=new Uint8Array(e.slice(s.offset+s.count*6,s.offset+s.count*7)),n=ct[s.composition];t.set(s.key,{composition:s.composition,count:s.count,pos:r,layer:o,v0:s.v0,b0:s.b0,rho0:s.rho0,materials:[Oe[n.core],Oe[n.mantle]],spacing:s.spacing})}return t}var tt=131072,Ao=597237e19;function Cn(c,e,t){let s=new Float64Array(64),i=0;for(let o of e){let n=Math.hypot(c[o*4]-t[0],c[o*4+1]-t[1],c[o*4+2]-t[2]),a=Math.min(63,Math.max(0,Math.floor(4*Math.log2(n/1e5))));s[a]+=c[o*4+3],i+=c[o*4+3]}let r=0;for(let o=0;o<64;o++)if(r+=s[o],r>=.75*i)return 1e5*2**((o+1)/4);return 0}function Vn(c){let e=c.def.composition;return e==="gas"?24e3:e==="icegiant"?16e3:c.mass>.5*Ao?28e3:c.mass>.05*Ao?16e3:c.mass>1e22?9e3:6e3}var Js=class{constructor(e,t,s,i){this.device=e;this.library=t;this.renderer=s;if(this.sim=new Zs(e,tt),s.attach(this.sim),i){this.querySet=e.createQuerySet({type:"timestamp",count:2}),this.queryResolve=e.createBuffer({size:16,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});for(let r=0;r<4;r++)this.queryReads.push({buf:e.createBuffer({size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),busy:!1,steps:0})}}device;library;renderer;sim;clusters=[];frozen=new Map;free=[[0,tt]];slots=new Array(64).fill(!1);groups=new Array(64).fill(!1);pieces=new Set;owner=new Int32Array(tt);colours=0;bindings=new Map;infoCache=new Uint32Array(tt*4);dustData=new Float32Array(tt*8);view={pieces:[],poses:new Float32Array(lt*Ye),live:!1,particlesOnly:!1};vsig=2e4;budget=3;nsPerStep=0;querySet=null;queryResolve;queryReads=[];pendingQuery=null;staging=[];frameCounter=0;generation=0;analysisAt=0;absorbed=[];annihilated=0;lastSnap=null;keep=new Set;onChange=()=>{};async init(e){await this.sim.init();let t=0;for(let[s,i]of this.library)this.bindings.set(s,qr(i)),e?.(++t/this.library.size),t%4===0&&await new Promise(r=>setTimeout(r,0))}get busy(){return this.clusters.length>0}get dotCount(){let e=this.lastSnap,t=0;for(let s of this.view.pieces){if(!e||s.start+s.count>e.count){t+=s.count;continue}for(let i=s.start;i<s.start+s.count;i++)e.posm[i*4+3]>0&&t++}return t}get liveCount(){let e=0;for(let t of this.clusters)for(let s of t.pieces)e+=s.count;return e}get particleCount(){let e=0;for(let t of this.pieces)e+=t.count;return e}clusterOf(e){return this.clusters.find(t=>t.members.includes(e))}isFrozen(e){return this.frozen.has(e)}alloc(e){for(let t=0;t<this.free.length;t++){let[s,i]=this.free[t];if(i-s>=e)return i-s===e?this.free.splice(t,1):this.free[t]=[s+e,i],s}return null}dealloc(e,t){this.free.push([e,e+t]),this.free.sort((s,i)=>s[0]-i[0]);for(let s=0;s<this.free.length-1;s++)this.free[s][1]===this.free[s+1][0]&&(this.free[s][1]=this.free[s+1][1],this.free.splice(s+1,1),s--)}updateVolumes(){let e=0,t=1/0,s=1/0;for(let i of this.pieces){let r=i.template.v0*i.radius**3;e=Math.max(e,r),t=Math.min(t,r),s=Math.min(s,i.mass/i.count)}e>0&&(this.sim.maxV0=e,this.sim.minV0=t,this.pieces.size===1&&(this.sim.massUnit=s/8))}addPiece(e,t,s){let[i,r]=Zi(this.library,t.def.composition,s),o=this.alloc(r.count);o===null&&this.reclaim(r.count)&&(o=this.alloc(r.count));let n=this.slots.indexOf(!1);if(o===null||n<0)return o!==null&&this.dealloc(o,r.count),!1;this.slots[n]=!0;let a=t.def.appearance.flattening??0,l=r;if(a>0){let f=r.pos.slice();for(let m=2;m<f.length;m+=3)f[m]*=1-a;l={...r,pos:f}}let u=x(t.pos,e.pos),d=Qi(this.sim,l,{mass:t.mass,radius:t.radius,pos:u,vel:x(t.vel,e.vel),rotation:t.orientation,spin:t.omega,volume:1-a,slot:n,frame:e.frame,source:t.uid,start:o}),h=this.bindings.get(i),p=ye({...t.def,id:`matter-${t.uid}`},`matter-${t.uid}-${n}`);p.orientation=it(),p.matter=!0,p.ringPole=$(t.orientation,[0,0,1]);let v={key:i,template:r,binding:h,def:t.def,uid:t.uid,colour:this.colours++,slot:n,start:o,count:r.count,radius:t.radius,mass:t.mass,flattening:a,proxy:p,damage:0},g=new Float32Array(r.count*4);for(let f=0;f<r.count;f++)g[f*4]=l.pos[f*3],g[f*4+1]=l.pos[f*3+1],g[f*4+2]=l.pos[f*3+2],g[f*4+3]=h.surface[f]+(r.layer[f]===0?2:0);return this.pieces.add(v),e.pieces.add(v),this.owner.fill(t.uid,o,o+r.count),this.infoCache.set(d.info,o*4),this.renderer.register(v,g,t.orientation),this.view.pieces.push(v),this.updateVolumes(),t.matter=!0,!0}newCluster(e){let t=-1;for(let n=0;n<4;n++)if(!this.clusters.some(a=>a.frame===n)){t=n;break}if(t<0)return null;let s=0,i=[0,0,0],r=[0,0,0];for(let n of e)s+=n.mass,i=R(i,n.pos,n.mass),r=R(r,n.vel,n.mass);let o={frame:t,pos:P(i,1/s),vel:P(r,1/s),mass:0,members:[],pieces:new Set,quiet:0,spread:0};return this.clusters.push(o),o}rebase(e,t,s){e.pos=z(e.pos,t),e.vel=z(e.vel,s),this.sim.applyImpulses([{kind:te.rebase,frame:e.frame,pos:t,radius:0,dir:s}])}engage(e,t,s){let i=e.map(u=>this.clusterOf(u)).find(u=>u!==void 0)??null,r=e.filter(u=>this.clusterOf(u)!==i||!i);if(!r.length)return i;let o=!i;if(i||(i=this.newCluster(r)),!i)return null;let a=[...i.members,...r].reduce((u,d)=>d.mass>u.mass?d:u),l=Vn(a);r.some(u=>u!==a&&u.mass>a.mass*.45)&&(l=Math.min(l,16e3));for(let u of r){let d=this.clusterOf(u);if(d&&d!==i){this.join(i,d);continue}if(!o||i.members.length){let v=i.mass+u.mass;v>0&&this.rebase(i,P(x(u.pos,i.pos),u.mass/v),P(x(u.vel,i.vel),u.mass/v))}let h=u===a?l:O(Math.round(l*u.mass/a.mass*1.15),1600,l),p;this.frozen.has(u)?p=this.wake(i,u):p=this.addPiece(i,u,h),p&&(i.members.push(u),i.mass+=u.mass)}if(i.quiet=0,this.vsig=Math.max(this.vsig,this.estimateSpeed(i)),this.sim.dirtyGravity=!0,!i.members.length)return this.clusters.splice(this.clusters.indexOf(i),1),null;for(let u of i.members)this.offsets.set(u,{pos:x(u.pos,i.pos),vel:x(u.vel,i.vel),time:this.lastTime});return this.setAttractors(t,s),this.generation++,this.onChange(),i}estimateSpeed(e){let t=0;for(let i of e.members)for(let r of e.members)t=Math.max(t,A(x(i.vel,r.vel)));let s=0;for(let i of e.members)s=Math.max(s,Math.sqrt(2*ke*i.mass/i.radius));return 1.3*t+1.6*Math.max(s,9e3)}join(e,t){let s=e.mass+t.mass,i=P(x(t.pos,e.pos),t.mass/s),r=P(x(t.vel,e.vel),t.mass/s);this.rebase(e,i,r),this.sim.applyImpulses([{kind:te.join,frame:t.frame,pos:x(e.pos,t.pos),radius:0,dir:x(e.vel,t.vel),extra:e.frame}]);for(let o of t.pieces){e.pieces.add(o);for(let n=o.start;n<o.start+o.count;n++)this.infoCache[n*4]=this.infoCache[n*4]&-196609|e.frame<<16}e.members.push(...t.members),e.mass=s,this.clusters.splice(this.clusters.indexOf(t),1)}wake(e,t){let s=this.frozen.get(t),i=Te(t.orientation,Ae(s.q0)),r=x(t.pos,e.pos),o=x(t.vel,e.vel);for(let n of s.pieces){this.sim.wake(n.start,n.count,s.group,i,s.pivot,r,o,t.omega,e.frame),e.pieces.add(n);for(let a=n.start;a<n.start+n.count;a++){let l=this.infoCache[a*4];if(!(this.owner[a]!==t.uid||!(l&16777216)))if(l&we){let[u,d]=this.dustState(a,this.lastTime-s.at,ke*t.mass),h=new Float32Array([r[0]+u[0],r[1]+u[1],r[2]+u[2]]);this.device.queue.writeBuffer(this.sim.posm,a*16,h);let p=new Float32Array([o[0]+d[0],o[1]+d[1],o[2]+d[2]]);this.device.queue.writeBuffer(this.sim.velu,a*16,p),this.device.queue.writeBuffer(this.sim.info,a*16,new Uint32Array([l&~(we|16777216|4261412864|196608)|e.frame<<16])),this.infoCache[a*4]=l&~(we|16777216|4261412864|196608)|e.frame<<16}else this.infoCache[a*4]=l&16580607|e.frame<<16}}return this.groups[s.group]=!1,this.frozen.delete(t),!0}dustState(e,t,s){let i=this.dustData,r=[i[e*8],i[e*8+1],i[e*8+2]],o=[i[e*8+4],i[e*8+5],i[e*8+6]],n=i[e*8+3],a=i[e*8+7];if(n<0)return[R(r,o,t),o];let l=A(r),u=Math.sqrt(s/(l*l*l)),d=(a+u*t)%(2*Math.PI),h=d+n*Math.sin(d);for(let f=0;f<12;f++)h-=(h-n*Math.sin(h)-d)/(1-n*Math.cos(h));let p=z(P(r,Math.cos(h)-n),P(o,Math.sin(h))),v=u/(1-n*Math.cos(h)),g=z(P(r,-Math.sin(h)*v),P(o,Math.cos(h)*v));return[p,g]}lastTime=0;get stepSize(){return .3*(1.05*Math.cbrt(Math.max(this.sim.minV0,this.sim.maxV0*.2)))/Math.max(this.vsig,4e3)}get spanPerFrame(){return this.busy?this.stepSize*this.budget:1/0}setFields(e){this.sim.setFields(e)}plan(e){if(!this.busy||e<=0)return{steps:0,dt:0,span:Math.max(0,e)};let t=this.stepSize,s=Math.ceil(e/t-.001);return s>this.budget?{steps:this.budget,dt:t,span:this.budget*t}:(s=Math.max(1,s),{steps:s,dt:e/s,span:e})}setAttractors(e,t){let s=new Set;for(let i of this.clusters)for(let r of i.members)s.add(r);for(let i of this.clusters){let r=[];for(let o of e.bodies){if(s.has(o)||o.mass<1e19||o.hidden)continue;let n=x(o.pos,i.pos),a=A(n),l=ke*o.mass*t,u=o.def.kind==="blackhole"?1:0;r.push({a:{pos:n,radius:o.radius,gm:l,kind:u},w:l/a**3,uid:o.uid})}for(let o of this.clusters){if(o===i)continue;let n=x(o.pos,i.pos);r.push({a:{pos:n,radius:1,gm:ke*o.mass*t,kind:2},w:ke*o.mass/A(n)**3,uid:-1})}r.sort((o,n)=>n.w-o.w),this.sim.setFrameAttractors(i.frame,r.slice(0,8).map(o=>o.a),r.slice(0,8).map(o=>o.uid))}}step(e,t,s,i,r){if(!s||!this.busy)return;this.setAttractors(t,r);for(let n of this.clusters)n.quiet+=s*i;let o=this.querySet?this.queryReads.find(n=>!n.busy):void 0;this.sim.step(e,{dt:i,substeps:s,gDial:r,cooling:1,gravityEvery:2},o?this.querySet:void 0),o&&(o.busy=!0,o.steps=s,e.resolveQuerySet(this.querySet,0,2,this.queryResolve,0),e.copyBufferToBuffer(this.queryResolve,0,o.buf,0,16),this.pendingQuery=o)}afterSubmit(e,t){this.lastTime=t,this.frameCounter++;let s=this.pendingQuery;if(this.pendingQuery=null,s&&s.buf.mapAsync(GPUMapMode.READ).then(()=>{let r=new BigUint64Array(s.buf.getMappedRange()),o=Number(r[1]-r[0])/s.steps;if(s.buf.unmap(),s.busy=!1,o>0&&o<1e9){this.nsPerStep=this.nsPerStep?this.nsPerStep*.9+o*.1:o;let n=O(Math.floor(85e5/this.nsPerStep),1,12);n!==this.budget&&this.frameCounter%10===0&&(this.budget+=Math.sign(n-this.budget))}},()=>s.busy=!1),!this.busy)return;let i=this.generation;this.sim.readStats().then(r=>{r&&i===this.generation&&this.applyStats(r)}),this.frameCounter%12===0&&this.snapshot(e,t)}applyStats(e){this.annihilated+=e.annihilatedUnits,e.maxSignalSpeed>0&&(this.vsig=Math.max(e.maxSignalSpeed,this.vsig*.97));for(let t of e.absorbed){if(t.slot<=0)continue;let s=this.clusters.find(i=>i.frame===t.frame)?.vel??[0,0,0];this.absorbed.push({uid:t.slot,mass:t.mass,momentum:R(t.momentum,s,t.mass)})}}async snapshot(e,t){let s=this.staging.find(u=>!u.busy)??(this.staging.length<2?this.addStaging():void 0);if(!s)return;s.busy=!0;let i=this.sim.count,r=tt*16,o=this.device.createCommandEncoder();o.copyBufferToBuffer(this.sim.posm,0,s.buf,0,i*16),o.copyBufferToBuffer(this.sim.velu,0,s.buf,r,i*16),o.copyBufferToBuffer(this.sim.info,0,s.buf,r*2,i*16),this.device.queue.submit([o.finish()]);let n=this.generation;try{await s.buf.mapAsync(GPUMapMode.READ)}catch{s.busy=!1;return}let a=s.buf.getMappedRange(),l={count:i,posm:new Float32Array(a.slice(0,i*16)),velu:new Float32Array(a.slice(r,r+i*16)),info:new Uint32Array(a.slice(r*2,r*2+i*16)),time:t};s.buf.unmap(),s.busy=!1,n===this.generation&&this.follow(e,l)}addStaging(){let e={buf:this.device.createBuffer({size:tt*48,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),busy:!1};return this.staging.push(e),e}follow(e,t){this.lastSnap=t;for(let s of[...this.clusters]){let i=this.indices(s,t);if(!i.length){s.members.length||this.dissolve(e,s);continue}let r=0,o=0,n=0,a=0,l=0,u=0,d=0,h=t.posm,p=t.velu,v=60*Math.max(...[...s.pieces].map(m=>m.radius));for(let m of i){let y=h[m*4+3],w=h[m*4],b=h[m*4+1],B=h[m*4+2];w*w+b*b+B*B>v*v||(r+=y,o+=w*y,n+=b*y,a+=B*y,l+=p[m*4]*y,u+=p[m*4+1]*y,d+=p[m*4+2]*y)}if(r<=0)continue;let g=[o/r,n/r,a/r],f=[l/r,u/r,d/r];s.mass=r,s.spread=Cn(h,i,g),(A(g)>2e5||A(f)>5)&&this.rebase(s,g,f);for(let m of s.members){let y=i.filter(M=>this.owner[M]===m.uid);if(!y.length)continue;let w=null,b=[0,0,0],B=[0,0,0],k=0;for(let M=0;M<3;M++){k=0;let S=0,C=0,E=0,q=0,D=0,I=0,T=m.radius*(M===1?2.2:1.5);for(let N of y){let K=h[N*4],H=h[N*4+1],se=h[N*4+2];if(w&&(K-w[0])**2+(H-w[1])**2+(se-w[2])**2>T*T)continue;let re=h[N*4+3];k+=re,S+=K*re,C+=H*re,E+=se*re,q+=p[N*4]*re,D+=p[N*4+1]*re,I+=p[N*4+2]*re}if(b=[S,C,E],B=[q,D,I],k<=0)break;w=P(b,1/k)}!w||k<=0||this.offsets.set(m,{pos:x(w,g),vel:x(P(B,1/k),f),time:t.time})}this.measureDamage(s,t)}if(t.time-this.analysisAt>600||t.time<this.analysisAt){this.analysisAt=t.time;for(let s of[...this.clusters])s.quiet>9e3&&this.tryFreeze(e,s,t,!1)}}offsets=new Map;indices(e,t){let s=[];for(let i of e.pieces)for(let r=i.start;r<Math.min(i.start+i.count,t.count);r++){let o=t.info[r*4];t.posm[r*4+3]>0&&!(o&16777216)&&(o>>16&3)===e.frame&&s.push(r)}return s}measureDamage(e,t){for(let s of e.pieces){let i=0,r=0,o=0,n=0,a=Math.min(s.start+s.count,t.count);for(let d=s.start;d<a;d++)t.posm[d*4+3]<=0||(i+=t.posm[d*4],r+=t.posm[d*4+1],o+=t.posm[d*4+2],n++);if(!n)continue;i/=n,r/=n,o/=n;let l=0,u=0;for(let d=s.start;d<a;d+=3){if(!s.binding.surface[d-s.start])continue;u++;let h=Math.hypot(t.posm[d*4]-i,t.posm[d*4+1]-r,t.posm[d*4+2]-o),p=(d-s.start)*3,v=Math.hypot(s.template.pos[p],s.template.pos[p+1],s.template.pos[p+2]*(1-s.flattening))*s.radius;Math.abs(h-v)>.07*s.radius&&l++}s.damage=Math.max(s.damage,u?O(l/u*2.2,0,1):0),s.proxy.hurt=s.damage}for(let s of e.members)for(let i of e.pieces)i.uid===s.uid&&(s.hurt=Math.max(s.hurt,i.damage))}placeMembers(e){for(let t of this.clusters)for(let s of t.members){let i=this.offsets.get(s);if(i){let r=O(e-i.time,0,600);s.pos=z(t.pos,R(i.pos,i.vel,r)),s.vel=z(t.vel,i.vel)}}}tryFreeze(e,t,s,i){let r=this.indices(t,s);if(r.length<8)return this.dissolve(e,t),!0;let o=s.posm,n=s.velu,a=0;for(let k of t.pieces)a=Math.max(a,k.template.spacing*k.radius);let u=Ji(o,r,a*1.35).map(k=>this.describe(k,s));u.sort((k,M)=>M.mass-k.mass);let d=u[0],h=u.reduce((k,M)=>k+M.mass,0);if(!i&&d.restless>(t.quiet>36e3?420:150))return!1;let p=u.filter((k,M)=>M===0||k.mass>h*.006&&k.members.length>40),v=u.filter(k=>!p.includes(k));for(let k=1;k<p.length;k++){let M=p[k],S=x(M.com,d.com),C=x(M.vel,d.vel),E=A(S);if(!i&&E<5*d.radius&&L(S,C)<0&&Rn(S,C,ke*(d.mass+M.mass))<1.3*(d.radius+M.radius))return!1}let g=new Set,f=[];for(let k of p){let M=null,S=0;for(let E of t.members){if(g.has(E))continue;let q=0;for(let D of k.members)this.owner[D]===E.uid&&(q+=o[D*4+3]);q>S&&(S=q,M=E)}let C=this.originOf(t,this.majority(k.members));(!M||S<k.mass*.25)&&(M=ye(Go(C.def,k.mass,k.radius),`fragment-${C.def.id}`),M.fragment=!0,M.orientation=C.orientation,e.add(M)),g.add(M),f.push({stat:k,body:M})}let m=f[0].body,y=this.infoCache,w=0;for(let k of f){let{stat:M,body:S}=k;if(this.untouched(S,M.members)){S.pos=z(t.pos,M.com),S.vel=z(t.vel,M.vel),S.omega=M.omega,S.spinRate=A(M.omega),S.matter=!1;for(let q of[...t.pieces])q.uid===S.uid&&this.releasePiece(q);continue}let C=this.groups.indexOf(!1,1);if(C<0)break;this.groups[C]=!0,S.mass=M.mass,S.radius=M.radius,S.pos=z(t.pos,M.com),S.vel=z(t.vel,M.vel),S.omega=M.omega,S.spinRate=A(M.omega),S.matter=!0;let E={group:C,pivot:M.com,q0:S.orientation,at:s.time,pieces:new Set,dust:!1};for(let q of M.members)y[q*4]=y[q*4]&~(4261412864|we|196608)|16777216|C<<25|t.frame<<16,this.owner[q]=S.uid,E.pieces.add(this.pieceAt(q));this.frozen.set(S,E)}let b=this.frozen.get(m);if(!b&&v.length){let k=this.groups.indexOf(!1,1);this.groups[k]=!0,b={group:k,pivot:d.com,q0:m.orientation,at:s.time,pieces:new Set,dust:!1},this.frozen.set(m,b)}let B=ke*d.mass;for(let k of v){if(!b)break;for(let M of k.members){let S=[o[M*4]-d.com[0],o[M*4+1]-d.com[1],o[M*4+2]-d.com[2]],C=[n[M*4]-d.vel[0],n[M*4+1]-d.vel[1],n[M*4+2]-d.vel[2]],E=En(S,C,B);this.owner[M]=m.uid,E?this.dustData.set([...E.Pa,E.e,...E.Qb,E.M0],M*8):this.dustData.set([S[0],S[1],S[2],-1,C[0],C[1],C[2],0],M*8),this.renderer.writeDust(M,this.dustData.subarray(M*8,M*8+8)),y[M*4]=y[M*4]&33357823|16777216|we|b.group<<25|t.frame<<16,b.pieces.add(this.pieceAt(M)),b.dust=!0,E&&(w+=o[M*4+3])}}m.mass+=w;for(let k of t.pieces)this.device.queue.writeBuffer(this.sim.info,k.start*16,y.subarray(k.start*4,(k.start+k.count)*4));for(let k of t.members)this.offsets.delete(k),g.has(k)||(this.frozen.delete(k),k.matter=!1,e.remove(k));return this.clusters.splice(this.clusters.indexOf(t),1),this.generation++,this.onChange(),!0}untouched(e,t){let s=[...this.pieces].filter(o=>o.uid===e.uid);if(s.length!==1||s[0].damage>.03||s[0].skinned===!1)return!1;let i=s[0],r=0;for(let o of t)o>=i.start&&o<i.start+i.count&&r++;return r>i.count*.99&&t.length<i.count*1.01}pieceAt(e){for(let t of this.pieces)if(e>=t.start&&e<t.start+t.count)return t}majority(e){let t=new Map;for(let r=0;r<e.length;r+=4){let o=this.owner[e[r]];t.set(o,(t.get(o)??0)+1)}let s=0,i=0;for(let[r,o]of t)o>i&&(i=o,s=r);return s}describe(e,t){let s=t.posm,i=t.velu,r=0,o=0,n=0,a=0,l=0,u=0,d=0;for(let M of e){let S=M*4,C=s[S+3];r+=C,o+=s[S]*C,n+=s[S+1]*C,a+=s[S+2]*C,l+=i[S]*C,u+=i[S+1]*C,d+=i[S+2]*C}let h=[o/r,n/r,a/r],p=[l/r,u/r,d/r],v=0,g=0,f=0,m=[0,0,0,0,0,0],y=new Float64Array(e.length),w=0;for(let M of e){let S=M*4,C=s[S+3],E=s[S]-h[0],q=s[S+1]-h[1],D=s[S+2]-h[2],I=i[S]-p[0],T=i[S+1]-p[1],N=i[S+2]-p[2];v+=(q*N-D*T)*C,g+=(D*I-E*N)*C,f+=(E*T-q*I)*C,m[0]+=C*(q*q+D*D),m[1]+=C*(E*E+D*D),m[2]+=C*(E*E+q*q),m[3]-=C*E*q,m[4]-=C*E*D,m[5]-=C*q*D,y[w++]=Math.sqrt(E*E+q*q+D*D)}let b=Tn(m,[v,g,f]),B=0;for(let M of e){let S=M*4,C=s[S]-h[0],E=s[S+1]-h[1],q=s[S+2]-h[2],D=i[S]-p[0]-(b[1]*q-b[2]*E),I=i[S+1]-p[1]-(b[2]*C-b[0]*q),T=i[S+2]-p[2]-(b[0]*E-b[1]*C);B+=D*D+I*I+T*T}y.sort();let k=y[Math.floor(y.length*.9)]*1.06;return{members:e,mass:r,com:h,vel:p,omega:b,radius:k,restless:Math.sqrt(B/e.length)}}dissolve(e,t){for(let i of t.members)e.remove(i),this.offsets.delete(i);let s=[...t.pieces];this.clusters.splice(this.clusters.indexOf(t),1);for(let i of s)[...this.frozen.values()].some(r=>r.pieces.has(i))||this.releasePiece(i);this.generation++,this.onChange()}calm(e,t){return this.snapshot(e,t).then(()=>{})}reclaim(e){let t=[...this.frozen.keys()].filter(i=>!this.keep.has(i)&&i.radius<6e5).sort((i,r)=>i.mass-r.mass),s=0;for(let i of t){let r=this.free.reduce((o,[n,a])=>o+a-n,0);if(this.forget(i),i.alive=!1,i.hidden=!0,s+=this.free.reduce((o,[n,a])=>o+a-n,0)-r,s>=e*1.2)break}return s>0}originOf(e,t){let s=e.members.find(r=>r.uid===t);return s||{def:([...e.pieces].find(r=>r.uid===t)??[...e.pieces][0]).def,orientation:it()}}async fresh(){return{...await this.sim.readParticles(),time:this.lastTime}}disturb(e,t=12e3){e.quiet=0,this.vsig=Math.max(this.vsig,t)}piecesOf(e){let t=[];for(let s of this.pieces)for(let i=s.start;i<s.start+s.count;i+=41)if(this.owner[i]===e.uid){t.push(s);break}return t}blast(e,t,s=3e4){this.sim.applyImpulses(t.map(i=>({...i,pos:x(i.pos,e.pos),frame:e.frame}))),this.disturb(e,s),this.sim.dirtyGravity=!0}writeInfo(e){this.device.queue.writeBuffer(this.sim.info,e.start*16,this.infoCache.subarray(e.start*4,(e.start+e.count)*4))}freezeClump(e,t,s,i){let r=this.groups.indexOf(!1,1);if(r<0)return!1;this.groups[r]=!0;let o=this.describe(s,i);t.mass=o.mass,t.radius=o.radius,t.pos=z(e.pos,o.com),t.vel=z(e.vel,o.vel),t.omega=o.omega,t.spinRate=A(o.omega),t.matter=!0;let n={group:r,pivot:o.com,q0:t.orientation,at:i.time,pieces:new Set,dust:!1};for(let a of s){this.infoCache[a*4]=this.infoCache[a*4]&~(4261412864|we|196608)|16777216|r<<25|e.frame<<16,this.owner[a]=t.uid;let l=this.pieceAt(a);l&&n.pieces.add(l)}for(let a of n.pieces)this.writeInfo(a);return this.frozen.set(t,n),!0}massOf(e,t){let s=0;for(let i of e)s+=t.posm[i*4+3];return s}spacingOf(e){let t=0;for(let s of e.pieces)t=Math.max(t,s.template.spacing*s.radius);return t}async detach(e,t){let s=this.clusterOf(t);if(!s)return!0;let i=this.generation,r=await this.fresh();if(i!==this.generation||!t.alive||!s.members.includes(t))return!1;let n=this.indices(s,r).filter(u=>this.owner[u]===t.uid);if(n.length<8)return!1;let a=Ji(r.posm,n,this.spacingOf(s)*1.5);a.sort((u,d)=>this.massOf(d,r)-this.massOf(u,r));let l=a[0];if(this.untouched(t,l)){let u=this.describe(l,r);t.pos=z(s.pos,u.com),t.vel=z(s.vel,u.vel),t.omega=u.omega,t.spinRate=A(u.omega),t.matter=!1;for(let d of[...s.pieces])d.uid===t.uid&&this.releasePiece(d)}else if(!this.freezeClump(s,t,l,r))return!1;return s.members.splice(s.members.indexOf(t),1),this.offsets.delete(t),s.mass=Math.max(0,s.mass-t.mass),!s.members.length&&!this.indices(s,r).some(u=>!(this.infoCache[u*4]&16777216))&&this.dissolve(e,s),this.generation++,this.onChange(),!0}probe(e,t,s,i){let r=this.lastSnap;if(!r)return null;let o=null,n=1/0;for(let a of this.clusters){let l=i(a),u=P(x(e,l.at),1/l.scale),d=this.spacingOf(a),h=this.indices(a,r);for(let p=0;p<h.length;p+=2){let v=h[p],g=r.posm[v*4]-u[0],f=r.posm[v*4+1]-u[1],m=r.posm[v*4+2]-u[2],y=g*t[0]+f*t[1]+m*t[2];if(y<=0||y>=n)continue;let w=Math.max(d*1.2,y*s);g*g+f*f+m*m-y*y>w*w||(n=y,o=z(a.pos,[r.posm[v*4],r.posm[v*4+1],r.posm[v*4+2]]))}}return o}async grabAt(e,t,s,i,r){let o=await this.fresh(),n=null,a=1/0;for(let m of this.clusters){let y=r(m),w=P(x(t,y.at),1/y.scale),b=this.spacingOf(m);for(let B of this.indices(m,o)){let k=o.posm[B*4]-w[0],M=o.posm[B*4+1]-w[1],S=o.posm[B*4+2]-w[2],C=k*s[0]+M*s[1]+S*s[2];if(C<=0||C>=a)continue;let E=Math.max(b*.8,C*i);k*k+M*M+S*S-C*C>E*E||(a=C,n={c:m,i:B})}}if(!n)return null;let{c:l}=n,u=this.indices(l,o),d=Ji(o.posm,u,this.spacingOf(l)*1.35).find(m=>m.includes(n.i));if(!d||d.length<12)return null;let h=this.majority(d),p=l.members.find(m=>m.uid===h);if(p&&d.length>.5*u.filter(m=>this.owner[m]===h).length)return await this.detach(e,p)?p:null;let v=this.originOf(l,h),g=this.describe(d,o),f=ye(Go(v.def,g.mass,g.radius),`fragment-${v.def.id}`);return f.fragment=!0,f.orientation=v.orientation,f.drawn=f.radius,this.freezeClump(l,f,d,o)?(e.add(f),l.mass=Math.max(0,l.mass-g.mass),this.generation++,this.onChange(),f):null}setPieceMaterials(e){let t=Xi(e.template,e.mass,e.radius,1-e.flattening),s=e.composition?[ct[e.composition].core,ct[e.composition].mantle]:null;t.forEach((i,r)=>{if(s){let o=Oe[s[r]];i.gamma=o.gamma,i.uMelt=o.uMelt,i.uVap=o.uVap}this.sim.setMaterial(e.slot*2+r,i)})}async scaleBody(e,t,s,i){if(this.clusterOf(t)&&!await this.detach(e,t))return!1;let r=this.frozen.get(t);if(!r)return!1;let o=await this.fresh();if(this.frozen.get(t)!==r)return!1;let n=s/t.mass,a=i/t.radius;for(let l of r.pieces){let u=Math.min(l.count,o.count-l.start),d=o.posm.slice(l.start*4,(l.start+u)*4),h=this.infoCache.slice(l.start*4,(l.start+u)*4),p=new Float32Array(h.buffer),v=0,g=0;for(let f=0;f<u;f++){let m=l.start+f;if(!(d[f*4+3]<=0)&&(g++,this.owner[m]===t.uid)){if(v++,d[f*4+3]*=n,h[f*4]&we){for(let y of[0,1,2,4,5,6])this.dustData[m*8+y]*=a;this.renderer.writeDust(m,this.dustData.subarray(m*8,m*8+8))}else for(let y=0;y<3;y++)d[f*4+y]=r.pivot[y]+(d[f*4+y]-r.pivot[y])*a;p[f*4+2]*=a**3}}this.sim.writeRange(l.start,d,void 0,h),this.infoCache.set(h,l.start*4),v>g*.6&&(l.radius*=a,l.mass*=n,this.setPieceMaterials(l))}return t.mass=s,t.radius=i,this.updateVolumes(),this.generation++,this.onChange(),!0}async rematerial(e,t,s,i){if(this.clusterOf(t)&&!await this.detach(e,t)||!this.frozen.has(t))return!1;for(let r of this.piecesOf(t))r.def=s,r.proxy.def={...s,id:r.proxy.def.id},r.composition=s.composition;t.def=s,await this.scaleBody(e,t,i,t.radius);for(let r of this.piecesOf(t))this.setPieceMaterials(r);if(s.composition==="lava"){let r=await this.fresh(),o=Oe.lava.uMelt*1.15;for(let n of this.piecesOf(t)){let a=Math.min(n.count,r.count-n.start),l=r.velu.slice(n.start*4,(n.start+a)*4);for(let u=0;u<a;u++)this.owner[n.start+u]===t.uid&&(l[u*4+3]=Math.max(l[u*4+3],o));this.sim.writeRange(n.start,void 0,l)}}return this.onChange(),!0}async copyBody(e,t,s){if(this.clusterOf(t)&&!await this.detach(e,t))return!1;let i=this.frozen.get(t);if(!i)return!1;let r=await this.fresh();if(this.frozen.get(t)!==i)return!1;let o=this.groups.indexOf(!1,1);if(o<0)return!1;let n=new Set;for(let a of i.pieces){let l=Math.min(a.count,r.count-a.start),u=!1;for(let y=0;y<l&&!u;y++)u=this.owner[a.start+y]===t.uid&&r.posm[(a.start+y)*4+3]>0;if(!u)continue;let d=this.alloc(a.count);d===null&&this.reclaim(a.count)&&(d=this.alloc(a.count));let h=this.slots.indexOf(!1);if(d===null||h<0){d!==null&&this.dealloc(d,a.count);break}this.slots[h]=!0;let p=new Float32Array(a.count*4),v=new Float32Array(a.count*4),g=new Uint32Array(a.count*4);p.set(r.posm.subarray(a.start*4,(a.start+l)*4)),v.set(r.velu.subarray(a.start*4,(a.start+l)*4)),g.set(this.infoCache.subarray(a.start*4,(a.start+l)*4));for(let y=0;y<a.count;y++){let w=a.start+y,b=this.owner[w]===t.uid&&p[y*4+3]>0;b||(p[y*4+3]=0);let B=g[y*4],k=B>>>20&1,M=B&we;g[y*4]=(h*2+k|h<<8|k<<20|B&196608|16777216|o<<25|M)>>>0,g[y*4+3]=s.uid,this.owner[d+y]=b?s.uid:0,b&&M&&(this.dustData.copyWithin((d+y)*8,w*8,w*8+8),this.renderer.writeDust(d+y,this.dustData.subarray((d+y)*8,(d+y)*8+8)))}this.sim.put(d,p,v,g),this.infoCache.set(g,d*4),this.sim.setMaterial(h*2,this.sim.material(a.slot*2)),this.sim.setMaterial(h*2+1,this.sim.material(a.slot*2+1));let f=ye({...a.proxy.def,id:`matter-${s.uid}`},`matter-${s.uid}-${h}`);f.orientation=it(),f.matter=!0,f.hurt=a.proxy.hurt,f.ringPole=a.proxy.ringPole;let m={...a,uid:s.uid,colour:this.colours++,slot:h,start:d,proxy:f};this.pieces.add(m),this.renderer.register(m,this.restOf(m),s.orientation),this.renderer.copySkin(a.start,d,a.count),this.view.pieces.push(m),n.add(m)}return n.size?(this.groups[o]=!0,this.frozen.set(s,{group:o,pivot:i.pivot,q0:i.q0,at:i.at,pieces:n,dust:i.dust}),s.matter=!0,s.hurt=t.hurt,this.updateVolumes(),this.generation++,this.onChange(),!0):!1}restOf(e){let t=e.template,s=new Float32Array(t.count*4),i=1-e.flattening;for(let r=0;r<t.count;r++)s[r*4]=t.pos[r*3],s[r*4+1]=t.pos[r*3+1],s[r*4+2]=t.pos[r*3+2]*i,s[r*4+3]=e.binding.surface[r]+(e.skinned!==!1&&t.layer[r]===0?2:0);return s}addShape(e,t,s,i,r,o){let n=s.length/3;if(n<8)return!1;let a=this.alloc(n);a===null&&this.reclaim(n)&&(a=this.alloc(n));let l=this.slots.indexOf(!1),u=a!==null&&l>=0?this.newCluster([t]):null;if(a===null||!u)return a!==null&&this.dealloc(a,n),!1;this.slots[l]=!0;let d=t.radius,[,h]=Zi(this.library,t.def.composition,n),p=new Float32Array(n*3);for(let b=0;b<n*3;b++)p[b]=s[b]/d;let v={...h,count:n,pos:p,layer:new Uint8Array(n).fill(1),v0:4*Math.PI/3/n,spacing:i/d},g=new Uint32Array(n*ve);for(let b=0;b<g.length;b++)g[b]=Math.floor(b/ve);let f={neighbours:g,surface:new Uint8Array(n),mesh:{vertices:new ArrayBuffer(0),indices:new Uint32Array(0)}},m=Qi(this.sim,v,{mass:t.mass,radius:d,pos:x(t.pos,u.pos),vel:x(t.vel,u.vel),rotation:it(),spin:t.omega,slot:l,frame:u.frame,source:t.uid,heat:r,start:a}),y=ye({...t.def,id:`matter-${t.uid}`},`matter-${t.uid}-${l}`);y.orientation=it(),y.matter=!0;let w={key:`shape-${t.uid}-${n}`,template:v,binding:f,def:t.def,uid:t.uid,colour:this.colours++,slot:l,start:a,count:n,radius:d,mass:t.mass,flattening:0,proxy:y,damage:0,skinned:!1};return this.pieces.add(w),u.pieces.add(w),this.owner.fill(t.uid,a,a+n),this.infoCache.set(m.info,a*4),this.renderer.register(w,this.restOf(w),it()),this.view.pieces.push(w),u.members.push(t),u.mass+=t.mass,t.matter=!0,this.updateVolumes(),this.vsig=Math.max(this.vsig,this.estimateSpeed(u)),this.setAttractors(e,o),this.generation++,this.onChange(),!0}present(e,t,s,i){this.view.live=this.busy,er(this.view.poses,t,s,this.sleeping(),this.clusters.map(o=>({frame:o.frame,...i(o)})));let r=new Map;for(let o of e.bodies)r.set(o.uid,o);for(let o of this.view.pieces)tr(o,this.ownerOf(o,r))}sleeping(){return[...this.frozen].filter(([e])=>e.alive).map(([e,t])=>({body:e,group:t.group,q0:t.q0,pivot:t.pivot,at:t.at}))}ownerOf(e,t){for(let s=e.start;s<e.start+e.count;s+=97){let i=t.get(this.owner[s]);if(i)return i}}forget(e){let t=this.clusterOf(e);t&&(t.members.splice(t.members.indexOf(e),1),t.mass=Math.max(0,t.mass-e.mass));let s=this.frozen.get(e);s&&(this.groups[s.group]=!1,this.frozen.delete(e));for(let i of[...this.pieces]){let r=0;for(let o=i.start;o<i.start+i.count;o++)this.owner[o]===e.uid?(this.owner[o]=0,this.device.queue.writeBuffer(this.sim.posm,o*16+12,new Float32Array([0]))):this.owner[o]!==0&&r++;r||this.releasePiece(i)}t&&!t.members.length&&!t.pieces.size&&this.clusters.splice(this.clusters.indexOf(t),1),this.generation++}releasePiece(e){this.sim.erase(e.start,e.count),this.dealloc(e.start,e.count),this.slots[e.slot]=!1,this.pieces.delete(e),this.view.pieces.splice(this.view.pieces.indexOf(e),1);for(let t of this.clusters)t.pieces.delete(e);for(let t of this.frozen.values())t.pieces.delete(e);this.renderer.release(e),this.updateVolumes()}clear(){for(let e of[...this.pieces])this.releasePiece(e);this.sim.clear(),this.clusters=[],this.frozen.clear(),this.offsets.clear(),this.free=[[0,tt]],this.slots.fill(!1),this.groups.fill(!1),this.owner.fill(0),this.absorbed=[],this.annihilated=0,this.lastSnap=null,this.vsig=2e4,this.colours=0,this.generation++}};function er(c,e,t,s,i){for(let r of s){let o=r.body,n=Te(o.orientation,Ae(r.q0)),a=Math.exp(-Math.max(0,t-r.at)/26e5);c.set([n[0],n[1],n[2],n[3],o.dpos[0]-e[0],o.dpos[1]-e[1],o.dpos[2]-e[2],o.factor,r.pivot[0],r.pivot[1],r.pivot[2],a,t-r.at,ke*o.mass,o.radius*.99,0],r.group*Ye)}for(let r of i)c.set([0,0,0,1,r.at[0]-e[0],r.at[1]-e[1],r.at[2]-e[2],r.scale,0,0,0,1,0,0,0,0],(Mi+r.frame)*Ye)}function tr(c,e){if(!e)return;let t=c.proxy;t.pos=e.pos,t.dpos=e.dpos,t.factor=e.factor,t.drawn=c.radius*e.factor}function Ji(c,e,t){let s=e.length,i=16;for(;i<s*2;)i*=2;let r=new Int32Array(i).fill(-1),o=new Int32Array(s),n=new Int32Array(s),a=(h,p,v)=>(Math.imul(h,73856093)^Math.imul(p,19349663)^Math.imul(v,83492791))&i-1,l=h=>{for(;n[h]!==h;)n[h]=n[n[h]],h=n[h];return h},u=t*t;for(let h=0;h<s;h++){n[h]=h;let p=e[h]*4,v=c[p],g=c[p+1],f=c[p+2],m=Math.floor(v/t),y=Math.floor(g/t),w=Math.floor(f/t);for(let B=-1;B<=1;B++)for(let k=-1;k<=1;k++)for(let M=-1;M<=1;M++)for(let S=r[a(m+M,y+k,w+B)];S>=0;S=o[S]){let C=e[S]*4,E=c[C]-v,q=c[C+1]-g,D=c[C+2]-f;if(E*E+q*q+D*D>u)continue;let I=l(h),T=l(S);I!==T&&(n[I]=T)}let b=a(m,y,w);o[h]=r[b],r[b]=h}let d=new Map;for(let h=0;h<s;h++){let p=l(h),v=d.get(p);v?v.push(e[h]):d.set(p,[e[h]])}return[...d.values()]}function Tn(c,e){let[t,s,i,r,o,n]=c,a=t*(s*i-n*n)-r*(r*i-n*o)+o*(r*n-s*o);if(!Number.isFinite(a)||a===0)return[0,0,0];let l=(e[0]*(s*i-n*n)-r*(e[1]*i-n*e[2])+o*(e[1]*n-s*e[2]))/a,u=(t*(e[1]*i-e[2]*n)-e[0]*(r*i-n*o)+o*(r*e[2]-e[1]*o))/a,d=(t*(s*e[2]-n*e[1])-r*(r*e[2]-o*e[1])+e[0]*(r*n-s*o))/a,h=Math.hypot(l,u,d);return h<.002?[l,u,d]:P([l,u,d],.002/h)}function Rn(c,e,t){let s=A(_(c,e)),i=L(e,e)/2-t/A(c),r=Math.sqrt(Math.max(0,1+2*i*s*s/(t*t)));return s*s/(t*(1+r))}function En(c,e,t){let s=A(c),i=L(e,e),r=1/(2/s-i/t);if(!(r>0)||r>2e10)return null;let o=_(c,e),n=x(P(_(e,o),1/t),P(c,1/s)),a=Math.min(A(n),.98),l=a>1e-6?G(n):G(c),u=G(_(G(o),l)),d=L(c,l),h=L(c,u),p=r*Math.sqrt(1-a*a),v=Math.atan2(h/p,d/r+a);return{Pa:P(l,r),Qb:P(u,p),e:a,M0:v-a*Math.sin(v)}}function Go(c,e,t){let s=t>1e6;return{...c,id:`fragment-${c.id}`,kind:s?"dwarf":"asteroid",name:{en:`${c.name.en} fragment`,pt:`Fragmento de ${c.name.pt}`},mass:e,radius:t,parent:void 0,appearance:{...c.appearance,atmosphere:void 0,rings:void 0,plume:void 0,height:void 0,clouds:void 0,flattening:0},blurb:{en:`Matter torn from ${c.name.en}, gathered into a new body by its own gravity.`,pt:`Mat\xE9ria arrancada de ${c.name.pt}, reunida num novo corpo pela pr\xF3pria gravidade.`},facts:{en:[],pt:[]}}}var Un=10,On=1/12,zo=128,Ve=c=>[c[0],c[1],c[2]];function Ln(c,e){let t=c.matter,s=c.extras,i=new Map(c.world.bodies.map(l=>[l.uid,l])),r=c.world.bodies.map(l=>({body:l,def:l.def,pos:Ve(l.pos),vel:Ve(l.vel),mass:l.mass,radius:l.radius,orientation:[l.orientation[0],l.orientation[1],l.orientation[2],l.orientation[3]],omega:Ve(l.omega),hidden:l.hidden,matter:l.matter,hurt:l.hurt,glow:l.glow,frost:l.frost,feeding:l.def.kind==="blackhole"?c.feeding(l):0})),o=new Float64Array(s.rocks.length*3);s.rocks.forEach((l,u)=>o.set(l.p,u*3));let n=s.rings.map(l=>{let u=new Float32Array(l.count*3);for(let d=0;d<l.count;d++)u[d*3]=l.data[d*6],u[d*3+1]=l.data[d*6+1],u[d*3+2]=l.data[d*6+2];return{ring:l,centre:Ve(l.centre),at:u,alive:l.alive.slice()}}),a={rocks:s.rocks.slice(),rockAt:o,rings:n,marks:s.marks.map(l=>({...l})),blobs:s.blobs.map(l=>[l,{...l,pos:Ve(l.pos)}]),shells:s.shells.map(l=>[l,{...l,centre:Ve(l.centre)}]),embers:s.embers.map(l=>[l,{...l,p:Ve(l.p)}]),ripples:s.ripples.map(l=>({...l})),paint:s.paint?{...s.paint,points:s.paint.points.slice()}:null,flashes:c.flashes.map(l=>({...l})),wash:s.flash};return{...e,dots:t.dotCount+s.dotCount,bodies:r,clusters:t.clusters.map(l=>({frame:l.frame,pos:Ve(l.pos),members:l.members.map(u=>u.uid)})),sleepers:t.sleeping().map(l=>({uid:l.body.uid,group:l.group,q0:l.q0,pivot:Ve(l.pivot),at:l.at})),pieces:t.view.pieces.map(l=>({piece:l,owner:t.ownerOf(l,i)?.uid??l.uid,clip:l.clip?{normal:Ve(l.clip.normal),mode:l.clip.mode}:null,composition:l.composition,def:l.proxy.def,hurt:l.proxy.hurt,frost:l.proxy.frost})),around:a}}var ei=class{constructor(e,t){this.buffers=e;this.renderer=t}buffers;renderer;moments=[];real=0;next=0;slot=0;step(e){return this.real+=e,this.real>=this.next}get seconds(){let e=this.moments;return e.length>1?e[e.length-1].real-e[0].real:0}keep(e,t,s){this.next=this.real+On*.9;let i=this.slot;this.slot=(i+1)%zo;let r=t.matter.sim.count;r&&this.buffers.pack(e,i,r);let o=this.moments;for(o.push(Ln(t,{slot:i,count:r,real:this.real,time:s,stamp:this.renderer.stamp}));o.length>=zo||o.length>2&&o[1].real<=this.real-Un;)o.shift()}trim(){let e=this.moments;for(let t=e.length-1;t>=0;t--)if(this.renderer.overwritten(e[t].pieces.map(s=>s.piece),e[t].stamp)){e.splice(0,t+1);return}}reset(){this.moments.length=0,this.next=0}},ti=class{constructor(e,t,s){this.moments=e;this.buffers=t;this.renderer=s;this.world.onRails=!1;let i=this;this.extras=new St({world:this.world,get flashes(){return i.flashes},feeding:r=>i.feeds.get(r)??0}),this.at=e[0].real,this.time=e[0].time,this.shown={a:e[0],b:e[0],t:0},s.beginReplay(t.source),this.apply()}moments;buffers;renderer;world=new Xe(!1);view={pieces:[],poses:new Float32Array(lt*Ye),live:!0,particlesOnly:!1,followFrozen:!0};extras;at;playing=!0;speed=.25;time;span=0;dots=0;index=0;rested=0;settle=10;shown;ghosts=new Map;copies=new Map;owners=new Map;rings=new Map;feeds=new Map;flashes=[];frames=[];sleepers=[];kept=null;partner=null;close(){this.renderer.endReplay()}get first(){return this.moments[0].real}get last(){return this.moments[this.moments.length-1].real}get progress(){return(this.at-this.first)/Math.max(this.last-this.first,.001)}get ago(){return this.last-this.at}seek(e){this.at=this.first+O(e,0,1)*(this.last-this.first),this.rested=0,this.settle=10}advance(e){this.playing&&(this.at>=this.last?(this.rested+=e,this.rested>1.5&&this.seek(0)):this.at=Math.min(this.last,this.at+e*this.speed)),this.apply()}ghost(e){let t=this.ghosts.get(e.uid);return t||(t={...e,dpos:Ve(e.dpos),parentBody:null,alive:!0},this.ghosts.set(e.uid,t)),t}anchor(e){let t=l=>this.moments.every(u=>u.bodies.some(d=>d.body.uid===l&&!d.hidden)),s=this.moments[this.moments.length-1].bodies,i=e&&t(e.uid)?s.find(l=>l.body.uid===e.uid):void 0;if(i??=s.filter(l=>!l.hidden&&t(l.body.uid)).sort((l,u)=>u.mass-l.mass)[0],i??=this.moments[0].bodies.filter(l=>!l.hidden).sort((l,u)=>u.mass-l.mass)[0],!i)return null;this.kept=this.ghost(i.body);let r=this.moments[0].bodies.filter(l=>!l.hidden),o=r.find(l=>l.body.uid===i.body.uid)??i,n=40*Pt(i.body),a=r.filter(l=>l.body.uid!==i.body.uid&&l.mass>1e19&&Z(l.pos,o.pos)<n).sort((l,u)=>u.mass-l.mass)[0];return this.partner=a?this.ghost(a.body):null,this.apply(),this.kept}framing(){let e=this.kept,t=this.partner;if(!e||!t||e.hidden||t.hidden||!this.world.bodies.includes(t))return null;let s=Z(e.pos,t.pos),i=Math.max(e.radius,t.radius);return{dist:O(1.25*s+i*3.2,i*5.2,Math.max(i*22,1.6*s)),lead:P(x(t.dpos,e.dpos),.45)}}apply(){let e=this.moments;for(;this.index+1<e.length&&e[this.index+1].real<=this.at;)this.index++;for(;this.index>0&&e[this.index].real>this.at;)this.index--;let t=e[this.index],s=e[Math.min(this.index+1,e.length-1)],i=s.real>t.real?O((this.at-t.real)/(s.real-t.real),0,1):0,r=i<.5?t:s;this.shown={a:t,b:s,t:i};let o=t.time+(s.time-t.time)*i;this.span=Math.max(0,o-this.time),this.time=o,this.dots=r.dots;let n=new Map(t.bodies.map(d=>[d.body,d])),a=new Map(s.bodies.map(d=>[d.body,d])),l=new Map,u=[];this.feeds.clear();for(let d of r.bodies){let h=this.ghost(d.body),p=n.get(d.body)??d,v=a.get(d.body)??d;h.def=d.def,h.hidden=d.hidden,h.matter=d.matter,h.pos=he(p.pos,v.pos,i),h.vel=he(p.vel,v.vel,i),h.mass=Pe(p.mass,v.mass,i),h.radius=Pe(p.radius,v.radius,i),h.orientation=ar(p.orientation,v.orientation,i),h.omega=d.omega,h.hurt=d.hurt,h.glow=Pe(p.glow,v.glow,i),h.frost=d.frost,d.feeding&&this.feeds.set(h,d.feeding),u.push(h),l.set(h.uid,h)}this.kept&&!l.has(this.kept.uid)&&(this.kept.hidden=!0,u.push(this.kept)),this.world.bodies=u,this.frames=r.clusters.map(d=>{let h=t.clusters.find(v=>v.frame===d.frame)??d,p=s.clusters.find(v=>v.frame===d.frame)??d;return{frame:d.frame,pos:he(h.pos,p.pos,i),members:d.members.flatMap(v=>l.get(v)??[])}}),this.sleepers=r.sleepers.flatMap(d=>{let h=l.get(d.uid);return h?[{body:h,group:d.group,q0:d.q0,pivot:d.pivot,at:d.at}]:[]}),this.owners.clear(),this.view.pieces=r.pieces.map(d=>{let h=this.copies.get(d.piece);return h||(h={...d.piece,proxy:{...d.piece.proxy}},this.copies.set(d.piece,h)),h.clip=d.clip,h.composition=d.composition,h.proxy.def=d.def,h.proxy.hurt=d.hurt,h.proxy.frost=d.frost,this.owners.set(h,d.owner),h}),this.restore(t,s,r,i,l)}restore(e,t,s,i,r){let o=this.extras,n=s.around,a=e.around,l=t.around,u=f=>r.get(f.uid)??this.ghost(f),d=null,h=null,p=(f,m,y,w)=>f.rocks[y]===m?y:w().get(m)??-1;o.rocks=n.rocks.map((f,m)=>{let y=p(a,f,m,()=>d??=new Map(a.rocks.map((M,S)=>[M,S]))),w=p(l,f,m,()=>h??=new Map(l.rocks.map((M,S)=>[M,S]))),b=y>=0?y:w,B=w>=0?w:y,k=[Pe(a.rockAt[b*3]??0,l.rockAt[B*3]??0,i),Pe(a.rockAt[b*3+1]??0,l.rockAt[B*3+1]??0,i),Pe(a.rockAt[b*3+2]??0,l.rockAt[B*3+2]??0,i)];return{...f,p:k}}),o.rings=n.rings.map(f=>{let m=a.rings.find(B=>B.ring===f.ring)??f,y=l.rings.find(B=>B.ring===f.ring)??f,w=this.rings.get(f.ring);w||(w={...f.ring,data:new Float64Array(f.ring.count*6),alive:f.alive},this.rings.set(f.ring,w));let b=w.data;for(let B=0;B<w.count;B++)for(let k=0;k<3;k++)b[B*6+k]=Pe(m.at[B*3+k],y.at[B*3+k],i);return w.alive=f.alive,w.centre=he(m.centre,y.centre,i),w.host=f.ring.host?u(f.ring.host):null,w});let v=(f,m,y,w)=>(f.find(b=>b[0]===y)??m.find(b=>b[0]===y))?.[1]??w;o.blobs=n.blobs.map(([f,m])=>{let y=v(a.blobs,l.blobs,f,m),w=v(l.blobs,a.blobs,f,m);return{...m,pos:he(y.pos,w.pos,i),radius:Pe(y.radius,w.radius,i)}}),o.shells=n.shells.map(([f,m])=>{let y=v(a.shells,l.shells,f,m),w=v(l.shells,a.shells,f,m);return{...m,centre:he(y.centre,w.centre,i),radius:Pe(y.radius,w.radius,i)}}),o.embers=n.embers.map(([f,m])=>{let y=v(a.embers,l.embers,f,m),w=v(l.embers,a.embers,f,m);return{...m,p:he(y.p,w.p,i)}}),o.marks=n.marks.map(f=>({...f,body:u(f.body)})),o.ripples=n.ripples.map(f=>({...f,body:u(f.body)})),o.paint=n.paint,o.flash=Pe(a.wash,l.wash,i);let g=this.at-e.real;this.flashes=a.flashes.map(f=>({...f,age:f.age+g})).filter(f=>f.age<f.life)}frameShown(e){let t=null;for(let s of e.members)(!t||s.mass>t.mass)&&(t=s);return t?{primary:t,at:z(t.dpos,P(x(e.pos,t.pos),t.factor)),scale:t.factor}:{primary:t,at:e.pos,scale:1}}share(){for(let e of this.frames){let{primary:t,scale:s}=this.frameShown(e);if(t)for(let i of e.members)i!==t&&(i.dpos=z(t.dpos,P(x(i.pos,t.pos),s)),i.factor=s,i.drawn=i.radius*s)}}present(e){er(this.view.poses,e,this.time,this.sleepers,this.frames.map(t=>({frame:t.frame,...this.frameShown(t)})));for(let[t,s]of this.owners)tr(t,this.ghosts.get(s));this.view.followPasses=this.settle,this.settle=1}encode(e){this.buffers.blend(e,this.shown.a,this.shown.b,this.shown.t)}};var qn=`
const ASLEEP: u32 = ${16777216}u;
const DUST: u32 = ${we}u;

struct Pack { count: u32 }
@group(0) @binding(0) var<storage, read> posm: array<vec4f>;
@group(0) @binding(1) var<storage, read> velu: array<vec4f>;
@group(0) @binding(2) var<storage, read> pinfo: array<vec4u>;
@group(0) @binding(3) var<storage, read> dens: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> packed: array<vec4u>;
@group(0) @binding(5) var<uniform> pk: Pack;

@compute @workgroup_size(64)
fn pack(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= pk.count) { return; }
  let m = posm[i];
  let x = pinfo[i].x;
  let asleep = (x & ASLEEP) != 0u;
  let field = select((x >> 16u) & 15u, (x >> 25u) & 63u, asleep);
  let heat = u32(clamp(velu[i].w / 1000.0, 0.0, 65535.0));
  let tight = u32(clamp(dens[i].x * 64.0, 0.0, 127.0));
  var w = heat | (tight << 16u) | (field << 23u);
  if (asleep) { w |= 1u << 29u; }
  if ((x & DUST) != 0u) { w |= 1u << 30u; }
  if (m.w > 0.0) { w |= 1u << 31u; }
  packed[i] = vec4u(bitcast<vec3u>(m.xyz), w);
}

struct Blend { count: u32, countA: u32, countB: u32, alpha: f32 }
@group(0) @binding(6) var<storage, read> first: array<vec4u>;
@group(0) @binding(7) var<storage, read> second: array<vec4u>;
@group(0) @binding(8) var<storage, read> live: array<vec4u>;
@group(0) @binding(9) var<storage, read_write> outPos: array<vec4f>;
@group(0) @binding(10) var<storage, read_write> outVel: array<vec4f>;
@group(0) @binding(11) var<storage, read_write> outInfo: array<vec4u>;
@group(0) @binding(12) var<storage, read_write> outDens: array<vec4f>;
@group(0) @binding(13) var<uniform> bl: Blend;

@compute @workgroup_size(64)
fn unpack(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= bl.count) { return; }
  var a = vec4u(0u);
  var b = vec4u(0u);
  if (i < bl.countA) { a = first[i]; }
  if (i < bl.countB) { b = second[i]; }
  var near = a;
  if (bl.alpha >= 0.5) { near = b; }
  var pos = bitcast<vec3f>(near.xyz);
  var heat = f32(near.w & 0xffffu);
  var tight = f32((near.w >> 16u) & 127u);
  // blend only when both moments hold the particle in the same frame or group.
  // Positions are relative to their frame's origin, which is blended the same way.
  if ((a.w >> 23u) == (b.w >> 23u) && (a.w >> 31u) == 1u) {
    pos = mix(bitcast<vec3f>(a.xyz), bitcast<vec3f>(b.xyz), bl.alpha);
    heat = mix(f32(a.w & 0xffffu), f32(b.w & 0xffffu), bl.alpha);
    tight = mix(f32((a.w >> 16u) & 127u), f32((b.w >> 16u) & 127u), bl.alpha);
  }
  let present = (near.w >> 31u) == 1u;
  let field = (near.w >> 23u) & 63u;
  // material and layer never change for a particle: take those bits from the live word
  var x = live[i].x & 0x00f0ffffu;
  if (((near.w >> 29u) & 1u) == 1u) { x |= ASLEEP | (field << 25u); } else { x |= (field & 15u) << 16u; }
  if (((near.w >> 30u) & 1u) == 1u) { x |= DUST; }
  outPos[i] = vec4f(pos, select(0.0, 1.0, present));
  outVel[i] = vec4f(0.0, 0.0, 0.0, heat * 1000.0);
  outInfo[i] = vec4u(x, live[i].yzw);
  outDens[i] = vec4f(tight / 64.0, 0.0, 0.0, 0.0);
}
`,si=class{constructor(e,t){this.device=e;this.sim=t;let s=e.createShaderModule({code:qn,label:"replay"});this.packPipe=e.createComputePipeline({layout:"auto",label:"replay pack",compute:{module:s,entryPoint:"pack"}}),this.unpackPipe=e.createComputePipeline({layout:"auto",label:"replay unpack",compute:{module:s,entryPoint:"unpack"}}),this.packUniform=e.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.blendUniform=e.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=e.createBuffer({size:16,usage:GPUBufferUsage.STORAGE,label:"replay empty"})}device;sim;slots=[];spread=null;packPipe;unpackPipe;packUniform;blendUniform;empty;get source(){if(!this.spread){let e=t=>this.device.createBuffer({size:this.sim.max*16,usage:GPUBufferUsage.STORAGE,label:t});this.spread={posm:e("replay posm"),velu:e("replay velu"),info:e("replay info"),dens:e("replay dens")}}return this.spread}pack(e,t,s){let i=Math.ceil(s/8192)*8192*16,r=this.slots[t];(!r||r.size<i)&&(r?.destroy(),r=this.slots[t]=this.device.createBuffer({size:i,usage:GPUBufferUsage.STORAGE,label:`replay slot ${t}`})),this.device.queue.writeBuffer(this.packUniform,0,new Uint32Array([s,0,0,0]));let o=(u,d)=>({binding:u,resource:{buffer:d}}),n=this.sim,a=this.device.createBindGroup({layout:this.packPipe.getBindGroupLayout(0),entries:[o(0,n.posm),o(1,n.velu),o(2,n.info),o(3,n.dens),o(4,r),o(5,this.packUniform)]}),l=e.beginComputePass();l.setPipeline(this.packPipe),l.setBindGroup(0,a),l.dispatchWorkgroups(Math.ceil(s/64)),l.end()}blend(e,t,s,i){let r=Math.max(t.count,s.count);if(!r)return;let o=this.source;this.device.queue.writeBuffer(this.blendUniform,0,new Uint32Array([r,t.count,s.count,0])),this.device.queue.writeBuffer(this.blendUniform,12,new Float32Array([i]));let n=(u,d)=>({binding:u,resource:{buffer:d}}),a=this.device.createBindGroup({layout:this.unpackPipe.getBindGroupLayout(0),entries:[n(6,t.count&&this.slots[t.slot]||this.empty),n(7,s.count&&this.slots[s.slot]||this.empty),n(8,this.sim.info),n(9,o.posm),n(10,o.velu),n(11,o.info),n(12,o.dens),n(13,this.blendUniform)]}),l=e.beginComputePass();l.setPipeline(this.unpackPipe),l.setBindGroup(0,a),l.dispatchWorkgroups(Math.ceil(r/64)),l.end()}free(){for(let e of this.slots)e?.destroy();this.slots=[]}};var In=86400,Dn=600,ii=class{constructor(e,t,s){this.canvas=e;this.renderer=t;this.recorder=new ei(new si(s.sim.device,s.sim),t.matter),document.getElementById("replay").addEventListener("click",()=>this.openReplay()),this.box=new Ms(s),this.box.mapPoint=r=>this.scale.mapPoint(r),this.rig=new ns(this.observatory,this.scale),this.labels=new cs(document.getElementById("labels"),r=>this.select(r)),this.hud=new hs({overview:()=>this.overview(),setScale:r=>{this.scale.target=r?1:0,this.scaleBefore=null},togglePlay:()=>this.togglePlay(),setRate:r=>{this.clock.setRate(r),this.clock.paused=!1},enterSandbox:()=>this.enterSandbox(),leaveSandbox:()=>this.leaveSandbox(),restartSandbox:()=>this.restartSandbox(),clearSandbox:()=>this.clearSandbox()}),this.space=new ks(this.rig,this.scale,()=>this.world);let i=this;this.toolkit=new $s(new Bs(this.box,this.space,this.clock,this.rig,{select:(r,o)=>i.select(r,o??!1),get selected(){return i.selected},refresh:()=>i.toolbar.render(i.toolkit.current),toast:r=>i.toolbar.toast(r),restart:()=>i.restartSandbox()})),this.toolbar=new ps(r=>this.toolkit.select(r),()=>{this.box.gravity=1,this.toolbar.render(this.toolkit.current)}),this.tutorial=new Dt({sb:this.box,rig:this.rig,space:this.space,clock:this.clock,hand:()=>this.toolkit.select("hand"),select:r=>this.select(r,!1),get selected(){return i.selected},get holding(){return i.toolkit.holding},get tool(){return i.toolkit.current.id}}),document.getElementById("help").addEventListener("click",()=>{this.sandbox&&this.tutorial.start()}),this.menu=new Ys(r=>this.loadScenario(r)),this.observatory.updateEphemeris(this.clock.time),this.scale.compute(this.observatory,this.rig.pos,null),this.rig.place(null,-1.95,.5,_e),this.scale.compute(this.observatory,this.rig.pos,null),this.rig.reanchor(),this.resize(),window.addEventListener("resize",()=>this.resize()),this.bindInput()}canvas;renderer;observatory=new Xe;sandbox=null;box;saved=null;scale=new Kt;clock=new os(kr(Date.now()));rig;orbits=new as;labels;hud;space;toolkit;toolbar;overlay=new fs;sprites=new Zt;selected=null;last=performance.now();realTime=0;frameDt=1/60;fade=0;opening=null;curtain=.45;hudEl=document.getElementById("hud");skipEl=document.getElementById("skip");down=null;shot=null;aftermath=null;scene=null;menu;revision=0;targetWas=[0,0,0];particles=!1;dots=0;dotsAge=1;frames=0;framesSince=performance.now();fps=60;recorder;replay=null;replayBack=null;replayFrames=null;replayBar=new Xs(()=>this.closeReplay());tutorial;get world(){return this.replay?.world??this.sandbox?.world??this.observatory}start(){this.clock.time=no(this.observatory,this.clock.time),this.observatory.updateEphemeris(this.clock.time),this.opening=new ls(this.observatory,this.rig),this.clock.reset(this.opening.rate),this.hudEl.classList.add("away"),this.last=performance.now(),requestAnimationFrame(this.frame)}select(e,t=!0){this.selected=e,this.hud.showCard(e),e&&t&&this.rig.flyTo(e)}overview(){this.replay||(this.selected=null,this.hud.showCard(null)),this.rig.flyTo(null)}togglePlay(){this.sandbox&&this.toolkit.space()||(this.clock.paused=!this.clock.paused)}enterSandbox(){this.sandbox||this.opening||(this.box.enter(this.observatory),this.saved={time:this.clock.time,userRate:this.clock.userRate,paused:this.clock.paused,selected:this.selected?.id??null},sr(this.observatory,this.box.world),this.sandbox=this.box,this.rig.setWorld(this.box.world),this.select(this.selected?this.box.world.get(this.selected.id)??null:null,!1),this.revision=this.box.revision,this.hud.setSandbox(!0),this.space.prepare(),this.toolbar.show(!0),this.toolkit.enter(),Dt.seen||this.tutorial.start())}leaveSandbox(){let e=this.sandbox;if(!e||!this.saved)return;this.closeReplay(),this.tutorial.drop(),this.recorder.reset(),this.recorder.buffers.free();let t=this.saved;this.toolkit.leave(),this.toolbar.show(!1),this.menu.close(),this.scene=null,this.restage(),this.overlay.begin(),this.overlay.end(),this.particles=!1,e.matter.view.particlesOnly=!1,document.getElementById("labels").style.visibility="",this.sandbox=null,this.shot=null,this.aftermath=null,this.clock.time=t.time,this.clock.userRate=t.userRate,this.clock.paused=t.paused,this.clock.setEvent(null),this.clock.ceiling=this.clock.slow=1/0,this.observatory.updateEphemeris(this.clock.time),sr(e.world,this.observatory);let s=this.rig.target&&!this.observatory.get(this.rig.target.id);this.rig.setWorld(this.observatory),s&&this.rig.flyTo(null),this.select(t.selected?this.observatory.get(t.selected)??null:null,!1),e.clearAll(),this.hud.setSandbox(!1)}restartSandbox(){let e=this.sandbox;if(!e||!this.saved)return;this.closeReplay(),this.tutorial.drop(),this.recorder.reset(),this.toolkit.release();let t=this.rig.target?.id;this.shot=null,this.aftermath=null,this.scene=null,this.restage(),this.clock.time=this.saved.time,this.clock.setEvent(null),this.clock.slow=1/0,e.restart(),this.observatory.updateEphemeris(this.saved.time),sr(this.observatory,e.world),this.rig.setWorld(e.world),t&&!this.rig.target&&this.rig.flyTo(null),this.select(null,!1),this.revision=e.revision,this.toolkit.resume()}loadScenario(e){let t=this.sandbox;if(!t||!this.saved)return;this.closeReplay(),this.tutorial.drop(),this.recorder.reset(),this.toolkit.release(),this.shot=null,this.aftermath=null,this.scene=null,this.clock.time=this.saved.time,this.clock.setEvent(null),this.clock.slow=1/0,t.clearAll(),this.restage();let s=e.set(t);this.select(null,!1),this.revision=t.revision,this.clock.userRate=s.rate,this.clock.paused=!1,this.rig.setWorld(t.world),s.proportional&&(this.scaleBefore=this.scale.target,this.scale.target=this.scale.proportional=1),this.rig.pin=s.pin??null,this.scale.compute(t.world,this.rig.pos,s.target);let[i,r]=qe(s.dir);this.rig.place(s.target,i,r,s.dist);let o=s.frame?.();o&&(this.rig.lead(o.lead),this.rig.settleLead()),this.rig.reanchor(),this.scale.compute(t.world,this.rig.pos,s.target),this.rig.reanchor(),this.fade=0,this.scene={setup:s,at:performance.now(),throws:t.throws,taken:!1},this.toolkit.resume()}scaleBefore=null;restage(){this.scaleBefore!==null&&(this.scale.target=this.scaleBefore),this.scaleBefore=null,this.rig.pin=null,this.orbits.reset()}frameScene(){let e=this.scene,{frame:t}=e.setup,{target:s}=e.setup;if(e.taken||!t||!s)return;if(this.rig.movedAt>e.at||this.rig.mode!=="orbit"||this.rig.target!==s){e.taken=!0;return}if(this.clock.paused||this.toolkit.holding)return;let i=t();i.target&&i.target!==s&&(this.rig.retarget(i.target),s=e.setup.target=i.target),this.rig.follow(s,i.dist),this.rig.lead(i.lead)}clearSandbox(){this.sandbox&&(this.closeReplay(),this.tutorial.drop(),this.recorder.reset(),this.toolkit.release(),this.menu.close(),this.scene=null,this.shot=null,this.aftermath=null,this.restage(),this.sandbox.clearAll(),this.clock.setEvent(null),this.rig.retarget(null),this.select(null,!1),this.revision=this.sandbox.revision,this.toolkit.resume())}openReplay(){if(!this.sandbox||this.replay||(this.recorder.trim(),this.recorder.seconds<1.5))return;this.toolkit.release(),this.menu.close(),this.replayBack=this.rig.save();let t=new ti(this.recorder.moments.slice(),this.recorder.buffers,this.renderer.matter),s=t.anchor(this.rig.target);this.replay=t,this.rig.setWorld(t.world),this.rig.retarget(s),this.replayFrames=s?{body:s,since:performance.now()}:null,this.overlay.begin(),this.overlay.end(),document.body.classList.add("replaying"),this.replayBar.open(t)}closeReplay(){let e=this.replay;e&&(e.close(),this.replay=null,this.rig.setWorld(this.sandbox.world),this.replayBack?.(),this.replayBack=null,this.replayFrames=null,document.body.classList.remove("replaying"),this.replayBar.close(),this.toolbar.readout(null),this.toolkit.resume())}replayFrame(e,t){e.advance(t);let s=e.world;this.scale.update(t),this.rig.update(t,e.span),this.scale.compute(s,this.rig.pos,this.rig.focus()),e.share();let i=this.replayFrames;if(i&&this.rig.movedAt<i.since){let o=e.framing();o&&(this.rig.follow(i.body,o.dist),this.rig.lead(o.lead))}else this.replayFrames=null;this.rig.reanchor(),this.space.prepare(),e.present(this.rig.pos),e.view.particlesOnly=this.particles,this.sprites.clear(),this.particles?e.extras.dots(this.sprites,this.rig.pos,this.space):e.extras.sprites(this.sprites,this.rig.pos,this.space),this.renderer.render({view:{pos:this.rig.pos,forward:this.rig.forward,up:this.rig.up,fovY:Qe},bodies:s.bodies,sun:s.sun??null,time:e.time,realTime:this.realTime,simPerFrame:e.span,lines:[],selected:null,proportional:this.scale.proportional,fade:this.fade,ringFade:5e3/58232e3,wideFade:this.orbits.wide,belt:!!s.sun,scale:this.scale,matter:{view:e.view,encode:o=>e.encode(o)},sprites:this.sprites,lenses:s.bodies.filter(o=>!o.hidden&&o.def.kind==="blackhole").map(o=>({rel:x(o.dpos,this.rig.pos),radius:o.drawn})),flash:e.extras.flash}),this.replayBar.update(),this.dotsAge+=t,this.particles?this.dotsAge>.25&&(this.dotsAge=0,this.toolbar.readout(this.dotsLabel(e.dots))):this.toolbar.readout(null);let r=this.rig.mode==="flight"?this.rig.flightTarget===null:this.rig.mode==="orbit"&&!this.rig.target;this.hud.update({paused:this.clock.paused,rate:this.clock.rate,achieved:null,atOverview:r,proportional:this.scale.target>.5,replayReady:!0})}dotsLabel(e){return`${e.toLocaleString(X==="pt"?"pt-BR":"en-US")} ${V("particles")} \xB7 ${Math.round(this.fps)} fps`}direct(e){if(!this.sandbox||!e||e.time>6*3600){e||(this.shot&&this.shot.at>0&&this.rig.movedAt<this.shot.at&&(this.rig.lead([0,0,0]),this.aftermath={big:this.shot.big,at:this.shot.at}),this.shot=null),this.watchDebris();return}if(this.clock.paused||this.toolkit.holding)return;let s=`${e.big.uid}:${e.small.uid}`,i=performance.now();if(!this.shot||this.shot.key!==s){let r=this.rig.dragged||i-this.rig.movedAt<1500;this.shot={key:s,at:r?-1:i,big:e.big},!r&&!this.framed(e)&&this.rig.flyTo(e.big,{dir:this.viewOf(e),dist:this.shotDistance(e)})}else this.shot.at>0&&this.rig.movedAt<this.shot.at&&(this.rig.follow(e.big,this.shotDistance(e)),this.rig.target===e.big&&this.rig.lead(P(x(e.small.dpos,e.big.dpos),.45)))}watchDebris(){let e=this.aftermath,t=this.sandbox;if(!e||!t)return;if(this.rig.movedAt>e.at||performance.now()-e.at>6e4||!e.big.alive){this.aftermath=null;return}let s=t.matter.clusterOf(e.big)?.spread??0;s>0&&!this.clock.paused&&this.rig.pullBack(e.big,Math.min(6*s,60*e.big.radius))}framed(e){let t=window.innerWidth,s=window.innerHeight,i=this.space.disc(e.big),r=this.space.disc(e.small),o=n=>n.visible&&n.x>t*.1&&n.x<t*.9&&n.y>s*.1&&n.y<s*.85;return this.rig.target===e.big&&o(i)&&o(r)&&i.r>s*.03&&Math.hypot(i.x-r.x,i.y-r.y)>i.r}viewOf(e){let t=x(e.small.pos,e.big.pos),s=x(e.small.vel,e.big.vel),i=_(t,s);i=A(i)<.001*A(t)*A(s)?G(_(t,[0,0,1])):G(i);let r=this.world.sun,o=r?G(x(r.pos,e.big.pos)):[.6,-.5,.6];return L(i,o)<0&&(i=P(i,-1)),G(z(P(i,.75),P(o,.7)))}shotDistance(e){let t=Z(e.big.pos,e.small.pos),s=Math.max(e.big.radius,e.small.radius);return O(1.25*t+s*3.2,s*5.2,s*22)}reconcile(){let e=this.sandbox;if(!e)return;let t=this.rig.target;if(t&&t.alive&&(this.targetWas=t.pos),e.revision!==this.revision){if(this.revision=e.revision,this.selected&&!this.selected.alive&&this.select(null,!1),t&&!t.alive&&!t.id.startsWith("anchor-")){let s=null,i=1/0;for(let r of e.world.bodies){let o=Z(r.pos,this.targetWas)/r.radius;o<i&&(i=o,s=r)}this.rig.retarget(s&&i<60?s:null)}this.toolbar.render(this.toolkit.current)}}resize(){let e=window.innerWidth,t=window.innerHeight,s=Math.min(window.devicePixelRatio||1,2,Math.sqrt(83e5/Math.max(e*t,1)));this.renderer.resize(Math.max(1,Math.round(e*s)),Math.max(1,Math.round(t*s)))}panelEls=["back","scale","card","bar","session","hotbar","panel"].map(e=>document.getElementById(e));panels(){let e=[];for(let t of this.panelEls){if(t.id==="card"&&!t.classList.contains("open"))continue;let s=t.getBoundingClientRect();s.width>0&&e.push({x0:s.left-8,y0:s.top-8,x1:s.right+8,y1:s.bottom+8})}return e}projection(){return{pos:this.rig.pos,forward:this.rig.forward,up:this.rig.up,fovY:Qe,width:window.innerWidth,height:window.innerHeight}}frame=e=>{let t=Math.min(.05,Math.max(0,(e-this.last)/1e3));if(this.last=e,this.realTime+=t,this.frameDt+=(Math.max(t,1/240)-this.frameDt)*.05,this.frames++,e-this.framesSince>500&&(this.fps=this.frames*1e3/(e-this.framesSince),this.frames=0,this.framesSince=e),this.replay){this.replayFrame(this.replay,t),requestAnimationFrame(this.frame);return}let s=this.sandbox,i=this.opening;i&&(this.curtain>0?this.curtain-=t:i.update(t));let r=null;s&&(s.tick(t),r=s.forecast(),this.clock.setEvent(this.toolkit.pace()??s.pace(r)),this.clock.ceiling=s.matter.busy?s.matter.spanPerFrame/this.frameDt:1/0);let o=i?null:this.rig.focus(),n=!!o&&(this.rig.mode==="flight"||A(x(o.dpos,this.rig.pos))<o.drawn*60),a=i?i.rate:n?Dn:In,l=this.clock.update(t,a)*t,u=null;s&&(u=s.advance(l,this.clock.time),l=u.span),this.clock.advance(l,t);let d=!!s&&!this.clock.paused&&this.recorder.step(t);s||this.observatory.updateEphemeris(this.clock.time),this.reconcile(),this.scene&&s&&this.scene.throws===s.throws?this.frameScene():this.direct(r),this.scale.update(t),i?i.apply():this.rig.update(t,l),s&&this.toolkit.frame(t);let h=this.world;this.scale.compute(h,this.rig.pos,i?i.focus:this.rig.focus()),s?.share(),this.rig.reanchor(),s&&this.space.prepare(),i&&(this.skipEl.classList.toggle("on",i.hintVisible),i.done&&(this.opening=null,this.hudEl.classList.remove("away")));let p=window.innerHeight,v=2*Math.tan(Qe/2)/Math.max(p,1);this.orbits.dim=this.opening?Y(.66,.97,this.opening.progress):1;let g=s?this.orbits.buildLive(h,this.scale,this.rig.pos,this.selected,v):this.orbits.build(h,this.scale,this.clock.time,this.rig.pos,this.selected,v);this.curtain<=0&&(this.fade=Math.min(1,this.fade+t*(i?.8:1.4))),s?.present(this.rig.pos,this.clock.time),this.sprites.clear(),s&&this.particles?s.extras.dots(this.sprites,this.rig.pos,this.space):s&&s.extras.sprites(this.sprites,this.rig.pos,this.space),this.renderer.render({view:{pos:this.rig.pos,forward:this.rig.forward,up:this.rig.up,fovY:Qe},bodies:h.bodies,sun:h.sun??null,time:this.clock.time,realTime:this.realTime,simPerFrame:l,lines:g,selected:this.selected,proportional:this.scale.proportional,fade:this.fade,ringFade:5e3/58232e3,wideFade:this.orbits.wide,belt:!!h.sun,scale:this.scale,matter:s&&u?{view:s.matter.view,encode:b=>{s.matter.step(b,s.world,u.steps,u.dt,s.gravity),d&&this.recorder.keep(b,s,this.clock.time)}}:void 0,sprites:s?this.sprites:void 0,lenses:s?h.bodies.filter(b=>!b.hidden&&b.def.kind==="blackhole").map(b=>({rel:x(b.dpos,this.rig.pos),radius:b.drawn})):void 0,flash:s?.extras.flash}),s&&s.matter.afterSubmit(s.world,this.clock.time);let f=o&&this.orbits.wide<.4?o:null;this.labels.update(h,this.projection(),X,this.selected,this.scale.proportional,!!this.opening,f,this.panels()),this.overlay.begin(),s&&(this.tutorial.update(),this.toolkit.draw(this.overlay),this.tutorial.draw(this.overlay)),this.overlay.end();let m=this.rig.mode==="flight"?this.rig.flightTarget===null:this.rig.mode==="orbit"&&!this.rig.target,y=this.clock.event??this.clock.userRate??a,w=!this.clock.paused&&!!s&&this.clock.ceiling<y*.9;this.hud.update({paused:this.clock.paused,rate:this.clock.paused?this.clock.userRate??a:this.clock.rate,achieved:w?this.clock.achieved:null,atOverview:m&&!this.selected,proportional:this.scale.target>.5,replayReady:!!s&&this.recorder.seconds>=1.5}),s&&(this.toolbar.status(this.toolkit.current),this.toolbar.setGravity(s.gravity),this.showDots(s,t)),requestAnimationFrame(this.frame)};showDots(e,t){if(e.matter.view.particlesOnly=this.particles,document.getElementById("labels").style.visibility=this.particles?"hidden":"",!this.particles){this.toolbar.readout(null);return}this.dotsAge+=t,this.dotsAge>.5&&(this.dotsAge=0,this.dots=e.matter.dotCount+e.extras.dotCount),this.toolbar.readout(this.dotsLabel(this.dots))}bindInput(){let e=this.canvas,t=document.getElementById("labels");for(let i of[e,t])i.addEventListener("contextmenu",r=>r.preventDefault());e.addEventListener("pointerdown",i=>this.pointerDown(i)),t.addEventListener("pointerdown",i=>{i.button!==0&&this.pointerDown(i)}),e.addEventListener("pointermove",i=>this.pointerMove(i)),e.addEventListener("pointerup",i=>this.pointerUp(i)),e.addEventListener("pointercancel",i=>this.pointerUp(i)),e.addEventListener("pointerleave",i=>{this.sandbox&&!this.down&&!this.replay&&this.toolkit.away(i)}),e.addEventListener("dblclick",i=>{this.sandbox&&!this.replay&&this.toolkit.dblclick(i)});let s=i=>{i.preventDefault(),this.rig.wheel(i.deltaY*(i.deltaMode===1?40:1))};e.addEventListener("wheel",s,{passive:!1}),t.addEventListener("wheel",s,{passive:!1}),window.addEventListener("keydown",i=>this.keyDown(i)),window.addEventListener("keyup",i=>{i.key==="Shift"&&this.sandbox&&this.toolkit.shift(!1),this.rig.keys.delete(i.code)}),window.addEventListener("blur",()=>{this.rig.keys.clear(),this.sandbox&&this.toolkit.shift(!1)})}pointerDown(e){if(e.button>2)return;if(this.opening){this.opening.skip();return}if(this.down)return;e.button===1&&e.preventDefault(),this.canvas.setPointerCapture(e.pointerId);let t=!!this.sandbox&&!this.replay&&e.button===0&&this.toolkit.down(e);this.down={x:e.clientX,y:e.clientY,button:e.button,lx:e.clientX,ly:e.clientY,at:e.timeStamp,drag:!1,tool:t,orbit:!1},t&&this.canvas.classList.add(this.toolkit.current.id==="hand"?"dragging":"acting")}pointerMove(e){let t=this.down;if(!t){this.sandbox&&!this.replay&&this.toolkit.move(e),this.canvas.classList.toggle("hover",!!ds(this.world,this.projection(),e.clientX,e.clientY));return}let s=e.clientX-t.lx,i=e.clientY-t.ly,r=(e.timeStamp-t.at)/1e3;if(t.lx=e.clientX,t.ly=e.clientY,t.at=e.timeStamp,t.tool){if(!(e.buttons&1)){this.endTool(e),e.buttons&6?(t.tool=!1,t.drag=!0,t.orbit||this.rig.dragStart()):this.down=null;return}e.buttons&6?(t.orbit||(t.orbit=!0,this.rig.dragStart()),this.rig.drag(s,i,r)):(t.orbit&&(t.orbit=!1,this.rig.stopSpin(),this.rig.dragEnd()),this.toolkit.move(e));return}!t.drag&&Math.hypot(e.clientX-t.x,e.clientY-t.y)>4&&(t.drag=!0,this.rig.dragStart(),this.canvas.classList.add("dragging")),t.drag&&this.rig.drag(s,i,r)}endTool(e){this.canvas.classList.remove("dragging","acting"),this.toolkit.up(e)}pointerUp(e){let t=this.down;if(t){if(this.down=null,t.tool){t.orbit&&(this.rig.stopSpin(),this.rig.dragEnd()),this.endTool(e);return}if(this.canvas.classList.remove("dragging"),t.drag)e.timeStamp-t.at>90&&this.rig.stopSpin(),this.rig.dragEnd();else if(e.type==="pointerup"&&t.button===0)if(this.replay){let s=ds(this.world,this.projection(),e.clientX,e.clientY);s&&(this.replayFrames=null,this.rig.retarget(s))}else if(this.sandbox)this.toolkit.click(e);else{let s=ds(this.world,this.projection(),e.clientX,e.clientY);s?this.select(s):(this.selected=null,this.hud.showCard(null))}}}keyDown(e){if(!(e.ctrlKey||e.metaKey||e.altKey)){if(this.opening){e.preventDefault(),this.opening.skip();return}if(!(this.replay&&this.replayKey(e)))if(e.key==="Shift"&&this.sandbox&&this.toolkit.shift(!0),e.code==="Space")e.preventDefault(),e.repeat||this.togglePlay();else if(e.code==="KeyH"||e.code==="Home")this.overview();else if(e.code==="KeyP"&&this.sandbox)this.particles=!this.particles,this.dotsAge=1;else if(e.code==="Escape"){if(this.menu.open){this.menu.close();return}if(this.sandbox&&this.toolkit.escape())return;this.rig.mode==="flight"?this.rig.endFlight():(this.selected=null,this.hud.showCard(null))}else this.rig.keys.add(e.code),e.code.startsWith("Arrow")&&e.preventDefault()}}replayKey(e){return e.code==="Space"?(e.preventDefault(),e.repeat||this.replayBar.toggle()):e.code==="Escape"?this.closeReplay():e.code==="KeyP"?(this.particles=!this.particles,this.dotsAge=1):e.code==="KeyH"||e.code==="Home"?this.overview():/^(Key[WASDQE]|Arrow)/.test(e.code)&&(this.rig.keys.add(e.code),e.code.startsWith("Arrow")&&e.preventDefault()),!0}};function sr(c,e){for(let t of e.bodies){let s=c.get(t.id);s&&(t.dpos=[...s.dpos],t.factor=s.factor,t.drawn=s.drawn,t.wide=s.wide,t.capped=s.capped)}}var Co=document.getElementById("view"),Ft=document.getElementById("loading"),Vo=Ft.querySelector(".fill"),ir=Ft.querySelector(".status");function rr(c,e){let t=document.getElementById("fatal");t.querySelector("h1").textContent=c,t.querySelector("p").textContent=e,t.hidden=!1,Ft.classList.add("done"),document.getElementById("hud").classList.add("away")}async function _n(){let c;try{c=await nr(()=>{ir.textContent=J("lost"),Ft.classList.remove("done"),setTimeout(()=>location.reload(),600)})}catch(i){console.warn(i),rr(J("noGpuTitle"),J("noGpuBody"));return}let e=new rs(c,Co);await e.init((i,r)=>{Vo.style.transform=`scaleX(${i*.75})`,ir.textContent=J(r==="maps"?"loadingMaps":r==="stars"?"loadingStars":"loadingShaders")}),ir.textContent=J("loadingMatter");let t=new Js(c.device,await So(),e.matter,c.timestamps);await t.init(i=>{Vo.style.transform=`scaleX(${.75+i*.25})`}),await document.fonts.ready;let s=new ii(Co,e,t);s.start(),new URLSearchParams(location.search).has("debug")&&(window.orbitarium=s),requestAnimationFrame(()=>requestAnimationFrame(()=>Ft.classList.add("done")))}_n().catch(c=>{console.error(c),c instanceof st?rr(J("noGpuTitle"),J("noGpuBody")):rr(J("failed"),String(c?.message??c))});
