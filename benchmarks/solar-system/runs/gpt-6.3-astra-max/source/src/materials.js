import * as T from 'three'
export function random(seed = 812) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
export function canvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
function texture(c) {
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = T.RepeatWrapping
  return t
}
export function surface(b) {
  const c = canvas(512, 256),
    g = c.getContext('2d'),
    r = random([...b.id].reduce((p, ch) => p * 7 + ch.charCodeAt(0), 5) % 2147483647)
  const gas = b.giant || ['venus', 'titan'].includes(b.id),
    ice = ['europa', 'enceladus', 'triton'].includes(b.id)
  g.fillStyle = b.id === 'earth' ? '#1b5492' : b.color
  g.fillRect(0, 0, 512, 256)
  if (b.id === 'earth') {
    g.fillStyle = '#77975f'
    for (let polygon of [
      [-165, 70, -80, 72, -53, 50, -78, 30, -88, 27, -85, 13, -110, 23, -120, 45],
      [-78, 11, -53, 6, -35, -6, -55, -30, -69, -55, -80, -12],
      [-17, 14, -7, 36, 22, 34, 52, 8, 33, -32, 20, -35, 10, -2],
      [-7, 40, 8, 62, 70, 74, 168, 66, 137, 39, 100, 4, 79, 8, 70, 22, 50, 30, 25, 39],
      [112, -18, 144, -12, 154, -30, 119, -35],
    ]) {
      g.beginPath()
      for (let i = 0; i < polygon.length; i += 2)
        g.lineTo(((polygon[i] + 180) * 512) / 360, ((90 - polygon[i + 1]) * 256) / 180)
      g.fill()
    }
  }
  for (let j = 0; j < (gas ? 470 : 3200); j++) {
    const x = r() * 512,
      y = r() * 256,
      a = 1 + r() ** 5 * 14
    g.globalAlpha = r() * (gas ? 0.12 : 0.26)
    g.fillStyle = r() < 0.5 ? '#fff2dd' : b.id === 'io' ? '#b23009' : '#17101c'
    if (gas) g.fillRect(0, y, 512, 1 + r() * 5)
    else {
      g.beginPath()
      g.arc(x, y, a, 0, Math.PI * 2)
      g.fill()
      if (ice || b.id === 'mercury' || b.id === 'moon') {
        g.strokeStyle = '#fff'
        g.stroke()
      }
    }
  }
  if (ice || b.id === 'pluto')
    for (let j = 0; j < 65; j++) {
      g.strokeStyle = b.id === 'europa' ? '#813018' : '#557892'
      g.globalAlpha = 0.32
      g.beginPath()
      g.moveTo(r() * 512, r() * 256)
      g.quadraticCurveTo(r() * 512, r() * 256, r() * 512, r() * 256)
      g.stroke()
    }
  if (b.id === 'jupiter') {
    g.globalAlpha = 1
    g.fillStyle = '#a94c27'
    g.beginPath()
    g.ellipse(160, 164, 24, 10, 0, 0, 7)
    g.fill()
  }
  return texture(c)
}
export function corona() {
  const c = canvas(768),
    g = c.getContext('2d'),
    r = random()
  const gradient = g.createRadialGradient(384, 384, 0, 384, 384, 384)
  for (const [at, col] of [
    [0, '#fffbcd'],
    [0.205, '#fff2a0'],
    [0.235, '#ff982ea0'],
    [0.28, '#ff731c6e'],
    [0.38, '#ff6e183b'],
    [0.63, '#fa621411'],
    [1, '#ff380000'],
  ])
    gradient.addColorStop(at, col)
  g.fillStyle = gradient
  g.fillRect(0, 0, 768, 768)
  g.translate(384, 384)
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 4500; i++) {
    g.rotate(r() * 7)
    g.globalAlpha = r() * 0.067
    g.strokeStyle = '#ff9e50'
    g.lineWidth = 0.4 + r() * 2.5
    g.beginPath()
    g.moveTo(78, 0)
    g.quadraticCurveTo(88 + 14 * r(), 0, 90 + r() ** 4 * 55, 10 * r() - 5)
    g.stroke()
  }
  return new T.Sprite(
    new T.SpriteMaterial({
      map: texture(c),
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  )
}
export function ring(b) {
  const sat = b.id === 'saturn',
    c = canvas(2048, 1),
    g = c.getContext('2d'),
    r = random()
  for (let x = 0; x < 2048; x++) {
    let f = x / 2048,
      jitter = 0.89 + r() * 0.11 + 0.045 * Math.sin(x * 0.115) + 0.05 * Math.sin(x * 0.034)
    let A = f < 0.24 ? 0.33 : f < 0.68 ? 0.97 : f < 0.748 ? 0.054 : f < 0.96 ? 0.78 : 0.14
    if ((f > 0.91 && f < 0.93) || f > 0.978) A = 0.06
    g.globalAlpha = Math.min(1, sat ? A * jitter : Math.cos(f * 47) > 0.89 ? 0.32 : 0.016)
    g.fillStyle = sat ? (f < 0.24 ? '#b49e86' : f < 0.68 ? '#fff0c9' : '#e7d6bc') : '#ccfaff'
    g.fillRect(x, 0, 1, 1)
  }
  const inner = sat ? 1.17 : 1.56,
    outer = sat ? 2.34 : 2.03
  const geom = new T.RingGeometry(inner, outer, 192)
  const pos = geom.attributes.position
  for (let i = 0; i < pos.count; i++)
    geom.attributes.uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - inner) / (outer - inner), 0.5)
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { bands: { value: texture(c) }, light: { value: new T.Vector3() }, exposure: { value: 1 } },
    vertexShader:
      'varying vec2 coord;varying vec3 p;void main(){coord=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D bands;uniform vec3 light;uniform float exposure;varying vec3 p;varying vec2 coord;
 void main(){vec4 t=texture2D(bands,coord);float h=max(0.,dot(-p,light));float shade=mix(.14,1.,smoothstep(.95,1.04,length(p+h*light)));
 gl_FragColor=vec4(t.rgb*shade*exposure,t.a);
 #include <colorspace_fragment>
 }`,
  })
  const obj = new T.Mesh(geom, mat)
  obj.rotation.x = -Math.PI / 2
  return obj
}
export function material(b, map, empty) {
  const uniforms = {
    surface: { value: map },
    clouds: { value: empty },
    sunDir: { value: new T.Vector3() },
    enhance: { value: 1 },
    exposure: { value: 1 },
    drift: { value: 0 },
    rim: { value: new T.Color(b.id === 'earth' ? '#459aff' : b.color) },
    air: {
      value:
        b.id === 'earth'
          ? 0.99
          : b.giant || b.id === 'venus' || b.id === 'titan'
            ? 0.28
            : b.id === 'mars'
              ? 0.21
              : 0,
    },
  }
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 coord;varying vec3 normalW,eye;
 void main(){coord=uv;normalW=mat3(modelMatrix)*normal;eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D surface,clouds;uniform vec3 sunDir,rim;uniform float enhance,exposure,air,drift;
 varying vec2 coord;varying vec3 normalW,eye;
 void main(){
 vec3 N=normalize(normalW),V=normalize(eye);
 float mu=clamp(dot(N,V),0.,1.),d=dot(N,sunDir);
 vec3 base=texture2D(surface,coord).rgb;
 #ifdef SUN
 float noise=texture2D(surface,coord*3.+vec2(drift*.2,0.)).r;
 float s=clamp(dot(base,vec3(.45,.36,.05))*1.2+.42*(noise-.54),0.,1.);
 vec3 col=mix(vec3(1.,.084,.002),vec3(1.8,1.03,.22),pow(s,1.48))*(.78+.38*mu);
 col+=pow(1.-mu,4.)*vec3(1.,.78,.24);
 col=mix(mix(col,vec3(1.35,1.18,.89),.51),col,enhance);
 #else
 float gloss=0.;
 #ifdef EARTH
 float cloud=texture2D(clouds,coord+vec2(drift,0.)).r;
 gloss=smoothstep(.015,.13,base.b-base.r)*(1.-cloud)*pow(max(0.,dot(reflect(-sunDir,N),V)),42.)*.47;
 base=mix(base*vec3(.82,1.08,1.25),vec3(1.),clamp(pow(cloud,1.5)*.91,0.,1.));
 #endif
 #ifdef NEPTUNE
 base=mix(vec3(.34,.7,.84)*(.51+base.b*.65),base,enhance*.78);
 #endif
 float diffuse=pow(max(0.,d),.78);
 vec3 col=base*(.019+.12*enhance+diffuse*(1.22+.25*enhance))+gloss;
 col+=rim*air*pow(1.-mu,2.65)*smoothstep(-.36,.28,d)*1.8;
 col+=base*.13*pow(1.-mu,3.)*enhance;
 #endif
 gl_FragColor=vec4(col*exposure,1.);
 #include <colorspace_fragment>
 }`,
    defines: { [b.id.toUpperCase()]: 1 },
  })
}
