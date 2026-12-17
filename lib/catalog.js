import { createHash } from 'node:crypto';
import { configurationFor } from './results.js';

// Fingerprint only the public contract. The bridge never exposes credentials.
// An unrelated provider's edits must not invalidate a project's outputs.
function stamp(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,32);
}
function defaultText(ctx) {
  const active=ctx.get('agentDefaultModel')?.currentSelection?.();
  return ctx.get('llm')?.prepareCall && active?.model && active.provider ? stamp([active.provider,active.model]) : '';
}
const validModel=m=>m && typeof m.kind==='string' && typeof m.providerId==='string' && typeof m.model==='string';
const validPreset=p=>p && typeof p.id==='string' && typeof p.content==='string';
const stampModel=model=>model.inputs && typeof model.inputs==='object' && !Array.isArray(model.inputs)
  ? {...model,stamp:stamp(model)}
  : {...model,inputs:{},options:{},unavailable:true,canGenerate:false};
const stampPreset=preset=>({...preset,stamp:stamp([preset.id,preset.content])});
export async function catalogFor(ctx,bridge) {
  const catalog=await bridge.catalog();
  const models=catalog.models.filter(validModel).map(stampModel);
  const presets=Object.fromEntries(Object.entries(catalog.presets || {}).map(([kind,items])=>
    [kind,Array.isArray(items)?items.filter(validPreset).map(stampPreset):[]]));
  const textStamp=defaultText(ctx);
  return {...catalog,models,presets,textStamp,ai:!!textStamp};
}
export async function liveConfiguration(ctx,bridge,request) {
  if(request.kind==='text') return defaultText(ctx);
  const {models,presets}=await bridge.catalog();
  const model=models.find(m=>validModel(m) && m.kind===request.kind && m.providerId===request.providerId && m.model===request.model);
  const preset=request.presetId && presets?.[request.kind]?.find?.(p=>validPreset(p) && p.id===request.presetId);
  return configurationFor({
    models:model?[stampModel(model)]:[],
    presets:{[request.kind]:preset?[stampPreset(preset)]:[]}
  },request);
}
