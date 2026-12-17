import React from 'react';
import { KINDS, SCALARS } from '../lib/graph.js';
import { dependsOn, MAX_PORTS, returnOf, startOf } from '../lib/flows.js';
import { enumEntries, enumPatch, sameBinding } from '../lib/fields.js';
import { displayValue, nameKey } from '../lib/variables.js';
import { changeInterface, freshName, makePort } from './flow-editor.js';
import { FlowValue } from './flow-cards.jsx';
import { Button, Icon } from './icons.jsx';

export function Tabs({ui}) {
  const {editor,t}=ui;
  const list=React.useRef(null);
  React.useLayoutEffect(()=>{
    const strip=list.current, active=strip.querySelector('[aria-selected=true]');
    if(!active) return;
    const left=active.parentElement.offsetLeft, right=left+active.parentElement.offsetWidth;
    if(left<strip.scrollLeft) strip.scrollLeft=left;
    else if(right>strip.scrollLeft+strip.clientWidth) strip.scrollLeft=right-strip.clientWidth;
  },[editor.scope,editor.state.tabs]);
  return <div className="mi-tabs">
    <div ref={list} className="mi-tab-list" role="tablist" aria-label={t('library')}
      onWheel={e=>{if(!e.deltaX) e.currentTarget.scrollLeft+=e.deltaY;}}>
      {['',...editor.state.tabs].map(id=>{
        const name=id?editor.graph.flows.get(id)?.title:t('mainCanvas');
        return <div key={id} className={'mi-tab'+(id===editor.scope?' is-active':'')}>
          <button role="tab" aria-selected={id===editor.scope} title={name} disabled={editor.locked}
            onClick={()=>ui.openFlow(id)} onDoubleClick={()=>id && ui.dialog('flowSettings',id)}>
            <Icon name={id?'subflow':'grid'} size={14}/><span>{name}</span>
          </button>
          {id && <Button icon="close" label={t('close')+' · '+name} size={12} disabled={editor.locked}
            onClick={()=>ui.openFlow(editor.scope===id?'':editor.scope,id)}/>}
        </div>;
      })}
    </div>
    <Button icon="add" size={15} label={t('newFlow')} disabled={editor.locked} onClick={ui.newFlow}/>
    {editor.scope && <Button icon="options" size={14} label={t('flowSettings')} disabled={editor.locked}
      onClick={()=>ui.dialog('flowSettings',editor.scope)}>{t('flowSettings')}</Button>}
    <Button className="mi-toggle-library" icon="library" size={16} label={t(ui.library?'hideLibrary':'showLibrary')}
      aria-expanded={ui.library} aria-controls="mi-library" onClick={ui.toggleLibrary}>{t('library')}</Button>
  </div>;
}

// The drag key never leaves this editor. A drop from another window cannot
// name a local variable or introduce a call by supplying serialized data.
export const libraryDrag='application/x-infcanvas-item';
export function Library({ui}) {
  const {editor,t}=ui;
  const locked=editor.locked;
  const drag=(event,type,id)=>{
    ui.dragItem.current={type,id};
    event.dataTransfer.effectAllowed='copy';
    event.dataTransfer.setData(libraryDrag,type);
  };
  function variables(local) {
    const list=editor.variables.filter(v=>!editor.scope || local!==!!v.global);
    const label=t(local?'localVariables':'variables');
    return <section aria-label={label} title={t('newVarHint')}>
      <header><Icon name="variable" size={15}/><strong>{label}</strong><small>{list.length}</small>
        <Button icon="add" label={t('addVariable')+' · '+label} disabled={locked}
          onClick={e=>ui.openMenu('addVariable',e.currentTarget,local?'local':'global')}/>
      </header>
      <div className="mi-library-list">
        {!list.length && <p>{t('emptyVariables')}</p>}
        {list.map(({node,key})=>{
          const display=displayValue(node.kind,editor.variableValue(key),t);
          const active=editor.state.selected.some(id=>editor.getNode(id)?.variableId===key);
          return <div className={'mi-library-item'+(active?' is-active':'')} data-variable={key}
            key={key} data-kind={node.kind} draggable={!locked} onDragStart={e=>drag(e,'access',key)} onDragEnd={()=>{ui.dragItem.current=null;}}>
            <button title={[node.title,t(node.kind),display,t('variableSettings')].filter(Boolean).join(' · ')}
              aria-label={t('variableSettings')+' · '+node.title} disabled={locked} onClick={()=>ui.dialog('variableSettings',key)}>
              <i/><span>{node.title}</span>{display && <small>{display}</small>}
            </button>
            <Button size={15} icon="more" label={t('more')+' · '+node.title} disabled={locked} aria-haspopup="menu"
              onClick={e=>ui.openMenu('access',e.currentTarget,key)}/>
          </div>;
        })}
      </div>
    </section>;
  }
  const flows=editor.project.flows || [];
  return <aside id="mi-library" aria-label={t('library')} className="mi-float mi-library" data-sections={editor.scope?3:2}>
    {variables(false)}
    <section aria-label={t('subflows')}>
      <header><Icon name="subflow" size={15}/><strong>{t('subflows')}</strong><small>{flows.length}</small>
        <Button icon="add" label={t('newFlow')} disabled={locked} onClick={ui.newFlow}/>
      </header>
      <div className="mi-library-list">
        {!flows.length && <p>{t('emptyFlows')}</p>}
        {flows.map(flow=>{
          const recursive=dependsOn(editor.graph.flows,flow.id,editor.scope);
          return <div key={flow.id} data-kind="flow" className={'mi-library-item'+(editor.scope===flow.id?' is-active':'')}
            draggable={!locked && !recursive} onDragStart={e=>drag(e,'call',flow.id)} onDragEnd={()=>{ui.dragItem.current=null;}}>
            <button title={t('openFlow')+' · '+flow.title} disabled={locked} onClick={()=>ui.openFlow(flow.id)}>
              <Icon name="subflow" size={14}/><span>{flow.title}</span>
            </button>
            <Button icon="options" label={t('flowSettings')+' · '+flow.title} size={14} disabled={locked} onClick={()=>ui.dialog('flowSettings',flow.id)}/>
            <Button icon="add" label={t(recursive?'recursiveFlow':'callFlow')+' · '+flow.title} size={14}
              disabled={locked || recursive} onClick={()=>ui.callFlow(flow.id)}/>
          </div>;
        })}
      </div>
    </section>
    {editor.scope && variables(true)}
  </aside>;
}

function PortList({ui,rows,set,input}) {
  const {t,editor}=ui;
  const entries=React.useMemo(()=>enumEntries(editor.catalog),[editor.catalog]);
  const label=input?t('input'):t('output');
  const list=React.useRef(null),count=React.useRef(rows.length);
  React.useLayoutEffect(()=>{
    if(rows.length>count.current) list.current.scrollTop=list.current.scrollHeight;
    count.current=rows.length;
  },[rows.length]);
  const update=(i,patch)=>set(rows.map((p,j)=>j===i?{...p,...patch}:p));
  const swap=(i,j)=>{
    const next=[...rows];
    [next[i],next[j]]=[next[j],next[i]];
    set(next);
  };
  return <section className="mi-port-list">
    <div className="mi-port-list-head"><strong>{label}</strong><small>{rows.length}</small>
      <Button icon="add" size={14} label={t('addPort')+' · '+label} disabled={rows.length>=MAX_PORTS}
        onClick={()=>set([...rows,makePort('text',freshName(rows,label))])}>{t('addPort')}</Button>
    </div>
    <div className="mi-port-rows" ref={list} role="group" aria-label={label}>
    {rows.map((p,i)=>{
      const selected=entries.findIndex(e=>sameBinding(e.binding,p.binding));
      return <div key={p.id} className="mi-port-setting" data-kind={p.kind}>
        <div className="mi-port-data">
          <input aria-label={t('portName')} value={p.name} maxLength={80} onChange={e=>update(i,{name:e.target.value})}/>
          <select value={p.kind} aria-label={t('portType')} onChange={e=>update(i,{...makePort(e.target.value,p.name,entries[0]),id:p.id})}>
            {KINDS.map(k=><option key={k} value={k} disabled={k==='enum' && !entries.length}>{t(k)}</option>)}
          </select>
          <div className="mi-field-line" title={t('flowDefault')}>
            {input && SCALARS.includes(p.kind) && <FlowValue ui={ui} port={p} value={p.value} set={value=>update(i,{value})}/>}
          </div>
          <Button icon="left" label={t('earlier')} size={13} disabled={!i} onClick={()=>swap(i,i-1)}/>
          <Button icon="right" label={t('later')} size={13} disabled={i===rows.length-1} onClick={()=>swap(i,i+1)}/>
          <Button icon="trash" label={t('delete')} size={14} onClick={()=>set(rows.filter((_,j)=>i!==j))}/>
        </div>
        {p.kind==='enum' && <select aria-label={t('enumTarget')} value={selected}
          onChange={e=>update(i,enumPatch(entries[Number(e.target.value)]))}>
          {selected<0 && <option value={-1} disabled>{t('missingEnum')}</option>}
          {entries.map(({field,model},j)=><option key={j} value={j}>{[model.providerName || model.providerId,model.name || model.model,
            ui.language==='zh' && field.labelZh || field.label || field.key || t(field.port)].join(' / ')}</option>)}
        </select>}
      </div>;
    })}
    </div>
  </section>;
}

export function FlowSettings({ui,id,close}) {
  const {editor,t}=ui;
  const flow=editor.graph.flows.get(id);
  const [title,setTitle]=React.useState(flow.title);
  const [inputs,setInputs]=React.useState(startOf(flow).ports);
  const [outputs,setOutputs]=React.useState(returnOf(flow).ports);
  const [error,setError]=React.useState('');
  const [pending,setPending]=React.useState(0);
  function change(fn,value) { setPending(0);setError('');fn(value); }
  function apply() {
    const names=list=>new Set(list.map(p=>nameKey(p.name)));
    if(!title.trim() || editor.project.flows.some(f=>f!==flow && nameKey(f.title)===nameKey(title)) ||
      [inputs,outputs].some(list=>names(list).has('') || names(list).size!==list.length)) return setError('duplicateVariable');
    if(title.trim()===flow.title && JSON.stringify([inputs,outputs])===JSON.stringify([startOf(flow).ports,returnOf(flow).ports])) {
      close();return;
    }
    try {
      const {project,removed}=changeInterface(editor.project,id,title.trim(),inputs,outputs);
      if(removed && removed!==pending) return setPending(removed);
      if(editor.changeProject(project)) close();
    } catch(error) {setError(error.code || 'badGraph');}
  }
  return <div className="mi-flow-settings">
    <label>{t('flowName')}<input aria-label={t('flowName')} autoFocus value={title} maxLength={120}
      onFocus={e=>e.target.select()} onChange={e=>change(setTitle,e.target.value)}/></label>
    <p className="mi-detail">{t('flowHint')}</p>
    <PortList ui={ui} rows={inputs} set={v=>change(setInputs,v)} input/>
    <PortList ui={ui} rows={outputs} set={v=>change(setOutputs,v)}/>
    {(error || !!pending) && <p className="mi-problem" role="alert">{error?t(error):t('lostWires')+' · '+pending}</p>}
    <footer>
      <Button icon="trash" label={t('deleteFlow')} onClick={()=>{
        close();
        ui.dialog('deleteFlow',id,{message:'deleteFlowHint',confirm:()=>editor.deleteFlow(id)});
      }}>{t('deleteFlow')}</Button>
      <Button label={t('cancel')} onClick={close}>{t('cancel')}</Button>
      <Button icon="check" label={t('apply')} className="mi-primary" onClick={apply}>{t('apply')}</Button>
    </footer>
  </div>;
}
