// MOSS layout prompts use integer absolute coordinates about the center.
// The editor stores fractions for resizing. Keep any additional JSON keys
// when reopening an existing prompt, e.g. per-item palettes.
export const maxLayoutItems = 32;
export const clampUnit = n=>Math.max(0,Math.min(1,n));
export function dimensions(input) {
  const m=/^([1-9]\d{0,3})[x:]([1-9]\d{0,3})$/.exec(input);
  if(m) return {width:Number(m[1]),height:Number(m[2])};
}
export function layoutSizes(model,selected) {
  const sizes=new Set((model?.sizes||[]).filter(dimensions));
  if(model?.customSize) {
    if(dimensions(selected)) sizes.add(selected);
    for(const size of ['1024x1024','1280x768','768x1280','1152x896','896x1152']) sizes.add(size);
  }
  return [...sizes];
}
export function boxCoords(start,end) {
  const [a,b]=start.map(clampUnit),[c,d]=end.map(clampUnit);
  return [Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)];
}
export function translateBox([x1,y1,x2,y2],dx,dy) {
  dx=Math.max(-x1,Math.min(1-x2,dx));
  dy=Math.max(-y1,Math.min(1-y2,dy));
  return [x1+dx,y1+dy,x2+dx,y2+dy].map(clampUnit);
}
// Prefer a vacant, reasonably large box. If the page is full, start
// somewhere visible without disturbing the user's existing arrangement.
export function suggestBox(items) {
  let best,score=Infinity;
  for(const [w,h] of [[.68,.4],[.4,.36],[.28,.24],[.18,.16]]) {
    for (const y of [.06,(1-h)/2,.94-h]) for (const x of [(1-w)/2,.06,.94-w]) {
      let overlap=0;
      for(const {rect:[l,t,r,b]} of items) {
        overlap+=Math.max(0,Math.min(x+w,r)-Math.max(x,l))*Math.max(0,Math.min(y+h,b)-Math.max(y,t));
      }
      const weight=overlap/(w*h);
      if(weight<score) { best=[x,y,x+w,y+h]; score=weight; }
      if(!score) return best;
    }
  }
  return best;
}
export function toBox(rect,{width,height}) {
  const [left,top,right,bottom]=rect;
  const x=v=>Math.min(Math.floor(width/2),Math.round((v-.5)*width));
  const y=v=>Math.min(Math.floor(height/2),Math.round((v-.5)*height));
  return [y(top),x(left),y(bottom),x(right)];
}
export function readLayout(prompt,{width,height}) {
  if(!prompt.trim().startsWith('{')) return {extra:{},summary:{caption:prompt,canvas:'single'},items:[]};
  let parsed;
  try { parsed=JSON.parse(prompt); } catch {return;}
  if(parsed?.bbox_coord_space!=='abs_centralized' || parsed.bbox_format!=='yxyx'
      || typeof parsed.summary?.caption!=='string' || !Array.isArray(parsed.items) || parsed.items.length>maxLayoutItems) return;
  const {summary,items,...extra}=parsed;
  // The writer supplies both fields. Keeping them in extra would move
  // them to the front on reopen, invalidating an unchanged prompt.
  delete extra.bbox_coord_space;
  delete extra.bbox_format;
  const rows=[];
  for(const row of items) {
    if(!Array.isArray(row?.bbox) || row.bbox.length!==4 || !row.bbox.every(Number.isInteger)
        || !['text','object'].includes(row.label) || typeof row.caption!=='string'
        || row.label==='text' && typeof row.text!=='string') return;
    const {bbox,label,caption,text,...meta}=row;
    const [t,l,b,r]=bbox;
    if(l>=r || t>=b || l<-width/2 || t<-height/2 || r>width/2 || b>height/2) return;
    rows.push({label,caption,text:label==='text'?text:'',meta,
      rect:[l/width+.5,t/height+.5,r/width+.5,b/height+.5]});
  }
  return {extra,summary,items:rows};
}
export function writeLayout(layout,size) {
  if(!layout?.summary.caption.trim() || !layout.items.length || layout.items.length>maxLayoutItems) return;
  const items=[];
  for(const {rect,label,text,caption,meta} of layout.items) {
    const bbox=toBox(rect,size);
    if(!caption.trim() || label==='text' && !text?.trim() || bbox[0]>=bbox[2] || bbox[1]>=bbox[3]
        || !rect.every(v=>Number.isFinite(v)&&v>=0&&v<=1)) return;
    items.push({...meta,label,caption,...(label==='text' && {text}),bbox});
  }
  return JSON.stringify({...layout.extra,summary:layout.summary,items,bbox_coord_space:'abs_centralized',bbox_format:'yxyx'});
}
