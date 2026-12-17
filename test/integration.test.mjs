import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { fixture, imageModel, blockedModel, assetModel, png, video } from '../scripts/fixture.mjs';
import { emptyBoard, inspect, requestFor } from '../lib/graph.js';
import { compileWorkflow } from '../lib/workflows.js';

test('installed Anything and InfCanvas share credentials, capabilities, generation, private files and DSH AI', async t => {
  const f = await fixture({acknowledged:true});
  t.after(f.close);
  const api = async (endpoint, method = 'GET', value, headers = {}, project = 'example') =>
    fetch(f.origin + '/api/mo-infcanvas/' + endpoint + (endpoint.includes('?') ? '&' : '?') + 'workflow=' + (await f.project(project)).id, {
      method, headers: { 'x-mo-infcanvas': '1', 'content-type': 'application/json', ...headers },
      body: Buffer.isBuffer(value) ? value : JSON.stringify(value)
    });
  const json = async (...args) => {
    const res = await api(...args);
    const value = await res.json();
    assert.ok(res.ok, res.status + ' ' + JSON.stringify(value));
    return value;
  };
  const base = { kind: 'image', providerId: 'photo', model: imageModel, presetId: '',
    prompt: 'Evening light', references: [] };
  const job = async (body, id = randomUUID()) => {
    const name = 'job?id=' + id;
    let status = await json(name, 'POST', body);
    for (let i = 0; i < 100 && status.state === 'running'; i++) {
      await delay(60);
      status = await json(name);
    }
    assert.notEqual(status.state, 'running');
    return status;
  };
  const before = await f.config();
  const bridge = f.services.get('moAnythingMedia');
  assert.equal(bridge.contract, 1);
  assert.ok(f.routes.filter(r => r.path.startsWith('/api/mo-infcanvas/')).every(r => r.auth === 'required'));
  await t.test('owner, origin, prerequisite, projects, revision conflicts', async () => {
    assert.equal((await api('catalog', 'GET', undefined, { 'x-peer': 'none' })).status, 401);
    assert.equal((await api('catalog', 'GET', undefined, { 'x-peer': 'guest' })).status, 403);
    assert.equal((await api('catalog', 'GET', undefined, { origin: 'https://bad.invalid' })).status, 403);
    assert.equal((await api('board', 'PUT', {}, { 'x-mo-infcanvas': '' })).status, 403);
    f.services.delete('moAnythingMedia');
    assert.equal((await (await api('catalog')).json()).code, 'upgrade');
    const old = f.services.get('moImageStatus');
    f.services.delete('moImageStatus');
    assert.equal((await (await api('catalog')).json()).code, 'missing');
    f.services.set('moImageStatus', old);
    f.services.set('moAnythingMedia', bridge);
    const initial = await json('board');
    assert.deepEqual(initial, { revision: 0, board: emptyBoard() });
    const replies = await Promise.all([api('board','PUT',initial), api('board','PUT',initial)]);
    assert.deepEqual(replies.map(r => r.status).sort(), [200,409]);
    assert.equal((await json('board')).revision, 1);
    assert.deepEqual(await json('board', 'GET', undefined, {}, 'other'), initial);
  });
  await t.test('catalog supplies effective per-model inputs without keys, raw adapters or URLs', async () => {
    const catalog = await json('catalog');
    const model = id => catalog.models.find(item => item.model === id);
    assert.ok(model(imageModel).inputs.image.local);
    assert.equal(model(blockedModel).inputs.image, undefined);
    assert.equal(model('clip-off').inputs.image, undefined);
    assert.equal(model('clip-text').inputs.image, undefined);
    assert.equal(model(assetModel).inputs.image.modes.first_frame, 1);
    assert.equal(model(assetModel).options.batch.type, 'number');
    assert.ok(model('narrator').options.voice);
    assert.ok(model('narrator').options.format.choices.includes('wav'));
    assert.equal(model('narrator').options.speed,undefined);
    assert.equal(model('local-tts').options.speed.min,.25);
    assert.equal(model('remix').inputs.audio.max,10);
    assert.equal(model('plain').inputs.audio,undefined);
    assert.deepEqual(Object.keys(model('clip-rich').options),['fps','wide','notes','tags','style','mix']);
    assert.equal(catalog.active.image.model, 'other');
    assert.doesNotMatch(JSON.stringify(catalog), /private-test-key|baseUrl|127\.0\.0\.1|apiKey|credentials|request|keyRef/);
  });
  await t.test('optimize with configured DSH model and return only the slot', async () => {
    const result = await json('optimize', 'POST', { ...base, presetId: 'replace' });
    assert.equal(result.suggestion, 'Edited prompt');
    assert.match(f.messages[0].messages[0].content[0].text, /Before \{prompt\}/);
    assert.equal(f.messages[0].model, 'rewrite');
    assert.equal((await api('optimize', 'POST', { ...base, presetId: 'fixed' })).status, 400);
    assert.equal(f.messages.length, 1);
  });
  await t.test('text jobs use only the DSH model, share recovery semantics and enforce bounded input',async()=>{
    const id=randomUUID(), input={kind:'text',prompt:'a paragraph',instruction:'rewrite'};
    const n=f.messages.length, m=f.calls.length;
    const first=await job(input,id);
    assert.equal(first.state,'done');
    assert.equal(first.result.text,'Edited prompt');
    assert.equal(first.result.model,'rewrite');
    assert.deepEqual((await job(input,id)).result,first.result);
    assert.equal(f.messages.length,n+1);
    assert.equal(f.calls.length,m);
    const last=f.messages.at(-1);
    assert.equal(last.messages.length,1);
    assert.equal(last.tools,undefined);
    assert.deepEqual(JSON.parse(last.messages[0].content[0].text),{text:input.prompt,instruction:input.instruction});
    assert.equal((await job({...input,prompt:'',instruction:''})).code,'emptyPrompt');
    assert.equal((await job({...input,instruction:'a'.repeat(16001)})).code,'badGraph');
    assert.equal(f.messages.length,n+1);
  });

  await t.test('audio uploads stay within their own project and reject unrecognized content',async()=>{
    const blob=Buffer.from('RIFF0000WAVEfmt test');
    const wav=await json('upload?kind=audio','POST',blob);
    assert.match(wav.asset,/^ref-.*\.wav$/);
    const url='file?kind=audio&id='+wav.asset;
    assert.equal((await api(url,'HEAD')).headers.get('content-type'),'audio/wav');
    assert.equal((await api(url,'GET',undefined,{},'other')).status,404);
    assert.equal((await api('upload?kind=audio','POST',png)).status,400);
    assert.equal((await api('upload?kind=video','POST',blob)).status,400);
  });

  await t.test('upload, image generation and edit, video from output, speech, range playback', async () => {
    const uploaded = await json('upload?kind=image', 'POST', png);
    assert.equal((await api('upload?kind=image', 'POST', Buffer.from('bad'))).status, 400);
    const reference = { kind: 'image', asset: uploaded.asset };
    const id = randomUUID();
    const image = await job({ ...base, presetId: 'replace' }, id);
    assert.equal(image.state, 'done', JSON.stringify(image));
    assert.equal(f.calls[0].body.prompt, 'Before Evening light and Evening light');
    assert.equal(f.calls[0].body.model, imageModel);
    assert.equal(f.calls[0].authorization, 'Bearer private-test-key');
    assert.deepEqual(await job({ ...base, presetId: 'replace' }, id), image);
    assert.equal(f.calls.length, 1);
    assert.equal((await api('job?id=' + id, 'POST', base)).status, 409);
    const bad = await job({ ...base, model: blockedModel, references: [reference] });
    assert.equal(bad.code, 'unsupported');
    assert.equal((await job({ ...base, references: [{ kind: 'image', asset: '../config.json' }] })).code, 'badReference');
    assert.equal(f.calls.length, 1);
    const edit = await job({ ...base, references: [reference] });
    assert.equal(edit.state, 'done', JSON.stringify(edit));
    assert.equal(f.calls.at(-1).url, '/fake/images/edits');
    assert.match(f.calls.at(-1).body, /Evening light/);
    const clip = await job({ ...base, kind: 'video', providerId: 'clip', model: assetModel,
      references: [{ kind: 'image', asset: image.result.asset }], options: { batch: 2 }, imageMode: 'first_frame' });
    assert.equal(clip.state, 'done', JSON.stringify(clip));
    assert.ok(f.calls.at(-1).body.pictures[0].includes(png.toString('base64')));
    assert.equal(f.calls.at(-1).body.batch, 2);
    const file = 'file?kind=video&id=' + clip.result.asset;
    const range = await api(file, 'GET', undefined, { range: 'bytes=0-2' });
    assert.equal(range.status, 206);
    assert.deepEqual(Buffer.from(await range.arrayBuffer()), video.subarray(0, 3));
    assert.equal((await api(file, 'GET', undefined, { range: 'bytes=999999-' })).status, 416);
    assert.equal((await api(file, 'GET', undefined, {}, 'other')).status, 404);
    assert.equal((await api('file?kind=image&id=..%2Fconfig.json')).status, 400);
    const voice = await job({ ...base, kind: 'audio', providerId: 'voice', model: 'narrator', prompt: 'Hello' });
    assert.equal(voice.state, 'done', JSON.stringify(voice));
    assert.equal(f.calls.at(-1).body.model, 'narrator');
    assert.equal(f.calls.at(-1).body.input, 'Hello');
    assert.equal((await api('file?kind=audio&id=' + voice.result.asset, 'HEAD')).headers.get('content-type'), 'audio/mpeg');
    const fixed = await job({ ...base, presetId: 'fixed', prompt: '' });
    assert.equal(fixed.state, 'done');
    assert.equal(f.calls.at(-1).body.prompt, 'Exact words.');
  });
  await t.test('numeric and boolean operation results reach Anything with their native types',async () => {
    const catalog = await json('catalog');
    const graph = compileWorkflow({
      nodes:[
        {id:'speed',kind:'number',role:'sum',fields:[{port:'a',value:'10'},{port:'b',value:'5'},{port:'c',value:'15'}]},
        {id:'wide',kind:'boolean',role:'not',fields:[{port:'a',value:'true'}]},
        {id:'video',kind:'video',providerId:'clip',model:'clip-rich',prompt:'Dawn'}
      ],
      edges:[{from:'speed',to:'video',port:'option:fps'},{from:'wide',to:'video',port:'option:wide'}]
    },emptyBoard(),catalog);
    const request = requestFor(graph.nodes.find(n=>n.kind==='video'),inspect(graph,catalog));
    assert.deepEqual(request.options,{fps:30,wide:false});
    const result = await job(request);
    assert.equal(result.state,'done',JSON.stringify(result));
    assert.equal(f.calls.at(-1).body.fps,30);
    assert.equal(f.calls.at(-1).body.wide,false);
  });
  await t.test('owner overrides use the model schema, including typed request parameters, without enabling hidden inputs', async () => {
    const clip = { ...base, kind:'video', providerId:'clip', model:'clip-rich' };
    const speech = { ...base, kind:'audio', providerId:'voice', model:'narrator' };
    const remix = { ...speech,providerId:'audio-refs',model:'remix',
      references:[{kind:'audio',url:'https://media.example/track.mp3'}] };
    const beforeCalls=f.calls.length;
    assert.equal((await job({...clip,options:{locked:0}})).code,'badOption');
    assert.equal((await job({...clip,options:{style:'[]'}})).code,'badOption');
    assert.equal((await job({...speech,options:{speed:2}})).code,'badOption');
    assert.equal((await job({...speech,model:'local-tts',options:{speed:9}})).code,'badOption');
    assert.equal((await job({...remix,model:'plain'})).code,'unsupported');
    assert.equal(f.calls.length,beforeCalls);
    const options={fps:30,wide:false,notes:'soft',tags:'["day","water"]',style:'{"mode":3}',mix:'0.4'};
    const result=await job({...clip,options});
    assert.equal(result.state,'done',JSON.stringify(result));
    assert.deepEqual(f.calls.at(-1).body,{prompt:clip.prompt,fps:30,wide:false,notes:'soft',
      tags:['day','water'], style:{mode:3}, mix:.4,locked:1});
    const voice=await job({...speech,model:'local-tts',options:{voice:'other',speed:1.5}});
    assert.equal(voice.state,'done',JSON.stringify(voice));
    assert.equal(f.calls.at(-1).body.voice,'other');
    assert.equal(f.calls.at(-1).body.speed,1.5);
    const sound=await job(remix);
    assert.equal(sound.state,'done',JSON.stringify(sound));
    assert.deepEqual(f.calls.at(-1).body.reference_tracks,['https://media.example/track.mp3']);
  });
  assert.deepEqual(await f.config(), before, 'chat selection, model options and presets were left alone');
});
