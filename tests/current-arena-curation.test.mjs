import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>readFileSync(p,'utf8');
const R='benchmarks/racing/', O='benchmarks/solar-system/';
const r=JSON.parse(read(R+'RUNS.json')),o=JSON.parse(read(O+'RUNS.json'));
const archivedR=["opus-5.5-v3.4", "fable-5.2-v3.4.1", "gpt-astra-6.2-v3.4.1", "gpt-6-astra-v3.4", "gpt-6.1-sol-v3.4", "gemini-4-argon-v3.4", "gemini-4-hydrogen-v3.4"];
const archivedO=['gpt-6-astra-max-frontier-v2','fable-5.1-frontier-v2','gpt-6.3-astra-max-source','gpt-6.3-astra-persistent-source','gpt-6.1-sol-source','grok-4.7-solar-source'];
test('retired Racing and Orbitarium runs remain archived but not featured',()=>{
 assert.equal(r.current_arena.length,7);
 assert.equal(o.current_arena.length,6);
 assert.ok(o.current_arena.includes('gpt-6.3-astra-persistent-v3-source'));
 assert.deepEqual(r.superseded_runs,archivedR);
 assert.deepEqual(r.non_frontier_runs,["gemini-3.8-v3.4", "sonnet-5.5-v3.4", "muse-ember-1.1-v4", "gemini-4-helium-v4"]);
 assert.deepEqual(r.open_weight_leader_runs,["kimi-k3.1-pro-v4"]);
 for(const id of archivedR) assert.equal(r.runs.find(x=>x.id===id).role,'outdated-frontier-run');
 for(const [catalog,base,ids] of [[r,R,archivedR],[o,O,archivedO]]){
  for(const id of ids){
   assert.ok(!catalog.current_arena.includes(id));
   const x=catalog.runs.find(x=>x.id===id);
   assert.ok(x.live_url || x.site_status?.startsWith('owner-reported-deleted-'));
   const p=base+(x.archive_path||x.target_path);
   assert.match(execFileSync('git',['ls-tree','HEAD',p],{encoding:'utf8'}),/^040000 tree /);
   assert.ok(!read('assets/frontier-models-hero-v7.svg').includes('data-model="'+id+'"'));
  }
 }
 for(const id of archivedO) assert.ok(o.non_frontier_or_outdated.includes(id));
});
test('all Racing showcase labels omit the default V4 suffix and identify earlier versions',()=>{
 for(const p of ['README.md','README-PT-BR.md',R+'README.md',R+'README-PT-BR.md']){
  const s=read(p).replace(/\r\n/g,'\n');
  const start=s.indexOf(p.includes('PT-BR')?'| Modelo atual |':'| Current model |');
  const end=s.indexOf('\n\n',start);
  assert.ok(start>=0 && end>start,p+': current table exists');
  const current=s.slice(start,end);
  assert.doesNotMatch(current,/\(V4\.0\)|GPT-6\.2 Astra|Gemini 4 Hydrogen/);
  assert.doesNotMatch(current,/Opus 5\.5/);
  assert.match(current,/\*\*Opus 5\.6\*\*/);
  assert.match(current,/\*\*Sonnet 5\.6\*\*/);
  assert.match(current,/\*\*GPT-6\.2 Sol \(V3\.5\)\*\*/);
  assert.match(current,/\*\*Gemini 4 Neon \(V3\.5\)\*\*/);
  assert.match(current,/\*\*Fable 5\.2\*\*/);
  assert.match(s,/\*\*GPT-6\.2 Astra \(V3\.4\.1\)\*\*/);
  assert.match(s,/\*\*Gemini 4 Hydrogen \(V3\.4\)\*\*/);
 }
});

test('all seven outdated frontier runs share one archived section in both languages',()=>{
 for(const p of ['README.md','README-PT-BR.md',R+'README.md',R+'README-PT-BR.md']){
  const s=read(p), pt=p.includes('PT-BR');
  const archived=s.split(pt?'## Racing desatualizado / arquivado':'## Outdated / Archived Racing')[1]?.split('\n## ')[0];
  const nonfrontier=s.split(pt?'Racing não frontier':'Non-frontier Racing')[1]?.split('\n## ')[0];
  const openWeight=s.split(pt?'Líder de pesos abertos\n':'Open-weight leader\n')[1]?.split('\n## ')[0];
  assert.ok(archived && nonfrontier && openWeight,p);
  for(const id of archivedR){
   assert.ok(archived.includes(id+'/source/'),p+': '+id);
   assert.ok(!nonfrontier.includes(id+'/source/'),p+': '+id);
  }
  assert.equal(archived.split('\n').filter(l=>l.startsWith('|')&&l.includes('/source/')).length,7);
  assert.equal(nonfrontier.split('\n').filter(l=>l.startsWith('|')&&l.includes('/source/')).length,4);
  assert.equal(openWeight.split('\n').filter(l=>l.startsWith('|')&&l.includes('/source/')).length,1);
  assert.ok(openWeight.includes('kimi-k3.1-pro-v4/source/')&&!nonfrontier.includes('kimi-k3.1-pro-v4/source/'),p);
 }
});
