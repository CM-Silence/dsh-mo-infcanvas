import assert from 'node:assert/strict';
import test from 'node:test';
import { inspect, uid, readBoard, requestFor, makeCall } from '../lib/graph.js';
import { enumEntries, textOutput } from '../lib/fields.js';
import { isCall, startOf, returnOf, sheet } from '../lib/flows.js';
import { compileWorkflow, inspectWorkflow } from '../lib/workflows.js';
import { Editor } from '../src/editor.js';
import { changeInterface, makePort } from '../src/flow-editor.js';
import { heightOf, socketPoint } from '../src/layout.js';

const model={kind:'image',model:'Studio',providerId:'studio',canGenerate:true,
  inputs:{text:{max:1},image:{local:true,max:3}},options:{light:{type:'enum',choices:['A','B']},
  tone:{type:'enum',choices:['A','B']},n:{type:'number',min:0,max:100},detail:{type:'boolean'}}};
const video={kind:'video',model:'Video',providerId:'video',inputs:{text:{max:1},video:{max:1,local:true},image:{max:2,local:true}},canGenerate:true};
const audio={kind:'audio',model:'Music',providerId:'audio',inputs:{text:{max:1},audio:{max:1,local:true}},canGenerate:true};
const catalog={models:[model,video,audio],presets:{},active:{}};
const p={x:10,y:10},rect={width:1140,height:850},t=k=>k;
const wire=(from,to,kind,port,out)=>({id:uid(),from:from.id,to:to.id,kind,port,...(out && {out})});
function setup(test) {
  const calls=[];
  const api={
    async save(board,revision) {readBoard(JSON.parse(JSON.stringify(board)));return {revision:revision+1};},
    async start(job,data) {
      calls.push(data);
      return {state:'done',result:{model:data.model || 'chat',time:Date.now(),
        ...(data.kind==='text'?{text:data.prompt.toUpperCase()}:{asset:'generated-'+calls.length+'.png'})}};
    }
  };
  const e=new Editor(uid(),api);
  e.set({catalog,gate:''});e.ready=true;
  test.after(()=>{clearTimeout(e.timer);clearTimeout(e.toastTimer);});
  const add=(role,kind='number',values={})=>e.add(kind,role,{x:e.board.nodes.length*310,y:0},null,values);
  const set=(n,key,v)=>e.patch(n.id,{params:{...e.getNode(n.id).params,[key]:String(v)}});
  const link=(a,b,port,kind=a.kind,out)=>e.link({id:a.id,kind,side:'out',port:out||kind},{id:b.id,kind,side:'in',port});
  const fold=(...nodes)=>{
    e.select(nodes.map(n=>n.id));
    const flow=e.newFlow(rect,t,true);
    assert.ok(flow,e.state.toast?.code);
    return [flow,e.getNode(e.state.selected[0])];
  };
  const val=(n,out)=>textOutput(e.graph,n.id,out);
  const req=n=>requestFor(e.getNode(n.id),e.graph);
  return {e,add,set,link,fold,val,req,calls};
}

test('folding cuts exactly the boundary, deduplicates fan-out and preserves global and local variables',test=>{
  const {e,add,set,link,fold,val}=setup(test);
  const a=add('varNumber','number',{title:'rate'});set(a,'a',4);
  const b=add('sum'),c=add('multiply'),d=add('sum'),h=add('sum');
  set(b,'b',3);
  link(a,b,'a');link(b,c,'a');link(a,c,'b');link(c,d,'a');link(c,h,'b');
  const [flow,call]=fold(b,c);
  assert.equal(startOf(flow).ports.length,1);
  assert.equal(returnOf(flow).ports.length,1);
  assert.equal(e.board.edges.length,3);
  assert.equal(val(d),'28');assert.equal(val(h),'28');
  assert.deepEqual(e.state.selected,[call.id]);
  assert.equal(val(call,returnOf(flow).ports[0].id),'28');
  e.history();assert.equal(e.project.flows,undefined);assert.equal(val(h),'28');
  e.history(true);
  e.switchTab(flow.id);
  const view={x:302,y:184,z:.6};
  e.view(view);
  const local=add('varNumber','number',{title:'rate'});set(local,'a',7);
  const global=e.addReader('@'+a.id,p);
  const read=e.addReader(local.id,p);
  assert.equal(val(read),'7');
  assert.equal(val(global),'4');
  assert.equal(e.variables.length,2);
  e.switchTab();assert.equal(e.variables.length,1);
  set(a,'a',9);
  assert.equal(val(d),'108');
  const doc=readBoard(JSON.parse(JSON.stringify(e.project)));
  e.switchTab(flow.id);
  assert.deepEqual(e.board.view,view);
  assert.equal(val(global),'9');
  assert.equal(val(read),'7');
  const index=inspect(sheet(doc,flow.id),catalog);
  assert.equal(textOutput(index,global.id),'9');
  assert.equal(textOutput(index,read.id),'7');
  e.remove([startOf(flow).id,returnOf(flow).id]);
  assert.equal(e.board.nodes.filter(n=>n.role==='start'||n.role==='return').length,2);
});

test('one reusable enum function drives separate Anything calls and rejects a different enum with the same options',test=>{
  const {e,add,set,link,fold,val,req}=setup(test);
  const a=add('varNumber');set(a,'a',2);
  const gt=add('greater','boolean');set(gt,'b',3);link(a,gt,'a');
  const one=add('generate','image',{prompt:'one'});
  const choice=e.add('enum','varEnum',p,{id:one.id,side:'in',kind:'enum',port:'option:light'});
  link(gt,choice,'condition');
  const [flow,call]=fold(gt,choice);
  const input=startOf(flow).ports[0],output=returnOf(flow).ports[0];
  const other=e.addCall(flow.id,p);
  set(other,input.id,8);
  const two=add('generate','image',{prompt:'two'});
  link(other,two,'option:light','enum',output.id);
  assert.deepEqual([req(one).options.light,req(two).options.light],['B','A']);
  assert.equal(val(call,output.id),'B');
  link(other,two,'option:tone','enum',output.id);
  assert.equal(e.state.toast.code,'wrongEnum');
  const saved=readBoard(e.project);
  const update=changeInterface(saved,flow.id,'Lighting',[{...input,name:'shot'}],[{...output,name:'light'}]);
  e.changeProject(update.project);
  assert.equal(update.removed,0);
  assert.equal(req(two).options.light,'A');
  const updated=changeInterface(saved,flow.id,'Lighting',[],[]);
  assert.equal(updated.removed,5);
  e.changeProject(updated.project);
  assert.equal(e.board.edges.length,0);
  assert.equal(e.getNode(other.id).params[input.id],undefined);
  assert.equal(e.graph.flows.get(flow.id).nodes.find(n=>n.role==='start').ports.length,0);
  e.history();assert.equal(req(two).options.light,'A');
});

test('custom multi-port Start and Return support seven typed values, direct pass-through, reorder, enum checks and media',test=>{
  const {e,add,link,val,req}=setup(test);
  const f=e.newFlow(rect,t);
  const kinds=['text','number','boolean','enum','image','audio','video'];
  const inputs=kinds.map(k=>makePort(k,k,enumEntries(catalog)[0]));
  const outputs=kinds.map(k=>makePort(k,k,enumEntries(catalog)[0]));
  const {project}=changeInterface(e.project,f.id,'pass',inputs,outputs);
  e.changeProject(project);
  const start=startOf(e.board),end=returnOf(e.board);
  for(const [i,kind] of kinds.entries()) link(start,end,outputs[i].id,kind,inputs[i].id);
  assert.equal(e.board.edges.length,7);
  e.switchTab();
  const call=e.addCall(f.id,p);
  const set=(i,value)=>e.patch(call.id,{params:{...e.getNode(call.id).params,[inputs[i].id]:value}});
  set(0,'mist');set(1,'17');set(2,'true');set(3,'B');
  for(const i of [4,5,6]) link(add('source',kinds[i],{asset:'input-'+i}),call,inputs[i].id,kinds[i]);
  const img=add('generate','image');
  for(const [i,port] of ['text','option:n','option:detail','option:light','image'].entries()) link(call,img,port,kinds[i],outputs[i].id);
  assert.equal(val(call,outputs[0].id),'mist');
  assert.equal(req(img).prompt,'mist');
  assert.deepEqual(req(img).options,{n:17,detail:true,light:'B'});
  assert.equal(req(img).references[0].asset,'input-4');
  for(const i of [5,6]) {
    const dst=add('generate',kinds[i],{prompt:'pass'});
    link(call,dst,kinds[i],kinds[i],outputs[i].id);
    assert.equal(req(dst).references[0].asset,'input-'+i);
    assert.deepEqual(e.check([dst.id]),[dst.id]);
  }
  const graph=readBoard(e.project);
  assert.equal(graph.edges.length,10);
  assert.deepEqual(e.check([img.id]),[img.id]);
  const ordered=changeInterface(graph,f.id,'pass',inputs.slice().reverse(),outputs.slice().reverse());
  assert.equal(ordered.removed,0);
  e.changeProject(ordered.project);
  assert.equal(req(img).options.light,'B');
  const heights=outputs.map(out=>socketPoint(call,'out',out.id,e.graph).y-call.y);
  assert.equal(new Set(heights).size,7);
  assert.ok(heights[0]<heightOf(call,e.graph));
  const changed=changeInterface(e.project,f.id,'pass',inputs,outputs.map((o,i)=>i!==3?o:{...o,binding:enumEntries(catalog)[1].binding}));
  assert.equal(changed.removed,2);
  const forged=structuredClone(graph);
  forged.edges[0].port=inputs[0].id;
  assert.throws(()=>readBoard(forged));
});

test('nested calls remain independent on export and append, with bounds on recursion and expansion',test=>{
  const {e,add,link,fold,val,set}=setup(test);
  const a=add('varNumber');set(a,'a',5);
  const mid=add('sum');set(mid,'b',2);link(a,mid,'a');
  const dest=add('multiply');set(dest,'b',3);link(mid,dest,'a');
  const [f,call]=fold(mid);
  const [g,nested]=fold(call);
  assert.equal(val(dest),'21');
  const second=e.addCall(g.id,p);
  set(second,startOf(g).ports[0].id,9);
  assert.equal(val(second,returnOf(g).ports[0].id),'11');
  assert.equal(val(nested,returnOf(g).ports[0].id),'7');
  e.switchTab(f.id);
  assert.ok(!e.addCall(f.id,p));assert.equal(e.state.toast.code,'recursiveFlow');
  assert.ok(!e.addCall(g.id,p));assert.equal(e.state.toast.code,'recursiveFlow');
  e.switchTab();
  assert.ok(!e.deleteFlow(f.id));assert.equal(e.state.toast.code,'flowInUse');
  const cycle=structuredClone(e.project);
  cycle.flows[0].nodes.push(makeCall(g.id,p));
  assert.throws(()=>readBoard(cycle),{code:'recursiveFlow'});
  const invalid=structuredClone(e.project);
  invalid.flows[0].nodes=invalid.flows[0].nodes.filter(n=>n.role!=='start');
  assert.throws(()=>readBoard(invalid),{code:'badGraph'});
  const doc=readBoard(e.project);
  e.select([nested.id]);
  const packet=e.exportSelection();
  assert.equal(packet.flows.length,2);
  assert.equal(packet.nodes.length,1);
  assert.ok(e.paste(p,packet));
  assert.equal(e.project.flows.length,4);
  const newCall=e.getNode(e.state.selected[0]);
  assert.notEqual(newCall.flowId,nested.flowId);
  assert.equal(readBoard(e.project).flows.length,4);
  const huge=structuredClone(doc);
  for(let i=0;i<14;i++) {
    const child=huge.flows.at(-1);
    const clone=structuredClone(huge.flows[1]);
    clone.id=uid();clone.title='Nested '+i;
    clone.nodes.find(isCall).flowId=child.id;
    clone.edges=[]; // The new child has its own port identifiers.
    clone.nodes.push(makeCall(child.id,p));
    huge.flows.push(clone);
  }
  assert.throws(()=>readBoard(huge),{code:'flowLimit'});
});

test('folding a variable preserves readers outside the selection, and an external variable read becomes a scoped dependency',test=>{
  const {e,add,fold,link,set,val}=setup(test);
  const rate=add('varNumber');set(rate,'a',7);
  const r=e.addReader(rate.id,p);
  const sum=add('sum');set(sum,'b',3);link(r,sum,'a');
  const [a,call]=fold(sum,r);
  const out=returnOf(a).ports[0].id;
  assert.equal(val(call,out),'10');
  set(rate,'a',9);
  assert.equal(val(call,out),'12');
  link(call,rate,'a','number',out);
  assert.equal(e.state.toast.code,'cycle');
  assert.equal(val(call,out),'12');
  const [b,c]=fold(rate);
  assert.equal(val(call,out),'12');
  e.switchTab(b.id);
  set(rate,'a',14);
  e.switchTab();
  assert.equal(val(call,out),'17');
  const another=e.addReader(rate.id,p);
  assert.equal(val(another),'14');
  assert.equal(val(c,returnOf(b).ports[0].id),'14');
  e.remove([rate.id]);
  assert.equal(e.graph.issues.get(another.id),'missingVariable');
  assert.ok([...e.runtime.issues.values()].includes('missingVariable'));
  e.history();
  assert.equal(val(another),'14');
});

test('isolated execution, cache persistence and dirty propagation for media and DSH text jobs',async test=>{
  const {e,add,link,fold,set,req,calls}=setup(test);
  const text=add('source','text',{prompt:'first'});
  const write=add('writeText','text');set(write,'instruction','write');
  const image=add('generate','image');
  link(text,write,'text');link(write,image,'text');
  const end=add('generate','video',{prompt:'movie'});link(image,end,'image');
  const [flow,one]=fold(write,image);
  const two=e.addCall(flow.id,p);
  set(two,startOf(flow).ports[0].id,'second');
  const output=returnOf(flow).ports[0].id;
  const last=add('generate','video',{prompt:'trailer'});link(two,last,'image','image',output);
  assert.equal(e.targets().length,6);
  await e.run([end.id,last.id]);
  assert.equal(e.state.toast.code,'complete');
  assert.deepEqual(calls.map(v=>v.prompt),['first','FIRST','movie','second','SECOND','trailer']);
  assert.equal(calls[2].references[0].asset,'generated-2.png');
  assert.equal(calls[5].references[0].asset,'generated-5.png');
  assert.equal(e.getNode(one.id).cache.length,2);
  assert.equal(e.getNode(two.id).cache.length,2);
  e.set({board:readBoard(structuredClone(e.project))});
  assert.equal(req(end).references[0].asset,'generated-2.png');
  assert.equal(req(last).references[0].asset,'generated-5.png');
  assert.deepEqual(e.check([end.id]),[end.id]);
  set(two,startOf(flow).ports[0].id,'third');
  assert.equal(e.getNode(last.id).dirty,true);
  assert.equal(e.getNode(end.id).dirty,false);
  assert.equal(e.check([last.id]).length,3);
  assert.deepEqual(e.check([end.id]),[end.id]);
  e.switchTab(flow.id);
  e.move([write.id],10,20);
  e.switchTab();assert.deepEqual(e.check([end.id]),[end.id]);
  e.switchTab(flow.id);
  set(write,'instruction','new instruction');
  e.switchTab();
  assert.equal(e.check([end.id]).length,3);
  assert.equal(e.getNode(end.id).dirty,true);
  assert.equal(e.getNode(one.id).cache.every(v=>v.dirty),true);
  assert.equal(e.getNode(two.id).cache.every(v=>v.dirty),true);
  assert.equal(calls.length,6);
});

test('validation refuses ports of a different type, recursive extraction and malformed output handles atomically',test=>{
  const {e,add,set,link,fold}=setup(test);
  const a=add('sum'),b=add('multiply'),c=add('sum');
  set(a,'a',1);link(a,b,'a');link(b,c,'b');
  e.select([a.id,c.id]);
  const before=e.project;
  assert.ok(!e.newFlow(rect,t,true));
  assert.equal(e.state.toast.code,'splitSelection');
  assert.equal(e.project,before);
  const [flow,call]=fold(b);
  const graph=e.project;
  for(const change of [
    doc=>doc.edges.find(e=>e.from===call.id).out='unknown',
    doc=>doc.flows[0].nodes.push({...startOf(flow),id:uid()}),
    doc=>startOf(doc.flows[0]).ports[0].kind='image',
    doc=>returnOf(doc.flows[0]).ports[0].id='__proto__',
    doc=>doc.flows[0].edges[0].from='not-in-scope',
    doc=>doc.flows[0].id='no-longer-exists',
  ]) {
    const draft=structuredClone(graph);
    change(draft);
    assert.throws(()=>readBoard(draft),{code:'badGraph'});
  }
});

test('assistant uses named call ports, privacy-safe signatures and verified output kinds without starting generation',test=>{
  const {e,add,set,link,fold,calls}=setup(test);
  const source=add('varNumber','number',{title:'Rate'});set(source,'a',8);
  const plus=add('sum');set(plus,'b',1);link(source,plus,'a');
  const [flow]=fold(plus);
  const info=inspectWorkflow(e.project,catalog);
  const [signature]=info.subflows;
  assert.equal(signature.id,flow.id);
  assert.ok(!Object.hasOwn(signature.inputs[0],'value'));
  const args={nodes:[
    {id:'a',role:'call',kind:'flow',flowId:flow.id,fields:[{port:signature.inputs[0].id,value:'8'}]},
    {id:'b',kind:'image',prompt:'test'}],
    edges:[{from:'a',out:signature.outputs[0].id,to:'b',port:'option:n'}]};
  const draft=compileWorkflow(args,e.project,catalog);
  assert.ok(e.addDraft(draft,rect));
  assert.equal(requestFor(e.getNode(draft.nodes[1].id),e.graph).options.n,9);
  assert.equal(calls.length,0);
  args.edges[0].out='p_unknown';
  assert.throws(()=>compileWorkflow(args,e.project,catalog));
  args.edges[0].out=signature.outputs[0].id;
  args.nodes[0].fields[0].value='abc';
  assert.throws(()=>compileWorkflow(args,e.project,catalog));
});

test('cross-tab clipboard keeps global reads and does not expose local variables to another function',test=>{
  const {e,add,set,val}=setup(test);
  const a=add('varNumber','number',{title:'Quantity'});set(a,'a',56);
  const read=e.addReader(a.id,p);
  e.select([read.id]);e.copy();
  const f=e.newFlow(rect,t);
  assert.ok(e.paste());
  const local=e.getNode(e.state.selected[0]);
  assert.equal(local.globalId,a.id);
  assert.equal(val(local),'56');
  e.select([local.id]);e.copy();e.switchTab();
  assert.ok(e.paste());
  const back=e.getNode(e.state.selected[0]);
  assert.equal(back.globalId,undefined);
  assert.equal(val(back),'56');
  e.patch(a.id,{title:'Amount'});
  e.switchTab(f.id);
  assert.equal(e.getNode(local.id).title,'Amount');
  const privateVar=add('varNumber','number',{title:'Amount'});
  const privateRead=e.addReader(privateVar.id,p);
  e.select([privateRead.id]);e.copy();
  e.newFlow(rect,t);
  assert.ok(e.paste());
  assert.equal(e.graph.issues.get(e.state.selected[0]),'missingVariable');
  assert.equal(readBoard(e.project).flows.length,2);
});

test('changing port kinds refuses malformed booleans and keeps dangling outputs from running a consumer',test=>{
  const {e,add,link}=setup(test);
  const flow=e.newFlow(rect,t);
  const input=makePort('boolean','flag'),output=makePort('text','caption');
  const {project}=changeInterface(e.project,flow.id,'pass',[input],[output]);
  e.changeProject(project,'');
  const call=e.addCall(flow.id,p);
  const image=add('generate','image');
  link(call,image,'text','text',output.id);
  assert.equal(e.graph.issues.get(call.id),'missingOutput');
  assert.deepEqual(e.check([image.id]),[]);
  assert.equal(e.state.error.code,'missingOutput');
  const invalid=structuredClone(e.project);
  invalid.nodes[0].params[input.id]='not a boolean';
  assert.throws(()=>readBoard(invalid),{code:'badGraph'});
  delete invalid.nodes[0].params[input.id];
  startOf(invalid.flows[0]).ports[0].value='bad';
  assert.throws(()=>readBoard(invalid),{code:'badGraph'});
});

test('removing a typed output clears its implicit converter, invalidates consumers and preserves unrelated caches',async test=>{
  const {e,add,set,fold,link,calls}=setup(test);
  const sum=add('sum');set(sum,'a',8);
  const [flow,call]=fold(sum);
  const image=add('generate','image',{prompt:'fallback'});
  link(call,image,'text','text',returnOf(flow).ports[0].id);
  const other=add('generate','image',{prompt:'unrelated'});
  const end=add('generate','video',{prompt:'view'});link(image,end,'image');
  await e.run([end.id,other.id]);
  assert.equal(calls[0].prompt,'8');
  assert.equal(e.getNode(image.id).dirty,false);
  const {project,removed}=changeInterface(e.project,flow.id,'Updated',[],[]);
  assert.equal(removed,3);
  e.changeProject(project);
  assert.equal(e.board.nodes.some(n=>n.role==='numberText'),false);
  assert.equal(e.getNode(image.id).dirty,true);
  assert.equal(e.getNode(end.id).dirty,true);
  assert.equal(e.getNode(other.id).dirty,false);
  assert.deepEqual(e.check([end.id]),[image.id,end.id]);
  e.history();assert.deepEqual(e.check([end.id]),[end.id]);
});

test('global changes and deletion invalidate both previews and live calls, including nested calls',async test=>{
  const {e,add,fold,link,set}=setup(test);
  const text=add('varText','text',{title:'Season'});set(text,'a','spring');
  const reader=e.addReader(text.id,p);
  const img=add('generate','image');link(reader,img,'text');
  const [flow,a]=fold(reader,img);
  const [,call]=fold(a);
  const last=add('generate','video',{prompt:'movie'});
  link(call,last,'image','image',returnOf(e.graph.flows.get(call.flowId)).ports[0].id);
  e.switchTab(flow.id);
  await e.run([img.id]);
  assert.ok(e.getNode(img.id).results.length);
  e.switchTab();
  await e.run([last.id]);
  assert.deepEqual(e.check([last.id]),[last.id]);
  set(text,'a','summer');
  assert.equal(e.getNode(last.id).dirty,true);
  e.switchTab(flow.id);
  assert.equal(e.getNode(img.id).dirty,true);
  e.switchTab();e.history();
  assert.equal(e.getNode(last.id).dirty,false);
  e.remove([text.id]);
  assert.equal(e.getNode(last.id).dirty,true);
  assert.equal(e.getNode(call.id).cache[0].dirty,true);
  assert.deepEqual(e.check([last.id]),[]);
  assert.equal(e.state.error.code,'missingVariable');
  e.switchTab(flow.id);
  assert.equal(e.getNode(img.id).dirty,true);
});

test('exporting same-name local and global values keeps both distinct on a standalone board',test=>{
  const {e,add,set}=setup(test);
  const global=add('varNumber','number',{title:'Rate'});set(global,'a',6);
  e.newFlow(rect,t);
  const local=add('varNumber','number',{title:'Rate'});set(local,'a',8);
  const x=e.addReader('@'+global.id,p),y=e.addReader(local.id,p);
  e.select([x.id,y.id]);
  const doc=e.exportSelection(),index=inspect(readBoard(doc),catalog);
  assert.equal(textOutput(index,x.id),'6');
  assert.equal(textOutput(index,y.id),'8');
  assert.notEqual(index.nodes.get(x.id).title,index.nodes.get(y.id).title);
});

test('calls skip disconnected experiments and inactive generators, then discard cache entries for deleted jobs',async test=>{
  const {e,add,set,fold,link,calls}=setup(test);
  const input=add('source','text',{prompt:'autumn'});
  const writer=add('writeText','text');set(writer,'instruction','write');link(input,writer,'text');
  const unused=add('generate','image',{model:'absent',prompt:'unused'});
  const gate=add('varText','text',{conditional:true});
  set(gate,'a','summer');set(gate,'condition',true);link(writer,gate,'b');
  const target=add('generate','image');link(gate,target,'text');
  const [flow,call]=fold(writer,unused,gate);
  assert.equal(e.graph.issues.get(call.id),undefined);
  assert.deepEqual(e.targets(),[target.id]);
  await e.run(e.targets());
  assert.deepEqual(calls.map(data=>data.prompt),['summer']);
  e.switchTab(flow.id);
  assert.equal(e.graph.issues.get(unused.id),'modelMissing');
  set(gate,'condition',false);
  e.switchTab();
  const task=call.id+'/'+writer.id;
  assert.deepEqual(e.check(e.targets([call])),[task]);
  assert.deepEqual(e.check([target.id]),[task,target.id]);
  await e.run([target.id]);
  assert.deepEqual(calls.map(data=>data.prompt),['summer','autumn','AUTUMN']);
  assert.equal(e.getNode(call.id).cache.length,1);
  e.switchTab(flow.id);
  e.remove([writer.id]);
  e.switchTab();
  assert.equal(e.getNode(call.id).cache.length,0);
  assert.equal(e.getNode(target.id).dirty,true);
  assert.deepEqual(e.check([target.id]),[]);
  e.history();e.switchTab();
  assert.equal(e.getNode(call.id).cache.length,1);
});

test('a media input on a call has one producer, even when a file was edited outside the canvas',test=>{
  const {e,add,link,fold}=setup(test);
  const a=add('source','image',{asset:'first.png'});
  const b=add('source','image',{asset:'second.png'});
  const target=add('generate','image',{prompt:'image'});
  link(a,target,'image');
  const [flow,call]=fold(target);
  const forged=structuredClone(e.project);
  forged.edges.push(wire(b,call,'image',startOf(flow).ports[0].id));
  assert.throws(()=>readBoard(forged),{code:'badGraph'});
});
