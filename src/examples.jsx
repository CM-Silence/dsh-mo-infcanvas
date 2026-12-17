import React from 'react';
import { readBoard } from '../lib/graph.js';
import { specFor } from '../lib/tools.js';
import { nameKey } from '../lib/variables.js';
import { recipeBoard } from './recipes.js';

const labelKey=name=>name==='variable'?'variables':name;
import { Button, Icon } from './icons.jsx';

// Only metadata is fetched for browsing. Materialize references in the
// destination session when the user actually opens a template.
function useTemplates({editor,language}) {
  const [library,setLibrary]=React.useState();
  const [error,setError]=React.useState('');
  const [busy,setBusy]=React.useState(false);
  const active=React.useRef(false);
  const refresh=React.useCallback(async()=>{
    try {
      const value=await editor.api.templates(language);
      if(active.current) setLibrary(value);
    } catch(err) {if(active.current) setError(err.code || 'loadFailed');}
  },[editor,language]);
  React.useEffect(()=>{
    active.current=true;
    refresh();
    return ()=>{active.current=false;};
  },[refresh]);
  async function perform(fn) {
    if(busy || !library || editor.locked) return;
    setBusy(true);
    setError('');
    try {await fn();}
    catch(err) {
      if(!active.current) return;
      if(err.code==='templatesChanged' || err.code==='templateExists') await refresh();
      setError(err.code || 'requestFailed');
    } finally {if(active.current) setBusy(false);}
  }
  return {library,setLibrary,perform,active,busy,error,setError};
}

function ConfirmTemplate({t,title,action,message,cancel,confirm,busy}) {
  const ref=React.useRef(null);
  React.useLayoutEffect(()=>{ref.current?.querySelector('button')?.focus();},[]);
  return <section ref={ref} className="mi-template-confirm" role="alertdialog" aria-label={t(message)}
    onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();cancel();}}}>
    <strong>{title}</strong><p>{t(message)}</p>
    <footer>
      <Button disabled={busy} label={t('cancel')} onClick={cancel}>{t('cancel')}</Button>
      <Button disabled={busy} className="mi-primary" label={t(action)} onClick={confirm}>{t(action)}</Button>
    </footer>
  </section>;
}

export function RecipeList({ui,close}) {
  const {t,editor,language}=ui;
  const {library,setLibrary,perform,active,busy,error,setError}=useTemplates(ui);
  const [query,search]=React.useState('');
  const [removing,remove]=React.useState(null);
  const rows=library?.items.filter(item=>nameKey([item.title,item.description,...item.icons.map(k=>t(labelKey(k))),...item.icons]
    .join(' ')).includes(nameKey(query))) || [];
  const selected=ui.canSaveSelection();
  function open(item,edit) {
    perform(async()=>{
      const archive=item.version?readBoard((await editor.api.loadTemplate(language,item.id,library.revision)).board):
        recipeBoard(item.id,t,editor,edit);
      if(!active.current || editor.locked) return;
      if(edit) {close();ui.editTemplate(archive,item);}
      else if(ui.insertTemplate(archive,item.title)) close();
    });
  }
  if(removing) return <>
    <ConfirmTemplate t={t} action="delete" title={removing.title} message="deleteTemplateConfirm" busy={busy}
      cancel={()=>remove(null)} confirm={()=>perform(async()=>{
        const data=await editor.api.deleteTemplate(language,removing.id,library.revision);
        if(active.current) {remove(null);setLibrary(data);}
      })}/>
    {error && <p role="alert" className="mi-problem">{t(error)}</p>}
  </>;
  return <>
    <div className="mi-template-filter">
      <label className="mi-search"><Icon name="search" size={15}/>
        <input type="search" autoFocus placeholder={t('findTemplate')} aria-label={t('findTemplate')}
          value={query} onChange={e=>{search(e.target.value);setError('');}}/>
        <small>{rows.length}</small>
      </label>
      <Button icon="add" className="mi-primary mi-from-selection" label={t('saveSelection')} disabled={busy || !selected}
        onClick={()=>ui.saveSelection()}>{t('saveSelection')}</Button>
    </div>
    <p className="mi-detail">{t('recipeHint')}</p>
    {error && <p role="alert" className="mi-problem">{t(error)}</p>}
    <div className="mi-examples" aria-busy={busy}>
      {rows.map(item=><article key={item.id} className="mi-template-tile">
        <button type="button" data-recipe={item.id} disabled={busy || editor.locked}
          onClick={()=>open(item,false)} title={item.description || item.title}>
          <span>{item.icons.map((name,i)=><React.Fragment key={i}>
            {i>0 && <Icon name="right" size={11}/>}
            <i data-kind={specFor({role:name})?.kind || name} title={t(labelKey(name))}><Icon name={name} size={16}/></i>
          </React.Fragment>)}</span>
          <strong>{item.title}</strong>
          <small>{item.description || t('templateSize').replace('{n}',String(item.count))}</small>
        </button>
        <div className="mi-template-tools">
          {!editor.templateMeta && <Button className="mi-template-edit" size={14} icon="edit" label={t('editTemplate')+' · '+item.title}
            disabled={busy || editor.locked} onClick={()=>open(item,true)}/>}
          {!editor.templateMeta && <Button className="mi-template-delete" size={14} icon="trash" label={t('delete')+' · '+item.title}
            disabled={busy || editor.locked} onClick={()=>remove(item)}/>}
        </div>
      </article>)}
    </div>
    {!rows.length && !error && <p className="mi-template-empty">{t(!library?'loading':query?'nothing':'noTemplates')}</p>}
  </>;
}

export function TemplateForm({ui,modal,close}) {
  const {t,editor,language}=ui;
  const {library,perform,active,busy,error,setError}=useTemplates(ui);
  const {archive,editing}=modal;
  const [title,setTitle]=React.useState(editing?.title || archive.frames[0]?.title || '');
  const [description,setDescription]=React.useState(editing?.description || archive.frames[0]?.note || '');
  const [duplicate,confirm]=React.useState(null);
  function save(overwrite) {
    if(!library || !title.trim() || busy) return;
    const existing=editing && library.items.find(item=>item.id===editing.id);
    const stale=editing && (!existing || existing.version!==editing.version);
    const id=stale?undefined:editing?.id;
    const same=library.items.find(item=>item.id!==id && nameKey(item.title)===nameKey(title));
    if(same && same.id!==overwrite) return confirm(same);
    if(stale && !same && nameKey(title)===nameKey(editing.title)) return setError('templatesChanged');
    perform(async()=>{
      const data=await editor.api.saveTemplate(language,{id,overwrite,revision:library.revision,
        title:title.trim(),description:description.trim(),board:archive});
      if(!active.current) return;
      close();
      if(editing) ui.exitTemplate(true);
      else editor.notify('templateSaved');
      return data;
    });
  }
  React.useEffect(()=>{if(error) confirm(null);},[error]);
  if(duplicate) return <ConfirmTemplate t={t} title={duplicate.title} action="overwriteTemplate"
    message="templateExists" busy={busy} cancel={()=>confirm(null)} confirm={()=>save(duplicate.id)}/>;
  return <form className="mi-template-form" onSubmit={e=>{e.preventDefault();save();}}>
    <label>{t('templateTitle')}
      <input autoFocus value={title} onFocus={e=>e.target.select()} onChange={e=>{setTitle(e.target.value);setError('');}}
        aria-label={t('templateTitle')} maxLength={96} required disabled={busy}/>
    </label>
    <label>{t('templateNote')}
      <textarea value={description} onChange={e=>setDescription(e.target.value)}
        aria-label={t('templateNote')} maxLength={240} rows={3} disabled={busy}/>
    </label>
    <p className="mi-detail">{t('templateSize').replace('{n}',String(archive.nodes.length))} · {t('templatePrivacy')}</p>
    {error && <p role="alert" className="mi-problem">{t(error)}</p>}
    <footer>
      <Button label={t('cancel')} disabled={busy} onClick={close}>{t('cancel')}</Button>
      <Button type="submit" icon="save" className="mi-primary" label={t('saveTemplate')}
        disabled={busy || !library || !title.trim()}>{t('saveTemplate')}</Button>
    </footer>
  </form>;
}
