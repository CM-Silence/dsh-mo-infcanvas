// Generate an offline model reference from the same presets, matcher and
// catalog used by the plugins. Never load the owner's settings or call a model.
import { readFile, writeFile } from 'node:fs/promises';
import { fixture } from './fixture.mjs';
import { PROVIDER_PRESETS } from '../../dsh-mo-anything/lib/adapters.js';
import { MEDIA_PRESETS } from '../../dsh-mo-anything/lib/media-providers.js';
import { createCanvasContract, matchCanvasBatch } from '../../dsh-mo-anything/lib/canvas-capabilities.js';

// Models picked from a remote provider's directory or a custom deployment
// are shown separately. These examples are not bundled catalog entries.
const examples = [
  ['image','OpenAI Images','openai-images',[
    'gpt-image-2','gpt-image-2.5-sunburst','gpt-image-2.5-flare','gpt-image-2.6-sunburst','gpt-image-2.6-flare'],
    {baseUrl:'https://api.openai.com/v1'}],
  ['image','火山方舟','openai-images',[
    'doubao-seedream-4-0','doubao-seedream-4-5','doubao-seedream-5-0-lite','doubao-seedream-5-0-pro',
    'doubao-seedream-5-0-flash','doubao-seedream-5-5'],{protocolOptions:{edit:'same'}}],
  ['image','百炼 · 千问','dashscope-qwen-image',['qwen-image-2.1-pro','qwen-image-2.1-turbo','qwen-image-2.0-pro','qwen-image-edit-plus','qwen-image-edit-max']],
  ['image','Gemini','google-gemini',['gemini-nano-banana-3','gemini-3.1-flash-lite-image']],
  ['image','Black Forest Labs','bfl',['flux-2-klein-4b','flux-2-flex']],
  ['image','本地文生图','openai-images',['Z-Image','Z-Image-Turbo'],{protocolOptions:{edit:'none'}}],
  ['image','Stable Diffusion WebUI','a1111',['local-checkpoint']],
  ['video','火山方舟 · 部署别名','seedance-ark',['ep-example'],{names:{'ep-example':'Seedance 2.5 Flash'}}],
  ['audio','OpenAI 兼容语音','openai-compatible-speech',['tts-1','tts-1-hd','gpt-4o-mini-tts']]
];

async function build() {
  const f=await fixture();
  const metas=new Map();
  const config={image:{version:1,providers:[]},video:{providers:[]},audio:{providers:[]}};
  const add=(kind,preset,extra=false)=>{
    if(!preset.models?.length) return;
    const provider={...preset,id:'p'+metas.size};
    const protocol=kind==='image'?provider.adapter:provider.protocol;
    const matched=matchCanvasBatch(kind,provider);
    if (matched.count!==preset.models.length) throw Error('Incomplete profile: '+preset.name);
    provider.modelOptions=matched.updates;
    config[kind].providers.push(provider);
    if(!config[kind].active) config[kind].active={providerId:provider.id,model:provider.models[0]};
    metas.set(provider.id,{extra,protocol,provider:preset.name});
  };
  try {
    for (const preset of PROVIDER_PRESETS) add('image',{...preset,presetId:preset.id});
    for (const preset of Object.values(MEDIA_PRESETS)) {
      const {kind,id,models,baseUrl,catalogNames,labelZh,label}=preset;
      add(kind,{presetId:id,protocol:id,name:labelZh||label||id,models,names:catalogNames,baseUrl:baseUrl||f.origin});
    }
    for (const [kind,name,protocol,models,overrides] of examples) {
      add(kind,{name,baseUrl:f.origin,adapter:protocol,protocol,models,...overrides},true);
    }
    await f.write('mo-image',config.image);
    await f.write('mo-anything',{version:1,video:config.video,audio:config.audio});
    const {models}=await f.services.get('moAnythingMedia').catalog();
    if (f.calls.length) throw Error('A model was called while building the matrix');
    const rows=models.map(({kind,providerId,model,name,negative,capabilities,inputs,unavailable})=>{
      const meta=metas.get(providerId);
      if(!meta || unavailable || !capabilities) throw Error('Unresolved entry: '+[kind,meta?.protocol,model].join(' / '));
      const {profile,features,limits,maskFormat,negativeMode}=capabilities;
      const {image,video,audio}=inputs;
      return {...meta,kind,model,name,profile,features,limits,maskFormat,negative,negativeMode,
        images:image?.max,local:image?.local,modes:image?.modes,videos:video?.max,audios:audio?.max};
    });
    for(const [kind,{providers}] of Object.entries(config)) {
      for (const p of providers) for(const id of p.models) {
        if(!models.some(m=>m.kind===kind && m.providerId===p.id && m.model===id))
          throw Error('Missing row: '+p.name+' / '+id);
      }
    }
    return rows;
  } finally {await f.close();}
}
const rows=await build();
const builtin=rows.filter(r=>!r.extra);
console.log(builtin.length+' presets, '+new Set(builtin.map(r=>r.model)).size+' IDs and '+(rows.length-builtin.length)+' extra examples');
for (const kind of ['image','video','audio']) {
  const entries=rows.filter(r=>r.kind===kind);
  console.log(kind,entries.length,entries.filter(r=>r.images).length,'with image inputs');
}
if(process.argv[2]){
  const template=await readFile(new URL('./model-matrix.html',import.meta.url),'utf8');
  const html=template.replace('/*CONTRACT*/',()=>createCanvasContract.toString())
    .replace('/*ROWS*/',()=>JSON.stringify(rows).replaceAll('<','\\u003c'));
  await writeFile(process.argv[2],html,{flag:'w'});
} else console.table(rows.filter(r=>r.kind!=='audio'||r.audios).map(r=>[r.model,r.protocol,r.features.join(' '),r.images||0,r.audios||0]));
