// Each lossy WebP test frame already contains one raw VP8 keyframe. Put twelve
// of them in a small, seekable WebM segment for the browser's actual decoder.
export function sampleWebm(frames) {
  const bytes = (...values) => Buffer.from(values);
  const pack = (...values) => Buffer.concat(values);
  function part(tag, body) {
    const len = body.length;
    const size = len < 127 ? bytes(128 | len) : len < 16383 ? bytes(64 | (len>>8),len) : bytes(32 | (len>>16),len>>8,len);
    return pack(Buffer.from(tag,'hex'), size, body);
  }
  const header = part('1a45dfa3', pack(part('4286',bytes(1)),part('42f7',bytes(1)),
    part('42f2',bytes(4)),part('42f3',bytes(8)),part('4282',Buffer.from('webm')),
    part('4287',bytes(2)),part('4285',bytes(2))));
  const duration = Buffer.alloc(8);
  duration.writeDoubleBE(frames.length * 100);
  const info = part('1549a966',pack(part('2ad7b1',bytes(15,66,64)),part('4489',duration),
    part('4d80',Buffer.from('infcanvas')),part('5741',Buffer.from('infcanvas'))));
  const tracks = part('1654ae6b',part('ae',pack(part('d7',bytes(1)),part('73c5',bytes(1)),part('83',bytes(1)),
    part('86',Buffer.from('V_VP8')),part('e0',pack(part('b0',bytes(2,0)),part('ba',bytes(1,32)))))));
  const blocks = frames.map((raw,index) => {
    const data = Buffer.from(raw,'base64');
    const start = data.indexOf('VP8 ');
    if (start < 0) throw new Error('A lossy WebP test frame is required');
    const frame = data.subarray(start + 8, start + 8 + data.readUInt32LE(start + 4));
    return part('a3',pack(bytes(129,(index*100)>>8,index*100,128),frame));
  });
  return pack(header,part('18538067',pack(info,tracks,part('1f43b675',pack(part('e7',bytes(0)),...blocks)))));
}
