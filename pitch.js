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
    // Follow a new note immediately while damping small fluctuations.
    pitch = !pitch || Math.abs(Math.log2(median / pitch)) > 0.035
      ? median : pitch + 0.38 * (median - pitch);
    return pitch;
  };
}

function identify(frequency, reference) {
  const semitones = 69 + 12 * Math.log2(frequency / reference);
  const midi = Math.round(semitones);
  const cents = Math.round((semitones - midi) * 100);
  return {
    note: ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][midi % 12],
    octave: Math.floor(midi / 12) - 1,
    cents,
    state: cents < -3 ? 'low' : cents > 3 ? 'high' : 'tuned'
  };
}

if (typeof module !== 'undefined') module.exports = { createDetector, createTracker, identify };
