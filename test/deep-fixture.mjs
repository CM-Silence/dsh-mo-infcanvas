import { emptyBoard, createNode, makeCall, readBoard } from '../lib/graph.js';
import { catalog } from './workflow-fixture.mjs';

// Four valid calls can form a scalar chain far longer than any single sheet.
const term=(id,role,port)=>({id,role,kind:'flow',title:'',prompt:'',x:0,y:0,ports:[{name:port,id:port,kind:'text',value:'hello'}]});
const wire=(id,from,to,out,port='text')=>({id,from,to,kind:'text',port,...out?{out}:{}});
export function deep(size,repeat,reverse=true){
  const f={...emptyBoard(),id:'chain',title:'chain'};
  delete f.entry;
  f.nodes.push(term('begin','start','p_in'),term('end','return','p_out'));
  for(let i=0;i<size;i++){
    f.nodes.push({...createNode('text','document',{x:i*420,y:0},catalog),id:'doc'+i});
    f.edges.push(wire('wire'+i,i?'doc'+(i-1):'begin','doc'+i,i?undefined:'p_in'));
  }
  f.edges.push(wire('out','doc'+(size-1),'end',undefined,'p_out'));
  if(reverse)f.nodes.reverse();
  const top={...emptyBoard(),flows:[f]};
  for(let i=0;i<repeat;i++){
    top.nodes.push({...makeCall('chain',{x:120+i*420,y:100}),id:'call'+i});
    if(i)top.edges.push(wire('cross'+i,'call'+(i-1),'call'+i,'p_out','p_in'));
  }
  if(reverse)top.nodes.reverse();
  return readBoard(top);
}
