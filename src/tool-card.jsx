import React from 'react';
import { VersionSelector } from './version-selector.jsx';
import { bindEnum, MAX_PROMPT, output } from '../lib/graph.js';
import { activeInput, MAX_ARMS, multiple, specFor } from '../lib/tools.js';
import { sameBinding, toolValue, wireAt } from '../lib/fields.js';
import { displayValue } from '../lib/variables.js';
import { mediaInputs } from './media.js';
import { Button, Icon } from './icons.jsx';
import { OPERANDS } from '../lib/operators.js';
import { armKey, EXEC } from '../lib/control.js';
import { Checkbox } from './checkbox.jsx';

const optionLabel=(v,t)=>['cover','contain','stretch'].includes(v)?t(v):v.toUpperCase();

export function ArmButtons({ui,node}) {
  const {editor,t}=ui;
  const count=Number(node.params.count);
  const used=editor.graph.exec.some(e=>e.from===node.id && e.out===armKey(count-1));
  return <>
    {count>2 && <Button className="mi-remove-arm" icon="minus" label={t(used?'execOccupied':'removeArm')} size={14}
      disabled={editor.locked || used} onClick={()=>editor.changeArms(node.id,-1)}/>}
    <Button className="mi-add-arm" icon="add" label={t('addArm')} size={15} disabled={editor.locked || count>=MAX_ARMS}
      onClick={()=>editor.changeArms(node.id,1)}/>
  </>;
}

export function arrowName(port,t) {
  if(port===EXEC) return t('onCompleted');
  const key=port.slice(5);
  return key==='body'?t('loopBody'):key==='true' || key==='false'?t(key):t('arm')+' '+(Number(key)+1);
}

export function OperandButtons({ui,node,spec}) {
  if(!spec.variadic) return null;
  const {t,editor}=ui;
  const count=spec.inputs.length;
  const connected=!!wireAt(editor.graph,node.id,spec.inputs.at(-1).key);
  const append=ui.link?.pin.side==='out';
  return <>
    {count>2 && <Button icon="minus" className="mi-remove-operand" label={t('removePart')} size={14}
      disabled={editor.locked || connected} onClick={()=>editor.changeOperands(node.id,-1)}/>}
    <Button icon="add" className="mi-add-operand" label={t('addOperand')} size={15}
      disabled={editor.locked || count>=OPERANDS.length} onClick={()=>append ?
        ui.keyboardLink({id:node.id,side:'in',append:true}) : editor.changeOperands(node.id,1)}/>
  </>;
}

function EnumTarget({ui,node,entry}) {
  const {editor,t,language}=ui;
  const entries=editor.graph.enums;
  const param=field=>field.key===undefined?t(field.port==='imageMode'?'mode':field.port):
    (language==='zh' && field.labelZh) || field.label || field.key;
  const label=({model,field})=>[model.providerName || model.providerId,model.name || model.model,param(field)].join(' / ');
  const linked=specFor(node)?.variable || editor.graph.outgoing.get(node.id).length ||
    editor.graph.incoming.get(node.id).some(e=>e.kind==='enum');
  const name=entry ? label(entry) : node.binding ? [node.binding.providerId,node.binding.model,node.binding.port].join(' / ') : t('missingEnum');
  const picker=!linked && <select aria-label={t('enumTarget')} value={entries.indexOf(entry)}
      disabled={editor.locked || !entries.length} onChange={e=>{
        const next=bindEnum({...node,params:{...node.params}},entries[Number(e.target.value)]);
        editor.patch(node.id,{binding:next.binding,params:next.params});
      }}>
      {!entry && <option value="-1" disabled>{name}</option>}
      {entries.map((item,i)=><option key={i} value={i}>{label(item)}</option>)}
    </select>;
  return <div className="mi-enum-target mi-field-line" title={name}>{picker || <div>{name}</div>}</div>;
}
const examples={list:'listExample',table:'tableExample',pickJson:'jsonExample',writeText:'instructionExample'};

function ToolField({ui,node,data,field,entry}) {
  const {editor,t}=ui;
  const {key,label,height,multiline,min,max,step,choices}=field;
  const edge=wireAt(editor.graph,node.id,key),linked=!!edge;
  const empty=linked ? editor.graph.invalid.get(edge.id)==='undefinedValue'?t('undefinedValue'):'' : t('defaults');
  const inactive=!activeInput(node,key,data.values.condition);
  const disabled=editor.locked || linked;
  const invalid=data.invalid.includes(key) && !(linked && editor.graph.pending.has(edge.from));
  const value=data.values[key];
  const set=v=>editor.patch(node.id,{params:{...node.params,[key]:v}},node.id+':'+key);
  const name=field.letter?t(label)+' '+field.letter:t(label);
  const props={'aria-label':name,'data-param':key,disabled,value,...((linked && !value && editor.graph.pending.has(edge.from)) && {placeholder:'…'}),onChange:e=>set(e.target.value)};
  if(multiline) return <div className="mi-tool-area" style={{height}}>
    <div><span>{t(label)}</span>{linked && <Icon name="link" size={12}/>}
      <Button icon="expand" size={13} label={t('editText')} onClick={()=>ui.dialog('editText',node.id,{field:key})}/></div>
    <textarea className="mi-text-source" {...props} maxLength={MAX_PROMPT}
      placeholder={linked?t('linked'):node.role==='writeText' && key==='text' ? t('input') : examples[node.role]?t(examples[node.role]):t('write')}/>
  </div>;
  function input() {
    if(field.resource) {
      return <output className="mi-media-input">{!edge?t('variableInput'):empty || t(field.kind)}</output>;
    }
    if(field.kind==='boolean') return <Checkbox t={t} param={key} label={name} value={value} disabled={disabled}
      compact={!!field.letter} linked={linked} empty={empty} onChange={v=>set(String(v))}/>;
    if(field.kind==='enum') {
      const target=entry?.field;
      if(target?.custom && !target.choices?.length) return <input {...props} maxLength={24} placeholder="1024x1024"/>;
      const list=target?.choices || [];
      return <select {...props} disabled={disabled || !list.length}>
        {!list.some(x=>String(x)===value) && <option value={value} disabled>{value || empty}</option>}
        {list.map(x=><option key={String(x)} value={String(x)}>
          {target.port==='imageMode'?t(x):String(target.labels?.[x] ?? x)}
        </option>)}
      </select>;
    }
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
  return <div data-param-row={key} className={'mi-field-line mi-tool-line'+(inactive?' is-inactive':'')+(invalid?' is-broken':'')}>
    <span title={name}>{field.letter || name}</span>{input()}
    {specFor(node).variable && field.kind==='text' && <Button icon="expand" label={t('editText')} size={13}
      onClick={()=>ui.dialog('editText',node.id,{field:key})}/>}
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
  const running=progress?.active.has(node.id);
  const waiting=progress?.waiting.has(node.id);
  const queued=!running && progress?.queued.has(node.id);
  const result=output(node);
  const pending=!spec.run && graph.pending.has(node.id);
  const hasText=node.kind==='text' && !!data.text;
  const entry=node.kind==='enum' && graph.enums.find(e=>sameBinding(e.binding,node.binding));
  const resultLabel=node.kind==='boolean' && data.text ? t(data.text) : data.text;
  const assigned=spec.variable && editor.live?.assigned.get(node.id);
  const connected=spec.variable && graph.plan?.programs.get(graph.plan.entry)?.includes(node.id);
  if(spec.control) return <>
    {layout.fields.map(field=><ToolField key={field.key} ui={ui} node={node} data={data} field={field}/>)}
    {node.role==='forLoop' && <span className="mi-control-label mi-index" data-kind="number" style={{top:layout.out}}>
      {t('loopIndex')}{editor.live?.indices.has(node.id)?' · '+editor.live.indices.get(node.id):''}
    </span>}
    {[...layout.arrows].map(([port,y])=><span key={port} data-arm={port} style={{top:y}}
      className={'mi-control-label'+(port===EXEC?' mi-completed':'')} title={arrowName(port,t)}>
      {arrowName(port,t)}
    </span>)}
  </>;
  if(spec.variable) return <>
    <div className="mi-var-mode">
      {[false,true].map(conditional=>{
        const key=conditional?'conditionalValue':'directValue';
        const locked=!conditional && editor.modeLocked(node.id);
        return <button key={key} type="button" aria-pressed={node.conditional===conditional} title={t(locked?'lockMode':key)}
          disabled={editor.locked || locked} onClick={()=>node.conditional!==conditional && editor.patch(node.id,{conditional})}>{t(key)}</button>;
      })}
    </div>
    {node.kind==='enum' && <EnumTarget ui={ui} node={node} entry={entry}/>}
    {layout.fields.map(field=><ToolField key={field.key} entry={entry} ui={ui} node={node} data={data} field={field}/>)}
    {issue && <div className="mi-issue" role="status" title={t(issue)}><Icon name="warning" size={14}/><span>{t(issue)}</span></div>}
    <div className="mi-run-row mi-tool-footer">
      <span className="mi-meta" title={t('execHint')}>{t(connected?'assignValue':'detachedWrite')}</span>
      <output className="mi-scalar-result" aria-label={t('output')}>{pending?'':assigned!==undefined?displayValue(node.kind,assigned,t):resultLabel}</output>
    </div>
  </>;
  if(spec.symbol) return <>
    {layout.fields.map(field=><ToolField key={field.key} ui={ui} node={node} data={data} field={field}/>)}
    <div className="mi-op-output" style={{top:layout.out}}>
      {pending && <Button icon="play" label={t('process')} disabled={editor.locked || !!issue} size={13}
        onClick={()=>ui.run([node.id])}/>}
      <output className="mi-scalar-result" aria-label={t('output')} title={resultLabel}>{pending?'…':resultLabel || '—'}</output>
    </div>
    {issue && <div className="mi-issue" role="status" title={t(issue)}>
      <Icon name="warning" size={14}/><span>{t(issue)}</span>
    </div>}
  </>;
  const info=node.kind!=='text' && !spec.run ? resultLabel : graph.stale.has(node.id) && result?t('staleBadge'):node.dirty && result?t('dirty'):spec.run?t(spec.run==='llm'?'defaultAI':'localOnlyTask'):
    data.text.length+' / '+MAX_PROMPT;
  return <>
    {!spec.media && !spec.conditional && <span className="mi-tool-hint">{t(spec.group)}</span>}
    {node.kind==='enum' && <EnumTarget ui={ui} node={node} entry={entry}/>}
    {layout.fields.map(field=><ToolField key={field.key} entry={entry} ui={ui} node={node} data={data} field={field}/>)}
    {node.role==='compare' ? <Wipe ui={ui} node={node}/> : node.kind==='text' ?
      node.role!=='document' && <TextResult ui={ui} node={node} text={data.text}/> :
      result && <Preview ui={ui} node={node} asset={result}/>}
    {issue && <div className="mi-issue" role="status" title={t(issue)}>
      <Icon name="warning" size={14}/><span>{t(issue)}</span>
    </div>}
    <div className="mi-run-row mi-tool-footer">
      {spec.run && <VersionSelector ui={ui} node={node}/>}
      {hasText && <>
        <Button icon="copy" size={14} label={t('copyText')} onClick={async()=>{
          try {await navigator.clipboard.writeText(data.text);editor.notify('copied');}
          catch {ui.dialog('textResult',node.id);}
        }}/>
        <Button icon="download" size={14} label={t('download')} onClick={()=>downloadText(node,data.text)}/>
      </>}
      {node.kind!=='text' && !spec.run ?
        <output className="mi-scalar-result" title={info}>{t('output')} · {pending?'…':info || '—'}</output> :
        <span className="mi-meta" title={info}>{info}</span>}
      {multiple(node) && !pending && <Button icon="list" size={14} className="mi-expand-batch" label={t('expandRows')}
        disabled={editor.locked || !data.items?.length} onClick={()=>ui.batch(node.id)}>{t('expandRows')}</Button>}
      {(spec.run || pending) && <Button icon={running?'stop':waiting?'clock':'play'} size={13} label={t(running?'stop':waiting?'waitingInput':'process')}
        className={'mi-generate'+(running?' is-running':waiting?' is-waiting':'')} disabled={!running && (editor.locked || graph.issues.has(node.id))}
        onClick={()=>running?editor.stop():ui.run([node.id])}>{t(running?'processing':waiting?'waitingInput':queued?'queued':'process')}</Button>}
    </div>
  </>;
}
