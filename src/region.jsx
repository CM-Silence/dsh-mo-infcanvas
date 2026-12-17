import React from 'react';
import { findModel } from '../lib/graph.js';
import { supportsRegion } from '../lib/capabilities.js';
import { regionSource } from './model-features.jsx';
import { Button } from './icons.jsx';

const maxPixels = 4096 * 4096;
const maxSide = 8192;
const fits = (w,h) => w>0 && h>0 && w<=maxSide && h<=maxSide && w*h<=maxPixels;
const error = code => Object.assign(new Error(code),{code});
const color = '#ff536f';
const sides = ['top','right','bottom','left'];
const maxStrokes = 64, maxPoints = 1024;

function surface(width,height) {
  if (!fits(width,height)) throw error('regionTooLarge');
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  return canvas;
}
function png(canvas,maxBytes=15*1024*1024) {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if(!blob || blob.size>maxBytes) reject(error(blob?'tooLarge':'badMask'));
    else resolve(blob);
  },'image/png'));
}

// Convert in stripes so a large mask does not allocate a second full-sized
// ImageData buffer. Let the UI process cancellation during long conversions.
async function convert(canvas,format,reading,signal) {
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  let empty=true,full=true,last=performance.now();
  for(let y=0;y<canvas.height;y+=128) {
    signal.throwIfAborted();
    const image=ctx.getImageData(0,y,canvas.width,Math.min(128,canvas.height-y));
    const data=image.data;
    for(let i=0;i<data.length;i+=4) {
      const on=reading ? format==='alpha' ? data[i+3]<128 : (data[i]>127)===(format==='white') : data[i+3]>127;
      if(on) empty=false; else full=false;
      if(reading) {
        data[i]=255; data[i+1]=83; data[i+2]=111; data[i+3]=on?255:0;
      } else {
        data[i]=data[i+1]=data[i+2]=format==='alpha' ? 0 : on===(format==='white') ? 255 : 0;
        data[i+3]=format==='alpha' && on ? 0 : 255;
      }
    }
    ctx.putImageData(image,0,y);
    if(performance.now()-last>12) {
      await new Promise(resolve=>setTimeout(resolve,0));
      last=performance.now();
    }
  }
  if(!reading && (empty || full)) throw error('badMask');
}

function paint(canvas,stroke,from=0) {
  const ctx=canvas.getContext('2d');
  ctx.globalCompositeOperation=stroke.erase?'destination-out':'source-over';
  ctx.lineCap='round';
  ctx.lineJoin='round';
  ctx.lineWidth=stroke.size;
  ctx.strokeStyle=color;
  const pts=stroke.points;
  const [x,y]=pts[from];
  ctx.beginPath();
  ctx.moveTo(x,y);
  if(pts.length===1) ctx.lineTo(x+.01,y);
  for(let i=from+1;i<pts.length;i++) ctx.lineTo(...pts[i]);
  ctx.stroke();
  ctx.globalCompositeOperation='source-over';
}

export function RegionDialog({ui,node,modal,close}) {
  const {editor,t}=ui;
  const {source,format,kind}=modal;
  const expand=kind==='outpaint';
  const canvas=React.useRef(null);
  const original=React.useRef(null);
  const seed=React.useRef(null);
  const strokes=React.useRef([]);
  const drag=React.useRef(null);
  const abort=React.useRef(null);
  const [size,setSize]=React.useState(null);
  const [pads,setPads]=React.useState({top:0,right:0,bottom:0,left:0});
  const [brush,setBrush]=React.useState(32);
  const [erase,setErase]=React.useState(false);
  const [revision,setRevision]=React.useState(0);
  const [busy,setBusy]=React.useState(false);
  const [issue,setIssue]=React.useState('');
  const model=findModel(editor.catalog,node);
  const ready=supportsRegion(model,kind,format) && regionSource(editor,node)===source;
  const w=(size?.w||0)+pads.left+pads.right;
  const h=(size?.h||0)+pads.top+pads.bottom;
  const warning=!ready?'canvasModeChanged':issue || (size && !fits(w,h)?'regionTooLarge':'');

  React.useEffect(()=>{
    const controller=new AbortController();
    const signal=controller.signal;
    abort.current=controller;
    const load=async asset=>{
      const image=new Image();
      image.src=editor.api.file('image',asset);
      await image.decode();
      signal.throwIfAborted();
      return image;
    };
    (async()=>{
      const image=await load(source);
      const w=image.naturalWidth,h=image.naturalHeight;
      if(!fits(w,h)) throw error('regionTooLarge');
      original.current=image;
      if(expand) {
        const x=Math.max(1,Math.round(w/8)),y=Math.max(1,Math.round(h/8));
        const old=node.region;
        const previous=old?.mode===kind && old.source===source && old.pads;
        setPads(previous || {left:x,right:x,top:y,bottom:y});
      } else {
        const layer=canvas.current;
        layer.width=w;
        layer.height=h;
        const old=node.region;
        if(old?.mode===kind && old.source===source) {
          const previous=await load(old.mask);
          if(previous.naturalWidth!==w || previous.naturalHeight!==h) throw error('badMask');
          const base=surface(w,h);
          base.getContext('2d',{willReadFrequently:true}).drawImage(previous,0,0);
          await convert(base,old.format,true,signal);
          signal.throwIfAborted();
          seed.current=base;
          layer.getContext('2d').drawImage(base,0,0);
        }
        setBrush(Math.max(2,Math.round(Math.min(w,h)/16)));
      }
      setSize({w,h});
    })().catch(e=>{if(!signal.aborted) setIssue(typeof e.code==='string'?e.code:'fileMissing');});
    return ()=>{controller.abort();original.current=null;seed.current=null;};
  },[source,kind,editor]);

  function redraw() {
    drag.current=null;
    const layer=canvas.current;
    const ctx=layer.getContext('2d');
    ctx.clearRect(0,0,layer.width,layer.height);
    if(seed.current) ctx.drawImage(seed.current,0,0);
    for(const stroke of strokes.current) paint(layer,stroke);
    setRevision(strokes.current.length);
    setIssue('');
  }
  function startStroke(layer,stroke) {
    // Keep the visible mask intact. Fold old segments into one bitmap so
    // a long session cannot accumulate an unbounded vector undo history.
    if(strokes.current.length>=maxStrokes) {
      seed.current ||= surface(layer.width,layer.height);
      for(const old of strokes.current.splice(0,maxStrokes/2)) paint(seed.current,old);
    }
    drag.current=stroke;
    strokes.current.push(stroke);
    setRevision(strokes.current.length);
    return stroke;
  }
  function draw(e,begin) {
    if(!size || busy || !ready || e.button>0 || begin && drag.current) return;
    const layer=canvas.current;
    if(begin) {
      layer.setPointerCapture(e.pointerId);
      startStroke(layer,{pointer:e.pointerId,size:brush,erase,points:[]});
      setIssue('');
    }
    let stroke=drag.current;
    if(!stroke || stroke.pointer!==e.pointerId) return;
    const rect=layer.getBoundingClientRect();
    if(!rect.width || !rect.height) return;
    if(stroke.points.length>=maxPoints) stroke=startStroke(layer,{...stroke,points:[stroke.points.at(-1)]});
    stroke.points.push([(e.clientX-rect.left)*layer.width/rect.width,(e.clientY-rect.top)*layer.height/rect.height]);
    paint(layer,stroke,Math.max(0,stroke.points.length-2));
  }
  async function apply() {
    if(busy || !ready || !size || !fits(w,h) || editor.locked) return;
    const signal=abort.current.signal;
    const upload=async blob=>{
      signal.throwIfAborted();
      return (await editor.api.upload('image',blob,signal)).asset;
    };
    setBusy(true);
    setIssue('');
    try {
      const layer=surface(w,h);
      const ctx=layer.getContext('2d',{willReadFrequently:true});
      let base;
      if(expand) {
        if(w===size.w && h===size.h) throw error('badMask');
        ctx.drawImage(original.current,pads.left,pads.top);
        base=await png(layer);
        ctx.fillStyle=color;
        ctx.fillRect(0,0,w,h);
        ctx.clearRect(pads.left,pads.top,size.w,size.h);
      } else ctx.drawImage(canvas.current,0,0);
      await convert(layer,format,false,signal);
      const mask=await png(layer,format==='alpha'?4*1024*1024-1:undefined);
      const region={mode:kind,source,format,mask:await upload(mask)};
      if(base) {
        region.base=await upload(base);
        region.pads=pads;
      }
      signal.throwIfAborted();
      const current=editor.getNode(node.id);
      if (!current || editor.locked || regionSource(editor,current)!==source) throw error('regionSourceChanged');
      if (!supportsRegion(findModel(editor.catalog,current),kind,format)) throw error('canvasModeChanged');
      if(editor.patch(node.id,{region})) close();
    } catch(e) {
      if(!signal.aborted) setIssue(typeof e.code==='string'?e.code:'badMask');
    } finally {if(!signal.aborted)setBusy(false);}
  }

  return <>
    <p className="mi-detail">{t(expand?'extendGuide':'paintGuide')}</p>
    {!size && !issue && <p role="status">{t('loading')}</p>}
    <div className="mi-paint-stage" hidden={!size}>
      <div style={{aspectRatio:w+'/'+h,width:'min(100%, '+(h?44*w/h:0)+'vh)'}}>
        {size && <img alt={t('image')} draggable="false" src={editor.api.file('image',source)}
          style={{left:pads.left/w*100+'%',top:pads.top/h*100+'%',width:size.w/w*100+'%',height:size.h/h*100+'%'}}/>}
        {!expand && <canvas ref={canvas} aria-label={t('inpaint')}
          onPointerDown={e=>draw(e,true)} onPointerMove={e=>draw(e,false)}
          onLostPointerCapture={()=>{drag.current=null;}}/>}
      </div>
    </div>
    {size && (expand ? <div className="mi-pad-grid">
      {sides.map(side=><label key={side}>{t('pad'+side)}<input type="number" inputMode="numeric" min={0} max={maxSide}
        value={pads[side]||''} placeholder="0" disabled={busy}
        onChange={e=>{setIssue('');setPads({...pads,[side]:Math.min(maxSide,Math.max(0,Math.round(Number(e.target.value))))});}}/></label>)}
    </div> : <div className="mi-cap-actions mi-brushes">
      <Button icon="edit" label={t('brush')} disabled={busy} aria-pressed={!erase} onClick={()=>setErase(false)}>{t('brush')}</Button>
      <Button label={t('eraser')} disabled={busy} aria-pressed={erase} onClick={()=>setErase(true)}>{t('eraser')}</Button>
      <input type="range" aria-label={t('brushSize')} min={1} max={Math.max(8,Math.ceil(Math.min(w,h)/2))} value={brush} disabled={busy}
        onChange={e=>setBrush(Number(e.target.value))}/>
      <small>{brush} px</small>
      <Button icon="undo" label={t('undo')} disabled={busy || !revision} onClick={()=>{strokes.current.pop();redraw();}}/>
      <Button label={t('clearMask')} disabled={busy} onClick={()=>{seed.current=null;strokes.current=[];redraw();}}>{t('clearMask')}</Button>
    </div>)}
    {/* The dialog is centered. Hold the space when a new stroke clears an
        empty-mask warning, otherwise the canvas moves under the pointer. */}
    <p className="mi-problem mi-paint-notice" role={warning?'alert':undefined}
      style={{visibility:warning?'visible':'hidden'}}>{t(warning||'badMask')}</p>
    <footer>
      {size && <small>{w} × {h} px</small>}
      <Button label={t('cancel')} onClick={close}>{t('cancel')}</Button>
      <Button label={t('apply')} className="mi-primary" disabled={!size || busy || !ready || !fits(w,h) || editor.locked}
        onClick={apply}>{t(busy?'saving':'apply')}</Button>
    </footer>
  </>;
}
