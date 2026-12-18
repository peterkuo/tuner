// Original dial and needle, sampled at 4x for smooth edges.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {

    const rgb = [0,0,0];
    for (let i=0;i<4;i++) for (let j=0;j<4;j++) {
      const dx = (x+(i+.5)/4)/n-.5, dy = .65-(y+(j+.5)/4)/n;
      const radius = Math.hypot(dx,dy);
      const angle = Math.atan2(dx,dy);
      const tick = Math.abs(angle) < 1.26 && radius < .398 &&
        radius > .31 && Math.abs(angle - Math.round(angle/.3)*.3) < .042;
      const needle = Math.abs(angle-.3)*radius < .021 && radius < .37;
      const color = radius < .072 ? 0x303931 : needle ? 0xce421c :
        tick || (radius > .30 && radius < .322 && Math.abs(angle)<1.23) ? 0x303931 : 0xd5dfc7;
      for(let c=0;c<3;c++) rgb[c] += (color >>> (16-8*c)) & 255;
    }
    rgb.forEach((value,c)=>data[y*(n*3+1)+1+x*3+c]=Math.round(value/16));
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}
