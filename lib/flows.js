// Subworkflows are stored once. Each call expands to ordinary typed graph
// nodes at execution time, with its own result history and local variables.
import { executes } from './tools.js';
import { isAccess, isReader, literal, UNKNOWN } from './variables.js';
import { EXEC, ordered } from './control.js';
import { portOf } from './fields.js';

export const MAX_PORTS=64, MAX_FLOWS=64, MAX_EXPANDED=2000;
export const scopeKey=Symbol('workspace');
export const boundary=n=>n?.role==='start' || n?.role==='return';
export const isCall=n=>n?.role==='call';
export const flowNode=n=>boundary(n) || isCall(n);
export const startOf=flow=>flow?.nodes.find(n=>n.role==='start') || flow?.entry;
export const returnOf=flow=>flow?.nodes.find(n=>n.role==='return');
export const needsPlan=board=>!!(board.exec?.length || board.variables?.length) || board.nodes.some(n=>flowNode(n) || isAccess(n));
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
  return (index.runtime || index).nodes.get(id || edge.from);
}
export function sheet(project,id) {
  const flow=id && project.flows?.find(f=>f.id===id);
  return flow ? {...flow,flows:project.flows,[scopeKey]:project} : project;
}
export function replaceSheet(project,id,board) {
  if(!id) return board;
  const {nodes,edges,frames,view,variables,exec}=board;
  return {...project,flows:project.flows.map(f=>f.id===id ? {...f,nodes,edges,frames,view,variables,exec} : f)};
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
export function expandGraph(board,session) {
  const flows=flowMap(board);
  const nodes=[],edges=[],owners=new Map(),outputs=new Map(),instances=new Map();
  const root=board[scopeKey],entry=startOf(board)?.id;
  const declarations=new Map(),reads=new Map(),writes=new Map(),programs=new Map(),calls=new Map(),inputs=new Map();
  const wired=new Set(),activeWrites=new Set(),control=new Map(),starts=new Map();
  for(const v of root?.variables || []) declarations.set('@'+v.id,v);
  let size=0;
  function limit(n=1) {
    size+=n;
    if(size>MAX_EXPANDED) flowError('flowLimit');
  }
  function constant(id,port,value,owner,issue) {
    limit();
    nodes.push(literal({...port,id,title:port.name || ''},value,issue));
    owners.set(id,owner);
    return id;
  }
  function instantiate(layer,prefix='',owner,ancestors=[],parent,call,cache) {
    limit(layer.nodes.length);
    const local=new Map(layer.nodes.map(n=>[n.id,n]));
    for(const v of layer.variables || []) declarations.set(prefix+v.id,v);
    const program=ordered(layer).filter(id=>local.get(id)?.role!=='return').map(id=>prefix+id);
    const key=call?prefix.slice(0,-1):entry;
    programs.set(key,program);
    starts.set(key,prefix+startOf(layer).id);
    for(const e of layer.exec || []) {
      const from=prefix+e.from,to=prefix+e.to;
      wired.add(to);
      if(!control.has(from)) control.set(from,new Map());
      if(local.get(e.to)?.role!=='return') control.get(from).set(e.out || EXEC,to);
    }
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
        const callId=prefix.slice(0,-1);
        const value=session?.inputs?.get(endpoint(callId,key));
        if(value!==undefined) {
          result=prefix+'$in'+key;
          limit();
          nodes.push(literal({...port,id:result},value));
          owners.set(result,owner || id);
        } else result=input ? parent.origin(input) : constant(prefix+'$in'+key,port,call?.params[key] ?? port.value,owner || id);
        if(input) inputs.get(callId).set(key,result);
      } else {
        const child=children.get(id);
        const source=child.wires.get(endpoint(child.end.id,key));
        const outputKey=endpoint(prefix+id,key);
        const captured=session?.returned?.get(outputKey);
        if(captured!==undefined) {
          result=prefix+id+'/$'+key;
          limit();
          nodes.push(literal({...port,id:result},captured));
          owners.set(result,owner || id);
        } else result=source ? child.origin(source) :
          constant(prefix+id+'/$'+key,port,'',owner || id,'missingOutput');
        calls.get(prefix+id).set(key,result);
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
        calls.set(id,new Map());
        inputs.set(id,new Map());
        owners.set(id,owner || id);
      } else if(!boundary(node)) {
        let copy=prefix ? {...node,id} : node;
        if(prefix && executes(node)) {
          const key=id.slice(owner.length+1);
          const item=cache.get(key);
          copy={...copy,results:item?.kind===node.kind?item.results:[],dirty:item?.kind!==node.kind || item.dirty};
          instances.set(id,{owner,key});
        }
        if(isAccess(node)) {
          const key=node.variableId?.startsWith('@') ?
            (root ? node.variableId : node.variableId.slice(1)) : prefix+node.variableId;
          (isReader(node)?reads:writes).set(id,key);
          if(session?.assigned.has(id)) copy=literal(copy,session.assigned.get(id));
          else if(!declarations.has(key)) copy={...copy,flowIssue:'missingVariable'};
        }
        if(node.role==='forLoop') {
          const indexValue=session?.indices?.get(id);
          copy={...copy,indexValue,pendingValue:indexValue===undefined};
        }
        if(session?.pending?.has(id)) copy={...copy,pendingValue:true,dirty:true,results:[]};
        nodes.push(copy);
        owners.set(id,owner || id);
      }
    }
    context.link=()=>{
      for(const child of children.values()) child.link();
      for(const edge of layer.edges) {
        if(flowNode(local.get(edge.to)) || session?.assigned.has(prefix+edge.to)) continue;
        const {out,...rest}=edge;
        edges.push({...rest,id:prefix+edge.id,from:origin(edge),to:prefix+edge.to});
      }
      for(const n of layer.nodes) if(!prefix || isCall(n) && wired.has(prefix+n.id)) {
        for(const p of ports(n,'out',flows)) resolve(n.id,p.id);
      }
    };
    return context;
  }
  instantiate(board).link();
  // Only the Start chain writes shared state. Until it runs, a future value
  // is unknown. An unset declaration is a different, explicit state.
  function visitProgram(key) {
    for(const id of programs.get(key) || []) {
      if(writes.has(id)) activeWrites.add(writes.get(id));
      if(calls.has(id)) visitProgram(id);
    }
  }
  visitProgram(entry);
  const values=new Map();
  for(const [key,variable] of declarations) {
    const value=session?.values.has(key) ? session.values.get(key) :
      !session && activeWrites.has(key) ? UNKNOWN : variable.value;
    values.set(key,value);
  }
  for(const [i,n] of nodes.entries()) if(reads.has(n.id)) {
    const key=reads.get(n.id),value=values.get(key);
    nodes[i]=literal(n,value,!declarations.has(key)?'missingVariable':value===undefined?'undefinedValue':'');
  }
  // Check the flattened data graph too. Execution links are validated separately.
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
  return {board:{nodes,edges},topology:ready,owners,outputs,instances,flows,entry,programs,starts,control,calls,inputs,wired,reads,writes,declarations,values,activeWrites};
}
