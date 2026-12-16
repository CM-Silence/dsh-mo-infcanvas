// Deterministic local fixtures for real image, audio and video decoding.
import { sampleWebm } from './sample-webm.mjs';
import assert from 'node:assert/strict';

export function makeSamples() {
  const samples = { audio: Buffer.alloc(44 + 32000) };
  samples.audio.write('RIFF');
  samples.audio.writeUInt32LE(samples.audio.length - 8,4);
  samples.audio.write('WAVEfmt ',8);
  samples.audio.writeUInt32LE(16,16);
  samples.audio.writeUInt16LE(1,20);
  samples.audio.writeUInt16LE(1,22);
  samples.audio.writeUInt32LE(16000,24);
  samples.audio.writeUInt32LE(32000,28);
  samples.audio.writeUInt16LE(2,32);
  samples.audio.writeUInt16LE(16,34);
  samples.audio.write('data',36);
  samples.audio.writeUInt32LE(32000,40);
  return samples;
}

export async function drawSamples(page, samples) {
  const frames = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 288;
    const ctx = canvas.getContext('2d');
    const sky = ctx.createLinearGradient(0,0,0,280);
    sky.addColorStop(0,'#536c9c'); sky.addColorStop(.42,'#c3c8df'); sky.addColorStop(.65,'#ffce9c'); sky.addColorStop(1,'#536c9c');
    function draw(t) {
      ctx.fillStyle = sky; ctx.fillRect(0,0,512,288);
      ctx.fillStyle='#fff8d4'; ctx.beginPath(); ctx.arc(320,120-t,32,0,Math.PI*2); ctx.fill();
      for (let n=0;n<5;n++) {
        ctx.beginPath(); ctx.moveTo(0,288);
        for (let x=0;x<=512;x++) {
          const y = 123+n*29+Math.sin(x*.017+n*4+t*.01)*21+Math.sin(x*.04+n*3)*7+Math.sin(x*.162+n)*2;
          ctx.lineTo(x,y);
        }
        ctx.lineTo(512,288);ctx.fillStyle=['#9499b7','#647fa8','#426596','#2d507a','#193654'][n];ctx.fill();
      }
    }
    draw(0);
    const image = canvas.toDataURL().split(',')[1];
    const video = Array.from({length:12}, (_,frame) => {
      draw(frame); return canvas.toDataURL('image/webp',.83).split(',')[1];
    });
    return { image, video };
  });
  samples.image=Buffer.from(frames.image,'base64');
  samples.video=sampleWebm(frames.video);
  assert.ok(samples.video.length > 256, 'Chrome could not record a test clip');
  return frames;
}
