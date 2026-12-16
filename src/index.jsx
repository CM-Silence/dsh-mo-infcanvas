import React from 'react';
import { Editor } from './editor.js';
import { Workspace } from './workspace.jsx';
import { AgreementGate } from './agreement.jsx';
import termsStyle from './agreement.css';
import { messages } from './locale.js';
import style from './style.css';
import flowsStyle from './flows.css';
import toolsStyle from './tools.css';
import assistantStyle from './assistant.css';
import { installTranscript } from './assistant.jsx';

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
  const attach = installTranscript(ctx);
  ctx.effect(() => ctx.locale.register(NS, messages), 'infcanvas: translations');
  const translate = ctx.locale.bind(NS);
  ctx.effect(() => {
    const tag = document.createElement('style');
    tag.dataset.plugin = 'dsh-mo-infcanvas';
    tag.textContent = style + '\n' + toolsStyle + '\n' + flowsStyle + '\n' + assistantStyle + '\n' + termsStyle;
    document.head.appendChild(tag);
    return () => {
      tag.remove();
      for (const editor of editors.values()) editor.save();
      editors.clear();
    };
  }, 'infcanvas: stylesheet and editors');

  function CanvasView({ canvasSession, t = translate, ...host }) {
    const dark = useDark();
    const editor = React.useMemo(() => {
      if (!canvasSession) return null;
      let current = editors.get(canvasSession);
      if (!current) {
        current = new Editor(canvasSession);
        editors.set(canvasSession, current);
        for (const [id, other] of editors) {
          if (editors.size <= 12) break;
          if (id !== canvasSession && !other.listeners.size && !other.task && other.saved === other.project) editors.delete(id);
        }
      }
      return current;
    }, [canvasSession]);
    if (!editor) return <div>{t('noSession')}</div>;
    return <AgreementGate api={editor.api} key={canvasSession} dark={dark} t={t}>
      <Workspace editor={editor} t={t} dark={dark}
        host={host.useSession && host.useSessionStatus ? host : null} attach={attach}/>
    </AgreementGate>;
  }

  ctx.slots.inject('conversation.view', () => ctx.slots.register({
    name: 'conversation.view', id: 'mo-infcanvas', order: 1,
    label: () => translate('tab'), locale: NS,
    inject: sessionId => ({ canvasSession: sessionId })
  }, CanvasView));
}
