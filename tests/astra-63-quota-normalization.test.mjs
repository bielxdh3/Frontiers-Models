import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const racing=JSON.parse(read('benchmarks/racing/RUNS.json'));
const orbit=JSON.parse(read('benchmarks/solar-system/RUNS.json'));
for(const [catalog,id,five,weekly,initial,final,wi,wf] of [
 [racing,'gpt-6.3-astra-max-v4',25,4,0,25,74,78],
 [orbit,'gpt-6.3-astra-max-source',32,5,32,64,15,20],
 [racing,'gpt-6.3-astra-persistent-v4',null,null,25,30,78,15]
]){
 test(id+': Business readings preserved and Plus-equivalent consumption separately normalized',()=>{
  const m=catalog.runs.find(r=>r.id===id).execution_metrics;
  const q=m.quota_readings;
  assert.equal(m.quota_plan,'Business');
  assert.equal(q.five_hour_initial_percent,initial);
  assert.equal(q.five_hour_final_percent,final);
  assert.equal(q.weekly_initial_percent,wi);
  assert.equal(q.weekly_final_percent,wf);
  const n=m.quota_normalization;
  assert.equal(n.reference_plan,'Plus');
  assert.equal(n.business_to_plus_capacity_ratio,2);
  assert.equal(n.status,'owner-reported-capacity-ratio-not-independently-verified');
  if(five===null){
    assert.equal(q.net_consumption_percent,null);
    assert.equal(q.five_hour_window_reset,true);
    assert.equal(n.five_hour_equivalent_percent,null);
    assert.equal(n.weekly_equivalent_percent,null);
  }else{
    assert.equal(q.five_hour_delta_percentage_points,five);
    assert.equal(q.weekly_delta_percentage_points,weekly);
    assert.equal(n.five_hour_equivalent_percent,five*2);
    assert.equal(n.weekly_equivalent_percent,weekly*2);
  }
 });
}
test('older GPT quota plans remain unchanged',()=>{
 assert.equal(racing.runs.find(r=>r.id==='gpt-astra-6.2-v3.4.1').execution_metrics.quota_plan,'Plus');
 assert.equal(racing.runs.find(r=>r.id==='gpt-6.2-sol-v3.5').execution_metrics.quota_plan,null);
});
test('bilingual reports distinguish raw Business observations from normalized Plus equivalents',()=>{
 const r=read('benchmarks/racing/EXECUTION-METRICS.md');
 const o=read('benchmarks/solar-system/EXECUTION-METRICS.md');
 for(const [s,a,b] of [[r,50,8],[o,64,10]]){
  assert.match(s,new RegExp('Plus-equivalent five-hour quota \\| ~'+a+'%'));
  assert.match(s,new RegExp('Plus-equivalent weekly quota \\| ~'+b+'%'));
  assert.match(s,new RegExp('Cota equivalente Plus de cinco horas \\| ~'+a+'%'));
  assert.match(s,new RegExp('Cota equivalente Plus semanal \\| ~'+b+'%'));
 }
});
