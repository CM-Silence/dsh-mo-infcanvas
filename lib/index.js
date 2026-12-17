import os from 'node:os';
import path from 'node:path';
import { createTemplates } from './templates.js';
import { createAgreement } from './agreement.js';
import { installAssistant } from './assistant.js';
import { createChat } from './chat.js';
import { createProjects } from './projects.js';
import { catalogFor } from './catalog.js';
import { createResources } from './resources.js';
import { createJobs, optimize } from './generation.js';
import { BOARD_LIMIT, atRevision, bytesOf, loadBoard, problem, saveBoard, serveAsset, upload } from './storage.js';
import { readBoard } from './graph.js';

export const name = 'dsh-mo-infcanvas';
// The canvas tab must stay registered even if Anything isn't installed.
export const inject = ['webServer'];
const api = '/api/mo-infcanvas/';

function authorize(ctx, req, peer) {
  if (peer === undefined) {
    const connection = ctx.get?.('connection');
    if (connection?.admit) {
      const admission = connection.admit(req);
      if (admission?.rejection) throw problem('forbidden', admission.rejection);
      peer = admission?.peer;
    } else if (connection?.requestRejection) {
      const rejection = connection.requestRejection(req);
      if (rejection !== undefined) throw problem('forbidden', rejection);
      return;
    }
  }
  if (!peer || peer.signal?.aborted) throw problem('forbidden', 401);
  if (peer.principal?.kind !== 'owner') throw problem('forbidden', 403);
}

function sameOrigin(req) {
  const { host, origin, 'sec-fetch-site': site } = req.headers;
  if (!host || site && !['same-origin', 'none'].includes(site)) throw problem('forbidden', 403);
  if (origin) {
    let source;
    try { source = new URL(origin); } catch { throw problem('forbidden', 403); }
    if (source.host !== host.toLowerCase() || !['https:', 'http:'].includes(source.protocol)) throw problem('forbidden', 403);
  }
  if (!['GET', 'HEAD'].includes(req.method) && req.headers['x-mo-infcanvas'] !== '1') throw problem('forbidden', 403);
}

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(value));
}

async function read(req, limit = 512 * 1024) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'])) throw problem('badGraph', 415);
  const bytes = await bytesOf(req, limit);
  try { return JSON.parse(bytes.toString('utf8')); }
  catch { throw problem('badGraph'); }
}

export function apply(ctx) {
  registerCanvas(ctx);
}

export function registerCanvas(ctx) {
  const root = path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'mo-infcanvas');
  const resources = createResources();
  const jobs = createJobs(ctx,resources);
  const agreement = createAgreement(root);
  const disposed = new AbortController();
  ctx.effect(() => () => { disposed.abort(); jobs.dispose(); }, 'infcanvas: stop active work');
  const getBridge = () => {
    const media = ctx.get('moAnythingMedia');
    if (media?.contract !== 1) throw problem(ctx.get('moImageStatus') ? 'upgrade' : 'missing', 503);
    return media;
  };
  const assistant = installAssistant(ctx,getBridge,agreement.allowed);
  const chat=createChat(ctx,assistant,disposed.signal);
  const projects=createProjects(root,{
    busy:dir=>jobs.busy(dir) || chat.busy(dir),
    onRemove(dir) { jobs.forget(dir); resources.forget(dir); assistant.forget(dir); }
  });
  ctx.effect(()=>{
    const expire=()=>projects.sweep().catch(()=>{ /* Retain all records on disk failure. */ });
    void expire();
    const timer=setInterval(expire,60*60*1000);
    timer.unref?.();
    return ()=>clearInterval(timer);
  },'infcanvas: expire recycled project folders');
  const route = (endpoint, methods, handle) => ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: api + endpoint, auth: 'required',
    async handler(req, res, peer) {
      try {
        authorize(ctx, req, peer);
        sameOrigin(req);
        if (!methods.includes(req.method)) throw problem('forbidden', 405);
        if (endpoint !== 'agreement' && !agreement.allowed()) throw problem('termsRequired', 403);
        const params = new URL(req.url, 'http://localhost').searchParams;
        const run=dir=>handle({req,res,dir,params});
        const value = ['agreement','catalog','projects'].includes(endpoint)
          ? await run(null) : await projects.use(params.get('workflow'),run);
        if (!res.headersSent) json(res, 200, value);
      } catch (error) {
        if (res.headersSent || res.destroyed) { if (!res.destroyed) res.destroy(); return; }
        const safe = error.status >= 400 && error.status < 600 && /^[a-zA-Z]{2,32}$/.test(error.code || '');
        json(res, safe ? error.status : 500, { code: safe ? error.code : 'requestFailed' });
      }
    }
  }), 'infcanvas: ' + endpoint);

  route('agreement', ['GET','POST'], async ({req}) => {
    if (req.method === 'POST') return agreement.accept(await read(req,1024));
    if (!agreement.allowed()) {
      // Keep the existing prerequisite notice. Do not return any model
      // details, session content or files before acknowledgement.
      const catalog = await getBridge().catalog();
      if (!catalog.models.some(m=>!m.unavailable)) throw problem('noModels',503);
    }
    return agreement.begin();
  });
  route('projects',['GET','POST'],async ({req})=>req.method==='GET'
    ? projects.list() : projects.change(await read(req,16384)));
  route('assistant', ['GET','DELETE'], assistant.request);
  route('chat',['GET','POST','DELETE'],async ({req,dir,params})=>chat.request(dir,params.get('workflow'),
    req.method,req.method==='GET'?undefined:await read(req,65536)));
  route('resources',['GET'],async ({dir,params})=>{
    if(params.has('text')) return resources.text(dir,params.get('text'));
    let failed=false;
    try { await resources.capture(dir,readBoard((await loadBoard(dir)).board)); }
    catch { failed=true; }
    const page=await resources.library(dir);
    return {...page,incomplete:page.incomplete || failed};
  });
  route('catalog', ['GET'], () => catalogFor(ctx,getBridge()));
  const templates=createTemplates(root);
  route('templates',['GET','POST','PUT','DELETE'],async ({req,dir,params})=>
    templates(req.method,dir,params.get('language'),req.method==='GET'?undefined:await read(req,BOARD_LIMIT+4096)));
  route('board', ['GET', 'PUT'], async ({ req, dir }) => req.method === 'GET'
    ? loadBoard(dir) : saveBoard(dir, await read(req, BOARD_LIMIT),resources.capture,jobs.committed));
  route('upload', ['POST'], ({ req, dir, params }) => {
    getBridge();
    return upload(dir, params.get('kind'), req);
  });
  route('file', ['GET', 'HEAD'], ({ req, res, dir, params }) =>
    serveAsset(dir, params.get('kind'), params.get('id'), req, res));
  route('job', ['GET', 'POST', 'DELETE'], async ({ req, dir, params }) => {
    const id = params.get('id');
    if (req.method === 'DELETE') return jobs.cancel(dir, id);
    if (req.method === 'GET') return jobs.status(dir, id);
    const body=await read(req);
    return atRevision(dir,revision=>jobs.start(dir,id,body,getBridge(),revision));
  });
  route('optimize', ['POST'], async ({ req, res }) => {
    const bridge = getBridge();
    const body = await read(req);
    const cancel = new AbortController();
    res.once('close', () => cancel.abort());
    const signal = AbortSignal.any([disposed.signal, cancel.signal, AbortSignal.timeout(90000)]);
    try { return await optimize(ctx, bridge, body, signal); }
    catch (error) {
      if (['noAI', 'presetMissing', 'modelMissing', 'fixedPreset', 'emptyPrompt'].includes(error.code)) throw error;
      throw problem('aiFailed', 502);
    }
  });
  return {assistant,projects};
}
