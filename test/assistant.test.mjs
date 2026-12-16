import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, imageModel } from '../scripts/fixture.mjs';
import { Editor } from '../src/editor.js';
import { compileWorkflow, validateAdditions } from '../lib/workflows.js';
import { createNode, emptyBoard, inspect, planRun, requestFor } from '../lib/graph.js';

const intro = {id:'intro', kind:'text',prompt:'山间'};
const still = {id:'img',kind:'image',providerId:'photo',model:imageModel};
const scene = {id:'movie',kind:'video',providerId:'clip',model:'clip-image',prompt:'推进'};
const edge = (from,to,port)=>({from,to,...(port && {port})});
const recipe = { title:'山中', nodes:[intro, {id:'join',kind:'text',role:'join',parts:['','薄雾'],separator:'，'},still,scene],
  edges:[edge('intro','join','part:0'),edge('join','img'),edge('img','movie')] };

test('assistant tools and skills are session-bound, return lossless JSON and never generate automatically',async t=>{
  const f = await fixture({acknowledged:true});
  t.after(f.close);
  const context = (id='only') => ({agent:{session:{id}},signal:new AbortController().signal});
  const call = (name,args={},id)=>f.tools.get('mo_canvas_'+name).execute(args,context(id));
  const api = async (method,params='',session='only',peer='owner') => {
    const response = await fetch(f.origin+'/api/mo-infcanvas/assistant?session='+session+'&'+params,
      {method,headers:{'x-mo-infcanvas':'1','x-peer':peer}});
    return [response.status,await response.json()];
  };
  const draft = async ()=>(await api('GET'))[1].draft;
  const board = () => fetch(f.origin+'/api/mo-infcanvas/board?session=only').then(r=>r.json());
  for (const name of ['mo-canvas-workflow','mo-canvas-review']) {
    const skill=f.skills.get(name);
    assert.ok(skill.description && skill.whenToUse);
    assert.match(skill.content,/mo_canvas_models/);
  }
  const hint = f.sections.get('mo-infcanvas:assistant').text;
  assert.equal(hint(context()),'');
  await api('POST','active=1');
  assert.match(hint(context()),/mo_canvas_build/);
  assert.equal(hint(context('another')),'');
  await api('POST','active=0');
  assert.equal(hint(context()),'');
  const catalog = await call('models',{model:'clip-image'});
  assert.deepEqual(JSON.parse(JSON.stringify(catalog)),catalog);
  assert.equal(catalog.models.length,1);
  assert.ok(catalog.models[0].fields.some(f=>f.port==='option:batch'));
  assert.ok(catalog.models[0].inputs.image.local);
  assert.doesNotMatch(JSON.stringify(await call('models')),/127\.0\.0\.1|private-test-key|baseUrl|fake\/|credentials/);
  assert.equal((await call('inspect')).total,0);
  const tools=await call('nodes',{});
  assert.deepEqual(JSON.parse(JSON.stringify(tools)),tools);
  assert.ok(tools.nodes.every(n=>!n.role.endsWith('Value')));
  assert.equal(tools.nodes.find(n=>n.role==='and').operator,'&&');
  assert.equal(tools.nodes.find(n=>n.role==='sum').extraPorts.join(''),'cdefghijklmnopqrstuvwxyz');
  assert.equal(tools.nodes.find(n=>n.role==='not').fields.length,1);
  assert.ok(tools.nodes.find(n=>n.role==='writeText' && n.run==='llm'));
  assert.equal(tools.nodes.find(n=>n.role==='compare').localInput.max,2);
  assert.ok(tools.nodes.find(n=>n.role==='branch').fields.find(f=>f.port==='take' && !f.wire));
  const preview=await call('build',{title:'local table',frame:true,nodes:[
    {id:'table',kind:'text',role:'table',fields:[{port:'text',value:'Heading\nRow'}]},
    {id:'draft',kind:'text',role:'document'}],edges:[{from:'table',to:'draft'}]});
  assert.ok(preview.ok);
  assert.ok((await draft()).frame);
  assert.equal((await call('inspect')).total,0);
  assert.equal(f.messages.length,0);
  await assert.rejects(()=>f.tools.get('mo_canvas_inspect').execute({session:'only'},{}),{code:'noSession'});
  const initial = await board();
  assert.equal((await call('build',recipe)).ok,true);
  const first = await draft();
  assert.equal(first.nodes.length,4);
  assert.equal(first.edges.length,3);
  assert.equal((await api('GET','','another'))[1].draft,null);
  assert.equal((await api('GET','','only','guest'))[0],403);
  assert.equal((await api('DELETE','id='+first.id,'another'))[0],409);
  assert.equal((await call('build',{nodes:[still],edges:[edge('missing','img')]})).ok,false);
  assert.deepEqual(await draft(),first);
  assert.equal((await call('build',recipe)).ok,true);
  const next = await draft();
  assert.notEqual(first.id,next.id);
  assert.equal((await api('DELETE','id='+first.id))[0],409);
  assert.equal((await api('DELETE','id='+next.id))[0],200);
  assert.equal(await draft(),null);
  assert.deepEqual(await board(),initial);
  assert.equal(f.calls.length,0);
});

test('assistant can reuse outputs and create one undoable branch without moving originals',async t=>{
  const f=await fixture(); t.after(f.close);
  const catalog=await f.services.get('moAnythingMedia').catalog();
  const base=emptyBoard();
  const existing=createNode('text','source',{x:55,y:-55},catalog);
  existing.prompt='旧场景';
  base.nodes.push(existing);
  const plan={ ...recipe,nodes:recipe.nodes.slice(1),edges:[edge(existing.id,'join','part:0'),...recipe.edges.slice(1)] };
  const draft=compileWorkflow(plan,base,catalog);
  assert.throws(()=>validateAdditions(emptyBoard(),draft,catalog));
  assert.throws(()=>validateAdditions(base,draft,{...catalog,models:catalog.models.filter(m=>m.kind!=='video')}));
  const editor=new Editor('ui',{});
  t.after(()=>{clearTimeout(editor.timer); clearTimeout(editor.toastTimer);});
  editor.set({board:base,catalog,gate:''});
  const rect={width:1190,height:760};
  assert.equal(editor.addDraft(draft,rect),true);
  assert.equal(editor.board.nodes.length,4);
  assert.deepEqual(editor.board.nodes[0],existing);
  assert.ok(editor.board.nodes.slice(1).every(n=>n.x > existing.x+298));
  const [,join,image,video]=editor.board.nodes;
  assert.equal(image.presetId,'');
  assert.equal(requestFor(image,editor.graph).prompt,'旧场景，薄雾');
  assert.deepEqual(planRun(editor.board,catalog,[video.id]),[image.id,video.id]);
  assert.equal(editor.past.length,1);
  assert.deepEqual(editor.state.selected,[join.id,image.id,video.id]);
  assert.equal(editor.addDraft(draft,rect),false);
  assert.equal(editor.past.length,1);
  editor.history();
  assert.deepEqual(editor.board.nodes,[existing]);
  assert.deepEqual(editor.board.edges,[]);
  editor.history(true);
  assert.equal(editor.board.edges.length,3);
});

test('fixed sizes, preset locks and cycles are checked at the graph and workflow boundaries',async t=>{
  const f=await fixture(); t.after(f.close);
  const images=structuredClone(f.images);
  images.providers[0].models.push('dall-e-3');
  await f.write('mo-image',images);
  const catalog=await f.services.get('moAnythingMedia').catalog();
  const base=emptyBoard();
  const fixed={...still,model:'dall-e-3'};
  const fill=value=>({...fixed,fields:[{port:'size',value}]});
  assert.equal(compileWorkflow({nodes:[fill('1792x1024')]},base,catalog).nodes[0].size,'1792x1024');
  assert.throws(()=>compileWorkflow({nodes:[fill('1200x1200')]},base,catalog));
  assert.throws(()=>compileWorkflow({nodes:[{...still,presetId:'fixed',prompt:'override'}]},base,catalog));
  assert.throws(()=>compileWorkflow({nodes:[intro,{...still,presetId:'fixed'}],edges:[edge('intro','img')]},base,catalog));
  assert.throws(()=>compileWorkflow({nodes:[intro,{...still,prompt:'also'}],edges:[edge('intro','img')]},base,catalog));
  assert.throws(()=>compileWorkflow({nodes:[{...intro,role:'join'}],edges:[edge('intro','intro','part:0')]},base,catalog));
  assert.throws(()=>compileWorkflow({nodes:[still,{...scene,model:'clip-text'}],edges:[edge('img','movie')]},base,catalog));
  assert.throws(()=>compileWorkflow({nodes:[{...intro,prompt:'1024x1024'},fixed],edges:[edge('intro','img','size')]},base,catalog));
  const size={id:'dimensions',kind:'enum',role:'ifEnum',binding:{kind:'image',providerId:'photo',model:'dall-e-3',port:'size'},
    fields:[{port:'b',value:'1024x1024'}]};
  const wired=compileWorkflow({nodes:[size,fixed],edges:[edge('dimensions','img','size')]},base,catalog);
  wired.nodes[0].params.b='1000x1000';
  const index=inspect(wired,catalog);
  assert.equal(index.invalid.get(wired.edges[0].id),'badOption');
  assert.throws(()=>planRun(wired,catalog,[wired.nodes[1].id]),{code:'badOption'});
  assert.throws(()=>validateAdditions(base,wired,catalog));
});
