import React from 'react';
import { createPortal } from 'react-dom';
import { emptyBoard, generating, inputFor, MAX_ZOOM, MEDIA, MIN_ZOOM, readBoard, TYPES } from '../lib/graph.js';
import { portOf } from '../lib/fields.js';
import { Card } from './cards.jsx';
import { Button, Icon, WelcomeArt } from './icons.jsx';
import { Menu, Dialog } from './overlays.jsx';
import { Assistant } from './assistant.jsx';
import { useGestures } from './gestures.js';
import { bounds, center, curve, fit, gridStyle, heightOf, socketPoint, stepZoom, WIDTH, world, zoom } from './layout.js';

function Edges({ ui }) {
  const { editor, link, t } = ui;
  const { board, wire } = editor.state;
  const { nodes, invalid } = editor.graph;
  const pin = link?.pin;
  const origin = pin && nodes.has(pin.id) && socketPoint(nodes.get(pin.id), pin.side, pin.port,editor.graph);
  return <svg className="mi-wires" width="1" height="1" overflow="visible">
    {board.edges.map(e => {
      const a = socketPoint(nodes.get(e.from), 'out', e.kind);
      const b = socketPoint(nodes.get(e.to), 'in', portOf(e),editor.graph);
      const d = curve(a,b);
      const error = invalid.get(e.id);
      return <g key={e.id} data-kind={e.kind} data-wire={e.id}
        className={'mi-wire' + (error ? ' is-broken' : '') + (wire === e.id ? ' is-selected' : '')}>
        <title>{t(error || e.kind)}</title>
        <path className="mi-wire-hit" d={d} />
        <path className="mi-wire-main" d={d}/>
        <g transform={'translate(' + ((a.x+b.x)/2) + ' ' + ((a.y+b.y)/2) + ')'} className="mi-wire-point">
          <circle r="9"/><path d={error ? 'M0 -4V1M0 4V4.1' : 'M-2 -3L2 0L-2 3'}/>
        </g>
      </g>;
    })}
    {origin && <path className="mi-wire-draft" data-kind={pin.kind}
      d={pin.side === 'out' ? curve(origin, link.point) : curve(link.point, origin)} />}
  </svg>;
}

function MiniMap({ ui, size }) {
  const { editor, t } = ui;
  const { nodes, view } = editor.board;
  const scene = bounds(nodes,editor.graph);
  const viewport = { x: -view.x / view.z, y: -view.y / view.z, width: size.width / view.z, height: size.height / view.z };
  const x = Math.min(scene.x, viewport.x), y = Math.min(scene.y, viewport.y);
  const width = Math.max(scene.x + scene.width, viewport.x + viewport.width) - x;
  const height = Math.max(scene.y + scene.height, viewport.y + viewport.height) - y;
  const s = Math.min(136 / width, 80 / height);
  const left = x + width / 2 - 76 / s, top = y + height / 2 - 48 / s;
  const drag = React.useRef(null);
  function go(e) {
    const map = drag.current;
    if (!map) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) * 152 / r.width, py = (e.clientY - r.top) * 96 / r.height;
    editor.view({ ...view, x: size.width / 2 - (map.left + px / map.s) * view.z,
      y: size.height / 2 - (map.top + py / map.s) * view.z });
  }
  return <svg className="mi-minimap mi-float" aria-label={t('map')} viewBox="0 0 152 96"
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { left, top, s }; go(e); }}
    onPointerMove={go} onPointerUp={() => drag.current = null} onPointerCancel={() => drag.current = null}>
    {nodes.map(node => <rect key={node.id} x={(node.x-left)*s} y={(node.y-top)*s} width={WIDTH*s}
      height={heightOf(node,editor.graph)*s} rx="1.5" data-kind={node.kind} fill="var(--type)" opacity=".65" />)}
    <rect x={(viewport.x-left)*s} y={(viewport.y-top)*s} width={viewport.width*s} height={viewport.height*s}
      rx="2" stroke="var(--primary)" strokeWidth="1.2" fill="var(--primary)" fillOpacity=".1" />
  </svg>;
}

function Toolbar({ ui, tool, setTool, expanded }) {
  const { editor, t, generators } = ui;
  const { saving, progress, selected } = editor.state;
  const chosen = selected.filter(id => generators.includes(id));
  const runKey = chosen.length ? 'runSelected' : 'runAll';
  return <div className="mi-toolbar" role="toolbar" aria-label={t('toolbar')}>
    <div className="mi-group">
      <Icon className="mi-brand" name="canvas" size={24}/>
      <button type="button" className={'mi-save ' + saving} title={t(saving || 'save')}
        onClick={() => saving === 'conflict' ? ui.dialog('reload', null, { message: 'conflict', confirm: () => editor.reload() }) : editor.save()}>
        <i/>{t(saving || 'save')}
      </button>
    </div>
    <div className="mi-group mi-edit-tools">
      <Button icon="select" label={t('select')+' (V)'} aria-pressed={tool === 'select'} onClick={() => setTool('select')}/>
      <Button icon="hand" label={t('pan')+' (H)'} aria-pressed={tool === 'pan'} onClick={() => setTool('pan')}/>
      <i className="mi-divider"/>
      <Button icon="undo" label={t('undo')+' (Ctrl Z)'} disabled={!editor.past.length || editor.locked} onClick={() => editor.history()}/>
      <Button icon="redo" label={t('redo')+' (Ctrl Y)'} disabled={!editor.future.length || editor.locked} onClick={() => editor.history(true)}/>
      <Button icon="arrange" className="mi-wide" label={t('arrange')} disabled={!editor.board.nodes.length || editor.locked} onClick={ui.arrange}/>
    </div>
    <div className="mi-group mi-actions">
      {progress ? <Button icon="stop" className="mi-stop" size={13} label={t('stop')} disabled={progress.stopping} onClick={() => editor.stop()}>
        {t(progress.stopping ? 'stopping' : 'stop')} {progress.step+1}/{progress.order.length}
      </Button> : <Button className="mi-primary" icon="play" size={13} label={t(runKey)} disabled={!generators.length}
        onClick={() => ui.run(chosen.length ? chosen : generators)}><span>{t(runKey)}</span></Button>}
      <Button icon={expanded ? 'shrink' : 'expand'} label={t(expanded ? 'shrink' : 'expand')} onClick={ui.toggleExpand}/>
      <Button icon="more" label={t('more')} onClick={e => ui.openMenu('more', e.currentTarget)}/>
    </div>
  </div>;
}

function Palette({ ui }) {
  const { editor, t } = ui;
  return <div className="mi-palette mi-float">
    <Button icon="add" className="mi-add" size={20} label={t('add')} disabled={editor.locked} onClick={e => ui.openMenu('add', e.currentTarget)}/>
    <hr/>
    {TYPES.map(k => <Button key={k} icon={k} label={t(k + (k === 'text' ? 'Source' : 'Node'))} data-kind={k} size={18}
      disabled={editor.locked} onClick={() => ui.create(k, k === 'text' ? 'source' : 'generate')}/>)}
    <hr/>
    <Button icon="upload" size={17} label={t('upload')} disabled={editor.locked} onClick={() => ui.pickFile({})}/>
  </div>;
}

function Gate({ code, editor, t }) {
  return <div className="mi-gate">
    <div className="mi-ghost" aria-hidden="true"><WelcomeArt/></div>
    <div className="mi-gate-message">
      <Icon name={code === 'loading' ? 'canvas' : 'plugin'} size={35}/>
      <strong>{t(code)}</strong>
      {['missing','upgrade','noModels'].includes(code) && <p>{t('missingHint')}</p>}
      {code !== 'loading' && <Button icon="refresh" label={t('retry')} onClick={() => editor.refresh()}>{t('retry')}</Button>}
    </div>
  </div>;
}

const GRID_KEY = 'dsh-mo-infcanvas.grid';
export function Workspace({ editor, t, dark, host, attach }) {
  const state = React.useSyncExternalStore(editor.subscribe, editor.snapshot);
  const { board, selected, gate, toast } = state;
  const { nodes, view } = board;
  const root = React.useRef(null), stage = React.useRef(null);
  const [size,setSize] = React.useState({ width: 900, height: 560 });
  const [modal,setModal] = React.useState(null);
  const [menu,setMenu] = React.useState(null);
  const [tool,setTool] = React.useState('select');
  const [expanded,setExpanded] = React.useState(false);
  const [map,setMap] = React.useState(true);
  const [grid,setGrid] = React.useState(() => {
    try { return localStorage.getItem(GRID_KEY) !== 'off'; } catch { return true; }
  });
  const pick = React.useRef(null), files = React.useRef(null), workflow = React.useRef(null);
  const rect = () => stage.current?.getBoundingClientRect() || size;
  const focus = () => stage.current?.focus({ preventScroll: true });
  const closeMenu = () => { if (menu) { setMenu(null); focus(); } };
  const dialog = (kind, id, extra = {}) => {
    if (kind === 'clear') extra = { message: 'clearHint', confirm: () => { editor.change(emptyBoard()); editor.select([]); } };
    setModal({ kind, id, ...extra });
  };
  const createSpot = () => {
    const at = world(center(rect()), editor.board.view);
    return { x: at.x - WIDTH/2, y: at.y - 140 };
  };
  const ui = {
    t, language:t('language'), editor, dialog, closeMenu, generators: nodes.filter(generating).map(n => n.id),
    openMenu(kind, anchor, id, pin) {
      const r = root.current.getBoundingClientRect();
      const a = anchor.getBoundingClientRect?.();
      const x = a ? a.left : anchor.clientX;
      const y = a ? a.bottom + 5 : anchor.clientY;
      if (id && kind === 'node' && !selected.includes(id)) editor.select([id]);
      setMenu({ kind, id, pin, x: x - r.left, y: y - r.top, at: createSpot() });
    },
    addAt(local, pin) {
      const r = root.current.getBoundingClientRect();
      const s = rect();
      const at = world(local, editor.board.view);
      if (pin?.side === 'in') at.x -= WIDTH;
      setMenu({ kind: 'add', x: s.left - r.left + local.x, y: s.top - r.top + local.y, at, pin });
    },
    create(kind, role, at = createSpot(), pin) {
      if (editor.add(kind, role, at, pin)) { setTool('select'); focus(); }
    },
    addInput(anchor, node, kind, port) {
      const pin = { id: node.id, side: 'in', kind };
      const at = { x: node.x - WIDTH - 96, y: node.y };
      if (port.local) ui.pickFile({ position: at, pin });
      else ui.create(kind, 'source', at, pin);
    },
    pickFile(options) {
      pick.current = options;
      const kind = options.pin?.kind || options.replace?.kind;
      files.current.accept = kind === 'image' ? 'image/png,image/jpeg,image/webp,image/gif' :
        kind === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime';
      files.current.click();
    },
    run(ids) {
      if (editor.locked || !ids.length) return;
      const order = editor.check(ids);
      if (!order.length) { if (editor.state.error) ui.fit(true); return; }
      if (order.length > 1) dialog('run', null, { message: 'runCount', items: order, confirm: () => editor.run(ids) });
      else editor.run(ids);
    },
    fit(selection = false) {
      const current = editor.board.nodes;
      const list = selection && editor.state.selected.length ? current.filter(n => editor.state.selected.includes(n.id)) : current;
      editor.view(fit(list, rect(),editor.graph));
    },
    zoom(z) { editor.view(zoom(editor.board.view,center(rect()),z)); },
    zoomBy(step) { ui.zoom(stepZoom(editor.board.view.z, step)); },
    grid,
    toggleGrid() {
      setGrid(!grid);
      try { localStorage.setItem(GRID_KEY, grid ? 'off' : 'on'); } catch { /* Storage is optional. */ }
    },
    toggleExpand() { setExpanded(v => !v); },
    toggleMap() { setMap(v => !v); },
    arrange() { editor.tidy(rect()); },
    selectAll() { editor.select(nodes.map(n => n.id)); },
    duplicate() { if (editor.state.selected.length) { editor.copy(); editor.paste(); } },
    cut() { if (!editor.locked) { editor.copy(); editor.remove(); } },
    exportBoard() {
      const blob = new Blob([JSON.stringify(editor.board, null, 2)], { type: 'application/json' });
      const src = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = src; a.download = 'infcanvas-' + new Date().toISOString().slice(0,10) + '.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(src), 5000);
      editor.notify('exportHint');
    },
    importBoard() { if (!editor.locked) workflow.current.click(); }
  };
  const gestures = useGestures(ui, stage, tool, setTool, modal, menu, expanded);
  Object.assign(ui, { link: gestures.link, keyboardLink: gestures.keyboardLink });
  const interacting = React.useRef(false);
  interacting.current = !!(modal || menu || gestures.link || gestures.moving);
  React.useEffect(() => {
    if (gate) { setExpanded(false); setMenu(null); setModal(null); }
  }, [gate]);
  React.useLayoutEffect(() => {
    if (!stage.current) return;
    const resize = () => setSize({ width: rect().width, height: rect().height });
    const observer = new ResizeObserver(resize);
    observer.observe(stage.current);
    resize();
    focus();
    return () => observer.disconnect();
  }, [editor, expanded, !!gate]);
  React.useEffect(() => {
    editor.refresh();
    const refresh = () => { if (!document.hidden && !interacting.current && !editor.state.progress) editor.refresh(); };
    window.addEventListener('focus', refresh);
    window.addEventListener('mo-image-config-saved', refresh);
    window.addEventListener('mo-anything-media-saved', refresh);
    document.addEventListener('visibilitychange', refresh);
    const timer = setInterval(refresh,45000);
    const flush = () => editor.save();
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('mo-image-config-saved', refresh);
      window.removeEventListener('mo-anything-media-saved', refresh);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', refresh);
      clearInterval(timer);
      editor.save();
    };
  }, [editor]);
  React.useEffect(() => {
    if (!menu) return;
    function close(e) { if (!root.current?.querySelector('.mi-menu')?.contains(e.target)) setMenu(null); }
    document.addEventListener('pointerdown', close, true);
    return () => document.removeEventListener('pointerdown', close, true);
  }, [menu]);
  const { box, moving, link, panning, drop } = gestures;
  // Camera changes only transform the world. Preserve live media controls and
  // avoid rebuilding potentially hundreds of input widgets on every wheel tick.
  const cards = React.useMemo(() => nodes.map((node,i) =>
    <Card key={node.id} ui={ui} node={node} selected={selected.includes(node.id)}
      moving={moving?.includes(node.id)} number={i + 1}/>),
    [editor.graph, state.progress, state.error, selected, moving, link?.pin, ui.language, gate]);
  const wires = React.useMemo(() => <Edges ui={ui}/>,[editor.graph, state.wire, link, ui.language]);
  const body = <section className={'mi-root' + (expanded && !host ? ' mi-expanded' : '')} data-theme={dark ? 'dark' : 'light'}
      ref={root} aria-label={t('tab')} {...gestures.rootEvents}>
    {gate ? <Gate code={gate} editor={editor} t={t}/> : <>
      <Toolbar ui={ui} tool={tool} setTool={setTool} expanded={expanded}/>
      <div className="mi-content-area">
        <div ref={stage} tabIndex={0} aria-label={t('tab')} role="application"
          className={'mi-stage' + (tool === 'pan' ? ' mi-hand' : '') + (panning ? ' mi-panning' : '') + (link ? ' mi-linking' : '')}
          style={gridStyle(view, grid)}
          {...gestures.stageEvents}>
          <div className="mi-world" style={{ transform: 'translate('+view.x+'px,'+view.y+'px) scale('+view.z+')' }}>
            {wires}
            {cards}
          </div>
          {box && <div className="mi-box" style={{ left:box.x, top:box.y, width:box.width, height:box.height }}/>}
          {!nodes.length && <div className="mi-welcome">
            <WelcomeArt/><strong>{t('welcome')}</strong><p>{t('welcomeHint')}</p>
            <div className="mi-group"><Button icon="add" label={t('add')} className="mi-primary"
              onClick={e => ui.openMenu('add', e.currentTarget)}>{t('add')}</Button>
              <Button icon="arrange" label={t('template')} onClick={() => editor.template(rect())}>{t('template')}</Button>
            </div>
          </div>}
        </div>
        <Palette ui={ui}/>
        <div className="mi-zoom mi-float">
          <Button icon="minus" size={15} label={t('zoomOut')} disabled={view.z <= MIN_ZOOM} onClick={() => ui.zoomBy(-1)}/>
          <Button className="mi-percent" label={t('reset')} onClick={() => ui.zoom(1)}>{Math.round(view.z * 100)}%</Button>
          <Button icon="add" size={15} label={t('zoomIn')} disabled={view.z >= MAX_ZOOM} onClick={() => ui.zoomBy(1)}/>
          <i className="mi-divider"/>
          <Button icon="fit" label={t('fit')+' (Home)'} onClick={() => ui.fit()}/>
          <Button className="mi-wide" icon="map" label={t('map')} aria-pressed={map} onClick={ui.toggleMap}/>
          <Button icon="help" label={t('shortcuts')} onClick={() => dialog('shortcuts')}/>
        </div>
        {map && !!nodes.length && size.width >= 580 && size.height >= 380 && <MiniMap ui={ui} size={size}/>}
        {link && <div className="mi-tip mi-float">{t('linkHint')}</div>}
        {drop && <div className="mi-drop">{t('drop')}</div>}
        {toast && <div role="status" className={'mi-toast mi-float' + (toast.error ? ' mi-problem' : '')}>
          <Icon name={toast.error ? 'warning' : 'check'}/>{t(toast.code)}
        </div>}
      </div>
      <input hidden type="file" ref={files} onChange={async e => {
        const file = e.target.files[0]; e.target.value = '';
        const { position, pin, replace } = pick.current;
        await editor.upload(file, position || createSpot(), pin, replace);
        if (pin) ui.fit();
      }}/>
      <input hidden ref={workflow} type="file" accept=".json,application/json" onChange={async e => {
        const file = e.target.files[0]; e.target.value = '';
        if (!file) return;
        if (file.size > 8 * 1024 * 1024) return editor.notify('tooLarge', { error: true });
        try {
          const imported = readBoard(JSON.parse(await file.text()));
          dialog('import', null, { message: 'importHint', confirm: () => { editor.change(imported); editor.select([]); } });
        } catch { editor.notify('badGraph', { error: true }); }
      }}/>
      {menu && <Menu key={menu.kind + (menu.id || '')} ui={ui} menu={menu}/>}
      {modal && <Dialog ui={ui} modal={modal} close={() => { setModal(null); focus(); }}/>}
    </>}
  </section>;
  if (!host) return expanded ? createPortal(<div className="mi-page">{body}</div>, document.body) : body;
  return <>{body}<Assistant {...{host, attach, root, editor, t, expanded, stage, gate:!!gate}}/></>;
}
