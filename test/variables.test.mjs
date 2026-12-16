import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyBoard, inspect, modelPatch, planRun, readBoard, requestFor, uid } from '../lib/graph.js';
import { enumBinding, textOutput, toolValue } from '../lib/fields.js';
import { definition, isVariable, reference } from '../lib/variables.js';
import { compileWorkflow, inspectWorkflow } from '../lib/workflows.js';
import { Editor } from '../src/editor.js';
import { nodeGroups } from '../src/node-menu.js';

const model={kind:'image',model:'Studio A',providerId:'demo',inputs:{text:{max:1}},canGenerate:true,
  options:{light:{type:'enum',choices:['A','B','C']},shade:{type:'enum',choices:['A','B','C']},
    detail:{type:'bool'},steps:{type:'int',min:0,max:40}}};
const other={...model,model:'Studio B'};
const catalog={models:[model,other],active:{},presets:{}};
const pos={x:200,y:50};
const input=(n,kind,port)=>({side:'in',kind,id:n.id,port});
const out=n=>({side:'out',kind:n.kind,id:n.id,port:n.kind});
function setup(t) {
  const e=new Editor(uid(),{});
  e.set({catalog,gate:''});
  t.after(()=>{clearTimeout(e.timer);clearTimeout(e.toastTimer);});
  const add=(role,kind,values)=>e.add(kind,role,pos,null,values);
  const patch=(n,key,v)=>e.patch(n.id,{params:{...e.getNode(n.id).params,[key]:String(v)}});
  return {e,add,patch,get:n=>textOutput(e.graph,n.id),request:n=>requestFor(e.getNode(n.id),e.graph)};
}

test('promote an enum in place, bind a comparison, read twice and retain the exact Anything field',t=>{
  const {e,add,patch,get,request}=setup(t);
  const image=add('generate','image',{prompt:'test',options:{light:'B'}});
  const variable=e.add('enum','varEnum',pos,input(image,'enum','option:light'),{title:'Lighting'});
  assert.equal(variable.conditional,true);
  assert.deepEqual([variable.params.a,variable.params.b],['B','A']);
  const condition=add('greater','boolean');
  patch(condition,'a',5);patch(condition,'b',1);
  e.link(out(condition),input(variable,'boolean','condition'));
  const second=add('generate','image',{prompt:'another'});
  const reader=e.addReader(variable.id,pos,input(second,'enum','option:light'));
  const otherRead=e.addReader(variable.id,pos);
  assert.equal(request(second).options.light,'B');
  patch(condition,'b',10);
  assert.deepEqual([get(reader),get(otherRead),request(image).options.light,request(second).options.light],['A','A','A','A']);
  assert.equal(e.modeLocked(variable.id),true);
  e.patch(variable.id,{conditional:false});
  assert.equal(e.getNode(variable.id).conditional,true);
  const invalid=input(second,'enum','option:shade');
  e.link(out(otherRead),invalid);
  assert.equal(e.state.toast.code,'wrongEnum');
  assert.ok(!nodeGroups(e,invalid).flatMap(g=>g.rows).some(row=>row.variable));
  e.patch(image.id,modelPatch(other));
  assert.deepEqual([...e.graph.invalid.values()],['wrongEnum']);
  e.patch(image.id,modelPatch(model));
  assert.equal(e.graph.invalid.size,0);
  assert.deepEqual(planRun(e.board,catalog,[image.id]),[image.id]);
  assert.equal(requestFor(e.getNode(image.id),inspect(readBoard(e.board),catalog)).options.light,'A');
});

test('variable scope uses stable ids through rename, duplicate, paste, export, unlink, delete, rebind and undo',t=>{
  const {e,add,patch,get}=setup(t);
  const a=add('varNumber','number',{title:'Rate'}),b=add('varNumber','number',{title:'Rate'});
  assert.equal(b.title,'Rate 2');
  patch(a,'a',12);patch(b,'a',18);
  const r=e.addReader(a.id,pos), plus=add('sum','number');
  e.link(out(r),input(plus,'number','a'));
  e.patch(a.id,{title:'Speed'});
  assert.equal(e.getNode(r.id).title,'Speed');
  e.patch(b.id,{title:' ＳＰＥＥＤ '});
  assert.equal(e.getNode(b.id).title,'Rate 2');
  e.unlink(out(a));
  assert.equal(get(plus),'12');
  e.select([r.id]);e.copy();assert.ok(e.paste());
  const pasted=e.getNode(e.state.selected[0]);
  assert.equal(definition(e.graph,pasted).id,a.id);
  const exported=readBoard(e.exportSelection());
  assert.equal(exported.nodes.length,2);
  e.select([a.id,r.id]);e.copy();assert.ok(e.paste());
  const group=e.state.selected.map(id=>e.getNode(id));
  const clone=group.find(isVariable),read=group.find(n=>n.role==='readVariable');
  assert.equal(clone.title,'Speed 2');
  assert.equal(definition(e.graph,read).id,clone.id);
  e.remove([a.id]);
  assert.equal(e.graph.issues.get(r.id),'missingVariable');
  assert.equal(e.graph.issues.get(plus.id),'missingVariable');
  assert.throws(()=>planRun(e.board,catalog,[plus.id]),{code:'missingVariable'});
  e.history();
  assert.equal(get(plus),'12');
  e.bindReader(r.id,b.id);
  assert.equal(get(plus),'18');
  e.link(out(plus),input(b,'number','a'));
  assert.equal(e.state.toast.code,'cycle');
  assert.equal(get(plus),'18');
  const forged={...e.board,edges:[...e.board.edges,{id:uid(),from:a.id,to:r.id,kind:'number',port:'variable'}]};
  assert.throws(()=>readBoard(forged),{code:'badGraph'});
  assert.equal(readBoard(e.board).edges.filter(reference).length,3);
});

test('promotion preserves text, explicit false and zero, splices existing connections and keeps unused branches dormant',t=>{
  const {e,add,patch,get,request}=setup(t);
  const image=add('generate','image',{prompt:'sky',options:{steps:0,detail:false}});
  const number=e.add('number','varNumber',pos,input(image,'number','option:steps'));
  const bool=e.add('boolean','varBoolean',pos,input(image,'boolean','option:detail'));
  const text=e.add('text','varText',pos,input(image,'text','text'));
  assert.deepEqual([get(number),get(bool),get(text)],['0','false','sky']);
  assert.deepEqual(request(image).options,{detail:false,steps:0});
  const gate=e.add('text','varText',pos,input(image,'text','text'));
  assert.equal(get(gate),'sky');
  e.patch(gate.id,{conditional:true});
  const ai=add('writeText','text');
  patch(ai,'instruction','prompt');
  e.link(out(ai),input(gate,'text','b'));
  assert.deepEqual(planRun(e.board,catalog,[image.id]),[image.id]);
  patch(gate,'condition',false);
  assert.deepEqual(planRun(e.board,catalog,[image.id]),[ai.id,image.id]);
  e.unlink(input(gate,'text','b'));
  patch(gate,'b','rain');
  e.patch(gate.id,{conditional:false});
  assert.equal(get(gate),'sky');
  const saved=readBoard(e.board);
  assert.equal(saved.nodes.find(n=>n.id===gate.id).params.b,'rain');
});

test('assistant drafts support named, typed conditional variables and forward references with strict binding',()=>{
  const args={nodes:[
    {id:'read',kind:'enum',role:'readVariable',variableId:'v'},
    {id:'v',kind:'enum',role:'varEnum',binding:enumBinding(model,'option:light'),title:'Light',
      conditional:true,fields:[{port:'condition',value:'false'},{port:'a',value:'A'},{port:'b',value:'C'}]},
    {id:'pic',kind:'image',prompt:'mist'}],edges:[{from:'read',to:'pic',port:'option:light'}]};
  const board={...emptyBoard(),...compileWorkflow(args,emptyBoard(),catalog)};
  assert.equal(requestFor(board.nodes[2],inspect(board,catalog)).options.light,'C');
  const info=inspectWorkflow(board,catalog);
  assert.equal(info.nodes[0].variableId,board.nodes[1].id);
  assert.equal(info.nodes[1].conditional,true);
  assert.equal(info.nodes[1].fields,undefined);
  args.edges[0].port='option:shade';
  assert.throws(()=>compileWorkflow(args,emptyBoard(),catalog));
  args.nodes[0].variableId='pic';
  assert.throws(()=>compileWorkflow(args,emptyBoard(),catalog));
});
