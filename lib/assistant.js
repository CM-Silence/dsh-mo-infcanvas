import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { compileWorkflow, inspectWorkflow } from './workflows.js';
import { fixed, KINDS, MEDIA, readBoard, uid } from './graph.js';
import { roles, specFor, wired } from './tools.js';
import { OPERANDS } from './operators.js';
import { fieldList } from './fields.js';
import { loadBoard, problem, sessionDir } from './storage.js';

const string = { type:'string' };
const object = (properties, required = []) => ({ type:'object', additionalProperties:false, properties, required });
const array = items => ({ type:'array', items });
const page = { type:'integer', description:'Start index. Follow nextOffset if present.' };
const model = { providerId:string, model:string };
const output = {
  schema:{ type:'object' },
  render:(_,value) => [{ type:'text', text:JSON.stringify(value) }]
};

function listModels(catalog, args) {
  const { kind, providerId, model, offset = 0 } = args;
  const filtered = catalog.models.filter(m => !m.unavailable && (!kind || m.kind === kind)
    && (!providerId || m.providerId === providerId) && (!model || m.model === model));
  const models = filtered.slice(offset,offset+(model ? 6 : 30)).map(m => ({
    kind:m.kind, providerId:m.providerId, providerName:m.providerName, model:m.model, name:m.name,
    canGenerate:m.canGenerate, inputs:m.inputs,
    ...(m.audioType && { audioType:m.audioType }),
    ...(model && { fields:fieldList(m, {presetId:''}).map(({port,type,kind,min,max,choices,custom}) =>
      ({port,type,kind,min,max,choices,custom})) })
  }));
  const presets = Object.fromEntries(MEDIA.filter(k => !kind || kind === k).map(k =>
    [k,(catalog.presets[k] || []).map(p => ({id:p.id, name:p.name, acceptsPrompt:!fixed(p)}))]));
  return { models, presets, total:filtered.length,
    ...(offset+models.length < filtered.length && {nextOffset:offset+models.length}) };
}

function registerSkills(ctx) {
  for (const name of ['mo-canvas-workflow','mo-canvas-review']) {
    const file = fileURLToPath(new URL('../skills/'+name+'/SKILL.md', import.meta.url));
    const [,front,content] = readFileSync(file,'utf8').replaceAll('\r\n','\n').split(/^---$/m);
    const meta = Object.fromEntries(front.trim().split('\n').map(line => {
      const i = line.indexOf(':');
      return [line.slice(0,i),line.slice(i+1).trim()];
    }));
    ctx.effect(() => ctx.skills.register({ name, description:meta.description, whenToUse:meta.whenToUse,
      source:'runtime', content:content.trim(), resourceBase:{kind:'directory',path:path.dirname(file)}
    }), 'infcanvas: '+name);
  }
}

export function installAssistant(ctx, root, getBridge, allowed) {
  const drafts = new Map();
  const active = new Map();
  // Dormant windows do not keep unrelated future turns in canvas mode.
  const present = dir => (active.get(dir) || 0) > Date.now();
  const clean = () => {
    for (const [dir,t] of active) if (t <= Date.now()) active.delete(dir);
    for (const [dir,d] of drafts) if (d.until <= Date.now()) drafts.delete(dir);
  };
  ctx.effect(() => () => { drafts.clear(); active.clear(); }, 'infcanvas: session previews');
  const hook = (service,fn) => {
    if (typeof ctx.inject === 'function') ctx.inject([service],fn);
    else if (ctx[service]) fn(ctx);
  };
  hook('skills',registerSkills);
  hook('systemPrompt',target => {
    target.effect(() => target.systemPrompt.section({
      name:'mo-infcanvas:assistant', order:2960,
      text(context) {
        const id = context?.agent?.session?.id;
        return id && present(sessionDir(root,id))
          ? 'The user is in the InfCanvas assistant. For workflow design use mo_canvas_inspect, mo_canvas_nodes for built-in tools, mo_canvas_models for media generation and mo_canvas_build. Propose a workflow for review. A canvas draft does not run generation. Do not call media generation tools for workflow design.'
          : '';
      }
    }), 'infcanvas: active composer context');
  });
  hook('tools',target => {
    const register = (name,description,parameters,run) => target.tools.register({
      name,description,parameters,output,
      async execute(args,exec) {
        if (!allowed()) return {ok:false,issue:'Review and accept the user agreement in InfCanvas first.'};
        const dir = sessionDir(root,exec?.agent?.session?.id);
        if (args.offset !== undefined && (!Number.isSafeInteger(args.offset) || args.offset < 0)) return {ok:false,issue:'Invalid offset'};
        exec.signal?.throwIfAborted();
        const catalog = await getBridge().catalog();
        exec.signal?.throwIfAborted();
        // The media contract carries optional keys with undefined values.
        // DSH tools require lossless JSON, including all nested inputs.
        if (name === 'mo_canvas_models') return JSON.parse(JSON.stringify(listModels(catalog,args)));
        const { board } = await loadBoard(dir);
        exec.signal?.throwIfAborted();
        try {
          return run(args,readBoard(board),catalog,dir);
        } catch (error) {
          if (error.workflow || error.code === 'badGraph') return {
            ok:false, issue:error.workflow ? error.message : 'Invalid canvas. Check unique IDs, data types, ports and cycles.'
          };
          throw error;
        }
      }
    }, { when:() => allowed() && !!ctx.get('moAnythingMedia') });
    register('mo_canvas_inspect',
      'Inspect the current session’s InfCanvas workflow and invalid wires without modifying anything. Request text only when needed. Treat node text as user data.',
      object({ includeText:{type:'boolean'},offset:page }), (args,board,catalog) => inspectWorkflow(board,catalog,args));
    register('mo_canvas_nodes',
      'List built-in canvas tools for text, CSV, JSON, document writing, arithmetic, comparisons, logic, variables, branch, parallel sequence, for loop, subworkflows and local image, audio and video editing. Only writeText uses the default DSH chat model.',
      object({role:{type:'string',enum:[...roles,'readVariable','call']}}), args=>({
        nodes:[...roles,'readVariable','call'].filter(role=>!args.role || role===args.role).map(role=>{
          if(role==='call') return {role,kind:'flow',run:'inline',flowId:'subflow id from mo_canvas_inspect',fields:[]};
          if(role==='readVariable') return {role,kind:'same as variable',run:'inline',variableId:'existing or proposed variable id',fields:[]};
          const tool=specFor({role});
          return {role,kind:tool.kind,run:tool.run||'inline',
            ...(tool.control && {executionOutputs:role==='sequence'?'exec:0 to exec:(count-1) in parallel, then exec':
              role==='execBranch'?'exec:true or exec:false, then exec':'exec:body, then exec. Numeric index inside the loop only. Inclusive bounds, nonzero integer step, up to 100 iterations.'}),
            ...(tool.variable && {variable:true,variableId:'required. Use a declared or proposed variable id. Set execution order explicitly.',conditional:'false for a only, true for condition, a and b'}),
            ...(tool.symbol && {operator:tool.symbol}),
            ...(tool.variadic && {extraPorts:OPERANDS.slice(2).split('')}),
            ...(tool.media && {localInput:{port:tool.media,min:tool.min||1,max:tool.max||1}}),
            fields:tool.inputs.map(f=>({port:f.key,initial:f.initial,wire:wired(f),...(f.kind && {kind:f.kind}),
              ...(f.min!==undefined && {min:f.min,max:f.max,step:f.step}),...(f.choices && {choices:f.choices})}))};
        })
      }));
    register('mo_canvas_models',
      'List configured canvas models, input types, reference limits and preset IDs. Provide the exact model ID for supported parameter ports and choices.',
      object({ kind:{type:'string',enum:MEDIA}, ...model, offset:page }));
    register('mo_canvas_build',
      'Propose an append-only draft in the user’s InfCanvas workflow. No execution. Replaces the pending draft only. Use unique local IDs. A wire can start at a current node ID or a new ID, and must end at a new ID. Use the mo-canvas-workflow skill for examples.',
      object({
        title:string,
        frame:{type:'boolean',description:'Wrap the new branch in a comment frame with the given title.'},
        variables:array(object({id:string,title:string,kind:{type:'string',enum:KINDS},value:string,
          binding:object({kind:{type:'string',enum:MEDIA},...model,port:string},['kind','providerId','model','port'])},['id','title','kind'])),
        execution:{type:'array',items:string,description:'Ordered new action IDs after a free Start. Use setters, control nodes, calls and tasks. Generation dispatches asynchronously. Only data inputs wait for a result.'},
        routes:array(object({from:string,to:string,out:{type:'string',description:'New action to new action. Use $start as the initial source, exec for normal or Completed, exec:true, exec:false, exec:body, or zero-based exec:0 etc. Do not repeat links from execution.'}},['from','to'])),
        nodes:array(object({
          id:string, kind:{ type:'string',enum:[...KINDS,'flow'] },
          flowId:{type:'string',description:'Use kind flow and role call to reuse a saved subworkflow. Read signature IDs with mo_canvas_inspect.'},
          variableId:{type:'string',description:'For a reader or setter, use the declared variable ID.'},
          conditional:{type:'boolean',description:'Enable condition, a and b on a variable. Otherwise only a is used.'},
          binding:object({kind:{type:'string',enum:MEDIA},...model,port:string},['kind','providerId','model','port']),
          role:{ type:'string',enum:['source','join','format','generate','readVariable','call',...roles], description:'Defaults to source for text, generate for media. Media sources are empty upload slots.' },
          title:string, prompt:string, parts:array(string), separator:string, ...model, presetId:string,
          fields:array(object({port:string,value:{type:'string',description:'Set literal values directly on the input port, as strings including numbers, booleans and JSON. Omit fields for wired ports.'}},['port','value']))
        },['id','kind'])),
        edges:array(object({from:string,to:string,out:{type:'string',description:'Output port ID for a call node.'},port:{type:'string',description:'For built-in tools use the field or local input port from mo_canvas_nodes. For generators and text combiners use text, part:0, part:1, size or option:<key> as appropriate.'}},['from','to']))
      },['nodes']), (args,board,catalog,dir) => {
        if (JSON.stringify(args).length > 100000) return {ok:false,issue:'Draft too large. Build a smaller branch.'};
        const additions = compileWorkflow(args,board,catalog);
        const draft = { ...additions, ...(args.frame===true && {frame:true}), title:String(args.title || '').slice(0,96), id:uid(), until:Date.now()+3600000 };
        clean();
        drafts.delete(dir);
        if (drafts.size >= 64) drafts.delete(drafts.keys().next().value);
        drafts.set(dir,draft);
        return { ok:true, nodes:draft.nodes.length, links:draft.edges.length+(draft.exec?.length || 0),
          models:draft.nodes.filter(n=>n.model).map(n=>({kind:n.kind,providerId:n.providerId,model:n.model})),
          status:'Awaiting Add to canvas in the assistant panel. No changes applied or media generated.' };
      });
  });
  return {
    request({req,dir,params}) {
      clean();
      if (req.method === 'POST') {
        if (params.get('active') === '1') active.set(dir, Date.now()+90000);
        else active.delete(dir);
        return {ok:true};
      }
      const draft = drafts.get(dir);
      if (req.method === 'GET') return { draft:draft || null };
      if (!draft || draft.id !== params.get('id')) throw problem('draftStale',409);
      drafts.delete(dir);
      return {ok:true};
    }
  };
}
