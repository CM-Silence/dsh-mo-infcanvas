import { bindEnum, connectionIssue, createNode, generating, inputFor, uid } from '../lib/graph.js';
import { EXEC, controlLink, execIssue } from '../lib/control.js';
import { enumEntries, fieldValue, parseField, partKey, combining, sameBinding, textOutput } from '../lib/fields.js';
import { flowNode, portFor, sourceNode } from '../lib/flows.js';
import { isMedia, variableRole, validInitial, isAccess, canRead, freeName, MAX_VARIABLES } from '../lib/variables.js';
import { vacantSpot } from './layout.js';
import { dirtyFrom } from './invalidate.js';

export function initialVariable(editor,kind,title,pin,global=false) {
  const variables=(global?editor.project:editor.board).variables || [];
  if(variables.length>=MAX_VARIABLES) throw Object.assign(new Error(),{code:'tooLarge'});
  const v={id:uid(),kind,title:freeName(variables,title)};
  let value;
  if(pin) {
    const n=editor.getNode(pin.id), index=editor.graph;
    if(pin.kind!==kind || !n) throw Object.assign(new Error(),{code:'wrongType'});
    if(pin.side==='in') {
      const rule=inputFor(n,kind,editor.catalog,pin.port,index);
      if(!rule) throw Object.assign(new Error(),{code:'unsupported'});
      if(kind==='enum') v.binding=rule.binding;
      if(!isMedia(kind)) {
        const field=index.fields.get(pin.id)?.find(f=>f.port===pin.port);
        const slot=portFor(n,'in',pin.port,index.flows);
        value=slot ? n.params?.[pin.port] ?? slot.value : field ? fieldValue(n,field) :
          combining(n) ? n.parts.find((_,i)=>partKey(i)===pin.port) : generating(n) ? n.prompt : n.params?.[pin.port];
      }
    } else {
      // A reader has no data input. Seed only a concrete literal, never a
      // stale model result, speculative value or a second hidden writer.
      if(kind==='enum') v.binding=sourceNode(index,pin.id,pin.port)?.binding;
      if(n.role==='source') {
        if(kind==='text') value=textOutput(index,n.id);
        else if(n.asset || n.url) value={asset:n.asset,url:n.url,name:n.title};
      }
    }
  }
  if(kind==='enum') {
    const options=enumEntries(editor.catalog);
    const entry=pin ? options.find(e=>sameBinding(e.binding,v.binding)) : options[0];
    if(!entry) throw Object.assign(new Error(),{code:'missingEnum'});
    v.binding=entry.binding;
    if(parseField(entry.field,value ?? '')===undefined) value=undefined;
  }
  if(validInitial(kind,value)) v.value=isMedia(kind)?value:String(value);
  return v;
}

export function placeAccess(editor,board,variable,key,position,pin,write) {
  const {kind,title,binding,value}=variable;
  const node=createNode(kind,write?variableRole[kind]:'readVariable',position,editor.catalog);
  node.variableId=key;
  node.title=title;
  if(kind==='enum') {
    node.binding=binding;
    if(write) {
      const entry=enumEntries(editor.catalog).find(e=>sameBinding(e.binding,binding));
      if(entry) bindEnum(node,entry,value);
    }
  }
  if(write && value!==undefined && kind!=='enum' && !isMedia(kind)) node.params.a=value;
  Object.assign(node,vacantSpot(editor.graph,node,position));
  let next={...board,nodes:[...board.nodes,node]};
  if(pin) {
    const from=pin.side==='out'?pin.id:node.id;
    const to=pin.side==='in'?pin.id:node.id;
    const nodes=new Map(editor.graph.nodes).set(node.id,node);
    const fail=code=>{throw Object.assign(new Error(code),{code});};
    if(pin.kind===EXEC) {
      const issue=execIssue(nodes,next.exec,from,to,pin.side==='out'?pin.port:EXEC);
      if(issue) fail(issue);
      next.exec=[...next.exec,controlLink(uid(),from,to,pin.side==='out'?pin.port:EXEC)];
    } else {
      if(pin.kind!==kind || (pin.side==='out' && !write)) fail('wrongType');
      const port=pin.side==='in'?pin.port || kind:'a';
      const out=pin.side==='out' && flowNode(editor.getNode(pin.id))?pin.port:undefined;
      const index={...editor.graph,nodes,incoming:new Map(editor.graph.incoming).set(node.id,[]),
        outgoing:new Map(editor.graph.outgoing).set(node.id,[])};
      const issue=connectionIssue(index,editor.catalog,from,to,kind,port,false,out);
      if(issue) fail(issue);
      next.edges=[...next.edges,{id:uid(),from,to,kind,port,...(out && {out})}];
    }
    next=dirtyFrom(next,[to]);
  }
  return {node,board:next};
}

export function retarget(node,key,variable) {
  if(!isAccess(node) || !canRead(variable,node)) return node;
  return {...node,title:variable.title,variableId:key};
}

export function updateDeclaration(board,key,variable) {
  const global=key.startsWith('@');
  const id=global?key.slice(1):key;
  const variables=board.variables.flatMap(v=>v.id!==id?[v]:variable?[variable]:[]);
  const rename=(n,ref)=>variable && n.variableId===ref ? retarget(n,ref,variable) : n;
  const next={...board,variables,nodes:board.nodes.map(n=>rename(n,id))};
  if(!board.id && board.flows) {
    next.flows=board.flows.map(f=>({...f,nodes:f.nodes.map(n=>rename(n,'@'+id))}));
  }
  return dirtyFrom(next,[id]);
}
