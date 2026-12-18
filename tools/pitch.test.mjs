import { test } from 'node:test';
import assert from 'node:assert/strict';
import tuner from '../pitch.js';
const { identify, createDetector, createTracker } = tuner;

for (const rate of [44100, 48000, 96000]) {
  test('Single notes, harmonics, silence and noise at ' + rate, () => {
    const size = rate > 50000 ? 8192 : 4096;
    const detect = createDetector(rate, size);
    let seed = 123;
    const noise = () => ((seed = seed * 16807 % 2147483647) / 2147483647 - 0.5);
    assert.equal(detect(new Float32Array(size)).frequency, undefined);
    assert.equal(detect(new Float32Array(size).fill(0.2)).rms, 0);
    assert.equal(detect(Float32Array.from({length:size}, noise)).frequency, undefined);
    for (const hz of [30.87, 41.2, 55, 82.407, 98, 110, 146.83, 196, 220, 246.94, 293.66, 329.63, 432, 440, 442, 659.25, 880, 1046.5, 1318.51]) {
      for (const harmonics of [false,true]) {
        const buffer = Float32Array.from({length:size}, (_,i) => {
          const x = 2 * Math.PI * hz * i / rate;
          return 0.25 * Math.sin(x) + (harmonics ? 0.32 * Math.sin(2*x) + 0.11 * Math.sin(3*x) + 0.01 * noise() : 0);
        });
        const { frequency } = detect(buffer);
        assert.ok(Math.abs(1200 * Math.log2(frequency / hz)) < 1, hz + ' => ' + frequency);
      }
    }
  });
}

test('Note, octave, calibration, direction and tuning window', () => {
  assert.equal(identify(82.407,440).note,'E');
  assert.equal(identify(82.407,440).octave,2);
  assert.equal(identify(277.18,440).note,'C♯');
  assert.equal(identify(432,432).state,'tuned');
  for (const cents of [-48,-4,-3,0,3,4,48]) {
    const reading = identify(442 * 2**(cents/1200),442);
    assert.equal(reading.cents,cents);
    assert.equal(reading.state,Math.abs(cents)<=3?'tuned':cents<0?'low':'high');
  }
});

test('Reject a transient octave, follow the next note and release silence', () => {
  const update = createTracker();
  for (let i=0;i<3;i++) update(440,i*40);
  assert.equal(update(880,120),440);
  assert.equal(update(880,160),880);
  assert.equal(update(undefined,300),880);
  assert.equal(update(undefined,600),undefined);
});

const hz = cents => 440 * 2 ** (cents / 1200);

test('Suppress a small 4 Hz wobble without flattening a sustained offset', () => {
  for (const base of [110, 440, 880]) {
    const update = createTracker();
    let squares = 0;
    for (let i = 0; i < 150; i++) {
      const cents = 6 + 5 * Math.sin(2 * Math.PI * 4 * i * 0.04);
      const tracked = update(base * 2 ** (cents / 1200), i * 40);
      if (i >= 25) squares += (1200 * Math.log2(tracked / base) - 6) ** 2;
    }
    assert.ok(Math.sqrt(squares / 125) < 0.65, 'RMS fluctuation at ' + base);
  }
});

test('Follow small and large corrections in either direction, with no overshoot', () => {
  for (const step of [-100, -25, -8, -4, 4, 8, 25, 100]) {
    const update = createTracker();
    for (let i = 0; i < 5; i++) update(440, i * 40);
    for (let ms = 0; ms <= 320; ms += 40) {
      const tracked = update(hz(step), 200 + ms);
      const cents = 1200 * Math.log2(tracked / 440);
      assert.ok(Math.abs(cents) <= Math.abs(step) + 1e-6);
      if (ms >= (Math.abs(step) === 100 ? 40 : 160)) assert.ok(Math.abs(cents - step) < 1);
      if (ms === 320) assert.equal(identify(tracked,440).state,identify(hz(step),440).state);
    }
  }
});

test('Reject brief midpoint crossings, accept a sustained crossing or clear change', () => {
  for (const sign of [-1, 1]) {
    const read = tuner.createNoteReader();
    for (let i = 0; i < 20; i++) {
      const r = read(hz(sign * (i % 2 ? 51 : 49)),440,i*40);
      assert.equal(r.midi,69);
      assert.equal(r.cents,sign * (i % 2 ? 50 : 49));
      assert.equal(r.state,sign < 0 ? 'low' : 'high');
    }
    assert.equal(read(hz(sign*51),440,880).midi,69);
    assert.equal(read(hz(sign*51),440,920).midi,69+sign);
    assert.equal(read(440,440,960).midi,69);
    assert.equal(read(hz(sign*55),440,1000).midi,69+sign);
    assert.equal(read(undefined,440,1040),null);
    assert.equal(read(hz(sign*49),440,1080).midi,69);
    assert.equal(read(hz(sign*51),441,1120).midi,identify(hz(sign*51),441).midi);
  }
});

test('48 kHz harmonic signal stays readable and follows a 25-cent step', () => {
  const rate = 48000, hop = rate * 0.04;
  const block = new Float32Array(4096);
  const detect = createDetector(rate, block.length);
  const track = createTracker();
  const read = tuner.createNoteReader();
  let phase = 0;
  for (let i = 0; i < 175; i++) {
    block.copyWithin(0, hop);
    for (let j = 0; j < hop; j++) {
      const time = (i * hop + j) / rate;
      const cents = i < 150 ? 5 * Math.sin(2 * Math.PI * 4 * time) : 25;
      phase += 2 * Math.PI * hz(cents) / rate;
      block[block.length - hop + j] = 0.35 * Math.sin(phase) +
        0.15 * Math.sin(2 * phase) + 0.05 * Math.sin(3 * phase);
    }
    const reading = read(track(detect(block).frequency, i * 40), 440, i * 40);
    if (i >= 25 && i < 150) assert.ok(Math.abs(reading.cents) <= 1);
    if (i >= 156) assert.ok(Math.abs(reading.cents - 25) <= 1);
  }
});

test('Keep the light and needle steady around the tuning boundary without widening it', () => {
  for (const sign of [-1, 1]) {
    const read = tuner.createNoteReader();
    for (let i = 0; i < 30; i++) {
      const r = read(hz(sign * (i % 2 ? 3.6 : 3.4)), 440, i * 40);
      assert.equal(r.cents, sign * 3);
      assert.equal(r.state, 'tuned');
    }
    assert.equal(read(hz(sign * 3.6), 440, 1240).state, 'tuned');
    assert.equal(read(hz(sign * 3.6), 440, 1280).cents, sign * 4);
    assert.equal(read(hz(sign * 3), 440, 1320).state, 'tuned');
    assert.equal(read(hz(sign * 4), 440, 1360).state, sign > 0 ? 'high' : 'low');
  }
});

test('Do not carry an unstable attack or old measurements across a pause', () => {
  const track = createTracker();
  for (const [i, pitch] of [220, 440, 880, 440].entries()) {
    assert.equal(track(pitch, i * 40), undefined);
  }
  assert.equal(track(440, 160), undefined);
  assert.equal(track(440, 200), 440);
  assert.equal(track(undefined, 520), 440);
  assert.equal(track(220, 560), 440);
  assert.equal(track(220, 600), 440);
  assert.equal(track(220, 640), 220);
  assert.equal(track(440, 1120), undefined);
});

test('Resolve weak fundamentals under harmonics and background noise', () => {
  const detect = createDetector(48000, 4096);
  let seed = 42;
  for (const base of [73.42, 110, 329.63, 440]) {
    for (const multiple of [2, 3]) {
      const block = Float32Array.from({length:4096}, (_, i) => {
        const phase = 2 * Math.PI * i * base / 48000;
        const noise = (seed = seed * 16807 % 2147483647) / 2147483647 - 0.5;
        return 0.07 * Math.sin(phase) + 0.45 * Math.sin(multiple * phase) + 0.05 * noise;
      });
      assert.ok(Math.abs(1200 * Math.log2(detect(block).frequency / base)) < 1);
    }
  }
  const high = Float32Array.from({length:4096}, (_, i) => 0.5 * Math.sin(2 * Math.PI * 1760 * i / 48000));
  assert.equal(detect(high).frequency, undefined);
});

test('An actual correction settles on the dial promptly in both directions', () => {
  for (const step of [-25, -8, -4, 4, 8, 25]) {
    const detect = createDetector(48000, 4096);
    const track = createTracker(), read = tuner.createNoteReader();
    const block = new Float32Array(4096);
    let phase = 0;
    for (let i = 0; i < 40; i++) {
      block.copyWithin(0, 1920);
      for (let j = block.length - 1920; j < block.length; j++) {
        phase += 2 * Math.PI * hz(i < 25 ? 0 : step) / 48000;
        block[j] = 0.35 * Math.sin(phase) + 0.15 * Math.sin(2 * phase) + 0.05 * Math.sin(3 * phase);
      }
      const reading = read(track(detect(block).frequency, i * 40), 440, i * 40);
      const elapsed = (i - 24) * 40;
      if (elapsed >= 240) assert.ok(Math.abs(reading.cents - step) <= 1);
      if (elapsed >= 320) assert.equal(reading.cents, step);
    }
  }
});
