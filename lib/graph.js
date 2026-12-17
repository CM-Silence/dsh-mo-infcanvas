// Portable graph contract shared by the editor and its DSH host.
import { activeInput, conversionRole, evaluateTool, executes, parameters, specFor, toolInput, wired } from './tools.js';
import { canRead, isReader, isAccess, isSetter, isMedia, MAX_VARIABLES, nameKey, separateDeclarations } from './variables.js';
import { EXEC, execIssue, mainStart, readControl } from './control.js';
import { boundary, dependsOn, endpoint, expandGraph, flowError, flowMap, flowNode, isCall, MAX_FLOWS, MAX_PORTS,
  needsPlan, portFor, ports, replaceSheet, returnOf, scopeKey, sheet, sourceNode, startOf } from './flows.js';
import { configurationFor } from './results.js';
import { capabilitiesOf, modeFor, readRegion, supportsRegion, videoIssue } from './capabilities.js';
import { readFrames } from './frames.js';
import { combining, enumBinding, enumEntries, enumPatch, sameBinding, parseField, fieldList, toolValue, MAX_PARTS, parameter, partKey, portOf, primeValues, resolvedFields, textAt, textOutput, wireAt } from './fields.js';
export const MEDIA = ['image', 'audio', 'video'];
export const TYPES = ['text', ...MEDIA];
export const SCALARS = ['text','number','boolean','enum'];
export const KINDS = [...SCALARS,...MEDIA];
export const INPUTS = { image: ['text', 'image'], audio: ['text', 'audio'], video: ['text', 'image', 'video', 'audio'] };
export const MAX_NODES = 500;
export const MIN_ZOOM = .1;
export const MAX_ZOOM = 3;
export const MAX_PROMPT = 16000;
export const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
export const uid = () => globalThis.crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');
export const makeCall=(flowId,point)=>({id:uid(),kind:'flow',role:'call',flowId,...point,prompt:'',title:'',params:{},cache:[]});
export const emptyBoard = () => ({ version: 1, nodes: [], edges: [], frames: [], variables:[], exec:[], entry:mainStart(), view: { x: 0, y: 0, z: 1 } });
export const generating = node => node?.role === 'generate';
export const sockets = node => generating(node) ? INPUTS[node.kind] : [];
export const output = node => executes(node) ? (node.results?.[0]?.asset || node.results?.[0]?.text) : node.asset;
export const findModel = (catalog, node) => catalog.models.find(item =>
  item.kind === node.kind && item.providerId === node.providerId && item.model === node.model);
export const presetOf = (catalog, node) => catalog.presets[node.kind]?.find(p => p.id === node.presetId);
export const fixed = preset => !!preset && !preset.content.includes('{prompt}');
export const modelPatch = model => ({
  providerId: model?.providerId || '', model: model?.model || '', options: {}, size: '', aspect:'', tier:'', quality: '', imageMode: '', negative: ''
});
export function preferredModel(catalog, kind, accepts = () => true) {
  const models = catalog.models.filter(m => m.kind === kind && !m.unavailable && accepts(m));
  const active = catalog.active?.[kind];
  return models.find(m => m.providerId === active?.providerId && m.model === active.model)
    ?? models.find(m => m.providerId === active?.providerId) ?? models[0];
}

export function modelForLink(catalog, kind, source) {
  if (!source) return;
  if (source.kind==='enum') return catalog.models.find(m=>m.kind===kind &&
    fieldList(m,{}).some(f=>f.kind==='enum' && sameBinding(source.binding,enumBinding(m,f.port))));
  if(!TYPES.includes(source.kind)) return;
  return preferredModel(catalog, kind, m => !sourceIssue(source, m.inputs?.[source.kind]));
}

// Image presets on the Anything composer are personal to that composer.
export const initialPreset = (kind, model) => kind === 'image' ? '' : model?.presetId || '';

export function createNode(kind, role, position, catalog) {
  const base = { id: uid(), kind, role, ...position, title: '', prompt: '' };
  const spec = specFor(base);
  if (spec) {
    const node={...base,kind:spec.kind,params:parameters(spec),...(spec.run && {results:[]})};
    if(spec.variable) {
      node.conditional=kind==='enum';
      node.params.condition='true';
      node.title=role;
    }
    if(spec.kind==='enum') bindEnum(node,enumEntries(catalog)[0]);
    return node;
  }
  if (role === 'source') return { ...base, asset: '', url: '' };
  if (combining(base)) return { ...base, parts: ['', ''], separator: '\n', prompt: role === 'format' ? '{1} · {2}' : '' };
  const model = preferredModel(catalog, kind);
  return { ...base, ...modelPatch(model), presetId: initialPreset(kind, model), results: [] };
}

export function bindEnum(node,entry,initial) {
  const {binding,value}=enumPatch(entry,initial);
  node.binding=binding;
  if(isSetter(node)) {
    node.params.a=value;
    const next=entry?.field.choices?.find(item=>String(item)!==value);
    node.params.b=String(next ?? value);
  } else for (const f of specFor(node).inputs) if(f.kind==='enum') node.params[f.key]=value;
  return node;
}

// A port's type comes from the current target schema, never from a dragged wire.
export function portKind(node,port,index) {
  if(flowNode(node)) return portFor(node,'in',port,index?.flows)?.kind;
  const spec=specFor(node);
  if (spec) return spec.media===port ? port : spec.inputs.find(f=>f.key===port && wired(f))?.kind;
  if (combining(node)) return 'text';
  if (sockets(node).includes(port)) return port;
  return index.fields.get(node.id)?.find(f=>f.port===port)?.kind || wireAt(index,node.id,port)?.kind;
}
export function inputFor(node, kind, catalog, port = kind, index) {
  if(flowNode(node)) {
    const field=portFor(node,'in',port,index?.flows);
    return field?.kind===kind ? {max:1,local:true,allowUrl:true,binding:field.binding} : null;
  }
  const spec = specFor(node);
  if (spec) {
    const input=toolInput(spec,kind,port);
    return input && kind==='enum' ? { ...input,binding:node.binding } : input;
  }
  if (combining(node)) return kind === 'text' && node.parts.some((_,i) => partKey(i) === port) ? { max: 1 } : null;
  if (generating(node) && parameter(port)) {
    const fields=index?.fields.get(node.id) || fieldList(findModel(catalog,node),node);
    const field=fields.find(f=>f.port===port);
    if (!field || field.kind!==kind) return null;
    return kind==='enum' ? {max:1,binding:enumBinding(node,port)} : {max:1};
  }
  if (port!==kind || !sockets(node).includes(kind)) return null;
  if (kind === 'text' && fixed(presetOf(catalog, node))) return null;
  const input = findModel(catalog, node)?.inputs?.[kind] ?? null;
  // A region owns one local source. Its mask fills the second workflow slot
  // at call time and must never be replaced by an extra wire or remote URL.
  if (input && kind==='image' && node.region) return {...input,max:1,allowUrl:false};
  return input;
}

export function remoteKind(url) {
  if (/^asset:\/\/[\w.-]{1,256}$/.test(url)) return 'asset';
  if (/^mm_file:\/\/[\w.-]{1,256}$/.test(url)) return 'mm_file';
  if (/^runway:\/\/[\w/.-]{1,2048}$/.test(url)) return 'runway';
  try {
    const parsed = new URL(url);
    if (!parsed.username && !parsed.password && /^https?:$/.test(parsed.protocol)) return parsed.protocol.slice(0, -1);
  } catch { /* Invalid source. */ }
  return '';
}

export function sourceIssue(source, input) {
  if (!input) return 'unsupported';
  if (source.kind==='enum') return sameBinding(source.binding,input.binding) ? '' : 'wrongEnum';
  if (SCALARS.includes(source.kind)) return '';
  if (source.url) {
    if(input.allowUrl === false && input.local) return 'localOnly';
    const scheme = remoteKind(source.url.trim());
    if (scheme === 'asset' && input.acceptsAssetId || scheme === 'mm_file' && input.assetScheme === scheme
        || scheme === 'runway' && input.acceptsRunwayUri) return '';
    if (!['http', 'https'].includes(scheme) || input.allowUrl === false || input.httpsOnly && scheme !== 'https') return 'badUrl';
  } else if (executes(source) || output(source)) {
    if (!input.local) return 'urlOnly';
    const ext = output(source)?.split('.').pop();
    if (ext && input.formats && !input.formats.includes(ext)) return 'badReference';
  }
  return '';
}

// Wires are retained independent of the selected model. Recompute validity on every
// model/catalog/source change, so switching back can restore a whole branch.
// Keep visible wires and card positions in their own tab. Values, validation
// and task scheduling come from the same expanded graph used at execution.
function withControl(index,board) {
  index.exec=board.exec || [];
  if(board.entry && !board.nodes.some(n=>n.role==='start')) {
    index.nodes.set(board.entry.id,board.entry);
    index.incoming.set(board.entry.id,[]);
    index.outgoing.set(board.entry.id,[]);
  }
  return index;
}

export function inspect(board,catalog,session) {
  if(!needsPlan(board)) {
    const index=inspectFlat(board,catalog);
    index.flows=flowMap(board);
    return withControl(index,board);
  }
  const plan=expandGraph(board,session);
  const runtime=inspectFlat(plan.board,catalog,plan.topology);
  if(session) {
    // An implicit dependency may look clean on disk even when a prior
    // invocation used a different loop index, variable or generated input.
    const changed=plan.board.nodes.filter(n=>session.done?.has(n.id) || n.indexValue!==undefined ||
      plan.activeWrites.has(plan.reads.get(n.id)) || n.role==='literal' && n.id.includes('/$'));
    runtime.volatile=descendants(runtime.outgoing,changed.map(n=>n.id),e=>runtime.inactive.has(e.id));
  }
  const nodes=new Map(board.nodes.map(n=>[n.id,n]));
  const incoming=new Map(board.nodes.map(n=>[n.id,[]]));
  const outgoing=new Map(board.nodes.map(n=>[n.id,[]]));
  const {flows,outputs}=plan;
  // A definition may contain experiments not connected to Return. They remain
  // visible on its own tab but don't block or schedule a caller. Keep inactive
  // branches in the topology so they never become independent run-all sinks.
  const ancestors=active=>{
    const ids=new Set(outputs.values());
    for(const id of ids) for(const edge of runtime.incoming.get(id) || [])
      if(!active || !runtime.inactive.has(edge.id)) ids.add(edge.from);
    return ids;
  };
  plan.exposed=ancestors(false);
  const live=ancestors(true);
  const index={...runtime,nodes,incoming,outgoing,flows,plan,runtime,issues:new Map(),invalid:new Map(),pending:new Set(runtime.pending)};
  for(const [id,code] of runtime.issues) {
    const owner=plan.owners.get(id);
    const parent=nodes.get(owner);
    if(owner && (!isCall(parent) || live.has(id) || !ports(parent,'out',flows).length)) index.issues.set(owner,code);
  }
  for(const node of board.nodes) {
    for(const p of ports(node,'out',flows)) {
      const id=outputs.get(endpoint(node.id,p.id));
      if(runtime.pending.has(id)) index.pending.add(node.id);
      if(runtime.issues.has(id)) index.issues.set(node.id,runtime.issues.get(id));
    }
    if(node.role==='return' && node.ports.some(p=>!board.edges.some(e=>e.to===node.id && e.port===p.id)))
      index.issues.set(node.id,'missingOutput');
  }
  for(const e of board.edges) {
    incoming.get(e.to).push(e);
    outgoing.get(e.from).push(e);
    const source=e.out && outputs.get(endpoint(e.from,e.out));
    const problem=runtime.invalid.get(e.id) || (source && runtime.issues.get(source)) ||
      (flowNode(nodes.get(e.to)) && sourceIssue(sourceNode(index,e.from,e.out),inputFor(nodes.get(e.to),e.kind,catalog,e.port,index)));
    if(problem) index.invalid.set(e.id,problem);
  }
  return withControl(index,board);
}

function inspectFlat(board, catalog, topology) {
  const nodes = new Map(board.nodes.map(n => [n.id, n]));
  const incoming = new Map(board.nodes.map(n => [n.id, []]));
  const outgoing = new Map(board.nodes.map(n => [n.id, []]));
  const invalid = new Map();
  const issues = new Map();
  const index = { nodes, incoming, outgoing, invalid, issues, fields: new Map(), text: new Map(), fixed: new Set(),
    videoAudio:new Set(),
    enums:board.nodes.some(n=>n.kind==='enum') ? enumEntries(catalog) : [], tools: new Map(), pending: new Set(), inactive: new Set() };
  for (const edge of board.edges) {
    incoming.get(edge.to).push(edge);
    outgoing.get(edge.from).push(edge);
  }
  if(board.edges.length) primeValues(index,topology);
  for (const edge of board.edges) {
    const node=nodes.get(edge.to);
    const value=specFor(node)?.conditional ? toolValue(index,node).values.condition : undefined;
    if(!activeInput(node,portOf(edge),value)) index.inactive.add(edge.id);
  }
  // Keep old results visible when a model or preset changes, but never
  // silently feed a stale cached result into a new generation.
  const stale=[];
  for(const node of board.nodes) {
    const result=node.results?.[0];
    if(result?.config && (result.acceptedFor || result.config)!==configurationFor(catalog,node)) stale.push(node.id);
  }
  index.stale=descendants(outgoing,stale,edge=>index.inactive.has(edge.id));
  // Pending conditions also affect media assignments. An ordinary media
  // task remains a boundary, with its own result, even if its input changes.
  for (const n of board.nodes) {
    if (n.pendingValue || n.role==='forLoop' && n.indexValue===undefined || n.kind === 'text' && executes(n) && (n.dirty || index.stale.has(n.id) || !output(n))) index.pending.add(n.id);
  }
  for (const id of index.pending) {
    for (const e of outgoing.get(id)) {
      const target=nodes.get(e.to);
      if (!index.inactive.has(e.id) && (SCALARS.includes(target.kind) || isSetter(target))) index.pending.add(e.to);
    }
  }
  const waiting = (id,port) => index.pending.has(wireAt(index,id,port)?.from);
  for (const node of board.nodes) {
    const spec=specFor(node);
    if(node.flowIssue) { issues.set(node.id,node.flowIssue); continue; }
    if(spec) {
      const data=toolValue(index,node);
      const edges=incoming.get(node.id);
      let count=0;
      let issue='';
      if(spec.auto && !edges.length) issue='emptySource';
      if(node.kind==='enum' && !index.pending.has(node.id)) {
        const field=index.enums.find(entry=>sameBinding(entry.binding,node.binding))?.field;
        if(!field) issue='missingEnum';
        else if(parseField(field,data.text)===undefined) issue='badOption';
      }
      for(const e of edges) {
        const port=portOf(e);
        const rule=inputFor(node,e.kind,catalog,port,index);
        const problem=sourceIssue(nodes.get(e.from),rule) ||
          (spec.media && MEDIA.includes(e.kind) && ++count>rule.max ? 'badCount' :
           data.invalid.includes(port) && !waiting(node.id,port) ? 'badOption' : '');
        if(problem) { invalid.set(e.id,problem); if(!index.inactive.has(e.id)) issue ||= problem; }
      }
      if(spec.media && count<(spec.min || 1)) issue ||= spec.min===2 ? 'twoImages' : 'localOnly';
      if(spec.run==='llm' && catalog.ai===false) issue ||= 'noAI';
      if(data.error && (data.invalid.length ? data.invalid.some(p=>!waiting(node.id,p)) :
        !edges.some(e=>index.pending.has(e.from)))) issue ||= data.error;
      if(issue) issues.set(node.id,issue);
      continue;
    }
    if (combining(node)) {
      for(const e of incoming.get(node.id)) if(e.kind!=='text') {
        invalid.set(e.id,'wrongType'); issues.set(node.id,'wrongType');
      }
      if (textOutput(index,node.id).length > MAX_PROMPT) issues.set(node.id,'tooLarge');
      continue;
    }
    if (!generating(node)) continue;
    const model = findModel(catalog, node);
    if (fixed(presetOf(catalog,node))) index.fixed.add(node.id);
    index.fields.set(node.id, fieldList(model,node));
    const edges = incoming.get(node.id);
    if (node.kind==='video' && (model?.inputs?.audio || edges.some(edge=>edge.kind==='audio'))) index.videoAudio.add(node.id);
    const counts = {};
    let issue = '';
    if (!model?.inputs || model.unavailable) issue = 'modelMissing';
    else if (node.presetId && !presetOf(catalog, node)) issue = 'presetMissing';
    for (const edge of edges) {
      const port = portOf(edge);
      const input = inputFor(node, edge.kind, catalog, port, index);
      const count = counts[port] = (counts[port] || 0) + 1;
      const problem = sourceIssue(nodes.get(edge.from), input) || (count > input.max ? 'badCount' : '');
      if (problem) {
        invalid.set(edge.id, problem);
        issue ||= problem;
      }
    }
    const fields = resolvedFields(node,index);
    for (const port of fields.errors || []) {
      if (waiting(node.id,port)) continue;
      const wire = wireAt(index,node.id,port);
      if (wire && !invalid.has(wire.id)) invalid.set(wire.id,'badOption');
      issue ||= 'badOption';
    }
    const images = counts.image || 0;
    const imageInput = model?.inputs?.image;
    const video = model?.inputs?.video;
    const modePending=waiting(node.id,'imageMode');
    const mode=modeFor(model,fields,images,counts.video,counts.audio);
    if (node.region) {
      const source=nodes.get(edges.find(e=>e.kind==='image')?.from);
      if (!supportsRegion(model,node.region.mode,node.region.format)) issue ||= 'canvasModeChanged';
      else if (images!==1 || !source || source.dirty || index.stale.has(source.id)
        || output(source)!==node.region.source) issue ||= 'regionSourceChanged';
    }
    if (capabilitiesOf(model) && !modePending && node.kind==='video') {
      if (node.imageMode && !imageInput?.modes) issue ||= 'badMode';
      if (!images && mode) issue ||= 'referenceRequired';
      issue ||= videoIssue(model,mode,fields,counts.video||0,port=>waiting(node.id,port),images,counts.audio);
    }
    let imageProblem = '';
    if (images && imageInput) {
      const { modes, exact } = imageInput;
      if (exact && images + (node.region ? 1 : 0) !== exact) issue ||= 'badCount';
      if (modes && !modePending) {
        if (!modes[mode] || counts.video && !video?.imageModes?.includes(mode)
          || counts.audio && mode!=='reference') imageProblem = 'badMode';
        else if (images > modes[mode]) imageProblem = 'badCount';
        else if (mode !== 'reference' && images < modes[mode]) issue ||= 'badCount';
      }
    }
    if (counts.video && video?.requiredImages && images !== video.requiredImages) {
      if (images < video.requiredImages) issue ||= 'badCount';
      else imageProblem = 'badCount';
    }
    if (imageProblem) {
      for (const edge of edges) {
        if (MEDIA.includes(edge.kind)) invalid.set(edge.id, invalid.get(edge.id) || imageProblem);
      }
      issue ||= imageProblem;
    }
    if (!issue && !model?.canGenerate && !images && !counts.audio && !counts.video) issue = 'referenceRequired';
    if (issue) issues.set(node.id, issue);
  }
  // Broken reads and missing return values must not turn into silent defaults.
  for(const node of board.nodes) if(node.flowIssue) {
    const issue=issues.get(node.id);
    if(!issue) continue;
    issues.set(node.id,issue);
    for(const edge of outgoing.get(node.id)) {
      invalid.set(edge.id,issue);
      if(!index.inactive.has(edge.id)) issues.set(edge.to,issue);
    }
  }
  return index;
}

export function descendants(outgoing, ids, skip = () => false) {
  const seen = new Set(ids);
  for (const id of seen) for (const edge of outgoing.get(id) || []) if(!skip(edge)) seen.add(edge.to);
  return seen;
}

// Implicit conversions are real, serializable nodes. Reject unparseable
// text at drag time and revalidate the conversion if its input later changes.
export function conversionFor(index,from,to,kind,out) {
  const source=sourceNode(index,from,out), target=index.nodes.get(to);
  if(!source || !target || specFor(target)?.auto) return;
  const role=conversionRole(source.kind,kind);
  if(!role) return;
  if(source.kind==='text' && !index.pending.has(from)) {
    const probe={role,params:{text:textOutput(index,from,out)}};
    if(evaluateTool(probe,(_,value)=>value).error) return;
  }
  return role;
}
export function connectionIssue(index, catalog, from, to, kind, port = kind, convert=false, out) {
  if(kind===EXEC) return execIssue(index.nodes,index.exec,from,to,out);
  const source = sourceNode(index,from,out);
  const target = index.nodes.get(to);
  if (!source || !target || source.kind !== kind && !(convert && conversionFor(index,from,to,kind,out))) return 'wrongType';
  const wanted=portKind(target,port,index);
  if(wanted && wanted!==kind) return 'wrongType';
  const input = inputFor(target, kind, catalog, port, index);
  const problem = sourceIssue(source, input);
  if (problem) return problem;
  const siblings = index.incoming.get(to).filter(e => portOf(e) === port);
  if (siblings.some(e => e.from === from && e.out===out)) return 'duplicateLink';
  if (siblings.length >= input.max) return 'badCount';
  if (descendants(index.outgoing, [to]).has(from)) return 'cycle';
  return '';
}

export function requestFor(node, index) {
  if(index.runtime) return requestFor(node,index.runtime);
  if (node.role==='writeText') {
    const {text,instruction}=toolValue(index,node).values;
    return {kind:'text',prompt:text,instruction};
  }
  const references = [];
  for (const edge of index.incoming.get(node.id)) {
    const source = index.nodes.get(edge.from);
    if (MEDIA.includes(edge.kind)) references.push({ kind: edge.kind, asset: output(source) || '', url: source.url?.trim() || '' });
  }
  const { kind, providerId, model, presetId } = node;
  const fields = resolvedFields(node,index);
  return { kind, providerId, model, presetId, ...fields,
    ...(node.region && {region:node.region}),
    imageMode: references.some(r => r.kind === 'image') ? fields.imageMode : '',
    prompt: index.fixed.has(node.id) ? '' : textAt(index,node.id,'text',node.prompt), references };
}

export function planRun(board, catalog, targets, session) {
  const index = inspect(board,catalog,session);
  return planData(index.runtime || index,catalog,expandTargets(index,targets));
}

export function expandTargets(index,targets) {
  if(index.plan) {
    const expanded=[];
    for(const id of targets) {
      const node=index.nodes.get(id);
      if(isCall(node)) {
        const results=ports(node,'out',index.flows);
        if(results.length) for(const port of results) expanded.push(index.plan.outputs.get(endpoint(id,port.id)));
        else for(const [item,owner] of index.plan.owners) if(owner===id && executes(index.runtime.nodes.get(item))) expanded.push(item);
      } else if(node?.role==='return') {
        if(index.issues.has(id)) throw Object.assign(new Error('missingOutput'),{code:'missingOutput',node:id});
        for(const edge of index.incoming.get(id)) expanded.push(edge.out?index.plan.outputs.get(endpoint(edge.from,edge.out)):edge.from);
      } else expanded.push(id);
    }
    return expanded;
  }
  return targets;
}

export function planData(index,catalog,targets,done=new Set(),controlled) {
  const requested = new Set(targets);
  const seen = new Set();
  const order = [];
  function visit(id) {
    if (seen.has(id) || done.has(id)) return;
    seen.add(id);
    const node = index.nodes.get(id);
    function fail(code) { throw Object.assign(new Error(code), { code, node: id }); }
    if (!node) fail('badGraph');
    // A cached result cannot satisfy a dependency scheduled later on the
    // execution wire. The previous run may have used very different inputs.
    if(node.role==='forLoop' && !requested.has(id) && node.indexValue===undefined) fail('loopIndexUnavailable');
    if(controlled?.has(id) && !requested.has(id)) fail('assignmentOrder');
    if (index.issues.has(id)) fail(index.issues.get(id));
    if(node.role==='literal') return;
    const spec=specFor(node);
    const condition=spec?.conditional && wireAt(index,id,'condition');
    const deciding=condition && index.pending.has(condition.from);
    if(isSetter(node)) {
      if(!requested.has(id)) fail('assignmentOrder');
      if(isMedia(node.kind)) {
        const keys=deciding?['a','b']:[toolValue(index,node).values.condition==='false'?'b':'a'];
        if(keys.some(port=>!wireAt(index,id,port))) fail('emptySource');
      }
    }
    const reusable=!requested.has(id) && output(node) && !node.dirty && !index.stale?.has(id) && !(controlled && index.volatile?.has(id));
    if (spec || combining(node)) {
      if (spec?.run && reusable) return;
      if (!spec?.control && !spec?.run && !isSetter(node) && !index.pending.has(id) && !textOutput(index,id).trim()) fail('emptySource');
      if (node.role==='writeText' && !index.incoming.get(id).length &&
        !node.params.text.trim() && !node.params.instruction.trim()) fail('emptyPrompt');
      if(deciding) {
        // A pending selector can choose between literals, ready values and
        // already dispatched tasks. Never guess a branch and bill a new job
        // for it. Conditional task creation belongs on an execution Branch.
        visit(condition.from);
        const before=order.length;
        for(const edge of index.incoming.get(id)) if(edge!==condition) visit(edge.from);
        if(order.length!==before) fail('pendingCondition');
      } else for(const edge of index.incoming.get(id)) if(!index.inactive.has(edge.id)) visit(edge.from);
      if(spec?.run) order.push(id);
      return;
    }
    if (!generating(node)) {
      if (node.kind === 'text' ? !node.prompt.trim() : !node.asset && !node.url.trim()) fail('emptySource');
      return;
    }
    if (reusable) return;
    const prompt = requestFor(node, index).prompt;
    if (!prompt.trim() && !fixed(presetOf(catalog, node)) && !index.pending.has(wireAt(index,id,'text')?.from)) fail('emptyPrompt');
    if (prompt.length > MAX_PROMPT) fail('tooLarge');
    for (const edge of index.incoming.get(id)) visit(edge.from);
    order.push(id);
  }
  for (const id of requested) visit(id);
  return order;
}

function assert(ok) {
  if (!ok) throw Object.assign(new Error('badGraph'), { code: 'badGraph', status: 400 });
}
const bounded = (value, limit) => typeof value === 'string' && value.length <= limit;
const identifier = value => bounded(value, 100) && /^[\w-]+$/.test(value);
const coordinate = n => Number.isFinite(n) && Math.abs(n) < 1e8;

function readBinding(b) {
  assert(b===null || b && MEDIA.includes(b.kind) && bounded(b.providerId,512) && bounded(b.model,512)
    && bounded(b.port,530) && parameter(b.port));
  return b && enumBinding(b,b.port);
}
function readPorts(list) {
  assert(Array.isArray(list) && list.length<=MAX_PORTS);
  const ids=new Set(),names=new Set();
  return list.map(p=>{
    assert(p && identifier(p.id) && p.id.startsWith('p_') && !ids.has(p.id) && KINDS.includes(p.kind)
      && bounded(p.name,80) && p.name.trim() && !names.has(nameKey(p.name)) && bounded(p.value,MAX_PROMPT));
    ids.add(p.id);
    names.add(nameKey(p.name));
    const {id,name,kind,value}=p;
    assert(kind!=='boolean' || value==='true' || value==='false');
    const binding=kind==='enum' && readBinding(p.binding);
    assert(kind!=='enum' || binding);
    return {id,name,kind,value,...(binding && {binding})};
  });
}

function readDeclarations(list) {
  assert(Array.isArray(list) && list.length<=MAX_VARIABLES);
  const names=new Set(),ids=new Set();
  return list.map(v=>{
    assert(v && identifier(v.id) && !ids.has(v.id) && KINDS.includes(v.kind) &&
      bounded(v.title,120) && v.title.trim() && !names.has(nameKey(v.title)));
    ids.add(v.id);names.add(nameKey(v.title));
    const {id,kind,value}=v;
    const declaration={id,kind,title:v.title.trim()};
    if(kind==='enum') {
      declaration.binding=readBinding(v.binding);
      assert(declaration.binding);
    }
    if(value===undefined) return declaration;
    if(isMedia(kind)) {
      assert(value && bounded(value.asset,140) && bounded(value.url,8192) &&
        !!value.url!==!!value.asset && bounded(value.name || '',120));
      assert(!value.url || remoteKind(value.url));
      declaration.value={asset:value.asset,url:value.url,name:value.name || ''};
    } else {
      assert(bounded(value,MAX_PROMPT));
      if(kind==='number') assert(value.trim() && Number.isFinite(Number(value)));
      if(kind==='boolean') assert(value==='true' || value==='false');
      if(kind==='enum') assert(value.trim());
      declaration.value=value;
    }
    return declaration;
  });
}

function checkAccess(layer,globals) {
  const variables=new Map(layer.variables.map(v=>[v.id,v]));
  for(const n of layer.nodes) if(isAccess(n)) {
    const v=n.variableId.startsWith('@') ? globals?.get(n.variableId.slice(1)) : variables.get(n.variableId);
    // Keep dangling references explicit. Never resolve a removed declaration by name.
    if(v) {
      assert(canRead(v,n));
      n.title=v.title;
    }
  }
}

export function readResult(kind,r) {
  assert(r && Number.isSafeInteger(r.time) && bounded(r.model,512));
  const meta={time:r.time,model:r.model};
  if(r.rid!==undefined) {
    assert(identifier(r.rid) && Number.isSafeInteger(r.issued) && r.issued>=0);
    Object.assign(meta,{rid:r.rid,issued:r.issued});
    for(const key of ['config','acceptedFor']) if(r[key]!==undefined) {
      assert(typeof r[key]==='string' && /^(?:[a-f0-9]{32}){1,2}$/.test(r[key]));
      meta[key]=r[key];
    }
  }
  if (kind==='text') {
    assert(bounded(r.text,MAX_PROMPT));
    return {text:r.text,...meta};
  }
  assert(bounded(r.asset,140));
  return {asset:r.asset,...meta};
}

export function readBoard(raw) {
  // An editor sheet carries a private symbol, never accepted from JSON.
  if(raw?.[scopeKey]) {
    const doc=readBoard(replaceSheet(raw[scopeKey],raw.id,raw));
    return sheet(doc,raw.id);
  }
  const list=raw?.flows ?? [];
  assert(Array.isArray(list) && list.length<=MAX_FLOWS);
  const flows=new Map(),names=new Set();
  for(const f of list) {
    assert(f && identifier(f.id) && !flows.has(f.id) && bounded(f.title,120) && f.title.trim()
      && !names.has(nameKey(f.title)) && Array.isArray(f.nodes) && f.nodes.length<=MAX_NODES);
    const terminals=f.nodes.filter(boundary);
    assert(terminals.length===2 && startOf(f) && returnOf(f));
    flows.set(f.id,{nodes:terminals.map(n=>({role:n.role,ports:readPorts(n.ports)}))});
    names.add(nameKey(f.title));
  }
  // All interfaces must be known before a call to a later definition is read.
  const project=readLayer(raw,flows,false);
  checkAccess(project);
  if(!list.length) return project;
  project.flows=list.map(f=>({...readLayer(f,flows,true),id:f.id,title:f.title}));
  const all=flowMap(project);
  const globals=new Map(project.variables.map(n=>[n.id,n]));
  for(const f of project.flows) {
    checkAccess(f,globals);
    for(const n of f.nodes) {
      if(isCall(n) && dependsOn(all,n.flowId,f.id)) flowError('recursiveFlow');
    }
    expandGraph(sheet(project,f.id));
  }
  if(needsPlan(project)) expandGraph(project);
  return project;
}

function readLayer(raw,flows,local) {
  assert(raw?.version === 1 && Array.isArray(raw.nodes) && raw.nodes.length <= MAX_NODES
    && Array.isArray(raw.edges) && raw.edges.length <= 3000);
  const { view } = raw;
  assert(view && coordinate(view.x) && coordinate(view.y) && Number.isFinite(view.z) && view.z >= MIN_ZOOM && view.z <= MAX_ZOOM);
  const map = new Map();
  raw=separateDeclarations(raw);
  const variables=readDeclarations(raw.variables ?? []);
  function resultsOf(node) {
    assert(Array.isArray(node.results) && node.results.length <= 12);
    return node.results.map(r=>readResult(node.kind,r));
  }
  const nodes = raw.nodes.map(node => {
    if(flowNode(node)) {
      const {id,role,kind,x,y,title,flowId}=node;
      assert(identifier(id) && !map.has(id) && kind==='flow' && coordinate(x) && coordinate(y) && bounded(title,120));
      const base={id,kind,role,x,y,title,prompt:''};
      map.set(id,base);
      if(boundary(node)) {
        assert(local);
        return Object.assign(base,{ports:readPorts(node.ports)});
      }
      assert(flows.has(flowId) && node.params && typeof node.params==='object' && !Array.isArray(node.params));
      const params={};
      for(const port of startOf(flows.get(flowId)).ports) {
        if(!Object.hasOwn(node.params,port.id)) continue;
        const v=node.params[port.id];
        assert(bounded(v,MAX_PROMPT) && (port.kind!=='boolean' || v==='true' || v==='false'));
        params[port.id]=v;
      }
      const saved=node.cache ?? [];
      assert(Array.isArray(saved) && saved.length<=2000);
      const cache=saved.map(entry=>{
        assert(entry && bounded(entry.key,1800) && entry.key.split('/').every(identifier) && TYPES.includes(entry.kind));
        return {key:entry.key,kind:entry.kind,results:resultsOf(entry),dirty:!!entry.dirty};
      });
      return Object.assign(base,{flowId,params,cache});
    }
    const spec=specFor(node);
    assert(node && typeof node.role==='string' && identifier(node.id) && !map.has(node.id) && (KINDS.includes(node.kind) || spec?.control)
      && (node.role === 'source' && TYPES.includes(node.kind) || generating(node) && MEDIA.includes(node.kind) || combining(node) && node.kind === 'text' || spec && spec.kind===node.kind)
      && coordinate(node.x) && coordinate(node.y) && bounded(node.title, 120) && bounded(node.prompt, MAX_PROMPT));
    const { id, kind, role, x, y, title, prompt } = node;
    const base = { id, kind, role, x, y, title, prompt };
    map.set(id, base);
    if(spec) {
      assert(node.params && typeof node.params==='object' && !Array.isArray(node.params));
      if(spec.symbol) {
        assert(Object.keys(node.params).length===spec.inputs.length && spec.inputs.every(f=>Object.hasOwn(node.params,f.key)));
      }
      if(spec.variable || spec.reader) {
        const key=node.variableId;
        assert(identifier(key) || local && typeof key==='string' && key.startsWith('@') && identifier(key.slice(1)));
        base.variableId=key;
        if(spec.variable) {
          assert(typeof node.conditional==='boolean');
          base.conditional=node.conditional;
        }
      }
      // Switching to a direct value keeps the saved second branch and condition.
      const full=spec.variable ? specFor({role}) : spec;
      const params=parameters(full);
      for(const f of full.inputs) {
        const v=node.params[f.key] ?? params[f.key];
        assert(bounded(v,MAX_PROMPT) && (!f.choices || f.choices.includes(v)));
        params[f.key]=v;
      }
      if(kind==='enum') base.binding=readBinding(node.binding);
      return Object.assign(base,{params,...(spec.run && {dirty:!!node.dirty,results:resultsOf(node)})});
    }
    if (combining(node)) {
      assert(Array.isArray(node.parts) && node.parts.length >= 2 && node.parts.length <= MAX_PARTS
        && node.parts.every(v => bounded(v,MAX_PROMPT)) && bounded(node.separator,256));
      return Object.assign(base, { parts: node.parts, separator: node.separator });
    }
    if (!generating(node)) {
      assert(bounded(node.url, 8192) && bounded(node.asset, 140) && !(node.url && node.asset));
      return { ...base, url: node.url, asset: node.asset };
    }
    const { model, providerId, presetId, options, size, aspect = '', tier = '', quality, imageMode, negative = '', expanded, dirty } = node;
    assert(bounded(negative,MAX_PROMPT));
    assert([model, providerId, presetId, size, aspect, tier, quality, imageMode].every(v => bounded(v, 512))
      && options && typeof options === 'object' && !Array.isArray(options)
      && Object.entries(options).every(([k,v]) => k.length <= 512 && !['__proto__','prototype','constructor'].includes(k)
        && (bounded(v, MAX_PROMPT) || Number.isFinite(v) || typeof v === 'boolean')));
    const region = readRegion(node.region);
    if (node.region != null) assert(kind==='image' && region);
    return { ...base, model, providerId, presetId, options, size, aspect, tier, quality, imageMode, negative,
      ...(region && {region}),
      expanded: !!expanded, dirty: !!dirty, results:resultsOf(node) };
  });
  const ids = new Set();
  const pairs = new Set();
  const outgoing = new Map(nodes.map(n => [n.id, []]));
  const indegree = new Map(nodes.map(n => [n.id, 0]));
  const edges = raw.edges.map(e => {
    assert(e && identifier(e.id) && !ids.has(e.id) && map.has(e.from) && map.has(e.to)
      && KINDS.includes(e.kind) && bounded(portOf(e),530));
    const source=map.get(e.from);
    const origin=flowNode(source) ? portFor(source,'out',e.out,flows) : !e.out && source;
    assert(origin && origin.kind===e.kind);
    const target = map.get(e.to), port = portOf(e);
    const tool=specFor(target);
    const scalar=SCALARS.includes(e.kind);
    // Static inputs must match exactly. Model inputs are revalidated against
    // the current catalog by inspect() after a model or schema change.
    const field=portFor(target,'in',port,flows);
    assert(flowNode(target) ? field && field.kind===e.kind && (e.kind!=='enum' || sameBinding(origin.binding,field.binding))
      : isReader(target) ? false
      : tool ? toolInput(tool,e.kind,port)
      : combining(target) ? e.kind==='text' && target.parts.some((_,i)=>port===partKey(i))
      : generating(target) && (scalar ? port==='text' || parameter(port) : sockets(target).includes(e.kind) && port===e.kind));
    const single=scalar || flowNode(target);
    const pair = JSON.stringify([single ? null : e.from, single ? null : e.out, e.to, port]);
    assert(!pairs.has(pair));
    pairs.add(pair);
    ids.add(e.id);
    outgoing.get(e.from).push(e.to);
    indegree.set(e.to, indegree.get(e.to) + 1);
    return { id: e.id, from: e.from, to: e.to, kind: e.kind, port, ...(e.out && {out:e.out}) };
  });
  const ready = nodes.filter(n => !indegree.get(n.id)).map(n => n.id);
  for (const id of ready) for (const next of outgoing.get(id)) {
    indegree.set(next, indegree.get(next) - 1);
    if (!indegree.get(next)) ready.push(next);
  }
  assert(ready.length === nodes.length);
  const frames=readFrames(raw.frames,assert,map);
  const control=readControl(raw,local,map,ids,identifier,coordinate,assert);
  return { version: 1, nodes, edges, frames, variables, ...control, view: { x: view.x, y: view.y, z: view.z } };
}
