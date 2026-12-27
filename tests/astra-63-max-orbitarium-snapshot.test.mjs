import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const base='benchmarks/solar-system/';
const catalog=JSON.parse(readFileSync(base+'RUNS.json','utf8'));
const id='gpt-6.3-astra-max-source';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
test('Astra MAX Orbitarium preserves exact source and all earlier current references',()=>{
 const r=catalog.runs.find(r=>r.id===id);
 assert.ok(r && !catalog.current_arena.includes(id) && catalog.non_frontier_or_outdated.includes(id));
 assert.ok(catalog.current_arena.includes('fable-5.2-source'));
 assert.ok(catalog.non_frontier_or_outdated.includes('gpt-6-astra-max-frontier-v2') && !catalog.current_arena.includes('gpt-6-astra-max-frontier-v2'));
 assert.equal(r.prompt,null);
 assert.equal(r.live_url,'https://orbitarium-gpt-6.3-astra-max.biel.dev.br/');
 assert.equal(r.site_status,'owner-provided-url-reachability-not-independently-verified');
 const m=JSON.parse(readFileSync(base+r.manifest,'utf8'));
 assert.equal(m.file_count,175);
 assert.equal(m.files.length,175);
 assert.equal(m.total_bytes,26496718);
 assert.equal(m.files.reduce((a,f)=>a+f.bytes,0),m.total_bytes);
 assert.ok(m.files.every(f=>/^[a-f0-9]{64}$/.test(f.sha256)));
 assert.equal(git('rev-parse','HEAD:'+base+r.target_path).trim(),'2c1d581cf8e45dc09a4a9c50132b987b62f3162d');
 assert.equal(m.source_tree,r.source_tree);
 assert.deepEqual(git('ls-tree','-r','-z','HEAD:'+base+r.target_path).split('\0').filter(Boolean),m.files.map(f=>f.mode+' blob '+f.git_blob_sha1+'\t'+f.path));
 assert.deepEqual(m.lfs_pointer_paths,[]);
});
test('Astra-only execution excludes publishing work and distinguishes quota observations',()=>{
 const m=catalog.runs.find(r=>r.id===id).execution_metrics;
 const {total,...parts}=m.tokens;
 assert.equal(total,28409099);
 assert.equal(Object.values(parts).reduce((a,b)=>a+b,0),total);
 assert.equal(m.tokens.input_uncached+m.tokens.cache_read,m.input_total_including_cache);
 assert.equal(m.reasoning_tokens_included_in_output,8800);
 assert.equal(m.project_elapsed_seconds,3536.838);
 assert.equal(m.active_minutes_estimate,null);
 assert.equal(m.quota_readings.five_hour_delta_percentage_points,32);
 assert.equal(m.quota_readings.weekly_delta_percentage_points,5);
 assert.match(m.quota_readings.attribution,/concurrent/);
 assert.equal(m.reasoning_effort,'max');
 for(const p of ['README.md','README-PT-BR.md',base+'README.md',base+'README-PT-BR.md']){
  const row=readFileSync(p,'utf8').split('\n').find(l=>l.startsWith('|')&&l.includes('**GPT-6.3 Astra MAX (V2)**')&&l.includes('runs/gpt-6.3-astra-max/source/'));
  assert.match(row,/Outdated|Desatualizado/);
  assert.ok(row.includes('runs/gpt-6.3-astra-max/source/'));
 }
});
