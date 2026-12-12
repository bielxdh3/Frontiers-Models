import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const base='benchmarks/racing/';
const catalog=JSON.parse(readFileSync(base+'RUNS.json','utf8'));
const id='gpt-6.3-astra-max-v4';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
test('Astra MAX archive pins every tracked Git blob and the LFS pointer',()=>{
 const r=catalog.runs.find(r=>r.id===id);
 assert.ok(r && catalog.current_arena.includes(id));
 assert.equal(r.source_repository,null);
 assert.equal(r.source_tree,'72888d8821c985ca3c6203915a3dd37e83c3c2cf');
 const m=JSON.parse(readFileSync(base+r.manifest,'utf8'));
 assert.equal(m.file_count,526);
 assert.equal(m.files.length,526);
 assert.equal(m.total_bytes,354703540);
 assert.equal(m.files.reduce((a,f)=>a+f.bytes,0),m.total_bytes);
 assert.ok(m.files.every(f=>/^[a-f0-9]{64}$/.test(f.sha256)));
 assert.equal(git('rev-parse','HEAD:'+base+r.archive_path).trim(),r.source_tree);
 assert.deepEqual(git('ls-tree','-r','-z','HEAD:'+base+r.archive_path).split('\0').filter(Boolean),m.files.map(f=>f.mode+' blob '+f.git_blob_sha1+'\t'+f.path));
 assert.equal(m.lfs_objects.length,1);
 assert.deepEqual(m.lfs_pointer_paths,['verification/volta.webm']);
 const l=m.lfs_objects[0];
 assert.equal(git('cat-file','blob',m.files.find(f=>f.path===l.path).git_blob_sha1),'version https://git-lfs.github.com/spec/v1\noid sha256:'+l.oid+'\nsize '+l.size+'\n');
 assert.equal(git('rev-parse','HEAD:'+base+r.prompt).trim(),m.files.find(f=>f.path==='brief/racing-v4/racing-v4.md').git_blob_sha1);
});
test('Astra MAX exact consumption and quota observations remain distinct',()=>{
 const m=catalog.runs.find(r=>r.id===id).execution_metrics;
 const {total,...parts}=m.tokens;
 assert.equal(total,12770657);
 assert.equal(Object.values(parts).reduce((a,b)=>a+b,0),total);
 assert.equal(m.tokens.input_uncached+m.tokens.cache_read,m.input_total_including_cache);
 assert.equal(m.reasoning_tokens_included_in_output,7510);
 assert.equal(m.project_elapsed_seconds,2619.184);
 assert.equal(m.active_minutes_estimate,null);
 assert.equal(m.reasoning_effort,'max');
 assert.equal(m.quota_readings.five_hour_delta_percentage_points,25);
 assert.equal(m.quota_readings.weekly_delta_percentage_points,4);
 assert.equal(m.last_call.input+m.last_call.output,m.last_call.total);
 for(const p of ['README.md','README-PT-BR.md',base+'README.md',base+'README-PT-BR.md']){
  const row=readFileSync(p,'utf8').split('\n').find(l=>l.startsWith('|')&&l.includes('**GPT-6.3 Astra MAX (V4.0)**'));
  assert.match(row,/12[.,]77.*43m/);
  assert.ok(row.includes(id+'/source/'));
 }
});
