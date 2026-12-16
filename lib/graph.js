// Portable graph contract shared by the editor and its DSH host.
import { activeInput, conversionRole, evaluateTool, executes, parameters, specFor, toolInput, wired } from './tools.js';
import { readFrames } from './frames.js';
import { combining, enumBinding, enumEntries, enumPatch, sameBinding, parseField, fieldList, toolValue, MAX_PARTS, parameter, partKey, portOf, resolvedFields, textAt, textOutput, wireAt } from './fields.js';
export const MEDIA = ['image', 'audio', 'video'];
export const TYPES = ['text', ...MEDIA];
export const SCALARS = ['text','number','boolean','enum'];
export const KINDS = [...SCALARS,...MEDIA];
export const INPUTS = { image: ['text', 'image'], audio: ['text', 'audio'], video: ['text', 'image', 'video'] };
export const MAX_NODES = 500;
export const MIN_ZOOM = .1;
export const MAX_ZOOM = 3;
export const MAX_PROMPT = 16000;
export const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
export const uid = () => globalThis.crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');
export const emptyBoard = () => ({ version: 1, nodes: [], edges: [], frames: [], view: { x: 0, y: 0, z: 1 } });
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
  return preferredModel(catalog, kind, m => !sourceIssue(source, m.inputs[source.kind]));
}

// Image presets on the Anything composer are personal to that composer.
export const initialPreset = (kind, model) => kind === 'image' ? '' : model?.presetId || '';

export function createNode(kind, role, position, catalog) {
  const base = { id: uid(), kind, role, ...position, title: '', prompt: '' };
  const spec = specFor(base);
  if (spec) {
    const node={...base,kind:spec.kind,params:parameters(spec),...(spec.run && {results:[]})};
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
  for (const f of specFor(node).inputs) if(f.kind==='enum') node.params[f.key]=value;
  return node;
}

// A port's type comes from the current target schema, never from a dragged wire.
export function portKind(node,port,index) {
  const spec=specFor(node);
  if (spec) return spec.media===port ? port : spec.inputs.find(f=>f.key===port && wired(f))?.kind;
  if (combining(node)) return 'text';
  if (sockets(node).includes(port)) return port;
  return index.fields.get(node.id)?.find(f=>f.port===port)?.kind || wireAt(index,node.id,port)?.kind;
}
export function inputFor(node, kind, catalog, port = kind, index) {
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
  return findModel(catalog, node)?.inputs[kind] ?? null;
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
export function inspect(board, catalog) {
  const nodes = new Map(board.nodes.map(n => [n.id, n]));
  const incoming = new Map(board.nodes.map(n => [n.id, []]));
  const outgoing = new Map(board.nodes.map(n => [n.id, []]));
  const invalid = new Map();
  const issues = new Map();
  const index = { nodes, incoming, outgoing, invalid, issues, fields: new Map(), text: new Map(), fixed: new Set(),
    enums:board.nodes.some(n=>n.kind==='enum') ? enumEntries(catalog) : [], tools: new Map(), pending: new Set(), inactive: new Set() };
  for (const edge of board.edges) {
    incoming.get(edge.to).push(edge);
    outgoing.get(edge.from).push(edge);
  }
  for (const edge of board.edges) {
    const node=nodes.get(edge.to);
    const value=specFor(node)?.conditional ? toolValue(index,node).values.condition : undefined;
    if(!activeInput(node,portOf(edge),value)) index.inactive.add(edge.id);
  }
  // Values supplied by a not-yet-run text task are checked once it finishes.
  // Propagate only through live text connections, never past a media output.
  for (const n of board.nodes) {
    if (n.kind === 'text' && executes(n) && (n.dirty || !output(n))) index.pending.add(n.id);
  }
  for (const id of index.pending) {
    for (const e of outgoing.get(id)) {
      if (!index.inactive.has(e.id) && SCALARS.includes(nodes.get(e.to).kind)) index.pending.add(e.to);
    }
  }
  const waiting = (id,port) => index.pending.has(wireAt(index,id,port)?.from);
  for (const node of board.nodes) {
    const spec=specFor(node);
    if(spec) {
      const data=toolValue(index,node);
      const edges=incoming.get(node.id);
      let count=0;
      let issue='';
      if(spec.auto && !edges.length) issue='emptySource';
      if(node.kind==='enum') {
        const field=index.enums.find(entry=>sameBinding(entry.binding,node.binding))?.field;
        if(!field) issue='missingEnum';
        else if(parseField(field,data.text)===undefined) issue='badOption';
      }
      if(spec.conditional && waiting(node.id,'condition')) issue='pendingCondition';
      for(const e of edges) {
        const port=portOf(e);
        const rule=inputFor(node,e.kind,catalog,port,index);
        const problem=sourceIssue(nodes.get(e.from),rule) ||
          (MEDIA.includes(e.kind) && ++count>rule.max ? 'badCount' :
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
    const counts = {};
    let issue = '';
    if (!model || model.unavailable) issue = 'modelMissing';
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
    const imageInput = model?.inputs.image;
    const video = model?.inputs.video;
    let imageProblem = '';
    if (images && imageInput) {
      const { modes, exact } = imageInput;
      if (exact && images !== exact) issue ||= 'badCount';
      if (modes) {
        const mode = fields.imageMode || (counts.video && modes.reference && video?.imageModes?.includes('reference')
          ? 'reference' : images === 1 ? 'first_frame' : modes.reference ? 'reference' : 'first_last_frames');
        if (!modes[mode] || counts.video && !video?.imageModes?.includes(mode)) imageProblem = 'badMode';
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
        if (edge.kind === 'image' || edge.kind === 'video') invalid.set(edge.id, invalid.get(edge.id) || imageProblem);
      }
      issue ||= imageProblem;
    }
    if (!issue && !model?.canGenerate && !images && !counts.audio && !counts.video) issue = 'referenceRequired';
    if (issue) issues.set(node.id, issue);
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
export function conversionFor(index,from,to,kind) {
  const source=index.nodes.get(from), target=index.nodes.get(to);
  if(!source || !target || specFor(target)?.auto) return;
  const role=conversionRole(source.kind,kind);
  if(!role) return;
  if(source.kind==='text' && !index.pending.has(from)) {
    const probe={role,params:{text:textOutput(index,from)}};
    if(evaluateTool(probe,(_,value)=>value).error) return;
  }
  return role;
}
export function connectionIssue(index, catalog, from, to, kind, port = kind, convert=false) {
  const source = index.nodes.get(from);
  const target = index.nodes.get(to);
  if (!source || !target || source.kind !== kind && !(convert && conversionFor(index,from,to,kind))) return 'wrongType';
  const wanted=portKind(target,port,index);
  if(wanted && wanted!==kind) return 'wrongType';
  const input = inputFor(target, kind, catalog, port, index);
  const problem = sourceIssue(source, input);
  if (problem) return problem;
  const siblings = index.incoming.get(to).filter(e => portOf(e) === port);
  if (siblings.some(e => e.from === from)) return 'duplicateLink';
  if (siblings.length >= input.max) return 'badCount';
  if (descendants(index.outgoing, [to]).has(from)) return 'cycle';
  return '';
}

export function requestFor(node, index) {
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
    imageMode: references.some(r => r.kind === 'image') ? fields.imageMode : '',
    prompt: index.fixed.has(node.id) ? '' : textAt(index,node.id,'text',node.prompt), references };
}

export function planRun(board, catalog, targets) {
  const index = inspect(board, catalog);
  const requested = new Set(targets);
  const seen = new Set();
  const order = [];
  function visit(id) {
    if (seen.has(id)) return;
    seen.add(id);
    const node = index.nodes.get(id);
    function fail(code) { throw Object.assign(new Error(code), { code, node: id }); }
    if (!node) fail('badGraph');
    if (index.issues.has(id)) fail(index.issues.get(id));
    const spec=specFor(node);
    if (spec || combining(node)) {
      if (spec?.run && !requested.has(id) && output(node) && !node.dirty) return;
      if (!spec?.run && !index.pending.has(id) && !textOutput(index,id).trim()) fail('emptySource');
      if (node.role==='writeText' && !index.incoming.get(id).length &&
        !node.params.text.trim() && !node.params.instruction.trim()) fail('emptyPrompt');
      for(const edge of index.incoming.get(id)) if(!index.inactive.has(edge.id)) visit(edge.from);
      if(spec?.run) order.push(id);
      return;
    }
    if (!generating(node)) {
      if (node.kind === 'text' ? !node.prompt.trim() : !node.asset && !node.url.trim()) fail('emptySource');
      return;
    }
    if (!requested.has(id) && output(node) && !node.dirty) return;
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

export function readBoard(raw) {
  assert(raw?.version === 1 && Array.isArray(raw.nodes) && raw.nodes.length <= MAX_NODES
    && Array.isArray(raw.edges) && raw.edges.length <= 3000);
  const { view } = raw;
  assert(view && coordinate(view.x) && coordinate(view.y) && Number.isFinite(view.z) && view.z >= MIN_ZOOM && view.z <= MAX_ZOOM);
  const map = new Map();
  function resultsOf(node) {
    assert(Array.isArray(node.results) && node.results.length <= 12);
    return node.results.map(r=>{
      assert(r && Number.isSafeInteger(r.time) && bounded(r.model,512));
      if (node.kind==='text') {
        assert(bounded(r.text,MAX_PROMPT));
        return {text:r.text, time:r.time, model:r.model};
      }
      assert(bounded(r.asset,140));
      return {asset:r.asset, time:r.time, model:r.model};
    });
  }
  const nodes = raw.nodes.map(node => {
    const spec=specFor(node);
    assert(node && typeof node.role==='string' && identifier(node.id) && !map.has(node.id) && KINDS.includes(node.kind)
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
      const params=parameters(spec);
      for(const f of spec.inputs) {
        const v=node.params[f.key] ?? params[f.key];
        assert(bounded(v,MAX_PROMPT) && (!f.choices || f.choices.includes(v)));
        params[f.key]=v;
      }
      if(kind==='enum') {
        const b=node.binding;
        assert(b===null || b && MEDIA.includes(b.kind) && bounded(b.providerId,512) && bounded(b.model,512)
          && bounded(b.port,530) && parameter(b.port));
        base.binding=b && enumBinding(b,b.port);
      }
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
    return { ...base, model, providerId, presetId, options, size, aspect, tier, quality, imageMode, negative,
      expanded: !!expanded, dirty: !!dirty, results:resultsOf(node) };
  });
  const ids = new Set();
  const pairs = new Set();
  const outgoing = new Map(nodes.map(n => [n.id, []]));
  const indegree = new Map(nodes.map(n => [n.id, 0]));
  const edges = raw.edges.map(e => {
    assert(e && identifier(e.id) && !ids.has(e.id) && map.has(e.from) && map.has(e.to)
      && map.get(e.from).kind === e.kind && bounded(portOf(e), 530));
    const target = map.get(e.to), port = portOf(e);
    const tool=specFor(target);
    const scalar=SCALARS.includes(e.kind);
    // Static inputs must match exactly. Model inputs are revalidated against
    // the current catalog by inspect() after a model or schema change.
    assert(tool ? toolInput(tool,e.kind,port)
      : combining(target) ? e.kind==='text' && target.parts.some((_,i)=>port===partKey(i))
      : generating(target) && (scalar ? port==='text' || parameter(port) : sockets(target).includes(e.kind) && port===e.kind));
    const pair = JSON.stringify([scalar ? null : e.from, e.to, port]);
    assert(!pairs.has(pair));
    pairs.add(pair);
    ids.add(e.id);
    outgoing.get(e.from).push(e.to);
    indegree.set(e.to, indegree.get(e.to) + 1);
    return { id: e.id, from: e.from, to: e.to, kind: e.kind, port };
  });
  const ready = nodes.filter(n => !indegree.get(n.id)).map(n => n.id);
  for (const id of ready) for (const next of outgoing.get(id)) {
    indegree.set(next, indegree.get(next) - 1);
    if (!indegree.get(next)) ready.push(next);
  }
  assert(ready.length === nodes.length);
  const frames=readFrames(raw.frames,assert,map);
  return { version: 1, nodes, edges, frames, view: { x: view.x, y: view.y, z: view.z } };
}
