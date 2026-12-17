import React from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons.jsx';
import { portFor } from '../lib/flows.js';
import { arrowName } from './tool-card.jsx';
import { EXEC, ENTRY, isControl } from '../lib/control.js';
import { labelOf } from './cards.jsx';

// A Session owns a single live Lexical editor. Keep it in its original seat
// and change the geometry only for the lifetime of this canvas. In particular,
// never mount a second editor against the same DSH Session.
const Composer = '[data-composer-seat]';
const Card = '[data-composer-card]';
const Publish = React.createContext(null);

function TranscriptOutlet({ renderSlot }) {
  const publish = React.useContext(Publish);
  React.useLayoutEffect(() => {
    publish(() => renderSlot);
    return () => publish(null);
  }, [publish, renderSlot]);
  return null;
}

// The host owns conversation.session. Obtain its renderer from a sibling
// Conversation occurrence in the shell, outside the main Conversation's
// factory ancestry. Bind the hidden occurrence to explicit absence so it can
// never attach to a user's draft. Only the transcript has a Session binding.
export function installTranscript(ctx) {
  let target = null;
  const listeners = new Set();
  const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
  const current = () => target;
  const update = next => { target = next; for (const fn of listeners) fn(); };
  // The main Conversation owns DSH's single draft writer. A second binding
  // would detach it when the mini transcript closes, losing later edits on reload.
  const keepDraftOwner = () => () => {};
  function SessionChat({ sessionId, destination, renderSession }) {
    if (sessionId !== destination.session || !destination.element.isConnected) return null;
    return createPortal(renderSession('conversation.session', {
      view: 'chat', bindDraftPersistence: keepDraftOwner
    }), destination.element);
  }
  function TranscriptProvider({ SessionProvider, renderFactorySlot, renderSlot }) {
    const destination = React.useSyncExternalStore(subscribe, current);
    const [renderSession, publish] = React.useState(null);
    if (!destination || !SessionProvider || !renderFactorySlot) return null;
    return <>
      <Publish.Provider value={publish}>
        <SessionProvider session={undefined} empty={() => <div className="mi-session-template" hidden inert={true}>
          {renderFactorySlot('conversation.content', {
            variant: 'embedded', phase: 'active', hero: false
          }, { slots: { widthControls: TranscriptOutlet } })}
        </div>}/>
      </Publish.Provider>
      {renderSession && renderSlot('mo-infcanvas.transcript', { destination, renderSession })}
    </>;
  }
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name:'shell.overlay', id:'mo-infcanvas-chat', order:86,
    children: { 'mo-infcanvas.transcript': { kind:'single', scope:'session' } }
  }, TranscriptProvider));
  ctx.slots.inject('mo-infcanvas.transcript', () => ctx.slots.register({
    name:'mo-infcanvas.transcript'
  }, SessionChat));
  return (element, session) => {
    update({ element, session });
    return () => { if (target?.element === element) update(null); };
  };
}

function WorkflowPreview({ editor, draft, t, onAccept, onDismiss, busy }) {
  const flows=editor.graph.flows;
  const targetFlow=flows.get(draft.scope);
  const nodes=new Map([...(targetFlow || editor.project).nodes,...draft.nodes].map(n=>[n.id,n]));
  const destination=targetFlow?.title || t('mainCanvas');
  const label=n=>flows.get(n?.flowId)?.title || (n && labelOf(n,t));
  const link=e=>{
    const source=nodes.get(e.from),target=nodes.get(e.to);
    if(e.kind===EXEC) return (e.from===ENTRY?t('start'):label(source))+(isControl(source)?' · '+arrowName(e.out || EXEC,t):'')+' → '+t('exec');
    const output=portFor(source,'out',e.out,flows);
    const input=portFor(target,'in',e.port,flows);
    return [label(source),output?.name].filter(Boolean).join(' · ')+' → '+(input?.name || e.port);
  };
  return <section className="mi-plan" aria-label={t('proposal')}>
    <details>
      <summary title={t('preview')}>{destination} · {draft.title || t('proposal')} · {draft.nodes.length} <Icon name="grid" size={13}/> {draft.edges.length+(draft.exec?.length || 0)} <Icon name="link" size={13}/></summary>
      <ol>
        {draft.variables?.map(v=><li key={v.id}>{t('variables')} · {v.title} · {t(v.kind)}</li>)}
        {draft.nodes.map(n => <li key={n.id}>
          <strong>{label(n)}</strong>{n.model && ' · ' + n.model}
          {n.prompt && <p>{n.prompt}</p>}
          {n.params && <p>{(n.conditional===false?[n.params.a]:Object.values(n.params)).filter(Boolean).join(' · ').slice(0,240)}</p>}
          {n.parts && <p>{n.parts.filter(Boolean).join(n.separator)}</p>}
          {[...draft.edges,...draft.exec || []].filter(e => e.to === n.id).map(e => <small key={e.id}>{link(e)}</small>)}
        </li>)}
      </ol>
    </details>
    <div className="mi-plan-actions">
      <button type="button" disabled={busy} onClick={onDismiss}>{t('dismissDraft')}</button>
      <button type="button" className="mi-plan-apply" onClick={onAccept} disabled={editor.locked || busy}>
        <Icon name="add" size={14}/>{t('addDraft')}
      </button>
    </div>
  </section>;
}

function useDraft(editor, enabled, running, chat, showChat) {
  const [draft, setDraft] = React.useState(null);
  const latest = React.useRef('');
  const serial = React.useRef(0);
  const refresh = React.useCallback(async () => {
    const seq = ++serial.current;
    try {
      const { draft:next } = await editor.api.draft();
      if (seq !== serial.current) return;
      if (next && next.id !== latest.current) showChat(true);
      latest.current = next?.id || '';
      setDraft(next);
    } catch { /* The native conversation remains usable during a reconnect. */ }
  }, [editor,showChat]);
  React.useEffect(() => {
    if (!enabled) return;
    refresh();
    const timer = running && setInterval(refresh,1700);
    return () => { ++serial.current; if (timer) clearInterval(timer); };
  }, [enabled, running, chat, refresh]);
  return [draft,refresh];
}

function ChatPanel({ attach, editor, t, running, close, children }) {
  const area = React.useRef(null);
  React.useLayoutEffect(() => attach(area.current, editor.session), [attach, editor]);
  return <aside className="mi-mini" aria-label={t('chatProgress')}>
    <div className="mi-chat-title">
      <i className={running ? 'is-busy' : ''}/>
      <strong>{t('chatProgress')}</strong>
      <button type="button" aria-label={t('hideChat')} title={t('hideChat')} onClick={close}><Icon name="minus" size={16}/></button>
    </div>
    <div className="mi-chat-scroll" data-conversation-scroll="" ref={area}/>
    {children}
  </aside>;
}

function useSeat(root, expanded, gate, editor) {
  const [seat, setSeat] = React.useState(null);
  const [short, setShort] = React.useState(false);
  React.useLayoutEffect(() => {
    if (gate) return;
    const scroller = root.current?.closest('[data-conversation-scroll]');
    const host = scroller?.closest('[data-conversation-content]');
    const seat = scroller?.querySelector(':scope > ' + Composer);
    if (!seat || !host) return;
    setSeat(seat);
    host.setAttribute('data-mi-view','');
    scroller.setAttribute('data-mi-workspace','');
    seat.setAttribute('data-mi-composer','');
    const refresh = () => {
      // Read actual host/skin paint instead of hardcoding hashed CSS module
      // names. The native picker, composer and Chat keep their own classes.
      const card = seat.querySelector(Card);
      if (!card) return;
      const css = getComputedStyle(card);
      if (css.backgroundColor !== 'rgba(0, 0, 0, 0)') seat.style.setProperty('--mi-panel',css.backgroundColor);
      seat.style.setProperty('--mi-radius', css.borderTopLeftRadius);
      if (css.boxShadow !== 'none') seat.style.setProperty('--mi-shadow', css.boxShadow);
      else seat.style.removeProperty('--mi-shadow');
    };
    const zoom = root.current.querySelector('.mi-zoom');
    const resize = () => {
      const w = scroller.clientWidth;
      setShort(scroller.clientHeight < 470);
      const margin = zoom ? Math.ceil(zoom.getBoundingClientRect().right - scroller.getBoundingClientRect().left) + 13 : 254;
      seat.style.setProperty('--mi-spacing', 2 * margin + 'px');
      scroller.dataset.miWidth = w < 2*margin + 190 ? 'xs' : w < 2*margin + 470 ? 'sm' : 'lg';
      seat.toggleAttribute('data-mi-narrow', w < 490);
      seat.style.setProperty('--mi-w',w+'px');
      const room = seat.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      seat.style.setProperty('--mi-chat-space', Math.max(100, Math.min(scroller.clientHeight - 130,room - 67))+'px');
      refresh();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(seat); observer.observe(scroller);
    if (zoom) observer.observe(zoom);
    const theme = new MutationObserver(refresh);
    theme.observe(document.documentElement, {attributes:true});
    theme.observe(document.body, {attributes:true});
    theme.observe(document.head, {childList:true,subtree:true,characterData:true});
    const card = seat.querySelector(Card);
    if (card) theme.observe(card, {attributes:true});
    window.addEventListener('mo-image-theme',refresh);
    const flush = e => {
      if (e.type === 'keydown' && (e.key !== 'Enter' || e.shiftKey || e.isComposing)) return;
      if (e.target.closest(Card)) editor.save();
    };
    seat.addEventListener('click', flush, true);
    seat.addEventListener('keydown', flush, true);
    resize();
    return () => {
      observer.disconnect(); theme.disconnect();
      window.removeEventListener('mo-image-theme',refresh);
      seat.removeEventListener('click', flush, true);
      seat.removeEventListener('keydown', flush, true);
      seat.removeAttribute('data-mi-narrow');
      for (const key of ['--mi-spacing','--mi-w','--mi-panel','--mi-radius','--mi-shadow','--mi-chat-space']) seat.style.removeProperty(key);
      host.scrollLeft = 0;
      host.removeAttribute('data-mi-view');
      host.removeAttribute('data-mi-expanded');
      scroller.removeAttribute('data-mi-workspace');
      scroller.removeAttribute('data-mi-width');
      seat.removeAttribute('data-mi-composer');
      setSeat(null);
    };
  }, [editor, gate, root]);
  React.useLayoutEffect(() => {
    seat?.closest('[data-mi-view]')?.toggleAttribute('data-mi-expanded',expanded);
  }, [seat, expanded]);
  return { seat, short };
}

export function Assistant({ root, editor, expanded, gate, reading, host, t, attach, stage }) {
  const { seat, short } = useSeat(root, expanded, gate, editor);
  const [open, show] = React.useState(false);
  const [chat, showChat] = React.useState(false);
  const running = host.useSession(s => !!s.running);
  const pending = host.useSessionStatus(s => !!s.get(editor.session)?.pendingInteraction);
  const [draft,refresh] = useDraft(editor,!gate && !reading,running,chat,showChat);
  const [busy,setBusy] = React.useState(false);
  const previous = React.useRef(running);
  React.useEffect(() => {
    if (running && !previous.current) showChat(true);
    previous.current = running;
  }, [running]);
  React.useEffect(() => {
    if (pending) { show(true); showChat(true); }
  }, [pending]);
  // A running task or a new workflow suggestion can reopen the chat during review.
  React.useLayoutEffect(() => {
    if (reading && (open || chat)) { show(false); showChat(false); }
  }, [reading, open, chat]);
  // In a very short split pane, show one surface at a time so the chat
  // always has enough room for messages and the input can always be reached.
  const visible = !reading && ((open && !(short && chat)) || pending);
  const transcript = !reading && chat && !(short && pending);
  React.useLayoutEffect(() => {
    if (!seat || !visible || pending) return;
    seat.querySelector('[data-composer-input]')?.focus({preventScroll:true});
  }, [seat, visible, pending]);
  // Keep the tool context attached to the active sheet even when the short
  // layout swaps the composer for the transcript. Only send IDs, never text.
  const active=!reading && !gate && open && (visible || running);
  const scope=editor.scope;
  const selection=active?[...editor.selectionIds()].slice(0,60).join(','):'';
  const requests=React.useRef(Promise.resolve());
  React.useEffect(() => {
    if(!active) return;
    const mark=()=>{
      requests.current=requests.current.then(()=>editor.api.presence(true,scope,selection.split(','))).catch(()=>{});
    };
    mark();
    const timer=setInterval(mark,45000);
    return ()=>clearInterval(timer);
  },[editor,active,scope,selection]);
  React.useEffect(()=>{
    if(!active) return;
    return ()=>{
      requests.current=requests.current.then(()=>editor.api.presence(false)).catch(()=>{});
    };
  },[editor,active]);
  React.useEffect(()=>{
    if(active && !editor.locked && editor.state.saving==='saving') void editor.save();
  },[editor,active,running,scope]);
  if (!seat || gate) return null;
  const resolve = async apply => {
    if (busy || !draft) return;
    setBusy(true);
    try {
      if (apply) {
        const current = await editor.api.draft();
        if (current.draft?.id !== draft.id) throw new Error('draftStale');
        if (!stage.current || !editor.addDraft(current.draft,stage.current.getBoundingClientRect())) return;
        showChat(false);
        show(false);
        stage.current.focus({preventScroll:true});
        await editor.save();
        if (editor.state.saving !== 'saved') return;
      }
      await editor.api.consume(draft.id);
    } catch (error) {
      editor.notify(error.message === 'draftStale' ? 'draftStale' : 'requestFailed',{error:true});
    } finally {
      setBusy(false);
      await refresh();
    }
  };
  const toggle = () => {
    if (short) showChat(false);
    show(!visible);
    if (visible) stage.current?.focus({preventScroll:true});
  };
  return createPortal(<div className="mi-assist" data-open={visible} data-chat={chat}>
    <div className="mi-launcher">
      <button type="button" className="mi-toggle-input" onClick={toggle} disabled={pending} aria-expanded={visible}
        aria-label={t(visible ? 'hideInput' : 'assistant')} title={t(visible ? 'hideInput' : 'chatHint')}>
        <Icon name={visible ? 'down' : 'ai'} size={17}/>{!visible && <span>{t('assistant')}</span>}
      </button>
      <button type="button" className="mi-toggle-chat" aria-expanded={chat} onClick={() => showChat(!chat)}
        title={t(chat ? 'hideChat' : 'chatProgress')} aria-label={t(chat ? 'hideChat' : 'chatProgress')}>
        <Icon name="chat" size={16}/>{(running || draft) && <i/>}
      </button>
    </div>
    {transcript && <ChatPanel t={t} editor={editor} attach={attach} running={running} close={() => showChat(false)}>
      {draft && <WorkflowPreview key={draft.id} {...{editor, draft, t, busy}} onAccept={()=>resolve(true)} onDismiss={()=>resolve(false)}/>}
    </ChatPanel>}
  </div>,seat);
}
