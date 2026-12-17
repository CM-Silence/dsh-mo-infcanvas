// Offline integration host. DSH_HOME and every provider are temporary and loopback-only.
import { once } from 'node:events';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { registerCanvas } from '../lib/index.js';
import { TERMS_VERSION } from '../lib/terms.js';

export const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=', 'base64');
export const video = Buffer.from([0,0,0,12,102,116,121,112,109,112,52,50]);
export const imageModel = 'gpt-image-2.6-flare';
export const blockedModel = 'gpt-image-2.5-sunburst';
export const assetModel = 'clip-image';

export async function fixture({ serve, image = png, media = video, samples = {}, acknowledged = false } = {}) {
  const previous = process.env.DSH_HOME;
  const home = await mkdtemp(path.join(os.tmpdir(), 'infcanvas-'));
  process.env.DSH_HOME = home;
  const calls = [];
  const routes = [];
  const messages = [];
  const services = new Map();
  const tools = new Map(), skills = new Map(), sections = new Map();
  const disposers = [];
  const peer = { principal: { kind: 'owner' }, signal: new AbortController().signal };
  const server = createServer(async (req, res) => {
    const route = routes.find(r => req.url.split('?')[0] === r.path);
    if (route) {
      const kind = req.headers['x-peer'];
      return route.handler(req, res, kind === 'none' ? null : kind ? { ...peer, principal: { kind } } : peer);
    }
    if (serve && await serve(req, res)) return;
    if (!req.url.startsWith('/fake/')) return res.writeHead(req.url === '/favicon.ico' ? 204 : 404).end();
    const bytes = [];
    for await (const chunk of req) bytes.push(chunk);
    const data = Buffer.concat(bytes);
    const body = data[0] === 123 ? JSON.parse(data) : data.toString('latin1');
    calls.push({ url: req.url, body, authorization: req.headers.authorization });
    if (req.url.startsWith('/fake/images/')) {
      return res.writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify({ data: [{ b64_json: (samples.image || image).toString('base64') }] }));
    }
    const json = data => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
    if (req.url === '/fake/services/audio/tts/SpeechSynthesizer') {
      return json({ output: { audio: { url: baseUrl + '/audio/speech' } } });
    }
    if (req.url === '/fake/v2/video_generation') return json({ task_id: 'one' });
    if (req.url === '/fake/v2/query/video_generation/one') {
      return json({ task: { status: 'succeeded', content: { url: baseUrl + '/movie' } } });
    }
    if (req.url === '/fake/audio/speech') return res.writeHead(200, { 'Content-Type': samples.audio ? 'audio/wav' : 'audio/mpeg' })
      .end(samples.audio || Buffer.from('ID3test'));
    if (req.url === '/fake/movie') return res.writeHead(200, { 'Content-Type': samples.video ? 'video/webm' : 'video/mp4' })
      .end(samples.video || media);
    res.writeHead(404).end();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const baseUrl = origin + '/fake';
  const ctx = {
    get: key => services.get(key),
    provide(key, value) { services.set(key, value); return () => services.delete(key); },
    effect(fn) { const off = fn(); if (typeof off === 'function') disposers.push(off); return off; },
    tools: { register(definition) { tools.set(definition.name,definition); return () => tools.delete(definition.name); } },
    skills: { register(skill) { skills.set(skill.name,skill); return () => skills.delete(skill.name); } },
    systemPrompt: { section(item) { sections.set(item.name,item); return () => sections.delete(item.name); } },
    webServer: { getOrigin: () => origin, register(route) { routes.push(route); return () => {}; } }
  };
  ctx.provide('agentDefaultModel', { currentSelection: () => ({ provider: 'mock', model: 'rewrite' }) });
  ctx.provide('llm', { async prepareCall(config) {
    return { config, async *stream(options) {
      messages.push(options);
      yield { type: 'reasoning-delta', index: 0, text: 'hidden' };
      yield { type: 'text-delta', index: 1, text: 'Edited' };
      yield { type: 'block-end', index: 1, block: { type: 'text', text: 'Edited prompt' } };
      yield { type: 'finish', reason: { kind: 'stop' } };
    } };
  } });
  const images = {
    version: 1, active: { providerId: 'other', model: 'other' }, providers: [
      { id: 'photo', name: 'Studio', adapter: 'openai-images', baseUrl, key: 'private-test-key',
        models: [imageModel, blockedModel], modelOptions: { [blockedModel]: { fields: { image: null } } } },
      { id: 'other', name: 'Chat', baseUrl, adapter: 'openai-images', models: ['other'], optionalKey: true }
    ],
    defaults: { auto: true, quality: 'auto', promptPresets: {
      image: [{ id: 'replace', name: 'Template', content: 'Before {prompt} and {prompt}' },
        { id: 'fixed', name: 'Fixed', content: 'Exact words.' }]
    }, promptPresetId: 'fixed' }
  };
  const av = {
    version: 1,
    audio: { providers: [{ id: 'voice', name: 'Studio', presetId: 'openai-compatible-speech', baseUrl,
      models: ['local-tts', 'narrator'], options: { voice: 'alloy', format: samples.audio ? 'wav' : 'mp3' },
      modelOptions: { narrator: { options: { voice: null }, hiddenParams: ['speed'] } } },
      { id:'audio-refs', name:'Remix', protocol:'custom-audio', baseUrl, models:['remix','plain'],
        auth:{mode:'none'}, request:{path:'/audio/speech',body:'{"input":"{{prompt}}"}',responseType:'binary',format:'mp3'},
        modelOptions:{
          remix:{audioType:'sound-effects',referenceFields:{audio:{name:'reference_tracks',multiple:true}}},
          plain:{audioType:'sound-effects',referenceFields:{audio:{name:'reference_tracks'}},referenceEnabled:{audio:false}}
        }
      }],
      active: { providerId: 'voice', model: 'local-tts' } },
    video: { providers: [{ id: 'clip', name: 'Studio', protocol: 'custom-video', baseUrl,
      models: ['clip-text', assetModel, 'clip-off', 'clip-rich', 'clip-motion'], auth: { mode: 'none' },
      request: { path: '/movie', body: '{"prompt":"{{prompt}}","model":"{{model}}"}', responseType: 'binary', format: 'mp4' },
      modelOptions: {
        [assetModel]: { imageInput: 'data-url', exposedParams: ['batch'],
          request: { path: '/movie', body: '{"prompt":"{{prompt}}","pictures":"{{images}}","batch":1}' } },
        'clip-rich': { exposedParams:['fps','wide','notes','tags','style','mix','prompt'],
          request: { path:'/movie', body:'{"prompt":"{{prompt}}","fps":24,"wide":true,"notes":"hello","tags":[],"style":{"mode":1},"mix":null,"locked":1}' } },
        'clip-motion': { videoInput:'url', request:{
          path:'/movie',body:'{"prompt":"{{prompt}}","reference_video":"{{video}}"}' } },
        'clip-off': { referenceEnabled: { image: false }, imageInput: 'base64',
          request: { path: '/movie', body: '{"prompt":"{{prompt}}","pictures":"{{images}}"}' } }
      } }], active: { providerId: 'clip', model: 'clip-text' } }
  };
  async function write(folder, value) {
    const dir = path.join(home, folder);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'config.json'), JSON.stringify(value));
  }
  const close = async () => {
    for (const dispose of disposers.reverse()) dispose();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previous;
    await rm(home, { recursive: true, force: true, maxRetries: 4 });
  };
  let backend;
  try {
    await write('mo-image', images);
    await write('mo-anything', av);
    const anything = await import('../../dsh-mo-anything/lib/index.js');
    anything.apply(ctx, { update: { skipCheck: true } });
    if (acknowledged) {
      const dir=path.join(home,'mo-infcanvas');
      await mkdir(dir,{recursive:true});
      await writeFile(path.join(dir,'agreement.json'),JSON.stringify({
        version:TERMS_VERSION,language:'zh',acceptedAt:new Date().toISOString()
      }));
    }
    backend=registerCanvas(ctx);
  } catch (error) { await close(); throw error; }
  const config = async () => Promise.all(['mo-image', 'mo-anything'].map(folder => readFile(path.join(home, folder, 'config.json'), 'utf8')));
  const projects=new Map();
  const project=title=>{
    if(!projects.has(title)) projects.set(title,backend.projects.change({action:'create',title,path:home}));
    return projects.get(title);
  };
  return { origin, close, calls, services, tools, skills, sections, home, routes, config, messages, images, av, write, project, backend };
}
