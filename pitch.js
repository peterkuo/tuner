'use strict';

// Compare a fixed block with delayed copies. A normalized squared difference
// near zero means one period fits. Keep the full lag resolution for high notes.
function createDetector(rate, size) {
  const shortest = Math.floor(rate / 1400);
  const longest = Math.ceil(rate / 30);
  const count = size - longest - 1;
  const stride = Math.max(1, Math.floor(rate / 12000));
  const score = new Float64Array(longest + 2);
  const samples = new Float32Array(size);
  return input => {
    // Reject constant offsets before estimating level and periodicity.
    let sum = 0;
    for (let i = 0; i < size; i++) sum += input[i];
    const mean = sum / size;
    for (let i = 0; i < size; i++) samples[i] = input[i] - mean;
    let power = 0;
    for (let i = 0; i < count; i += stride) power += samples[i] ** 2;
    const rms = Math.sqrt(power * stride / count);
    if (rms < 0.003) return { rms };

    let best = 0;
    for (let lag = shortest - 1; lag <= longest + 1; lag++) {
      let diff = 0, delayed = 0;
      for (let i = 0; i < count; i += stride) {
        const y = samples[i + lag];
        diff += (samples[i] - y) ** 2;
        delayed += y * y;
      }
      score[lag] = diff / (power + delayed);
      const k = lag - 1;
      if (k < shortest || score[k] >= score[k - 1] || score[k] > score[lag]) continue;
      if (!best || score[k] < score[best]) best = k;
      if (score[k] < 0.075) break;
    }
    if (!best || score[best] > 0.18) return { rms };
    const a = score[best - 1], b = score[best], c = score[best + 1];
    const offset = (a - c) / (2 * (a + c - 2 * b));
    const frequency = rate / (best + offset);
    return frequency >= 30 && frequency <= 1400 ? { frequency, rms } : { rms };
  };
}

function createTracker() {
  const recent = [];
  let pitch, last = -Infinity;
  return (frequency, time) => {
    if (time - last > 420) {
      recent.length = 0;
      pitch = undefined;
    }
    if (!frequency) return pitch;
    last = time;
    recent.push(frequency);
    if (recent.length > 3) recent.shift();
    if (recent.length < 3) return;
    const median = [...recent].sort((a, b) => a - b)[1];
    // Work in cents so bass and treble respond equally. Once the median
    // confirms a clear note change, don't sweep through intermediate notes.
    const delta = pitch ? 1200 * Math.log2(median / pitch) : Infinity;
    if (Math.abs(delta) >= 42) {
      pitch = median;
    } else {
      // Resist wobble, but follow a large correction or three agreeing samples.
      const steady = recent.every(hz => Math.abs(1200 * Math.log2(hz / median)) < 0.75);
      const gain = Math.abs(delta) >= 10 ? 0.70 : steady ? 0.56 : 0.15;
      pitch *= 2 ** (delta * gain / 1200);
    }
    return pitch;
  };
}

function identify(frequency, reference) {
  const semitones = 69 + 12 * Math.log2(frequency / reference);
  const midi = Math.round(semitones);
  const cents = Math.round((semitones - midi) * 100);
  return {
    midi,
    note: ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][midi % 12],
    octave: Math.floor(midi / 12) - 1,
    cents,
    state: cents < -3 ? 'low' : cents > 3 ? 'high' : 'tuned'
  };
}

// At the midpoint between notes a tiny fluctuation can move the needle
// across the entire scale. Confirm a near-edge crossing before switching.
function createNoteReader() {
  let current, calibration, crossedAt;
  return (frequency, reference, time) => {
    const next = frequency ? identify(frequency, reference) : null;
    if (next && current && calibration === reference &&
        Math.abs(next.midi - current.midi) === 1) {
      const direction = next.midi - current.midi;
      if (direction * next.cents <= -47) {
        crossedAt ??= time;
        if (time - crossedAt < 160) {
          return { ...current, cents: direction * 50, state: direction > 0 ? 'high' : 'low' };
        }
      }
    }
    crossedAt = undefined;
    calibration = reference;
    current = next;
    return next;
  };
}

if (typeof module !== 'undefined') module.exports = { createDetector, createTracker, identify, createNoteReader };
