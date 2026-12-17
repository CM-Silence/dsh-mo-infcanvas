import React from 'react';
import { TYPES } from '../lib/graph.js';
import { resultKey, byCreation } from '../lib/results.js';
import { specFor } from '../lib/tools.js';
import { Button, Icon } from './icons.jsx';
import { Player } from './cards.jsx';
import { downloadText } from './tool-card.jsx';
import { currentIndex } from './version-selector.jsx';
import { fullResult } from './versions.js';

function useResult(api,summary) {
  const [loaded,set]=React.useState({});
  const detail=summary?.detail;
  React.useEffect(()=>{
    if(!detail) return;
    let live=true;
    fullResult(api,summary).then(value=>{if(live) set({detail,value});})
      .catch(()=>{if(live) set({detail,failed:true});});
    return ()=>{live=false;};
  },[api,detail]);
  return !detail ? {value:summary} : loaded.detail===detail ? loaded : {};
}
function Preview({ui,kind,loaded}) {
  const {value,failed}=loaded;
  if(!value) return <p>{ui.t(failed?'fileMissing':'loading')}</p>;
  return value.asset ? <div className="mi-large">
    <Player ui={ui} kind={kind} asset={value.asset} large/>
  </div> : <textarea readOnly className="mi-long-prompt" aria-label={ui.t('output')} value={value.text || ''}/>;
}
function Download({ui,kind,title,value}) {
  const {editor,t}=ui;
  if(!value) return null;
  return value.asset ? <a className="mi-btn mi-primary" download={value.asset} href={editor.api.file(kind,value.asset)}>
    <Icon name="download"/>{t('download')}
  </a> : <Button icon="download" label={t('download')} className="mi-primary"
    onClick={()=>downloadText({title,role:'InfCanvas'},value.text)}>{t('download')}</Button>;
}

export function ResultDialog({ui,node,kind,close}) {
  const {editor,t}=ui;
  const history=kind==='history';
  const versions=history?editor.versions(node):[];
  const selected=currentIndex(node,versions);
  const [index,go]=React.useState(()=>selected>=0?selected:Math.max(0,versions.length-1));
  const summary=history ? versions[index] : node.results?.[0] || {asset:node.asset};
  const loaded=useResult(editor.api,summary);
  function jump(input) {
    const n=Number(input.value);
    if(Number.isInteger(n) && n>0 && n<=versions.length) go(n-1);
    else input.value=String(index+1);
  }
  return <>
    <Preview ui={ui} kind={node.kind} loaded={loaded}/>
    {editor.graph.stale.has(node.id) && <p className="mi-problem">{t('staleOutput')}</p>}
    {summary?.time && <p className="mi-detail">{specFor(node)?.run==='local'?t(node.role):summary.model} · {new Date(summary.time).toLocaleString()}</p>}
    <footer>
      {history && <>
        <Button icon="left" label={t('earlier')} disabled={!index} onClick={()=>go(index-1)}/>
        <label className="mi-version-number">V
          <input key={index} type="number" min={1} max={versions.length} defaultValue={index+1} aria-label={t('version')}
            onFocus={e=>e.target.select()} onBlur={e=>jump(e.target)}
            onKeyDown={e=>{if(e.key==='Enter') jump(e.target);}}/> / {versions.length}
        </label>
        <Button icon="right" label={t('later')} disabled={index+1>=versions.length} onClick={()=>go(index+1)}/>
        <Button icon="check" label={t('useResult')} disabled={editor.locked || !loaded.value || index===selected && !node.dirty && !editor.graph.stale.has(node.id)}
          onClick={async()=>{ if(await editor.chooseVersion(node.id,loaded.value)) close(); }}>{t('useResult')}</Button>
      </>}
      <Download {...{ui,kind:node.kind,title:node.title,value:loaded.value}}/>
    </footer>
  </>;
}

const pageSize=32;
function numbered(rows) {
  const counts=new Map();
  return [...rows].sort((a,b)=>byCreation(a.result,b.result)).map(row=>{
    const key=resultKey(row.scope,row.node,row.kind);
    const version=(counts.get(key) || 0)+1;
    counts.set(key,version);
    return {...row,version:row.node?version:null};
  }).reverse();
}

function sourceOf(editor,row) {
  if(!row.node) return;
  const flows=editor.graph.flows;
  let layer=row.scope ? flows.get(row.scope) : editor.project;
  let node,owner;
  for(const id of row.node.split('/')) {
    node=layer?.nodes.find(n=>n.id===id);
    if(!node) return;
    owner ||= node;
    layer=flows.get(node.flowId);
  }
  return node?.kind===row.kind && node.results ? {owner,node} : null;
}

function ResourceDetail({ui,row,close}) {
  const {editor,t}=ui;
  const source=sourceOf(editor,row);
  const loaded=useResult(editor.api,row.result);
  const {value}=loaded;
  const title=source?.node.title || row.title || t(row.kind);
  async function locate(use) {
    if(!source || editor.locked) return;
    if(row.scope!==editor.scope) editor.switchTab(row.scope);
    if(use && !await editor.chooseVersion(row.node,value)) return;
    editor.select([source.owner.id]);
    close();
    ui.fit(true);
  }
  function insert() {
    const fields=row.kind==='text' ? {prompt:value.text} : {asset:value.asset,url:''};
    const created=ui.create(row.kind,'source',undefined,null,{...fields,title:title.slice(0,120)});
    if(created) {close();ui.reveal(created);}
  }
  return <div className="mi-resource-detail">
    <strong>{title}{row.version && ' · V'+row.version}</strong>
    <Preview {...{ui,kind:row.kind,loaded}}/>
    <p className="mi-detail">
      {row.result.model && row.result.model+' · '}{new Date(row.result.time).toLocaleString()}
      {row.result.asset && <span>{row.result.asset}</span>}
    </p>
    <footer>
      {source && <>
        <Button label={t('locateSource')} icon="fit" disabled={editor.locked} onClick={()=>locate(false)}>{t('locateSource')}</Button>
        <Button label={t('useResult')} icon="history" disabled={!value || editor.locked} onClick={()=>locate(true)}>{t('useResult')}</Button>
      </>}
      <Button icon="add" label={t('addSource')} disabled={!value || editor.locked} onClick={insert}>{t('addSource')}</Button>
      <Download {...{ui,kind:row.kind,title,value}}/>
    </footer>
  </div>;
}

export function ResourceLibrary({ui,close}) {
  const {editor,t}=ui;
  const [rows,setRows]=React.useState(null);
  const [error,fail]=React.useState('');
  const [query,filter]=React.useState('');
  const [kind,type]=React.useState('');
  const [id,select]=React.useState('');
  const [page,go]=React.useState(0);
  const [refresh,reload]=React.useState(0);
  React.useEffect(()=>{
    let live=true;
    fail('');
    editor.loadResources().then(items=>{if(live) setRows(numbered(items));})
      .catch(e=>{if(live) fail(e.code || 'historyFailed');});
    return ()=>{live=false;};
  },[editor,refresh]);
  const hits=React.useMemo(()=>{
    const search=query.trim().toLowerCase();
    return (rows || []).filter(row=>(!kind || row.kind===kind) && (!search ||
      [row.title,row.result.text,row.result.model,row.result.asset,row.node,row.version && 'V'+row.version]
        .some(text=>text && text.toLowerCase().includes(search))));
  },[rows,query,kind]);
  const pages=Math.max(1,Math.ceil(hits.length/pageSize));
  const start=Math.min(page,pages-1)*pageSize;
  const shown=hits.slice(start,start+pageSize);
  const current=shown.find(row=>row.id===id) || shown[0];
  return <>
    <div className="mi-resource-filter">
      <input type="search" placeholder={t('findResources')} aria-label={t('findResources')} value={query}
        onChange={e=>{filter(e.target.value);go(0);}}/>
      <select aria-label={t('resourceType')} value={kind} onChange={e=>{type(e.target.value);go(0);}}>
        <option value="">{t('allResources')}</option>
        {TYPES.map(k=><option key={k} value={k}>{t(k)}</option>)}
      </select>
      <small>{hits.length}</small>
      <Button icon="refresh" label={t('retry')} onClick={()=>reload(v=>v+1)}/>
    </div>
    {error && <p role="alert" className="mi-problem">{t(error)}</p>}
    {!current ? !error && <p>{t(!rows?'loading':rows.length?'nothing':'noResources')}</p> :
      <div className="mi-resource-body">
        <div className="mi-resource-results">
          <div className="mi-resource-list" key={start}>
            {shown.map(row=><button type="button" key={row.id} aria-pressed={current.id===row.id} data-kind={row.kind}
              onClick={()=>select(row.id)} className="mi-resource-row">
              {row.kind==='image'?<img loading="lazy" alt="" src={editor.api.file('image',row.result.asset)}/>:
                <Icon name={row.kind} size={18}/>}
              <span><strong>{row.version && 'V'+row.version+' · '}{row.title || row.result.model || t(row.kind)}</strong>
                <small>{row.result.text || (row.result.model?row.result.model+' · ':'')+new Date(row.result.time).toLocaleString()}</small></span>
            </button>)}
          </div>
          {pages>1 && <div className="mi-pages">
            <Button icon="left" label={t('earlier')} disabled={!page} onClick={()=>go(page-1)}/>
            {page+1} / {pages}
            <Button icon="right" label={t('later')} disabled={page+1>=pages} onClick={()=>go(page+1)}/>
          </div>}
        </div>
        <ResourceDetail ui={ui} key={current.id} row={current} close={close}/>
      </div>}
  </>;
}
