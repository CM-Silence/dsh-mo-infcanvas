import React from 'react';
import { Icon, Button } from './icons.jsx';
import { uid } from '../lib/graph.js';
import { portFor } from '../lib/flows.js';
import { arrowName } from './tool-card.jsx';
import { EXEC, ENTRY, isControl } from '../lib/control.js';
import { labelOf } from './cards.jsx';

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

export function Assistant({editor,t,stage,hidden}) {
  const [open,show]=React.useState(false);
  const [thread,setThread]=React.useState(null);
  const [input,setInput]=React.useState(editor.chatInput || '');
  const [draft,setDraft]=React.useState(null);
  const [confirm,askClear]=React.useState(false);
  const [error,fail]=React.useState('');
  const [sending,pending]=React.useState('');
  const [busy,wait]=React.useState(false);
  const [count,limit]=React.useState(24);
  const scroll=React.useRef(null);
  const seq=React.useRef(0);
  const cancelled=React.useRef(null);
  const api=editor.api;
  const progress=thread?.running;
  const running=!!(progress || sending);
  const refresh=React.useCallback(async()=>{
    const order=++seq.current;
    try {
      const [state,review]=await Promise.all([api.chat(),api.draft()]);
      if(order!==seq.current) return;
      setThread(state);
      setDraft(review.draft);
    } catch(e) { if(order===seq.current) fail(e.code || 'requestFailed'); }
  },[api]);
  React.useEffect(()=>{
    if(!open) return;
    // Poll only a live turn. Returning to the tab attaches to the same job.
    let live=true,timer;
    async function poll() {
      await refresh();
      if(live && running) timer=setTimeout(poll,1100);
    }
    poll();
    return ()=>{live=false;++seq.current;clearTimeout(timer);};
  },[refresh,open,running]);
  const turns=thread?.turns || [];
  React.useLayoutEffect(()=>{
    const area=scroll.current;
    if(area) area.scrollTop=area.scrollHeight;
  },[open,turns.length,progress?.text,draft?.id]);
  function type(value) {
    editor.chatInput=value;
    setInput(value);
  }
  async function send() {
    if(!thread || busy || running || !input.trim() || editor.locked) return;
    const turn=uid();
    const question=input.trim();
    fail('');
    pending(turn);
    try {
      await editor.persistRun();
      if(cancelled.current===turn) return;
      const next=await api.ask({turn,question,thread:thread.id,count:turns.length,revision:editor.revision,
        scope:editor.scope,selected:[...editor.selectionIds()].slice(0,60)});
      setThread(next);
      if(editor.chatInput===input) type('');
    } catch(e) { fail(e.code || 'requestFailed'); }
    finally { pending(''); await refresh(); }
  }
  async function reset(body) {
    if(body.turn) cancelled.current=body.turn;
    wait(true);
    fail('');
    try { await api.resetChat(body);askClear(false); }
    catch(e) { fail(e.code || 'requestFailed'); }
    finally { wait(false);await refresh(); }
  }
  async function resolve(apply) {
    if(busy || !draft || running) return;
    wait(true);
    fail('');
    try {
      if(apply) {
        await editor.persistRun();
        const current=await api.draft();
        if(current.draft?.id!==draft.id || current.draft.revision!==editor.revision)
          return fail('draftStale');
        if(!stage.current || !editor.addDraft(current.draft,stage.current.getBoundingClientRect())) return;
        await editor.persistRun();
        show(false);
        stage.current?.focus({preventScroll:true});
      }
      await api.consume(draft.id);
    } catch(e) { fail(e.code || 'requestFailed'); }
    finally { wait(false);await refresh(); }
  }
  const close=()=>{show(false);askClear(false);stage.current?.focus({preventScroll:true});};
  if(hidden) return null;
  if(!open) return <Button icon="ai" className="mi-toggle-input mi-float" label={t('assistant')}
    aria-expanded={false} onClick={()=>show(true)}>
    {t('assistant')}{(running || draft) && <i/>}
  </Button>;
  return <aside className="mi-mini mi-float" aria-label={t('assistant')} onKeyDown={e=>{
    e.stopPropagation();
    if(e.key==='Escape' && !e.nativeEvent.isComposing) close();
  }}>
    <header className="mi-chat-title">
      <Icon name="ai" size={18}/><strong>{t('assistant')}</strong>
      <Button icon="trash" label={t('clearChat')} onClick={()=>askClear(true)} disabled={!thread || busy || running || !turns.length && !draft}/>
      <Button icon="minus" label={t('hideChat')} onClick={close}/>
    </header>
    <p className="mi-isolated">{t('privateChat')}</p>
    <div className="mi-chat-scroll" ref={scroll} aria-live="polite">
      {!thread && !error && <p>{t('loading')}</p>}
      {thread && !turns.length && !running && <p>{t('chatHint')}</p>}
      {turns.length>count && <Button label={t('earlier')} onClick={()=>limit(count+24)}>{t('earlier')}</Button>}
      {turns.slice(-count).map(turn=><article key={turn.id}>
        <p className="mi-question">{turn.question}</p>
        <small>{turn.model} · {new Date(turn.time).toLocaleString()}</small>
        <p className="mi-answer">{turn.answer}</p>
      </article>)}
      {running && <article role="status">
        <p className="mi-question">{progress?.question || input}</p>
        <small>{t('processing')} {progress?.tools.at(-1)}</small>
        <p className="mi-answer">{progress?.text}</p>
      </article>}
    </div>
    {error && <div role="alert" className="mi-chat-note mi-problem">{t(error)}
      <Button icon="refresh" size={14} label={t('retry')} onClick={()=>{fail('');refresh();}}/>
    </div>}
    {confirm && <div className="mi-chat-note">
      <span>{t('clearChatHint')}</span>
      <Button disabled={busy} label={t('cancel')} onClick={()=>askClear(false)}>{t('cancel')}</Button>
      <Button disabled={busy || running} className="mi-stop" label={t('delete')} onClick={()=>reset({thread:thread.id})}>{t('delete')}</Button>
    </div>}
    {draft && <WorkflowPreview key={draft.id} {...{editor,draft,t}} busy={running || busy || confirm}
      onAccept={()=>resolve(true)} onDismiss={()=>resolve(false)}/>}
    <div className="mi-chat-input">
      <textarea value={input} onChange={e=>type(e.target.value)} maxLength={8000}
        disabled={busy || running || confirm} autoFocus rows={2} placeholder={t('chatHint')} aria-label={t('assistant')}
        onKeyDown={e=>{
          if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode!==229) {
            e.preventDefault();
            send();
          }
        }}/>
      {running?<Button label={t('stop')} disabled={busy} icon="stop" className="mi-stop" onClick={()=>reset({turn:progress?.id || sending})}/>:
        <Button label={t('sendChat')} icon="right" className="mi-primary" disabled={!thread || busy || confirm || !input.trim() || editor.locked} onClick={send}/>}
    </div>
  </aside>;
}
