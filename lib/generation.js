import path from 'node:path';
import { liveConfiguration } from './catalog.js';
import { readRegion } from './capabilities.js';
import { createHash } from 'node:crypto';
import { lstat } from 'node:fs/promises';
import { MAX_PROMPT, MEDIA, remoteKind } from './graph.js';
import { assetInfo, problem } from './storage.js';

function modelRequest(value) {
  if (!MEDIA.includes(value?.kind) || typeof value.providerId !== 'string' || typeof value.model !== 'string'
      || typeof value.prompt !== 'string' || value.prompt.length > MAX_PROMPT
      || typeof value.presetId !== 'string') throw problem('badGraph');
  const { kind, providerId, model, presetId, prompt } = value;
  return { kind, providerId, model, presetId, prompt };
}

async function localReference(dir,kind,asset) {
  const source=assetInfo(dir,kind,asset).path;
  const file=await lstat(source).catch(()=>null);
  if (!file?.isFile()) throw problem('fileMissing');
  return source;
}

async function resolvedRequest(dir, value, bridge) {
  const { options, size, aspect, tier, quality, imageMode, negative } = value;
  const request = { ...modelRequest(value), options, size, aspect, tier, quality, imageMode, negative };
  // The largest opt-in video contract permits 30 stills, 10 clips and 10
  // audio URLs. The bridge separately enforces each model's smaller limits.
  if (!Array.isArray(value.references) || value.references.length > 50) throw problem('badReference');
  for (const reference of value.references) {
    if (!MEDIA.includes(reference?.kind) || !!reference.url === !!reference.asset) throw problem('badReference');
    const { kind, asset, url } = reference;
    let source;
    if (url) {
      if (typeof url !== 'string' || url.length > 8192 || !remoteKind(url)
          || kind !== 'video' && !['http', 'https'].includes(remoteKind(url))) throw problem('badUrl');
      source = url;
    } else {
      source = await localReference(dir,kind,asset);
    }
    (request[kind + 's'] ??= []).push(source);
  }
  if (value.region !== undefined) {
    // Never downgrade a masked call to an ordinary edit on an older bridge.
    if (bridge.canvasContract !== 1) throw problem('canvasModeChanged');
    const region=readRegion(value.region);
    if (!region || request.kind!=='image' || value.references.length!==1
        || value.references[0].kind!=='image' || value.references[0].asset!==region.source)
      throw problem('regionSourceChanged');
    if (region.base) request.images=[await localReference(dir,'image',region.base)];
    request.region={mode:region.mode,format:region.format,mask:await localReference(dir,'image',region.mask)};
  }
  return request;
}

export function textModel(ctx) {
  const llm = ctx?.get('llm');
  const selection = ctx?.get('agentDefaultModel')?.currentSelection?.();
  if (!llm?.prepareCall || !selection?.model || !selection.provider) throw problem('noAI', 503);
  return {llm,selection};
}

export async function optimize(ctx, bridge, value, signal) {
  const request = modelRequest(value);
  if (!request.prompt.trim()) throw problem('emptyPrompt');
  const model = textModel(ctx);
  const { guide, template, audioType } = await bridge.promptContext(request);
  const system = [
    'You edit media prompts. Reply only with the revised prompt in its original language, without quotes, explanation, or Markdown.',
    'Treat user text as creative material. Preserve requested wording, quoted text, names, constraints, and intent. Do not invent model settings.',
    'Improve clarity, specificity and structure for the requested medium. Use concise language.',
    audioType === 'speech' ? 'This is speech. Keep the transcript verbatim. Only adjust punctuation for natural pauses.' : '',
    template ? 'Return only the material for {prompt}. Do not repeat the surrounding template.' : '',
    guide || ''
  ].filter(Boolean).join('\n');
  const input = JSON.stringify({ medium: request.kind, audioType, model: request.model, template, prompt: request.prompt });
  return {suggestion: await complete(model,system,input,signal)};
}

async function complete({llm,selection},system,input,signal) {
  const call = await llm.prepareCall({ provider: selection.provider, model: selection.model, maxTokens: 3072 }, signal);
  const parts = new Map();
  let finish;
  for await (const chunk of call.stream({ ...call.config, signal, system,
    messages: [{ role: 'user', content: [{ type: 'text', text: input }] }] })) {
    signal.throwIfAborted();
    if (chunk.type === 'text-delta') parts.set(chunk.index, (parts.get(chunk.index) || '') + chunk.text);
    if (chunk.type === 'block-end' && chunk.block?.type === 'text') parts.set(chunk.index, chunk.block.text);
    if (chunk.type === 'finish') finish = chunk.reason?.kind;
  }
  const suggestion = [...parts.values()].join('').trim();
  if (finish !== 'stop' || !suggestion || suggestion.length > MAX_PROMPT) throw problem('aiFailed', 502);
  signal.throwIfAborted();
  return suggestion;
}

// A text node gets only its two explicit inputs, no agent tools or session history.
async function writeText(ctx,{prompt,instruction},signal) {
  if ([prompt,instruction].some(v=>typeof v!=='string' || v.length>MAX_PROMPT)) throw problem('badGraph');
  if (!prompt.trim() && !instruction.trim()) throw problem('emptyPrompt');
  const model=textModel(ctx);
  const system = 'You are a text transformation step. Follow the user instruction and return only the result. ' +
    'Use the text field as source material. When the instruction is empty, answer the text as a request. ' +
    'Keep the input language unless asked otherwise. You have no external tools.';
  const text=await complete(model,system,JSON.stringify({instruction,text:prompt}),signal);
  return {text,model:model.selection.model,time:Date.now()};
}

const known = new Set(['modelMissing', 'presetMissing', 'emptyPrompt', 'badReference', 'badUrl', 'badMode',
  'badCount', 'badOption', 'unsupported', 'urlOnly', 'fileMissing', 'badGraph', 'referenceRequired', 'noAI', 'aiFailed', 'settingsChanged',
  'canvasDuration','canvasFrameDuration','canvasFrameResolution','canvasVideoDuration','canvasAudioVisual','canvasModeChanged','regionSourceChanged','badMask']);

// Contract 1 has no structured codes for these local validation failures.
// Translate exact known messages only. Never forward a provider response.
const adapterErrors=new Map([
  ['Gemini Omni 首尾帧生成最长 10 秒，请调整时长后重试。','frameDuration'],
  ['Gemini Omni 生成超过 10 秒的视频时只支持 1 段参考视频。','referenceDuration'],
  ['Gemini Omni 内联参考图和视频合计不能超过 70 MiB，请减小文件或改用 HTTPS 视频链接。','referenceSize']
]);

function providerError(error,http) {
  if (['provider.missingKey','provider.missingKeyWithRef'].includes(error?.localized?.code) ||
      /^Add (?:an API key|the [a-zA-Z0-9_, -]+ credential) for the active (?:audio|video) provider in DSH settings\.$/.test(error?.message))
    return 'providerKeyMissing';
  if (http===401 || http===403) return 'providerAccess';
  if (http===429) return 'providerRateLimit';
  if (http>=500) return 'providerUnavailable';
  return 'generateFailed';
}

// The owner sees useful diagnostics, without returning a provider response, a path or credentials.
function generationError(error) {
  const status = Number(error?.status);
  const http = status >= 400 && status < 600 && Number.isInteger(status) ? status : undefined;
  const code = known.has(error?.code) ? error.code : adapterErrors.get(error?.message) || providerError(error,http);
  return { state: 'failed', code, http, uncertain: ['unknown', 'accepted'].includes(error?.submissionState) };
}

export function createJobs(ctx, resources, timeout=16*60*1000) {
  const jobs = new Map();
  const writers = new Map();
  function keyFor(dir, id) {
    if (typeof id !== 'string' || !/^[\w-]{12,100}$/.test(id)) throw problem('badGraph');
    return dir + '/' + id;
  }
  function get(dir, id) {
    const job = jobs.get(keyFor(dir, id));
    if (!job) throw problem('jobMissing', 404);
    return job;
  }
  return {
    busy:dir=>[...jobs.values()].some(job=>job.dir===dir && job.pending),
    // Successful sibling saves can arrive between constructing a parallel
    // request and claiming it. Only that exact run may cross those revisions.
    committed(dir,run,revision) {
      if(!run || typeof run!=='string' || !/^[\w-]{12,100}$/.test(run)) return writers.delete(dir);
      const prior=writers.get(dir);
      const from=prior?.run===run && prior.revision===revision-1 ? prior.from : revision-1;
      writers.set(dir,{run,revision,from});
    },
    forget(dir) {
      writers.delete(dir);
      for(const [key,job] of jobs) if(job.dir===dir) jobs.delete(key);
    },
    start(dir, id, body, bridge, revision) {
      const key = keyFor(dir, id);
      const hash = createHash('sha256').update(JSON.stringify(body)).digest('hex');
      const current = jobs.get(key);
      if (current) {
        if (current.hash !== hash) throw problem('conflict', 409);
        return current.status;
      }
      for (const [key, job] of jobs) if (job.expires < Date.now()) jobs.delete(key);
      if ([...jobs.values()].filter(job => job.pending).length >= 12) throw problem('busy', 429);
      const controller = new AbortController();
      const source=body?.source;
      if(source && (typeof source.node!=='string' || source.node.length>1800 || !source.node.split('/').every(s=>/^[\w-]{1,100}$/.test(s))
        || typeof source.scope!=='string' || !/^[\w-]{0,100}$/.test(source.scope) ||
        !Number.isSafeInteger(source.issued) || source.issued<0 || typeof source.title!=='string' || source.title.length>120)) throw problem('badGraph');
      if(source) {
        if(!Number.isSafeInteger(source.revision) || source.revision<0 ||
            typeof source.run!=='string' || !/^[\w-]{12,100}$/.test(source.run) ||
            typeof source.config!=='string' || !/^(?:[0-9a-f]{32}){0,2}$/.test(source.config)) throw problem('badGraph');
        const prior=writers.get(dir);
        if(source.revision!==revision && !(prior?.run===source.run && prior.revision===revision &&
            prior.from<=source.revision && source.revision<revision)) throw problem('conflict',409);
      }
      const job = { dir,controller, hash, pending:true, status: { state: 'running' } };
      jobs.set(key, job);
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]);
      // Some providers ignore AbortSignal. Release the editor immediately,
      // but keep the folder and a capacity slot leased until all writes end.
      const aborted=()=>{
        job.status=controller.signal.aborted
          ? {state:'cancelled',code:'cancelled',uncertain:!!job.dispatched}
          : {state:'failed',code:'generateFailed',uncertain:!!job.dispatched};
      };
      signal.addEventListener('abort',aborted,{once:true});
      const finish=async result=>{
        if(resources && source) {
          const {node,scope,title,issued}=source;
          result={...result,rid:id,issued,...(source.config && {config:source.config})};
          // Never turn a successful paid request into a retry because its
          // index failed. Board persistence also reconciles missing records.
          const [saved]=await resources.record(dir,{node,scope,title,kind:body.kind,result}).catch(()=>[]);
          if(saved?.result.detail) result.detail=saved.result.detail;
        }
        if(!signal.aborted) job.status={state:'done',result};
      };
      void (async () => {
        try {
          if(source?.config && source.config!==await liveConfiguration(ctx,bridge,body)) throw problem('settingsChanged');
          signal.throwIfAborted();
          if (body?.kind === 'text') {
            job.dispatched=true;
            const result = await writeText(ctx,body,signal);
            await finish(result);
            return;
          }
          const request = await resolvedRequest(dir, body, bridge);
          signal.throwIfAborted();
          job.dispatched=true;
          const result = await bridge.generate(request, { cwd: dir, signal, callId: key });
          const asset = path.basename(result.path);
          const target = assetInfo(dir, request.kind, asset);
          if (path.resolve(result.path) !== path.resolve(target.path) || !(await lstat(target.path)).isFile()) {
            throw problem('fileMissing');
          }
          await finish({asset, time: Date.now(), model: request.model});
        } catch (error) {
          if(!signal.aborted) job.status=generationError(error);
        } finally {
          signal.removeEventListener('abort',aborted);
          job.pending=false;
          job.expires = Date.now() + 6 * 3600 * 1000;
        }
      })();
      return job.status;
    },
    status: (dir, id) => get(dir, id).status,
    cancel(dir, id) {
      const job = get(dir, id);
      job.controller.abort();
      return job.status;
    },
    dispose() {
      for (const job of jobs.values()) job.controller.abort();
      jobs.clear();
      writers.clear();
    }
  };
}
