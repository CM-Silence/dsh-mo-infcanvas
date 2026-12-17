import assert from 'node:assert/strict';
import { uid, readBoard, requestFor } from '../lib/graph.js';
import { textOutput } from '../lib/fields.js';
import { startOf } from '../lib/flows.js';
import { Editor } from '../src/editor.js';

const model={kind:'image',model:'Studio',providerId:'studio',canGenerate:true,
  inputs:{text:{max:1},image:{local:true,max:3}},options:{light:{type:'enum',choices:['A','B']},
  tone:{type:'enum',choices:['A','B']},n:{type:'number',min:0,max:100},detail:{type:'boolean'}}};
const video={kind:'video',model:'Video',providerId:'video',inputs:{text:{max:1},video:{max:1,local:true},image:{max:2,local:true}},canGenerate:true};
const audio={kind:'audio',model:'Music',providerId:'audio',inputs:{text:{max:1},audio:{max:1,local:true}},canGenerate:true};
export const catalog={models:[model,video,audio],presets:{},active:{}};
export const p={x:10,y:10},rect={width:1140,height:850},t=k=>k;
export const wire=(from,to,kind,port,out)=>({id:uid(),from:from.id,to:to.id,kind,port,...(out && {out})});
export function setup(test) {
  const calls=[];
  const api={
    async save(board,revision) {readBoard(JSON.parse(JSON.stringify(board)));return {revision:revision+1};},
    async start(job,data) {
      calls.push(data);
      return {state:'done',result:{model:data.model || 'chat',time:Date.now(),
        ...(data.kind==='text'?{text:data.prompt.toUpperCase()}:{asset:'generated-'+calls.length+'.'+({image:'png',audio:'wav',video:'mp4'}[data.kind])})}};
    }
  };
  const e=new Editor(uid(),api);
  e.set({catalog,gate:''});e.ready=true;
  test.after(()=>{clearTimeout(e.timer);clearTimeout(e.toastTimer);});
  const add=(role,kind='number',values={})=>e.add(kind,role,{x:e.board.nodes.length*310,y:0},null,values);
  const declare=(kind,name,value)=>e.declare(kind,name,null,null,false,{value}).variable;
  const set=(n,key,v)=>e.patch(n.id,{params:{...e.getNode(n.id).params,[key]:String(v)}});
  const link=(a,b,port,kind=a.kind,out)=>e.link({id:a.id,kind,side:'out',port:out||kind},{id:b.id,kind,side:'in',port});
  const fold=(...nodes)=>{
    e.select(nodes.map(n=>n.id));
    const flow=e.newFlow(rect,t,true);
    assert.ok(flow,e.state.toast?.code);
    return [flow,e.getNode(e.state.selected[0])];
  };
  const val=(n,out)=>textOutput(e.graph,n.id,out);
  const req=n=>requestFor(e.getNode(n.id),e.graph);
  const chain=(...nodes)=>{
    for(let i=1;i<nodes.length;i++) link(nodes[i-1],nodes[i],'exec','exec');
  };
  const start=()=>startOf(e.board);
  return {e,add,set,link,fold,val,req,calls,declare,chain,start};
}
