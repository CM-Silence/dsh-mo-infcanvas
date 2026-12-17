import assert from 'node:assert/strict';
import test from 'node:test';
import { recipeBoard } from '../src/recipes.js';
import {
  connectionIssue, createNode, emptyBoard, inputFor, inspect, modelForLink, modelPatch, planRun, readBoard, requestFor, uid
} from '../lib/graph.js';
import { fieldList, partKey, parseField, textOutput } from '../lib/fields.js';
import { arrange, fit, gridStyle, heightOf, layoutOf, socketPoint, stepZoom, world, zoom } from '../src/layout.js';
import { Editor } from '../src/editor.js';

const text = { max:1 };
const edit = {
  kind:'image', providerId:'a', model:'full', canGenerate:true, inputs:{text,image:{max:3,local:true}},
  sizes:['512x512','1024x1024'], quality:['low','high'], customSize:true, negative:true,
  options:{
    steps:{type:'int',min:1,max:50}, outline:{type:'boolean'}, strength:{type:'float',min:0,max:1},
    style:{type:'string',choices:['paper','ink']}, palette:{type:'array'}, layout:{type:'json'}
  }
};
const basic = {kind:'image',providerId:'b',model:'limited',canGenerate:true,inputs:{text},options:{}};
const video = {kind:'video',providerId:'c',model:'film',canGenerate:true,inputs:{text,image:{max:2,local:true,modes:{first_frame:1,first_last_frames:2}}}};
const catalog = {
  models:[edit,basic,video],active:{},presets:{image:[{id:'lock',content:'fixed'},{id:'slot',content:'[{prompt}]'}]}
};
const node = (kind,role='generate',values={}) => ({...createNode(kind,role,{x:0,y:0},catalog),...values});
const edge = (a,b,port=a.kind) => ({id:uid(),from:a.id,to:b.id,kind:a.kind,port});
const graph = (nodes,edges) => ({...emptyBoard(),nodes,edges});
const error = (code) => err => err.code === code;

test('drag to create and templates prefer a compatible selection and never rewrite the chat model',t=>{
  const remote={...video,model:'remote',inputs:{text,image:{max:1,local:false}}};
  const onlyEdit={...edit,model:'edit-only',canGenerate:false};
  const chosen={...basic,presetId:'lock'};
  const available={...catalog,models:[onlyEdit,edit,chosen,remote,video],active:{image:chosen,video:remote}};
  const local=node('image','source',{asset:'local.png'});
  assert.equal(modelForLink(available,'video',local),video);
  assert.equal(modelForLink(available,'video',{...local,asset:'',url:'https://example.com/a.jpg'}),remote);
  const editor=new Editor('template',{});
  t.after(()=>{ clearTimeout(editor.timer); clearTimeout(editor.toastTimer); });
  editor.set({catalog:available,gate:''});
  const sender=editor.add('text','source',{x:0,y:0});
  const target=editor.add('image','generate',{x:400,y:0},{id:sender.id,side:'out',kind:'text'});
  assert.equal(target.model,chosen.model);
  assert.equal(target.presetId,'');
  assert.equal(chosen.presetId,'lock');
  assert.equal(editor.graph.invalid.size,0);
  editor.set({catalog:{...available,active:{image:onlyEdit,video:remote}}});
  const template=recipeBoard('recipeImageVideo',key=>key,editor);
  const [,start,finish]=template.nodes;
  assert.equal(template.exec.length,2);
  assert.equal(start.model,edit.model);
  assert.equal(finish.model,video.model);
  assert.equal(editor.graph.issues.size,0);
  const previous=editor.board;
  editor.set({catalog:{...available,models:[onlyEdit,video]}});
  assert.throws(()=>recipeBoard('recipeImageVideo',key=>key,editor),{code:'noTemplate'});
  assert.equal(editor.board,previous);
});

test('prompt wire takes exclusive precedence and disconnect restores the manual draft', () => {
  const a=node('text','source',{prompt:'upstream'}), b=node('image','generate',{prompt:'draft'});
  const wire=edge(a,b), board=graph([a,b],[wire]);
  b.presetId='slot';
  let state=inspect(board,catalog);
  assert.equal(requestFor(b,state).prompt,'upstream');
  assert.equal(state.invalid.size,0);
  assert.deepEqual(planRun(board,catalog,[b.id]),[b.id]);
  assert.equal(connectionIssue(state,catalog,a.id,b.id,'text'),'duplicateLink');
  b.presetId='lock';
  state=inspect(board,catalog);
  assert.equal(inputFor(b,'text',catalog),null);
  assert.equal(state.invalid.get(wire.id),'unsupported');
  assert.equal(requestFor(b,state).prompt,'');
  assert.throws(()=>planRun(board,catalog,[b.id]),error('unsupported'));
  board.edges=[];
  assert.deepEqual(planRun(board,catalog,[b.id]),[b.id]);
  assert.equal(requestFor(b,inspect(board,catalog)).prompt,'');
  b.presetId='';
  assert.equal(requestFor(b,inspect(board,catalog)).prompt,'draft');
  a.prompt='';
  board.edges=[wire];
  assert.throws(()=>planRun(board,catalog,[b.id]),error('emptyPrompt'));
});

test('switching models keeps incompatible media and option wires visible, reversible and non-executable', () => {
  const a=node('image','source',{asset:'ref.png'}), b=node('image','generate',{prompt:'draw'});
  const steps=node('number','sum',{params:{a:'22',b:'0'}});
  const image=edge(a,b), value=edge(steps,b,'option:steps');
  const board=graph([a,b,steps],[image,value]);
  const retained=JSON.stringify(board.edges);
  let state=inspect(board,catalog);
  assert.equal(state.invalid.size,0);
  assert.equal(requestFor(b,state).options.steps,22);
  assert.deepEqual(layoutOf(b,state).visible.map(f=>f.port),['option:steps']);
  assert.equal(layoutOf({...b,expanded:true},state).visible.length,8);
  assert.deepEqual(layoutOf(b,state).prompts.map(f=>f.port),['negative']);
  Object.assign(b,modelPatch(basic));
  state=inspect(board,catalog);
  assert.equal(state.invalid.size,2);
  assert.equal(inputFor(b,'image',catalog),null);
  assert.equal(inputFor(b,'text',catalog,'option:steps'),null);
  assert.ok(layoutOf(b,state).pins.has('image'));
  assert.ok(layoutOf(b,state).visible[0].unsupported);
  assert.equal(JSON.stringify(readBoard(board).edges),retained);
  assert.throws(()=>planRun(board,catalog,[b.id]),error('unsupported'));
  Object.assign(b,modelPatch(edit));
  assert.equal(inspect(board,catalog).invalid.size,0);
  assert.deepEqual(planRun(board,catalog,[b.id]),[b.id]);
  steps.params.a='51';
  assert.equal(inspect(board,catalog).invalid.get(value.id),'badOption');
});

test('join and template ports are ordered and reusable, restore local values and reject cycles',()=>{
  const a=node('text','source',{prompt:'sunrise'}), b=node('text','join',{parts:['draft','valley'],separator:' / '});
  const c=node('text','format',{parts:['',''],prompt:'{2} · {1} · {2}'}), d=node('image');
  const board=graph([a,b,c,d],[edge(a,b,partKey(0)),edge(b,c,partKey(1)),edge(a,c,partKey(0)),edge(c,d)]);
  const state=inspect(readBoard(board),catalog);
  assert.equal(textOutput(state,b.id),'sunrise / valley');
  assert.equal(requestFor(d,state).prompt,'sunrise / valley · sunrise · sunrise / valley');
  assert.equal(connectionIssue(state,catalog,c.id,b.id,'text',partKey(1)),'cycle');
  assert.deepEqual(planRun(board,catalog,[d.id]),[d.id]);
  assert.throws(()=>readBoard({...board,edges:[...board.edges,edge(c,b,partKey(1))]}),error('badGraph'));
  assert.throws(()=>readBoard({...board,edges:[...board.edges,edge(a,b,partKey(9))]}),error('badGraph'));
  assert.throws(()=>readBoard({...board,edges:[...board.edges,edge(b,d)]}),error('badGraph'));
  board.edges.shift();
  assert.equal(textOutput(inspect(board,catalog),b.id),'draft / valley');
});

test('template expansion remains bounded even across a long doubling chain',()=>{
  const board=graph([node('text','source',{prompt:'x'})],[]);
  for(let i=0;i<80;i++){
    const next=node('text','format',{prompt:'{1}{1}'});
    board.edges.push(edge(board.nodes.at(-1),next,'part:0'));
    board.nodes.push(next);
  }
  const last=board.nodes.at(-1);
  const state=inspect(board,catalog);
  assert.equal(textOutput(state,last.id).length,16001);
  assert.equal(state.issues.get(last.id),'tooLarge');
});

test('model fields accept typed schema values and never forward invalid data',()=>{
  const fields=Object.fromEntries(fieldList(edit,node('image')).map(f=>[f.key || f.port,f]));
  for(const [key,raw,expected] of [
    ['size','1024x1536','1024x1536'],['size','0x300',undefined],['size','4:3','4:3'],
    ['steps','4',4],['steps','1.2',undefined],['outline','false',false],
    ['strength','0.49',.49],['strength','Infinity',undefined],['palette','[]','[]'],
    ['palette','{}',undefined],['layout','{"a":[1]}','{"a":[1]}'],['layout','{',undefined],
    ['style','ink','ink'],['style','unknown',undefined]
  ]) assert.equal(parseField(fields[key],raw),expected,key);
});

test('a shared dirty upstream runs once before dependents, a clean one is reused',()=>{
  const a=node('image','generate',{prompt:'draw'}), b=node('video','generate',{prompt:'film A'}), c=node('video','generate',{prompt:'film B'});
  const board=graph([a,b,c],[edge(a,b),edge(a,c)]);
  assert.deepEqual(planRun(board,catalog,[b.id,c.id]),[a.id,b.id,c.id]);
  a.results=[{ asset:'a.png',time:1,model:a.model }];
  assert.deepEqual(planRun(board,catalog,[b.id,c.id]),[b.id,c.id]);
  a.dirty=true;
  assert.deepEqual(planRun(board,catalog,[b.id,c.id]),[a.id,b.id,c.id]);
  b.imageMode='first_last_frames';
  assert.throws(()=>planRun(board,catalog,[b.id,c.id]),error('badCount'));
});

test('auto layout separates independent branches and orders sources by the target sockets',()=>{
  const a=node('text','source',{y:500}), b=node('text','source',{y:100}), c=node('text','join');
  const image=node('image','source',{y:400}), movie=node('video','generate',{y:-200});
  const board=graph([a,b,c,image,movie],[edge(b,c,'part:1'),edge(a,c,'part:0'),edge(image,movie)]);
  const index=inspect(board,catalog);
  const result=arrange(board,index);
  const [first,second,target,ref,clip]=result.nodes;
  assert.equal(ref.y,clip.y);
  assert.ok(ref.x<clip.x && first.x<target.x);
  assert.ok(clip.y+heightOf(clip,index)<first.y);
  assert.ok(first.y+heightOf(first,index)<second.y);
  assert.deepEqual(arrange(result,inspect(result,catalog)),result);
  assert.deepEqual(result.edges,board.edges);
});

test('zoom steps are reversible at every stop, anchored and clamped for any wheel delta',()=>{
  const pos={x:415.5,y:199.2}, before={x:-213.5,y:40.25,z:1};
  let view=before;
  const step=(direction,tick)=>{
    view=zoom(view,pos,stepZoom(view.z,direction));
    assert.equal(view.z,tick/10);
  };
  for(let n=0;n<100;n++){
    for(let tick=9;tick>=1;tick--) step(-320,tick);
    step(-1,1);
    for(let tick=2;tick<=30;tick++) step(.1,tick);
    step(1,30);
    for(let tick=29;tick>=10;tick--) step(-1,tick);
  }
  assert.ok(Math.abs(view.x-before.x)<1e-7 && Math.abs(view.y-before.y)<1e-7);
  assert.equal(stepZoom(1,0),1);
  assert.equal(stepZoom(.831,-1),.8);
  assert.equal(stepZoom(.831,1),.9);
  for (const z of [.1,.15,.83,3]) assert.equal(readBoard({...emptyBoard(),view:{...before,z}}).view.z,z);
  for (const z of [.09,3.01]) assert.throws(()=>readBoard({...emptyBoard(),view:{...before,z}}));
  const a=node('image'), b=node('video','generate',{x:890});
  const index=inspect(graph([a,b],[]),catalog);
  const framed=fit([a,b],{width:1200,height:980},index);
  assert.equal(framed.z,.8);
  assert.equal(stepZoom(stepZoom(framed.z,1),-1),framed.z);
});

test('distant views have a plain background and visible grid layers stay sparse and aligned',()=>{
  for (let tick=1;tick<=30;tick++){
    const view={x:-60.5,y:210.3,z:tick/10};
    assert.equal(gridStyle(view,false).backgroundImage,'none');
    const style=gridStyle(view,true);
    if (tick<=4) { assert.equal(style.backgroundImage,'none'); continue; }
    assert.match(style.backgroundImage,/radial-gradient/);
    style.backgroundSize.split(',').forEach((s,i)=>{
      const pitch=parseFloat(s);
      assert.ok(pitch>=24);
      const [x,y]=style.backgroundPosition.split(',')[i].split(' ').map(parseFloat);
      assert.ok(Math.abs(x+pitch/2-view.x)<1e-6 && Math.abs(y+pitch/2-view.y)<1e-6);
    });
  }
});

test('cursor stays anchored during zoom and socket coordinates follow the active input row',()=>{
  const pos={x:512,y:87}, view={x:-442,y:31,z:1};
  for(const z of [.2,.5,1,2,3,20]){
    const p=world(pos,zoom(view,pos,z));
    assert.ok(Math.abs(p.x-world(pos,view).x)<1e-6 && Math.abs(p.y-world(pos,view).y)<1e-6);
  }
  const a=node('image','generate',{expanded:true});
  const state=inspect(graph([a],[]),catalog);
  const point=port=>socketPoint(a,'in',port,state);
  assert.equal(point('option:strength').y-point('option:steps').y,80);
  assert.ok(point('text').y>point('image').y);
});
