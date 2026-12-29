import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const base='benchmarks/solar-system/';
const catalog=JSON.parse(readFileSync(base+'RUNS.json','utf8'));
const id='fable-5.2-source';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
test('Fable 5.2 Orbitarium preserves the exact 1,479-file source and prior Fable run',()=>{
 const r=catalog.runs.find(r=>r.id===id);
 assert.ok(r && catalog.current_arena.includes(id));
 assert.ok(catalog.non_frontier_or_outdated.includes('fable-5.1-frontier-v2') && !catalog.current_arena.includes('fable-5.1-frontier-v2'));
 assert.equal(r.prompt,null);
 assert.equal(r.live_url,'https://orbitarium-fable-5.2.biel.dev.br/');
 assert.equal(r.site_status,'owner-provided-url-reachability-not-independently-verified');
 const m=JSON.parse(readFileSync(base+r.manifest,'utf8'));
 assert.equal(m.file_count,1479);
 assert.equal(m.files.length,1479);
 assert.equal(m.total_bytes,47935500);
 assert.equal(m.files.reduce((a,f)=>a+f.bytes,0),m.total_bytes);
 assert.ok(m.files.every(f=>/^[a-f0-9]{64}$/.test(f.sha256)));
 assert.equal(git('rev-parse','HEAD:'+base+r.target_path).trim(),'11b045feddac9af021f2d3cd0ee8af3fd3759a6b');
 assert.equal(m.source_tree,r.source_tree);
 assert.deepEqual(git('ls-tree','-r','-z','HEAD:'+base+r.target_path).split('\0').filter(Boolean),m.files.map(f=>f.mode+' blob '+f.git_blob_sha1+'\t'+f.path));
 assert.deepEqual(m.lfs_pointer_paths,[]);
});
test('Fable-only metrics exclude Haiku usage and cost but label session-wide time',()=>{
 const m=catalog.runs.find(r=>r.id===id).execution_metrics;
 const {total,...parts}=m.tokens;
 assert.equal(total,91740955);
 assert.equal(Object.values(parts).reduce((a,b)=>a+b,0),total);
 assert.equal(m.tokens.input_uncached+m.tokens.cache_read+m.tokens.cache_creation,m.input_total_including_cache);
 assert.equal(m.thinking_tokens_included_in_output,667849);
 assert.equal(m.cost_usd,'134.32207020');
 assert.equal(m.session_elapsed_seconds,25845.358);
 assert.equal(m.model_only_duration_seconds,null);
 assert.equal(m.reasoning_effort,'max');
 for(const p of ['README.md','README-PT-BR.md',base+'README.md',base+'README-PT-BR.md']){
  const row=readFileSync(p,'utf8').split('\n').find(l=>l.startsWith('|')&&l.includes('**Fable 5.2 (V2)**')&&l.includes('runs/fable-5.2/source/'));
  assert.match(row,/91[.,]74.*7h 10m.*134[.,]32/);
  assert.ok(row.includes('runs/fable-5.2/source/'));
  assert.match(row,/\((session|sessão)\)/);
 }
});
