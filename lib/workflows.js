// The session tool and the UI run exactly the same validation. Drafts may add
// branches and reference existing outputs, but may never write an existing node.
import {
  createNode, fixed, generating, inputFor, inspect, MAX_PROMPT,
  modelPatch, preferredModel, presetOf, readBoard, sourceIssue, TYPES, uid
} from './graph.js';
import { firstPort, specFor, validValue } from './tools.js';
import { combining, fieldList, fieldPatch, fieldValue, parseField, portOf } from './fields.js';

function check(value, message) {
  if (!value) throw Object.assign(new Error(message), { workflow: true });
}

export function validateAdditions(board, additions, catalog) {
  const targets = new Set(additions.nodes.map(n => n.id));
  check(additions.edges.every(e => targets.has(e.to)), 'Connect only to new nodes');
  const combined = readBoard({ ...board, nodes: [...board.nodes, ...additions.nodes], edges: [...board.edges, ...additions.edges] });
  const index = inspect(combined, catalog);
  for (const node of additions.nodes) {
    check(!index.issues.has(node.id), (node.title || node.kind) + ' · ' + index.issues.get(node.id));
    if (!generating(node)) continue;
    const fields = index.fields.get(node.id);
    for (const key of ['size','aspect','tier','quality','negative','imageMode',...Object.keys(node.options).map(k=>'option:'+k)]) {
      if (!key.startsWith('option:') && !node[key]) continue;
      check(fields.some(f => f.port === key), 'Unsupported parameter ' + key);
    }
    check(!node.prompt || (!index.fixed.has(node.id) && !index.incoming.get(node.id).some(e => portOf(e) === 'text')),
      'Choose one prompt source per generator');
    if (node.presetId) check(presetOf(catalog,node), 'Unknown preset');
  }
  return { combined, index };
}

export function compileWorkflow(args, board, catalog) {
  const { nodes: specs, edges: links = [] } = args;
  check(Array.isArray(specs) && specs.length && specs.length <= 40 && Array.isArray(links) && links.length <= 120,
    'Provide 1–40 new nodes and at most 120 links');
  const sources = new Map(board.nodes.map(n => [n.id,n]));
  const nodes = specs.map(spec => {
    check(spec && typeof spec.id === 'string' && /^[\w-]{1,64}$/.test(spec.id) && !sources.has(spec.id), 'Supply unique local ids');
    const { kind, role = kind === 'text' ? 'source' : 'generate' } = spec;
    const tool=specFor({role});
    check(typeof role==='string' && TYPES.includes(kind) && (tool ? kind===tool.kind :
      (kind === 'text' ? ['source','join','format'] : ['source','generate']).includes(role)),
      'Invalid node type ' + spec.id);
    const n = createNode(kind,role,{ x:0,y:0 },catalog);
    if (spec.title !== undefined) n.title = spec.title;
    if (spec.prompt !== undefined) n.prompt = spec.prompt;
    check(typeof n.prompt === 'string' && n.prompt.length <= MAX_PROMPT, 'Invalid prompt ' + spec.id);
    if (combining(n)) {
      if (spec.parts !== undefined) n.parts = spec.parts;
      if (spec.separator !== undefined) n.separator = spec.separator;
    }
    if(tool) {
      check(!spec.providerId && !spec.model && !spec.presetId && !spec.parts && !spec.separator,
        'Use fields for built-in tools');
      if(n.prompt) {
        check(Object.hasOwn(n.params,'text'),'This tool has no text field');
        n.params.text=n.prompt; n.prompt='';
      }
    } else if (!generating(n)) {
      check(!(spec.providerId || spec.model || spec.presetId || spec.fields?.length), 'Only generator nodes have models and options');
      check(!n.prompt || kind === 'text', 'A media source is an empty upload slot');
    }
    sources.set(spec.id,n);
    return n;
  });
  const outputById = new Map([...sources.values()].map(node => [node.id,node]));
  const edges = links.map(link => {
    const source = sources.get(link?.from), target = sources.get(link?.to);
    check(source && target && nodes.includes(target), 'Use an existing or new output and a new input');
    const tool=specFor(target);
    const port = link.port || (tool && firstPort(tool,source.kind)) || source.kind;
    check(typeof port === 'string' && port.length <= 530, 'Invalid input port');
    return { id:uid(), from:source.id, to:target.id, kind:source.kind, port };
  });
  for (const [i,n] of nodes.entries()) {
    if (!generating(n) && !specFor(n)) continue;
    const spec = specs[i];
    const incoming = edges.filter(e => e.to === n.id);
    const fields = spec.fields || [];
    check(Array.isArray(fields) && fields.length <= 128 && fields.every(f => f && typeof f.port === 'string'
      && typeof f.value === 'string' && f.value.length <= MAX_PROMPT), 'Use {port,value} pairs with string values');
    const tool=specFor(n);
    if(tool) {
      const assigned=new Set(incoming.map(e=>e.port));
      if(spec.prompt) {
        check(!assigned.has('text'),'Conflicting text inputs for '+spec.id);
        assigned.add('text');
      }
      for(const entry of fields) {
        const field=tool.inputs.find(f=>f.key===entry.port);
        check(field && !assigned.has(entry.port) && validValue(field,entry.value),
          'Unknown, invalid or conflicting field '+spec.id+'.'+entry.port);
        assigned.add(entry.port);
        n.params[entry.port]=entry.value;
      }
      continue;
    }
    n.presetId = spec.presetId || '';
    const match = preferredModel(catalog, n.kind, candidate => {
      if (spec.providerId && candidate.providerId !== spec.providerId || spec.model && candidate.model !== spec.model) return false;
      const test = { ...n, ...modelPatch(candidate) };
      const options = fieldList(candidate,test);
      if (!candidate.canGenerate && !incoming.some(e => e.kind !== 'text')) return false;
      return fields.every(any => options.some(f => f.port === any.port && parseField(f,any.value) !== undefined))
        && incoming.every(e => {
          const input = inputFor(test,e.kind,catalog,e.port);
          const src = outputById.get(e.from);
          return !sourceIssue(src,input) && incoming.filter(other => other.port === e.port).length <= input.max;
        });
    });
    check(match, 'No compatible model for ' + spec.id + '. Check model IDs, allowed values, reference types and prompt preset.');
    Object.assign(n,modelPatch(match));
    const options = fieldList(match,n);
    const assigned = new Set(incoming.map(e=>e.port));
    for (const entry of fields) {
      check(!assigned.has(entry.port), 'Conflicting inputs for ' + spec.id + '.' + entry.port);
      assigned.add(entry.port);
      const field = options.find(f => f.port === entry.port);
      Object.assign(n,fieldPatch(n,field,parseField(field,entry.value)));
    }
  }
  const additions = { nodes, edges };
  validateAdditions(board, additions, catalog);
  return additions;
}

// Facts for the model are deliberately separate from private provider
// configuration, external URLs and the local files behind resource nodes.
export function inspectWorkflow(board, catalog, { includeText, offset = 0 } = {}) {
  const index = inspect(board, catalog);
  const nodes = board.nodes.slice(offset,offset+60).map(n => ({
    id:n.id, kind:n.kind, role:n.role, title:n.title,
    ...(includeText && { prompt:n.prompt.slice(0,1200), ...(combining(n) && {
      parts:n.parts.map(s => s.slice(0,180)), separator:n.separator
    }) }),
    ...(specFor(n) && {
      ...(specFor(n).run && {stale:!!n.dirty,resultCount:n.results.length}),
      ...(includeText && {fields:Object.entries(n.params).map(([port,v])=>({port,value:v.slice(0,500)}))})
    }),
    ...(generating(n) && { providerId:n.providerId, model:n.model, presetId:n.presetId,
      fixedPrompt:fixed(presetOf(catalog,n)), stale:!!n.dirty, resultCount:n.results.length,
      ...(includeText && { fields:(index.fields.get(n.id)||[]).flatMap(f => {
        const value = fieldValue(n,f);
        return value === '' ? [] : [{port:f.port, value:String(value).slice(0,256)}];
      }) })
    }),
    ...(n.role === 'source' && { ready:n.kind === 'text' ? !!n.prompt.trim() : !!(n.url || n.asset) }),
    ...(combining(n) && { partCount:n.parts.length }),
    issue:index.issues.get(n.id) || '',
    inputs:index.incoming.get(n.id).map(e=>({ from:e.from, port:portOf(e), ...(index.inactive.has(e.id)&&{inactive:true}), issue:index.invalid.get(e.id) || '' }))
  }));
  return { nodes, total:board.nodes.length, frameCount:board.frames?.length||0, invalidLinks:index.invalid.size,
    ...(offset+nodes.length < board.nodes.length && { nextOffset:offset+nodes.length }) };
}
