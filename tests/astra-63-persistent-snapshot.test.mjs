import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const base='benchmarks/racing/';
const catalog=JSON.parse(readFileSync(base+'RUNS.json','utf8'));
const id='gpt-6.3-astra-persistent-v4';
const run=catalog.runs.find(r=>r.id===id);
test('Astra Persistent has a complete pinned archive manifest',()=>{
 assert.ok(catalog.current_arena.includes(id));
 assert.equal(run.source_repository,null);
 assert.equal(run.source_tree,'f36496f1e0478754dd5934b79db29cca0971057d');
 const m=JSON.parse(readFileSync(base+run.manifest,'utf8'));
 assert.equal(m.file_count,2810);
 assert.equal(m.files.length,2810);
 assert.equal(m.total_bytes,1099079308);
 assert.equal(m.files.reduce((a,f)=>a+f.bytes,0),m.total_bytes);
 assert.ok(m.files.every(f=>/^[a-f0-9]{64}$/.test(f.sha256)));
 assert.equal(m.lfs_objects.length,3);
 assert.deepEqual(m.lfs_pointer_paths,m.lfs_objects.map(f=>f.path));
});
test('Astra Persistent usage distinguishes cache, reasoning, elapsed time and quota resets',()=>{
 const m=run.execution_metrics;
 const {total,...parts}=m.tokens;
 assert.equal(total,70163248);
 assert.equal(Object.values(parts).reduce((a,b)=>a+b,0),total);
 assert.equal(m.tokens.input_uncached+m.tokens.cache_read,m.input_total_including_cache);
 assert.equal(m.reasoning_tokens_included_in_output,38727);
 assert.equal(m.project_elapsed_seconds,29702.728);
 assert.equal(m.second_work_duration_seconds,1394.655);
 assert.equal(m.active_minutes_estimate,null);
 assert.equal(m.quota_readings.net_consumption_percent,null);
 for(const p of ['README.md','README-PT-BR.md',base+'README.md',base+'README-PT-BR.md']){
  const s=readFileSync(p,'utf8');
  const row=s.split('\n').find(l=>l.startsWith('|')&&l.includes('**GPT-6.3 Astra Persistent (V4.0)**'));
  assert.match(row,/70[.,]16.*8h 15/);
  assert.ok(row.includes(id+'/source/'));
 }
});
