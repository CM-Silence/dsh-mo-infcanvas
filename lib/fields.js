import { evaluateTool, specFor } from './tools.js';

// Scalars travel as strings inside the editor. Only the declared port kind can
// connect, and parseField restores the exact primitive expected by Anything.
export const portOf = edge => edge.port || edge.kind;
export const combining = node => node?.role === 'join' || node?.role === 'format';
export const parameter = port => ['size', 'aspect', 'tier', 'quality', 'imageMode', 'negative'].includes(port) || port.startsWith('option:');
export const partKey = index => 'part:' + index;
export const MAX_PARTS = 32;

export function fieldList(model, node) {
  const fields = [];
  if (!model?.unavailable && model) {
    if (model.aspects?.length) {
      fields.push({ port: 'aspect', type: 'string', choices: model.aspects });
      if (model.tiers?.length) fields.push({ port: 'tier', type: 'string', choices: model.tiers });
    } else if (model.sizes?.length || model.customSize) fields.push({
      port: 'size', type: 'size', choices: model.sizes, custom: model.customSize
    });
    if (model.quality?.length) fields.push({ port: 'quality', type: 'string', choices: model.quality });
    if (model.inputs?.image?.modes) fields.push({ port: 'imageMode', type: 'string', choices: Object.keys(model.inputs.image.modes) });
    if (model.negative && !node.presetId) fields.push({ port: 'negative', type: 'string' });
    for (const [key, field] of Object.entries(model.options || {})) fields.push({
      ...field, type: String(field.type || 'string').toLowerCase(), port: 'option:' + key, key
    });
  }
  return fields.map(f=>({...f,kind:fieldKind(f),multiline:isNegative(f)}));
}

export function fieldKind(field) {
  if (['boolean','bool'].includes(field.type)) return 'boolean';
  if (field.type==='enum' || field.type==='size' || field.choices?.length && !field.custom) return 'enum';
  if (['number','int','float','integer','double'].includes(field.type)) return 'number';
  return 'text';
}
function isNegative(field) {
  return fieldKind(field)==='text' && [field.port,field.key,field.label,field.labelZh].some(name=>
    typeof name==='string' && /^(?:negative(?:prompts?|text)?|negprompt|反向提示词|负面提示词|负向提示词|负面描述|反向描述|负提示词)$/i.test(
      name.replace(/^.*[.:/]/,'').replace(/[\s_-]/g,'')));
}
export function enumBinding(model,port) {
  const {kind,providerId,model:id}=model;
  return {kind,providerId,model:id,port};
}
export function sameBinding(a,b) {
  return !!a && !!b && a.kind===b.kind && a.providerId===b.providerId && a.model===b.model && a.port===b.port;
}
export function enumEntries(catalog) {
  return catalog.models.flatMap(model=>fieldList(model,{}).filter(f=>f.kind==='enum')
    .map(field=>({model,field,binding:enumBinding(model,field.port)})));
}
export function enumPatch(entry,initial) {
  const field=entry?.field;
  const value=String(field && parseField(field,initial??'')!==undefined ? initial : field?.choices?.[0]??'');
  return {binding:entry?.binding||null,value};
}

export function fieldValue(node, field) {
  return field.key !== undefined ? node.options[field.key] ?? '' : node[field.port] ?? '';
}

export function fieldPatch(node, field, value) {
  if (field.key === undefined) return { [field.port]: value };
  const options = { ...node.options };
  if (value === '') delete options[field.key];
  else options[field.key] = value;
  return { options };
}

export function parseField(field, value) {
  const { type, choices } = field;
  const raw = String(value);
  const str = raw.trim();
  if (!str || raw.length > (field.maxLength ?? 16000)) return undefined;
  if (type==='enum' && !choices?.length) return undefined;
  if (['boolean','bool'].includes(type)) {
    if (['1','true'].includes(str.toLowerCase())) return true;
    if (['0','false'].includes(str.toLowerCase())) return false;
    return undefined;
  }
  if (choices?.length) {
    const match = choices.find(v => String(v) === str);
    if (match !== undefined || !field.custom) return match;
  }
  if (type === 'size') return /^[1-9]\d{0,3}[x:][1-9]\d{0,3}$/.test(str) ? str : undefined;
  if (['number','int','float','integer','double'].includes(type)) {
    const n = Number(str);
    if (!Number.isFinite(n) || n < field.min || n > field.max || ((type === 'int' || type==='integer' || field.integer) && !Number.isInteger(n))) return undefined;
    return n;
  }
  if (['json','array','object'].includes(type)) {
    try {
      const parsed = JSON.parse(str);
      if (type === 'array' && !Array.isArray(parsed)) return undefined;
      if (type === 'object' && (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))) return undefined;
    }
    catch { return undefined; }
  }
  return raw;
}

export function wireAt(index, id, port) {
  return index.incoming.get(id)?.find(edge => portOf(edge) === port);
}

export function textAt(index, id, port, fallback) {
  const edge = wireAt(index,id,port);
  return edge ? textOutput(index,edge.from,edge.out) : fallback;
}

// Cache upstream scalar values in topological order. Data wires across
// repeated subworkflow calls can form a chain thousands of nodes deep even
// though each sheet is small. Its storage order must never set stack depth.
export function primeValues(index,order) {
  if(!order) {
    const degree=new Map();
    order=[];
    for(const [id,edges] of index.incoming) {
      degree.set(id,edges.length);
      if(!edges.length) order.push(id);
    }
    for(const id of order) for(const {to} of index.outgoing.get(id)) {
      const count=degree.get(to)-1;
      degree.set(to,count);
      if(!count) order.push(to);
    }
    if(order.length!==index.nodes.size) throw Object.assign(new Error('cycle'),{code:'cycle'});
  }
  for(const id of order) {
    const node=index.nodes.get(id);
    if(!node.flowIssue && (combining(node) || specFor(node))) textOutput(index,id);
  }
}

export function toolValue(index,node) {
  if (!index.tools.has(node.id)) {
    const value = evaluateTool(node,(key,fallback) => textAt(index,node.id,key,fallback));
    index.tools.set(node.id,value);
  }
  return index.tools.get(node.id);
}

export function textOutput(index, id, out) {
  if(index.runtime) return textOutput(index.runtime,out ? index.plan.outputs.get(id+'/'+out) ?? id : id);
  const node = index.nodes.get(id);
  if (!node) return '';
  if(node.role==='literal') return node.value ?? '';
  if (specFor(node)) return toolValue(index,node).text;
  if (node.kind !== 'text') return '';
  if (!combining(node)) return node.prompt;
  if (index.text.has(id)) return index.text.get(id);
  const parts = node.parts.map((part, i) => textAt(index, id, partKey(i), part));
  // Bound expansion before substitution, including chains of repeated tokens.
  let result = '';
  if (node.role === 'join') result = parts.filter(Boolean).join(node.separator).slice(0,16001);
  else {
    let cursor = 0;
    for (const match of node.prompt.matchAll(/\{([1-9]\d?)\}/g)) {
      result += node.prompt.slice(cursor, match.index) + (parts[Number(match[1])-1] ?? match[0]);
      cursor = match.index + match[0].length;
      if (result.length > 16000) break;
    }
    result = (result + node.prompt.slice(cursor)).slice(0,16001);
  }
  index.text.set(id,result);
  return result;
}

// The owner may hide previously configured parameters. Keep the literals
// for a possible restore, and tell the user which values will be omitted.
export function ignoredFields(node,fields) {
  const saved=['size','aspect','tier','quality','imageMode','negative']
    .filter(key=>node[key] && !(key==='negative' && node.presetId));
  for(const [key,value] of Object.entries(node.options || {})) if(value!=='') saved.push('option:'+key);
  if(!saved.length) return [];
  const active=new Set(fields.map(f=>f.port));
  return saved.filter(port=>!active.has(port)).map(port=>port.replace(/^option:/,''));
}

export function resolvedFields(node, index) {
  const result = { options: {}, size: '', aspect: '', tier: '', quality: '', negative: '', imageMode: '' };
  const errors = [];
  for (const field of index.fields.get(node.id) || []) {
    const raw = textAt(index, node.id, field.port, fieldValue(node,field));
    if (raw === '' && !wireAt(index,node.id,field.port)) continue;
    const value = parseField(field, raw);
    if (value === undefined) { errors.push(field.port); continue; }
    if (field.key !== undefined) result.options[field.key] = value;
    else result[field.port] = value;
  }
  return errors.length ? { ...result, bad: errors[0], errors } : result;
}
