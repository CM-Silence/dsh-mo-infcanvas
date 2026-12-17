import { resultKey, versionId, versionsOf } from '../lib/results.js';

// A board contains a small hot cache. Keep complete chronological order
// outside undo snapshots and only re-sort a node whose history changed.
export class VersionIndex {
  constructor() {
    this.groups=new Map();
    this.clock=0;
  }
  issue() {
    return this.clock=Math.max(Date.now()*1000,this.clock+1);
  }
  add({scope,node,kind,result}) {
    if(!node) return;
    const key=resultKey(scope,node,kind);
    let group=this.groups.get(key);
    if(!group) this.groups.set(key,group={byId:new Map()});
    const id=versionId(result);
    if(result.issued) this.clock=Math.max(this.clock,result.issued);
    if(!group.byId.has(id) || result.detail && !group.byId.get(id).detail) {
      group.byId.set(id,result.detail?{...result,text:result.text.slice(0,160)}:result);
      group.sorted=null;
    }
  }
  versions(scope,node) {
    const group=this.groups.get(resultKey(scope,node.id,node.kind));
    if(!group) return versionsOf(node);
    if(!group.sorted || group.cache!==node.results) {
      group.sorted=versionsOf(node,group.byId.values());
      group.cache=node.results;
    }
    return group.sorted;
  }
}

export async function fullResult(api,result) {
  if(!result.detail) return result;
  const {detail,...meta}=result;
  const {text}=await api.resourceText(detail);
  return {...meta,text};
}
