import React from 'react';
import { MAX_PROMPT, MEDIA, output } from '../lib/graph.js';
import { endpoint, isCall } from '../lib/flows.js';
import { enumEntries, sameBinding, textAt, textOutput, wireAt } from '../lib/fields.js';
import { canRead, displayValue } from '../lib/variables.js';
import { ENTRY } from '../lib/control.js';
import { Checkbox } from './checkbox.jsx';
import { Button, Icon } from './icons.jsx';
import { layoutOf, widthOf } from './layout.js';

const show=(kind,value,t)=>kind==='boolean' && value ? t(value) : value;

export function Reader({ui,node,Pin}) {
  const {editor,t}=ui;
  const [choosing,choose]=React.useState(false);
  const current=editor.declarations.byId.get(node.variableId);
  const variable=current?.node;
  const issue=editor.graph.issues.get(node.id);
  const value=displayValue(node.kind,editor.variableValue(node.variableId),t);
  const name=variable?.title || node.title;
  // Only the focused picker needs a full option list. Hundreds of readers
  // can otherwise multiply hundreds of identical native options.
  const options=choosing ? editor.variables.filter(v=>canRead(v.node,node)) : current?[current]:[];
  const available=!!current || editor.variables.some(v=>canRead(v.node,node));
  return <>
    <Button icon="readVariable" size={16} label={t('locateVariable')} disabled={!variable}
      onClick={()=>ui.locate(node.variableId)}/>
    <strong title={t('readNamed').replace('{name}',()=>name)}>{name}</strong>
    <select value={variable?node.variableId:''} aria-label={t('readVariable')} title={t('readVariable')} disabled={editor.locked || !available}
      onPointerDown={()=>choose(true)} onFocus={()=>choose(true)} onBlur={()=>choose(false)}
      onChange={e=>editor.bindReader(node.id,e.target.value)}>
      {!variable && <option value="" disabled>{t('missingVariable')}</option>}
      {options.map(v=><option key={v.key} value={v.key}>{v.global?t('mainCanvas')+' · ':''}{v.node.title}</option>)}
    </select>
    <Icon name="down" size={13}/>
    <output className="mi-scalar-result" title={issue?t(issue):value}>{value}</output>
    <Pin ui={ui} node={node} side="out" kind={node.kind} y={19}/>
  </>;
}

export function FlowValue({ui,port,value,disabled,set}) {
  const {t,editor}=ui;
  const {kind,id,name}=port;
  const props={'aria-label':name,disabled,'data-param':id,value,onChange:e=>set(e.target.value)};
  if(kind==='boolean') return <Checkbox t={t} label={name} param={id} disabled={disabled} value={value}
    onChange={v=>set(String(v))}/>;
  if(kind==='enum') {
    const entry=enumEntries(editor.catalog).find(e=>sameBinding(e.binding,port.binding));
    const choices=entry?.field.choices || [];
    if(entry?.field.custom && !choices.length) return <input {...props} maxLength={24} placeholder="1024x1024"/>;
    return <select {...props} disabled={disabled || !choices.length}>
      {!choices.some(c=>String(c)===value) && <option value={value} disabled>{value || t('missingEnum')}</option>}
      {choices.map(c=><option key={String(c)} value={String(c)}>{entry.field.labels?.[c] ?? String(c)}</option>)}
    </select>;
  }
  return <input {...props} type={kind==='number'?'number':'text'} step={kind==='number'?'any':undefined} maxLength={MAX_PROMPT}/>;
}

export function FlowCard({ui,node,selected,moving,Pin,ControlPins}) {
  const {editor,t}=ui;
  const graph=editor.graph,layout=layoutOf(node,graph);
  const call=isCall(node),main=node.id===ENTRY;
  const start=node.role==='start';
  const id=call?node.flowId:editor.scope;
  const title=call ? graph.flows.get(id)?.title : t(node.role);
  const issue=graph.issues.get(node.id) || (editor.state.error?.id===node.id && editor.state.error.code);
  const tasks=call?editor.targets([node]):start?editor.targets():[];
  const progress=editor.state.progress;
  const running=progress && (start || [...progress.active].some(id=>editor.owner(id)===node.id));
  const edit=()=>{if(!main) ui.dialog('flowSettings',id);};
  function row(p,side) {
    const input=side==='in';
    const y=(input?layout.pins:layout.outs).get(p.id);
    const linked=input && wireAt(graph,node.id,p.id);
    const source=input ? linked && (linked.out?graph.plan.outputs.get(endpoint(linked.from,linked.out)):linked.from)
      : graph.plan.outputs.get(endpoint(node.id,p.id));
    const media=MEDIA.includes(p.kind);
    const value=input ? textAt(graph,node.id,p.id,node.params?.[p.id] ?? p.value) : textOutput(graph,node.id,p.id);
    const pending=source && graph.pending.has(source);
    const asset=source && editor.runtime.nodes.has(source) && output(editor.runtime.nodes.get(source));
    const issue=source && editor.runtime.issues.get(source);
    const label=pending?'':issue==='undefinedValue'?t(issue):media ? t(p.kind) : show(p.kind,value,t) || '—';
    return <React.Fragment key={side+p.id}>
      <div className={'mi-field-line mi-flow-field'+(input?'':' is-output')} data-kind={p.kind}
        data-input={input?p.id:undefined} style={{top:y-15}}>
        <span title={p.name+' · '+t(p.kind)}>{p.name}</span>
        {input && call && !media ? <FlowValue ui={ui} port={p} disabled={editor.locked || !!linked} value={value}
          set={v=>editor.patch(node.id,{params:{...node.params,[p.id]:v}},node.id+p.id)}/> :
          media && asset ? <Button icon={p.kind} size={14} label={t('preview')} onClick={()=>ui.dialog('preview',source)}>{t('preview')}</Button> :
          <output title={label}>{label}</output>}
      </div>
      <Pin ui={ui} node={node} side={side} port={p.id} y={y} kind={p.kind}/>
    </React.Fragment>;
  }
  return <article data-id={node.id} data-kind="flow" data-role={node.role} aria-label={title} aria-selected={selected}
    className={'mi-node mi-flow mi-condition'+(main?' mi-entry':'')+(selected?' is-selected':'')+(moving?' is-moving':'')+(running?' is-running':'')}
    style={{width:widthOf(node),height:layout.height,transform:'translate('+node.x+'px,'+node.y+'px)'}}
    onDoubleClick={e=>{
      if(e.target.closest('button,select,input,label') || editor.locked) return;
      e.stopPropagation();
      if(call) ui.openFlow(id); else edit();
    }}>
    <header className="mi-head">
      <i className="mi-chip"><Icon name={call?'subflow':node.role}/></i>
      <strong title={title}>{title}</strong>
      {start && !main && <small>{t('flowDefault')}</small>}
      {(start || tasks.length>0) && <Button icon={running?'stop':'play'} size={13} label={t(running?'stop':start?'runStart':'run')}
        disabled={!running && (editor.locked || !tasks.length)} onClick={()=>running?editor.stop():ui.run(tasks,true)}/>}
      {call && <Button icon="expand" size={14} label={t('openFlow')} onClick={()=>ui.openFlow(id)}/>}
      {!main && <Button icon="options" size={15} label={t('flowSettings')} disabled={editor.locked} onClick={edit}/>}
      {call && <Button className="mi-more" icon="more" label={t('more')} onClick={e=>ui.openMenu('node',e.currentTarget,node.id)}/>}
    </header>
    <ControlPins ui={ui} node={node}/>
    {layout.inputs.map(p=>row(p,'in'))}
    {layout.outputs.map(p=>row(p,'out'))}
    {!main && !layout.inputs.length && !layout.outputs.length &&
      <Button className="mi-empty-ports" icon="add" label={t('addPort')} onClick={edit}>{t('addPort')}</Button>}
    {issue && <div className="mi-issue" role="status" title={t(issue)}><Icon name="warning" size={14}/><span>{t(issue)}</span></div>}
  </article>;
}
