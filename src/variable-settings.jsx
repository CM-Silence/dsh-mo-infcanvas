import React from 'react';
import { KINDS, MAX_PROMPT, remoteKind } from '../lib/graph.js';
import { enumEntries, enumPatch, parseField, sameBinding } from '../lib/fields.js';
import { isMedia, nameKey, variableRole } from '../lib/variables.js';
import { FlowValue } from './flow-cards.jsx';
import { Button } from './icons.jsx';

const blank=kind=>kind==='boolean'?'false':kind==='number'?'0':'';
export function VariableSettings({ui,id,close}) {
  const {editor,t}=ui;
  const existing=editor.variable(id),global=id?.startsWith('@');
  const entries=React.useMemo(()=>enumEntries(editor.catalog),[editor.catalog]);
  const [title,setTitle]=React.useState(existing?.title || '');
  const [kind,setKind]=React.useState(existing?.kind || 'text');
  const [binding,setBinding]=React.useState(existing?.binding);
  const [enabled,enable]=React.useState(existing?.value!==undefined);
  const [value,setValue]=React.useState(existing?.value ?? blank(kind));
  const [file,setFile]=React.useState(null);
  const [busy,setBusy]=React.useState(false);
  const [problem,setProblem]=React.useState('');
  const inUse=!!id && !!editor.accessCount(id);
  const selected=entries.findIndex(e=>sameBinding(e.binding,binding));
  const media=isMedia(kind);
  const control={kind,id:'initial',binding,name:t('flowDefault')};
  const picker=React.useRef(null);
  const active=React.useRef(true);
  React.useEffect(()=>{active.current=true;return ()=>{active.current=false;};},[]);
  function choose(next,entry) {
    setProblem('');setFile(null);
    setKind(next);
    setBinding(next==='enum'?entry.binding:undefined);
    setValue(next==='enum'?enumPatch(entry).value:blank(next));
  }
  const variables=(global?editor.project:editor.board).variables || [];
  const duplicate=variables.some(v=>v!==existing && nameKey(v.title)===nameKey(title));
  async function apply(e) {
    e.preventDefault();
    if(busy || editor.locked) return;
    const def={title:title.trim(),kind,...(kind==='enum' && {binding})};
    if(!def.title || duplicate) return setProblem('duplicateVariable');
    if(enabled) {
      if(kind==='number' && (!value.trim() || !Number.isFinite(Number(value)))) return setProblem('badOption');
      if(kind==='enum' && (selected<0 || parseField(entries[selected].field,value)===undefined)) return setProblem('badOption');
      if(media && file) {
        setBusy(true);
        try {
          const {asset}=await editor.api.upload(kind,file);
          if(!active.current) return;
          def.value={asset,url:'',name:file.name.slice(0,120)};
        } catch(error) {return setProblem(error.code || 'badReference');}
        finally {if(active.current) setBusy(false);}
      } else if(media) {
        if(!value?.asset && !remoteKind(value?.url || '')) return setProblem('badUrl');
        def.value=value;
      } else def.value=value;
    }
    if(id ? editor.editVariable(id,def) : ui.declare(kind,null,null,false,def)) close();
  }
  return <form className="mi-variable-settings" data-kind={kind} onSubmit={apply}>
    <label>{t('variableName')}
      <input autoFocus aria-label={t('variableName')} value={title} maxLength={120} disabled={busy}
        onFocus={e=>e.target.select()} onChange={e=>{setTitle(e.target.value);setProblem('');}} placeholder={t(variableRole[kind])}/>
    </label>
    <label>{t('variableType')}
      <select aria-label={t('variableType')} value={kind} disabled={busy || inUse} onChange={e=>choose(e.target.value,entries[0])}>
        {KINDS.map(k=><option key={k} value={k} disabled={k==='enum' && !entries.length}>{t(k)}</option>)}
      </select>
    </label>
    {kind==='enum' && <label>{t('enumTarget')}
      <select value={selected} disabled={busy || inUse} aria-label={t('enumTarget')} onChange={e=>choose(kind,entries[Number(e.target.value)])}>
        {selected<0 && <option disabled value="-1">{t('missingEnum')}</option>}
        {entries.map(({model,field},i)=><option key={i} value={i}>{[model.providerName || model.providerId,
          model.name || model.model,ui.language==='zh' && field.labelZh || field.label || field.key || t(field.port)].join(' / ')}</option>)}
      </select>
    </label>}
    {inUse && <p className="mi-detail">{t('variableInUse')}</p>}
    <label className="mi-default-toggle"><input type="checkbox" checked={enabled} disabled={busy}
      onChange={e=>{
        if(e.target.checked && kind==='enum' && selected>=0 && !value) setValue(enumPatch(entries[selected]).value);
        enable(e.target.checked);setProblem('');
      }}/>{t('useInitial')}</label>
    {enabled && (media ? <div className="mi-asset-default">
      <input hidden type="file" ref={picker} accept={kind+'/*'} onChange={e=>{
        const next=e.target.files[0];e.target.value='';
        if(!next) return;
        if(!next.type.startsWith(kind+'/')) return setProblem('badReference');
        setFile(next);setValue('');setProblem('');
      }}/>
      <Button label={t('upload')} icon="upload" disabled={busy} onClick={()=>picker.current.click()}>{t('upload')}</Button>
      {(file || value?.asset) && <span>{file?.name || value.name || t(kind)}</span>}
      <input type="text" aria-label={t('url')} value={value?.url || ''} placeholder={t('url')} disabled={busy}
        maxLength={8192} onChange={e=>{setFile(null);setValue({asset:'',url:e.target.value.trim(),name:''});setProblem('');}}/>
    </div> : kind==='text' ?
      <textarea rows={4} aria-label={t('flowDefault')} value={value} maxLength={MAX_PROMPT} onChange={e=>setValue(e.target.value)}/> :
      <div className="mi-field-line"><FlowValue ui={ui} port={control} value={value} set={v=>{setValue(v);setProblem('');}}/></div>)}
    {(problem || duplicate) && <p role="alert" className="mi-problem">{t(duplicate?'duplicateVariable':problem)}</p>}
    <footer>
      {id && <Button icon="trash" label={t('deleteVariable')} disabled={busy} onClick={()=>{
        close();
        ui.dialog('deleteVariable',id,{message:'deleteVariableHint',confirm:()=>editor.editVariable(id,null)});
      }}>{t('deleteVariable')}</Button>}
      <Button label={t('cancel')} onClick={close}>{t('cancel')}</Button>
      <Button type="submit" className="mi-primary" icon="check" label={t('apply')} disabled={busy || duplicate}>{t('apply')}</Button>
    </footer>
  </form>;
}
