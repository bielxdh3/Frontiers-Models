import fs from 'node:fs'
import {labels,references,shot} from './compare.mjs'
const get=name=>JSON.parse(fs.readFileSync('verification/'+name+'.json','utf8'))
const f=(n,d=2)=>n.toFixed(d)
const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')+'.'+String(Math.floor(n*1000)%1000).padStart(3,'0')
const stamp=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0')
const critique=[
 '',
 'The camera sits behind the spoiler instead of low at the side. The palms have more open crowns than 01. The sea takes up a thinner band and the headland is hazier than in 02. The flags cast much straighter shadows.',
 '11 shows the rear three-quarter view while the requested grid pose shows the nose. The Veloce has a narrower, flatter wing and more exposed brake rotors. Its paint reflects wider bands of sky and fewer small building details. The windshield reveals a helmet and buckets through darker glass.',
 'The camera is close to the high-tide mark rather than high over the bay in 02. The beach has fewer distinct tire tracks. The water is more cyan than 04. The whitewater comes from waves at rocks and the shore, without the broad wheel spray in 04.',
 'The foreground is a paved shelf with a guardrail. The reference has a loose dirt descent. The cove is narrower, the far shore is more strongly veiled by haze, and the rock formations have less fine fracture detail than 02.',
 'The bell tower is square with a tiled spire, whereas 05 shows an open arch. The stone courses and window spacing repeat more regularly than in 06. The camera looks along a bend and shows less wall streaking than the side-on pan in 07. The shop awnings are more saturated.',
 'The descent in 08 has more understory reaching across the road. Pine silhouettes here are flatter across the crown. There is less suspended dust, and 10 shows much stronger shafts through the canopy. Our pavement has a narrower sun streak.',
 '14 looks across the valley from outside the road. This viewpoint shows the deck from the entry. The metal through-arches interrupt the sky, the spans are much shorter, and the abutments are exposed stone rather than long concrete piers.',
 'The view follows the cars from behind while 09 and 13 look back at their noses. Palms replace the amber broadleaf canopy. The outer cars are spread further apart than 13. Speed streaking is weaker than the road-edge blur in 09.',
 'The low view isolates the weathered line, stone shoulder, rail posts and asphalt aggregate. The repeating concrete sections are easiest to see here.',
 'The S5 transform is reused. Reduced internal resolution softens the window frames and flag edges. The near facades, tower and props remain present.',
 'The car is beside the entrance and street furniture. The framed opening is about 2.3 m high. The car rests on the crossfall at the edge of the street.',
 'Orthographic view with the start straight along the top edge. The loop, the hairpin, all three village rows and the bridge alignment are visible.',
 'The pool in front of the player and the red pavement glow behind are separate from the reflected moon on the sea. The star field is fixed.',
 'Alternating light and dark rooms, amber lamps and cool headlights are visible. Street lights are pooled by proximity, which limits distant pavement illumination.',
 'The digital cluster is visible above the turning wheel. The roof header occupies more of the upper frame than in chase view. The side glass is suppressed from the driver position.'
]
function fpsTable(metrics){
 return ['| Preset | Lighting | Internal pixels | Frames | Average FPS | 1% low FPS |','| --- | --- | ---: | ---: | ---: | ---: |',...metrics.map(r=>'| '+[r.low?'Low':'High',r.night?'Night':'Golden hour',r.width+' × '+r.height,r.frames,f(r.average),f(r.low1)].join(' | ')+' |')].join('\n')
}
export function report(errors,checks,performance){
 const status=errors.length?'**Failed checks**\n\n'+errors.map(v=>'- '+v).join('\n'):'**All automated checks in this run passed on the recorded machine.**'
 const title='# Cala d’Oro verification\n\n'+status+'\n\n'
 const log='## Test ledger\n\n'+checks.map(c=>'- '+(c.pass?'PASS':'FAIL')+' · '+c.label+' ('+f(c.seconds,1)+' s)').join('\n')+'\n\n'
 if(errors.length){
   fs.writeFileSync('verification/REPORT.md',title+log+'See [test log](tests.json) and [browser messages](console.json). Historical artifacts can remain after an interrupted run.\n')
   return
 }
 const scene=get('scene-stats'),world=scene.world,day=get('three-laps'),night=get('six-laps'),audio=get('audio'),controls=get('controls'),cycles=get('hygiene')
 const {steering}=controls,media=get('media'),handling=get('gates/handling'),samples=get('sweep'),cars=day.audit.cars.concat(night.audit.cars)
 const stats=performance||get('performance')
 const text=title+`**Hardware coverage is limited.** The current GPU is ${stats.gpu}. The reference RTX 3060 and an integrated graphics device were not measured here. The gamepad check uses synthetic standard-layout button and stick values. Comparisons and sweeps are visual evidence and do not establish parity with the commercial references.

[15-shot gallery](gallery.png) · [Full lap with sound](volta.webm) · [Post-limiter PCM](audio-volta.wav) · [Lap frames](lap-sheet.png) · [Track sweep](sweep-sheet.png) · [Gate history](GATES.md)

`+log+`## Race and handling

The script drives the real menu, submits the selected options, checks the grid and countdown, and drives with throttle, braking, steering and boost. The recorded chase lap runs on the browser clock. The remaining laps advance the same 120 Hz simulation faster than real time, checking contact every tick and sampling the chase solution at 30 Hz. Screenshots use deterministic grid and camera arrangements in the game renderer. The browser harness injects the test driver. It is absent from the game bundle.

| Journey | Player laps | Time | Passes between AI cars | Safety resets |
| --- | --- | ---: | ---: | ---: |
${[day,night].map((x,i)=>'| ['+(i?'Night':'Golden hour')+']('+(i?'six':'three')+'-laps.json) | '+x.audit.cars[0].lapTimes.map(t=>time(t)).join(' · ')+' | '+time(x.audit.time)+' | '+x.audit.passes.filter(p=>p.by&&p.of).length+' | '+x.audit.cars.reduce((n,c)=>n+c.resets.length,0)+' |').join('\n')}

The 0.6 s D input moved ${f(steering.d.lateral)} m right with ${f(steering.d.clockwise*180/Math.PI)}° clockwise yaw. A moved ${f(-steering.a.lateral)} m left. The arrow bindings produced the corresponding signs. Shift raised the post-test speed from ${f(steering.Control.speed*3.6)} to ${f(steering.ShiftLeft.speed*3.6)} km/h and reduced the meter to ${f(steering.ShiftLeft.amount*100,1)}%. Across the straight, the two cars gained ${handling.boost.map(v=>f(v.bonus)).join(' and ')} km/h at the top end. The same boosted speeds were used in the barrier contact test. The missed finish gate counted ${controls.antiCut.cut.laps} laps. A legal crossing counted ${controls.antiCut.legal}. [Browser control results](controls.json) · [Physics checks](gates/handling.json)

The two timed drives through the tightest bend stayed between ${f(Math.min(...handling.laps.map(l=>l.bendMin)))} and ${f(Math.max(...handling.laps.map(l=>l.bendMax)))} km/h. Across the races there were ${cars.reduce((n,c)=>n+c.wheelChecks,0).toLocaleString('en-US')} wheel checks. The greatest measured wheel-to-surface mismatch was ${f(Math.max(...cars.map(c=>c.maxWheelError)),4)} m. Minimum sampled chassis clearance was ${f(Math.min(...cars.map(c=>c.minimumClearance)),3)} m. Longest AI off-road interval was ${f(Math.max(...cars.filter(c=>c.id).map(c=>c.maxOff)),3)} s and longest stuck interval was ${f(Math.max(...cars.filter(c=>c.id).map(c=>c.maxStuck)),3)} s. The camera checks logged ${day.camera.clips+night.camera.clips} envelope violations. Contact and pass records are retained in the race logs. The test driver deliberately brushes the waterfront barrier to exercise the collision audio.

## World and renderer

The generation test cast ${world.groundTests.toLocaleString('en-US')} road probes on a ${f(world.length,3)} m loop. Maximum detected terrain intrusion was ${f(world.poke,4)} m. The maximum edge join difference was ${f(world.edgeStep*1000,2)} mm. Minimum bend radius was ${f(world.minRadius)} m, maximum bank ${f(world.bank)}° and maximum grade ${f(world.grade*100)}%. The climb gains ${f(scene.track.climb)} m. There are ${world.checkpoints} sequential gates and ${world.obstacles.toLocaleString('en-US')} registered obstacle and plant bases. The road and terrain heights are queried from the indexed render triangles. The bridge intentionally has a ravine below its deck.

The village has ${scene.village.units} units in tiers of ${Object.values(scene.village.tiers).join(', ')}. The architecture census includes ${Object.keys(scene.village.types).join(', ')}. The woods contain ${Object.entries(scene.flora).filter(([,o])=>o.z4>0&&o.stratum==='canopy').map(([name])=>name).join(', ')}, plus shrubs and groundcover.

${[...new Map(scene.cars.map(c=>[c.model,c])).values()].map(c=>'- '+c.model+' has '+c.triangles.toLocaleString('en-US')+' LOD0 triangles, '+c.materials+' materials, '+c.wheelHubs.length+' direct chassis hubs and '+c.interiorMeshes+' cabin meshes.').join('\n')}

The active High target uses ${scene.high.samples}× MSAA, ${scene.high.roadAnisotropy}× anisotropy, ACES filmic output, ambient occlusion at ${scene.high.ssaoResolution.join(' × ')} and ${scene.high.csm.length} PCF cascades at ${scene.high.csm[0].size.join(' × ')}. The test checks linked shader sources and draw counts in addition to scene nodes. ${scene.materials.length} named surface materials were inspected. The LCD uses a live instrument texture. Water, sky, lamps, glazing and particles have separate shaders or optical materials. [Live graph and renderer data](scene-stats.json) · [Source manifest](../ASSET-LICENSES.md)

## Sound

[Audio graph events](audio.json) · [Stream probe](media.json) · [Lifecycle checks](hygiene.json)

The post-limiter stereo PCM stream runs at ${audio.rate} Hz for ${f(media.duration)} seconds. Sample peak is **${f(media.peakDB)} dBFS**, with RMS ${f(audio.rmsDB)} dBFS. The maximum number of simultaneous voices during capture is ${audio.voices}. The player uses ${scene.audio.bands.filter(o=>o.mode==='load').length} stationary load bands and ${scene.audio.bands.filter(o=>o.mode==='off').length} coast bands. The five AI voices have independent panners. Gear changes adjust gain and pitch on already running buffers.

| First audible event | Offset in WAV |
| --- | --- |
${Object.entries({'shift':'Gear shift','nitro':'Nitro','slip':'Tire slip','impact':'Impact','bridge':'Bridge resonance','pass-by':'AI pass-by'}).map(([key,label])=>'| '+label+' | '+stamp(audio.events.find(e=>e.name===key).t)+' |').join('\n')}

| Restart cycle | Voices before | After restart | After menu | Collected heap in MiB |
| --- | ---: | ---: | ---: | ---: |
${cycles.map((v,i)=>'| '+[i+1,v.before,v.fresh.voices,v.clean.voices,f(v.clean.heap/1048576)].join(' | ')+' |').join('\n')}

## Village performance

${stats.cpu}, ${stats.gpu}, Chromium ${stats.browser}, ${stats.platform}. The browser viewport is 1920 × 1080. Each sample starts in Z3 with all five opponents active, following warm-up. The timer uses consecutive animation frames with the browser rate cap and GPU vertical sync disabled for measurement. Average FPS is frame count divided by elapsed wall time. The 1% low is 1,000 divided by the mean duration of the slowest one percent of frames in milliseconds. [Raw intervals](performance.json)

${fpsTable(stats.runs)}

## Visual review

The [sweep sheet](sweep-sheet.png) covers ${samples.length/2} positions on each preset in 25 m increments. High comes first, followed by Low. [Sweep index](sweep.json) · [Scripted poses](camera-poses.json)

On the inspected approaches the grid, line paint and sand drifts follow the pavement. I found no separated road decal or hollow stretch through the town. Around 525–600 m the first sweep showed a repeated pattern on the opposite bluff. I varied the cliff shelf and projection, added outcrops and inspected the corrected bend. The village is still visibly modular, especially around 1,925 m. The woods have thinner coverage on the distant slopes around 2,375 m. Low loses thin rail and canopy detail earlier. At this spacing a sweep can miss brief transitions between samples. The video is the continuous check. The static map shows the edge of the scenery footprint away from the course.

The paired images preserve the full frame at matching resolution. Reference numbers refer to the supplied comparison pack. These are visual judgments from development, separate from the machine checks.

${critique.slice(1).map((s,i)=>{const n=i+1;return '### [S'+n+']('+shot(n,'.')+')'+(references[n]?' · [comparison with '+references[n].map(r=>String(r).padStart(2,'0')).join(', ')+'](compare/s'+n+'.png)':'')+'\n\n'+s}).join('\n\n')}
`
 fs.writeFileSync('verification/REPORT.md',text)
 const gates=fs.readFileSync('scripts/gate-history.md','utf8')
 fs.writeFileSync('verification/GATES.md',gates+`
## P6 · Presets, performance and final verification

The early [performance baseline](gates/p6-performance.json) was below target. The first [distance and batching pass](gates/p6-batching.json) reduced draws but generated an [invalid simplified wheel bound](gates/p6-before-wheel-fix.json). Replaced tuple inputs with typed lathe points. Precompiled day, night and cockpit render paths. Corrected headlight exposure on nearby cars, reshaped nitro exhaust jets, expanded the shoreline survey and varied the opposite cliff faces. The final geometry scan found ${scene.renderer.invalid.length} invalid position buffers. The final [browser log](console.json) and [test ledger](tests.json) refer to the current build. [Full visual report](REPORT.md) · [Comparisons](compare/) · [Sweep](sweep-sheet.png)

${fpsTable(stats.runs)}

The measured hardware was ${stats.gpu}. An integrated GPU and a physical controller remain unverified. Earlier gate images are development snapshots.
`)
 const readme=fs.readFileSync('scripts/readme-template.md','utf8').replace('[[HW]]',stats.cpu+' · '+stats.gpu+' · Chromium '+stats.browser).replace('[[FPS]]',fpsTable(stats.runs))
 fs.writeFileSync('README.md',readme)
}
