import path from 'node:path';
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

async function resolvedRequest(dir, value) {
  const { options, size, aspect, tier, quality, imageMode, negative } = value;
  const request = { ...modelRequest(value), options, size, aspect, tier, quality, imageMode, negative };
  if (!Array.isArray(value.references) || value.references.length > 48) throw problem('badReference');
  for (const reference of value.references) {
    if (!MEDIA.includes(reference?.kind) || !!reference.url === !!reference.asset) throw problem('badReference');
    const { kind, asset, url } = reference;
    let source;
    if (url) {
      if (typeof url !== 'string' || url.length > 8192 || !remoteKind(url)
          || kind !== 'video' && !['http', 'https'].includes(remoteKind(url))) throw problem('badUrl');
      source = url;
    } else {
      source = assetInfo(dir, kind, asset).path;
      const file = await lstat(source).catch(() => null);
      if (!file?.isFile()) throw problem('fileMissing');
    }
    (request[kind + 's'] ??= []).push(source);
  }
  return request;
}

function textModel(ctx) {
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
  'badCount', 'badOption', 'unsupported', 'urlOnly', 'fileMissing', 'badGraph', 'referenceRequired', 'noAI', 'aiFailed']);

// The owner sees useful diagnostics, without returning a provider response, a path or credentials.
function generationError(error) {
  const code = known.has(error?.code) ? error.code : 'generateFailed';
  const status = Number(error?.status);
  const http = status >= 400 && status < 600 && Number.isInteger(status) ? status : undefined;
  return { state: 'failed', code, http, uncertain: ['unknown', 'accepted'].includes(error?.submissionState) };
}

export function createJobs(ctx) {
  const jobs = new Map();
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
    start(dir, id, body, bridge) {
      const key = keyFor(dir, id);
      const hash = createHash('sha256').update(JSON.stringify(body)).digest('hex');
      const current = jobs.get(key);
      if (current) {
        if (current.hash !== hash) throw problem('conflict', 409);
        return current.status;
      }
      for (const [key, job] of jobs) if (job.expires < Date.now()) jobs.delete(key);
      if ([...jobs.values()].filter(job => job.status.state === 'running').length >= 12) throw problem('busy', 429);
      const controller = new AbortController();
      const job = { controller, hash, status: { state: 'running' } };
      jobs.set(key, job);
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(16 * 60 * 1000)]);
      void (async () => {
        try {
          if (body?.kind === 'text') {
            const result = await writeText(ctx,body,signal);
            job.status = { state:'done', result };
            return;
          }
          const request = await resolvedRequest(dir, body);
          signal.throwIfAborted();
          const result = await bridge.generate(request, { cwd: dir, signal, callId: key });
          const asset = path.basename(result.path);
          const target = assetInfo(dir, request.kind, asset);
          if (path.resolve(result.path) !== path.resolve(target.path) || !(await lstat(target.path)).isFile()) {
            throw problem('fileMissing');
          }
          job.status = { state: 'done', result: { asset, time: Date.now(), model: request.model } };
        } catch (error) {
          job.status = controller.signal.aborted ? { state: 'cancelled', code: 'cancelled' } : generationError(error);
        } finally {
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
    }
  };
}
