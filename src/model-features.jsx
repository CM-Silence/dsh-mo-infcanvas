import React from 'react';
import { findModel, output } from '../lib/graph.js';
import { resolvedFields, wireAt } from '../lib/fields.js';
import { capabilitiesOf, modeFor, modelFeatures, supportsRegion } from '../lib/capabilities.js';
import { Button, Icon } from './icons.jsx';
import { layoutReady } from './layout-prompt.jsx';

const names = {
  generate:'capGenerate', edit:'capEdit', multi_image:'capMultiple',
  first_frame:'first_frame', last_frame:'last_frame', first_last_frames:'first_last_frames', reference:'reference',
  video:'capVideo', audio:'capAudio', inpaint:'inpaint', outpaint:'outpaint', layout:'capLayout'
};

function featureLabels(model,t) {
  const labels=modelFeatures(model).map(key=>key==='generate' && model.kind==='image' ? 'capImageGen'
    : key==='generate' && model.kind==='video' ? 'capVideoGen' : names[key]);
  if (labels.length && model.kind==='video' && model.inputs?.image) {
    labels.push('capImageVideo');
    if(model.inputs.image.modes?.reference>1) labels.push('capMultiple');
  }
  if(labels.length && model.negative) labels.push(model.capabilities?.negativeMode==='prompt'?'capAvoid':'negative');
  return labels.map(t);
}

export function featureText(model,t) {
  return featureLabels(model,t).join(' · ');
}

export function CapButton({ui,node,model}) {
  const {t,editor}=ui;
  if (!node.region && !capabilitiesOf(model)) return null;
  const label = node.region ? t(node.region.mode) : t('capShort');
  return <Button className={'mi-cap-button'+(node.region?' is-active':'')} label={t('modelFeatures')}
    title={featureText(model,t)||t('modelFeatures')} disabled={editor.locked}
    onClick={()=>ui.dialog('modelFeatures',node.id)}>{label}</Button>;
}

export function regionSource(editor,node) {
  const index=editor.graph;
  const images=index.incoming.get(node.id)?.filter(e=>e.kind==='image') || [];
  if(images.length!==1 || index.invalid.has(images[0].id)) return '';
  const source=index.nodes.get(images[0].from);
  if(!source || source.dirty || index.stale.has(source.id) || source.url) return '';
  return output(source) || '';
}

export function LimitNotes({model,t}) {
  const limits=capabilitiesOf(model)?.limits;
  if(!limits) return null;
  const modes=model.inputs?.image?.modes;
  const values=[
    limits.duration && t('capSeconds').replace('{n}',limits.duration),
    limits.maxReferences && t('capTotal').replace('{n}',limits.maxReferences),
    limits.audioNeedsVisual && t('canvasAudioVisual'),
    modes?.first_last_frames && limits.frameDuration && t('capFrameSeconds').replace('{n}',limits.frameDuration),
    modes?.first_last_frames && limits.frameResolution && t('first_last_frames')+' · '+limits.frameResolution,
    model.inputs?.video?.max>1 && limits.multiVideoDuration && t('capVideoSeconds').replace('{n}',limits.multiVideoDuration),
    model.inputs?.video && limits.videoBudget && t('capBudget').replace('{n}',limits.videoBudget)
  ].filter(Boolean);
  return values.length ? <p className="mi-detail mi-cap-limits">{values.join(' · ')}</p> : null;
}

export function ModelFeatures({ui,node,close}) {
  const {editor,t}=ui;
  const model=findModel(editor.catalog,node);
  const cap=capabilitiesOf(model);
  const inputs=model?.inputs || {};
  const links=editor.graph.incoming.get(node.id) || [];
  const count=kind=>links.filter(e=>e.kind===kind).length;
  const fields=resolvedFields(node,editor.graph);
  const mode=modeFor(model,fields,count('image'),count('video'),count('audio'));
  const asset=regionSource(editor,node);
  const issue=editor.graph.issues.get(node.id);
  const hasMask=cap?.maskFormat;
  const hasLayout=cap?.features.includes('layout');
  const canLayout=hasLayout && layoutReady(node,model,editor.graph);
  const locked=editor.locked;
  const modes=Object.keys(inputs.image?.modes||{});
  const wired=wireAt(editor.graph,node.id,'imageMode');
  const media=['image','video','audio'].filter(k=>inputs[k]);
  const incompatible=kind=>model?.kind==='video' && fields.imageMode &&
    (kind==='audio' && mode!=='reference' || kind==='video' && !inputs.video?.imageModes?.includes(mode));
  const full=links.filter(e=>media.includes(e.kind)).length>=cap?.limits?.maxReferences;
  return <>
    <p className="mi-detail">{model?.name||node.model}{cap?.profile && cap.profile!==model.name?' · '+cap.profile:''}</p>
    {cap ? <>
      <div className="mi-cap-tags" data-kind={node.kind}>
        {featureLabels(model,t).map(label=><span key={label}>{label}</span>)}
      </div>
      <LimitNotes model={model} t={t}/>
      {modes.length>0 && <>
        <h4>{t('mode')}</h4>
        <div className="mi-cap-actions">
          {['',...modes].map(key=><Button key={key} label={t(key || 'capAuto')} disabled={locked||!!wired}
            aria-pressed={(fields.imageMode||'')===key} className={(fields.imageMode||'')===key?'is-active':''}
            data-mode={key} onClick={()=>editor.patch(node.id,{imageMode:key})}>
            {t(key || 'capAuto')}{key==='reference'?' × '+inputs.image.modes.reference:''}
          </Button>)}
        </div>
        {wired && <p className="mi-detail">{t('linked')}</p>}
      </>}
      {media.length>0 && <h4>{t('input')}</h4>}
      {media.map(kind=>{
        const port=inputs[kind];
        const limit=kind==='image' && node.region ? 1 : kind==='image' && fields.imageMode && port.modes?.[mode] || port.max;
        const total=count(kind);
        const label=kind==='image' && mode==='first_last_frames' ? t(total===0?'capFirst':total===1?'capLast':'first_last_frames')
          : kind==='image' && mode==='last_frame' ? t('capLast') : t(kind);
        return <div key={kind} className="mi-cap-input" data-kind={kind}>
          <Icon name={kind}/><span>{label}</span><small>{total} / {limit}</small>
          <Button icon="add" label={port.local?t('upload'):t('capLink')} disabled={locked || total>=limit || full || !!incompatible(kind)}
            onClick={e=>{close();ui.addInput(e.currentTarget,node,kind,port);}}>
            {port.local?t('upload'):t('capLink')}
          </Button>
        </div>;
      })}
      {media.some(incompatible) && <p className="mi-detail">{t('capNoMix')}</p>}
      {hasLayout && <>
        <div className="mi-cap-actions"><Button label={t('capLayout')} icon="frame" disabled={locked || !canLayout}
          onClick={()=>ui.dialog('capLayout',node.id)}>{t('capLayout')}</Button></div>
        <p className="mi-detail">{t(canLayout?'layoutGuide':'layoutLocked')}</p>
      </>}
      {hasMask && <>
        <h4>{t('capRegion')}</h4>
        <div className="mi-cap-actions">
          {['inpaint','outpaint'].filter(key=>supportsRegion(model,key)).map(key=>
            <Button key={key} label={t(key)} icon={key==='inpaint'?'edit':'resize'} disabled={locked || !asset}
              onClick={()=>ui.dialog(key,node.id,{source:asset,format:cap.maskFormat})}>{t(key)}</Button>)}
        </div>
        {!asset && <p className="mi-detail">{t('capLocal')}</p>}
      </>}
    </> : <p className="mi-problem">{t('canvasModeChanged')}</p>}
    {node.region && <div className="mi-cap-input">
      <span>{t(node.region.mode)}</span>
      <Button icon="close" label={t('capRemove')} disabled={locked}
        onClick={()=>{editor.patch(node.id,{region:undefined});if(!cap)close();}}>{t('capRemove')}</Button>
    </div>}
    {issue && <p role="status" className="mi-problem">{t(issue)}</p>}
    <footer>
      {cap && model.canGenerate && !media.some(count) && <Button icon="edit" label={t('openPrompt')}
        onClick={()=>ui.dialog('openPrompt',node.id)}>{t('openPrompt')}</Button>}
      {model && <Button icon="options" label={t('settings')} onClick={()=>ui.dialog('settings',node.id)}>{t('settings')}</Button>}
      <Button label={t('close')} className="mi-primary" onClick={close}>{t('close')}</Button>
    </footer>
  </>;
}
