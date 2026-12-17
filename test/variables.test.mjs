import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyBoard, inspect, modelPatch, planRun, readBoard, requestFor, uid } from '../lib/graph.js';
import { enumBinding, textOutput, toolValue } from '../lib/fields.js';
import { displayValue, isSetter, UNKNOWN } from '../lib/variables.js';
import { compileWorkflow, inspectWorkflow } from '../lib/workflows.js';
import { Editor } from '../src/editor.js';
import { variableShortcut, nodeGroups } from '../src/node-menu.js';

const model={kind:'image',model:'Studio A',providerId:'demo',inputs:{text:{max:1}},canGenerate:true,
  options:{light:{type:'enum',choices:['A','B','C']},shade:{type:'enum',choices:['A','B','C']},
    detail:{type:'bool'},steps:{type:'int',min:0,max:40}}};
const other={...model,model:'Studio B'};
const catalog={models:[model,other],active:{},presets:{}};
const pos={x:200,y:50};
const input=(n,kind,port)=>({side:'in',kind,id:n.id,port});
const out=n=>({side:'out',kind:n.kind,id:n.id,port:n.kind});
function setup(t) {
  const calls=[];
  const e=new Editor(uid(),{
    async save(data,revision) {readBoard(JSON.parse(JSON.stringify(data)));return {revision:revision+1};},
    async start(_,data) {
      calls.push(data);
      return {state:'done',result:{asset:'sample.png',time:Date.now(),model:'sample'}};
    }
  });
  e.ready=true;
  e.set({catalog,gate:''});
  t.after(()=>{clearTimeout(e.timer);clearTimeout(e.toastTimer);});
  const add=(role,kind,values)=>e.add(kind,role,pos,null,values);
  const patch=(n,key,v)=>e.patch(n.id,{params:{...e.getNode(n.id).params,[key]:String(v)}});
  return {e,add,patch,calls,get:n=>textOutput(e.graph,n.id),request:n=>requestFor(e.getNode(n.id),e.graph)};
}

const chain=(e,...steps)=>{
  let from=e.board.entry;
  for(const n of steps) {
    e.link({...out(from),kind:'exec',port:'exec'},input(n,'exec','exec'));
    from=n;
  }
};

test('dragging from an enum input creates a reader with the literal and exact Anything binding',async t=>{
  const {e,add,patch,get,request}=setup(t);
  const image=add('generate','image',{prompt:'test',options:{light:'B'}});
  const pin=input(image,'enum','option:light');
  assert.equal(variableShortcut(e,pin),'varEnum');
  const {variable,read}=e.declare('enum','Lighting',pin,pos);
  assert.equal(read.role,'readVariable');
  assert.equal(read.variableId,variable.id);
  assert.equal(get(read),'B');
  assert.equal(variableShortcut(e,pin),undefined);
  assert.deepEqual(variable.binding,enumBinding(model,'option:light'));
  assert.equal(e.board.nodes.filter(isSetter).length,0);
  const setter=e.addSetter(variable.id,pos);
  assert.equal(setter.conditional,true);
  assert.deepEqual([setter.params.a,setter.params.b],['B','A']);
  const condition=add('greater','boolean');
  patch(condition,'a',5);patch(condition,'b',1);
  e.link(out(condition),input(setter,'boolean','condition'));
  const second=add('generate','image',{prompt:'another'});
  const reader=e.addReader(variable.id,pos,input(second,'enum','option:light'));
  const otherRead=e.addReader(variable.id,pos);
  assert.equal(request(second).options.light,'B');
  chain(e,setter);
  assert.equal(e.variableValue(variable.id),UNKNOWN);
  assert.equal(displayValue('enum',UNKNOWN,k=>k),'');
  await e.run(e.targets());
  assert.equal(request(second).options.light,'B');
  patch(condition,'b',10);
  await e.run(e.targets());
  assert.deepEqual([get(reader),get(otherRead),request(image).options.light,request(second).options.light],['A','A','A','A']);
  assert.equal(e.modeLocked(setter.id),true);
  e.patch(setter.id,{conditional:false});
  assert.equal(e.getNode(setter.id).conditional,true);
  const invalid=input(second,'enum','option:shade');
  e.link(out(otherRead),invalid);
  assert.equal(e.state.toast.code,'wrongEnum');
  assert.ok(!nodeGroups(e,invalid).flatMap(g=>g.rows).some(row=>row.variable));
  e.patch(image.id,modelPatch(other));
  assert.deepEqual([...e.graph.invalid.values()],['wrongEnum']);
  e.patch(image.id,modelPatch(model));
  assert.equal(e.graph.invalid.size,0);
  await e.run(e.targets());
  assert.deepEqual(planRun(e.board,catalog,[image.id],e.live),[image.id]);
  assert.equal(requestFor(e.getNode(image.id),inspect(readBoard(e.board),catalog,e.live)).options.light,'A');
  assert.equal(readBoard(e.project).variables[0].value,'B');
});

test('independent declarations survive copying, deleting, renaming and retargeting multiple access nodes',t=>{
  const {e,add,get}=setup(t);
  const a=e.declare('number','Rate',null,null,false,{value:'12'}).variable;
  const b=e.declare('number','Rate',null,null,false,{value:'18'}).variable;
  assert.equal(b.title,'Rate 2');
  assert.deepEqual(e.board.nodes,[]);
  const r=e.addReader(a.id,pos),plus=add('sum','number'),w=e.addSetter(a.id,pos);
  e.link(out(r),input(plus,'number','a'));
  e.patch(w.id,{title:'Speed'});
  assert.equal(e.variable(a.id).title,'Rate');
  e.editVariable(a.id,{...a,title:'Speed'});
  assert.equal(e.getNode(r.id).title,'Speed');
  assert.equal(e.getNode(w.id).title,'Speed');
  e.editVariable(b.id,{...b,title:' ＳＰＥＥＤ '});
  assert.equal(e.variable(b.id).title,'Rate 2');
  e.editVariable(a.id,{...a,kind:'text'});
  assert.equal(e.state.toast.code,'variableInUse');
  assert.equal(get(plus),'12');
  e.select([r.id]);e.copy();assert.ok(e.paste());
  const pasted=e.getNode(e.state.selected[0]);
  assert.equal(e.variableOf(pasted).id,a.id);
  const exported=readBoard(e.exportSelection());
  assert.equal(exported.nodes.length,1);
  assert.deepEqual(exported.variables,[e.variable(a.id)]);
  e.select([w.id,r.id]);e.copy();assert.ok(e.paste());
  const group=e.state.selected.map(id=>e.getNode(id));
  assert.equal(group.length,2);
  assert.equal(group.filter(isSetter).length,1);
  assert.ok(group.every(n=>n.variableId===a.id));
  assert.equal(e.variables.length,2);
  e.remove([w.id]);
  assert.equal(get(plus),'12');
  e.editVariable(a.id,null);
  assert.equal(e.graph.issues.get(r.id),'missingVariable');
  assert.throws(()=>planRun(e.board,catalog,[plus.id]),{code:'missingVariable'});
  e.history();
  assert.equal(get(plus),'12');
  e.bindReader(r.id,b.id);
  assert.equal(get(plus),'18');
  e.link(out(plus),input(plus,'number','b'));
  assert.equal(e.state.toast.code,'cycle');
  const forged={...e.board,edges:[...e.board.edges,{id:uid(),from:a.id,to:r.id,kind:'number',port:'variable'}]};
  assert.throws(()=>readBoard(forged),{code:'badGraph'});
  assert.equal(readBoard(e.board).edges.length,1);
  assert.ok(e.paste({x:500,y:50},exported));
  assert.equal(e.variables.length,3);
  assert.equal(e.variableOf(e.getNode(e.state.selected[0])).title,'Speed 2');
});

test('creation preserves text, explicit false and zero, refuses occupied inputs and skips unused branches',t=>{
  const {e,add,patch,get,request}=setup(t);
  const image=add('generate','image',{prompt:'sky',options:{steps:0,detail:false}});
  const number=e.declare('number','Steps',input(image,'number','option:steps'),pos).read;
  const bool=e.declare('boolean','Detail',input(image,'boolean','option:detail'),pos).read;
  const text=e.declare('text','Title',input(image,'text','text'),pos).read;
  assert.deepEqual([get(number),get(bool),get(text)],['0','false','sky']);
  assert.deepEqual(request(image).options,{detail:false,steps:0});
  assert.equal(e.declare('text','Other',input(image,'text','text'),pos),undefined);
  assert.equal(e.variables.length,3);
  const gate=e.addSetter(text.variableId,pos);
  e.patch(gate.id,{conditional:true});
  const ai=add('writeText','text');
  patch(ai,'instruction','prompt');
  e.link(out(ai),input(gate,'text','b'));
  chain(e,gate,image);
  assert.deepEqual(e.check(e.targets()),[gate.id,image.id]);
  patch(gate,'condition',false);
  assert.deepEqual(e.check(e.targets()),[ai.id,gate.id,image.id]);
  e.unlink(input(gate,'text','b'));
  patch(gate,'b','rain');
  e.patch(gate.id,{conditional:false});
  assert.equal(get(gate),'sky');
  assert.equal(readBoard(e.board).nodes.find(n=>n.id===gate.id).params.b,'rain');
});

test('creating from outputs creates only a reader, never a hidden writer or a back edge',t=>{
  const {e,add,get}=setup(t);
  const source=add('source','text',{prompt:'static'});
  const {read}=e.declare('text','Copy',out(source),pos);
  assert.equal(get(read),'static');
  const dynamic=add('sum','number');
  const {variable}=e.declare('number','Result',out(dynamic),pos);
  assert.equal(e.variableValue(variable.id),undefined);
  assert.equal(displayValue('number',undefined,k=>k),'undefinedValue');
  assert.equal(e.board.edges.length,0);
  assert.equal(e.board.nodes.filter(isSetter).length,0);
  assert.equal(e.board.nodes.filter(n=>n.role==='readVariable').length,2);
});

test('assistant drafts separate declarations and accesses, hide actual values and enforce enum identity',async t=>{
  const {e,calls}=setup(t);
  const args={variables:[{id:'v',kind:'enum',binding:enumBinding(model,'option:light'),title:'Light'}],nodes:[
    {id:'read',kind:'enum',role:'readVariable',variableId:'v'},
    {id:'set',kind:'enum',role:'varEnum',variableId:'v',
      conditional:true,fields:[{port:'condition',value:'false'},{port:'a',value:'A'},{port:'b',value:'C'}]},
    {id:'pic',kind:'image',prompt:'mist'}],edges:[{from:'read',to:'pic',port:'option:light'}],execution:['set','pic']};
  const draft=compileWorkflow(args,emptyBoard(),catalog);
  assert.ok(e.addDraft(draft,{width:960,height:640}));
  assert.equal(calls.length,0);
  const info=inspectWorkflow(e.board,catalog);
  assert.equal(info.nodes[0].variableId,e.board.variables[0].id);
  assert.equal(info.nodes[1].variableId,e.board.variables[0].id);
  assert.equal(info.nodes[1].conditional,true);
  assert.equal(info.nodes[1].fields,undefined);
  assert.equal(info.variables[0].value,undefined);
  assert.equal(info.execution.length,2);
  await e.run(e.targets());
  assert.equal(calls[0].options.light,'C');
  args.edges[0].port='option:shade';
  assert.throws(()=>compileWorkflow(args,emptyBoard(),catalog));
  args.nodes[0].variableId='pic';
  assert.throws(()=>compileWorkflow(args,emptyBoard(),catalog));
});

test('previous embedded declarations open without hidden links, lost readers or invented execution order',t=>{
  const {e,add}=setup(t);
  const image=add('generate','image',{prompt:'test'});
  const legacy={version:1,frames:[],view:{x:0,y:0,z:1},nodes:[
    {id:'a',role:'varNumber',kind:'number',title:'Count',conditional:false,params:{a:'7'},prompt:'',...pos},
    {id:'r',role:'readVariable',kind:'number',title:'Count',params:{},prompt:'',...pos},
    {id:'v',role:'varEnum',kind:'enum',title:'Light',conditional:true,binding:enumBinding(model,'option:light'),
      params:{condition:'false',a:'A',b:'B'},prompt:'',...pos},image
  ],edges:[
    {id:'ref',from:'a',to:'r',port:'variable',kind:'number'},
    {id:'link',from:'r',to:image.id,port:'option:steps',kind:'number'},
    {id:'option',from:'v',to:image.id,port:'option:light',kind:'enum'}
  ]};
  const old=structuredClone(legacy);
  const restored=readBoard(legacy);
  assert.deepEqual(legacy,old);
  assert.equal(restored.exec.length,0);
  assert.equal(restored.variables.length,2);
  assert.equal(restored.edges.length,2);
  assert.equal(restored.nodes[0].role,'readVariable');
  assert.equal(restored.nodes[1].variableId,restored.nodes[0].variableId);
  assert.equal(restored.nodes[2].params.b,'B');
  assert.deepEqual(readBoard(restored),restored);
  assert.deepEqual(requestFor(image,inspect(restored,catalog)).options,{steps:7,light:'B'});
  e.changeProject(restored);
  assert.equal(e.check(e.targets()).length,0);
  assert.equal(e.state.error.code,'assignmentOrder');
  chain(e,restored.nodes[2],image);
  assert.deepEqual(e.check(e.targets()),['v',image.id]);
});
