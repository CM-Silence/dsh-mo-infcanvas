import React from 'react';
import { findModel, fixed, generating, inputFor, MAX_PROMPT, MEDIA, modelForLink, modelPatch, presetOf, TYPES } from '../lib/graph.js';
import { portOf, resolvedFields, textAt, wireAt } from '../lib/fields.js';
import { Field, fieldLabel, labelOf, Player } from './cards.jsx';
import { Button, Icon } from './icons.jsx';

function MenuRow({ icon, label, hint, kind, children, active, danger, disabled, onClick }) {
  return <button type="button" className={'mi-menu-row' + (active ? ' is-active' : '') + (danger ? ' is-danger' : '')}
    role="menuitem" disabled={disabled} onClick={onClick} data-kind={kind} title={label}>
    <Icon name={icon} size={16}/><span>{label}{children}</span>{hint && <kbd>{hint}</kbd>}{active && <Icon name="check" size={14}/>}
  </button>;
}

export function Menu({ ui, menu }) {
  const { editor, t } = ui;
  const { kind, id, pin } = menu;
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
    const box = ref.current.getBoundingClientRect();
    const parent = ref.current.parentElement.getBoundingClientRect();
    // Reserve room for the second level before it opens. Its search field
    // stays at the same coordinates when entering a provider or filtering.
    const height = kind === 'models' ? Math.min(366, parent.height - 12) : box.height;
    setPosition({ left: Math.max(6, Math.min(menu.x, parent.width - box.width - 6)),
      top: Math.max(6, Math.min(menu.y, parent.height - height - 6)) });
  }, [menu.x, menu.y, kind]);
  const action = fn => () => { ui.closeMenu(); fn(); };
  const match = text => text.toLowerCase().includes(query.trim().toLowerCase());
  const item = (icon, key, fn, hint, disabled, danger) => <MenuRow key={key} icon={icon} label={t(key)} hint={hint}
    disabled={disabled} danger={danger} onClick={action(fn)}/>;
  const locked = editor.locked;
  const providers = new Map();
  if (kind === 'models') for (const m of editor.catalog.models) {
    if (m.kind !== node?.kind || !match([m.providerName, m.providerId, m.name, m.model].join(' '))) continue;
    if (!providers.has(m.providerId)) providers.set(m.providerId, []);
    providers.get(m.providerId).push(m);
  }
  const models = providers.get(provider?.id) || [];
  const compatible = (role, type) => {
    if (!pin) return true;
    if (pin.side === 'out') return role === 'generate' && modelForLink(editor.catalog, type, editor.getNode(pin.id));
    if (type !== pin.kind) return false;
    return role === 'source' || inputFor(editor.getNode(pin.id), type, editor.catalog, pin.port)?.local;
  };
  const groups = ['generate', 'source'].map(role => {
    const rows = (role === 'generate' ? MEDIA : TYPES).filter(k => compatible(role, k) &&
      match(t(k + (role === 'generate' ? 'Node' : 'Source')) + ' ' + k));
    return rows.length ? <React.Fragment key={role}>
      <small>{t(role === 'generate' ? 'nodes' : 'sources')}</small>
      {rows.map(k => <MenuRow key={k} icon={k} kind={k} label={t(k + (role === 'generate' ? 'Node' : 'Source'))}
        disabled={locked} onClick={action(() => ui.create(k, role, menu.at, pin))}/>)}
    </React.Fragment> : null;
  });
  const processors = ['join','format'].filter(role => (!pin || pin.kind === 'text') && match(t(role) + ' ' + role));
  if (processors.length) groups.push(<React.Fragment key="processors">
    <small>{t('processors')}</small>
    {processors.map(role => <MenuRow key={role} icon={role} kind="text" label={t(role)} disabled={locked}
      onClick={action(() => ui.create('text', role, menu.at, pin))}/>)}
  </React.Fragment>);
  const selected = editor.state.selected;
  const generators = selected.filter(i => generating(editor.getNode(i)));
  const search = kind === 'models' || kind === 'add';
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
    {search && <label className="mi-search"><Icon name="search" size={15}/><input autoFocus type="search"
      placeholder={t(kind === 'add' ? 'search' : 'searchModels')} value={query} onChange={e => setQuery(e.target.value)}/></label>}
    {kind === 'add' && <>
      {groups.some(Boolean) ? groups : <small>{t('nothing')}</small>}
      {!query && !pin && <>
        <hr/>{item('upload', 'upload', () => ui.pickFile({ position: menu.at }), null, locked)}
        {editor.clipboard && item('copy','paste',() => editor.paste(menu.at),'Ctrl V',locked)}
        {editor.board.nodes.length > 0 && <>
          <hr/>{item('fit', 'fit', () => ui.fit(), 'Home')}
          {item('arrange', 'arrange', ui.arrange, null, locked)}
          {item('select', 'selectAll', ui.selectAll, 'Ctrl A')}
        </>}
      </>}
    </>}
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
        <span className="mi-model-inputs">{TYPES.map(k => m.inputs[k] && <i key={k} data-kind={k} title={t(k)} />)}</span>
      </MenuRow>)}
      {!(provider ? models.length : providers.size) && <small>{t('nothing')}</small>}
      </div>
      <hr/>{item('refresh', 'models', () => editor.refresh(true))}
    </>}
    {kind === 'node' && node && <>
      {generators.length > 0 && item('play', 'runSelected', () => ui.run(generators), 'Ctrl ↵', locked)}
      {generating(node) && item('options', 'settings', () => ui.dialog('settings', id), null, locked)}
      {item('edit', 'rename', () => ui.dialog('rename', id), 'F2', locked)}
      {item('fit', 'focus', () => ui.fit(true), 'F')}
      <hr/>{item('copy', 'copy', () => editor.copy(), 'Ctrl C')}
      {item('copy', 'duplicate', ui.duplicate, 'Ctrl D', locked)}
      {item('cut', 'cut', ui.cut, 'Ctrl X', locked)}
      <hr/>{item('trash', 'delete', () => editor.remove(), 'Del', locked, true)}
    </>}
    {kind === 'pin' && <>
      {generating(node) && item('options', 'settings', () => ui.dialog('settings', id), null, locked)}
      {item('cut','unlink',() => editor.unlink(pin),'Alt + '+t('click'),locked,true)}
    </>}
    {kind === 'edge' && <>
      {editor.graph.invalid.has(id) && <small className="mi-problem">{t(editor.graph.invalid.get(id))}</small>}
      {item('cut', 'unlink', () => editor.remove([], id), 'Del', locked, true)}
    </>}
    {kind === 'more' && <>
      {item('refresh', 'models', () => editor.refresh(true), null, locked)}
      {item('save', 'save', () => editor.save(), 'Ctrl S')}
      {item('download','export',ui.exportBoard)}
      {item('upload','import',ui.importBoard,'Ctrl O',locked)}
      <hr/>{item('arrange', 'arrange', ui.arrange, null, locked)}
      {item('map', 'map', ui.toggleMap)}
      {item('grid', ui.grid ? 'hideGrid' : 'showGrid', ui.toggleGrid, 'G')}
      {item('help', 'shortcuts', () => ui.dialog('shortcuts'), '?')}
      <hr/>{item('trash','clear',() => ui.dialog('clear'),null,locked || !editor.board.nodes.length,true)}
    </>}
  </div>;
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
  const incoming = editor.graph.incoming.get(node.id);
  const preset = presetOf(editor.catalog, node);
  return <form onSubmit={e => {
    e.preventDefault();
    if (resolvedFields(candidate,editor.graph).bad) { setQuery(''); setBad(true); return; }
    if (Object.keys(draft).length) editor.patch(node.id, draft);
    close();
  }}>
    <p className="mi-detail">{model ? model.providerName + ' / ' + model.model : t('modelMissing')}</p>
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
    {MEDIA.filter(k => model?.inputs[k]).map(k => {
      const port = model.inputs[k];
      return <div className="mi-support" key={k} data-kind={k}><Icon name={k}/>{t(k)}
        <span>{port.local ? t('upload') : t('urlOnly')} · {t(port.exact ? 'required' : 'limit')} {port.max}</span></div>;
    })}
    {!MEDIA.some(k => model?.inputs[k]) && <p className="mi-support" data-kind="text"><Icon name="text"/>{t('text')}</p>}
    {incoming.length > 0 && <h4>{t('order')}</h4>}
    {incoming.map(e => {
      const siblings = incoming.filter(other => portOf(other) === portOf(e));
      const index = siblings.indexOf(e);
      const slot = model?.inputs[e.kind]?.slots?.[index];
      const role = e.kind === 'text' ? portOf(e) === 'text' ? t('prompt') : portOf(e).replace(/^option:/,'') : index + 1;
      const label = [role,slot,labelOf(editor.getNode(e.from),t)].filter(Boolean).join(' · ');
      return <div className={'mi-ref-row' + (editor.graph.invalid.has(e.id) ? ' is-broken' : '')} key={e.id} data-kind={e.kind}>
        <Icon name={e.kind}/><span title={label}>{label}</span>
        {siblings.length > 1 && <>
          <Button icon="left" label={t('earlier')} disabled={index === 0} onClick={() => editor.reorder(e.id, -1)}/>
          <Button icon="right" label={t('later')} disabled={index === siblings.length - 1} onClick={() => editor.reorder(e.id, 1)}/>
        </>}
        <Button icon="close" label={t('unlink')} onClick={() => editor.remove([], e.id)}/>
      </div>;
    })}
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
    <div className="mi-legend">{TYPES.map(k => <span key={k} data-kind={k}><i/>{t(k)}</span>)}</div>
    <p>{t('linkHint')}</p><p className="mi-problem">{t('redHint')}</p>
    <div className="mi-shortcuts">{[
      ['add', 'Shift A'], ['pan', 'Space + ' + t('drag')], ['zoom','Ctrl + ' + t('wheel')],
      ['marquee', t('drag')], ['multi','Shift + ' + t('click')], ['fit', 'Home'], ['focus','F'], ['toggleGrid','G'],
      ['selectAll','Ctrl A'], ['copy','Ctrl C'], ['paste','Ctrl V'], ['duplicate','Ctrl D'],
      ['delete','Del'], ['unlink','Alt + ' + t('click')], ['undo','Ctrl Z'], ['redo','Ctrl Y'], ['save','Ctrl S'], ['runSelected','Ctrl ↵'],
      ['stop','Ctrl Alt ↵'], ['close','Esc']
    ].map(([key, value]) => <span key={key}>{t(key)}<kbd>{value}</kbd></span>)}</div>
  </>;
}

export function Dialog({ ui, modal, close }) {
  const { t, editor } = ui;
  const { kind, id, confirm, items } = modal;
  const node = editor.getNode(id);
  const ref = React.useRef(null);
  const [name, setName] = React.useState(node?.title || '');
  const [index, setIndex] = React.useState(0);
  const result = node?.results?.[index];
  const asset = result?.asset || node?.asset;
  React.useLayoutEffect(() => {
    const original = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    if (kind === 'rename') dialog.querySelector('input').select();
    return () => { dialog.close(); original?.focus?.({ preventScroll: true }); };
  }, []);
  return <dialog className={'mi-popover mi-dialog mi-dialog-' + kind} ref={ref} onCancel={e => { e.preventDefault(); close(); }}
    onClick={e => { if (e.target === e.currentTarget) close(); }} aria-label={t(kind === 'ai' ? 'aiTitle' : kind)}>
    <div>
      <header><strong>{t(kind === 'ai' ? 'aiTitle' : kind)}</strong>
        <Button icon="close" label={t('close')} onClick={close}/></header>
      {kind === 'shortcuts' && <Help t={t}/>}
      {kind === 'ai' && <Refine ui={ui} node={node} close={close}/>}
      {kind === 'openPrompt' && <PromptEditor ui={ui} node={node} close={close}/>}
      {kind === 'settings' && <Settings ui={ui} node={node} close={close}/>}
      {kind === 'rename' && <form onSubmit={e => { e.preventDefault(); editor.patch(id, { title: name.trim() }); close(); }}>
        <input value={name} maxLength={120} aria-label={t('rename')} placeholder={labelOf(node, t)} onChange={e => setName(e.target.value)}/>
        <footer><Button type="submit" className="mi-primary" label={t('apply')}>{t('apply')}</Button></footer>
      </form>}
      {['history','preview'].includes(kind) && asset && <>
        <div className="mi-large"><Player ui={ui} kind={node.kind} asset={asset} large/></div>
        {result && <p className="mi-detail">{result.model} · {new Date(result.time).toLocaleString()}</p>}
        <footer>
          {kind === 'history' && <>
            <Button icon="left" label={t('earlier')} disabled={index === 0} onClick={() => setIndex(index - 1)}/>
            {index+1} / {node.results.length}
            <Button icon="right" label={t('later')} disabled={index + 1 >= node.results.length} onClick={() => setIndex(index + 1)}/>
            <Button icon="check" label={t('useResult')} disabled={editor.locked || index === 0 && !node.dirty}
              onClick={() => { editor.chooseResult(id, index); close(); }}>{t('useResult')}</Button>
          </>}
          <a href={editor.api.file(node.kind, asset)} download={asset} className="mi-btn mi-primary"><Icon name="download"/>{t('download')}</a>
        </footer>
      </>}
      {confirm && <>
        <p>{t(modal.message)}</p>
        {items && <ol>{items.map(i => <li key={i}>{labelOf(editor.getNode(i), t)} · {editor.getNode(i).model}</li>)}</ol>}
        <footer><Button label={t('cancel')} onClick={close}>{t('cancel')}</Button>
          <Button className="mi-primary" label={t(kind)} onClick={() => { close(); confirm(); }}>{t(kind)}{items && ' · ' + items.length}</Button>
        </footer>
      </>}
    </div>
  </dialog>;
}
