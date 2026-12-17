import React from 'react';
import { Projects } from './projects.jsx';
import { canvasApi } from './api.js';
import { AgreementGate } from './agreement.jsx';
import termsStyle from './agreement.css';
import { messages } from './locale.js';
import style from './style.css';
import flowsStyle from './flows.css';
import toolsStyle from './tools.css';
import assistantStyle from './assistant.css';
import resourceStyle from './resources.css';
import projectStyle from './projects.css';
import capabilityStyle from './capabilities.css';

export const inject = ['slots', 'locale'];
const NS = 'mo-infcanvas';

function isDark() {
  const root = document.documentElement;
  const paint = getComputedStyle(root);
  const theme = root.dataset.theme || root.getAttribute('data-color-scheme');
  if (theme === 'dark' || theme === 'light') return theme === 'dark';
  const css = paint.getPropertyValue('--dsw-alias-bg-base').trim();
  if (/^#[0-9a-f]{6}$/i.test(css)) return parseInt(css.slice(1,3), 16) < 130;
  if (paint.colorScheme === 'dark' || paint.colorScheme === 'light') return paint.colorScheme === 'dark';
  return matchMedia('(prefers-color-scheme: dark)').matches;
}
function useDark() {
  const [dark, set] = React.useState(isDark);
  React.useEffect(() => {
    const current = matchMedia('(prefers-color-scheme: dark)');
    const update = () => set(isDark());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true });
    current.addEventListener('change', update);
    return () => { observer.disconnect(); current.removeEventListener('change', update); };
  }, []);
  return dark;
}

export function apply(ctx) {
  const editors = new Map();
  const api = canvasApi();
  ctx.effect(() => ctx.locale.register(NS, messages), 'infcanvas: translations');
  const translate = ctx.locale.bind(NS);
  ctx.effect(() => {
    const tag = document.createElement('style');
    tag.dataset.plugin = 'dsh-mo-infcanvas';
    tag.textContent = style + '\n' + toolsStyle + '\n' + flowsStyle + '\n' + assistantStyle + '\n' + termsStyle + '\n' + projectStyle + '\n' + resourceStyle + '\n' + capabilityStyle;
    document.head.appendChild(tag);
    return () => {
      tag.remove();
      for (const editor of editors.values()) editor.save();
      editors.clear();
    };
  }, 'infcanvas: stylesheet and editors');

  function CanvasView({ t = translate }) {
    const dark = useDark();
    const anchor = React.useRef(null);
    // The host keeps its own draft and transcript. Hide its composer only
    // while this view is mounted, including the project picker.
    React.useLayoutEffect(() => {
      const scroll = anchor.current.closest('[data-conversation-scroll]');
      const host = scroll?.closest('[data-conversation-content]');
      scroll?.setAttribute('data-mi-workspace','');
      host?.setAttribute('data-mi-view','');
      return () => {
        scroll?.removeAttribute('data-mi-workspace');
        host?.removeAttribute('data-mi-view');
      };
    }, []);
    return <>
      <span hidden ref={anchor}/>
      <AgreementGate api={api} dark={dark} t={t}>
        <Projects {...{api, editors, t, dark}} navigation={() => ctx.get?.('uiWorkspace')}/>
      </AgreementGate>
    </>;
  }

  ctx.slots.inject('conversation.view', () => ctx.slots.register({
    name: 'conversation.view', id: 'mo-infcanvas', order: 1,
    label: () => translate('tab'), locale: NS,
    inject: () => ({})
  }, CanvasView));
}
