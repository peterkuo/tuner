// Optional offline benchmark. See docs/MEASUREMENTS.md for sources and file selection.
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const root = process.argv[2];
if (!root) throw Error('Pass a directory containing the Wavebase and VCSL WAV files');
const { default: tuner } = await import(process.argv[3] ? pathToFileURL(resolve(process.argv[3])) : '../pitch.js');
const files = readdirSync(root, { recursive: true }).map(p => p.replaceAll('\\', '/')).sort();

// In these VCSL folders the recorder, sax and piano label middle C as C3.
const groups = [
  [0, /guitar\/parker-fly\/.*-note-([A-G]x?\d)-fret-(00|05|12)-1\.wav$/, /guitar\/parker-fly\/.*-note-([A-G]x?\d)-fret-(03|09)-2\.wav$/],
  [0, /base\/bass\/string-\d-\w+-as-([A-G][12])\.wav$/, /base\/bass\/string-\d-\w+-as-([A-G]x[12])\.wav$/],
  [1, /AltRecorder_Sus_([A-G]\d)_rr1_Main\.wav$/, /AltRecorder_Sus_([A-G]#[34])_rr1_Main\.wav$/],
  [1, /BrettTenor_NV_Main_([CDE][23])_vl3_rr1\.wav$/, /BrettTenor_NV_Main_([CDE][24])_vl2_rr1\.wav$/],
  [0, /KSHarp_([ADE][1-5])_f1\.wav$/, /KSHarp_([BFG][1-5])_f1\.wav$/],
  [1, /GPiano_sus_([AC][0-5])_v3_rr1_Player\.wav$/, /GPiano_sus_([AC][0-4])_v1_rr1_Player\.wav$/]
];

function measure(samples, target, stats) {
  const detect = tuner.createDetector(48000, 4096);
  const track = tuner.createTracker(), read = tuner.createNoteReader();
  const block = new Float32Array(4096);
  let previous, first, lastChange = -Infinity;
  for (let end = 1920; end <= samples.length; end += 1920) {
    block.copyWithin(0, 1920);
    block.set(samples.subarray(end - 1920, end), block.length - 1920);
    const ms = end / 48;
    const hz = track(detect(block).frequency, ms);
    const display = read(hz, 440, ms);
    if (target > 1400) {
      if (display) stats.aboveRange++;
      continue;
    }
    if (!display) continue;
    if (Math.abs(1200 * Math.log2(hz / target)) < 50) {
      first ??= ms;
      stats.near++;
    } else stats.far++;
    if (previous) {
      if (display.midi !== previous.midi) stats.switches++;
      if (display.state !== previous.state) {
        if (ms - lastChange < 160) stats.rapid++;
        lastChange = ms;
      }
      stats.travel += Math.abs(display.cents - previous.cents);
    }
    previous = display;
  }
  if (first) stats.starts.push(first);
  else if (target <= 1400) stats.missed++;
}

for (const set of [1, 2]) {
  const results = ['clean', 'noise'].map(input => ({
    input, near:0, far:0, missed:0, switches:0, rapid:0, travel:0, aboveRange:0, starts:[]
  }));
  let seed = 42, count = 0;
  for (const group of groups) {
    for (const file of files) {
      const note = file.match(group[set])?.[1];
      if (!note) continue;
      count++;
      const octave = Number(note.at(-1)) + group[0];
      const midi = 12 * (octave + 1) + 'C-D-EF-G-A-B'.indexOf(note[0]) + Number(note.length === 3);
      const target = 440 * 2 ** ((midi - 69) / 12);
      const data = execFileSync('ffmpeg', ['-v','error','-i',join(root,file),'-ac','1','-ar','48000',
        '-t','3','-f','f32le','pipe:1'], { windowsHide:true });
      const audio = new Float32Array(data.buffer, data.byteOffset, data.length / 4);
      if (audio.length !== 144000) throw Error('Expected three seconds of audio in ' + file);
      measure(audio, target, results[0]);
      const peak = audio.reduce((p,x) => Math.max(p, Math.abs(x)), 0);
      for (let i = 0; i < audio.length; i++) {
        seed = seed * 16807 % 2147483647;
        audio[i] += (2 * seed / 2147483647 - 1) * 0.05 * peak;
      }
      measure(audio, target, results[1]);
    }
  }
  const expected = set === 1 ? 60 : 47;
  if (count !== expected) throw Error('Expected ' + expected + ' recordings, found ' + count);
  console.log(set === 1 ? 'Development' : 'Holdout');
  console.table(results.map(({ starts, ...metrics }) => {
    starts.sort((a,b) => a - b);
    return { ...metrics, medianMs:starts[Math.floor(starts.length / 2)], worstMs:starts.at(-1) };
  }));
}
