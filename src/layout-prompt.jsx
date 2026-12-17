import React from 'react';
import { Button } from './icons.jsx';
import { MAX_PROMPT, findModel } from '../lib/graph.js';
import { modelFeatures } from '../lib/capabilities.js';
import { wireAt } from '../lib/fields.js';
import { dimensions, layoutSizes, boxCoords, translateBox, suggestBox, toBox, maxLayoutItems, readLayout, writeLayout } from '../lib/layout-prompt.js';

export function layoutReady(node,model,index) {
  return !!model && modelFeatures(model).includes('layout') && !node.presetId &&
    !['text','size','aspect','tier','negative'].some(key=>wireAt(index,node.id,key)) &&
    !node.negative && !index.incoming.get(node.id)?.some(e=>e.kind==='image') &&
    !!layoutSizes(model,node.size).length;
}

const itemAt=rect=>({rect,label:'object',caption:'',text:''});
const pct=n=>n*100+'%';
export function LayoutPrompt({ui,node,close}) {
  const {editor,t}=ui;
  const model=findModel(editor.catalog,node);
  const choices=layoutSizes(model,node.size);
  const [value,setValue]=React.useState(()=>choices.includes(node.size)?node.size:choices[0]);
  const size=dimensions(value);
  const [layout,setLayout]=React.useState(()=>size && readLayout(node.prompt,size));
  const [active,setActive]=React.useState(0);
  const gesture=React.useRef(null);
  const [draft,setDraft]=React.useState(null);
  const [initial]=React.useState(()=>[node.providerId,node.model,node.prompt,node.size]);
  const ready=layoutReady(node,model,editor.graph) && choices.includes(value) &&
    initial.every((v,i)=>v===[node.providerId,node.model,node.prompt,node.size][i]);
  if(!layout || !ready) return <p role="alert" className="mi-problem">{t(!layout?'layoutInvalid':'layoutLocked')}</p>;
  const {width,height}=size;
  const selected=layout.items[active];
  const hasSpace=layout.items.length<maxLayoutItems;
  const result=writeLayout(layout,size);
  const large=result && result.length>MAX_PROMPT;
  const edit=(fields,index=active)=>setLayout(prev=>({...prev,
    items:prev.items.map((item,i)=>i===index?{...item,...fields}:item)}));
  const add=rect=>{
    if(!hasSpace) return;
    setActive(layout.items.length);
    setLayout(prev=>({...prev,items:[...prev.items,itemAt(rect)]}));
  };
  function coords(e) {
    const bounds=e.currentTarget.getBoundingClientRect();
    return [(e.clientX-bounds.x)/bounds.width,(e.clientY-bounds.y)/bounds.height];
  }
  function start(e) {
    if(e.button!==0 || gesture.current || editor.locked) return;
    const box=e.target.closest('[data-layout-item]');
    const index=box?Number(box.dataset.layoutItem):-1;
    if(index<0 && !hasSpace) return;
    if(index>=0) setActive(index);
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current={pointer:e.pointerId,origin:coords(e),index,rect:layout.items[index]?.rect,resize:!!e.target.closest('[data-resize]')};
  }
  function drag(e,finish=false) {
    const g=gesture.current;
    if(!g || g.pointer!==e.pointerId) return;
    const point=coords(e);
    const rect=g.index<0 ? boxCoords(g.origin,point) :
      g.resize ? boxCoords(g.rect.slice(0,2),point) : translateBox(g.rect,point[0]-g.origin[0],point[1]-g.origin[1]);
    if(!finish) return setDraft({index:g.index,rect});
    gesture.current=null;
    setDraft(null);
    if((rect[2]-rect[0])*width<1 || (rect[3]-rect[1])*height<1) return;
    if(g.index<0) add(rect);
    else edit({rect},g.index);
  }
  const boxes=draft?.index===-1 ? [...layout.items,itemAt(draft.rect)] : layout.items;
  return <>
    <p className="mi-detail">{t('layoutGuide')}</p>
    <div className="mi-compose-head">
      <label>{t('size')} <select value={value} onChange={e=>setValue(e.target.value)}>
        {choices.map(v=><option key={v}>{v}</option>)}
      </select></label>
      <Button label={t('layoutAdd')} icon="add" disabled={!hasSpace}
          onClick={()=>add(suggestBox(layout.items))}>{t('layoutAdd')}</Button>
    </div>
    <div className="mi-compose-body">
      <div className="mi-compose-preview">
        <div className="mi-compose-page" style={{aspectRatio:width+'/'+height,width:'min(100%, '+(40*width/height)+'vh)'}}
          onPointerDown={start} onPointerMove={e=>drag(e)} onPointerUp={e=>drag(e,true)}
          onLostPointerCapture={()=>{gesture.current=null;setDraft(null);}}>
          {boxes.map((row,i)=>{
            const [l,top,r,b]=draft?.index===i ? draft.rect : row.rect;
            return <button key={i} data-layout-item={i} type="button"
              className={i===active?'is-active':''} aria-pressed={i===active}
              onClick={()=>setActive(i)} onKeyDown={e=>{
                const delta={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
                if(!delta) return;
                e.preventDefault();
                const [x,y]=delta.map(d=>d*(e.shiftKey?10:1));
                edit({rect:translateBox(row.rect,x/width,y/height)},i);
              }}
              style={{left:pct(l),top:pct(top),width:pct(r-l),height:pct(b-top)}}>
              <span>{i+1} · {row.label==='text'?row.text||t('text'):row.caption||t('layoutObject')}</span>
              <i data-resize="1"/>
            </button>;
          })}
        </div>
      </div>
      <div className="mi-compose-fields">
        <label>{t('layoutSummary')}<textarea rows={3} value={layout.summary.caption} maxLength={MAX_PROMPT}
          onChange={e=>setLayout({...layout,summary:{...layout.summary,caption:e.target.value}})}/></label>
        {selected && <>
          <div className="mi-compose-head">
            <select aria-label={t('capRegion')} value={active} onChange={e=>setActive(Number(e.target.value))}>
              {layout.items.map((_,i)=><option key={i} value={i}>{i+1} / {layout.items.length}</option>)}
            </select>
            <select value={selected.label} aria-label={t('layoutType')} onChange={e=>edit({label:e.target.value})}>
              <option value="object">{t('layoutObject')}</option><option value="text">{t('text')}</option>
            </select>
            <Button icon="trash" label={t('delete')} onClick={()=>{
              setLayout({...layout,items:layout.items.filter((_,i)=>i!==active)});
              setActive(Math.max(0,active-1));
            }}/>
          </div>
          {selected.label==='text' && <label>{t('text')}<input value={selected.text} maxLength={MAX_PROMPT} onChange={e=>edit({text:e.target.value})}/></label>}
          <label>{t('layoutDescription')}<textarea rows={3} maxLength={MAX_PROMPT} value={selected.caption}
            onChange={e=>edit({caption:e.target.value})}/></label>
          <small>yxyx · {toBox(draft?.index===active?draft.rect:selected.rect,size).join(', ')}</small>
        </>}
      </div>
    </div>
    <footer>
      <small role="status">{large?t('tooLarge'):result?result.length+' / '+MAX_PROMPT:t('layoutRequired')}</small>
      <Button label={t('cancel')} onClick={close}>{t('cancel')}</Button>
      <Button label={t('apply')} className="mi-primary" disabled={!result||large||editor.locked||!!draft}
        onClick={()=>{if(editor.patch(node.id,{size:value,aspect:'',tier:'',prompt:result}))close();}}>{t('apply')}</Button>
    </footer>
  </>;
}
