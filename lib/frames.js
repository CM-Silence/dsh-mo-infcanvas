export const MAX_FRAMES=160;
export const FRAME_MIN={width:240,height:110};
export const FRAME_MAX=2000000;
export const tints=['#699bf7','#50bfa4','#ab88ef','#ec9f4f','#eb778f','#93a2ba'];
export function readFrames(raw,assert,nodes){
  if (raw===undefined) return [];
  assert(Array.isArray(raw) && raw.length<=MAX_FRAMES);
  const ids=new Set(nodes.keys());
  return raw.map(frame=>{
    assert(frame && typeof frame.id==='string' && /^[\w-]{1,100}$/.test(frame.id) && !ids.has(frame.id));
    const {id,x,y,width,height,title,note='',color}=frame;
    assert([x,y].every(v=>Number.isFinite(v) && Math.abs(v)<1e8) &&
      [width,height].every(v=>Number.isFinite(v) && v<=FRAME_MAX) &&
      width>=FRAME_MIN.width && height>=FRAME_MIN.height &&
      typeof title==='string' && title.length<=120 && typeof note==='string' && note.length<=2000 &&
      Number.isInteger(color) && color>=0 && color<tints.length);
    ids.add(id);
    return {id,x,y,width,height,title,note,color};
  });
}
