import { imageModel, blockedModel } from './fixture.mjs';

export const registered = {canvasCapabilities:{mode:'auto'}};
export const omni = 'gemini-omni-1.2-flash';
export const scene = 'qwen-audio-3.1-tts-next';
export const local = 'custom-local-checkpoint';
export const ideo = 'ideogram-4-6';
export const moss = 'moss-image-sft-1.0';
export const h3 = 'MiniMax-H3';

export async function configureCanvas(f) {
  const baseUrl=f.origin+'/fake';
  const provider=(id,protocol,model,name)=>({id,name,models:[model],protocol,baseUrl,auth:{mode:'none'},
    modelOptions:{[model]:structuredClone(registered)}});
  const photo=f.images.providers[0];
  photo.models.push(moss);
  photo.modelOptions[moss]=structuredClone(registered);
  photo.modelOptions[imageModel]=structuredClone(registered);
  Object.assign(photo.modelOptions[blockedModel],registered);
  for(const [id,adapter,model] of [['ideogram','ideogram',ideo],['local','a1111',local]]) {
    const {protocol,auth,...p}=provider(id,adapter,model,id);
    f.images.providers.push({...p,adapter,key:'private-test-key'});
  }
  f.av.video.providers.push(provider('omni','google-video',omni,'Studio Film'));
  f.av.video.providers.push(provider('h3','minimax-video',h3,'Studio H3'));
  f.av.audio.providers.push(provider('scene','bailian-scene-audio',scene,'Studio Voice'));
  await f.write('mo-image',f.images);
  await f.write('mo-anything',f.av);
  return f.services.get('moAnythingMedia').catalog();
}
