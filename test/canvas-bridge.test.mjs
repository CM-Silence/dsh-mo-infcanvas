import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fixture, png, imageModel, blockedModel} from '../scripts/fixture.mjs';
import {configureCanvas, scene, omni, local, ideo, h3} from '../scripts/capability-fixture.mjs';
import {uid} from '../lib/graph.js';

test('Anything and the InfCanvas project API enforce the same capability limits and mask contract',async t=>{
  const f=await fixture({acknowledged:true});
  t.after(f.close);
  const bridge=f.services.get('moAnythingMedia');
  if(!bridge.canvasContract) return t.skip('Installed Anything predates optional canvas capabilities');
  const project=await f.project('capabilities');
  const call=async (endpoint,body)=>{
    const query=(endpoint.includes('?')?'&':'?')+'workflow='+project.id;
    const res=await fetch(f.origin+'/api/mo-infcanvas/'+endpoint+query,body?{
      method:'POST',headers:{'x-mo-infcanvas':'1','content-type':'application/json'},body:JSON.stringify(body)}:{});
    const value=await res.json();
    assert.ok(res.ok,JSON.stringify(value));
    return value;
  };
  const catalog=async()=> (await call('catalog')).models;
  const pick=(models,id)=>models.find(m=>m.model===id);
  const original=await catalog();
  assert.equal(pick(original,imageModel).capabilities,undefined);
  await configureCanvas(f);
  const before=await f.config();
  const active=await catalog();
  const image=pick(active,imageModel);
  assert.notEqual(image.stamp,pick(original,imageModel).stamp);
  assert.equal(image.capabilities.maskFormat,'alpha');
  assert.equal(pick(active,local).capabilities?.maskFormat,'white');
  assert.equal(pick(active,ideo).capabilities?.maskFormat,'black');
  assert.deepEqual(pick(active,blockedModel).capabilities.features,['generate']);
  assert.equal(pick(active,omni)?.inputs.image?.modes?.reference,6);
  assert.equal(pick(active,omni)?.inputs.video?.max,3);
  assert.equal(pick(active,scene)?.inputs.audio?.max,3);
  assert.deepEqual(pick(active,scene).capabilities.features,['generate','audio']);
  assert.doesNotMatch(JSON.stringify(active),/private-test-key|baseUrl|127\.0\.0\.1|apiKey|credentials|referenceFields|modelOptions/);
  const root=path.join(project.dir,'references');
  await mkdir(root,{recursive:true});
  const ref=async bytes=>{
    const name='ref-'+uid()+'.png';
    await writeFile(path.join(root,name),bytes);
    return name;
  };
  const src=await ref(png);
  const pair=[{kind:'image',asset:src},{kind:'image',asset:src}];
  const model={kind:'image',model:imageModel,providerId:'photo',prompt:'evening',presetId:'',references:[pair[0]]};
  const region={mode:'inpaint',format:'alpha',source:src,mask:await ref(png)};
  const submit=async opts=>{
    const name='job?id='+uid();
    let response=await call(name,{...model,...opts});
    for(let i=0;i<400 && response.state==='running';i++) {
      await delay(40);
      response=await call(name);
    }
    assert.notEqual(response.state,'running');
    return response;
  };
  const failed=async (args,code)=>{
    const result=await submit(args);
    assert.equal(result.code,code,JSON.stringify(result));
  };
  await failed({region:{...region,format:'black'}},'canvasModeChanged');
  await failed({region:{...region,source:region.mask}},'regionSourceChanged');
  await failed({region:{...region,mask:'../config.json'}},'regionSourceChanged');
  await failed({region:{...region,mask:'ref-'+uid()+'.png'}},'fileMissing');
  await failed({references:pair,region},'regionSourceChanged');
  const version=bridge.canvasContract;
  delete bridge.canvasContract;
  try { await failed({region},'canvasModeChanged'); }
  finally {bridge.canvasContract=version;}
  const audio={kind:'audio',model:scene,providerId:'scene',references:Array(4).fill({kind:'audio',url:'https://example.org/test.wav'})};
  await failed(audio,'badCount');
  const film={kind:'video',model:omni,providerId:'omni',references:pair,imageMode:'first_last_frames'};
  await failed({...film,options:{duration:15}},'canvasFrameDuration');
  assert.equal(f.calls.length,0);
  const edited=await submit({region});
  assert.equal(edited.state,'done',JSON.stringify(edited));
  assert.equal(f.calls.length,1);
  assert.match(f.calls[0].body,/name="mask"; filename="mask.png"/);
  assert.deepEqual(await f.config(),before);
  f.images.providers[0].modelOptions[imageModel]={canvasCapabilities:{mode:'manual',images:1}};
  await f.write('mo-image',f.images);
  const updated=pick(await catalog(),imageModel);
  assert.notEqual(updated.stamp,image.stamp);
  assert.equal(updated.inputs.image.max,1);
  assert.deepEqual(updated.capabilities.features,['generate','edit']);
  await failed({region},'canvasModeChanged');
  await failed({references:pair},'badCount');
  assert.equal(f.calls.length,1);
  // Exercise the actual job queue, bridge and serializers with local services.
  const references=[{kind:'audio',url:'https://sample.invalid/one.wav'}];
  const sceneProvider=f.av.audio.providers.find(p=>p.id==='scene');
  sceneProvider.auth=undefined;
  await f.write('mo-anything',f.av);
  await failed({...audio,references},'providerKeyMissing');
  assert.equal(f.calls.length,1);
  sceneProvider.auth={mode:'none'};
  await f.write('mo-anything',f.av);
  const voice=await submit({...audio,references});
  assert.equal(voice.state,'done',JSON.stringify(voice));
  const sceneCall=f.calls.find(c=>c.url==='/fake/services/audio/tts/SpeechSynthesizer');
  assert.deepEqual(sceneCall?.body.input.references,[{audio_url:references[0].url}]);
  const movie={kind:'video',model:h3,providerId:'h3'};
  const clip=await submit({...movie,references});
  assert.equal(clip.state,'done',JSON.stringify(clip));
  const filmCall=f.calls.find(c=>c.url==='/fake/v2/video_generation');
  assert.deepEqual(filmCall?.body.content[1],{type:'audio_url',role:'reference_audio',audio_url:{url:references[0].url}});
  const tail=await submit({...movie,references:[pair[0]],imageMode:'last_frame'});
  assert.equal(tail.state,'done',JSON.stringify(tail));
  const tailCall=f.calls.findLast(c=>c.url==='/fake/v2/video_generation');
  assert.equal(tailCall.body.content[1].role,'last_frame');
  assert.equal((await f.config())[1],before[1]);
  const remote=bridge.generate;
  try {
    for(const [status,code] of [[401,'providerAccess'],[403,'providerAccess'],[429,'providerRateLimit'],[503,'providerUnavailable']]) {
      bridge.generate=async()=>{throw Object.assign(new Error('private-test-key'),{status,submissionState:'unknown'});};
      const error=await submit({});
      assert.deepEqual(error,{state:'failed',code,http:status,uncertain:true});
    }
  } finally { bridge.generate=remote; }
});
