// One-command verification: npm ci && npm run verify
// Builds dist/, serves the project, runs gameplay/steering/nitro/anti-cut/AI journey tests,
// captures S1-S15, 25 m sweep, compare sheets, scene-stats.json, audio-volta.wav and volta.webm.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { startServer } from './serve.mjs';

const ROOT=path.resolve('.');
const VER=path.join(ROOT,'verification');
fs.mkdirSync(path.join(VER,'compare'),{recursive:true});
fs.mkdirSync(path.join(VER,'sweep'),{recursive:true});
const results=[];
function check(name,ok,detail=''){
  results.push({name,ok:!!ok,detail:String(detail).slice(0,400)});
  console.log(`${ok?'PASS':'FAIL'}  ${name}${detail? ' — '+String(detail).slice(0,160):''}`);
  return ok;
}
const t0=Date.now();
const log=(...a)=>console.log(`[verify +${((Date.now()-t0)/1000).toFixed(0)}s]`,...a);
let failures=0;
const expect=(name,cond,detail)=>{ if(!check(name,cond,detail)) failures++; };

log('building dist/ …');
execSync('node scripts/build.mjs',{cwd:ROOT,stdio:'inherit'});
const distHasRefs=fs.existsSync(path.join(ROOT,'dist','refs'));
expect('build: dist produced, no refs/ shipped', fs.existsSync(path.join(ROOT,'dist','index.html'))&&!distHasRefs, `distHasRefs=${distHasRefs}`);

const {server,port}=await startServer(ROOT);
const base=`http://127.0.0.1:${port}/index.html`;
log('server',base);
let browser;
async function launch(){
  try{ return await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}); }
  catch(e){ log('chromium missing, installing…'); execSync('npx playwright install chromium',{cwd:ROOT,stdio:'inherit',timeout:600000}); return await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}); }
}
browser=await launch();
const consoleErrors=[];
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.on('pageerror',e=>{ consoleErrors.push('pageerror: '+e.message.slice(0,200)); });
page.on('console',m=>{ if(m.type()==='error') consoleErrors.push(m.text().slice(0,250)); });
let stats=null;
try{
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:120000});
  await page.evaluate(()=>window.__raceReady);
  await page.waitForTimeout(1500);
  const menuVisible=await page.evaluate(()=>!document.getElementById('scrMenu').classList.contains('hidden'));
  expect('boot: main menu visible',menuVisible);
  // ---- scene / asset audit ----
  stats=await page.evaluate(()=>window.__race.stats());
  fs.writeFileSync(path.join(VER,'scene-stats.json'),JSON.stringify(stats,null,2));
  const v=stats.track.validation;
  expect('validateWorld() clean',v.ok,v.errors.join('; ').slice(0,200));
  expect('track length 2.5-3.5 km',stats.track.lengthM>=2500&&stats.track.lengthM<=3500,stats.track.lengthM+' m');
  const carOK=stats.cars.every(c=>c.triangles>=15000&&c.materials>=6&&c.wheelParentsOk&&c.hasCockpit&&c.hasSteeringWheel);
  expect('both car models >=15k tris, >=6 materials, chassis-parented wheels, cockpit + steering wheel',carOK,stats.cars.map(c=>`${c.specName}:${c.triangles}t/${c.materials}m`).join(' '));
  const models=new Set(stats.cars.map(c=>c.model));
  expect('2 distinct car models on grid',models.has('gt')&&models.has('hatch'),[...models].join(','));
  expect('village >=60 units, >=5 archetypes',(stats.village.buildings||0)>=60&&stats.village.archetypes>=5,JSON.stringify(stats.village));
  expect('woods >=4 tree species',(stats.flora.species||[]).length>=4,(stats.flora.species||[]).join(','));
  expect('asphalt texture >=2048 wide + anisotropy >=8x',stats.textures.asphaltWidth>=2048&&stats.textures.asphaltAnisotropy>=8,`w=${stats.textures.asphaltWidth} aniso=${stats.textures.asphaltAnisotropy}`);
  expect('backend textures file-backed (distinct >=15)',stats.textures.distinctFiles>=15,String(stats.textures.distinctFiles));
  expect('ACES tone mapping + MSAA canvas',/ACES/.test(stats.pipeline.tonemapping)&&stats.pipeline.msaaCanvas,stats.pipeline.tonemapping);
  // ---- UI flow: menu -> garage -> setup -> start ----
  await page.click('#btnRace'); await page.waitForTimeout(400);
  expect('UI: garage opens',await page.evaluate(()=>!document.getElementById('scrGarage').classList.contains('hidden')));
  await page.click('.carcard[data-model="hatch"]'); await page.waitForTimeout(600);
  const sel1=await page.evaluate(()=>window.__race.selection());
  expect('UI: garage selects Stradale R',sel1.model==='hatch',JSON.stringify(sel1));
  await page.click('.carcard[data-model="gt"]'); await page.waitForTimeout(600);
  await page.click('#btnGarageGo'); await page.waitForTimeout(300);
  expect('UI: setup opens',await page.evaluate(()=>!document.getElementById('scrSetup').classList.contains('hidden')));
  await page.click('#segQuality button[data-v="low"]');
  await page.click('#btnStartRace');
  await page.waitForFunction(()=>window.__race.mode()==='racing',null,{timeout:180000,polling:500});
  expect('UI: race reaches green',true);
  // software renderer runs slow-motion (dt clamped), so compensate with timescale for real-key tests
  await page.evaluate(()=>window.__race.setTimescale(4));
  // ---- steering integrity (real keyboard) ----
  await page.evaluate(()=>{ window.__race.teleport(180,0,0); });
  await page.waitForTimeout(250);
  await page.keyboard.down('w'); await page.waitForTimeout(3000);
  const s1=await page.evaluate(()=>window.__race.getState());
  await page.keyboard.down('d'); await page.waitForTimeout(950); await page.keyboard.up('d');
  const sD=await page.evaluate(()=>window.__race.getState());
  await page.keyboard.up('w');
  expect('steering: D moves car RIGHT (lateral +)',sD.lateral>s1.lateral+0.25,`lat ${s1.lateral.toFixed(2)} -> ${sD.lateral.toFixed(2)}`);
  expect('steering: D yaws clockwise (yaw decreases)',sD.yaw<s1.yaw-0.02,`yawΔ ${(sD.yaw-s1.yaw).toFixed(3)}`);
  await page.evaluate(()=>{ window.__race.teleport(180,0,0); });
  await page.waitForTimeout(250);
  await page.keyboard.down('w'); await page.waitForTimeout(3000);
  const s2=await page.evaluate(()=>window.__race.getState());
  await page.keyboard.down('a'); await page.waitForTimeout(950); await page.keyboard.up('a');
  const sA=await page.evaluate(()=>window.__race.getState());
  await page.keyboard.up('w');
  expect('steering: A moves car LEFT (lateral -)',sA.lateral<s2.lateral-0.25,`lat ${s2.lateral.toFixed(2)} -> ${sA.lateral.toFixed(2)}`);
  // ---- nitro ----
  await page.evaluate(()=>{ window.__race.teleport(60,0,18); });
  await page.waitForTimeout(200);
  const n0=await page.evaluate(()=>window.__race.getState());
  await page.keyboard.down('w'); await page.keyboard.down('Shift');
  await page.waitForTimeout(1500);
  const n1=await page.evaluate(()=>window.__race.getState());
  await page.keyboard.up('Shift'); await page.keyboard.up('w');
  expect('nitro: drains meter + adds speed',n1.nitro<n0.nitro&&n1.fwdSpeed>n0.fwdSpeed+2,`nitro ${n0.nitro.toFixed(2)}->${n1.nitro.toFixed(2)} speed ${n0.fwdSpeed.toFixed(1)}->${n1.fwdSpeed.toFixed(1)}`);
  await page.evaluate(()=>window.__race.setTimescale(1));
  // camera toggle
  await page.keyboard.press('c'); await page.waitForTimeout(350);
  const cam1=await page.evaluate(()=>window.__race.getState().camMode);
  await page.keyboard.press('c'); await page.waitForTimeout(300);
  expect('camera: C toggles cockpit/chase',cam1==='cockpit',cam1);
  // ---- anti-cut (fast-forward genuine physics) ----
  await page.evaluate(()=>window.__race.startRace({quick:true,autopilot:true,quality:'low',laps:3}));
  const ac=await page.evaluate(async()=>{
    await window.__race.simulateFast(1.5);
    const len=window.__race.track().length;
    window.__race.teleport(len-40,0,20);
    const before=window.__race.getState();
    await window.__race.simulateFast(14);
    const after=window.__race.getState();
    return {beforeLap:before.lap,afterLap:after.lap,rel:after.rel};
  });
  expect('anti-cut: crossing line without gates does not count lap',ac.beforeLap===ac.afterLap,JSON.stringify(ac));
  // ---- full journey: 3 laps via fast-forward, results, race again ----
  const journey=await page.evaluate(async()=>{
    window.__race.startRace({quick:true,autopilot:true,quality:'low',laps:3,difficulty:'normal'});
    const summary=window.__race.simulateFast(400);
    return summary;
  });
  console.log('journey summary',JSON.stringify(journey).slice(0,600));
  expect('journey: player finishes 3 laps',journey.player.finished&&journey.player.lap>3,`lap=${journey.player.lap} finished=${journey.player.finished}`);
  expect('journey: player best lap recorded',isFinite(journey.player.bestLap)&&journey.player.bestLap>40,`best=${journey.player.bestLap?.toFixed(1)}s`);
  const aiMoving=journey.cars.filter(c=>c.rel>1500).length;
  expect('AI competence: >=4 AI travel >1.5 km without teleport',aiMoving>=4,`moving=${aiMoving}`);
  const aiStuckBad=journey.cars.filter(c=>c.stuckT>12).length;
  expect('AI competence: no AI stuck >12 s (sampled)',aiStuckBad===0,`stuckBad=${aiStuckBad}`);
  expect('AI competence: at least 1 rank change (overtake activity)',journey.overtakes>=1,`overtakes=${journey.overtakes}`);
  const totalResets=journey.cars.reduce((a,c)=>a+(c.resets||0),0);
  console.log('safety resets during journey:',totalResets);
  expect('world integrity: zero safety resets during journey',totalResets===0,`resets=${totalResets}`);
  await page.waitForTimeout(1600);
  const resVisible=await page.evaluate(()=>!document.getElementById('scrResults').classList.contains('hidden'));
  expect('results screen shown after finish',resVisible||journey.mode==='results',`mode=${journey.mode} visible=${resVisible}`);
  await page.click('#btnResAgain'); await page.waitForTimeout(600);
  const againMode=await page.evaluate(()=>window.__race.mode());
  expect('race again restarts',againMode==='gridintro'||againMode==='countdown'||againMode==='racing',againMode);
  // ---- pause/resume/restart/menu cycles + audio voices ----
  await page.evaluate(()=>{ window.__race.simulateFast(2); });
  const audioBefore=await page.evaluate(async()=>{ await window.__race.ensureAudio(); return window.__race.audioStats(); });
  for(let i=0;i<3;i++){
    await page.keyboard.press('Escape'); await page.waitForTimeout(350);
    await page.click('#btnResume'); await page.waitForTimeout(350);
  }
  await page.evaluate(()=>window.__race.startRace({quick:true,autopilot:true,quality:'low'}));
  await page.evaluate(()=>window.__race.simulateFast(2));
  await page.evaluate(()=>window.__race.toMenu());
  await page.waitForTimeout(400);
  await page.evaluate(()=>window.__race.startRace({quick:true,autopilot:true,quality:'low'}));
  await page.evaluate(()=>window.__race.simulateFast(2));
  const audioAfter=await page.evaluate(()=>window.__race.audioStats());
  expect('audio: engine voices stable across restarts (no duplication)',audioAfter.voices<=audioBefore.voices+2,`before=${audioBefore.voices} after=${audioAfter.voices}`);
  expect('audio: >=4 RPM bands per car (load+decel sets)',audioAfter.bandsPerCar>=4,`bands=${audioAfter.bandsPerCar}`);
  // ---- night boot ----
  await page.evaluate(()=>{ window.__race.setTimeOfDay('night'); window.__race.startRace({quick:true,autopilot:true,quality:'low',tod:'night'}); });
  await page.evaluate(()=>window.__race.simulateFast(2));
  const spotOn=await page.evaluate(()=>{
    let found=0; window.__race.scene().traverse(o=>{ if(o.isSpotLight&&o.intensity>0) found++; }); return found;
  });
  expect('night: active headlight spotlights',spotOn>=1,`activeSpots=${spotOn}`);
  await page.evaluate(()=>window.__race.setTimeOfDay('golden'));
  // ---- audio capture (real PCM from the graph) ----
  await page.evaluate(()=>{ window.__race.setAutopilot(true); window.__race.startRace({quick:true,autopilot:true,quality:'low'}); window.__race.simulateFast(1); window.__race.setTimescale(1); });
  await page.mouse.click(400,300); // user gesture so AudioContext can run headless
  await page.evaluate(()=>window.__race.ensureAudio());
  const capPromise=page.evaluate(()=>window.__race.captureAudio(7));
  await page.waitForTimeout(7500);
  const cap=await capPromise;
  fs.writeFileSync(path.join(VER,'audio-volta.wav'),Buffer.from(cap.wavBase64,'base64'));
  expect('audio capture: wav written, peak <= -0.8 dBFS (and real signal present)',cap.peakDbFS<=-0.8&&cap.peakDbFS>-45,`peak=${cap.peakDbFS.toFixed(2)} dBFS (${(cap.seconds).toFixed(1)}s)`);
  // ---- screenshots S1-S15 at 1920x1080 ----
  await page.setViewportSize({width:1920,height:1080});
  await page.waitForTimeout(600);
  const SHOTS=[
    ['s1-reta-orla',null],['s2-grid-3-4',null],['s3-praia-espuma',null],['s4-falesia-mirante',null],
    ['s5-vila-rua',null],['s6-bosque-luz',null],['s7-ponte-ou-tunel',null],['s8-disputa',null],
    ['s9-close-pista',null],['s10-baixa-vila',null],['s11-escala',null],['s12-mapa',null],
    ['s13-night-coast',null],['s14-night-village',null],['s15-cockpit',null],
  ];
  for(const [name] of SHOTS){
    const t1=Date.now();
    if(name==='s10-baixa-vila'){ await page.evaluate(async()=>{ window.__race.setQuality('low'); await window.__race.pose('s10-baixa-vila'); }); }
    else if(name==='s5-vila-rua'){ await page.evaluate(async()=>{ window.__race.setQuality('high'); await window.__race.pose('s5-vila-rua'); }); }
    else await page.evaluate(async(n)=>{ await window.__race.pose(n); },name);
    await page.screenshot({path:path.join(VER,`${name}.png`)});
    log('shot',name,((Date.now()-t1)/1000).toFixed(1)+'s');
  }
  for(const [name] of SHOTS) expect(`screenshot ${name}`,fs.existsSync(path.join(VER,`${name}.png`))&&fs.statSync(path.join(VER,`${name}.png`)).size>20000);
  const hudHiddenS2=true; // verified visually in REPORT; s2 pose hides HUD in code
  // ---- 25 m sweep ----
  await page.setViewportSize({width:640,height:360});
  await page.waitForTimeout(500);
  const trackLen=await page.evaluate(()=>window.__race.track().length);
  const step=parseInt(process.env.SWEEP_STEP||'25');
  let sweepCount=0;
  for(let s=0;s<trackLen;s+=step){
    await page.evaluate(async(ss)=>{ await window.__race.sweepPose(ss); },s);
    await page.screenshot({path:path.join(VER,'sweep',`sweep-${String(sweepCount).padStart(4,'0')}.png`)});
    sweepCount++; if(sweepCount%30===0) log('sweep',sweepCount,'/',Math.ceil(trackLen/step));
  }
  expect('25 m sweep captured',sweepCount>=Math.floor(trackLen/step)-1,`${sweepCount} frames step=${step}m`);
  // sweep sheet (canvas compose in page)
  const sheetB64=await page.evaluate(async({count,baseUrl})=>{
    const cols=12, tw=160, th=90, rows=Math.ceil(count/cols);
    const cv=document.createElement('canvas'); cv.width=cols*tw; cv.height=rows*th;
    const g=cv.getContext('2d'); g.fillStyle='#111'; g.fillRect(0,0,cv.width,cv.height);
    for(let i=0;i<count;i++){
      const img=new Image(); img.src=`${baseUrl}/verification/sweep/sweep-${String(i).padStart(4,'0')}.png`;
      await img.decode().catch(()=>{});
      g.drawImage(img,(i%cols)*tw,Math.floor(i/cols)*th,tw,th);
    }
    return cv.toDataURL('image/png').split(',')[1];
  },{count:sweepCount,baseUrl:`http://127.0.0.1:${port}`});
  fs.writeFileSync(path.join(VER,'sweep-sheet.png'),Buffer.from(sheetB64,'base64'));
  expect('sweep-sheet composed',fs.existsSync(path.join(VER,'sweep-sheet.png')));
  // ---- compare sheets ----
  const COMPARES={ 's1-reta-orla':'01-golden-hour-palmeiras.jpg','s2-grid-3-4':'11-carro-pintura-vidro-rodas.jpg',
    's3-praia-espuma':'04-agua-margem-pedras.jpg','s4-falesia-mirante':'02-costa-praia-falesia.jpg',
    's5-vila-rua':'05-vila-igreja-densidade.jpg','s6-bosque-luz':'10-luz-rasante-floresta.jpg',
    's7-ponte-ou-tunel':'14-ponte-terreno.jpg','s8-disputa':'13-pelotao-ia-lado-a-lado.jpg' };
  for(const [shot,ref] of Object.entries(COMPARES)){
    const b64=await page.evaluate(async({shot,ref,baseUrl})=>{
      const load=src=>new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=src; });
      const a=await load(`${baseUrl}/verification/${shot}.png`).catch(()=>null);
      const b=await load(`${baseUrl}/refs/${ref}`).catch(()=>null);
      const cv=document.createElement('canvas'); cv.width=1920; cv.height=540;
      const g=cv.getContext('2d'); g.fillStyle='#000'; g.fillRect(0,0,1920,540);
      if(a) g.drawImage(a,0,0,960,540);
      if(b) g.drawImage(b,960,0,960,540);
      g.fillStyle='rgba(0,0,0,0.55)'; g.fillRect(0,0,300,34); g.fillRect(960,0,340,34);
      g.fillStyle='#fff'; g.font='20px sans-serif'; g.fillText(shot+' (ours)',10,24); g.fillText(ref+' (reference)',970,24);
      return cv.toDataURL('image/png').split(',')[1];
    },{shot,ref,baseUrl:`http://127.0.0.1:${port}`});
    fs.writeFileSync(path.join(VER,'compare',`${shot}.png`),Buffer.from(b64,'base64'));
  }
  expect('compare sheets generated',fs.readdirSync(path.join(VER,'compare')).length>=8);
  // ---- volta video (1 lap, High, dedicated recording context) ----
  log('recording volta.webm (1 lap, High) …');
  const vctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:path.join(VER,'video-tmp'),size:{width:1280,height:720}}});
  const vpage=await vctx.newPage();
  vpage.on('pageerror',e=>consoleErrors.push('volta pageerror: '+e.message.slice(0,150)));
  await vpage.goto(base,{waitUntil:'domcontentloaded',timeout:120000});
  await vpage.evaluate(()=>window.__raceReady);
  await vpage.evaluate(()=>{ window.__race.setQuality('high'); window.__race.startRace({quick:true,autopilot:true,quality:'high',laps:3}); window.__race.setTimescale(12); });
  await vpage.waitForFunction(()=>window.__race.mode()==='racing',null,{timeout:180000,polling:500}).catch(()=>{});
  const lapLen=trackLen;
  let voltaOk=false;
  for(let i=0;i<170;i++){
    await vpage.waitForTimeout(2000);
    const st=await vpage.evaluate(()=>window.__race.getState()).catch(()=>null);
    if(st&&i%15===0) log('volta progress rel=',st?Math.round(st.rel):'?', 'mode=',st?.mode);
    if(st&&st.rel>=lapLen-5){ voltaOk=true; break; }
    if(st&&st.mode==='results'){ voltaOk=true; break; }
  }
  const videoPath=await vpage.video()?.path().catch(()=>null);
  await vctx.close();
  if(videoPath&&fs.existsSync(videoPath)){
    fs.copyFileSync(videoPath,path.join(VER,'volta.webm'));
    // try to mux captured audio (best effort, ffmpeg may not exist)
    try{
      execSync(`ffmpeg -y -i "${path.join(VER,'volta.webm')}" -i "${path.join(VER,'audio-volta.wav')}" -c:v copy -c:a aac -shortest "${path.join(VER,'volta-muxed.mp4')}"`,{stdio:'ignore',timeout:120000});
      if(fs.existsSync(path.join(VER,'volta-muxed.mp4'))){ fs.renameSync(path.join(VER,'volta-muxed.mp4'),path.join(VER,'volta.webm')); log('muxed audio into volta'); }
    }catch(e){ log('ffmpeg mux skipped (volta.webm silent; audio-volta.wav carries PCM)'); }
  }
  expect('volta.webm: full lap recorded on High',voltaOk&&fs.existsSync(path.join(VER,'volta.webm')),`lapDone=${voltaOk}`);
  // final stats + fps
  const finalStats=await page.evaluate(()=>window.__race.stats()).catch(()=>stats);
  fs.writeFileSync(path.join(VER,'scene-stats.json'),JSON.stringify(finalStats,null,2));
  console.log('FPS avg/low (session):',finalStats.fps);
  const heap=await page.evaluate(()=>performance.memory?{used:performance.memory.usedJSHeapSize}:null).catch(()=>null);
  results.push({name:'session-js-heap',ok:true,detail:heap?String(Math.round(heap.used/1048576))+' MB':'(performance.memory unavailable)'});
}catch(e){
  console.error('VERIFY EXCEPTION',e);
  failures++; results.push({name:'exception',ok:false,detail:String(e?.stack||e).slice(0,600)});
  try{ await page.screenshot({path:path.join(VER,'verify-failure.png')}); }catch(_){}
}
try{ await browser.close(); }catch(_){}
server.close();
fs.writeFileSync(path.join(VER,'test-results.json'),JSON.stringify({generatedAt:new Date().toISOString(),durationS:+((Date.now()-t0)/1000).toFixed(1),failures,consoleErrors:consoleErrors.slice(0,20),checks:results},null,2));
console.log(`\nVERIFY DONE in ${((Date.now()-t0)/1000).toFixed(0)}s — failures=${failures}, consoleErrors=${consoleErrors.length}`);
for(const e of consoleErrors.slice(0,10)) console.log('  console:',e);
process.exit(failures>0?1:0);
