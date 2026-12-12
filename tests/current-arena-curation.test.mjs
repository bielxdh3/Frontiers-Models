import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>readFileSync(p,'utf8');
const R='benchmarks/racing/', O='benchmarks/solar-system/';
const r=JSON.parse(read(R+'RUNS.json')),o=JSON.parse(read(O+'RUNS.json'));
const archivedR=['gpt-astra-6.2-v3.4.1','gemini-4-hydrogen-v3.4'];
const archivedO=['gpt-6-astra-max-frontier-v2','fable-5.1-frontier-v2'];
test('retired Racing and Orbitarium runs remain archived but not featured',()=>{
 assert.equal(r.current_arena.length,7);
 assert.equal(o.current_arena.length,5);
 assert.ok(r.superseded_runs.includes(archivedR[0]));
 assert.ok(r.non_frontier_runs.includes(archivedR[1]));
 for(const [catalog,base,ids] of [[r,R,archivedR],[o,O,archivedO]]){
  for(const id of ids){
   assert.ok(!catalog.current_arena.includes(id));
   const x=catalog.runs.find(x=>x.id===id);
   assert.ok(x.live_url);
   const p=base+(x.archive_path||x.target_path);
   assert.match(execFileSync('git',['ls-tree','HEAD',p],{encoding:'utf8'}),/^040000 tree /);
   assert.ok(!read('assets/frontier-models-hero-v7.svg').includes('data-model="'+id+'"'));
  }
 }
 for(const id of archivedO) assert.ok(o.non_frontier_or_outdated.includes(id));
});
test('all Racing showcase labels omit the default V4 suffix and identify earlier versions',()=>{
 for(const p of ['README.md','README-PT-BR.md',R+'README.md',R+'README-PT-BR.md']){
  const s=read(p);
  const start=s.indexOf(p.includes('PT-BR')?'| Modelo atual |':'| Current model |');
  const current=s.slice(start,s.indexOf('\n\n',start));
  assert.doesNotMatch(current,/\(V4\.0\)|GPT-6\.2 Astra|Gemini 4 Hydrogen/);
  assert.match(current,/\*\*Opus 5\.5 \(V3\.4\)\*\*/);
  assert.match(current,/\*\*GPT-6\.2 Sol \(V3\.5\)\*\*/);
  assert.match(current,/\*\*Gemini 4 Neon \(V3\.5\)\*\*/);
  assert.match(current,/\*\*Fable 5\.2\*\*/);
  assert.match(s,/\*\*GPT-6\.2 Astra \(V3\.4\.1\)\*\*/);
  assert.match(s,/\*\*Gemini 4 Hydrogen \(V3\.4\)\*\*/);
 }
});
