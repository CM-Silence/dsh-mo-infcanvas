// Subworkflows are stored once. Each call expands to ordinary typed graph
// nodes at execution time, with its own result history and local variables.
import { executes } from './tools.js';
import { variableRole } from './variables.js';
import { portOf } from './fields.js';

export const MAX_PORTS=64, MAX_FLOWS=64, MAX_EXPANDED=2000;
export const scopeKey=Symbol('workspace');
export const boundary=n=>n?.role==='start' || n?.role==='return';
export const isCall=n=>n?.role==='call';
export const flowNode=n=>boundary(n) || isCall(n);
export const startOf=flow=>flow?.nodes.find(n=>n.role==='start');
export const returnOf=flow=>flow?.nodes.find(n=>n.role==='return');
export const needsPlan=board=>board.nodes.some(n=>flowNode(n) || n.globalId);
export const flowMap=board=>new Map((board.flows || []).map(flow=>[flow.id,flow]));
export function ports(node,side,flows) {
  if(boundary(node)) return (node.role==='start')===(side==='out') ? node.ports : [];
  if(!isCall(node)) return [];
  const flow=flows?.get(node.flowId);
  return (side==='in'?startOf(flow):returnOf(flow))?.ports || [];
}
export const portFor=(node,side,key,flows)=>ports(node,side,flows).find(p=>p.id===key);
export function sourceNode(index,id,out) {
  const node=index.nodes.get(id);
  if(!flowNode(node)) return node;
  const port=portFor(node,'out',out,index.flows);
  return port && {...port,id};
}
export const endpoint=(id,key)=>id+'/'+key;
export function incomingSource(index,edge) {
  const id=edge.out && index.plan?.outputs.get(endpoint(edge.from,edge.out));
  return id ? index.runtime.nodes.get(id) : index.nodes.get(edge.from);
}
export function sheet(project,id) {
  const flow=id && project.flows?.find(f=>f.id===id);
  return flow ? {...flow,flows:project.flows,[scopeKey]:project} : project;
}
export function replaceSheet(project,id,board) {
  if(!id) return board;
  const {nodes,edges,frames,view}=board;
  return {...project,flows:project.flows.map(f=>f.id===id ? {...f,nodes,edges,frames,view} : f)};
}
export function flowError(code) {
  throw Object.assign(new Error(code),{code,status:400});
}
export function dependsOn(flows,source,target) {
  const seen=new Set([source]);
  for(const id of seen) {
    if(id===target) return true;
    for(const n of flows.get(id)?.nodes || []) if(isCall(n)) seen.add(n.flowId);
  }
  return false;
}

// Resolve Start and Return to actual producers. No media data is copied, and
// no synthetic task is run or billed for passing through a boundary.
export function expandGraph(board,globalIndex) {
  const flows=flowMap(board);
  const nodes=[],edges=[],owners=new Map(),outputs=new Map(),instances=new Map();
  const globalIds=new Set(),globalReads=new Map();
  const root=board[scopeKey];
  let size=0;
  function limit(n=1) {
    size+=n;
    if(size>MAX_EXPANDED) flowError('flowLimit');
  }
  function constant(id,port,value,owner,issue) {
    limit();
    const {kind,binding}=port;
    const role=variableRole[kind];
    nodes.push({id,kind,binding,role:role||'source',title:port.name||'',prompt:'',
      ...(role?{conditional:false,params:{a:String(value ?? '')}}:{url:'',asset:''}),
      ...(issue && {flowIssue:issue})});
    owners.set(id,owner);
    return id;
  }
  function globalSource(node) {
    if(!root) return node.globalId;
    const id='@'+node.globalId;
    if(!globalIds.has(id)) {
      globalIds.add(id);
      const value=globalIndex?.tools.get(node.globalId)?.text;
      const problem=globalIndex?.issues.get(node.globalId) ||
        (globalIndex?.pending.has(node.globalId)?'pendingCondition':undefined);
      constant(id,node,value,node.id,problem);
    }
    return id;
  }
  function instantiate(layer,prefix='',owner,ancestors=[],parent,call,cache) {
    limit(layer.nodes.length);
    const local=new Map(layer.nodes.map(n=>[n.id,n]));
    const wires=new Map(layer.edges.map(e=>[endpoint(e.to,portOf(e)),e]));
    const children=new Map(), resolved=new Map(), busy=new Set();
    function origin(edge) {
      return edge.out ? resolve(edge.from,edge.out) : prefix+edge.from;
    }
    function resolve(id,key) {
      const name=endpoint(id,key);
      if(resolved.has(name)) return resolved.get(name);
      if(busy.has(name) || busy.size>MAX_EXPANDED) flowError('cycle');
      busy.add(name);
      const node=local.get(id), port=portFor(node,'out',key,flows);
      if(!port) flowError('badGraph');
      let result;
      if(node.role==='start') {
        const input=parent?.wires.get(endpoint(call.id,key));
        result=input ? parent.origin(input) : constant(prefix+'$'+key,port,call?.params[key] ?? port.value,owner || id);
      } else {
        const child=children.get(id);
        const source=child.wires.get(endpoint(child.end.id,key));
        result=source ? child.origin(source) :
          constant(prefix+id+'/$'+key,port,'',owner || id,'missingOutput');
      }
      busy.delete(name);
      resolved.set(name,result);
      if(!prefix) outputs.set(name,result);
      return result;
    }
    const context={origin,wires,end:returnOf(layer)};
    // Build all sibling calls before resolving their links, in arbitrary order.
    for(const node of layer.nodes) {
      const id=prefix+node.id;
      if(isCall(node)) {
        const next=flows.get(node.flowId);
        if(!next || !startOf(next) || !returnOf(next)) flowError('badGraph');
        if(ancestors.includes(node.flowId)) flowError('recursiveFlow');
        if(ancestors.length>=16) flowError('flowLimit');
        const results=cache || new Map((node.cache || []).map(c=>[c.key,c]));
        const ctx=instantiate(next,id+'/',owner || id,[...ancestors,node.flowId],context,node,results);
        children.set(node.id,ctx);
      } else if(!boundary(node)) {
        let copy=prefix ? {...node,id} : node;
        if(prefix && executes(node)) {
          const key=id.slice(owner.length+1);
          const item=cache.get(key);
          copy={...copy,results:item?.kind===node.kind?item.results:[],dirty:item?.kind!==node.kind || item.dirty};
          instances.set(id,{owner,key});
        }
        // The expanded graph is executable as-is. Keep the cross-tab lookup
        // in the plan, not on the reader, to avoid expanding it a second time.
        if(node.globalId) {
          globalReads.set(id,node.globalId);
          const {globalId,...reader}=copy;
          copy=reader;
        }
        nodes.push(copy);
        owners.set(id,owner || id);
        if(node.globalId && (root || board).nodes.some(n=>n.id===node.globalId && variableRole[n.kind]===n.role)) {
          edges.push({id:'@'+id,from:globalSource(node),to:id,port:'variable',kind:node.kind});
        }
      }
    }
    context.link=()=>{
      for(const child of children.values()) child.link();
      for(const edge of layer.edges) {
        if(flowNode(local.get(edge.to))) continue;
        const {out,...rest}=edge;
        edges.push({...rest,id:prefix+edge.id,from:origin(edge),to:prefix+edge.to});
      }
      if(!prefix) for(const n of layer.nodes) {
        for(const p of ports(n,'out',flows)) resolve(n.id,p.id);
      }
    };
    return context;
  }
  instantiate(board).link();
  // An indirect loop via a global variable is not visible in either tab.
  const next=new Map(nodes.map(n=>[n.id,[]])),degree=new Map(nodes.map(n=>[n.id,0]));
  for(const e of edges) {
    if(!next.has(e.from) || !next.has(e.to)) flowError('badGraph');
    next.get(e.from).push(e.to);
    degree.set(e.to,degree.get(e.to)+1);
  }
  const ready=nodes.filter(n=>!degree.get(n.id)).map(n=>n.id);
  for(const id of ready) for(const to of next.get(id)) {
    degree.set(to,degree.get(to)-1);
    if(!degree.get(to)) ready.push(to);
  }
  if(ready.length!==nodes.length) flowError('cycle');
  return {board:{nodes,edges},owners,outputs,instances,flows,globalReads};
}
