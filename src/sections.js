import { descendants, inspect, uid, readBoard } from '../lib/graph.js';
import { controlLink } from '../lib/control.js';
import { expansionLimit, executes } from '../lib/tools.js';
import { FRAME_MAX, FRAME_MIN, tints } from '../lib/frames.js';
import { arrange, bounds, heightOf, widthOf } from './layout.js';

const header=42;
export const wrap=(box, pad=30)=>({x:box.x-pad,y:box.y-pad-header,width:box.width+pad*2,height:box.height+header+pad*2});
export function includes(frame,node,index) {
  const w=widthOf(node), h=node.height ?? heightOf(node,index);
  return node.x>=frame.x-0.01 && node.y>=frame.y+header-0.01 &&
    node.x+w<=frame.x+frame.width+0.01 && node.y+h<=frame.y+frame.height+0.01;
}
export function members(board,frame,index) {
  return {
    nodes:board.nodes.filter(n=>includes(frame,n,index)),
    frames:(board.frames||[]).filter(f=>f!==frame && includes(frame,f,index))
  };
}
export function framed(board,selected,index,at,title,frameIds=[]) {
  const chosen=new Set(selected);
  const nodes=board.nodes.filter(n=>chosen.has(n.id));
  const nested=(board.frames||[]).filter(frame=>{
    if(frameIds.includes(frame.id)) return true;
    const content=members(board,frame,index).nodes;
    return content.length && content.every(n=>chosen.has(n.id));
  });
  const geometry=nodes.length || nested.length ? wrap(bounds([...nodes,...nested],index)) : {x:at.x,y:at.y,width:530,height:340};
  return {...geometry,id:uid(),title,note:'',color:(board.frames?.length||0)%tints.length};
}
export function resizeFrame(frame,dx,dy) {
  return {...frame,width:Math.min(FRAME_MAX,Math.max(FRAME_MIN.width,frame.width+dx)),
    height:Math.min(FRAME_MAX,Math.max(FRAME_MIN.height,frame.height+dy))};
}

// Moving cards in/out is intentional. A card growing in place, e.g. because
// its output arrived or its controls opened, should stay inside the frame.
export function accommodate(before,after,index,catalog) {
  if(!before.frames?.length || before.frames!==after.frames || before.nodes===after.nodes && before.edges===after.edges) return after;
  const next=inspect(after,catalog);
  const frames=before.frames.map(f=>{
    let bottom=f.y+f.height;
    for(const n of before.nodes) {
      const changed=next.nodes.get(n.id);
      if(!changed || n.x!==changed.x || n.y!==changed.y || !includes(f,n,index)) continue;
      const y=n.y+heightOf(changed,next);
      if(y>bottom) bottom=y+25;
    }
    return bottom>f.y+f.height ? {...f,height:Math.min(FRAME_MAX,bottom-f.y)} : f;
  });
  // Keep nested sections together even when an inner preview grows.
  for(const f of [...before.frames].sort((a,b)=>a.width*a.height-b.width*b.height)){
    const i=before.frames.indexOf(f);
    if (frames[i].height===f.height) continue;
    for(let j=0;j<frames.length;j++) if(includes(before.frames[j],f,index)){
      const parent=frames[j];
      frames[j]={...parent,height:Math.min(FRAME_MAX,Math.max(parent.height,frames[i].y+frames[i].height-parent.y+16))};
    }
  }
  return {...after,frames};
}

// Arrange each independent section without absorbing its neighbours. Cross
// section wires stay untouched. Existing empty notes remain visible too.
export function tidyBoard(board,index,catalog) {
  if(!board.frames?.length) return arrange(board,index);
  const frames=new Map(), nodes=new Map();
  const byArea=[...board.frames].sort((a,b)=>a.width*a.height-b.width*b.height);
  const owner=n=>byArea.find(f=>includes(f,n,index))?.id;
  const owners=new Map([...board.nodes,...byArea].map(n=>[n.id,owner(n)]));
  function place(id,x,y){
    const direct=board.nodes.filter(n=>owners.get(n.id)===id);
    const ids=new Set(direct.map(n=>n.id));
    const within=e=>ids.has(e.from)&&ids.has(e.to);
    const subset={...board,nodes:direct,edges:board.edges.filter(within),exec:board.exec?.filter(within)};
    let width=0, height=0;
    if(direct.length){
      const local=arrange(subset,inspect(subset,catalog));
      const area=bounds(local.nodes,index);
      width=area.width; height=area.height;
      for (const n of local.nodes) nodes.set(n.id,{...n,x:x+n.x-area.x,y:y+n.y-area.y});
    }
    for(const frame of board.frames.filter(f=>owners.get(f.id)===id).sort((a,b)=>a.y-b.y)){
      if(height) height+=54;
      const inner=place(frame.id,x+30,y+height+header+30);
      const size=inner.width ? {width:inner.width+60,height:inner.height+header+60} :
        {width:frame.width,height:frame.height};
      frames.set(frame.id,{...frame,...size,x,y:y+height});
      height+=size.height; width=Math.max(width,size.width);
    }
    return {width,height};
  }
  place(undefined,0,0);
  return {...board,frames:board.frames.map(f=>frames.get(f.id)),nodes:board.nodes.map(n=>nodes.get(n.id))};
}

export function duplicateFragment(fragment,dx,dy,reset=false) {
  const ids=new Map(fragment.nodes.map(n=>[n.id,uid()]));
  return {
    nodes:fragment.nodes.map(n=>({...n,id:ids.get(n.id),x:n.x+dx,y:n.y+dy,
      ...(n.role==='call' && {cache:reset?[]:n.cache.map(c=>({...c,dirty:true}))}),
      ...(executes(n) && {dirty:true,...(reset && {results:[]})})})),
    edges:fragment.edges.map(e=>({...e,id:uid(),from:ids.get(e.from)??e.from,to:ids.get(e.to)})),
    exec:(fragment.exec || []).filter(e=>ids.has(e.from) && ids.has(e.to))
      .map(e=>controlLink(uid(),ids.get(e.from),ids.get(e.to),e.out)),
    frames:(fragment.frames||[]).map(f=>({...f,id:uid(),x:f.x+dx,y:f.y+dy}))
  };
}

export function append(board,fragment) {
  return readBoard({...board,exec:[...board.exec||[],...fragment.exec||[]],nodes:[...board.nodes,...fragment.nodes],edges:[...board.edges,...fragment.edges],
    frames:[...(board.frames||[]),...(fragment.frames||[])]});
}

// A batch is an explicit fan-out of editable cards, never a generation loop.
// External inputs stay shared. The list becomes a frozen text source for each row.
export function expandRows(board,index,node,items,catalog) {
  if(!items || items.length<2 || items.length>expansionLimit || items.some(s=>!s.trim()))
    throw Error('batchLimit');
  const branch=descendants(index.outgoing,[node.id]);
  const nodes=board.nodes.filter(n=>branch.has(n.id));
  const edges=board.edges.filter(e=>branch.has(e.to) && e.to!==node.id);
  const original=bounds([...board.nodes,...board.frames||[]],index);
  const additions={nodes:[],edges:[],frames:[]};
  const sub={...board,nodes,edges:edges.filter(e=>branch.has(e.from))};
  const arranged=arrange(sub,inspect(sub,catalog));
  const x=original.x+original.width+132;
  let y=original.y;
  if(nodes.length*items.length+board.nodes.length>500 || edges.length*items.length+board.edges.length>3000)
    throw Error('tooLarge');
  for(const [i,row] of items.entries()){
    const fragment=duplicateFragment({nodes:arranged.nodes.map(n=>n.id!==node.id?n:{
      id:n.id,x:n.x,y:n.y,kind:'text',role:'source',prompt:row,title:node.title,url:'',asset:''
    }),edges},x,y,true);
    // New ids are not in the original layout cache. Use the original cards
    // to reserve space for dynamic controls and results that may be re-run.
    const box=wrap(bounds(fragment.nodes.map((n,j)=>({...n,
      height:Math.max(heightOf(n),heightOf(arranged.nodes[j],index))})),index));
    additions.frames.push({...box,id:uid(),color:i%tints.length,title:((i+1)+' · '+row).slice(0,120),note:''});
    additions.nodes.push(...fragment.nodes);
    additions.edges.push(...fragment.edges);
    y+=box.height+50;
  }
  return additions;
}
