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
