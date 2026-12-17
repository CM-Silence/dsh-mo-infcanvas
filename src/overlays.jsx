import React from 'react';
import { ResourceLibrary, ResultDialog } from './resources.jsx';
import { featureText, LimitNotes, ModelFeatures } from './model-features.jsx';
import { RegionDialog } from './region.jsx';
import { LayoutPrompt } from './layout-prompt.jsx';
import { modeFor } from '../lib/capabilities.js';
import { findModel, fixed, generating, MAX_PROMPT, MEDIA, modelPatch, presetOf, KINDS, TYPES } from '../lib/graph.js';
import { boundary, flowNode, isCall } from '../lib/flows.js';
import { ENTRY, EXEC } from '../lib/control.js';
import { VariableSettings } from './variable-settings.jsx';
import { visibleArea, viewport } from './viewport.js';
import { isAccess, canRead, variableRole } from '../lib/variables.js';
import { FlowSettings } from './flow-library.jsx';
import { accessLabel, nodeGroups, variableShortcut } from './node-menu.js';
import { specFor } from '../lib/tools.js';
import { AddMenu } from './add-menu.jsx';
import { RecipeList, TemplateForm } from './examples.jsx';
import { FrameForm } from './frame.jsx';
import { downloadText, Wipe } from './tool-card.jsx';
import { enumEntries, fieldPatch, fieldValue, ignoredFields, portOf, toolValue, resolvedFields, textAt, wireAt } from '../lib/fields.js';
import { Field, fieldLabel, labelOf } from './cards.jsx';
import { Button, Icon } from './icons.jsx';

function MenuRow({ icon, label, hint, kind, children, active, danger, disabled, onClick }) {
  return <button type="button" className={'mi-menu-row' + (active ? ' is-active' : '') + (danger ? ' is-danger' : '')}
    role="menuitem" disabled={disabled} onClick={onClick} data-kind={kind} title={label}>
    <Icon name={icon} size={16}/><span>{label}{children}</span>{hint && <kbd>{hint}</kbd>}{active && <Icon name="check" size={14}/>}
  </button>;
}

export function Menu(props) {
  const {menu} = props;
  return menu.kind === 'add' ? <AddMenu key={menu.x+','+menu.y} {...props}/> : <OtherMenu {...props}/>;
}

function OtherMenu({ ui, menu }) {
  const { editor, t } = ui;
  const { kind, id, pin } = menu;
  const variable=kind==='access'?editor.variable(id):null;
  const shortcut=kind==='pin'?variableShortcut(editor,pin):null;
  const node = editor.getNode(id);
  const [query, setQuery] = React.useState('');
  const ref = React.useRef(null);
  const [provider, setProvider] = React.useState(null);
  const openProvider = value => {
    setProvider(value);
    ref.current.querySelector('.mi-search input')?.focus({ preventScroll:true });
  };
  React.useLayoutEffect(() => {
    const panel = ref.current.querySelector('.mi-model-list');
    if (panel) panel.scrollTop = 0;
  }, [provider, query]);
  const [position, setPosition] = React.useState({ left: menu.x, top: menu.y });
  React.useLayoutEffect(() => {
    const el=ref.current,root=el.parentElement,page=viewport(root);
    const update=()=>{
      const {width,height,left,top}=visibleArea(root);
      const box=el.getBoundingClientRect();
      // Reserve space for model results, so the search field stays put.
      const h=kind==='models'?Math.min(366,height-12):box.height;
      setPosition({left:Math.max(left+6,Math.min(menu.x,left+width-box.width-6)),
        top:Math.max(top+6,Math.min(menu.y,top+height-h-6)),maxWidth:Math.max(1,width-12),maxHeight:Math.max(1,kind==='models'?h:height-12)});
    };
    update();
    if(kind==='access' || kind==='addVariable') el.querySelector('button:enabled')?.focus({preventScroll:true});
    const observer=new ResizeObserver(update);
    observer.observe(page);
    page.addEventListener('scroll',update);
    window.addEventListener('resize',update);
    return ()=>{observer.disconnect();page.removeEventListener('scroll',update);window.removeEventListener('resize',update);};
  }, [menu]);
  const action = fn => () => { ui.closeMenu(); fn(); };
  const match = text => text.toLowerCase().includes(query.trim().toLowerCase());
  const item = (icon, key, fn, hint, disabled, danger) => <MenuRow key={key} icon={icon} label={t(key)} hint={hint}
    disabled={disabled} danger={danger} onClick={action(fn)}/>;
  const locked = editor.locked;
  const providers = new Map();
  const previews = new Map();
  if (kind === 'models') for (const m of editor.catalog.models) {
    if (m.kind !== node?.kind) continue;
    const preview=featureText(m,t);
    if (!match([m.providerName, m.providerId, m.name, m.model, m.capabilities?.profile, preview].join(' '))) continue;
    if (preview) previews.set(m,preview);
    if (!providers.has(m.providerId)) providers.set(m.providerId, []);
    providers.get(m.providerId).push(m);
  }
  const models = providers.get(provider?.id) || [];
  const selected = editor.state.selected;
  const generators = editor.selectedTargets();
  return <div className={'mi-popover mi-menu mi-menu-' + kind} ref={ref} style={position} role="menu"
    onContextMenu={e => e.preventDefault()} onKeyDown={e => {
      if (e.nativeEvent.isComposing) return;
      if (provider && (e.key === 'Escape' || e.key === 'ArrowLeft' && e.target.tagName === 'BUTTON')) {
        e.preventDefault(); e.stopPropagation(); openProvider(null); return;
      }
      if (e.key === 'ArrowRight' && e.target.matches('[data-provider]')) {
        e.preventDefault(); e.target.click(); return;
      }
      if (!['ArrowDown','ArrowUp','Enter'].includes(e.key)) return;
      const items = [...ref.current.querySelectorAll(kind === 'models' ?
        '.mi-model-list button:not(:disabled)' : 'button:not(:disabled)')];
      if (!items.length) return;
      e.preventDefault();
      const index = items.indexOf(e.target);
      if (e.key === 'Enter') (items[index] || items[0]).click();
      else items[((index < 0 && e.key === 'ArrowUp' ? 0 : index) + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    }}>
    {kind==='addVariable' && Object.entries(variableRole).map(([type,role])=>
      <MenuRow key={role} kind={type} icon="variable" label={t(role)}
        disabled={locked || type==='enum' && !enumEntries(editor.catalog).length}
        onClick={action(()=>ui.declare(type,null,null,id==='global'))}/>)}
    {variable && [false,true].map(write=>
      <MenuRow key={String(write)} kind={variable.kind} icon={write?'edit':'readVariable'}
        label={accessLabel({write,name:variable.title},t)} disabled={locked}
        onClick={action(()=>ui.access(id,write,menu.at,pin))}/>)}
    {kind === 'models' && <label className="mi-search"><Icon name="search" size={15}/><input autoFocus type="search"
      placeholder={t('searchModels')} value={query} onChange={e => setQuery(e.target.value)}/></label>}
    {kind === 'models' && node && <>
      {provider && <button type="button" className="mi-menu-row mi-model-back" onClick={() => openProvider(null)}
        title={t('allProviders')} aria-label={t('allProviders')}>
        <Icon name="left" size={15}/><span>{provider.name}</span>
      </button>}
      <div className="mi-model-list">
      {!provider && [...providers].map(([id, list]) => {
        const name = list[0].providerName || id;
        return <button key={id} className={'mi-menu-row' + (id === node.providerId ? ' is-active' : '')}
          data-provider={id} type="button" role="menuitem" aria-haspopup="menu" title={name}
          onClick={() => openProvider({id,name})}>
          <Icon name="plugin" size={16}/><span>{name}</span><kbd>{list.length}</kbd><Icon name="right" size={14}/>
        </button>;
      })}
      {models.map(m => <MenuRow key={JSON.stringify([m.providerId,m.model])} icon={m.kind} kind={m.kind}
        label={m.name} disabled={m.unavailable} active={node.providerId === m.providerId && node.model === m.model}
        onClick={action(() => {
          if (node.model !== m.model || node.providerId !== m.providerId) editor.patch(node.id, modelPatch(m));
        })}>
        <em>{m.providerName}{m.name !== m.model ? ' · ' + m.model : ''}</em>
        {previews.has(m) && <em className="mi-cap-preview" title={previews.get(m)}>{previews.get(m)}</em>}
        <span className="mi-model-inputs">{TYPES.map(k => m.inputs[k] && <i key={k} data-kind={k} title={t(k)} />)}</span>
      </MenuRow>)}
      {!(provider ? models.length : providers.size) && <small>{t('nothing')}</small>}
      </div>
      <hr/>{item('refresh', 'models', () => editor.refresh(true))}
    </>}
    {kind==='frame' && editor.getFrame(id) && <>
      {item('subflow','foldFlow',ui.fold,'Ctrl G',locked)}
      {item('edit','editFrame',()=>ui.dialog('editFrame',id),'F2',locked)}
      {item('play','runFrame',()=>ui.run(editor.targets(editor.contents(id).nodes),true),'Ctrl ↵',locked || !editor.targets(editor.contents(id).nodes).length)}
      {item('fit','focus',()=>ui.fit(true),'F')}
      <hr/>{item('copy','copy',()=>editor.copy(),'Ctrl C')}
      {item('copy','duplicate',ui.duplicate,'Ctrl D',locked)}
      {item('save','saveSelection',ui.saveSelection,null,locked || !ui.canSaveSelection())}
      {item('download','exportSelection',()=>ui.exportBoard(true))}
      <hr/>{item('trash','removeFrame',()=>editor.remove(),'Del',locked,true)}
    </>}
    {kind==='node' && boundary(node) && <>
      {id!==ENTRY && item('options','flowSettings',()=>ui.rename(id),'F2',locked)}
      {node.role==='start' && item('play','runStart',()=>ui.run(editor.targets(),true),null,locked || !editor.targets().length)}
      {item('fit','focus',()=>ui.fit(true),'F')}
    </>}
    {kind === 'node' && node && !boundary(node) && <>
      {isCall(node) && item('subflow','openFlow',()=>ui.openFlow(node.flowId),null,locked)}
      {isAccess(node) && item('variable','locateVariable',()=>ui.locate(node.variableId),'F2',locked || !editor.variableOf(node))}
      {isAccess(node) && !editor.variableOf(node) && editor.variables.filter(v=>canRead(v.node,node)).map(v=>
        <MenuRow key={v.key} kind={node.kind} icon="variable" label={v.node.title} disabled={locked}
          onClick={action(()=>editor.bindReader(node.id,v.key))}/>)}
      {item('subflow','foldFlow',ui.fold,'Ctrl G',locked)}
      {item('frame','addFrame',()=>ui.comment(),'C',locked)}
      {item('save','saveSelection',ui.saveSelection,null,locked || !ui.canSaveSelection())}
      {item('download','exportSelection',()=>ui.exportBoard(true))}
      {specFor(node)?.media && item('options','order',()=>ui.dialog('order',id),null,locked)}
      {generators.length > 0 && item('play', 'runSelected', () => ui.run(generators), 'Ctrl ↵', locked)}
      {generating(node) && item('options', 'settings', () => ui.dialog('settings', id), null, locked)}
      {!isAccess(node) && item('edit',flowNode(node)?'flowSettings':'rename',()=>ui.rename(id),'F2',locked)}
      {item('fit', 'focus', () => ui.fit(true), 'F')}
      <hr/>{item('copy', 'copy', () => editor.copy(), 'Ctrl C')}
      {item('copy', 'duplicate', ui.duplicate, 'Ctrl D', locked)}
      {item('cut', 'cut', ui.cut, 'Ctrl X', locked)}
      <hr/>{item('trash', 'delete', () => editor.remove(), 'Del', locked, true)}
    </>}
    {kind === 'pin' && <>
      {shortcut && <MenuRow kind={pin.kind} icon="variable" label={t('newTypedVariable').replace('{type}',t(shortcut))}
        disabled={locked} onClick={action(()=>ui.declare(pin.kind,pin,null,true))}/>}
      {shortcut && editor.scope && <MenuRow kind={pin.kind} icon="variable" label={t('newTypedLocalVariable').replace('{type}',t(pin.kind))}
        disabled={locked} onClick={action(()=>ui.declare(pin.kind,pin,null,false))}/>}
      {pin.kind!==EXEC && nodeGroups(editor,pin).find(g=>g.key==='variables')?.rows.map(row=>
        <MenuRow key={row.variable} kind={row.kind} icon={row.icon} label={accessLabel(row,t)}
          disabled={locked} onClick={action(()=>ui.access(row.variable,row.write,null,pin))}/>)}
      {generating(node) && item('options', 'settings', () => ui.dialog('settings', id), null, locked)}
      {editor.edgesFor(pin).length>0 && item('cut','unlink',() => editor.unlink(pin),'Alt + '+t('click'),locked,true)}
    </>}
    {kind === 'edge' && <>
      {editor.graph.invalid.has(id) && <small className="mi-problem">{t(editor.graph.invalid.get(id))}</small>}
      {item('cut', 'unlink', () => editor.remove([], id), 'Del', locked, true)}
    </>}
    {kind === 'more' && <>
      {item('grid','examples',()=>ui.dialog('examples'),null,locked)}
      {ui.canSaveSelection() && item('save','saveSelection',ui.saveSelection,null,locked)}
      {item('refresh', 'models', () => editor.refresh(true), null, locked)}
      {item('save', 'save', () => editor.save(), 'Ctrl S')}
      {item('download','export',ui.exportBoard)}
      {(editor.state.frame || selected.length>0) && item('download','exportSelection',()=>ui.exportBoard(true))}
      {item('add','appendBoard',()=>ui.importBoard(true),null,locked)}
      {item('upload','import',ui.importBoard,'Ctrl O',locked)}
      <hr/>{item('arrange', 'arrange', ui.arrange, null, locked)}
      {item('map', 'map', ui.toggleMap)}
      {item('grid', ui.grid ? 'hideGrid' : 'showGrid', ui.toggleGrid, 'G')}
      {item('help', 'shortcuts', () => ui.dialog('shortcuts'), '?')}
      {item('document', 'termsRead', () => ui.dialog('termsTitle'))}
      <hr/>{item('trash','clear',() => ui.dialog('clear'),null,locked || !editor.hasContent,true)}
    </>}
  </div>;
}

function InputOrder({ui,node,model,incoming}) {
  const {t,editor}=ui;
  const counts=new Map(),positions=new Map();
  for(const edge of incoming) {
    const port=portOf(edge), n=counts.get(port)||0;
    positions.set(edge,n);
    counts.set(port,n+1);
  }
  const paired=model?.kind==='video' && modeFor(model,resolvedFields(node,editor.graph),
    counts.get('image'),counts.get('video'),counts.get('audio'))==='first_last_frames';
  return <>
    {incoming.length > 0 && <h4>{t('order')}</h4>}
    {incoming.map(e => {
      const total=counts.get(portOf(e));
      const index=positions.get(e);
      const pair=e.kind==='image' && paired;
      const slot = pair && index<2 ? t(index===0?'capFirst':'capLast') : model?.inputs?.[e.kind]?.slots?.[index];
      const role = node.role==='compare' && e.kind==='image' ? (index?'B':'A') : !MEDIA.includes(e.kind) ? portOf(e) === 'text' ? t('prompt') : portOf(e).replace(/^option:/,'') : index + 1;
      const label = [role,slot,labelOf(editor.getNode(e.from),t)].filter(Boolean).join(' · ');
      return <div className={'mi-ref-row' + (editor.graph.invalid.has(e.id) ? ' is-broken' : '')} key={e.id} data-kind={e.kind}>
        <Icon name={e.kind}/><span title={label}>{label}</span>
        {total > 1 && <>
          <Button icon="left" label={t('earlier')} disabled={editor.locked || index === 0} onClick={() => editor.reorder(e.id, -1)}/>
          <Button icon="right" label={t('later')} disabled={editor.locked || index === total - 1} onClick={() => editor.reorder(e.id, 1)}/>
        </>}
        <Button icon="close" label={t('unlink')} disabled={editor.locked} onClick={() => editor.remove([], e.id)}/>
      </div>;
    })}
  </>;
}

function Settings({ ui, node, close }) {
  const { editor, t } = ui;
  const model = findModel(editor.catalog, node);
  const [draft, setDraft] = React.useState({});
  const [bad, setBad] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const fields = editor.graph.fields.get(node.id) || [];
  const filter = query.trim().toLowerCase();
  const visible = filter ? fields.filter(f => [fieldLabel(f,ui),f.port,f.description]
    .join(' ').toLowerCase().includes(filter)) : fields;
  const update = patch => { setBad(false); setDraft(current => ({ ...current, ...patch })); };
  const candidate = { ...node, ...draft };
  const ignored=ignoredFields(candidate,fields);
  const incoming = editor.graph.incoming.get(node.id);
  const preset = presetOf(editor.catalog, node);
  return <form onSubmit={e => {
    e.preventDefault();
    if (resolvedFields(candidate,editor.graph).bad) { setQuery(''); setBad(true); return; }
    if (Object.keys(draft).length) editor.patch(node.id, draft);
    close();
  }}>
    <p className="mi-detail">{model ? model.providerName + ' / ' + model.model : t('modelMissing')}</p>
    {model?.capabilities && <p className="mi-detail">{featureText(model,t)}</p>}
    <LimitNotes model={model} t={t}/>
    {model && !!ignored.length && <p className="mi-issue">{t('ignoredFields')} · {ignored.join(', ')}</p>}
    {fields.length >= 6 && <label className="mi-search mi-search-fields">
      <Icon name="search" size={15}/>
      <input type="search" aria-label={t('searchFields')} placeholder={t('searchFields')}
        value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
          if (e.key === 'Enter') e.preventDefault();
        }}/>
      <small>{visible.length}/{fields.length}</small>
    </label>}
    <div className="mi-fields">
      {!!filter && !visible.length && <p className="mi-detail">{t('nothing')}</p>}
      {visible.map(field =>
        <Field key={field.port} field={field} ui={ui} node={candidate} setDraft={update}/>)}
    </div>
    {preset && <p className="mi-recipe">{preset.content}</p>}
    <h4>{t('input')}</h4>
    {MEDIA.filter(k => model?.inputs?.[k]).map(k => {
      const port = model.inputs[k];
      return <div className="mi-support" key={k} data-kind={k}><Icon name={k}/>{t(k)}
        <span>{port.local ? t('upload') : t('urlOnly')} · {t(port.exact ? 'required' : 'limit')} {port.max}</span></div>;
    })}
    {!MEDIA.some(k => model?.inputs?.[k]) && <p className="mi-support" data-kind="text"><Icon name="text"/>{t('text')}</p>}
    <InputOrder ui={ui} node={candidate} model={model} incoming={incoming}/>
    {bad && <p className="mi-problem">{t('badOption')}</p>}
    <footer><Button label={t('defaults')} onClick={() => update({ options: {}, size: '', aspect:'', tier:'', quality: '', imageMode: '', negative: '' })}>{t('defaults')}</Button>
      <Button type="submit" className="mi-primary" label={t('apply')}>{t('apply')}</Button></footer>
  </form>;
}

function PromptEditor({ ui, node, close }) {
  const { editor, t } = ui;
  const preset = generating(node) && presetOf(editor.catalog,node);
  const linked = !!wireAt(editor.graph,node.id,'text');
  const locked = fixed(preset);
  const readOnly = locked || linked || editor.locked;
  const [draft,setDraft] = React.useState(node.prompt);
  const text = locked ? preset.content : textAt(editor.graph,node.id,'text',draft);
  const formatted = preset && !locked && preset.content.replaceAll('{prompt}',() => text);
  return <form onSubmit={e => {
    e.preventDefault();
    if (!readOnly && draft !== node.prompt) editor.patch(node.id,{prompt:draft});
    close();
  }}>
    <p className="mi-detail">{labelOf(node,t)}{preset && ' · ' + preset.name}</p>
    {readOnly ? <>
      {(locked || linked) && <p className="mi-detail">{t(locked ? 'fixedPreset' : 'linked')}</p>}
      <p className="mi-recipe">{text}</p>
    </> : <textarea autoFocus className="mi-long-prompt" placeholder={t('write')} aria-label={t('prompt')}
      value={draft} onChange={e=>setDraft(e.target.value)} maxLength={MAX_PROMPT}/>}
    {formatted && <>
      <h4>{t('fullPrompt')}</h4>
      <p className="mi-recipe">{formatted}</p>
    </>}
    <footer>
      <small>{text.length}{!readOnly && ' / ' + MAX_PROMPT}</small>
      <Button label={t(readOnly ? 'close' : 'cancel')} onClick={close}>{t(readOnly ? 'close' : 'cancel')}</Button>
      {!readOnly && <Button type="submit" className="mi-primary" icon="check" label={t('apply')}>{t('apply')}</Button>}
    </footer>
  </form>;
}

function Refine({ ui, node, close }) {
  const { editor, t } = ui;
  const [suggestion, setSuggestion] = React.useState('');
  const [error, setError] = React.useState('');
  React.useEffect(() => {
    const controller = new AbortController();
    const { kind, providerId, model, presetId, prompt } = node;
    editor.api.optimize({ kind, providerId, model, presetId, prompt }, controller.signal)
      .then(result => setSuggestion(result.suggestion)).catch(e => { if (!controller.signal.aborted) setError(e.code || 'aiFailed'); });
    return () => controller.abort();
  }, []);
  return <>
    <p className="mi-detail">{t('aiHint')}</p>
    <p className="mi-recipe">{node.prompt}</p>
    {error ? <p className="mi-problem">{t(error)}</p>
      : <textarea className="mi-suggestion" maxLength={MAX_PROMPT} aria-label={t('suggestion')} value={suggestion}
          onChange={e => setSuggestion(e.target.value)} placeholder="…"/>}
    <footer><Button label={t('cancel')} onClick={close}>{t('cancel')}</Button>
      <Button className="mi-primary" icon="check" label={t('apply')} disabled={!suggestion.trim() || !!error}
        onClick={() => { editor.patch(node.id, { prompt: suggestion }); close(); }}>{t('apply')}</Button></footer>
  </>;
}

function Help({ t }) {
  return <>
    <div className="mi-legend">{KINDS.map(k => <span key={k} data-kind={k}><i/>{t(k)}</span>)}</div>
    <p>{t('linkHint')}</p>
    <p className="mi-detail">{t('execHint')}</p>
    <p className="mi-detail">{t('newVarHint')}</p>
    <p className="mi-problem">{t('redHint')}</p>
    <p className="mi-detail">{t('categoryHint')}</p>
    <p className="mi-detail mi-use-hint"><Icon name="warning" size={15}/>{t('useHint')}</p>
    <div className="mi-shortcuts">{[
      ['foldFlow','Ctrl G'],['addFrame','C'],['editFrame','F2'],['moveFrame','Alt + '+t('drag')],['runFrame','Ctrl ↵'],
      ['add', 'Shift A'], ['pan', 'Space + ' + t('drag')], ['zoom','Ctrl + ' + t('wheel')],
      ['marquee', t('drag')], ['multi','Shift + ' + t('click')], ['fit', 'Home'], ['focus','F'], ['toggleGrid','G'],
      ['selectAll','Ctrl A'], ['copy','Ctrl C'], ['paste','Ctrl V'], ['duplicate','Ctrl D'],
      ['delete','Del'], ['unlink','Alt + ' + t('click')], ['undo','Ctrl Z'], ['redo','Ctrl Y'], ['save','Ctrl S'], ['runSelected','Ctrl ↵'],
      ['stop','Ctrl Alt ↵'], ['close','Esc']
    ].map(([key, value]) => <span key={key}>{t(key)}<kbd>{value}</kbd></span>)}</div>
  </>;
}

function TextDialog({ui,node,field,close}) {
  const {editor,t}=ui;
  const data=toolValue(editor.graph,node);
  const [draft,setDraft]=React.useState(field ? data.values[field] : data.text);
  const readOnly=!field || editor.locked || !!wireAt(editor.graph,node.id,field);
  return <>
    <textarea autoFocus className="mi-long-prompt" value={draft} readOnly={readOnly} maxLength={MAX_PROMPT}
      aria-label={t(field?'editText':'output')} onChange={e=>setDraft(e.target.value)}/>
    <footer>
      <Button icon="download" label={t('download')} onClick={()=>downloadText(node,draft)}>.txt</Button>
      <Button icon="download" label="Markdown" onClick={()=>downloadText(node,draft,'md')}>.md</Button>
      {!readOnly && <Button className="mi-primary" label={t('apply')} onClick={()=>{
        editor.patch(node.id,{params:{...node.params,[field]:draft}});close();
      }}>{t('apply')}</Button>}
    </footer>
  </>;
}

function NegativeEditor({ui,node,field,close}) {
  const {editor,t}=ui;
  const [draft,setDraft]=React.useState(()=>textAt(editor.graph,node.id,field.port,fieldValue(node,field)));
  const locked=editor.locked || !!wireAt(editor.graph,node.id,field.port);
  return <>
    <textarea className="mi-long-prompt" autoFocus aria-label={fieldLabel(field,ui)} readOnly={locked}
      maxLength={Math.min(MAX_PROMPT,field.maxLength || MAX_PROMPT)} value={draft} onChange={e=>setDraft(e.target.value)}/>
    {!locked && <footer><Button className="mi-primary" label={t('apply')} onClick={()=>{
      editor.patch(node.id,fieldPatch(node,field,draft)); close();
    }}>{t('apply')}</Button></footer>}
  </>;
}

export function Dialog({ ui, modal, close }) {
  const { t, editor } = ui;
  const { kind, id, confirm, items } = modal;
  const node = editor.getNode(id);
  const ref = React.useRef(null);
  const [name, setName] = React.useState(node?.title || '');
  React.useLayoutEffect(() => {
    const original = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    if (kind === 'rename' || kind==='editFrame') dialog.querySelector('input').select();
    return () => { dialog.close(); original?.focus?.({ preventScroll: true }); };
  }, []);
  return <dialog className={'mi-popover mi-dialog mi-dialog-' + kind} ref={ref} onCancel={e => { e.preventDefault(); close(); }}
    onClick={e => { if (e.target === e.currentTarget) close(); }} aria-label={t(kind === 'ai' ? 'aiTitle' : kind)}>
    <div>
      <header><strong>{t(kind === 'ai' ? 'aiTitle' : kind)}</strong>
        <Button icon="close" label={t('close')} onClick={close}/></header>
      {kind==='flowSettings' && <FlowSettings ui={ui} id={id} close={close}/>}
      {(kind==='variableSettings' || kind==='addVariable') && <VariableSettings ui={ui} id={id} close={close}/>}
      {kind === 'shortcuts' && <Help t={t}/>}
      {kind === 'ai' && <Refine ui={ui} node={node} close={close}/>}
      {kind === 'negative' && <NegativeEditor ui={ui} node={node} field={modal.field} close={close}/>}
      {kind === 'openPrompt' && <PromptEditor ui={ui} node={node} close={close}/>}
      {kind==='saveTemplate' && <TemplateForm ui={ui} modal={modal} close={close}/>}
      {kind==='examples' && <RecipeList ui={ui} close={close}/>}
      {kind==='editFrame' && <FrameForm ui={ui} id={id} close={close} group={modal.group}/>}
      {kind==='compare' && <Wipe ui={ui} node={node}/>}
      {kind==='order' && <InputOrder ui={ui} node={node} incoming={editor.graph.incoming.get(id).filter(e=>MEDIA.includes(e.kind))}/>}
      {['editText','textResult'].includes(kind) && <TextDialog ui={ui} node={node} field={modal.field} close={close}/>}
      {kind === 'settings' && <Settings ui={ui} node={node} close={close}/>}
      {kind === 'modelFeatures' && node && <ModelFeatures ui={ui} node={node} close={close}/>}
      {kind === 'capLayout' && node && <LayoutPrompt ui={ui} node={node} close={close}/>}
      {['inpaint','outpaint'].includes(kind) && node && <RegionDialog {...{ui,node,modal,close}}/>}
      {kind === 'rename' && <form onSubmit={e => { e.preventDefault(); if(editor.patch(id,{title:name.trim()})) close(); }}>
        <input value={name} maxLength={120} aria-label={t('rename')} placeholder={labelOf(node, t)} onChange={e => setName(e.target.value)}/>
        <footer><Button type="submit" className="mi-primary" label={t('apply')}>{t('apply')}</Button></footer>
      </form>}
      {kind==='resources' && <ResourceLibrary {...{ui,close}}/>}
      {['history','preview'].includes(kind) && node && <ResultDialog {...{ui,node,kind,close}}/>}
      {confirm && <>
        <p>{t(modal.message)}</p>
        {modal.rows && <ol className="mi-batch-preview">{modal.rows.map((s,i)=><li key={i}>{s.slice(0,160)}</li>)}</ol>}
        {items && <ol>{[...new Set(items)].map(i=>{
          const count=items.filter(item=>item===i).length;
          const node=editor.getNode(i),call=editor.getNode(editor.owner(i));
          const flow=isCall(call) && editor.graph.flows.get(call.flowId);
          return <li key={i}>{flow && flow.title+' · '}{labelOf(node,t)} · {node.model || t('defaultAI')}{count>1 && ' × '+count}</li>;
        })}</ol>}
        <footer><Button label={t('cancel')} onClick={close}>{t('cancel')}</Button>
          {kind==='leaveProject' && <Button icon="download" label={t('export')} onClick={()=>ui.exportBoard()}>{t('export')}</Button>}
          <Button className="mi-primary" label={t(kind)} onClick={() => { close(); confirm(); }}>{t(kind)}{items && ' · ' + items.length}</Button>
        </footer>
      </>}
    </div>
  </dialog>;
}
