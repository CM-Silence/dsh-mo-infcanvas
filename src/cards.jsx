import React from 'react';
import { VersionSelector } from './version-selector.jsx';
import { CapButton } from './model-features.jsx';
import { flowNode, portFor } from '../lib/flows.js';
import { EXEC, execInput, execOutput, execIssue } from '../lib/control.js';
import { FlowCard, Reader } from './flow-cards.jsx';
import { specFor } from '../lib/tools.js';
import { ArmButtons, arrowName, OperandButtons, ToolCard } from './tool-card.jsx';
import { Checkbox } from './checkbox.jsx';
import { findModel, fixed, generating, inputFor, MAX_PROMPT, output, presetOf, portKind, SCALARS, connectionIssue } from '../lib/graph.js';
import { combining, fieldPatch, fieldValue, MAX_PARTS, parseField, partKey, textAt, textOutput, wireAt } from '../lib/fields.js';
import { Icon, Button } from './icons.jsx';
import { COMPACT_HEIGHT, layoutOf, PIN_Y, widthOf } from './layout.js';

export const labelOf = (node, t) => node.title || t(flowNode(node) ? node.role==='call'?'subflow':node.role :
  combining(node) || specFor(node) ? node.role : node.kind + (generating(node) ? 'Node' : 'Source'));
export function pinData(element) {
  const port = element?.closest?.('[data-port],[data-exec]');
  if (port) return { id: port.dataset.node, side: port.dataset.port || port.dataset.exec, kind: port.dataset.kind, port: port.dataset.field };
}

export function ControlPins({ui,node}) {
  const {editor,t}=ui;
  const layout=specFor(node)?.control && layoutOf(node,editor.graph);
  function control(side,port=EXEC,top=20) {
    const pin={id:node.id,kind:EXEC,side,port};
    const connected=editor.edgesFor(pin).length>0;
    const active=ui.link?.pin;
    const related=active?.kind===EXEC && active.side!==side &&
      !execIssue(editor.graph.nodes,editor.graph.exec,side==='in'?active.id:node.id,side==='in'?node.id:active.id,side==='in'?active.port:port);
    const label=t('exec')+' · '+(layout && side==='out'?arrowName(port,t):t(side==='in'?'input':'output'));
    return <button type="button" className={'mi-exec-pin mi-exec-'+side+(connected?' is-connected':'')+(related?' is-target':'')}
      key={side+port} style={{top:top-1}} data-kind={EXEC} data-node={node.id} data-exec={side} data-field={port} aria-label={label}
      title={label+' · '+t('execHint')} disabled={editor.locked}
      onClick={e=>{if(e.detail===0) ui.keyboardLink(pin);}}>
      <svg viewBox="0 0 18 18" width="17" height="17" aria-hidden="true">
        <path d="M3 3 H9.4 L15 9 L9.4 15 H3 Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
      </svg>
    </button>;
  }
  return <>{execInput(node) && control('in')}{layout?[...layout.arrows].map(([port,y])=>control('out',port,y)):execOutput(node) && control('out')}</>;
}

function Pin({ ui, node, kind, side, port = kind, y = PIN_Y }) {
  const { editor, t, link } = ui;
  const input = side === 'in' ? inputFor(node, kind, editor.catalog, port, editor.graph) : null;
  const enabled = side === 'out' || !!input;
  const active = link?.pin;
  const related = active && active.kind!==EXEC && active.side !== side && active.id !== node.id &&
    !connectionIssue(editor.graph,editor.catalog,side==='in'?active.id:node.id,side==='in'?node.id:active.id,
      side==='in'?kind:active.kind,side==='in'?port:active.port,true,side==='in' ? (flowNode(editor.getNode(active.id))?active.port:undefined) : (flowNode(node)?port:undefined));
  const edges = editor.edgesFor({id:node.id,side,port,kind});
  const broken = edges.some(e => editor.graph.invalid.has(e.id));
  const connected = edges.some(e => !editor.graph.invalid.has(e.id));
  const spec=specFor(node);
  const compact = flowNode(node) || spec?.control || spec?.reader || spec?.variable || spec?.auto || spec?.symbol || spec?.conditional || side === 'in' && SCALARS.includes(kind);
  const field = spec?.inputs.find(f=>f.key===port);
  const option=editor.graph.fields.get(node.id)?.find(f=>f.port===port);
  const slot=portFor(node,side,port,editor.graph.flows);
  const type = node.role==='forLoop' && side==='out' ? t('loopIndex')+' · '+t(kind) : slot ? slot.name+' · '+t(kind) : side==='out' || spec?.auto ? t(kind) : field ? t(field.label)+(field.letter?' '+field.letter:'') : option ? fieldLabel(option,ui) : compact ?
    port==='text' ? t('prompt') : port.replace(/^(part|option):/,'') : t(kind);
  const hint = !enabled ? t(port === 'text' && fixed(presetOf(editor.catalog,node)) ? 'fixedPreset' : 'unsupported') : input
    ? compact ? t(kind) : [!input.local && t('urlOnly'), (input.exact ? t('required') : t('limit')) + ' ' + input.max].filter(Boolean).join(' · ')
    : t('linkHint');
  const label = type + ' · ' + t(side === 'in' ? 'input' : 'output');
  return <div className={'mi-pin mi-' + side + (!enabled ? ' is-disabled' : '') + (related && enabled ? ' is-target' : '') +
      (broken && !connected ? ' is-broken' : '') + (connected ? ' is-connected' : '')} data-kind={kind} style={{ top: y }} title={label + (hint ? ' · ' + hint : '')}>
    <button type="button" className="mi-port" data-node={node.id} data-port={side} data-kind={kind} data-field={port}
      aria-label={label} disabled={!enabled || editor.locked} aria-disabled={!enabled || editor.locked}
      onClick={e => { if (e.detail === 0 && enabled) ui.keyboardLink(pinData(e.currentTarget)); }}>
      <span />
    </button>
    {!compact && <span className="mi-pin-label">{type}</span>}
    {input && !compact && <>
      {edges.length > 0 && <button type="button" className="mi-count" title={t('order')}
        onClick={() => ui.dialog(specFor(node)?'order':'settings', node.id)}>{edges.length}/{input.max}</button>}
      {edges.length < input.max && <button type="button" disabled={editor.locked} className="mi-plus" aria-label={t('add') + ' · ' + type}
        title={input.local ? t('upload') : t('urlOnly')} onClick={e => ui.addInput(e.currentTarget, node, kind, input)}>
        <Icon name="add" size={12}/>
      </button>}
    </>}
  </div>;
}

export function Player({ ui, kind, asset, large = false }) {
  const src = ui.editor.api.file(kind, asset);
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [src]);
  if (failed) return <span className="mi-file-error">{ui.t('fileMissing')}</span>;
  const props = { src, onError: () => setFailed(true), draggable: false };
  if (kind === 'image') return <img {...props} alt={ui.t('preview')} />;
  if (kind === 'video') return <video {...props} playsInline controls preload={large ? 'auto' : 'metadata'} />;
  return <audio {...props} controls preload="metadata" />;
}

function Preview({ ui, node, asset }) {
  const { editor, t } = ui;
  const src = editor.api.file(node.kind, asset);
  return <div className={'mi-preview mi-' + node.kind + '-preview'} onDoubleClick={e => e.stopPropagation()}>
    {node.kind === 'image' ? <button type="button" className="mi-thumb" onClick={() => ui.dialog('preview', node.id)}
      aria-label={t('preview')}><Player ui={ui} kind={node.kind} asset={asset} /></button>
    : <Player ui={ui} kind={node.kind} asset={asset}/>}
    <div className="mi-preview-tools">
      {node.kind !== 'audio' && <Button icon="expand" label={t('preview')} size={14} onClick={() => ui.dialog('preview', node.id)}/>}
      <a className="mi-btn mi-square" href={src} download={asset} title={t('download')} aria-label={t('download')}><Icon name="download" size={14}/></a>
    </div>
  </div>;
}

function Source({ ui, node }) {
  const { t, editor } = ui;
  const busy = editor.locked;
  if (node.kind === 'text') return <>
    <Button className="mi-text-open" icon="expand" size={13} label={t('openPrompt')}
      onClick={() => ui.dialog('openPrompt',node.id)}>{t('prompt')}</Button>
    <textarea className="mi-text-source" aria-label={t('prompt')} placeholder={t('write')}
      maxLength={MAX_PROMPT} readOnly={busy} value={node.prompt}
      onChange={e => editor.patch(node.id, { prompt: e.target.value }, node.id + 'prompt')}/>
  </>;
  return <div className="mi-source">
    {node.asset ? <>
      <Preview ui={ui} node={node} asset={node.asset}/>
      <Button icon="refresh" label={t('replace')} size={13} disabled={busy} onClick={() => ui.pickFile({ replace: node })}>{t('replace')}</Button>
    </> : <>
      <button className="mi-upload" type="button" disabled={busy} onClick={() => ui.pickFile({ replace: node })}>
        <Icon name="upload" size={22}/>{t('choose')}
      </button>
      <label className="mi-url"><Icon name="link" size={15}/>
        <input type="url" readOnly={busy} aria-label={t('url')} value={node.url} placeholder={t('url')} maxLength={8192}
          onChange={e => editor.patch(node.id, { url: e.target.value }, node.id + 'url')}/>
      </label>
    </>}
  </div>;
}

export function fieldLabel({ port, key, unsupported, labelZh, label }, { t, language }) {
  if (unsupported) return port.replace(/^option:/,'');
  if (key === undefined) return t(port === 'imageMode' ? 'mode' : port);
  return (language === 'zh' && labelZh) || (typeof label === 'string' && label) || key;
}

// Sizes use a plain, unfiltered select. Even in custom mode its arrow opens
// the complete list, including the default and all the model's presets.
function SizePicker({ props, choices, custom, t, option, example, empty }) {
  const [editing, setEditing] = React.useState(false);
  const customValue = props.value && !choices.some(choice => String(choice) === props.value);
  const manual = custom && (editing || customValue);
  const input = React.useRef(null);
  React.useLayoutEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);
  return <div className={'mi-size-picker' + (manual ? ' is-custom' : '')}>
    {manual && <input {...props} ref={input} type="text" maxLength={24} placeholder={example}/>}
    <select {...props} aria-label={manual ? t('sizePresets') : props['aria-label']}
      value={manual ? '@custom' : props.value}
      onChange={e => {
        if (e.target.value === '@custom') { setEditing(true); return; }
        setEditing(false);
        props.onChange(e);
      }}>
      <option value="">{empty}</option>
      {!custom && customValue && <option value={props.value} disabled>{props.value}</option>}
      {choices.map(option)}
      {custom && <option value="@custom">{t('customSize')}</option>}
    </select>
    {manual && <Icon name="down" size={14}/>}
  </div>;
}

export function Field({ field, ui, node, setDraft }) {
  const { editor, t } = ui;
  const { port, key, type, unsupported } = field;
  const wire = wireAt(editor.graph,node.id,port);
  const linked=!!wire;
  // Only unconnected inputs inherit Anything defaults. Do not advertise a
  // model fallback while a connected variable is waiting for a write.
  const empty=linked ? editor.graph.invalid.get(wire.id)==='undefinedValue'?t('undefinedValue'):'' : t('defaults');
  const disabled = editor.locked || linked || unsupported;
  const value = textAt(editor.graph,node.id,port,fieldValue(node,field));
  const id = React.useId();
  const choices = field.choices;
  const label = fieldLabel(field, ui);
  const option = choice => {
    const text = typeof choice === 'boolean' ? t(choice ? 'on' : 'off') :
      port === 'imageMode' ? t(choice) : field.labels?.[choice] || String(choice);
    return <option key={String(choice)} value={String(choice)}>{typeof text === 'string' ? text : String(choice)}</option>;
  };
  const update = raw => {
    const next = choices?.length && !field.custom && raw !== '' ? parseField(field,raw) : raw;
    const patch = fieldPatch(node,field,next);
    if (setDraft) setDraft(patch);
    else editor.patch(node.id,patch,node.id + port);
  };
  const suggestions = [...new Set([...(choices || []),...(field.suggestions || []),...Object.keys(field.labels || {})])];
  const props = { disabled, value: String(value), onChange: e=>update(e.target.value), 'aria-label': label };
  const example = { size:'1024x1024 · 16:9', object:'{ … }', array:'[ … ]', json:'JSON' }[type];
  if(field.multiline) return <div className={'mi-prompt mi-negative'+(linked?' mi-fixed':'')} data-input={port}>
    <textarea {...props} maxLength={Math.min(MAX_PROMPT,field.maxLength || MAX_PROMPT)}
      placeholder={label} title={linked?t('linked'):label}/>
    <div className="mi-prompt-tools">
      <span title={key || label}>{label}</span>
      {!setDraft && <Button icon="expand" size={13} label={t('openPrompt')+' · '+label}
        className="mi-prompt-open" onClick={()=>ui.dialog('negative',node.id,{field})}/>}
    </div>
  </div>;
  if(field.kind==='boolean') return <div className="mi-field-line" data-input={port} title={field.description || key || label}>
    <span>{label}</span>
    <Checkbox t={t} label={label} disabled={disabled} value={value} linked={linked} empty={empty} inheritable onChange={update}/>
  </div>;
  const invalid = unsupported || value !== '' && parseField(field,value) === undefined;
  const limits = [field.min,field.max].filter(x => x !== undefined).join(' – ');
  return <label className={'mi-field-line' + (invalid ? ' is-broken' : '')} data-input={port}
    title={[label, key && label !== key && key, limits, field.description].filter(Boolean).join(' · ')}>
    <span>{label}</span>
    {type === 'size' && choices?.length && (!linked || !field.custom) ?
      <SizePicker key={node.providerId + '/' + node.model} {...{props, choices, custom: field.custom === true, t, option, example, empty}}/>
      : (field.kind==='enum' || choices?.length) && !field.custom ? <select {...props} disabled={disabled || !choices?.length}><option value="">{empty}</option>
      {value!=='' && !choices?.some(x=>String(x)===String(value)) && <option value={String(value)} disabled>{String(value)}</option>}
      {choices?.map(option)}</select> : <>
      <input {...props} {...(field.kind==='number' && !linked ? {
          type:'number',inputMode:'decimal',min:field.min,max:field.max,
          step:field.step ?? (field.integer || ['int','integer'].includes(type)?1:'any')
        } : {type:'text'})}
        maxLength={Math.min(MAX_PROMPT,field.maxLength || MAX_PROMPT)} list={suggestions.length ? id : undefined}
        placeholder={unsupported ? t('unsupported') : linked ? empty : example || limits || empty}/>
      {suggestions.length > 0 && <datalist id={id}>{suggestions.map(option)}</datalist>}
    </>}
  </label>;
}

function Combine({ ui, node }) {
  const { editor, t } = ui;
  const count = node.parts.length;
  const output = textOutput(editor.graph,node.id);
  const busy = editor.locked;
  const format = node.role === 'format';
  return <>
    <div className="mi-part-controls">
      <Button icon="minus" label={t('removePart')} size={13} disabled={busy || count <= 2 || !!wireAt(editor.graph,node.id,partKey(count-1))}
        onClick={() => editor.patch(node.id,{ parts: node.parts.slice(0,-1) })}/>
      <span>{count}</span>
      <Button icon="add" label={t('addPart')} size={13} disabled={busy || count >= MAX_PARTS}
        onClick={() => editor.patch(node.id,{ parts: [...node.parts,''],
          ...(format && { prompt: (node.prompt + ' {' + (count + 1) + '}').slice(0,MAX_PROMPT) }) })}/>
    </div>
    {node.parts.map((part,i) => {
      const port = partKey(i);
      const edge = wireAt(editor.graph,node.id,port);
      return <label className="mi-field-line mi-part" data-input={port} key={port}>
        <span>{'{' + (i+1) + '}'}</span>
        <input aria-label={t('input') + ' ' + (i+1)} placeholder={t('write')} value={textAt(editor.graph,node.id,port,part)}
          disabled={!!edge || busy} maxLength={MAX_PROMPT} onChange={e => {
            const parts = [...node.parts]; parts[i] = e.target.value;
            editor.patch(node.id,{ parts },node.id + port);
          }}/>
      </label>;
    })}
    {format ? <textarea className="mi-format" aria-label={t('format')} maxLength={MAX_PROMPT} readOnly={busy}
      value={node.prompt} onChange={e => editor.patch(node.id,{ prompt:e.target.value },node.id + 'prompt')}/>
    : <label className="mi-field-line"><span>{t('separator')}</span>
      <input value={node.separator.replaceAll('\n','\\n')} aria-label={t('separator')} placeholder={t('direct')} maxLength={256} disabled={busy}
        onChange={e => editor.patch(node.id,{ separator:e.target.value.replaceAll('\\n','\n') },node.id + 'separator')}/>
    </label>}
    <div className={'mi-combined' + (output.length > MAX_PROMPT ? ' mi-problem' : '')}
      title={output}>{output.length > MAX_PROMPT ? t('tooLarge') : output || t('output')}</div>
  </>;
}

function Generator({ ui, node, layout }) {
  const { editor, t } = ui;
  const { graph, catalog, state } = editor;
  const model = findModel(catalog, node);
  const preset = presetOf(catalog, node);
  const locked = fixed(preset);
  const linked = !!wireAt(graph,node.id,'text');
  const issue = graph.issues.get(node.id) || (state.error?.id === node.id && state.error.code);
  const running = state.progress?.active.has(node.id);
  const waiting = state.progress?.waiting.has(node.id);
  const queued = !running && state.progress?.queued.has(node.id);
  const hiddenModel = !model || model.unavailable;
  const blocked = editor.locked;
  const asset = output(node);
  const presets = catalog.presets[node.kind] || [];
  const aiHint = locked ? 'fixedPreset' : linked ? 'linked' : !catalog.ai ? 'noAI' : !node.prompt.trim() ? 'emptyPrompt' : 'aiTitle';
  return <>
    <div className="mi-model-row">
      <button type="button" className={'mi-model' + (hiddenModel ? ' mi-muted' : '')} aria-label={t('model')} disabled={blocked}
        onClick={e => ui.openMenu('models', e.currentTarget, node.id)}
        title={model ? model.providerName + ' / ' + model.model : t('modelMissing')}>
        <span className="mi-provider">{model?.providerName || '—'}</span>
        <strong>{model?.name || node.model || t('modelMissing')}</strong>
        <Icon name="down" size={14}/>
      </button>
      <CapButton ui={ui} node={node} model={model}/>
      <Button className="mi-params" icon="options" label={t('settings')} disabled={blocked || !model} onClick={() => ui.dialog('settings', node.id)}/>
    </div>
    <div className={'mi-prompt' + (locked || linked ? ' mi-fixed' : '')} data-input="text">
      <textarea aria-label={t('prompt')} maxLength={MAX_PROMPT} disabled={locked || linked} readOnly={blocked}
        title={locked ? t('fixedPreset') : linked ? t('linked') : undefined}
        value={locked ? preset.content : textAt(graph,node.id,'text',node.prompt)} placeholder={t(linked ? 'linked' : 'write')}
        onChange={e => editor.patch(node.id, { prompt: e.target.value }, node.id + 'prompt')} />
      <div className="mi-prompt-tools">
        <label className={'mi-preset' + (preset ? ' is-active' : '')} title={preset?.content || t('preset')}>
          <Icon name="presets" size={13}/><span>{preset?.name || t('preset')}</span><Icon name="down" size={12}/>
          <select aria-label={t('preset')} value={node.presetId} disabled={blocked}
            onChange={e => {
              if (e.target.selectedOptions[0]?.dataset.action === 'edit') {
                e.target.value = node.presetId;
                const request = new CustomEvent('mo-anything-edit-presets', {
                  cancelable: true, detail: { kind: node.kind }
                });
                if (window.dispatchEvent(request)) editor.notify('presetUpgrade', { error: true });
              } else editor.patch(node.id, { presetId: e.target.value });
            }}>
            <option value="">{t('none')}</option>
            {node.presetId && !preset && <option disabled value={node.presetId}>{t('presetMissing')}</option>}
            {presets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            <option data-action="edit" value="@edit-presets">✎  {t('editPresets')}…</option>
          </select>
        </label>
        <Button icon="expand" size={13} label={t('openPrompt')} className="mi-prompt-open"
          onClick={() => ui.dialog('openPrompt',node.id)}/>
        <Button icon="ai" size={14} label={t(aiHint)} className="mi-ai"
          disabled={blocked || aiHint !== 'aiTitle' || hiddenModel}
          onClick={() => ui.dialog('ai', node.id)}>{t('ai')}</Button>
      </div>
    </div>
    {layout.prompts.map(field=><Field key={field.port} field={field} ui={ui} node={node}/>)}
    {layout.visible.map(field => <Field key={field.port} field={field} ui={ui} node={node}/>)}
    {asset && <Preview ui={ui} node={node} asset={asset}/>}
    {!issue && layout.ignored.length>0 && <div className="mi-issue mi-ignored" role="status">
      <Icon name="warning" size={14}/><span title={layout.ignored.join(', ')}>{t('ignoredFields')} · {layout.ignored.join(', ')}</span>
    </div>}
    {issue && <div className="mi-issue" role="status">
      <Icon name="warning" size={14}/><span>{t(issue)}{state.error?.id === node.id && state.error.http ? ' · HTTP ' + state.error.http : ''}</span>
    </div>}
    <div className="mi-run-row">
      {layout.fields.length > 0 && <Button icon={node.expanded ? 'down' : 'right'} className="mi-expand-fields"
        size={13} label={t(node.expanded ? 'collapse' : 'expandFields')} aria-expanded={!!node.expanded}
        disabled={blocked} onClick={() => editor.patch(node.id, { expanded: !node.expanded })}>
        <span>{t(node.expanded ? 'collapse' : 'expandFields')}</span>{layout.fields.length}
      </Button>}
      <VersionSelector ui={ui} node={node}/>
      <span className="mi-meta" title={graph.stale.has(node.id)?t('staleOutput'):undefined}>{graph.stale.has(node.id) && asset ? t('staleBadge') : node.dirty && asset ? t('dirty') : node.size || [node.aspect,node.tier].filter(Boolean).join(' · ') || (node.imageMode && t(node.imageMode)) || ''}</span>
      <Button icon={running ? 'stop' : waiting ? 'clock' : 'play'} size={13} label={t(running ? 'stop' : waiting ? 'waitingInput' : 'run')}
        className={'mi-generate' + (running ? ' is-running' : waiting ? ' is-waiting' : '')}
        disabled={!running && (blocked || graph.issues.has(node.id))}
        onClick={() => running ? editor.stop() : ui.run([node.id])}>
        {t(running ? 'running' : waiting ? 'waitingInput' : queued ? 'queued' : 'run')}
      </Button>
    </div>
  </>;
}

export function Card({ ui, node, selected, moving, number }) {
  const { t, editor } = ui;
  const spec=specFor(node);
  if(flowNode(node)) return <FlowCard {...{ui,node,selected,moving,Pin,ControlPins}}/>;
  if(spec?.reader) {
    const problem=editor.graph.issues.get(node.id);
    return <article className={'mi-node mi-reader'+(selected?' is-selected':'')+(problem?' is-broken':'')}
      data-id={node.id} data-kind={node.kind} data-role={node.role} aria-label={t('readVariable')+' · '+node.title}
      aria-selected={selected} title={problem?t(problem):node.title}
      style={{width:widthOf(node),height:40,transform:'translate('+node.x+'px,'+node.y+'px)'}}>
      <Reader ui={ui} node={node} Pin={Pin}/>
    </article>;
  }
  if(spec?.auto) {
    const input=spec.inputs[0];
    const issue=editor.graph.issues.get(node.id);
    const hint=t(input.kind)+' → '+t(node.kind)+(issue?' · '+t(issue):'');
    return <article data-id={node.id} data-kind={node.kind} data-role={node.role} aria-label={hint} title={hint}
      aria-selected={selected} className={'mi-node mi-convert'+(selected?' is-selected':'')+(issue?' is-broken':'')}
      style={{width:widthOf(node),height:COMPACT_HEIGHT,transform:'translate('+node.x+'px,'+node.y+'px)'}}>
      <Pin ui={ui} node={node} side="in" kind={input.kind} port={input.key} y={COMPACT_HEIGHT/2}/>
      <Icon name="convert" className="mi-conversion-mark" size={17}/>
      <Pin ui={ui} node={node} side="out" kind={node.kind} y={COMPACT_HEIGHT/2}/>
    </article>;
  }
  const operation=spec?.symbol;
  const title=spec?.variable?t('writeNamed').replace('{name}',()=>node.title):labelOf(node,t);
  const layout = layoutOf(node,editor.graph);
  const progress = editor.state.progress;
  const active = progress?.active.has(node.id);
  const issue=spec?.control && (editor.state.error?.id===node.id ? editor.state.error.code : editor.graph.issues.get(node.id));
  return <article className={'mi-node' + (spec?.control?' mi-control'+(issue?' is-broken':''):operation?' mi-operation':spec?.variable?' mi-condition mi-variable':spec?.conditional?' mi-condition':'') + (selected ? ' is-selected' : '') + (moving ? ' is-moving' : '') + (active ? ' is-running' : '')}
    data-id={node.id} data-kind={node.kind} data-role={node.role} aria-label={title} aria-selected={selected}
    title={spec?.control?t(issue || node.role+'Hint'):undefined}
    style={{ width: widthOf(node),height:spec?.control?layout.height:undefined, transform: 'translate(' + node.x + 'px,' + node.y + 'px)' }}>
    <header className="mi-head" onDoubleClick={e => { e.stopPropagation(); if (!spec?.variable && !editor.locked && !e.target.closest('button')) ui.dialog('rename', node.id); }}>
      {operation ? <i className="mi-op-symbol" aria-hidden="true">{operation}</i> :
        <i className="mi-chip"><Icon name={spec?.variable?'variable':combining(node) || spec ? node.role : node.kind}/></i>}
      <strong title={title}>{title}</strong>
      {node.role==='sequence'?<ArmButtons ui={ui} node={node}/>:operation ? <OperandButtons ui={ui} node={node} spec={spec}/> : !spec?.variable && <small>{String(number).padStart(2, '0')}</small>}
      <Button className="mi-more" icon="more" label={t('more')} onClick={e => ui.openMenu('node', e.currentTarget, node.id)}/>
    </header>
    <ControlPins ui={ui} node={node}/>
    <div className="mi-content" style={{ paddingTop: layout.top ?? PIN_Y + 16 }}>
      {spec ? <ToolCard ui={ui} node={node} layout={layout} Preview={Preview}/> : generating(node) ? <Generator ui={ui} node={node} layout={layout}/> :
        combining(node) ? <Combine ui={ui} node={node}/> : <Source ui={ui} node={node}/>}
    </div>
    {[...layout.pins].map(([port,y]) => <Pin key={port} ui={ui} node={node} port={port} y={y}
      side="in" kind={portKind(node,port,editor.graph)}/> )}
    {node.kind!=='flow' && <Pin ui={ui} node={node} side="out" kind={node.kind} y={layout.out}/>}
  </article>;
}
