// Version 1 is an optional extension of Anything's media catalog. Do not
// infer features from a model name in the editor or probe a paid endpoint.
const features = new Set(['generate','edit','multi_image','first_frame','last_frame','first_last_frames','reference','video','audio','inpaint','outpaint','layout']);
export const regions = ['inpaint','outpaint'];
export function capabilitiesOf(model) {
  const cap = model?.capabilities;
  if (model?.unavailable || cap?.version !== 1 || !Array.isArray(cap.features)) return;
  return cap;
}
export function modelFeatures(model) {
  return capabilitiesOf(model)?.features.filter(f=>features.has(f)) || [];
}
export function supportsRegion(model, mode, format) {
  const cap = capabilitiesOf(model);
  return model?.kind==='image' && regions.includes(mode) && cap?.features.includes(mode) &&
    ['alpha','white','black'].includes(cap.maskFormat) && (!format || cap.maskFormat===format) && !!model.inputs?.image?.local;
}

const imageName = /^(?:ref-[a-f0-9-]{36}|mo-\d+-[a-f0-9]{8})\.(?:png|webp|jpg|jpeg|gif)$/;
const png = /^ref-[a-f0-9-]{36}\.png$/;
// A mask must never be silently reused after an upstream version changes.
export function readRegion(value) {
  if (!value || !regions.includes(value.mode) || !['alpha','white','black'].includes(value.format)
    || typeof value.mask!=='string' || !png.test(value.mask)
    || typeof value.source!=='string' || value.source.length>140 || !imageName.test(value.source)) return;
  const {mode,format,mask,source,base}=value;
  if (mode!=='outpaint') return {mode,format,mask,source};
  if (typeof base!=='string' || !png.test(base)) return;
  const result={mode,format,mask,source,base};
  if (value.pads!==undefined) {
    const pads={};
    for (const key of ['top','right','bottom','left']) {
      const n=value.pads?.[key];
      if (!Number.isInteger(n) || n<0 || n>8192) return;
      pads[key]=n;
    }
    result.pads=pads;
  }
  return result;
}

export function modeFor(model, fields, images, videos, audios = 0) {
  const modes = model?.inputs?.image?.modes;
  if (fields.imageMode) return fields.imageMode;
  if (!images || !modes) return '';
  if (modes.reference && (audios || videos && model.inputs.video?.imageModes?.includes('reference'))) return 'reference';
  if (images===1 && (modes.first_frame || !capabilitiesOf(model))) return 'first_frame';
  if (images===1 && modes.last_frame && !modes.reference) return 'last_frame';
  return modes.reference ? 'reference' : 'first_last_frames';
}

export function videoIssue(model, mode, fields, videos, waiting, images=0, audios=0) {
  const limits=capabilitiesOf(model)?.limits;
  if (!limits || model.kind!=='video') return '';
  if (audios && limits.audioNeedsVisual && !videos && !images) return 'canvasAudioVisual';
  if (audios && images && mode!=='reference') return 'badMode';
  if (images+videos+audios>limits.maxReferences) return 'badCount';
  const options=fields.options || {};
  if (!waiting('option:duration')) {
    const duration = Number(options.duration ?? limits.defaultDuration);
    if (duration>limits.duration || videos && duration + videos>limits.videoBudget) return 'canvasDuration';
    if (mode==='first_last_frames' && duration>limits.frameDuration) return 'canvasFrameDuration';
    if (videos>1 && duration>limits.multiVideoDuration) return 'canvasVideoDuration';
  }
  if (mode==='first_last_frames' && limits.frameResolution && !waiting('option:resolution') &&
      (options.resolution ?? limits.defaultResolution)!==limits.frameResolution) return 'canvasFrameResolution';
  return '';
}
