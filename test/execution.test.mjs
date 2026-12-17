import assert from 'node:assert/strict';
import test from 'node:test';
import { uid, readBoard, emptyBoard } from '../lib/graph.js';
import { returnOf } from '../lib/flows.js';
import { controlLink, ENTRY } from '../lib/control.js';
import { UNKNOWN } from '../lib/variables.js';
import { programBoard,playRun } from '../lib/execution.js';
import { edgeVelocity } from '../src/viewport.js';
import { changeInterface, makePort } from '../src/flow-editor.js';
import { p, rect, setup, t } from './workflow-fixture.mjs';

test('one reader sees the value at each action, Start resets defaults and unrelated writers stay dormant',async t=>{
  const {e,add,link,chain,start,set,declare,calls,val}=setup(t);
  const v=declare('text','Season','early');
  const get=e.addReader(v.id,p);
  const a=e.addSetter(v.id,p),b=e.addSetter(v.id,p),orphan=e.addSetter(v.id,p);
  set(a,'a','spring');set(b,'a','summer');set(orphan,'a','untouched');
  const frames=['one','two','three'].map(title=>add('generate','image',{title}));
  for(const n of frames) link(get,n,'text');
  const other=add('generate','image',{prompt:'not scheduled'});
  chain(start(),frames[0],a,frames[1],b,frames[2]);
  assert.equal(e.variableValue(v.id),UNKNOWN);
  assert.deepEqual(e.targets(),[ENTRY]);
  const sequence=[frames[0].id,a.id,frames[1].id,b.id,frames[2].id];
  assert.deepEqual(e.check(e.targets()),sequence);
  assert.deepEqual(e.check([frames[1].id]),sequence.slice(0,3));
  assert.ok(!sequence.includes(other.id));
  assert.equal(calls.length,0);
  for(let i=0;i<2;i++) {
    await e.run(e.targets());
    assert.equal(e.state.toast.code,'complete');
    assert.deepEqual(calls.slice(-3).map(c=>c.prompt),['early','spring','summer']);
    assert.equal(e.variableValue(v.id),'summer');
    assert.equal(val(a),'spring');
    assert.equal(val(b),'summer');
  }
  assert.equal(calls.length,6);
  const saved=readBoard(structuredClone(e.project));
  assert.equal(saved.variables[0].value,'early');
  assert.equal(saved.exec.length,5);
  assert.equal(saved.entry.id,ENTRY);
  e.move([b.id],7,9,Symbol());
  assert.equal(e.variableValue(v.id),'summer');
  e.remove([orphan.id]);
  assert.equal(e.variableValue(v.id),UNKNOWN);
});

test('two read-modify-writes snapshot their values without making a data cycle',async t=>{
  const {e,declare,add,set,start,chain,link,val}=setup(t);
  const counter=declare('number','Counter','3');
  const read=e.addReader(counter.id,p);
  const inc=add('sum');link(read,inc,'a');set(inc,'b',1);
  const a=e.addSetter(counter.id,p),b=e.addSetter(counter.id,p);
  link(inc,a,'a');link(inc,b,'a');chain(start(),a,b);
  assert.deepEqual(e.check(e.targets()),[a.id,b.id]);
  await e.run(e.targets());
  assert.equal(e.state.toast.code,'processed');
  assert.deepEqual([val(a),val(b),val(read),val(inc)],['4','5','5','6']);
  assert.equal(e.variable(counter.id).value,'3');
  await e.run([a.id]);
  assert.deepEqual([val(a),val(read)],['4','4']);
  await e.run(e.targets());
  assert.equal(val(read),'5');
});

for(const kind of ['image','audio','video']) test(kind+' variables carry references, switch sources during a run and survive reload',async t=>{
  const {e,declare,add,set,link,chain,start,calls}=setup(t);
  const ext={image:'png',audio:'wav',video:'mp4'}[kind];
  const v=declare(kind,'Asset');
  const first=e.addSetter(v.id,p),second=e.addSetter(v.id,p),read=e.addReader(v.id,p);
  const src=add('source',kind,{asset:'initial.'+ext});
  const build=add('generate',kind,{prompt:'new'});
  const one=add('generate',kind,{prompt:'one'}),two=add('generate',kind,{prompt:'two'});
  link(src,first,'a');link(build,second,'a');link(read,one,kind);link(read,two,kind);
  chain(start(),first,one,build,second,two);
  assert.deepEqual(e.check(e.targets()),[first.id,one.id,build.id,second.id,two.id]);
  assert.equal(calls.length,0);
  await e.run(e.targets());
  assert.deepEqual(calls.map(c=>c.prompt),['one','new','two']);
  assert.equal(calls[0].references[0].asset,'initial.'+ext);
  assert.equal(calls[2].references[0].asset,'generated-2.'+ext);
  assert.equal(e.variableValue(v.id).asset,'generated-2.'+ext);
  const saved=readBoard(JSON.parse(JSON.stringify(e.project)));
  assert.equal(saved.variables[0].value,undefined);
  assert.equal(saved.exec.length,5);
  e.changeProject(saved);
  assert.equal(e.variableValue(v.id),UNKNOWN);
  e.patch(first.id,{conditional:true});
  set(first,'condition',false);
  assert.deepEqual(e.check(e.targets()),[]);
  assert.equal(e.state.error.code,'emptySource');
  set(first,'condition',true);
  assert.equal(e.check(e.targets()).length,5);
});

test('undefined reads and an invalid order are blocked before any paid request',async t=>{
  const {e,declare,add,link,chain,start,calls}=setup(t);
  const v=declare('text','Title');
  const write=e.addSetter(v.id,p),read=e.addReader(v.id,p);
  const a=add('generate','image',{prompt:'should not run'}),b=add('generate','image');
  link(read,b,'text');chain(start(),a,b,write);
  await e.run(e.targets());
  assert.equal(e.state.error.code,'undefinedValue');
  assert.equal(calls.length,0);
  e.unlink({id:start().id,kind:'exec',side:'out'});
  e.unlink({id:b.id,kind:'exec',side:'out'});
  chain(start(),write);
  const writer=add('writeText','text');e.patch(writer.id,{params:{...writer.params,instruction:'write'}});link(writer,write,'a');chain(write,writer);
  assert.deepEqual(e.check(e.targets()),[]);
  assert.equal(e.state.error.code,'assignmentOrder');
  assert.equal(calls.length,0);
});

test('execution arrows are unique, acyclic, typed, removable, restorable and never duplicate main Start',t=>{
  const {e,declare,add,link,start,chain}=setup(t);
  const v=declare('boolean','Flag','false');
  const a=e.addSetter(v.id,p),b=e.addSetter(v.id,p),read=e.addReader(v.id,p);
  chain(a,b);
  chain(b,a);assert.equal(e.state.toast.code,'cycle');
  chain(start(),b);assert.equal(e.state.toast.code,'execOccupied');
  chain(start(),read);assert.equal(e.state.toast.code,'wrongType');
  e.link({id:ENTRY,side:'out',kind:'exec',port:'exec'},{id:a.id,side:'in',kind:'boolean',port:'a'});
  assert.equal(e.state.toast.code,'wrongType');assert.equal(e.board.edges.length,0);
  chain(start(),a);
  assert.equal(e.board.exec.length,2);
  const board=readBoard(e.board);
  assert.throws(()=>readBoard({...board,exec:[...board.exec,controlLink(uid(),b.id,a.id)]}),{code:'badGraph'});
  assert.throws(()=>readBoard({...board,exec:[controlLink(uid(),ENTRY,read.id)]}),{code:'badGraph'});
  assert.throws(()=>readBoard({...board,nodes:[...board.nodes,{...board.entry,id:uid()}]}),{code:'badGraph'});
  e.select([ENTRY]);assert.ok(!e.copy());e.remove();
  assert.equal(e.board.entry.id,ENTRY);
  assert.equal(e.board.exec.length,2);
  e.remove([a.id]);assert.equal(e.board.exec.length,0);e.history();
  assert.equal(e.board.exec.length,2);
  e.select([a.id,b.id]);e.copy();assert.ok(e.paste());
  assert.equal(e.board.exec.length,3);
  assert.equal(e.visibleNodes.filter(n=>n.role==='start').length,1);
  assert.equal(e.variable(v.id).value,'false');
  e.select([a.id,b.id]);const doc=e.exportSelection();
  assert.equal(doc.exec.length,2);
  assert.equal(doc.variables.length,1);
  assert.ok(e.paste(p,doc));
  assert.equal(e.board.exec.filter(edge=>edge.from===ENTRY).length,1);
  assert.equal(e.variables.length,2);
  assert.equal(readBoard(e.board).exec.length,4);
});

test('a call snapshots its input and output, and a global assignment is visible to the next main step',async test=>{
  const {e,declare,add,link,chain,set,start,calls,val}=setup(test);
  const v=declare('text','Location','original');
  const flow=e.newFlow(rect,t);
  const source=start(),ret=returnOf(e.board),arg=source.ports[0],result=ret.ports[0];
  const w=e.addSetter('@'+v.id,p);set(w,'a','inside');
  const global=e.addReader('@'+v.id,p);
  const join=add('join','text',{parts:['',''],separator:'+'});
  link(source,join,'part:0','text',arg.id);link(global,join,'part:1');
  link(join,ret,result.id);
  chain(source,w,ret);
  e.switchTab();
  const read=e.addReader(v.id,p),call=e.addCall(flow.id,p);
  link(read,call,arg.id);
  const one=add('generate','image');link(read,one,'text');
  const later=e.addSetter(v.id,p);set(later,'a','later');
  const two=add('generate','image');link(call,two,'text','text',result.id);
  chain(start(),call,one,later,two);
  assert.equal(e.variableValue(v.id),UNKNOWN);
  assert.deepEqual(e.check(e.targets()),[call.id+'/'+w.id,one.id,later.id,two.id]);
  await e.run(e.targets());
  assert.equal(e.state.toast.code,'complete');
  assert.deepEqual(calls.map(c=>c.prompt),['inside','original+inside']);
  assert.equal(val(call,result.id),'original+inside');
  assert.equal(e.variableValue(v.id),'later');
  assert.equal(e.variable(v.id).value,'original');
});

test('each repeated subworkflow gets its own local counter, including calls inside another subworkflow',async test=>{
  const {e,declare,add,chain,link,fold,set,start,calls}=setup(test);
  const f=e.newFlow(rect,t);
  const result=makePort('number','Count');
  e.changeProject(changeInterface(e.project,f.id,'Next count',[],[result]).project);
  const local=declare('number','index','2');
  const read=e.addReader(local.id,p),inc=add('sum');link(read,inc,'a');set(inc,'b',1);
  const w=e.addSetter(local.id,p);link(inc,w,'a');
  const ret=returnOf(e.board);link(read,ret,result.id);chain(start(),w,ret);
  e.switchTab();
  assert.equal(e.variables.length,0);
  const a=e.addCall(f.id,p),b=e.addCall(f.id,p);
  const one=add('generate','image',{prompt:'one'}),two=add('generate','image',{prompt:'two'});
  link(a,one,'option:n','number',result.id);link(b,two,'option:n','number',result.id);
  chain(start(),a,one,b,two);
  const [,nested]=fold(b);
  assert.equal(e.project.exec.length,4);
  assert.ok(e.project.exec.some(edge=>edge.to===nested.id));
  assert.deepEqual(e.check(e.targets()),[a.id+'/'+w.id,one.id,nested.id+'/'+b.id+'/'+w.id,two.id]);
  await e.run(e.targets());
  assert.equal(e.state.toast.code,'complete');
  assert.deepEqual(calls.map(c=>[c.prompt,c.options.n]),[['one',3],['two',3]]);
  assert.equal(e.project.flows[0].variables[0].value,'2');
  assert.equal(readBoard(e.project).variables.length,0);
});

test('folding a connected setter keeps the control chain and declaration, moving the call does not reset it',async test=>{
  const {e,declare,add,link,chain,fold,set,start,calls}=setup(test);
  const v=declare('text','Season');
  const w=e.addSetter(v.id,p);set(w,'a','summer');
  const get=e.addReader(v.id,p),img=add('generate','image');
  link(get,img,'text');chain(start(),w,img);
  const [f,call]=fold(w);
  assert.equal(f.exec.length,2);
  assert.equal(f.nodes.find(n=>n.id===w.id).variableId,'@'+v.id);
  assert.equal(e.variable(v.id).value,undefined);
  assert.deepEqual(e.check(e.targets()),[call.id+'/'+w.id,img.id]);
  await e.run(e.targets());
  assert.deepEqual(calls.map(c=>c.prompt),['summer']);
  e.move([call.id],10,12,Symbol());
  assert.equal(e.variableValue(v.id),'summer');
  e.select([call.id,get.id,img.id]);
  const doc=readBoard(e.exportSelection());
  assert.equal(doc.variables.length,1);
  assert.equal(doc.exec.length,2);
  assert.equal(doc.flows[0].exec.length,2);
  e.changeProject(emptyBoard(),'');assert.ok(e.paste(p,doc));
  assert.notEqual(e.variables[0].key,v.id);
  await e.run(e.targets());
  assert.deepEqual(calls.map(c=>c.prompt),['summer','summer']);
});

test('auto-pan is zero inside, ramps smoothly near the visible bounds and is capped beyond the edge',()=>{
  const area={left:210,top:60,width:680,height:420};
  for(const point of [{x:310,y:115},{x:831,y:362}]) {
    const v=edgeVelocity(point,area);
    assert.ok(v.x===0 && v.y===0);
  }
  assert.equal(edgeVelocity({x:210,y:61},area).x,-330);
  assert.equal(edgeVelocity({x:1000,y:600},area).x,330);
  assert.equal(edgeVelocity({x:1000,y:600},area).y,330);
  const a=edgeVelocity({x:870,y:84},area);
  const b=edgeVelocity({x:880,y:70},area);
  assert.ok(a.x>0 && b.x>a.x && b.x<330 && a.y<0 && b.y<a.y);
});

test('a detached control chain cannot accidentally run every task, and a mixed selection keeps unrelated targets',async t=>{
  const {e,add,declare,chain,start,calls,set,link}=setup(t);
  const v=declare('text','Mood','early'),get=e.addReader(v.id,p),w=e.addSetter(v.id,p);
  set(w,'a','late');
  const target=add('generate','image'),other=add('generate','image',{prompt:'other'});
  link(get,target,'text');chain(w,target);
  await e.run(e.targets());
  assert.equal(e.state.error.code,'assignmentOrder');
  assert.equal(calls.length,0);
  chain(start(),w);
  e.select([target.id,other.id]);
  assert.deepEqual(e.check(e.selectedTargets()),[w.id,target.id,other.id]);
  await e.run(e.selectedTargets());
  assert.deepEqual(calls.map(c=>c.prompt),['late','other']);
});

test('cached output cannot bypass a later explicit step',async t=>{
  const {e,add,declare,chain,start,calls,link}=setup(t);
  const v=declare('image','Cover'),w=e.addSetter(v.id,p);
  const source=add('generate','image',{prompt:'cached',results:[{asset:'cached.png',model:'Studio',time:1}]});
  link(source,w,'a');chain(start(),w,source);
  // Simulate a saved, previously generated asset with clean inputs.
  e.set({board:{...e.board,nodes:e.board.nodes.map(n=>n.id===source.id?{...n,dirty:false}:n)}});
  await e.run(e.targets());
  assert.equal(e.state.error.code,'assignmentOrder');
  assert.equal(calls.length,0);
});

test('a paid text job connected only to an unsequenced setter never runs implicitly',async t=>{
  const {e,declare,add,link,chain,start,set,calls}=setup(t);
  const v=declare('text','Story'),w=e.addSetter(v.id,p);
  const writer=add('writeText','text');set(writer,'text','draft');link(writer,w,'a');
  assert.deepEqual(e.targets(),[]);
  await e.run([w.id]);
  assert.equal(e.state.error.code,'assignmentOrder');
  assert.equal(calls.length,0);
  chain(start(),w);
  assert.deepEqual(e.check(e.targets()),[writer.id,w.id]);
  await e.run(e.targets());
  assert.equal(calls.length,1);
  assert.equal(e.variableValue(v.id),'DRAFT');
});

test('Start optimization keeps both execution arms and all indirect data dependencies',()=>{
  const original=emptyBoard();
  original.nodes=['a','b','branch','choice','left','right','source','unrelated'].map(id=>({id}));
  original.exec=[controlLink('begin',ENTRY,'branch'),controlLink('yes','branch','a','exec:true'),
    controlLink('no','branch','b','exec:false')];
  original.edges=[{from:'choice',to:'a'},{from:'left',to:'choice',port:'a'},{from:'right',to:'choice',port:'b'},
    {from:'source',to:'right'},{from:'b',to:'unrelated'}];
  original.flows=[{id:'flow'}];
  original.variables=[{id:'value'}];
  const pruned=programBoard(original,[ENTRY]);
  assert.deepEqual(pruned.nodes,original.nodes.slice(0,-1));
  assert.deepEqual(pruned.edges,original.edges.slice(0,-1));
  assert.equal(pruned.flows,original.flows);
  assert.equal(pruned.variables,original.variables);
  assert.equal(programBoard(original,['a']),original);
  assert.equal(original.nodes.length,8);
});

test('long local playback yields and respects stop before the next step',async t=>{
  let time=0,stopped=false;
  t.mock.method(Date,'now',()=>time+=20);
  await playRun({program:true,steps:[{type:'assign',id:'a'}]},{
    yield:async()=>{stopped=true;},
    stopped:()=>stopped,
    inspect(){assert.fail('stopped playback should not inspect another step');}
  });
  assert.equal(stopped,true);
});
