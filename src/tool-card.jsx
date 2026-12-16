import React from 'react';
import { MAX_PROMPT, output } from '../lib/graph.js';
import { multiple, specFor } from '../lib/tools.js';
import { toolValue, wireAt } from '../lib/fields.js';
import { mediaInputs } from './media.js';
import { Button, Icon } from './icons.jsx';

const optionLabel=(v,t)=>['cover','contain','stretch','min','max'].includes(v)?t(v):v.toUpperCase();
const examples={list:'listExample',table:'tableExample',pickJson:'jsonExample',writeText:'instructionExample'};

function ToolField({ui,node,data,field}) {
  const {editor,t}=ui;
  const {key,label,height,multiline,min,max,step,choices}=field;
  const linked=!!wireAt(editor.graph,node.id,key);
  const disabled=editor.locked || linked;
  const invalid=data.invalid.includes(key);
  const value=data.values[key];
  const set=v=>editor.patch(node.id,{params:{...node.params,[key]:v}},node.id+':'+key);
  const props={'aria-label':t(label),'data-param':key,disabled,value,onChange:e=>set(e.target.value)};
  if(multiline) return <div className="mi-tool-area" style={{height}}>
    <div><span>{t(label)}</span>{linked && <Icon name="link" size={12}/>}
      <Button icon="expand" size={13} label={t('editText')} onClick={()=>ui.dialog('editText',node.id,{field:key})}/></div>
    <textarea className="mi-text-source" {...props} maxLength={MAX_PROMPT}
      placeholder={linked?t('linked'):node.role==='writeText' && key==='text' ? t('input') : examples[node.role]?t(examples[node.role]):t('write')}/>
  </div>;
  function input() {
    if(choices) return <select {...props}>{choices.map(c=><option key={c} value={c}>{optionLabel(c,t)}</option>)}</select>;
    if(key==='column' && data.headers?.length && !linked) return <select {...props}>
      {Number(value)>data.headers.length && <option value={value}>{value}</option>}
      {data.headers.map((c,i)=><option key={i} value={i+1}>{i+1} · {c.slice(0,90)}</option>)}
    </select>;
    if(key==='row' && data.items?.length && !linked) return <>
      <Button icon="left" size={12} label={t('earlier')} disabled={disabled || +value<=1} onClick={()=>set(String(+value-1))}/>
      <input {...props} type="number" min={1} max={data.items.length}/>
      <small>/ {data.items.length}</small>
      <Button icon="right" size={12} label={t('later')} disabled={disabled || +value>=data.items.length} onClick={()=>set(String(+value+1))}/>
    </>;
    return <input {...props} {...(min===undefined || linked?{maxLength:MAX_PROMPT,placeholder:key==='path'?'shots[0].title':''}:{type:'number',min,max,step})}/>;
  }
  return <div className={'mi-field-line mi-tool-line'+(invalid?' is-broken':'')}>
    <span title={t(label)}>{t(label)}</span>{input()}
  </div>;
}

export function Wipe({ui,node}) {
  const [split,move]=React.useState(50);
  const {editor,t}=ui;
  const assets=mediaInputs(editor.graph,node);
  return <div className="mi-wipe">
    {assets[0] && assets[1] ? <>
      {[1,0].map(i=><img key={i} draggable={false} alt={i?'B':'A'} src={editor.api.file('image',assets[i])}
        style={{clipPath:i?'inset(0 0 0 '+split+'%)':'inset(0 '+(100-split)+'% 0 0)'}}/>)}
      <span style={{left:split+'%'}}/><b>A</b><b>B</b>
      <input type="range" min="0" max="100" value={split} aria-label={t('compare')} onChange={e=>move(Number(e.target.value))}/>
      <Button icon="expand" size={14} label={t('preview')} onClick={()=>ui.dialog('compare',node.id)}/>
    </> : <Icon name="compare" size={36}/>}
  </div>;
}

export function downloadText(node,text,ext='txt') {
  const a=document.createElement('a');
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  a.href=url;
  a.download=(node.title||node.role).replace(/\.[^.]+$/,'')+'.'+ext;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}

function TextResult({ui,node,text}) {
  const {t}=ui;
  return <div className="mi-text-result">
    {node.role==='palette' && text && <div>{text.split(' ').filter(s=>/^#[a-f\d]{6}$/i.test(s)).slice(0,12)
      .map((color,i)=><i key={i} title={color} style={{backgroundColor:color}}/>)}</div>}
    <textarea aria-label={t('output')} value={text} readOnly placeholder={t('output')}/>
    <Button icon="expand" size={13} label={t('preview')} onClick={()=>ui.dialog('textResult',node.id)}/>
  </div>;
}

export function ToolCard({ui,node,layout,Preview}) {
  const {t,editor}=ui;
  const {graph,state}=editor;
  const data=toolValue(graph,node);
  const spec=specFor(node);
  const issue=state.error?.id===node.id ? state.error.code : graph.issues.get(node.id);
  const progress=state.progress;
  const running=progress?.order[progress.step]===node.id;
  const queued=progress?.order.includes(node.id);
  const result=output(node);
  const pending=!spec.run && graph.pending.has(node.id);
  const hasText=node.kind==='text' && !!data.text;
  const info=node.dirty && result?t('dirty'):spec.run?t(spec.run==='llm'?'defaultAI':'localOnlyTask'):
    data.text.length+' / '+MAX_PROMPT;
  return <>
    {!spec.media && <span className="mi-tool-hint">{t(spec.group)}</span>}
    {layout.fields.map(field=><ToolField key={field.key} ui={ui} node={node} data={data} field={field}/>)}
    {node.role==='compare' ? <Wipe ui={ui} node={node}/> : node.kind==='text' ?
      node.role!=='document' && <TextResult ui={ui} node={node} text={data.text}/> :
      result && <Preview ui={ui} node={node} asset={result}/>}
    {issue && <div className="mi-issue" role="status" title={t(issue)}>
      <Icon name="warning" size={14}/><span>{t(issue)}</span>
    </div>}
    <div className="mi-run-row mi-tool-footer">
      {spec.run && result && <Button icon="history" size={14} label={t('history')} onClick={()=>ui.dialog('history',node.id)}>
        {node.results.length}</Button>}
      {hasText && <>
        <Button icon="copy" size={14} label={t('copyText')} onClick={async()=>{
          try {await navigator.clipboard.writeText(data.text);editor.notify('copied');}
          catch {ui.dialog('textResult',node.id);}
        }}/>
        <Button icon="download" size={14} label={t('download')} onClick={()=>downloadText(node,data.text)}/>
      </>}
      <span className="mi-meta" title={info}>{info}</span>
      {multiple(node) && !pending && <Button icon="list" size={14} className="mi-expand-batch" label={t('expandRows')}
        disabled={editor.locked || !data.items?.length} onClick={()=>ui.batch(node.id)}>{t('expandRows')}</Button>}
      {(spec.run || pending) && <Button icon={running?'stop':'play'} size={13} label={t(running?'stop':'process')}
        className={'mi-generate'+(running?' is-running':'')} disabled={!running && (editor.locked || graph.issues.has(node.id))}
        onClick={()=>running?editor.stop():ui.run([node.id])}>{t(running?'processing':queued?'queued':'process')}</Button>}
    </div>
  </>;
}
