import React from 'react';
import { specFor, wired } from '../lib/tools.js';
import { flowNode, ports, sourceNode } from '../lib/flows.js';
import { EXEC } from '../lib/control.js';
import { inputFor, portKind } from '../lib/graph.js';
import { combining, partKey, wireAt } from '../lib/fields.js';
import { libraryDrag } from './flow-library.jsx';
import { pinData } from './cards.jsx';
import { edgeVelocity, visibleArea } from './viewport.js';
import { center, intersect, socketPoint, stepZoom, WIDTH, world, zoom } from './layout.js';

const editable = el => !!el?.closest?.('input,textarea,select,[contenteditable="true"]');
const interactive = el => !!el?.closest?.('button,input,textarea,select,label,a,video,audio');
function relative(e, element) {
  const r = element.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function rectOf(a, b) {
  return { x: Math.min(a.x,b.x), y: Math.min(a.y,b.y), width: Math.abs(b.x-a.x), height: Math.abs(b.y-a.y) };
}

export function useGestures(ui, stage, tool, setTool, modal, menu, expanded) {
  const { editor } = ui;
  const gesture = React.useRef(null);
  const space = React.useRef(false);
  const last = React.useRef(null);
  const noMenu = React.useRef(0);
  const [box, setBox] = React.useState(null);
  const [moving, setMoving] = React.useState(null);
  const [link, setLink] = React.useState(null);
  const [panning, setPanning] = React.useState(false);
  const [drop, setDrop] = React.useState(false);
  const current = React.useRef(null);
  current.current = { ui, menu, modal, expanded };
  const stagePoint = e => relative(e, stage.current);
  const point = e => world(stagePoint(e), editor.board.view);
  const stopPan=()=>{
    const g=gesture.current;
    if(g?.autoFrame!=null) { cancelAnimationFrame(g.autoFrame);g.autoFrame=null; }
  };
  const cancel = () => { stopPan(); gesture.current = null; setMoving(null); setBox(null); setLink(null); setPanning(false); };
  const startLink = pin => {
    if (pin.kind!==EXEC && pin.side === 'in' && !inputFor(editor.getNode(pin.id), pin.kind, editor.catalog, pin.port, editor.graph)) {
      editor.notify('unsupported', { error: true }); return;
    }
    setLink({ pin, point: socketPoint(editor.getNode(pin.id), pin.side, pin.port, editor.graph) });
  };
  const keyboardLink = pin => {
    if (link) { editor.link(link.pin, pin); setLink(null); }
    else startLink(pin);
  };
  React.useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const wheel = e => {
      if (current.current.modal || current.current.menu || editor.state.gate) return;
      if (!e.ctrlKey && !e.metaKey && e.target.closest('textarea') && e.target.scrollHeight > e.target.clientHeight) return;
      e.preventDefault();
      e.stopPropagation();
      const view = editor.board.view;
      const scale = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? el.clientHeight : 1;
      if (e.ctrlKey || e.metaKey) {
        if (e.deltaY) editor.view(zoom(view, relative(e, el), stepZoom(view.z, -e.deltaY)));
      } else {
        const sideways = e.shiftKey && !e.deltaX;
        const page = el.closest('[data-mi-view],.mi-page') || el.closest('[data-slot="conversation.view"]');
        if (page && page.scrollWidth > page.clientWidth && (sideways || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
          page.scrollLeft += (sideways ? e.deltaY : e.deltaX) * scale;
          return;
        }
        editor.view({ ...view, x: view.x - (sideways ? e.deltaY : e.deltaX) * scale, y: view.y - (sideways ? 0 : e.deltaY * scale) });
      }
    };
    el.addEventListener('wheel', wheel, { passive: false });
    const blur = () => { space.current = false; cancel(); };
    const keyup = e => { if (e.code === 'Space') { space.current = false; if (!gesture.current) setPanning(false); } };
    window.addEventListener('blur', blur);
    window.addEventListener('keyup', keyup);
    return () => {
      stopPan();
      el.removeEventListener('wheel', wheel);
      window.removeEventListener('blur', blur);
      window.removeEventListener('keyup', keyup);
    };
  }, [editor, expanded, !!editor.state.gate]);

  function keyDown(e) {
    if (e.nativeEvent.isComposing || e.isComposing) return;
    if (modal) { e.stopPropagation(); return; }
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    const { selected, wire, progress } = editor.state;
    const run = () => ui.run(ui.generators,!!editor.state.frame);
    let fn;
    if (key === 'escape') fn = () => {
      if (menu) ui.closeMenu();
      else if (link || gesture.current) cancel();
      else if (editable(e.target)) stage.current.focus({ preventScroll: true });
      else if (expanded) ui.toggleExpand();
      else editor.select([]);
    };
    else if (menu) return;
    else if (mod && key === 'enter') fn = () => { if (e.altKey) editor.stop(); else if (!progress && !e.repeat) run(); };
    else if (mod && key === 's') fn = () => editor.templateMeta ? ui.saveTemplate() : editor.save();
    else if (editable(e.target)) { e.stopPropagation(); return; }
    else if (mod) {
      fn = ({
        a: ui.selectAll, g: ui.fold, c: () => editor.copy(), x: ui.cut, d: ui.duplicate,
        z: () => editor.history(e.shiftKey), y: () => editor.history(true),
        o: ui.importBoard, '0': () => ui.zoom(1), '=': () => ui.zoomBy(1), '+': () => ui.zoomBy(1), '-': () => ui.zoomBy(-1)
      })[key];
      // Paste is handled by the paste event, so images copied outside DSH work too.
    } else if (key === ' ' && !e.target.closest('button')) fn = () => { space.current = true; setPanning(true); };
    else if (key === 'delete' || key === 'backspace') fn = () => editor.remove(selected, wire);
    else if (key === 'c' && !e.repeat && !e.altKey && !editor.locked) fn = () => ui.comment();
    else if (key === 'f2' && editor.state.frame && !editor.locked) fn = () => ui.dialog('editFrame',editor.state.frame);
    else if (key === 'f2' && selected.length === 1 && !editor.locked) fn = () => ui.rename(selected[0]);
    else if (key === 'home' || key === 'f') fn = () => ui.fit(key === 'f');
    else if (key === 'h' || key === 'v') fn = () => setTool(key === 'h' ? 'pan' : 'select');
    else if (key === 'g' && !e.repeat && !e.altKey) fn = ui.toggleGrid;
    else if (key === '?') fn = () => ui.dialog('shortcuts');
    else if (key === 'a' && e.shiftKey && !editor.locked) fn = () => ui.addAt(last.current || center(stage.current.getBoundingClientRect()));
    else if (key.startsWith('arrow') && (selected.length || editor.state.frame)) fn = () => {
      const step = e.shiftKey ? 16 : 1;
      const move=editor.state.frame?editor.moveSelection.bind(editor):editor.move.bind(editor,selected);
      move((Number(key === 'arrowright') - Number(key === 'arrowleft')) * step,
        (Number(key === 'arrowdown') - Number(key === 'arrowup')) * step, 'nudge');
    };
    if (typeof fn === 'function') { e.preventDefault(); e.stopPropagation(); fn(); }
  }

  function down(e) {
    if (gesture.current || e.button > 2 || editor.state.gate) return;
    const pin = pinData(e.target);
    const node = e.target.closest('.mi-node');
    const wire = e.target.closest('[data-wire]');
    const frame=e.target.closest('[data-frame]');
    const id = node?.dataset.id;
    const pan = e.button === 1 || e.button === 2 || space.current || tool === 'pan';
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    const selected = editor.state.selected;
    if (editable(e.target) || e.target.closest('video,audio')) {
      if (id && !selected.includes(id)) editor.select([id]);
      return;
    }
    if (!pin && interactive(e.target) && !space.current && e.button === 0) return;
    e.preventDefault();
    e.stopPropagation();
    ui.closeMenu();
    stage.current.focus({ preventScroll: true });
    const start = stagePoint(e);
    const g = { pointer: e.pointerId, start, view: editor.board.view, at: point(e), selected, previous: start, button: e.button };
    if (pan) { g.type = 'pan'; setPanning(true); }
    else if (pin && !editor.locked) {
      if (e.altKey) { setLink(null); editor.unlink(pin); return; }
      if (e.target.closest('[aria-disabled=true]')) { editor.notify('unsupported', { error: true }); return; }
      if (link) { keyboardLink(pin); return; }
      g.type = 'link'; g.pin = pin; startLink(pin);
    } else if (link) { setLink(null); return; }
    else if (wire) {
      if (e.altKey) editor.remove([], wire.dataset.wire);
      else editor.select([], wire.dataset.wire);
      return;
    } else if (frame) {
      const frameId=frame.dataset.frame;
      const frames=editor.state.selectedFrames;
      const wasSelected=frames.includes(frameId);
      if(additive) {
        editor.select(selected,null,null,wasSelected ? frames.filter(id=>id!==frameId) : [...frames,frameId]);
        if(wasSelected) return;
      } else if(!wasSelected || e.altKey || e.target.closest('.mi-resize-frame')) editor.selectFrame(frameId);
      else g.edit=e.target.closest('[data-frame-field]')?.dataset.frameField;
      if(editor.locked) return;
      g.type='frame';g.id=frame.dataset.frame;g.group=Symbol();
      g.resize=!!e.target.closest('.mi-resize-frame');
      g.members=e.altKey ? new Set([g.id]) : editor.selectionIds();
    } else if (node) {
      const ids = additive ? selected.includes(id) ? selected.filter(i => i !== id) : [...selected,id]
        : selected.includes(id) ? selected : [id];
      const keepFrames=additive || selected.includes(id);
      editor.select(ids,null,null,keepFrames ? editor.state.selectedFrames : []);
      if(editor.state.frame) g.members=editor.selectionIds();
      if (editor.locked || !ids.includes(id)) return;
      g.type = 'move'; g.ids = ids; g.group = Symbol();
    } else {
      g.type = 'box'; g.additive = additive; g.frames=editor.state.selectedFrames;
      if (!additive) editor.select([]);
    }
    gesture.current = g;
    const capture=g.type==='frame' ? e.target.closest('header,.mi-resize-frame') || frame :
      g.type==='move' ? e.target.closest('.mi-head') || node : stage.current;
    capture.setPointerCapture(e.pointerId);
  }
  function translate(g,dx,dy) {
    const z=editor.board.view.z;
    if(g.resize) editor.dragFrame(g.id,dx/z,dy/z,g.group,null,true);
    else if(g.members) editor.moveSelection(dx/z,dy/z,g.group,g.members);
    else editor.move(g.ids,dx/z,dy/z,g.group);
  }
  function followEdge(g,now) {
    g.velocity=edgeVelocity(now,visibleArea(stage.current));
    if(!g.velocity.x && !g.velocity.y) return stopPan();
    if(g.autoFrame!=null) return;
    let lastTime=performance.now();
    const tick=time=>{
      g.autoFrame=null;
      if(gesture.current!==g || !stage.current || editor.locked || current.current.modal || current.current.menu) return;
      const elapsed=Math.max(0,Math.min(time-lastTime,40))/1000;
      lastTime=time;
      const dx=g.velocity.x*elapsed,dy=g.velocity.y*elapsed;
      // Keep the grab point under the cursor even if it stops moving.
      if(dx || dy) {
        const view=editor.board.view;
        translate(g,dx,dy);
        editor.view({...view,x:view.x-dx,y:view.y-dy});
      }
      g.autoFrame=requestAnimationFrame(tick);
    };
    g.autoFrame=requestAnimationFrame(tick);
  }
  function move(e) {
    const now = last.current = stagePoint(e);
    const g = gesture.current;
    if (link) setLink({ ...link, point: point(e) });
    if (!g || g.pointer !== e.pointerId) return;
    const dx = now.x - g.start.x, dy = now.y - g.start.y;
    if (!g.moved && Math.hypot(dx, dy) < (g.button === 2 ? 6 : 3)) return;
    g.moved = true;
    if (g.type === 'pan') editor.view({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
    if(g.type==='move' || g.type==='frame') {
      if(g.ids) setMoving(g.ids);
      translate(g,now.x-g.previous.x,now.y-g.previous.y);
      g.previous=now;
      followEdge(g,now);
    }
    if (g.type === 'box') {
      setBox(rectOf(g.start, now));
      const bounds = rectOf(g.at, point(e));
      const hits = editor.board.nodes.filter(n => intersect(n, bounds, editor.graph)).map(n => n.id);
      // Only a crossed boundary selects a frame. A box entirely inside selects its cards.
      const frames=editor.board.frames.filter(f=>
        bounds.x<=f.x+f.width && bounds.x+bounds.width>=f.x && bounds.y<=f.y+f.height && bounds.y+bounds.height>=f.y &&
        (bounds.y<=f.y+42 || bounds.x<=f.x || bounds.x+bounds.width>=f.x+f.width || bounds.y+bounds.height>=f.y+f.height)
      ).map(f=>f.id);
      const union=(old,now)=>g.additive ? [...new Set([...old,...now])] : now;
      editor.select(union(g.selected,hits),null,null,union(g.frames,frames));
    }
  }
  function up(e) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    stopPan();
    gesture.current = null;
    setMoving(null); setBox(null); setPanning(space.current);
    if (g.type === 'pan' && g.button === 2 && g.moved) noMenu.current = Date.now() + 200;
    if (g.type==='frame' && g.edit && !g.moved) ui.editFrame({id:g.id,field:g.edit});
    if (g.type !== 'link' || !g.moved) return;
    setLink(null);
    const end = document.elementFromPoint(e.clientX,e.clientY);
    const target = pinData(end);
    if (target) return editor.link(g.pin, target);
    if (end?.closest('.mi-node')) {
      const id = end.closest('.mi-node').dataset.id;
      const node = editor.getNode(id);
      if(g.pin.kind===EXEC) return editor.link(g.pin,{id,side:g.pin.side==='in'?'out':'in',kind:EXEC,port:EXEC});
      if(g.pin.side==='in') {
        const out=ports(node,'out',editor.graph.flows).find(p=>p.kind===g.pin.kind);
        return editor.link(g.pin,{id,side:'out',kind:out?.kind || node.kind,port:out?.id});
      }
      if(end.closest('.mi-add-operand')) return editor.link(g.pin,{id,side:'in',append:true});
      const kind=g.pin.kind;
      const direct=end.closest('[data-input]')?.dataset.input ?? end.closest('[data-param]')?.dataset.param ??
        end.closest('[data-param-row]')?.dataset.paramRow;
      const spec=specFor(node);
      const tool=spec?.inputs.filter(f=>wired(f) && (f.kind===kind || spec.symbol));
      const source=sourceNode(editor.graph,g.pin.id,g.pin.port);
      const slot=flowNode(node) && ports(node,'in',editor.graph.flows).find(p=>p.kind===kind && !wireAt(editor.graph,id,p.id));
      const port=direct || slot?.id || tool?.find(f=>!wireAt(editor.graph,id,f.key))?.key || tool?.[0]?.key ||
        (kind==='text' && combining(node) ?
          node.parts.map((_,i)=>partKey(i)).find(p=>!wireAt(editor.graph,id,p)) || partKey(0) :
          kind==='enum' ? source.binding?.port : kind);
      editor.link(g.pin,{id,side:'in',kind:portKind(node,port,editor.graph) || kind,port});
    } else if (stage.current.contains(end)) ui.addAt(stagePoint(e), g.pin);
  }
  function context(e) {
    if (editable(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    if (Date.now() < noMenu.current || gesture.current?.moved) return;
    cancel();
    const id = e.target.closest('.mi-node')?.dataset.id;
    const frame=e.target.closest('[data-frame]')?.dataset.frame;
    if(frame) return ui.openMenu('frame',e,frame);
    const edge = e.target.closest('[data-wire]')?.dataset.wire;
    const pin = pinData(e.target);
    if (pin && (editor.edgesFor(pin).length || !e.target.closest('[aria-disabled=true]') && pin.kind!==EXEC)) return ui.openMenu('pin', e, id, pin);
    if (id && !editor.state.selected.includes(id)) editor.select([id]);
    if (edge) editor.select([], edge);
    if (edge || id) ui.openMenu(edge ? 'edge' : 'node', e, edge || id);
    else ui.addAt(stagePoint(e));
  }
  function importFiles(files, at, target) {
    const pin = pinData(target);
    const source = target?.closest?.('.mi-node[data-role="source"]');
    const replace = source && editor.getNode(source.dataset.id);
    if (pin?.side === 'in' && !inputFor(editor.getNode(pin.id), pin.kind, editor.catalog, pin.port, editor.graph)) return editor.notify('unsupported', { error: true });
    if (replace?.kind === 'text') return;
    const list = [...files].slice(0, replace ? 1 : 24);
    void (async () => {
      for (const [i, file] of list.entries()) {
        await editor.upload(file, { x: at.x - WIDTH / 2 + (i % 3) * (WIDTH + 24), y: at.y - 40 + Math.floor(i / 3) * 310 },
          pin?.side === 'in' ? pin : null, replace);
      }
    })();
  }
  const onPaste = e => {
    if (modal || menu || editable(e.target) || editor.locked) return;
    if (e.clipboardData.files.length) {
      e.preventDefault();
      importFiles(e.clipboardData.files, world(last.current || center(stage.current.getBoundingClientRect()), editor.board.view));
    } else if (editor.clipboard) { e.preventDefault(); if(editor.paste() && editor.state.frame) ui.fit(true); }
    else if (e.clipboardData.getData('text/plain')) {
      e.preventDefault();
      const at = world(last.current || center(stage.current.getBoundingClientRect()), editor.board.view);
      editor.add('text', 'source', at, null, { prompt: e.clipboardData.getData('text/plain').slice(0,16000) });
    }
  };
  return {
    moving, box, panning, drop, link, keyboardLink, cancel,
    rootEvents: { onKeyDown: keyDown, onPaste },
    stageEvents: {
      onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: cancel, onContextMenu: context,
      onLostPointerCapture:e=>{if(gesture.current?.pointer===e.pointerId) cancel();},
      onDoubleClick: e => {
        if (!e.target.closest('.mi-node,[data-wire],[data-frame],button') && !editor.locked) ui.addAt(stagePoint(e));
      },
      onDragOver: e => { if (!editor.locked && (e.dataTransfer.types.includes('Files') || ui.dragItem.current && e.dataTransfer.types.includes(libraryDrag))) { e.preventDefault(); if(!ui.dragItem.current) setDrop(true); } },
      onDragLeave: e => { if (!stage.current.contains(e.relatedTarget)) setDrop(false); },
      onDrop: e => {
        e.preventDefault();setDrop(false);
        if(editor.locked) return;
        const item=ui.dragItem.current;
        ui.dragItem.current=null;
        if(!item || !e.dataTransfer.types.includes(libraryDrag)) return importFiles(e.dataTransfer.files,point(e),e.target);
        const p=point(e),pin=pinData(e.target);
        if(item.type==='call') ui.callFlow(item.id,{x:p.x-134,y:p.y-18});
        else ui.openMenu('access',e,item.id,pin,pin?null:{x:p.x-107,y:p.y-20});
      }
    }
  };
}
