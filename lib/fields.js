import { evaluateTool, specFor } from './tools.js';

// A wire carries a resource kind and targets one named input. Text wires can
// also feed scalar fields, with conversion governed by the model's own schema.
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
    if (model.inputs.image?.modes) fields.push({ port: 'imageMode', type: 'string', choices: Object.keys(model.inputs.image.modes) });
    if (model.negative && !node.presetId) fields.push({ port: 'negative', type: 'string' });
    for (const [key, field] of Object.entries(model.options || {})) fields.push({
      ...field, type: String(field.type || 'string').toLowerCase(), port: 'option:' + key, key
    });
  }
  return fields;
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
  if (choices?.length) {
    const match = choices.find(v => String(v) === str);
    if (match !== undefined || !field.custom) return match;
  }
  if (type === 'size') return /^[1-9]\d{0,3}[x:][1-9]\d{0,3}$/.test(str) ? str : undefined;
  if (['number','int','float'].includes(type)) {
    const n = Number(str);
    if (!Number.isFinite(n) || n < field.min || n > field.max || ((type === 'int' || field.integer) && !Number.isInteger(n))) return undefined;
    return n;
  }
  if (['boolean','bool'].includes(type)) {
    if (['1','true'].includes(str.toLowerCase())) return true;
    if (['0','false'].includes(str.toLowerCase())) return false;
    return undefined;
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
  return edge ? textOutput(index,edge.from) : fallback;
}

export function toolValue(index,node) {
  if (!index.tools.has(node.id)) {
    const value = evaluateTool(node,(key,fallback) => textAt(index,node.id,key,fallback));
    index.tools.set(node.id,value);
  }
  return index.tools.get(node.id);
}

export function textOutput(index, id) {
  const node = index.nodes.get(id);
  if (!node || node.kind !== 'text') return '';
  if (specFor(node)) return toolValue(index,node).text;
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
