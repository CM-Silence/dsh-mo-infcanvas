import React from 'react';
import { createPortal } from 'react-dom';
import { emptyBoard, MAX_ZOOM, MIN_ZOOM, readBoard, TYPES } from '../lib/graph.js';
import { executes, expansionLimit, specFor } from '../lib/tools.js';
import { tints } from '../lib/frames.js';
import { fitTemplate } from './recipes.js';
import { Editor } from './editor.js';
import { Frame } from './frame.jsx';
import { portOf, toolValue } from '../lib/fields.js';
import { boundary, flowNode, isCall, startOf } from '../lib/flows.js';
import { ENTRY, EXEC, isControl } from '../lib/control.js';
import { isAccess, isSetter, variableRole } from '../lib/variables.js';
import { Library, Tabs } from './flow-library.jsx';
import { Card, fieldLabel } from './cards.jsx';
import { Brand, Button, Icon, WelcomeArt } from './icons.jsx';
import { Menu, Dialog } from './overlays.jsx';
import { Assistant } from './assistant.jsx';
import { Gate, TermsDialog } from './agreement.jsx';
import { cardInView, pointInView, viewportCells } from './viewport.js';
import { useGestures } from './gestures.js';
import { bounds, center, curve, fit, gridStyle, heightOf, socketPoint, stepZoom, wireRouter, WIDTH, widthOf, world, zoom } from './layout.js';

const Wire=React.memo(function Wire({id,kind,style,label,error,x,y,path,point}) {
  return <g data-kind={kind} data-wire={id} className={style}>
    <title>{label}</title>
    <path className="mi-wire-hit" d={path}/>
    <path className="mi-wire-main" d={path}/>
    {point && <g transform={'translate(' + x + ' ' + y + ')'} className="mi-wire-point">
      <circle r="9"/><path d={error ? 'M0 -4V1M0 4V4.1' : 'M-2 -3L2 0L-2 3'}/>
    </g>}
  </g>;
});

// During a translation, only cards whose positions changed need new DOM.
// Once the gesture ends discard the shortcut and refresh all input state.
const CanvasCard=React.memo(Card,(prev,next)=>!!next.drag && prev.drag===next.drag &&
  prev.node===next.node && prev.selected===next.selected && prev.number===next.number);

function Edges({ ui, clip }) {
  const { editor, t } = ui;
  const link=ui.link || ui.draftWire;
  const { wire } = editor.state;
  const board=editor.board;
  const { nodes, invalid } = editor.graph;
  const route = wireRouter(editor.visibleNodes,editor.graph,clip);
  const pin = link?.pin;
  const origin = pin && nodes.has(pin.id) && socketPoint(nodes.get(pin.id), pin.side, pin.port,editor.graph);
  return <svg className="mi-wires" width="1" height="1" overflow="visible">
    {[...board.edges,...editor.graph.exec].map(e => {
      const a = socketPoint(nodes.get(e.from), 'out', e.out || e.kind,editor.graph);
      const b = socketPoint(nodes.get(e.to), 'in', portOf(e),editor.graph);
      const lane=route(a,b);
      const point=pointInView(clip,lane);
      if(!lane.path && !point) return null;
      const error=invalid.get(e.id);
      const style='mi-wire' + (editor.graph.inactive.has(e.id) ? ' is-inactive' : '') +
        (error ? ' is-broken' : '') + (wire === e.id ? ' is-selected' : '');
      return <Wire key={e.id} id={e.id} kind={e.kind} style={style} label={t(error || e.kind)}
        error={!!error} point={point} {...lane}/>;
    })}
    {origin && <path className="mi-wire-draft" data-kind={pin.kind}
      d={pin.side === 'out' ? curve(origin, link.point, clip) : curve(link.point, origin, clip)} />}
  </svg>;
}

function MiniMap({ ui, size }) {
  const { editor, t } = ui;
  const {view}=editor.board, nodes=editor.visibleNodes;
  const scene = bounds(editor.objects,editor.graph);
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
    {editor.board.frames?.map(f=><rect key={f.id} x={(f.x-left)*s} y={(f.y-top)*s} width={f.width*s} height={f.height*s}
      rx="1.5" stroke={tints[f.color]} strokeWidth=".8" fill={tints[f.color]} fillOpacity=".15"/>)}
    {nodes.map(node => <rect key={node.id} x={(node.x-left)*s} y={(node.y-top)*s} width={widthOf(node)*s}
      height={heightOf(node,editor.graph)*s} rx="1.5" data-kind={node.kind} fill="var(--type)" opacity=".65" />)}
    <rect x={(viewport.x-left)*s} y={(viewport.y-top)*s} width={viewport.width*s} height={viewport.height*s}
      rx="2" stroke="var(--primary)" strokeWidth="1.2" fill="var(--primary)" fillOpacity=".1" />
  </svg>;
}

function Toolbar({ ui, tool, setTool, expanded }) {
  const { editor, t, generators } = ui;
  const { saving, progress, selected } = editor.state;
  const runKey = generators.includes(startOf(editor.board)?.id) ? 'runStart' : editor.state.frame ? 'runFrame' : generators.some(id=>selected.includes(editor.owner(id))) ? 'runSelected' : 'runAll';
  return <div className="mi-toolbar" role="toolbar" aria-label={t('toolbar')}>
    <div className="mi-group">
      {editor.templateMeta ? <Brand dark={ui.dark}/> :
        <Button className="mi-project-switch" label={t('projects')} icon="folder" onClick={ui.showProjects} disabled={editor.locked}>
          <span title={ui.projectInfo.dir}>{ui.projectInfo.title}</span><Icon name="down" size={13}/>
        </Button>}
      {!editor.templateMeta && <button type="button" className={'mi-save ' + saving} title={t(saving || 'save')}
        onClick={() => saving === 'conflict' ? ui.dialog('reload', null, { message: 'conflict', confirm: () => editor.reload() }) : editor.save()}>
        <i/>{t(saving || 'save')}
      </button>}
      {!editor.templateMeta && <Button label={t('resources')} className="mi-show-resources" icon="assets"
        onClick={()=>ui.dialog('resources')}/>}
      <Button icon="grid" className="mi-template-library" label={t('examples')} disabled={editor.locked}
        onClick={()=>ui.dialog('examples')}/>
    </div>
    <div className="mi-group mi-edit-tools">
      <Button icon="select" label={t('select')+' (V)'} aria-pressed={tool === 'select'} onClick={() => setTool('select')}/>
      <Button icon="hand" label={t('pan')+' (H)'} aria-pressed={tool === 'pan'} onClick={() => setTool('pan')}/>
      <i className="mi-divider"/>
      <Button icon="undo" label={t('undo')+' (Ctrl Z)'} disabled={!editor.past.length || editor.locked} onClick={() => editor.history()}/>
      <Button icon="redo" label={t('redo')+' (Ctrl Y)'} disabled={!editor.future.length || editor.locked} onClick={() => editor.history(true)}/>
      <Button icon="arrange" className="mi-wide" label={t('arrange')} disabled={!editor.hasContent || editor.locked} onClick={ui.arrange}/>
    </div>
    <div className="mi-group mi-actions">
      {progress ? <Button icon="stop" className="mi-stop" size={13} label={t('stop')} disabled={progress.stopping} onClick={() => editor.stop()}>
        {t(progress.stopping ? 'stopping' : 'stop')} {progress.total>0 && progress.complete+'/'+progress.total}
      </Button> : <Button className="mi-primary" icon="play" size={13} label={t(runKey)} disabled={!generators.length}
        onClick={() => ui.run(generators,!!editor.state.frame)}><span>{t(runKey)}</span></Button>}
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
    <Button icon="frame" size={18} label={t('addFrame')+' (C)'} disabled={editor.locked} onClick={()=>ui.comment()}/>
    <Button icon="upload" size={17} label={t('upload')} disabled={editor.locked} onClick={() => ui.pickFile({})}/>
  </div>;
}

const GRID_KEY = 'dsh-mo-infcanvas.grid';
// Keep the project board, its undo stack and its autosave target
// completely separate from the temporary editor used to revise a template.
export function Workspace({editor:base,...props}) {
  const [draft,setDraft]=React.useState(base.templateDraft);
  function edit(board,item) {
    const api={...base.api,save:async(_,revision)=>({revision:revision+1})};
    const editor=new Editor(base.workflow+':template:'+item.id,api);
    editor.templateMeta=item;
    editor.saved=board;
    editor.ready=true;
    editor.set({board,catalog:base.catalog,gate:''});
    base.templateDraft=editor;
    setDraft(editor);
  }
  function exit(saved) {
    if(draft?.task) return;
    base.templateDraft=undefined;
    setDraft(undefined);
    if(saved) base.notify('templateSaved');
  }
  return <WorkspaceStage {...props} key={draft?'template':'project'} editor={draft || base} edit={edit} exit={exit}/>;
}

function WorkspaceStage({ editor, t, dark, projectInfo, showProjects, edit, exit }) {
  const state = React.useSyncExternalStore(editor.subscribe, editor.snapshot);
  const { selected, gate, toast } = state;
  const board=editor.board;
  const dragItem=React.useRef(null);
  const [libraryChoice,setLibrary]=React.useState(()=>{
    try {
      const v=localStorage.getItem('mi-library');
      return v===null?null:v==='open';
    } catch {return null;}
  });
  const { nodes, view } = board;
  const root = React.useRef(null), stage = React.useRef(null);
  const [size,setSize] = React.useState({ width: 900, height: 560 });
  const library=libraryChoice ?? (size.width>=1060 && size.height>=525);
  const [modal,setModal] = React.useState(null);
  const [editingFrame,editFrame] = React.useState(null);
  const [menu,setMenu] = React.useState(null);
  const [tool,setTool] = React.useState('select');
  const [expanded,setExpanded] = React.useState(false);
  const [map,setMap] = React.useState(true);
  const [grid,setGrid] = React.useState(() => {
    try { return localStorage.getItem(GRID_KEY) !== 'off'; } catch { return true; }
  });
  const appendFile=React.useRef(false);
  const pick = React.useRef(null), files = React.useRef(null), workflow = React.useRef(null);
  const rect = () => stage.current?.getBoundingClientRect() || size;
  const usable=()=>{
    const r=rect();
    return {width:r.width-(library && r.width>=760 ? 240 : 0),height:r.height};
  };
  const focus = () => stage.current?.focus({ preventScroll: true });
  const closeMenu = () => { if (menu) { setMenu(null); focus(); } };
  const dialog = (kind, id, extra = {}) => {
    if (kind === 'clear') extra = { message: 'clearHint', confirm: () => { if(editor.scope) editor.change({...board,nodes:board.nodes.filter(boundary),edges:[],exec:[],frames:[]});
      else editor.change({...emptyBoard(),flows:editor.project.flows,variables:board.variables});
      editor.select([]); } };
    setModal({ kind, id, ...extra });
  };
  const createSpot = () => {
    const at = world(center(usable()), editor.board.view);
    return { x: at.x - WIDTH/2, y: at.y - 140 };
  };
  const generators=React.useMemo(()=>{
    if(state.frame) return editor.targets(editor.selection().nodes);
    const scoped=selected.some(id=>{
      const n=editor.getNode(id);
      return executes(n) || isCall(n) || (isSetter(n) || isControl(n)) && editor.graph.plan?.programs.get(startOf(board)?.id)?.includes(id) ||
        n?.role==='branch' || !isAccess(n) && editor.graph.pending.has(id);
    });
    return scoped ? editor.selectedTargets() : editor.targets();
  },[editor.graph,board.frames,state.frame,selected]);
  const ui = {
    t, dark, projectInfo, language:t('language'), editor, dialog, closeMenu, generators, editingFrame, editFrame, focus,
    dragItem,library,
    async showProjects() {
      if(await showProjects()===false) dialog('leaveProject',null,{
        message:'discardUnsaved',confirm:()=>showProjects(true)
      });
    },
    toggleLibrary() {
      setLibrary(!library);
      try {localStorage.setItem('mi-library',library?'closed':'open');} catch { /* Optional. */ }
    },
    openFlow(id,close) {
      gestures.cancel();setMenu(null);editFrame(null);
      editor.switchTab(id,close);
      focus();
    },
    newFlow() {
      const flow=editor.newFlow(usable(),t);
      if(flow) dialog('flowSettings',flow.id);
    },
    fold() {
      const flow=editor.newFlow(usable(),t,true);
      if(flow) dialog('flowSettings',flow.id);
    },
    reveal(node) {
      if(!node) return;
      const {width,height}=usable(),view=editor.board.view;
      const shift=(start,extent,low,high)=>Math.max(low-start,Math.min(0,high-start-extent));
      const dx=shift(view.x+node.x*view.z,widthOf(node)*view.z,70,width-26);
      const dy=shift(view.y+node.y*view.z,heightOf(node,editor.graph)*view.z,18,height-52);
      if(dx || dy) editor.view({...view,x:view.x+dx,y:view.y+dy});
      setTool('select');focus();
    },
    callFlow(id,at=createSpot(),pin) {
      if(pin?.side==='in') at={...at,x:at.x+WIDTH-widthOf({kind:'flow',role:'call'})};
      ui.reveal(editor.addCall(id,at,pin));
    },
    rename(id) {
      const node=editor.getNode(id);
      if(!node || id===ENTRY) return;
      if(flowNode(node)) return dialog('flowSettings',node.flowId || editor.scope);
      if(isAccess(node)) return ui.locate(node.variableId);
      dialog('rename',id);
    },
    locate(key) {
      if(!editor.variable(key)) return editor.notify('missingVariable',{error:true});
      setLibrary(true);
      requestAnimationFrame(()=>{
        const row=[...root.current?.querySelectorAll('[data-variable]') || []].find(el=>el.dataset.variable===key);
        row?.scrollIntoView({block:'nearest',inline:'nearest'});
        row?.querySelector('button')?.focus({preventScroll:true});
      });
    },
    atPin(pin,offset) {
      const node=editor.getNode(pin.id);
      const p=socketPoint(node,pin.side,pin.port,editor.graph);
      return {x:p.x+(pin.side==='in'?-WIDTH-82:82),y:p.y-offset};
    },
    declare(kind,pin,at,global=false,initial) {
      const field=pin?.side==='in' && editor.graph.fields.get(pin.id)?.find(f=>f.port===pin.port);
      const title=initial?.title || (field?fieldLabel(field,ui):t(variableRole[kind]));
      if(pin) {
        at=at || ui.atPin(pin,20);
        if(pin.side==='in') at={...at,x:at.x+WIDTH-214};
      }
      const result=editor.declare(kind,title,pin,at,global,initial);
      if(result) {
        if(result.read) ui.reveal(result.read);
        ui.locate(result.key);
      }
      return result;
    },
    access(key,write,at,pin) {
      if(pin && !write && (pin.side==='out' || pin.kind===EXEC)) pin=null;
      if(!at) {
        if(pin) at=ui.atPin(pin,20);
        else {at=createSpot();at.x+=(WIDTH-(write?268:214))/2;at.y+=120;}
      }
      if(pin?.side==='in') at={...at,x:at.x+WIDTH-(write?268:214)};
      ui.reveal(editor.addAccess(key,at,pin,write));
    },
    openMenu(kind, anchor, id, pin, at) {
      const r = root.current.getBoundingClientRect();
      const a = anchor.getBoundingClientRect?.();
      const x = a ? a.left : anchor.clientX;
      const y = a ? a.bottom + 5 : anchor.clientY;
      if(id && kind==='frame') editor.selectFrame(id);
      if (id && kind === 'node' && !selected.includes(id)) editor.select([id]);
      setMenu({ kind, id, pin, x: x - r.left, y: y - r.top, at:at || (kind==='access'?null:createSpot()) });
    },
    addAt(local, pin) {
      const r = root.current.getBoundingClientRect();
      const s = rect();
      const point=world(local,editor.board.view);
      const at={...point,x:point.x-(pin?.side==='in'?WIDTH:0)};
      // The preview belongs to the popup after release, independent of the
      // moving pointer. Closing or replacing the menu clears it atomically.
      setMenu({kind:'add',x:s.left-r.left+local.x,y:s.top-r.top+local.y,at,pin,draftWire:pin && {pin,point}});
    },
    create(kind, role, at = createSpot(), pin, values) {
      const width=widthOf({kind,role});
      if(width!==WIDTH) {
        if(pin?.side==='in') at={...at,x:at.x+WIDTH-width};
        else if(!pin) at={...at,x:at.x+(WIDTH-width)/2};
      }
      const created=editor.add(kind,role,at,pin,values);
      if(created) {setTool('select');focus();}
      return created;
    },
    comment(at) {
      if(editor.locked) return;
      const p=world(center(rect()),editor.board.view);
      const group=Symbol();
      const frame=editor.addFrame(at||{x:p.x-265,y:p.y-170},t('frame')+' '+((editor.board.frames?.length||0)+1),group);
      if(frame) {setTool('select');editFrame({id:frame.id,field:'title',group});}
    },
    canSaveSelection() {
      if(!state.selected.length && !state.selectedFrames.length) return false;
      const ids=editor.selectionIds();
      return board.nodes.some(n=>ids.has(n.id) && !boundary(n));
    },
    saveSelection() {
      if(editor.locked || !ui.canSaveSelection()) return;
      try {dialog('saveTemplate',null,{archive:editor.templateSelection()});}
      catch(error) {editor.notify(error.code || 'badGraph',{error:true});}
    },
    saveTemplate() {
      if(!editor.templateMeta || editor.locked) return;
      if(!editor.project.nodes.length) return editor.notify('selectNodes',{error:true});
      dialog('saveTemplate',null,{archive:editor.project,editing:editor.templateMeta});
    },
    editTemplate(archive,item) {edit(fitTemplate(archive,usable(),editor.catalog),item);},
    exitTemplate:exit,
    insertTemplate(archive,title) {
      if(!editor.insertTemplate(archive,title,usable())) return false;
      setTool('select');
      return true;
    },
    batch(id) {
      const node=editor.getNode(id);
      const data=toolValue(editor.graph,node);
      if(!data.items || data.items.length<2 || data.items.length>expansionLimit || data.items.some(s=>!s.trim()))
        return editor.notify('batchLimit',{error:true});
      dialog('expandRows',id,{message:'batchHint',rows:data.items,confirm:()=>editor.expand(id,rect())});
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
        kind === 'video' ? 'video/mp4,video/webm,video/quicktime' : kind === 'audio' ? 'audio/*' :
        'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,audio/*,.txt,.md,.csv,.tsv,.json';
      files.current.click();
    },
    run(ids,group=false) {
      if (editor.locked || !ids.length) return;
      const prepared=editor.prepare(ids);
      if(!prepared?.steps.length) { if(editor.state.error) ui.fit(true); return; }
      const {order}=prepared;
      const paid=order.filter(id=>executes(editor.getNode(id)) && specFor(editor.getNode(id))?.run!=='local');
      if (paid.length && (group || order.length > 1 || editor.owner(paid[0])!==paid[0] || !ids.includes(paid[0]) || editor.getNode(paid[0])?.role==='writeText'))
        dialog('run', null, { message: prepared.uncertain?'runMaximum':'runCount', items: paid, confirm: () => editor.run(ids) });
      else editor.run(ids,undefined,prepared);
    },
    fit(selection = false) {
      const current = editor.objects;
      const ids = selection && editor.selectionIds();
      const list = ids?.size ? current.filter(n=>ids.has(n.id)) : current;
      editor.view(fit(list,usable(),editor.graph));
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
    arrange() { editor.tidy(usable()); },
    selectAll() { editor.select(nodes.map(n=>n.id),null,null,board.frames.map(f=>f.id)); },
    duplicate() { if (editor.copy()) {editor.paste();if(editor.state.frame) ui.fit(true);} },
    cut() { if (!editor.locked) editor.cut(); },
    exportBoard(selection=false) {
      let board;
      try {board=selection ? editor.exportSelection() : editor.project;}
      catch(error) {return editor.notify(error.code || 'badGraph',{error:true});}
      const blob = new Blob([JSON.stringify(board)], { type: 'application/json' });
      const src = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = src; a.download = 'infcanvas-' + new Date().toISOString().slice(0,10) + '.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(src), 5000);
      editor.notify('exportHint');
    },
    importBoard(append=false) {
      if (!editor.locked) {appendFile.current=append===true;workflow.current.click();}
    }
  };
  const gestures = useGestures(ui, stage, tool, setTool, modal, menu, expanded);
  Object.assign(ui, { link: gestures.link, draftWire:menu?.draftWire, keyboardLink: gestures.keyboardLink });
  const interacting = React.useRef(false);
  interacting.current = !!(editingFrame || modal || menu || gestures.link || gestures.moving);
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
    editor.refresh(false,true);
    const refresh = () => {
      if(editor.state.progress) editor.refreshAfterRun=true;
      else if(!document.hidden && !interacting.current) editor.refresh();
    };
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
  // Retain the complete graph and overview for hit-testing, selection, fit
  // and execution. Only viewport presentation is reduced on large boards.
  const {left,right,top,bottom}=viewportCells(view,size);
  const large=nodes.length>100 || board.edges.length>240;
  const clip=React.useMemo(()=>large?{left,right,top,bottom}:null,[large,left,right,top,bottom]);
  const playing=React.useRef(new Set());
  const playback=e=>{
    const id=e.target.closest('.mi-node')?.dataset.id;
    if(id) e.type==='play'?playing.current.add(id):playing.current.delete(id);
  };
  const cards = React.useMemo(() => {
    const focused=document.activeElement?.closest('.mi-node')?.dataset.id;
    const marked=new Set(selected),held=new Set(moving);
    return editor.visibleNodes.map((node,i)=>{
      if(!cardInView(clip,node,editor.graph) && !held.has(node.id) && node.id!==focused &&
        !playing.current.has(node.id)) return null;
      return <CanvasCard key={node.id} drag={moving} ui={ui} node={node} selected={marked.has(node.id)}
        moving={held.has(node.id)} number={board.entry?i:i+1}/>;
    });
  }, [editor.graph,state.progress,state.error,selected,moving,link?.pin,state.libraryVersion,ui.language,gate,clip]);
  const frames=React.useMemo(()=>[...(board.frames||[])].sort((a,b)=>b.width*b.height-a.width*a.height).map(f=>
    <Frame key={f.id} ui={ui} frame={f} selected={state.selectedFrames.includes(f.id)}/>),
    [editor.graph,board.frames,state.selectedFrames,state.progress,gate,ui.language,editingFrame]);
  const wires = React.useMemo(() => <Edges ui={ui} clip={clip}/>,[clip,editor.graph, state.wire, link, menu?.draftWire, ui.language]);
  const reading = modal?.kind === 'termsTitle';
  const body = <section className={'mi-root' + (expanded ? ' mi-expanded' : '')} data-theme={dark ? 'dark' : 'light'}
      ref={root} data-mi-reading={reading || undefined} aria-label={t('tab')} {...gestures.rootEvents}>
    {gate ? <>
      <Gate code={gate} retry={()=>editor.refresh()} t={t}/>
      <div className="mi-project-gate mi-group">
        <Button icon="folder" label={t('projects')} onClick={ui.showProjects}>{t('projects')}</Button>
        {editor.ready && !editor.templateMeta && gate!=='termsRequired' && <>
          <Button icon="assets" label={t('resources')} onClick={()=>dialog('resources')}>{t('resources')}</Button>
          <Button icon="download" label={t('export')} onClick={()=>ui.exportBoard()}>{t('export')}</Button>
        </>}
      </div>
    </> : <>
      <Toolbar ui={ui} tool={tool} setTool={setTool} expanded={expanded}/>
      {editor.templateMeta && <div className="mi-template-strip">
        <Icon name="edit" size={15}/><strong>{t('editTemplate')} · {editor.templateMeta.title}</strong>
        <Button label={t('cancel')} disabled={editor.locked} onClick={()=>editor.past.length?
          dialog('discardTemplate',null,{message:'discardTemplateHint',confirm:()=>exit(false)}):exit(false)}>{t('cancel')}</Button>
        <Button icon="save" label={t('saveTemplate')} className="mi-primary" disabled={editor.locked}
          onClick={ui.saveTemplate}>{t('saveTemplate')}</Button>
      </div>}
      <Tabs ui={ui}/>
      <div className="mi-content-area">
        <div ref={stage} tabIndex={0} aria-label={t('tab')} role="application"
          className={'mi-stage' + (tool === 'pan' ? ' mi-hand' : '') + (panning ? ' mi-panning' : '') + (link ? ' mi-linking' : '')}
          style={gridStyle(view, grid)}
          {...gestures.stageEvents}>
          <div className="mi-world" onPlayCapture={playback} onPauseCapture={playback} onEndedCapture={playback}
            data-overview={view.z<.7 || undefined}
            style={{ '--mi-caption':Math.min(44,Math.round(12/view.z))+'px',transform: 'translate('+view.x+'px,'+view.y+'px) scale('+view.z+')' }}>
            {frames}
            {wires}
            {cards}
          </div>
          {box && <div className="mi-box" style={{ left:box.x, top:box.y, width:box.width, height:box.height }}/>}
          {!editor.hasContent && <div className="mi-welcome">
            <WelcomeArt/><strong>{t('welcome')}</strong><p>{t('welcomeHint')}</p>
            <div className="mi-group"><Button icon="add" label={t('add')} className="mi-primary"
              onClick={e => ui.openMenu('add', e.currentTarget)}>{t('add')}</Button>
              <Button icon="grid" className="mi-examples-open" label={t('examples')} onClick={()=>dialog('examples')}>{t('examples')}</Button>
            </div>
          </div>}
        </div>
        <Palette ui={ui}/>
        {library && <Library ui={ui}/>}
        <div className="mi-zoom mi-float">
          <Button icon="minus" size={15} label={t('zoomOut')} disabled={view.z <= MIN_ZOOM} onClick={() => ui.zoomBy(-1)}/>
          <Button className="mi-percent" label={t('reset')} onClick={() => ui.zoom(1)}>{Math.round(view.z * 100)}%</Button>
          <Button icon="add" size={15} label={t('zoomIn')} disabled={view.z >= MAX_ZOOM} onClick={() => ui.zoomBy(1)}/>
          <i className="mi-divider"/>
          <Button icon="fit" label={t('fit')+' (Home)'} onClick={() => ui.fit()}/>
          <Button className="mi-wide" icon="map" label={t('map')} aria-pressed={map} onClick={ui.toggleMap}/>
          <Button icon="help" label={t('shortcuts')} onClick={() => dialog('shortcuts')}/>
        </div>
        {!editor.templateMeta && <Assistant {...{editor,t,stage}} hidden={!!modal}/>}
        {map && editor.hasContent && size.width >= 580 && size.height >= 380 && (!library || size.height>=470) && <MiniMap ui={ui} size={size}/>}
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
          if(appendFile.current) {
            if(!imported.nodes.length && !imported.frames.length && !imported.variables.length && !imported.flows?.length) return editor.notify('badGraph',{error:true});
            const scene=editor.hasContent && bounds(editor.objects,editor.graph);
            editor.paste(scene?{x:scene.x+scene.width+124,y:scene.y}:{x:0,y:0},imported,rect());
            return;
          }
          dialog('import', null, { message: 'importHint', confirm: () => { editor.changeProject(imported,''); } });
        } catch { editor.notify('badGraph', { error: true }); }
      }}/>
      {menu && <Menu key={menu.kind + (menu.id || '')} ui={ui} menu={menu}/>}
    </>}
      {reading ? <TermsDialog t={t} close={()=>{setModal(null);focus();}}/> :
        modal && <Dialog key={modal.kind} ui={ui} modal={modal} close={() => { setModal(null); focus(); }}/>}
  </section>;
  return expanded ? createPortal(<div className="mi-page">{body}</div>, document.body) : body;
}
