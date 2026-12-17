import React from 'react';
import { Editor } from './editor.js';
import { Workspace } from './workspace.jsx';
import { Brand, Button, Icon } from './icons.jsx';

const activeKey='mo-infcanvas.active';
const trashed=item=>item.trashedAt!==undefined;
const date=time=>new Date(time).toLocaleString();
function remember(id) {
  try {
    if(id) localStorage.setItem(activeKey,id);
    else localStorage.removeItem(activeKey);
  } catch { /* Selecting a workflow also works without browser storage. */ }
}
function cachedEditor(editors,item) {
  let editor=editors.get(item.id);
  if(!editor) editor=new Editor(item.id);
  editors.delete(item.id);
  editors.set(item.id,editor);
  for(const [id,other] of editors) {
    if(editors.size<=12) break;
    if(id!==item.id && !other.listeners.size && !other.task && !other.templateDraft && !other.chatInput &&
        other.saved===other.project) editors.delete(id);
  }
  return editor;
}

// Desktop hosts supply a native directory picker. Web hosts browse the
// server's filesystem, so a FileSystemHandle from the browser won't do.
function Directory({navigation,t,value,set,disabled,opening}) {
  const [listing,list]=React.useState(null);
  const [loading,wait]=React.useState(false);
  const [error,fail]=React.useState('');
  async function browse(path) {
    if(loading) return;
    wait(true);
    fail('');
    try {
      const manager=navigation();
      const desktop=globalThis.__DSH_DIRECTORY_PICKER__;
      if(path===undefined && (desktop?.pick || manager?.pickDirectory)) {
        try {
          const chosen=desktop?.pick ? await desktop.pick() : await manager.pickDirectory();
          if(chosen) set(chosen);
          return;
        } catch { /* A web host can list directories instead. */ }
      }
      list(await manager.listDirectory(path ?? (value.trim() || undefined)));
    } catch { fail('badDirectory'); }
    finally { wait(false); }
  }
  const label=t(opening?'projectDirectory':'parentDirectory');
  return <>
    <label>
      {label}
      <span className="mi-location">
        <input value={value} required placeholder={t('absolutePath')} disabled={disabled || loading}
          onChange={e=>{set(e.target.value);list(null);fail('');}} aria-label={label}/>
        <Button icon="folder" label={t('browseFolder')} disabled={disabled || loading} onClick={()=>browse()}>{t('browseFolder')}</Button>
      </span>
    </label>
    {error && <p className="mi-problem">{t(error)}</p>}
    {listing && <div className="mi-browser">
      <div className="mi-crumbs">{listing.crumbs.map(crumb=>
        <Button key={crumb.path} disabled={loading} label={crumb.path} onClick={()=>browse(crumb.path)}>{crumb.name}</Button>)}</div>
      <div className="mi-folders">{listing.entries.map(entry=>
        <Button icon="folder" key={entry.path} label={entry.path} disabled={loading} onClick={()=>browse(entry.path)}>{entry.name}</Button>)}</div>
      {listing.truncated && <p>{t('absolutePath')}</p>}
      <div className="mi-project-actions">
        <Button label={t('cancel')} onClick={()=>list(null)} disabled={loading}>{t('cancel')}</Button>
        <Button className="mi-primary" label={t('selectFolder')} disabled={loading} onClick={()=>{set(listing.path);list(null);}}>{t('selectFolder')}</Button>
      </div>
    </div>}
  </>;
}

const labels={create:'newProject',open:'openProject',rename:'rename',trash:'toTrash',purge:'purgeProject',forget:'forgetProject'};
function ProjectForm({form,close,send,navigation,t,busy,error}) {
  const {action,item,legacy}=form;
  const [name,rename]=React.useState(action==='rename'?item.title:'');
  const [path,choose]=React.useState('');
  const destination=path.trim().replace(/[\\/]+$/,'')+(path.includes('\\')?'\\':'/')+name.trim();
  const destructive=action==='trash' || action==='purge' || action==='forget';
  const title=t(legacy?'importLegacy':labels[action]);
  const valid=destructive || (action==='rename' || path.trim()) && (action==='open' || name.trim());
  return <form className="mi-project-form" onSubmit={e=>{
    e.preventDefault();
    if(valid && !busy) send({action,id:item?.id,trashedAt:item?.trashedAt,title:name.trim(),path:action==='forget'?item.dir:path.trim(),legacy:legacy?.id});
  }} onKeyDown={e=>{if(e.key==='Escape' && !busy) close();}}>
    <h3>{title}</h3>
    {legacy && <p>{date(legacy.updated)} · {legacy.id.slice(0,12)} · {t('keepLegacy')}</p>}
    {(action==='create' || action==='rename') && <label>
      {t('projectName')}
      <input required autoFocus value={name} maxLength={90} disabled={busy} onChange={e=>rename(e.target.value)}/>
    </label>}
    {(action==='create' || action==='open') && <Directory {...{navigation,t}} value={path} set={choose} disabled={busy} opening={action==='open'}/>}
    {action==='create' && <p>{t('folderHint')}</p>}
    {action==='open' && <p>{t('openFolderHint')}</p>}
    {action==='rename' && <p>{t('samePath')}</p>}
    {destructive && <>
      <strong>{item.title}</strong>
      <p className="mi-problem">{t(action==='trash'?'trashWarning':action==='forget'?'forgetHint':'purgeWarning')}</p>
    </>}
    {(item || action==='create' && valid) && <code>{item?.dir || destination}</code>}
    {error && <p role="alert" className="mi-problem">{t(error)}</p>}
    <div className="mi-project-actions">
      <Button label={t('cancel')} disabled={busy} onClick={close}>{t('cancel')}</Button>
      <button type="submit" className={'mi-btn '+(destructive?'mi-stop':'mi-primary')} disabled={!valid || busy}>
        {busy?t('loading'):t(labels[action])}
      </button>
    </div>
  </form>;
}

export function Projects({api,editors,t,dark,navigation}) {
  const [data,setData]=React.useState(null);
  const [active,activate]=React.useState(null);
  const [tab,view]=React.useState('projects');
  const [form,edit]=React.useState(null);
  const [search,filter]=React.useState('');
  const [busy,wait]=React.useState(false);
  const [error,fail]=React.useState('');
  const sequence=React.useRef(0);
  function enter(item) {
    if(item.unavailable) return fail('projectMoved');
    remember(item.id);
    activate({editor:cachedEditor(editors,item),item});
  }
  async function refresh(resume=false) {
    const seq=++sequence.current;
    fail('');
    try {
      const list=await api.projects();
      if(seq!==sequence.current) return;
      setData(list);
      if(resume) {
        let id;
        try { id=localStorage.getItem(activeKey); } catch { return; }
        const item=list.items.find(e=>e.id===id && !trashed(e));
        if(item) enter(item);
      }
    } catch(e) { if(seq===sequence.current) fail(e.code || 'requestFailed'); }
  }
  React.useEffect(()=>{
    refresh(true);
    return ()=>{++sequence.current;};
  },[api]);
  async function leave(discard=false) {
    const {editor}=active;
    if(editor.task) return;
    if(!discard) {
      await editor.save();
      if(editor.saved!==editor.project) return false;
    } else {
      clearTimeout(editor.timer);
      editors.delete(editor.workflow);
    }
    remember(null);
    activate(null);
    setData(null);
    view('projects');
    filter('');
    refresh();
  }
  async function send(body) {
    if(busy) return;
    wait(true);
    fail('');
    try {
      const result=await api.project(body);
      edit(null);
      if(body.action==='open' && editors.get(result.id)?.saved===editors.get(result.id)?.project)
        editors.delete(result.id);
      if(body.action==='create' || body.action==='open') return enter(result);
      if(result.removed || body.action==='trash') editors.delete(result.id);
      await refresh();
      if(body.action==='restore') { view('projects');filter(''); }
    } catch(e) { fail(e.code || 'requestFailed'); }
    finally { wait(false); }
  }
  if(active) return <Workspace editor={active.editor} projectInfo={active.item} showProjects={leave} key={active.item.id} {...{t,dark}}/>;
  const recycled=tab==='recycleBin';
  const items=data?.items || [];
  const legacy=data?.legacy || [];
  const tabs={projects:items.filter(e=>!trashed(e)),recycleBin:items.filter(trashed)};
  if(legacy.length) tabs.legacyBoards=legacy;
  const matching=(tabs[tab] || []).filter(item=>
    [item.title,item.dir,item.id].some(v=>v?.toLowerCase().includes(search.trim().toLowerCase())));
  function show(next) {fail('');edit(next);}
  return <section className="mi-root mi-projects" data-theme={dark?'dark':'light'} aria-label={t('projects')}>
    <div className="mi-project-wrap">
      <header>
        <Brand dark={dark}/><strong>InfCanvas</strong>
        {!form && <>
          <Button label={t('openProject')} icon="folder" disabled={busy} onClick={()=>show({action:'open'})}>{t('openProject')}</Button>
          <Button label={t('newProject')} icon="add" className="mi-primary" disabled={busy} onClick={()=>show({action:'create'})}>{t('newProject')}</Button>
        </>}
      </header>
      {form ? <ProjectForm {...{form,navigation,t,busy,error,send}} close={()=>show(null)}/> : <>
        <nav className="mi-project-tabs">
          {Object.entries(tabs).map(([name,rows])=><Button key={name} label={t(name)} aria-pressed={tab===name}
            onClick={()=>{view(name);filter('');fail('');}}>{t(name)} <small>{rows.length}</small></Button>)}
          <Button icon="refresh" label={t('retry')} disabled={busy} onClick={()=>refresh()}/>
        </nav>
        {recycled && <p>{t('trashWarning')}</p>}
        {tab==='legacyBoards' && <p>{t('keepLegacy')}</p>}
        {error && <p role="alert" className="mi-problem">{t(error)}</p>}
        {tabs[tab]?.length>0 && <input type="search" className="mi-project-search" aria-label={t('searchProjects')}
          value={search} placeholder={t('searchProjects')} onChange={e=>filter(e.target.value)}/>}
        <div className="mi-project-list">
          {matching.map(item=>tab==='legacyBoards'?
            <div key={item.id} className="mi-project-row">
              <span>{date(item.updated)} · {item.id.slice(0,12)}</span>
              <Button label={t('importLegacy')} icon="copy" onClick={()=>show({action:'create',legacy:item})}>{t('importLegacy')}</Button>
            </div>:
            <div key={item.id} className="mi-project-row">
              <Icon name={item.unavailable?'warning':'folder'} size={21}/>
              <button type="button" className="mi-project-path" disabled={busy || recycled || item.unavailable}
                title={item.dir} onClick={()=>enter(item)}>
                <strong>{item.title}</strong>
                <span>{item.dir}</span>
                {item.unavailable && <span className="mi-problem">{t('projectMoved')}</span>}
                {recycled ? <span className={Date.now()>=item.expires?'mi-problem':''}>
                  {t(Date.now()>=item.expires?'expiryDelayed':'expiresOn')} · {date(item.expires)}
                </span> : item.updated && <span>{date(item.updated)}</span>}
              </button>
              <div className="mi-group">
                {item.unavailable && <Button icon="close" label={t('forgetProject')} disabled={busy}
                  onClick={()=>show({action:'forget',item})}>{t('forgetProject')}</Button>}
                {recycled ? <>
                  <Button icon="undo" label={t('restoreProject')} disabled={busy} onClick={()=>send({action:'restore',id:item.id})}>{t('restoreProject')}</Button>
                  <Button icon="trash" className="mi-problem" label={t('purgeProject')} disabled={busy || item.unavailable}
                    onClick={()=>show({action:'purge',item})}/>
                </> : <>
                  <Button icon="edit" label={t('rename')} disabled={busy || item.unavailable} onClick={()=>show({action:'rename',item})}/>
                  <Button icon="trash" label={t('toTrash')} disabled={busy || item.unavailable} onClick={()=>show({action:'trash',item})}/>
                </>}
              </div>
            </div>)}
          {!matching.length && !error && <div className="mi-project-empty">
            <Icon size={32} name={recycled?'trash':'folder'}/>
            <strong>{t(!data?'loading':search?'nothing':recycled?'emptyBin':'newProject')}</strong>
            {data && !search && !recycled && <p>{t('folderHint')}</p>}
          </div>}
        </div>
      </>}
    </div>
  </section>;
}
