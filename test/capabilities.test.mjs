import test from 'node:test';
import assert from 'node:assert/strict';
import { createNode, emptyBoard, inspect, requestFor, readBoard, uid, connectionIssue } from '../lib/graph.js';
import { capabilitiesOf, modeFor, modelFeatures, readRegion, supportsRegion, videoIssue } from '../lib/capabilities.js';

const ref=()=> 'ref-'+uid()+'.png';
const image={kind:'image',providerId:'a',model:'art',canGenerate:true,
  inputs:{text:{max:1},image:{local:true,max:16}},options:{},stamp:'a',
  capabilities:{version:1,features:['generate','edit','inpaint','outpaint'],maskFormat:'alpha'}};
const video={kind:'video',providerId:'b',model:'film',canGenerate:true,
  inputs:{text:{max:1},image:{max:6,local:true,modes:{first_frame:1,first_last_frames:2,reference:6}},
    video:{local:true,max:3,imageModes:['reference']}},
  options:{duration:{type:'number',min:1,max:30}},capabilities:{version:1,
    features:['generate','first_frame','first_last_frames','reference','video'],
    limits:{duration:15,defaultDuration:12,frameDuration:10,multiVideoDuration:10}}};
const catalog={models:[image,video],presets:{},active:{}};
const node=(kind,role='generate',props={})=>({...createNode(kind,role,{x:1,y:2},catalog),prompt:'test',...props});
const source=(kind='image')=>node(kind,'source',{asset:kind==='image'?ref():'ref-'+uid()+'.mp4'});
const connect=(a,b)=>({id:uid(),kind:a.kind,from:a.id,to:b.id,port:a.kind});
const boardFor=(target,...sources)=>({...emptyBoard(),nodes:[...sources,target],edges:sources.map(n=>connect(n,target))});
const issue=(target,...sources)=>inspect(boardFor(target,...sources),catalog).issues.get(target.id);

test('the editor only uses a supported contract, never model-name inference',()=>{
  const unknown={...image,model:'gpt-image-2',capabilities:undefined};
  assert.deepEqual(modelFeatures(unknown),[]);
  assert.equal(capabilitiesOf({...image,unavailable:true}),undefined);
  assert.equal(capabilitiesOf({...image,capabilities:{version:2,features:[]}}),undefined);
  assert.ok(supportsRegion(image,'inpaint','alpha'));
  assert.ok(!supportsRegion(image,'outpaint','white'));
  assert.ok(!supportsRegion({...image,inputs:{image:{local:false}}},'inpaint'));
  assert.deepEqual(modelFeatures({...image,capabilities:{version:1,features:['generate','unknown']}}),['generate']);
});

test('masks round-trip with their source and stop on incompatible edits',()=>{
  const origin=source();
  const region={mode:'outpaint',source:origin.asset,mask:ref(),base:ref(),format:'alpha'};
  const target=node('image','generate',{region});
  const board=readBoard(boardFor(target,origin));
  assert.deepEqual(board.nodes[1].region,region);
  const graph=inspect(board,catalog);
  assert.equal(graph.issues.size,0);
  assert.deepEqual(requestFor(board.nodes[1],graph).region,region);
  const pads={left:12,right:0,top:15,bottom:16};
  assert.deepEqual(readRegion({...region,pads:{...pads,extra:'ignored'}}).pads,pads);
  for(const left of [-1,0.5,'2',8193,undefined]) assert.equal(readRegion({...region,pads:{...pads,left}}),undefined);
  for (const delta of [{mode:'erase'},{format:'unknown'},{base:''},{mask:'../x.png'},{source:'http://example/a.png'}]) {
    const malformed={...region,...delta};
    assert.equal(readRegion(malformed),undefined);
    assert.throws(()=>readBoard(boardFor({...target,region:malformed},origin)),{code:'badGraph'});
  }
  const other=source();
  assert.equal(issue(target,other),'regionSourceChanged');
  const withOther={...board,nodes:[...board.nodes,other]};
  assert.equal(connectionIssue(inspect(withOther,catalog),catalog,other.id,target.id,'image'),'badCount');
  assert.equal(issue(target,{...origin,asset:'',url:'https://sample.example/a.png'}),'localOnly');
  assert.equal(issue(target,origin,other),'badCount');
  for(const cap of [undefined,{...image.capabilities,maskFormat:'white'}, {...image.capabilities,features:['edit']}]){
    const changed={...catalog,models:[{...image,capabilities:cap}]};
    assert.equal(inspect(board,changed).issues.get(target.id),'canvasModeChanged');
  }
});

test('a new result, stale configuration, or dirty upstream is never silently repainted',()=>{
  const result={asset:'mo-123456789-01234567.png',time:10,config:'a'};
  const origin=node('image','generate',{results:[result]});
  const target=node('image','generate',{region:{mode:'inpaint',mask:ref(),source:result.asset,format:'alpha'}});
  assert.equal(issue(target,origin),undefined);
  assert.equal(issue(target,{...origin,dirty:true}),'regionSourceChanged');
  assert.equal(issue(target,{...origin,results:[{...result,config:'old'}]}),'regionSourceChanged');
  assert.equal(issue(target,{...origin,results:[{...result,asset:'mo-54321-abcdefff.png'}]}),'regionSourceChanged');
});

test('video preflight covers auto roles, explicit pairs, mixed references, limits and delayed field evaluation',()=>{
  const a=source(), b=source(), v=source('video'), w=source('video'), target=node('video');
  assert.equal(modeFor(video,{},1,0),'first_frame');
  assert.equal(modeFor(video,{},1,1),'reference');
  assert.equal(modeFor(video,{},2,0),'reference');
  assert.equal(issue(target,a,v),undefined);
  target.imageMode='first_last_frames';
  assert.equal(issue(target),'referenceRequired');
  assert.equal(issue(target,a,b),'canvasFrameDuration');
  target.options.duration=10;
  assert.equal(issue(target,a),'badCount');
  assert.equal(issue(target,a,b),undefined);
  assert.equal(issue(target,a,b,v),'badMode');
  target.imageMode='';
  target.options.duration=12;
  assert.equal(issue(target,v,w),'canvasVideoDuration');
  target.options.duration=16;
  assert.equal(issue(target),'canvasDuration');
  assert.equal(videoIssue(video,'first_last_frames',target,2,port=>port==='option:duration'),'');
  const constrained={...video,capabilities:{...video.capabilities,limits:{videoBudget:30,frameResolution:'1080p'}}};
  assert.equal(videoIssue(constrained,'first_last_frames',{options:{resolution:'720p'}},0,()=>false),'canvasFrameResolution');
  assert.equal(videoIssue(constrained,'first_last_frames',{options:{resolution:'1080p'}},0,()=>false),'');
  assert.equal(videoIssue(constrained,'reference',{options:{duration:28}},3,()=>false),'canvasDuration');
  assert.equal(videoIssue(constrained,'reference',{options:{duration:27}},3,()=>false),'');
});
