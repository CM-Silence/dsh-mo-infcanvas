import { incomingSource } from '../lib/flows.js';
import { output } from '../lib/graph.js';
import { toolValue } from '../lib/fields.js';
import { specFor } from '../lib/tools.js';

const failure = code => Object.assign(new Error(code),{code});

function surface(width,height) {
  if (!(width>0 && height>0)) throw failure('mediaFailed');
  if (width>8192 || height>8192 || width*height>16777216) throw failure('tooLarge');
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d');
  if(!ctx) throw failure('mediaFailed');
  ctx.imageSmoothingQuality='high';
  return ctx;
}

export function drawTile(ctx,image,x,y,w,h,fit) {
  if(fit==='stretch') return ctx.drawImage(image,x,y,w,h);
  const scale=(fit==='cover' ? Math.max : Math.min)(w/image.width,h/image.height);
  const width=image.width*scale, height=image.height*scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,y,w,h);
  ctx.clip();
  ctx.drawImage(image,x+(w-width)/2,y+(h-height)/2,width,height);
  ctx.restore();
}

function png(ctx) {
  return new Promise((resolve,reject)=>ctx.canvas.toBlob(blob=>{
    if(!blob) reject(failure('mediaFailed'));
    else if(blob.size>15*1024*1024) reject(failure('tooLarge'));
    else resolve(blob);
  },'image/png'));
}

// Group similar colours, then pick the most frequent distinct swatches.
export function extractPalette(data,count) {
  const bins=new Map();
  for(let i=0;i<data.length;i+=4) {
    const [r,g,b,a]=data.subarray(i,i+4);
    if(a<64) continue;
    const key=(r>>4)*256+(g>>4)*16+(b>>4);
    const bin=bins.get(key)||[0,0,0,0];
    bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++;
    bins.set(key,bin);
  }
  const picked=[];
  for(const [r,g,b,n] of [...bins.values()].sort((a,b)=>b[3]-a[3])) {
    const color=[r,g,b].map(c=>Math.round(c/n));
    if(picked.some(p=>p.reduce((d,v,i)=>d+(color[i]-v)**2,0)<26**2)) continue;
    picked.push(color);
    if(picked.length>=count) break;
  }
  if(!picked.length) throw failure('mediaFailed');
  return picked.map(rgb=>'#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('').toUpperCase()).join(' ');
}

function eventOnce(video,type,signal) {
  return new Promise((resolve,reject)=>{
    function end(error) {
      clearTimeout(timer);
      video.removeEventListener(type,ready);
      video.removeEventListener('error',failed);
      signal.removeEventListener('abort',failed);
      if(error) reject(error); else resolve();
    }
    const ready=()=>end(), failed=()=>end(failure(signal.aborted?'cancelled':'mediaFailed'));
    const timer=setTimeout(failed,25000);
    video.addEventListener(type,ready);
    video.addEventListener('error',failed);
    signal.addEventListener('abort',failed,{once:true});
    if(signal.aborted) failed();
  });
}

async function still(url,second,signal) {
  const video=document.createElement('video');
  video.muted=true;
  video.preload='auto';
  video.playsInline=true;
  try {
    const ready=eventOnce(video,'loadeddata',signal);
    video.src=url;
    await ready;
    if(second>0) {
      if(second>=video.duration) throw failure('badTime');
      const seeked=eventOnce(video,'seeked',signal);
      video.currentTime=second;
      await seeked;
    }
    const ctx=surface(video.videoWidth,video.videoHeight);
    ctx.drawImage(video,0,0);
    return await png(ctx);
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

// 16-bit little endian PCM. Keep mono/stereo, cap the encoded file before allocating.
export function toWave(buffer,params) {
  const rate=buffer.sampleRate, channels=Math.min(buffer.numberOfChannels,2);
  const start=Math.round(Number(params.start)*rate);
  const end=Number(params.end) ? Math.round(Number(params.end)*rate) : buffer.length;
  const frames=end-start, size=frames*channels*2;
  if(start<0 || end>buffer.length || frames<=0) throw failure('badTime');
  if(size+44>32*1024*1024) throw failure('tooLarge');
  const data=new DataView(new ArrayBuffer(44+size));
  function tag(i,name) {for(const ch of name) data.setUint8(i++,ch.charCodeAt(0));}
  const u32=(i,v)=>data.setUint32(i,v,true), u16=(i,v)=>data.setUint16(i,v,true);
  tag(0,'RIFF');u32(4,36+size);tag(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,channels);
  u32(24,rate);u32(28,rate*channels*2);u16(32,channels*2);u16(34,16);tag(36,'data');u32(40,size);
  const fade=Math.min(Math.floor(frames/2),Math.round(Number(params.fade)*rate));
  const gain=Number(params.volume)/100;
  for(let c=0;c<channels;c++) {
    const samples=buffer.getChannelData(c);
    for(let i=0;i<frames;i++) {
      const level=fade ? Math.min(1,i/fade,(frames-1-i)/fade) : 1;
      const value=Math.round(samples[start+i]*gain*level*32768);
      data.setInt16(44+(i*channels+c)*2,Math.max(-32768,Math.min(32767,value)),true);
    }
  }
  return new Blob([data.buffer],{type:'audio/wav'});
}

export function mediaInputs(index,node) {
  const kind=specFor(node)?.media;
  return index.incoming.get(node.id).filter(e=>e.kind===kind).map(e=>output(incomingSource(index,e)));
}

async function processMedia(editor,node,signal) {
  const {graph:index,api}=editor;
  const {media}=specFor(node);
  const {values:p}=toolValue(index,node);
  const assets=mediaInputs(index,node);
  if(!assets.length || assets.some(asset=>!asset)) throw failure('localOnly');
  if(node.role==='compare') return {asset:assets[p.take==='a'?0:1]};
  const urls=assets.map(asset=>api.file(media,asset));
  async function read(url) {
    const response=await fetch(url,{signal,credentials:'same-origin',mode:'same-origin'});
    if(!response.ok) throw failure('fileMissing');
    return response.blob();
  }
  async function save(blob) {
    signal.throwIfAborted();
    return api.upload(node.kind,blob,signal);
  }
  if(node.role==='still') return save(await still(urls[0],Number(p.second),signal));
  if(node.role==='trimAudio') {
    const bytes=await (await read(urls[0])).arrayBuffer();
    const decoder=new OfflineAudioContext(2,1,44100);
    const buffer=await decoder.decodeAudioData(bytes);
    signal.throwIfAborted();
    return save(toWave(buffer,p));
  }
  const columns=Math.min(Number(p.columns),urls.length), rows=Math.ceil(urls.length/columns);
  const tile=Number(p.tile), gap=Number(p.gap);
  const ctx=node.role==='collage' ? surface(columns*tile+(columns-1)*gap,rows*tile+(rows-1)*gap)
    : node.role==='palette' ? surface(96,96) : surface(Number(p.width),Number(p.height));
  if(node.role==='collage') {
    ctx.fillStyle='#ffffff';
    ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  }
  for(const [i,url] of urls.entries()) {
    const bitmap=await createImageBitmap(await read(url));
    try {
      signal.throwIfAborted();
      if(node.role==='palette') {
        ctx.drawImage(bitmap,0,0,96,96);
        return {text:extractPalette(ctx.getImageData(0,0,96,96).data,Number(p.colors))};
      }
      if(node.role==='collage') drawTile(ctx,bitmap,(i%columns)*(tile+gap),Math.floor(i/columns)*(tile+gap),tile,tile,p.fit);
      else drawTile(ctx,bitmap,0,0,ctx.canvas.width,ctx.canvas.height,p.fit);
    } finally { bitmap.close(); }
  }
  return save(await png(ctx));
}

export async function runLocal(editor,node,signal) {
  try {
    const result=await processMedia(editor,node,signal);
    signal.throwIfAborted();
    return {...result,time:Date.now(),model:node.role};
  } catch(error) {
    if(signal.aborted) throw failure('cancelled');
    throw error.code && typeof error.code==='string' ? error : failure('mediaFailed');
  }
}
