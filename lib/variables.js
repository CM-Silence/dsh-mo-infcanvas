import { specFor } from './tools.js';
import { sameBinding } from './fields.js';

// Declarations live in the library. Readers and setters only keep a scoped ID.
// At runtime a local declaration is namespaced by the entire call path.
export const variableRole = {text:'varText',number:'varNumber',boolean:'varBoolean',enum:'varEnum',
  image:'varImage',audio:'varAudio',video:'varVideo'};
export const isSetter = node => !!specFor(node)?.variable;
export const isReader = node => node?.role==='readVariable';
export const isAccess = node => isReader(node) || isSetter(node);
export const isMedia = kind=>['image','audio','video'].includes(kind);
export const UNKNOWN=Symbol('unevaluated');
export const MAX_VARIABLES=500;
export function canRead(variable,target) {
  return !!variable && variable.kind===target.kind &&
    (target.kind!=='enum' || sameBinding(variable.binding,target.binding));
}
export const nameKey = title => title.trim().normalize('NFKC').toLowerCase();
export function freeName(variables,base) {
  const names=new Set(variables.map(v=>nameKey(v.title)));
  const stem=base.trim().slice(0,120);
  let candidate=stem;
  for(let i=2;names.has(nameKey(candidate));i++) {
    const suffix=' '+i;
    candidate=stem.slice(0,120-suffix.length)+suffix;
  }
  return candidate;
}

export function variableList(board,root) {
  const local=(board.variables || []).map(node=>({node,key:node.id}));
  return root ? [...local,...(root.variables || []).map(node=>({node,key:'@'+node.id,global:true}))] : local;
}

export function displayValue(kind,value,t) {
  if(value===UNKNOWN) return '';
  if(value===undefined) return t('undefinedValue');
  if(isMedia(kind)) return value.name || t(kind);
  return kind==='boolean'?t(value):value;
}

// Values are run-local. Stored declarations never receive a runtime output,
// asset or URL as a side effect of a run.
export function literal(node,value,issue) {
  const {id,kind,title,binding}=node;
  const media=isMedia(kind);
  return {id,kind,title,binding,role:'literal',prompt:'',
    ...(media ? {url:value?.url || '',asset:value?.asset || ''} :
      {value:value===UNKNOWN?'':String(value ?? '')}),
    ...(value===UNKNOWN && {pendingValue:true}),...(issue && {flowIssue:issue})};
}

// One-way import for the previous editor's embedded definitions. An existing
// setter keeps its fields and visible wires. Do not guess an execution order
// or introduce a new path that could start a model request.
export function separateDeclarations(raw) {
  if(raw.variables!==undefined || raw.exec!==undefined || !raw.nodes.some(isAccess) || raw.edges.some(e=>!e)) return raw;
  const linked=new Set(raw.edges.map(e=>e.to));
  const readers=new Map(raw.edges.filter(e=>e.port==='variable').map(e=>[e.to,e.from]));
  const variables=[];
  const key=id=>'v_'+id;
  const nodes=raw.nodes.map(n=>{
    if(!isAccess(n)) return n;
    if(isReader(n)) return {...n,variableId:n.globalId?'@'+key(n.globalId):
      readers.has(n.id)?key(readers.get(n.id)):'missing_'+n.id};
    const {id,title,kind,binding}=n;
    const variableId=key(id);
    const v={id:variableId,title,kind,...(kind==='enum' && {binding})};
    if(!linked.has(id)) {
      const value=n.params?.[n.conditional && n.params?.condition==='false'?'b':'a'];
      if(validInitial(kind,value)) v.value=String(value);
    }
    if(kind!=='enum' || binding) variables.push(v);
    if(!linked.has(id) && !n.conditional && v.value!==undefined)
      return {...n,role:'readVariable',variableId,params:{}};
    return {...n,variableId};
  });
  return {...raw,nodes,variables,edges:raw.edges.filter(e=>e.port!=='variable')};
}

export function validInitial(kind,value) {
  if(value===undefined || value===null || value==='') return false;
  if(kind==='number') return !!String(value).trim() && Number.isFinite(Number(value));
  if(kind==='boolean') return ['true','false'].includes(String(value));
  if(kind==='enum') return !!String(value).trim();
  return true;
}
