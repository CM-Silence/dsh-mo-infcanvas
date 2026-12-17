import { wirePath } from './wire-path.js';
import { clamp, generating, MAX_ZOOM, MIN_ZOOM, output, sockets } from '../lib/graph.js';
import { flowNode, ports } from '../lib/flows.js';
import { arms, ENTRY, EXEC, execPort } from '../lib/control.js';
import { specFor, wired } from '../lib/tools.js';
import { combining, ignoredFields, parameter, partKey, portOf } from '../lib/fields.js';

export const WIDTH = 298;
export const COMPACT_WIDTH = 52;
export const COMPACT_HEIGHT = 28;
export function widthOf(node) {
  const spec=specFor(node);
  if(node.id===ENTRY) return 164;
  if(node.width!==undefined) return node.width;
  if(spec?.control) return node.role==='forLoop'?296:node.role==='sequence'?226:244;
  if(spec?.auto) return COMPACT_WIDTH;
  if(spec?.symbol) return spec.group==='logic' ? 196 : 224;
  if(flowNode(node)) return node.role==='call'?268:244;
  if(spec?.reader) return 214;
  if(spec?.conditional || spec?.variable) return 268;
  return WIDTH;
}
export const PIN_Y = 64;
export const ROW = 26;
// Each immutable graph revision shares node geometry across wires, cards and map.
const layouts = new WeakMap();
export function layoutOf(node,index) {
  if (!index) return measure(node);
  if (!layouts.has(index)) layouts.set(index,new WeakMap());
  const cache=layouts.get(index);
  if (!cache.has(node)) cache.set(node,measure(node,index));
  return cache.get(node);
}
function toolLayout(node,spec,index) {
  const pins=new Map();
  if(spec.control) {
    const top=48,fields=spec.inputs.filter(wired),outputs=arms(node);
    const row=node.role==='sequence'?30:36;
    const at=i=>top+15+i*row;
    fields.forEach((field,i)=>pins.set(field.key,at(i)));
    const arrows=new Map(outputs.map((key,i)=>[key,at(i)]));
    const complete=at(Math.max(outputs.length,fields.length))+3;
    arrows.set(EXEC,complete);
    return {pins,top,fields,arrows,out:at(1),height:complete+20};
  }
  if(spec.symbol) {
    const top=43, row=34;
    spec.inputs.forEach((f,i)=>pins.set(f.key,top+14+i*row));
    const out=top+14+(spec.inputs.length-1)*row/2;
    return {pins,top,out,fields:spec.inputs,height:top+row*spec.inputs.length+4+(index?.issues.has(node.id)?34:0)};
  }
  const top=spec.conditional || spec.variable ? 47 : 81;
  if(spec.media) pins.set(spec.media,PIN_Y);
  let y=top+(node.kind==='enum'?40:0)+(spec.variable?40:0);
  const fields=spec.inputs.map(field=>{
    const height=field.multiline==='long'?210:field.multiline?104:31;
    if(wired(field)) pins.set(field.key,y+height/2+(field.multiline?11:0));
    y+=height+9;
    return {...field,height};
  });
  const previewY=y+38;
  if(node.role==='compare') y+=189;
  else if(!spec.variable && node.kind==='text' && node.role!=='document') y+=85;
  else if(output(node) && spec.media) y+=node.kind==='audio'?61:169;
  if(index?.issues.has(node.id)) y+=37;
  const out=spec.variable ? y+15.5 : spec.conditional ? (node.kind==='text' ? previewY : y+15.5) : PIN_Y;
  return {pins,top,out,fields,height:y+44};
}

function measure(node, index) {
  const spec=specFor(node);
  if(spec?.auto) return {pins:new Map([[spec.inputs[0].key,COMPACT_HEIGHT/2]]),out:COMPACT_HEIGHT/2,height:COMPACT_HEIGHT};
  if(flowNode(node)) {
    const inputs=ports(node,'in',index?.flows), outputs=ports(node,'out',index?.flows);
    const pins=new Map(),outs=new Map();
    let y=47;
    for(const p of inputs) {pins.set(p.id,y+15);y+=36;}
    if(inputs.length && outputs.length) y+=6;
    for(const p of outputs) {outs.set(p.id,y+15);y+=36;}
    if(node.id===ENTRY) return {pins,outs,inputs,outputs,height:42};
    if(!inputs.length && !outputs.length) y+=36;
    return {pins,outs,inputs,outputs,height:y+7+(index?.issues.has(node.id)?36:0)};
  }
  if(spec?.reader) return {pins:new Map(),out:20,height:40};
  if(spec) return toolLayout(node,spec,index);
  if (combining(node)) {
    return { pins: new Map(node.parts.map((_,i) => [partKey(i), 96 + i * 40])),
      height: 181 + node.parts.length * 40 + (node.role === 'format' ? 24 : 0) };
  }
  if (!generating(node)) return { pins: new Map(), height: node.kind === 'text' ? 206 :
    node.asset ? node.kind==='audio'?182:290 : 258 };
  const refs = sockets(node).filter(k => k !== 'text' &&
    (k!=='audio' || node.kind!=='video' || index?.videoAudio?.has(node.id)));
  const pins = new Map(refs.map((k,i) => [k,PIN_Y + ROW * i]));
  const top = PIN_Y + (refs.length - 1) * ROW + 15;
  pins.set('text',top + 64);
  const fields = index?.fields.get(node.id) || [];
  const wired = new Set((index?.incoming.get(node.id) || []).map(portOf).filter(parameter));
  const prompts = fields.filter(f=>f.multiline);
  const options = fields.filter(f=>!f.multiline);
  const visible = options.filter(field => node.expanded || wired.has(field.port));
  for (const port of wired) if (!fields.some(f => f.port === port)) visible.push({ port, unsupported: true });
  prompts.forEach((field,i)=>pins.set(field.port,top + 176 + i*112));
  visible.forEach((field,i) => pins.set(field.port,top + 172 + prompts.length*112 + i * 40));
  const ignored=index?.fields.has(node.id) && !index.issues.has(node.id) ? ignoredFields(node,fields) : [];
  const height = top + 200 + prompts.length*112 + visible.length * 40 + (output(node) ? node.kind === 'audio' ? 61 : 169 : 0)
    + (index?.issues.has(node.id) || ignored.length ? 34 : 0);
  return { pins, height, top, fields:options, prompts, visible, ignored };
}
export const heightOf = (n,index) => layoutOf(n,index).height;

export const world = (point, view) => ({ x: (point.x - view.x) / view.z, y: (point.y - view.y) / view.z });
export const center = rect => ({ x: rect.width / 2, y: rect.height / 2 });
// Integer tenths avoid drift. Old boards may start between stops.
export function stepZoom(z, direction) {
  if (!direction) return z;
  const ticks = Math.round(z * 100) / 10; // Match the displayed percentage on legacy boards.
  const next = direction > 0 ? Math.floor(ticks) + 1 : Math.ceil(ticks) - 1;
  return clamp(next / 10, MIN_ZOOM, MAX_ZOOM);
}
export function zoom(view, point, z) {
  z = clamp(z, MIN_ZOOM, MAX_ZOOM);
  if (view.z === z) return view;
  const before = world(point, view);
  return { x: point.x - before.x * z, y: point.y - before.y * z, z };
}
// Cross-fade two aligned grids before their dots get close enough to crowd the canvas.
export function gridStyle(view, enabled = true) {
  const { x, y, z } = view;
  if (!enabled || z <= .4) return { backgroundImage: 'none' };
  const fade = (from, to) => {
    const t = clamp((z - from) / (to - from), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const opacity = fade(.4, .95) * .72;
  const detail = fade(.78, 1);
  const images = [], sizes = [], positions = [];
  function layer(step, weight) {
    const percent = Math.round(100 * opacity * weight);
    if (!percent) return;
    const pitch = step * z;
    images.push('radial-gradient(circle, color-mix(in srgb, var(--dot) ' + percent + '%, transparent) .8px, transparent 1.12px)');
    sizes.push(pitch + 'px ' + pitch + 'px');
    positions.push((x - pitch / 2) + 'px ' + (y - pitch / 2) + 'px');
  }
  layer(64, 1 - detail);
  layer(32, detail);
  return { backgroundImage: images.join(',') || 'none', backgroundSize: sizes.join(','), backgroundPosition: positions.join(',') };
}
export function bounds(nodes,index) {
  const x = Math.min(...nodes.map(n => n.x)), y = Math.min(...nodes.map(n => n.y));
  const right = Math.max(...nodes.map(n => n.x + widthOf(n)));
  const bottom = Math.max(...nodes.map(n => n.y + (n.height??heightOf(n,index))));
  return { x, y, width: right - x, height: bottom - y };
}
export function fit(nodes, rect, index) {
  if (!nodes.length) return { x: 0, y: 0, z: 1 };
  const area = bounds(nodes,index);
  const pad = Math.min(84, rect.width * .11);
  const limit = Math.min((rect.width - pad * 2) / area.width, (rect.height - 110) / area.height);
  const z = clamp(Math.floor(limit * 10) / 10, MIN_ZOOM, 1);
  return { x: Math.round(rect.width / 2 - (area.x + area.width / 2) * z),
    y: Math.round((rect.height - 18) / 2 - (area.y + area.height / 2) * z), z };
}
export function arrange(board, index) {
  const { nodes } = index;
  const copy=links=>new Map([...links].map(([id,edges])=>[id,[...edges]]));
  const incoming=copy(index.incoming), outgoing=copy(index.outgoing);
  const included=new Set(board.nodes.map(n=>n.id));
  for(const edge of board.exec || []) {
    if(!included.has(edge.from) || !included.has(edge.to)) continue;
    // Contradictory execution order is reported by the run check. Keep the
    // layout acyclic while the user is still wiring the two graphs.
    const seen=new Set([edge.to]);
    for(const id of seen) for(const e of outgoing.get(id)) seen.add(e.to);
    if(seen.has(edge.from)) continue;
    incoming.get(edge.to).push(edge);
    outgoing.get(edge.from).push(edge);
  }
  const depth = new Map(), placed = new Map();
  function level(id) {
    if (!depth.has(id)) depth.set(id, Math.max(-1, ...incoming.get(id).map(e => level(e.from))) + 1);
    return depth.get(id);
  }
  // Give each connected component its own rows. Independent workflows
  // cannot cross even if the source cards were dragged into reverse order.
  // Leave room between vertically stacked tasks for a result to arrive
  // without covering the next task's header.
  const space=n=>heightOf(n,index)+(!output(n) && (generating(n) || specFor(n)?.media && n.role!=='compare')
    && n.kind!=='text' ? n.kind==='audio'?61:169 : 0);
  let top = 0;
  for (const root of [...board.nodes].sort((a,b) => a.y - b.y)) {
    if (placed.has(root.id)) continue;
    const group = new Set([root.id]), columns = [];
    for (const id of group) {
      for (const e of incoming.get(id)) group.add(e.from);
      for (const e of outgoing.get(id)) group.add(e.to);
      (columns[level(id)] ??= []).push(nodes.get(id));
    }
    const gap = 56;
    const widths=columns.map(col=>Math.max(...col.map(widthOf)));
    const offsets=[0];
    for(let i=1;i<columns.length;i++) {
      const gutter=widths[i]===COMPACT_WIDTH || widths[i-1]===COMPACT_WIDTH ? 54 : 108;
      offsets.push(offsets[i-1]+widths[i-1]+gutter);
    }
    const heights = columns.map(col => col.reduce((h,n) => h + gap + space(n), -gap));
    const height = Math.max(...heights);
    const chain = columns.every(col => col.length === 1);
    // Place downstream cards first. Sort their sources by the actual target
    // sockets, including the numbered text parts and the reference order.
    for (let x = columns.length - 1; x >= 0; x--) {
      const col = columns[x];
      const desired = new Map();
      for (const node of col) {
        const edges = outgoing.get(node.id);
        if (!edges.length) continue;
        const points = edges.map(e => {
          const target = placed.get(e.to);
          const pin = socketPoint(target, 'in', portOf(e), index);
          return pin.y + incoming.get(e.to).indexOf(e) / (incoming.get(e.to).length + 1);
        });
        desired.set(node.id, points.reduce((sum,y) => sum + y, 0) / points.length);
      }
      col.sort((a,b) => (desired.get(a.id) ?? Infinity) - (desired.get(b.id) ?? Infinity) || a.y - b.y);
      let y = chain && widths[x]!==COMPACT_WIDTH ? top : top + (height - heights[x]) / 2;
      for (const node of col) {
        const left=offsets[x]+(widths[x]-widthOf(node))/2;
        if(chain && specFor(node)?.auto && desired.has(node.id)) y=desired.get(node.id)-COMPACT_HEIGHT/2;
        placed.set(node.id, { ...node, x:left, y:Math.round(y) });
        y += space(node) + gap;
      }
    }
    top += height + gap;
  }
  return { ...board, nodes: board.nodes.map(n => placed.get(n.id)) };
}
export function socketPoint(node, side, port, index) {
  const layout=layoutOf(node,index);
  if(execPort(port)) return {x:node.x+(side==='out'?widthOf(node):0),
    y:node.y+(side==='out'?layout.arrows?.get(port) ?? 20:20)};
  const y=(side==='out' ? layout.outs?.get(port) ?? layout.out : layout.pins.get(port)) ?? PIN_Y;
  return { x: node.x + (side === 'out' ? widthOf(node) : 0), y: node.y + y };
}
export function curve(a, b, clip) {
  const reach = clamp(Math.abs(a.x - b.x) * .46 + Math.abs(a.y - b.y) * .14, 52, 320);
  const dx = b.x>a.x ? Math.min(reach,(b.x-a.x)/2) : reach;
  const pen=wirePath(clip);
  pen.cubic(a.x,a.y,a.x+dx,a.y,b.x-dx,b.y,b.x,b.y);
  return pen.path;
}
// A wire skipping a column should still be visible and selectable. For
// forward runs, look for the nearest clear horizontal lane between cards.
// Keep normal short links and freehand drags as the original cubic curve.
export function wireRoute(a,b,nodes,index) {
  return wireRouter(nodes,index)(a,b);
}

// Many wires start and end on the same columns. Build sorted obstacle
// intervals once per column pair, with a bounded cache for irregular layouts.
export function wireRouter(nodes,index,clip) {
  let boxes;
  const spans=new Map();
  function corridor(from,to) {
    const key=from+':'+to;
    if(spans.has(key)) return spans.get(key);
    boxes ||= nodes.map(n=>({left:n.x,right:n.x+widthOf(n),top:n.y-18,bottom:n.y+heightOf(n,index)+18}))
      .sort((a,b)=>a.top-b.top);
    let left=to,right=from;
    const lanes=[];
    for(const box of boxes) {
      if(box.left<from+44 || box.right>to-44) continue;
      left=Math.min(left,box.left);
      right=Math.max(right,box.right);
      const last=lanes.at(-1);
      // Touching boundaries still permit a wire exactly between the cards.
      if(last && box.top<last.bottom) last.bottom=Math.max(last.bottom,box.bottom);
      else lanes.push({top:box.top,bottom:box.bottom});
    }
    const data={left,right,lanes};
    if(spans.size<64) spans.set(key,data);
    return data;
  }
  function firstAbove(lanes,y) {
    let low=0,high=lanes.length;
    while(low<high) {
      const middle=(low+high)>>>1;
      if(lanes[middle].bottom<=y) low=middle+1;
      else high=middle;
    }
    return lanes[low];
  }
  return (a,b)=>{
    let x=(a.x+b.x)/2,y=(a.y+b.y)/2;
    const direct=()=>({x,y,path:curve(a,b,clip)});
    if(b.x-a.x<WIDTH+88) return direct();
    const {left,right,lanes}=corridor(a.x,b.x);
    const crossing=firstAbove(lanes,Math.min(a.y,b.y));
    if(!crossing || crossing.top>=Math.max(a.y,b.y)) return direct();
    const middle=firstAbove(lanes,y);
    if(middle && middle.top<y) y=y-middle.top<=middle.bottom-y ? middle.top : middle.bottom;
    const p=Math.min(a.x+60,left-12),q=Math.max(b.x-60,right+12);
    x=(p+q)/2;
    const u=(a.x+p)/2,v=(b.x+q)/2;
    const pen=wirePath(clip);
    pen.cubic(a.x,a.y,u,a.y,u,y,p,y);
    pen.horizontal(p,y,q);
    pen.cubic(q,y,v,y,v,b.y,b.x,b.y);
    return {x,y,path:pen.path};
  };
}
export function conversionSpot(index,source,target,port,out) {
  const a=socketPoint(source,'out',out || source.kind,index), b=socketPoint(target,'in',port,index);
  const center={x:(a.x+b.x-COMPACT_WIDTH)/2,y:(a.y+b.y-COMPACT_HEIGHT)/2};
  const obstacles=[...index.nodes.values()].map(n=>({
    left:n.x-COMPACT_WIDTH-12,right:n.x+widthOf(n)+12,top:n.y-COMPACT_HEIGHT-8,bottom:n.y+heightOf(n,index)+8
  }));
  const options=[center,{x:a.x+24,y:a.y-COMPACT_HEIGHT/2},{x:b.x-COMPACT_WIDTH-24,y:b.y-COMPACT_HEIGHT/2}];
  for(const r of obstacles) if(r.left<center.x && center.x<r.right) {
    options.push({x:center.x,y:r.top},{x:center.x,y:r.bottom});
  }
  options.sort((p,q)=>Math.hypot(p.x-center.x,p.y-center.y)-Math.hypot(q.x-center.x,q.y-center.y));
  return options.find(({x,y})=>!obstacles.some(r=>x>r.left && x<r.right && y>r.top && y<r.bottom)) || center;
}
// Reserve the actual card rectangle. A short reader can fit directly above
// a parameter even when its preferred position is occupied by the definition.
export function vacantSpot(index,node,point) {
  const w=widthOf(node),h=heightOf(node,index);
  const obstacles=[...index.nodes.values()].map(n=>({
    left:n.x-w-32,right:n.x+widthOf(n)+32,top:n.y-h-20,bottom:n.y+heightOf(n,index)+20
  }));
  const candidates=[point];
  for(const {left,right,top,bottom} of obstacles) {
    if(point.x>left && point.x<right) candidates.push({x:point.x,y:top},{x:point.x,y:bottom});
    if(point.y>top && point.y<bottom) candidates.push({y:point.y,x:left},{y:point.y,x:right});
  }
  const distance=p=>Math.abs(p.x-point.x)+Math.abs(p.y-point.y);
  const best=candidates.sort((a,b)=>distance(a)-distance(b)).find(({x,y})=>
    !obstacles.some(box=>x>box.left && x<box.right && y>box.top && y<box.bottom));
  return {x:Math.round(best.x),y:Math.round(best.y)};
}

export function freeSpot(nodes, point) {
  let { x, y } = point;
  for (let i = 0; i < 24 && nodes.some(n => Math.abs(n.x - x) < 84 && Math.abs(n.y - y) < 84); i++) {
    x += 44; y += 38;
  }
  return { x: Math.round(x), y: Math.round(y) };
}
export function intersect(node, box, index) {
  return node.x <= box.x + box.width && node.x + widthOf(node) >= box.x && node.y <= box.y + box.height && node.y + heightOf(node,index) >= box.y;
}
