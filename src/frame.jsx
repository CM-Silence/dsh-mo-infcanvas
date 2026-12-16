import React from 'react';
import { tints } from '../lib/frames.js';
import { Button, Icon } from './icons.jsx';

function InlineField({ui,frame,edit}) {
  const {editor,t}=ui;
  const ref=React.useRef(null);
  const cancel=React.useRef(false);
  const title=edit.field==='title';
  const Control=title?'input':'textarea';
  React.useLayoutEffect(()=>{ref.current.focus({preventScroll:true});ref.current.select();},[]);
  return <Control ref={ref} defaultValue={frame[edit.field]} aria-label={t(title?'rename':'frameNote')}
    className={title?'mi-frame-title':'mi-frame-note'} maxLength={title?120:2000} rows={title?undefined:1}
    onPointerDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()}
    onKeyDown={e=>{
      e.stopPropagation();
      if(e.nativeEvent.isComposing || !(e.key==='Escape' || e.key==='Enter' && (title || !e.shiftKey))) return;
      e.preventDefault();
      cancel.current=e.key==='Escape';
      e.currentTarget.blur();
      ui.focus();
    }}
    onBlur={e=>{
      const value=e.currentTarget.value.trim() || (title?frame.title:'');
      if(!cancel.current && value!==frame[edit.field]) editor.patchFrame(frame.id,{[edit.field]:value},edit.group);
      ui.editFrame(null);
    }}/>;
}

export function Frame({ui,frame:f,selected}) {
  const {t,editor}=ui;
  const {nodes}=editor.contents(f.id);
  const edit=()=>{editor.selectFrame(f.id);if(!editor.locked) ui.dialog('editFrame',f.id);};
  const play=()=>{editor.selectFrame(f.id);ui.run(editor.targets(nodes),true);};
  const name=f.title || t('frame');
  const editing=ui.editingFrame?.id===f.id ? ui.editingFrame : null;
  return <div className={'mi-frame'+(selected?' is-selected':'')} data-frame={f.id}
    style={{width:f.width,height:f.height,transform:'translate('+f.x+'px,'+f.y+'px)','--tint':tints[f.color]}}>
    <header title={f.note?name+'\n'+f.note:t('frameHint')} onDoubleClick={e=>{e.stopPropagation();if(!e.target.closest('[data-frame-field]')) edit();}}>
      <Icon name="frame" size={17}/>
      <div>
        {editing?.field==='title' ? <InlineField ui={ui} frame={f} edit={editing}/> : <strong data-frame-field="title">{name}</strong>}
        {editing?.field==='note' ? <InlineField ui={ui} frame={f} edit={editing}/> :
          (f.note || selected) && <small data-frame-field="note">{f.note || t('addSubtitle')}</small>}
      </div>
      <span>{nodes.length}</span>
      <Button icon="play" size={13} label={t('runFrame')} disabled={editor.locked || !editor.targets(nodes).length} onClick={play}/>
      <Button icon="edit" size={14} label={t('editFrame')} disabled={editor.locked} onClick={edit}/>
      <Button icon="more" size={14} label={t('more')} onClick={e=>ui.openMenu('frame',e.currentTarget,f.id)}/>
    </header>
    <div className="mi-resize-frame" title={t('resizeFrame')}><Icon name="grip" size={19}/></div>
  </div>;
}

export function FrameForm({ui,id,close,group}) {
  const {editor,t}=ui;
  const frame=editor.getFrame(id);
  const [title,setTitle]=React.useState(frame.title);
  const [note,setNote]=React.useState(frame.note);
  const [color,setColor]=React.useState(frame.color);
  return <form className="mi-frame-form" onSubmit={e=>{
    e.preventDefault();
    editor.patchFrame(id,{title:title.trim()||t('frame'),note:note.trim(),color},group);
    close();
  }}>
    <input aria-label={t('rename')} value={title} onChange={e=>setTitle(e.target.value)} maxLength={120}/>
    <textarea aria-label={t('frameNote')} placeholder={t('frameNote')} value={note} maxLength={2000} onChange={e=>setNote(e.target.value)}/>
    <div className="mi-swatches">{tints.map((c,i)=>
      <button key={c} type="button" aria-pressed={color===i} className="mi-swatch" aria-label={t('frameColor')+' '+(i+1)}
        style={{backgroundColor:c}} onClick={()=>setColor(i)}>{color===i && <Icon name="check" size={16}/>}</button>)}</div>
    <p className="mi-detail">{t('frameHint')}</p>
    <footer><Button type="submit" className="mi-primary" label={t('apply')}>{t('apply')}</Button></footer>
  </form>;
}
