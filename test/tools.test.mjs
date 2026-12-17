import test from 'node:test';
import assert from 'node:assert/strict';
import { Editor } from '../src/editor.js';
import { extractPalette, toWave, drawTile } from '../src/media.js';
import { bounds, heightOf, socketPoint, wireRoute, WIDTH } from '../src/layout.js';
import { includes, members, framed, expandRows, tidyBoard, append } from '../src/sections.js';
import { createNode, emptyBoard, inspect, connectionIssue, planRun, readBoard, requestFor } from '../lib/graph.js';
import { compileWorkflow, inspectWorkflow } from '../lib/workflows.js';
import { textOutput, toolValue } from '../lib/fields.js';
import { roles, specFor, wired, rowsOf } from '../lib/tools.js';
import { messages } from '../src/locale.js';

const model={kind:'image',canGenerate:true,inputs:{text:{max:1},image:{local:true,max:1}},model:'test',providerId:'mock'};
const catalog={ai:true,models:[model],presets:{},active:{}};
const node=(role,params={},x=0,y=0)=>{
  const kind=specFor({role})?.kind || (role==='generate'?'image':'text');
  const n=createNode(kind,role,{x,y},catalog);
  if(n.params) Object.assign(n.params,params);
  else Object.assign(n,params);
  return n;
};
const edge=(a,b,port=a.kind)=>({id:crypto.randomUUID(),kind:a.kind,from:a.id,to:b.id,port});
const board=(nodes,edges=[],frames=[])=>({...emptyBoard(),nodes,edges,frames});
const value=(role,params)=>{
  const n=node(role,params);
  return toolValue(inspect(board([n]),catalog),n);
};
function editorFor(t,data,api={}) {
  const editor=new Editor('tools-'+crypto.randomUUID(),{save:async(_,revision)=>({revision:revision+1}),...api});
  editor.set({board:data,gate:'',catalog});
  editor.ready=true;editor.saved=data;
  t.after(()=>{clearTimeout(editor.timer);clearTimeout(editor.toastTimer);});
  return editor;
}

test('all tool roles are localized, round-trip through board JSON and expose consistent input pins',()=>{
  const graph=board(roles.map(r=>node(r)));
  for(const n of graph.nodes) if(specFor(n).variable) n.variableId='missing-'+n.role;
  const round=readBoard(JSON.parse(JSON.stringify(graph)));
  const index=inspect(round,catalog);
  for(const n of round.nodes) {
    const spec=specFor(n);
    for(const m of Object.values(messages)) {
      for(const key of [n.role,spec.group,...spec.inputs.map(f=>f.label)]) assert.ok(m[key],n.role+' '+key);
    }
    assert.deepEqual(n.params,graph.nodes.find(a=>a.id===n.id).params);
    const pins=spec.inputs.filter(wired).map(f=>socketPoint(n,'in',f.key,index).y);
    const header=spec.symbol ? 36 : spec.conditional ? 38 : 44;
    assert.ok(pins.every((y,i)=>y>header+12 && y+12<heightOf(n,index) && (!i || y>=pins[i-1]+24)),n.role);
    const result=socketPoint(n,'out',n.kind,index);
    assert.ok(result.y>header+12 && result.y+12<heightOf(n,index),n.role);
  }
  const legacy=board([]);delete legacy.frames;
  assert.deepEqual(readBoard(legacy).frames,[]);
  const fake=node('branch');fake.params.take='c';
  assert.throws(()=>readBoard(board([fake])));
  const liar=node('table');liar.kind='video';
  assert.throws(()=>readBoard(board([liar])));
  const input=node('source');
  assert.throws(()=>readBoard(board([input,fake],[edge(input,fake,'take')])));
});

test('CSV/TSV handles BOM, escapes, quoted lines and spreadsheet strings without evaluation',()=>{
  const csv='\uFEFF"city","shot"\r\n"N,Y","He said ""hi"""\r\n北京,"灯火\n夜景"\r\n=1+2,ok\r\n';
  assert.deepEqual(rowsOf(csv),[['city','shot'],['N,Y','He said "hi"'],['北京','灯火\n夜景'],['=1+2','ok']]);
  assert.equal(value('table',{text:csv,row:'2',column:'2'}).text,'灯火\n夜景');
  assert.equal(value('table',{text:csv,row:'3'}).text,'=1+2');
  assert.equal(value('table',{text:'A\tB\n1\t2',column:'2'}).text,'2');
  assert.equal(value('table',{text:'foo;bar\n1;2',column:'2'}).text,'2');
  assert.equal(value('table',{text:'A,B\n"missing,end'}).error,'badTable');
  assert.equal(value('table',{text:csv,column:'9'}).error,'badTable');
  assert.equal(value('list',{text:' a \n\nb ',row:'2'}).text,'b');
  assert.equal(value('list',{text:'one',row:'2'}).error,'rowMissing');
});

test('pure text tools stay bounded and safely interpret JSON, replacements and numbers',()=>{
  assert.equal(value('pickJson',{text:'{"a":[{"b":false}]}',path:'$.a[0].b'}).text,'false');
  assert.equal(value('pickJson',{text:'{"x":[1,2]}',path:'x'}).text,'[1,2]');
  assert.equal(value('pickJson',{text:'{}',path:'constructor.prototype'}).error,'badJsonPath');
  assert.equal(value('pickJson',{text:'not json'}).error,'badJsonPath');
  assert.equal(value('replaceText',{text:'a ? a',find:'a',sub:'$1'}).text,'$1 ? $1');
  assert.equal(value('replaceText',{text:'a'.repeat(16000),find:'a',sub:'b'.repeat(16000)}).error,'tooLarge');
  assert.equal(value('sum',{a:'0.1',b:'0.2'}).text,'0.3');
  assert.equal(value('multiply',{a:'5',b:'3'}).text,'15');
  assert.equal(value('divide',{a:'5',b:'0'}).error,'zeroDivisor');
  assert.equal(value('sum',{a:'Infinity'}).error,'badOption');
});

test('numeric wires are exclusive, checked before a request, and restore manual values on disconnect',t=>{
  const src=node('sum',{a:'6',b:'4'}), calc=node('multiply',{a:'50',b:'2'});
  const list=node('list',{text:'a\nb'}), gen=node('generate');
  const e=edge(src,calc,'a');
  const convert=node('numberText');
  const editor=editorFor(t,board([src,calc,list,gen,convert],[e,edge(calc,convert,'value'),edge(convert,gen)]));
  assert.equal(requestFor(gen,editor.graph).prompt,'20');
  assert.equal(connectionIssue(editor.graph,catalog,src.id,calc.id,'number','op'),'unsupported');
  assert.equal(connectionIssue(editor.graph,catalog,src.id,calc.id,'number','a'),'duplicateLink');
  assert.equal(connectionIssue(editor.graph,catalog,src.id,list.id,'number','row'),'');
  editor.patch(src.id,{params:{a:'oops',b:'4'}});
  assert.equal(editor.graph.invalid.get(e.id),'badOption');
  assert.throws(()=>planRun(editor.board,catalog,[gen.id]),{code:'emptyPrompt'});
  editor.remove([],e.id);
  assert.equal(requestFor(gen,editor.graph).prompt,'100');
});

test('run all follows the active switch branch and never marks clean results stale for inactive input edits',async t=>{
  const a=node('writeText',{text:'a'}), b=node('writeText',{text:'b'});
  const pick=node('branch'), gen=node('generate');
  const data=board([a,b,pick,gen],[edge(a,pick,'a'),edge(b,pick,'b'),edge(pick,gen)]);
  const calls=[];
  const editor=editorFor(t,data,{start:async(id,req)=>{
    calls.push(req);
    return {state:'done',result:{...(req.kind==='text'?{text:req.prompt+'!'}:{asset:'result.png'}),time:1,model:'mock'}};
  }});
  assert.deepEqual(editor.targets(),[a.id,gen.id]);
  editor.select(data.nodes.map(n=>n.id));
  assert.deepEqual(editor.selectedTargets(),[a.id,gen.id]);
  editor.select([b.id]);
  assert.deepEqual(editor.selectedTargets(),[b.id]);
  editor.select([]);
  assert.deepEqual(planRun(data,catalog,[gen.id]),[a.id,gen.id]);
  await editor.run(editor.targets());
  assert.deepEqual(calls.map(c=>c.prompt),['a','a!']);
  editor.patch(b.id,{params:{...b.params,text:'edited'}});
  assert.equal(editor.getNode(gen.id).dirty,false);
  editor.patch(pick.id,{params:{...pick.params,take:'b'}});
  assert.equal(editor.getNode(gen.id).dirty,true);
  assert.deepEqual(editor.targets(),[b.id,gen.id]);
  await editor.run([gen.id]);
  assert.deepEqual(calls.map(c=>c.prompt),['a','a!','edited','edited!']);
  assert.equal(editor.graph.inactive.size,1);
  editor.patch(a.id,{params:{...a.params,text:''}});
  assert.deepEqual(planRun(editor.board,catalog,[gen.id]),[gen.id]);
});

test('running a frame with a pending text sink can resolve its external input but never a disabled branch',t=>{
  const a=node('source',{prompt:'A'}),b=node('writeText',{text:'B'}),pick=node('branch');
  const editor=editorFor(t,board([a,b,pick],[edge(a,pick,'a'),edge(b,pick,'b')]));
  editor.select([a.id,b.id,pick.id]);
  assert.deepEqual(editor.selectedTargets(),[]);
  editor.select([pick.id]);
  editor.addFrame(null,'Output');
  assert.deepEqual(editor.targets(editor.contents().nodes.filter(n=>n.id===pick.id)),[]);
  editor.patch(pick.id,{params:{...pick.params,take:'b'}});
  const isolated=editor.targets([editor.getNode(pick.id)]);
  assert.deepEqual(isolated,[pick.id]);
  assert.deepEqual(editor.check(isolated),[b.id]);
});

test('an invalid value produced asynchronously cannot be sent to the downstream model',async t=>{
  const a=node('writeText',{text:'row'}), list=node('list',{text:'a\nb'}),gen=node('generate');
  let calls=0;
  const convert=node('toNumber');
  const editor=editorFor(t,board([a,convert,list,gen],[edge(a,convert),edge(convert,list,'row'),edge(list,gen)]),{start:async()=>{
    calls++;return {state:'done',result:{text:'oops',time:1,model:'mock'}};
  }});
  assert.deepEqual(planRun(editor.board,catalog,[gen.id]),[a.id,gen.id]);
  await editor.run([gen.id]);
  assert.equal(calls,1);
  assert.ok(editor.state.error);
  assert.equal(editor.graph.invalid.size,1);
});

test('only compatible local media can drive editing tools and inputs keep their media order',()=>{
  const image=createNode('image','source',{x:0,y:0},catalog);
  const other=node('generate',{prompt:'a'});
  const compare=node('compare'),palette=node('palette'), still=node('still');
  const graph=board([image,other,compare,palette,still]);
  image.url='https://example.org/picture.png';
  assert.equal(connectionIssue(inspect(graph,catalog),catalog,image.id,compare.id,'image'),'localOnly');
  image.url='';image.asset='test.png';
  const index=inspect(graph,catalog);
  assert.equal(connectionIssue(index,catalog,image.id,still.id,'image'),'unsupported');
  assert.equal(index.issues.get(compare.id),'twoImages');
  assert.equal(connectionIssue(index,catalog,image.id,palette.id,'image'),'');
  graph.edges.push(edge(image,compare),edge(other,compare),edge(compare,palette));
  assert.deepEqual(planRun(graph,catalog,[palette.id]),[other.id,compare.id,palette.id]);
  assert.throws(()=>readBoard({...graph,edges:[edge(image,still)]}));
});

test('framing, nested movement, deletion, resize and history preserve fully enclosed members and edges',t=>{
  const a=node('source',{prompt:'a'}),b=node('document',{},386),c=node('document',{},740);
  const editor=editorFor(t,board([a,b,c],[edge(a,b),edge(a,c)]));
  editor.select([a.id,b.id]);
  const frame=editor.addFrame(null,'Group');
  const inner=framed(editor.board,[a.id],editor.graph,null,'A');
  editor.change({...editor.board,frames:[frame,inner]});
  editor.patchFrame(frame.id,{x:frame.x-30,y:frame.y-75,width:frame.width+60,height:frame.height+110});
  const contents=editor.contents();
  assert.deepEqual(contents.nodes.map(n=>n.id),[a.id,b.id]);
  assert.deepEqual(contents.frames.map(n=>n.id),[inner.id]);
  const drag=Symbol();
  editor.dragFrame(frame.id,900,0,drag,contents);
  editor.groupTime=0;
  editor.dragFrame(frame.id,45,-70,drag,contents);
  assert.equal(editor.getNode(a.id).x,945);
  assert.equal(editor.getNode(c.id).x,740);
  assert.equal(editor.getFrame(inner.id).x,inner.x+945);
  editor.history();
  assert.equal(editor.getNode(a.id).x,0);
  editor.history(true);
  assert.equal(editor.getNode(b.id).y,-70);
  editor.copy();editor.paste();
  assert.equal(editor.board.frames.length,4);
  assert.equal(editor.board.nodes.length,5);
  assert.equal(editor.board.edges.length,3);
  editor.remove();
  assert.equal(editor.board.nodes.length,5);
  assert.equal(editor.board.frames.length,3);
  editor.dragFrame(frame.id,-9999,-9999,Symbol(),null,true);
  assert.deepEqual(editor.contents(frame.id).nodes,[]);
  editor.history();
  const tidy=tidyBoard(editor.board,editor.graph,catalog);
  assert.equal(tidy.nodes.length,5);
  assert.equal(members(tidy,tidy.frames[0],inspect(tidy,catalog)).nodes.length,2);
  assert.equal(readBoard(tidy).frames[0].title,'Group');
  assert.throws(()=>readBoard({...tidy,frames:[{...frame,id:a.id}]}));
  assert.throws(()=>readBoard({...tidy,frames:[{...frame,width:-1}]}));
  assert.throws(()=>readBoard({...tidy,frames:[{...frame,color:55}]}));
});

test('frame extents include output growth and extra room at the edge of the board',t=>{
  const a=node('generate',{prompt:'image'});
  const editor=editorFor(t,board([a]));
  editor.select([a.id]);const frame=editor.addFrame(null,'Auto');
  editor.patch(a.id,{results:[{asset:'a.png',time:0,model:'m'}]});
  const enlarged=editor.getFrame();
  assert.ok(enlarged.height>frame.height);
  assert.ok(includes(enlarged,editor.getNode(a.id),editor.graph));
  assert.deepEqual(bounds(editor.objects,editor.graph),{x:enlarged.x,y:enlarged.y,width:WIDTH+60,height:enlarged.height});
});

test('row fan-out freezes rows, shares external inputs, clears results and undoes as one edit',t=>{
  const a=node('table',{text:'city,name\nA,River\nB,Forest',column:'2'});
  const extra=node('source',{prompt:' Style'});
  const join=node('join',{separator:''}),gen=node('generate',{results:[{asset:'old.png',time:1,model:'mock'}]});
  const start=board([extra,a,join,gen],[edge(extra,join,'part:1'),edge(a,join,'part:0'),edge(join,gen)]);
  const editor=editorFor(t,start);
  editor.expand(a.id,{width:1200,height:800});
  assert.equal(editor.board.nodes.length,10);
  assert.equal(editor.board.frames.length,2);
  const outputs=editor.board.nodes.filter(n=>n.role==='generate').slice(1);
  assert.deepEqual(outputs.map(n=>requestFor(n,editor.graph).prompt),['River Style','Forest Style']);
  assert.ok(outputs.every(n=>n.results.length===0));
  assert.ok(editor.board.frames.every(f=>editor.contents(f.id).nodes.length===3));
  assert.equal(editor.board.edges.filter(e=>e.from===extra.id).length,3);
  editor.history();
  assert.deepEqual(editor.board.nodes,start.nodes);
  assert.throws(()=>expandRows(start,editor.graph,a,Array(33).fill('a'),catalog));
  assert.throws(()=>append(start,start));
});

test('assistant builds typed built-ins, rejects field collisions, and withholds text unless requested',t=>{
  const script={nodes:[{id:'base',role:'table',kind:'text',prompt:'header\nstory'},
    {id:'out',role:'writeText',kind:'text',fields:[{port:'instruction',value:'same language'}]},
    {id:'image',role:'source',kind:'image'},{id:'color',role:'palette',kind:'text'}],
    edges:[{from:'base',to:'out'},{from:'image',to:'color'}]};
  const result=compileWorkflow(script,emptyBoard(),catalog);
  const graph=append(emptyBoard(),result);
  const info=inspectWorkflow(graph,catalog);
  assert.doesNotMatch(JSON.stringify(info),/story|same language/);
  assert.match(JSON.stringify(inspectWorkflow(graph,catalog,{includeText:true})),/story/);
  const editor=editorFor(t,emptyBoard());
  assert.ok(editor.addDraft({...result,title:'Test',frame:true},{width:1200,height:800}));
  assert.equal(editor.contents().nodes.length,4);
  script.nodes[1].fields.push({port:'text',value:'conflict'});
  assert.throws(()=>compileWorkflow(script,emptyBoard(),catalog));
  script.nodes[1].fields=[{port:'unknown',value:'foo'}];
  assert.throws(()=>compileWorkflow(script,emptyBoard(),catalog));
  script.nodes[1].fields=[{port:'constructor',value:'prototype'}];
  assert.throws(()=>compileWorkflow(script,emptyBoard(),catalog));
});

test('long wires bypass intervening cards while their hit target stays on the visible path',()=>{
  const a={x:298,y:100},b={x:812,y:110};
  const blocker=node('document',{},406);
  const index=inspect(board([blocker]),catalog);
  const routed=wireRoute(a,b,[blocker],index);
  assert.equal(routed.y,-18);
  assert.ok(routed.x>blocker.x && routed.x<blocker.x+WIDTH);
  assert.match(routed.path,/ H/);
  assert.doesNotMatch(wireRoute(a,{x:406,y:100},[blocker],index).path,/ H/);
  assert.doesNotMatch(wireRoute({x:298,y:900},{x:812,y:905},[blocker],index).path,/ H/);
});

test('bounded media transforms crop, detect distinct colors, and encode finite stereo WAV with fades',async()=>{
  const colors=Uint8ClampedArray.from([255,0,0,255,255,0,0,255,0,0,255,255,0,255,0,0]);
  assert.equal(extractPalette(colors,5),'#FF0000 #0000FF');
  assert.throws(()=>extractPalette(new Uint8ClampedArray(8),2),{code:'mediaFailed'});
  const calls=[];
  const ctx={save(){},beginPath(){},rect(){},clip(){},restore(){},drawImage(bitmap,...dims){calls.push(dims);}};
  const input={width:200,height:100};
  for(const fit of ['contain','cover','stretch']) drawTile(ctx,input,0,0,100,100,fit);
  assert.deepEqual(calls,[[0,25,100,50],[-50,0,200,100],[0,0,100,100]]);
  const buffer={length:8,sampleRate:8,numberOfChannels:2,getChannelData:()=>Float32Array.from({length:8},()=>1)};
  const wave=await toWave(buffer,{start:'0.25',end:'0.75',volume:'50',fade:'0.125'}).arrayBuffer();
  const view=new DataView(wave);
  assert.equal(view.byteLength,60);
  assert.equal(view.getUint16(22,true),2);
  assert.equal(view.getUint32(40,true),16);
  assert.equal(view.getInt16(44,true),0);
  assert.equal(view.getInt16(48,true),16384);
  assert.equal(view.getInt16(56,true),0);
  assert.throws(()=>toWave(buffer,{start:'1',end:'0'}),{code:'badTime'});
  assert.throws(()=>toWave({...buffer,length:1e9},{start:'0',end:'0'}),{code:'tooLarge'});
});

test('box selection moves and copies overlapping, nested and empty frames once',t=>{
  const a=node('document'), b=node('list',{},720);
  const data=board([a,b]);
  const index=inspect(data,catalog);
  const first=framed(data,[a.id],index,null,'First');
  const empty=framed(data,[],index,{x:1500,y:20},'Empty');
  const outer={...first,id:crypto.randomUUID(),x:first.x-30,y:first.y-70,height:first.height+120,width:first.width+60};
  data.frames=[outer,first,empty];
  const editor=editorFor(t,data);
  editor.select([a.id,b.id],null,null,[outer.id,first.id,empty.id]);
  const ids=editor.selectionIds();
  assert.equal(ids.size,5);
  editor.moveSelection(20,10,Symbol(),ids);
  assert.equal(editor.getNode(a.id).x,20);
  assert.equal(editor.getNode(b.id).x,740);
  assert.equal(editor.getFrame(first.id).x,first.x+20);
  assert.equal(editor.getFrame(empty.id).y,30);
  assert.equal(editor.copy().frames.length,3);
  editor.history();
  assert.equal(editor.state.selectedFrames.length,3);
  assert.deepEqual(editor.board.frames,data.frames);
  editor.remove();
  assert.equal(editor.hasContent,false);
  assert.deepEqual(editor.objects,[editor.board.entry]);
  editor.history();
  assert.equal(editor.objects.length,6);
});
