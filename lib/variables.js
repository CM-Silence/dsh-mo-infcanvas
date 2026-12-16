import { specFor } from './tools.js';
import { sameBinding } from './fields.js';

export const variableRole = {text:'varText',number:'varNumber',boolean:'varBoolean',enum:'varEnum'};
export const isVariable = node => !!specFor(node)?.variable;
export const isReader = node => node?.role==='readVariable';
// The logical dependency is a normal graph edge for execution, save, cycle
// detection and undo. Only the canvas hides this internal input.
export const reference = edge => edge.port==='variable';
export function definition(index,reader) {
  const link=index.incoming.get(reader.id)?.find(reference);
  return link && index.nodes.get(link.from);
}
export function canRead(variable,target) {
  return isVariable(variable) && variable.kind===target.kind &&
    (target.kind!=='enum' || sameBinding(variable.binding,target.binding));
}
export const nameKey = title => title.trim().normalize('NFKC').toLowerCase();
export function freeName(nodes,base) {
  const names=new Set(nodes.filter(isVariable).map(node=>nameKey(node.title)));
  const stem=base.trim().slice(0,120);
  let candidate=stem;
  for(let i=2;names.has(nameKey(candidate));i++) {
    const suffix=' '+i;
    candidate=stem.slice(0,120-suffix.length)+suffix;
  }
  return candidate;
}

// A pasted group gets fresh names, but the reader always follows the ID and
// never silently adopts an unrelated variable with the same display name.
export function nameCopies(existing,fragment) {
  const all=[...existing], titles=new Map();
  const nodes=fragment.nodes.map(n=>{
    if(!isVariable(n)) return n;
    const copy={...n,title:freeName(all,n.title)};
    all.push(copy);
    titles.set(n.id,copy.title);
    return copy;
  });
  const readers=new Map(fragment.edges.filter(reference).map(e=>[e.to,titles.get(e.from)]));
  return {...fragment,nodes:nodes.map(n=>readers.get(n.id)?{...n,title:readers.get(n.id)}:n)};
}
