import test from 'node:test';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fixture, png } from '../scripts/fixture.mjs';
import { widthOf, heightOf } from '../src/layout.js';
import { createNode, emptyBoard, inspect, readBoard, uid } from '../lib/graph.js';
import { templateList } from '../lib/template-list.js';
import { prepareRun } from '../lib/execution.js';
import { ENTRY } from '../lib/control.js';
import { compileWorkflow, inspectWorkflow } from '../lib/workflows.js';
import { messages } from '../src/locale.js';
import { recipeBoard } from '../src/recipes.js';
import { setup, p, rect, catalog } from './workflow-fixture.mjs';

const t=key=>messages.zh[key];
test('every template has an editable independent Start graph in each language',()=>{
  for(const [lang,dict] of Object.entries(messages)) {
    const all=templateList({items:[]},lang);
    assert.equal(all.length,9);
    assert.equal(new Set(all.map(n=>n.title)).size,9);
    for(const item of all) {
      const original=recipeBoard(item.id,k=>dict[k],{catalog});
      const doc=readBoard(JSON.parse(JSON.stringify(original)));
      if(item.id==='recipeImageVideo') assert.equal(doc.frames.length,0);
      else assert.equal(doc.frames[0].title,item.title);
      assert.ok(doc.exec.some(e=>e.from===ENTRY));
      for(const node of doc.nodes) if(node.role==='source' && node.kind!=='text')
        node.asset='input.'+({image:'png',video:'webm',audio:'wav'}[node.kind]);
      const graph=inspect(doc,catalog);
      const objects=[doc.entry,...doc.nodes];
      for(const [i,a] of objects.entries()) for(const b of objects.slice(i+1)) {
        const dx=Math.max(a.x-b.x-widthOf(b),b.x-a.x-widthOf(a));
        const dy=Math.max(a.y-b.y-heightOf(b,graph),b.y-a.y-heightOf(a,graph));
        assert.ok(dx>=40 || dy>=20,item.id+': '+a.role+' crowds '+b.role);
      }
      const run=prepareRun(doc,catalog,[ENTRY]);
      assert.ok(run.order.length>0,item.id);
      if(item.id==='recipeVideo') {
        assert.equal(run.steps[0].type,'parallel');
        assert.equal(run.steps[0].branches.length,3);
        assert.equal(run.order.at(-1),doc.nodes.find(n=>n.role==='collage').id);
      }
    }
  }
});

test('templates demonstrate actual results and empty Start templates leave other sheets untouched',async test=>{
  for(const key of ['recipeBranch','recipeParallel','recipeLoop','recipeTable','recipeDraft']) {
    const {e,calls}=setup(test);
    const doc=recipeBoard(key,t,e);
    assert.ok(e.insertTemplate(doc,t(key),rect));
    assert.equal(e.scope,'');
    assert.equal(e.board.frames.length,1);
    await e.run(e.targets());
    assert.equal(e.state.error,null,key);
    const val=n=>e.variableValue(n.id);
    const values=e.board.variables.map(val);
    if(key==='recipeLoop') assert.deepEqual(values,['15','15']);
    if(key==='recipeBranch' || key==='recipeDraft') assert.equal(values[0],t('sampleDay'));
    if(key==='recipeParallel') assert.equal(values[2],t('sampleDay')+'\n'+t('sampleNight'));
    if(key==='recipeTable') assert.equal(values[0],[t('sampleDay'),t('sampleNight')].join('\n').replaceAll('江面','湖面'));
    assert.equal(calls.length,0);
    const before=structuredClone(e.board);
    assert.ok(e.insertTemplate(doc,t(key),rect));
    assert.ok(e.scope);
    assert.deepEqual(e.project.nodes,before.nodes);
    assert.deepEqual(e.project.exec,before.exec);
    assert.deepEqual(e.project.variables,before.variables);
    assert.ok(e.board.variables.length);
    await e.run(e.targets());
    assert.equal(e.state.error,null,key);
    assert.deepEqual(e.board.variables.map(val),values);
    assert.equal(calls.length,0);
    e.history();
    assert.equal(e.scope,'');
    assert.deepEqual(e.board,before);
  }
});

test('selected nodes and frames retain internal arrows, nested calls and referenced declarations only',async test=>{
  const {e,add,declare,set,fold,chain,start}=setup(test);
  const n=declare('number','Counter','1');
  declare('number','unused','10');
  const setter=e.addSetter(n.id,p);set(setter,'a','5');
  const upstream=add('generate','image',{prompt:'not included'});
  chain(start(),upstream,setter);
  const [,call]=fold(setter);
  e.select([call.id]);
  e.addFrame({x:0,y:0},'My frame');
  const doc=e.templateSelection();
  assert.equal(doc.nodes.length,1);
  assert.equal(doc.frames[0].title,'My frame');
  assert.equal(doc.exec[0].from,ENTRY);
  assert.equal(doc.variables.length,1);
  assert.equal(doc.flows.length,1);
  const {e:other}=setup(test);
  other.insertTemplate(doc,'First',rect);
  other.insertTemplate(doc,'Second',rect);
  assert.ok(other.scope);
  await other.run(other.targets());
  assert.equal(other.state.error,null);
  assert.equal(other.project.variables.length,2);
  assert.notEqual(other.project.variables[0].title,other.project.variables[1].title);
  assert.equal(other.variableValue('@'+other.project.variables[1].id),'5');
});

test('bundled assistant examples compile, with a working concurrent text workflow',async test=>{
  const file=new URL('../skills/mo-canvas-workflow/SKILL.md',import.meta.url);
  const source=await readFile(file,'utf8');
  const examples=[...source.matchAll(/```json\r?\n([\s\S]*?)```/g)];
  assert.ok(examples.length>=3);
  let checked=false;
  for(const [,code] of examples) {
    const args=JSON.parse(code);
    const draft=compileWorkflow(args,emptyBoard(),catalog);
    const board=readBoard({...emptyBoard(),...draft});
    if(!args.routes) continue;
    const {e,calls}=setup(test);
    e.changeProject(board);
    await e.run(e.targets());
    assert.equal(e.state.error,null);
    assert.equal(e.variableValue(board.variables.at(-1).id),'清晨，雾气散去。\n傍晚，渔灯亮起。');
    assert.equal(calls.length,0);
    checked=true;
  }
  assert.equal(checked,true);
});

test('assistant execution routes preserve named ports, reject occupied Start, missing arms and cycles',()=>{
  const args={nodes:[{id:'s',role:'sequence',kind:'flow'},{id:'a',role:'generate',kind:'image',prompt:'a'},
    {id:'b',role:'generate',kind:'image',prompt:'b'}],
    execution:['s'],routes:[{from:'s',to:'a',out:'exec:0'},{from:'s',to:'b',out:'exec:1'}]};
  const draft=compileWorkflow(args,emptyBoard(),catalog);
  const board=readBoard({...emptyBoard(),...draft});
  const snapshot=inspectWorkflow(board,catalog);
  assert.deepEqual(snapshot.execution.slice(1).map(e=>e.out),['exec:0','exec:1']);
  assert.deepEqual(snapshot.nodes[0].executionOutputs,['exec:0','exec:1','exec']);
  assert.throws(()=>compileWorkflow(args,board,catalog));
  assert.throws(()=>compileWorkflow({...args,execution:[]},emptyBoard(),catalog));
  assert.throws(()=>compileWorkflow({...args,routes:[{from:'s',to:'a',out:'exec:2'}]},emptyBoard(),catalog));
  assert.throws(()=>compileWorkflow({...args,routes:[{from:'s',to:'a',out:'exec:0'},{from:'a',to:'s'}]},emptyBoard(),catalog));
});

test('one owner library supports same-name confirmation, editing and removing presets and scoped assets across projects',async t=>{
  const f=await fixture({acknowledged:true});t.after(f.close);
  const send=async(method='GET',value,project='one',extra={})=>{
    const response=await fetch(f.origin+'/api/mo-infcanvas/templates?language=zh&workflow='+(await f.project(project)).id,{
      method,headers:{'x-mo-infcanvas':'1','content-type':'application/json',...extra},body:JSON.stringify(value)
    });
    const out=await response.json();
    return {...out,status:response.status};
  };
  assert.equal((await send('GET',undefined,'one',{'x-peer':'guest'})).status,403);
  assert.equal((await send('GET',undefined,'one',{origin:'https://invalid.example'})).status,403);
  const original=await send();
  assert.equal(original.items.length,9);
  const upload=await fetch(f.origin+'/api/mo-infcanvas/upload?workflow='+(await f.project('one')).id+'&kind=image',{method:'POST',headers:{'x-mo-infcanvas':'1'},body:png});
  const {asset}=await upload.json();assert.ok(asset);
  const uploadRegion=async()=>{
    const response=await fetch(f.origin+'/api/mo-infcanvas/upload?workflow='+(await f.project('one')).id+'&kind=image',
      {method:'POST',headers:{'x-mo-infcanvas':'1'},body:png});
    return (await response.json()).asset;
  };
  const pads={left:12,right:0,top:0,bottom:18};
  const region={mode:'outpaint',format:'alpha',source:asset,mask:await uploadRegion(),base:await uploadRegion(),pads};
  const src={...createNode('image','source',p,catalog),asset};
  const gen={...createNode('image','generate',p,catalog),prompt:'night',region,results:[{asset:'ignored.png',model:'m',time:1}]};
  const board={...emptyBoard(),nodes:[src,gen],variables:[{id:uid(),title:'source',kind:'image',value:{asset,url:'',name:'test'}}]};
  const save={board,title:' Example ',revision:0,description:'selected'};
  const first=await send('PUT',save);
  assert.equal(first.status,200);
  assert.equal(first.items.length,10);
  assert.ok(!JSON.stringify(first).includes('night'));
  const id=first.items[0].id;
  assert.equal((await send('PUT',save)).code,'templatesChanged');
  const duplicate={...save,title:'ｅＸample',revision:1};
  assert.equal((await send('PUT',duplicate)).code,'templateExists');
  assert.equal((await send('PUT',{...duplicate,overwrite:'unknown'})).code,'templateExists');
  assert.equal((await send()).revision,1);
  const second=await send('PUT',{...duplicate,overwrite:id});
  assert.equal(second.items.length,10);
  const materialize={id,revision:second.revision};
  const {board:copy}=await send('POST',materialize,'two');
  assert.equal(copy.nodes[1].prompt,'night');
  assert.deepEqual(copy.nodes[1].results,[]);
  const target=copy.nodes[0].asset;
  assert.notEqual(target,asset);
  assert.equal(copy.variables[0].value.asset,target);
  const again=await send('POST',materialize,'two');
  assert.equal(again.board.nodes[0].asset,target);
  const file=async(id,scope)=>fetch(f.origin+'/api/mo-infcanvas/file?workflow='+(await f.project(scope)).id+'&kind=image&id='+id);
  assert.deepEqual(Buffer.from(await (await file(target,'two')).arrayBuffer()),png);
  const imported=copy.nodes[1].region;
  assert.equal(imported.source,target);
  assert.deepEqual(imported.pads,pads);
  for (const key of ['mask','base']) {
    assert.notEqual(imported[key],region[key]);
    assert.deepEqual(Buffer.from(await (await file(imported[key],'two')).arrayBuffer()),png);
  }
  assert.equal((await file(asset,'two')).status,404);
  assert.equal((await file(target,'three')).status,404);
  const base=original.items[0];
  assert.equal((await send('PUT',{...save,revision:2,title:base.title})).code,'templateExists');
  const edited=await send('PUT',{...save,revision:2,id:base.id,title:'New name'});
  assert.equal(edited.items.length,10);
  assert.equal(edited.items.find(i=>i.id===base.id).title,'New name');
  const no=await send('PUT',{...save,title:'bad',revision:3,board:{...board,nodes:[{...src,asset:'../missing'}]}});
  assert.equal(no.status,400);
  assert.equal((await send()).revision,3);
  const old=await send('DELETE',{revision:3,id:base.id});
  assert.equal(old.items.length,9);
  assert.ok(!old.items.find(i=>i.id===base.id));
  const deleted=await send('DELETE',{revision:4,id:'recipeLoop'});
  assert.equal(deleted.items.length,8);
  assert.ok(!(await send()).items.find(i=>i.id==='recipeLoop'));
  const concurrent=await Promise.all([send('DELETE',{revision:5,id}),send('DELETE',{revision:5,id})]);
  assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);
  assert.equal((await send()).items.length,7);
  assert.equal((await file(target,'two')).status,200);
  assert.equal(f.calls.length,0);
});
