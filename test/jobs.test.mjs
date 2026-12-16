import test from 'node:test';
import assert from 'node:assert/strict';
import { waitForResult } from '../src/jobs.js';
import { Editor } from '../src/editor.js';
import { createNode, emptyBoard } from '../lib/graph.js';

const instant = async () => {};
const result = { asset:'mo-123-1f3e5c22.png',model:'test',time:123 };

test('an ambiguous POST response is recovered with GET, never a second submission',async()=>{
  const calls=[];
  const api={
    async start(id){ calls.push(['start',id]); throw new TypeError('connection lost'); },
    async poll(id){ calls.push(['poll',id]); return {state:'done',result}; }
  };
  assert.deepEqual(await waitForResult(api,{job:'id'},{prompt:'test'},instant),result);
  assert.deepEqual(calls,[['start','id'],['poll','id']]);
});

test('recovery cannot submit a missing job, and retries of interrupted reads are bounded',async()=>{
  let attempts=0;
  const api={
    async poll(){ attempts++; throw Object.assign(new Error('missing'),{code:'jobMissing'}); }
  };
  await assert.rejects(waitForResult(api,{job:'id'},undefined,instant),{code:'jobMissing'});
  assert.equal(attempts,1);
  attempts=0;
  api.poll=async()=>{attempts++; throw new TypeError('offline');};
  await assert.rejects(waitForResult(api,{job:'id'},undefined,instant),{code:'uncertain',pending:true});
  assert.equal(attempts,5);
});

test('stopping an active task asks the host to cancel instead of retrying generation',async()=>{
  const task={job:'id'};
  const api={
    async start(){ task.cancel=true; return {state:'running'}; },
    async cancel(id){ assert.equal(id,'id'); return {state:'cancelled',code:'cancelled'}; }
  };
  await assert.rejects(waitForResult(api,task,{},instant),{code:'cancelled'});
});

function example(t,api) {
  const catalog={models:[{kind:'image',providerId:'provider',model:'test',inputs:{text:{max:1}},canGenerate:true}],presets:{}};
  const node={...createNode('image','generate',{x:0,y:0},catalog),prompt:'demo'};
  const editor=new Editor('sample',{
    catalog:async()=>catalog,load:async()=>({revision:3,board:{...emptyBoard(),nodes:[node]}}), ...api
  });
  t.after(()=>{clearTimeout(editor.timer); clearTimeout(editor.toastTimer);});
  return {editor,node};
}

test('a completed request updates its node only on the original board revision',async t=>{
  let polled=false;
  const {editor,node}=example(t,{poll:async()=>{polled=true; return {state:'done',result};}});
  editor.ticket.set({job:'other',id:node.id,revision:2});
  await editor.refresh();
  assert.equal(editor.state.toast.code,'jobChanged');
  assert.equal(polled,false);
  assert.equal(editor.getNode(node.id).results.length,0);
});

test('current input is saved first and a stale window cannot dispatch a job',async t=>{
  const calls=[];
  const {editor,node}=example(t,{
    save:async()=>{calls.push('save'); throw Object.assign(new Error(),{code:'conflict'});},
    start:async()=>{calls.push('start'); return {state:'done',result};}
  });
  await editor.refresh();
  editor.patch(node.id,{prompt:'latest'});
  await editor.run([node.id]);
  assert.deepEqual(calls,['save']);
  assert.equal(editor.state.saving,'conflict');
  assert.equal(editor.state.progress,null);
  assert.equal(editor.ticket.get(),undefined);
});
