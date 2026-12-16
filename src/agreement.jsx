import React from 'react';
import { LANGUAGES, READING_SECONDS, TERMS_VERSION } from '../lib/terms.js';
import { clauses, questionsUrl } from './agreement-strings.js';
import { Button, Icon, WelcomeArt } from './icons.jsx';

export function Gate({code,retry,t}) {
  const agreement = code === 'termsRequired';
  const label = t(agreement ? 'termsRead' : 'retry');
  return <div className="mi-gate">
    <div className="mi-ghost" aria-hidden="true"><WelcomeArt/></div>
    <div className="mi-gate-message">
      <Icon name={code === 'loading' || agreement ? 'canvas' : 'plugin'} size={35}/>
      <strong>{t(code)}</strong>
      {['missing','upgrade','noModels'].includes(code) && <p>{t('missingHint')}</p>}
      {code !== 'loading' && <Button icon={agreement ? 'document' : 'refresh'} label={label} onClick={retry}>{label}</Button>}
    </div>
  </div>;
}

function useReadingTime(enabled) {
  const [seconds,setSeconds] = React.useState(enabled ? READING_SECONDS : 0);
  React.useEffect(() => {
    if (!enabled) return;
    let remaining = READING_SECONDS * 1000;
    let start = document.hidden ? null : performance.now();
    const update = () => {
      const now = performance.now();
      if (start !== null) remaining -= now - start;
      start = document.hidden ? null : now;
      setSeconds(Math.max(0,Math.ceil(remaining/1000)));
      if (remaining <= 0) stop();
    };
    const timer = setInterval(update,150);
    const stop = () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange',update);
    };
    document.addEventListener('visibilitychange',update);
    return stop;
  }, [enabled]);
  return seconds;
}

// The same clauses stay available after acceptance, without another timer.
export function TermsDialog({t,close,accept,reload}) {
  const ref = React.useRef(null);
  const busy = React.useRef(false);
  const [checked,setChecked] = React.useState(false);
  const [saving,setSaving] = React.useState(false);
  const [error,setError] = React.useState('');
  const seconds = useReadingTime(!!accept);
  const ready = !seconds && checked && !saving;
  const retry = error === 'termsExpired' || error === 'termsMismatch';
  const heading = React.useId();
  React.useLayoutEffect(() => {
    const dialog = ref.current;
    const original = document.activeElement;
    dialog.showModal();
    return () => { dialog.close(); original?.focus?.({preventScroll:true}); };
  }, []);
  async function confirm() {
    if (busy.current || !ready) return;
    busy.current = true;
    setError('');
    setSaving(true);
    try {
      await accept();
    } catch (err) {
      const known = ['termsMismatch','termsExpired','termsPending','termsSaveError','forbidden'];
      setError(known.includes(err.code) ? err.code : 'requestFailed');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return <dialog ref={ref} className="mi-popover mi-terms" aria-labelledby={heading}
    onKeyDown={e=>e.stopPropagation()}
    onCancel={e=>{e.preventDefault();if (!busy.current) close();}}>
    <header>
      <h2 id={heading}>{t('termsTitle')}</h2>
      {!accept && <Button icon="close" label={t('close')} onClick={close}/>}
    </header>
    <article tabIndex={0} aria-label={t('termsTitle')}>
      <p className="mi-terms-intro">{t('termsIntro')}</p>
      {clauses.map(([title,key,detail,example],i)=><section key={title}>
        <h3>{i+1}. {t(title)}</h3>
        <p><strong>{t(key)}</strong>{' '}{t(detail)}</p>
        {example && <p className="mi-terms-example">{t(example)}</p>}
      </section>)}
      <p className="mi-terms-contact">{t('termsQuestions')} <a href={questionsUrl} target="_blank" rel="noopener noreferrer">GitHub ↗</a></p>
    </article>
    <footer>
      {error && <p role="alert">{t(error)}</p>}
      {accept && <label className="mi-terms-check">
        <input type="checkbox" checked={checked} disabled={saving} onChange={e=>setChecked(e.target.checked)}/>
        <span>{t('termsCheck')}</span>
      </label>}
      <div>
        {accept ? <>
          <Button className="mi-terms-decline" label={t('termsDecline')} disabled={saving} onClick={close}>{t('termsDecline')}</Button>
          {retry ? <Button className="mi-primary" label={t('termsRead')} onClick={reload}>{t('termsRead')}</Button>
            : <Button className="mi-primary mi-terms-accept" disabled={!ready} label={t('termsAccept')} onClick={confirm}>
              {t('termsAccept')}{seconds>0 && <span role="timer">{seconds}s</span>}{saving && '…'}
            </Button>}
        </> : <Button className="mi-primary" label={t('close')} onClick={close}>{t('close')}</Button>}
      </div>
    </footer>
  </dialog>;
}

export function AgreementGate({api,dark,t,children}) {
  const [state,set] = React.useState({code:'loading'});
  const [attempt,recheck] = React.useReducer(n=>n+1,0);
  const language = t('language');
  const retry = () => {set({code:'loading'}); recheck();};
  React.useEffect(() => {
    const controller = new AbortController();
    const {signal} = controller;
    api.agreement(signal).then(value => {
      if (signal.aborted) return;
      if (value.version !== TERMS_VERSION || !LANGUAGES.includes(language)) set({code:'termsMismatch'});
      else if (value.accepted === true) set({accepted:true});
      else if (value.ticket) set({code:'termsRequired',ticket:value.ticket});
      else set({code:'requestFailed'});
    }).catch(error => {
      if (signal.aborted) return;
      const known = ['missing','upgrade','noModels','forbidden'];
      set({code:known.includes(error.code) ? error.code : 'requestFailed'});
    });
    return () => controller.abort();
  },[api,attempt]);
  React.useEffect(() => {
    if (!['missing','upgrade','noModels'].includes(state.code)) return;
    window.addEventListener('focus',retry);
    window.addEventListener('mo-image-config-saved',retry);
    window.addEventListener('mo-anything-media-saved',retry);
    return () => {
      window.removeEventListener('focus',retry);
      window.removeEventListener('mo-image-config-saved',retry);
      window.removeEventListener('mo-anything-media-saved',retry);
    };
  },[state.code]);

  if (state.accepted) return children;
  async function accept() {
    const result = await api.accept({version:TERMS_VERSION,language,ticket:state.ticket,accepted:true});
    if (result.version !== TERMS_VERSION || result.accepted !== true)
      throw Object.assign(new Error('termsMismatch'),{code:'termsMismatch'});
    set({accepted:true});
  }
  const reading = state.code === 'loading' || state.code === 'termsRequired';
  return <section className="mi-root mi-locked" data-mi-reading={reading || undefined} data-theme={dark?'dark':'light'} aria-label={t('tab')}>
    <Gate code={state.code} retry={retry} t={t}/>
    {state.ticket && <TermsDialog t={t} key={state.ticket+language} accept={accept} reload={retry}
      close={()=>set({code:'termsRequired'})}/>}
  </section>;
}
