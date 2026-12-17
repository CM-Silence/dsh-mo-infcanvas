import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createJobs} from '../lib/generation.js';
import {createResources} from '../lib/resources.js';
import {fixture,imageModel,assetModel} from '../scripts/fixture.mjs';
import {configurationFor} from '../lib/results.js';
import {createNode,emptyBoard,inspect,planRun,readBoard,uid} from '../lib/graph.js';
import {Editor} from '../src/editor.js';

test('stale windows and changed presets are rejected before the provider, while parallel commits and replays work',async t=>{
  const f=await fixture({acknowledged:true});
  t.after(f.close);
  const project=await f.project('conflict');
  const api=async (path,body,method=body?'POST':'GET')=>{
    const response=await fetch(f.origin+'/api/mo-infcanvas/'+path+(path.includes('?')?'&':'?')+'workflow='+project.id,{
      method,body:JSON.stringify(body),headers:{'Content-Type':'application/json','x-mo-infcanvas':'1'}
    });
    return response.json();
  };
  const run=uid();
  const catalog=await api('catalog');
  const base={kind:'image',providerId:'photo',model:imageModel,presetId:'replace',prompt:'Home',references:[]};
  const source={node:uid(),scope:'',title:'Light',issued:Date.now()*1000,revision:0,run,config:configurationFor(catalog,base)};
  const request={...base,source};
  const job='job?id='+uid();
  async function wait(route) {
    for(let i=0;i<100;i++) {
      const state=await api(route);
      if(state.state!=='running') return state;
      await delay(35);
    }
    assert.fail('Job did not settle');
  }
  const board=emptyBoard();
  assert.equal((await api('board',{revision:0,board},'PUT')).revision,1);
  assert.equal((await api(job,request)).code,'conflict');
  assert.equal((await api(job)).code,'jobMissing');
  assert.equal(f.calls.length,0);
  source.revision=1;
  assert.equal((await api(job,request)).state,'running');
  const first=await wait(job);
  assert.equal(first.result.config,source.config);
  assert.equal(f.calls.length,1);
  assert.equal((await api('board',{revision:1,run,board},'PUT')).revision,2);
  const sibling='job?id='+uid();
  assert.equal((await api(sibling,request)).state,'running');
  assert.equal((await wait(sibling)).state,'done');
  assert.equal(f.calls.length,2);
  const next=structuredClone(f.images);
  next.defaults.promptPresets.image[0].content='Changed {prompt}';
  await f.write('mo-image',next);
  const changed='job?id='+uid();
  await api(changed,request);
  assert.equal((await wait(changed)).code,'settingsChanged');
  assert.equal(f.calls.length,2);
  await api('board',{revision:2,run:uid(),board},'PUT');
  assert.equal((await api('job?id='+uid(),request)).code,'conflict');
  assert.deepEqual(await api(job,request),first);
  assert.equal(f.calls.length,2);
  const library=(await api('resources')).items;
  assert.equal(library.length,2);
  assert.ok(library.every(row=>row.node===source.node && row.result.rid));

  // No stale image can be consumed silently by a dependent video. Explicit
  // selection allows reuse while retaining the original generation signature.
  const a={...createNode('image','generate',{x:0,y:0},catalog),...base,id:source.node,results:[first.result]};
  const b={...createNode('video','generate',{x:480,y:0},catalog),providerId:'clip',model:assetModel,prompt:'Slow pan'};
  const scene=readBoard({...board,nodes:[a,b],edges:[{from:a.id,to:b.id,id:uid(),kind:'image',port:'image'}]});
  const fresh=await api('catalog');
  assert.deepEqual(planRun(scene,catalog,[b.id]),[b.id]);
  assert.deepEqual(planRun(scene,fresh,[b.id]),[a.id,b.id]);
  const editor=new Editor(project.id,{load:async()=>({board:scene,revision:4}),catalog:async()=>fresh});
  t.after(()=>{clearTimeout(editor.timer);clearTimeout(editor.toastTimer);});
  await editor.refresh();
  assert.ok(editor.graph.stale.has(a.id));
  assert.ok(await editor.chooseVersion(a.id,first.result));
  const selected=readBoard(editor.project);
  assert.equal(selected.nodes[0].results[0].config,source.config);
  assert.deepEqual(planRun(selected,fresh,[b.id]),[b.id]);
  assert.equal(inspect(selected,fresh).stale.size,0);
});

test('changing a version dirties only its downstream consumers and undo preserves all versions',async t=>{
  const catalog={models:[{providerId:'photo',kind:'image',model:imageModel}],presets:{}};
  const text=(x)=>createNode('text','writeText',{x,y:60},catalog);
  const a=text(0),b=text(400),c=text(800);
  const version=i=>({time:i,issued:i*1000,rid:uid(),text:'answer '+i,model:'mock'});
  const history=Array.from({length:20},(_,i)=>version(i+1));
  a.results=history.slice(-12).reverse();
  b.results=[version(21)];
  c.results=[version(22)];
  const board=readBoard({...emptyBoard(),nodes:[a,b,c],edges:[{from:a.id,to:b.id,port:'text',kind:'text',id:uid()}]});
  const editor=new Editor(uid(),{load:async()=>({board,revision:1}),catalog:async()=>catalog});
  t.after(()=>{clearTimeout(editor.timer);clearTimeout(editor.toastTimer);});
  await editor.refresh();
  for(const result of history) editor.archive.add({scope:'',node:a.id,kind:'text',result});
  const list=()=>editor.versions(editor.getNode(a.id));
  assert.deepEqual(list(),history);
  assert.ok(await editor.chooseVersion(a.id,history[0]));
  assert.equal(editor.getNode(a.id).results[0].text,'answer 1');
  assert.equal(editor.getNode(a.id).results.length,12);
  assert.equal(editor.getNode(b.id).dirty,true);
  assert.equal(editor.getNode(c.id).dirty,false);
  assert.deepEqual(list(),history);
  editor.history();
  assert.equal(editor.getNode(a.id).results[0].text,'answer 20');
  assert.equal(editor.getNode(b.id).dirty,false);
  assert.deepEqual(list(),history);
});

test('a provider ignoring abort cannot trap the editor, overwrite cancellation or race folder removal',async t=>{
  const f=await fixture({acknowledged:true});
  t.after(f.close);
  const {dir}=await f.project('delayed');
  const resources=createResources();
  const folder=path.join(dir,'generated-images');
  await mkdir(folder);
  for(const timeout of [false,true]) {
    const jobs=createJobs({},resources,timeout?40:60000);
    const id=uid();
    const source={node:uid(),scope:'',title:'Late',issued:Date.now()*1000,revision:0,run:uid(),config:''};
    const body={kind:'image',model:'sky',presetId:'',providerId:'test',prompt:'a sky',references:[],source};
    const started=Promise.withResolvers(),finish=Promise.withResolvers();
    const file=path.join(folder,'mo-'+Date.now()+'-ab12cd34.png');
    const bridge={async generate() {
      started.resolve();
      await finish.promise;
      await writeFile(file,'late');
      return {path:file};
    }};
    assert.equal(jobs.start(dir,id,body,bridge,0).state,'running');
    await started.promise;
    if(timeout) await delay(80);
    else jobs.cancel(dir,id);
    const status=jobs.status(dir,id);
    assert.equal(status.state,timeout?'failed':'cancelled');
    assert.equal(status.uncertain,true);
    assert.equal(jobs.busy(dir),true);
    assert.equal(jobs.start(dir,id,body,bridge,0),status);
    finish.resolve();
    for(let count=0;jobs.busy(dir)&&count<100;count++) await delay(8);
    assert.equal(jobs.busy(dir),false);
    assert.equal(jobs.status(dir,id),status);
    assert.ok((await resources.list(dir)).some(r=>r.node===source.node && r.result.asset===path.basename(file)));
    jobs.dispose();
  }
});

test('pending version reads do not undo newer choices, edits or failed file checks',async t=>{
  const catalog={models:[{providerId:'photo',kind:'image',model:imageModel}],presets:{}};
  const text=createNode('text','writeText',{x:50,y:50},catalog);
  const image=createNode('image','generate',{x:420,y:50},catalog);
  const current={text:'chosen',time:9,model:'mock'};
  text.results=[current];
  image.results=[{asset:'mo-123-12345678.png',time:9,model:'mock'}];
  const board=readBoard({...emptyBoard(),nodes:[text,image]});
  const reads=[];
  const editor=new Editor(uid(),{
    load:async()=>({board,revision:1}),catalog:async()=>catalog,
    resourceText:()=>new Promise(resolve=>reads.push(resolve)),
    checkFile:async()=>{throw Object.assign(new Error(),{code:'fileMissing'});}
  });
  t.after(()=>{clearTimeout(editor.timer);clearTimeout(editor.toastTimer);});
  await editor.refresh();
  const pick=i=>editor.chooseVersion(text.id,{text:'preview',time:i,model:'mock',detail:'file'+i});
  const first=pick(1),second=pick(2);
  reads[0]({text:'first'});
  assert.equal(await first,false);
  reads[1]({text:'second'});
  assert.equal(await second,true);
  const third=pick(3);
  editor.patch(text.id,{params:{...text.params,text:'changed'}});
  reads[2]({text:'third'});
  assert.equal(await third,false);
  assert.equal(editor.getNode(text.id).results[0].text,'second');
  assert.equal(editor.getNode(text.id).dirty,true);
  assert.equal(await editor.chooseVersion(image.id,{asset:'mo-123-abcd1234.png',time:7,model:'mock'}),false);
  assert.equal(editor.getNode(image.id).results[0].asset,image.results[0].asset);
  assert.equal(editor.state.toast.code,'fileMissing');
});
