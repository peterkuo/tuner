'use strict';

// Find the period of the latest sound. Compare the same 48 ms of recent
// samples against earlier copies, leaving room for the lowest note.
function createDetector(rate, size) {
  const shortest = Math.floor(rate / 2400); // Also catch pitches just above the display range.
  const longest = Math.ceil(rate / 30);
  const start = Math.max(longest + 1, size - Math.round(rate * 0.048));
  const stride = Math.max(1, Math.floor(rate / 12000));
  const width = Math.max(1, Math.round(rate / 6500));
  const score = new Float64Array(longest + 2);
  const samples = new Float32Array(size);
  return input => {
    // Remove DC and reduce high-frequency noise before subsampling.
    let sum = 0;
    for (let i = 0; i < size; i++) sum += input[i];
    const mean = sum / size;
    let windowSum = 0;
    for (let i = 0; i < size; i++) {
      windowSum += input[i];
      if (i >= width) windowSum -= input[i - width];
      samples[i] = windowSum / Math.min(i + 1, width) - mean;
    }
    let power = 0;
    for (let i = start; i < size; i += stride) power += samples[i] ** 2;
    const rms = Math.sqrt(power * stride / (size - start));
    if (rms < 0.003) return { rms };

    let best = 0, loss = 0.19, limit = longest + 1;
    for (let lag = shortest - 1; lag <= limit; lag++) {
      let diff = 0, delayed = 0;
      for (let i = start; i < size; i += stride) {
        const y = samples[i - lag];
        diff += (samples[i] - y) ** 2;
        delayed += y * y;
      }
      score[lag] = diff / (power + delayed);
      const k = lag - 1;
      if (k < shortest || score[k] >= score[k - 1] || score[k] > score[lag]) continue;
      // Compare interpolated minima. A strong overtone may fit first, but a
      // longer period must fit substantially better to justify an octave jump.
      const a = score[k - 1], b = score[k], c = score[k + 1];
      const offset = (a - c) / (2 * (a + c - 2 * b));
      const error = b - 0.25 * (a - c) * offset;
      if (error >= loss) continue;
      best = k + offset;
      loss = error * 0.72 - 0.009;
      if (loss <= 0) break;
      // Allow for a slightly sharp third harmonic.
      limit = Math.min(limit, Math.ceil(3.2 * k));
    }
    if (!best) return { rms };
    const frequency = rate / best;
    return frequency >= 30 && frequency <= 1400 ? { frequency, rms } : { rms };
  };
}

function createTracker() {
  const recent = [];
  let pitch, lastSample = -Infinity, lastGood = -Infinity;
  return (frequency, time) => {
    if (time - lastSample > 100) recent.length = 0;
    if (time - lastGood > 420) pitch = undefined;
    if (!frequency) return pitch;
    lastSample = time;
    recent.push(frequency);
    if (recent.length > 3) recent.shift();
    if (recent.length < 3) return pitch;
    const median = [...recent].sort((a, b) => a - b)[1];
    const delta = pitch ? 1200 * Math.log2(median / pitch) : Infinity;
    if (Math.abs(delta) >= 42) {
      // Attack noise and fading overtones can give unrelated estimates.
      // Confirm a new pitch with consecutive, closely spaced observations.
      const start = pitch ? 1 : 0;
      for (let i = start; i < 3; i++) {
        if (Math.abs(1200 * Math.log2(recent[i] / median)) > 35) return pitch;
      }
      pitch = median;
    } else {
      // Resist wobble, but follow a large correction or three agreeing samples.
      const steady = recent.every(hz => Math.abs(1200 * Math.log2(hz / median)) < 0.75);
      const gain = Math.abs(delta) >= 10 ? 0.70 : steady ? 0.56 : 0.15;
      pitch *= 2 ** (delta * gain / 1200);
    }
    lastGood = time;
    return pitch;
  };
}

function exactCents(frequency, reference) {
  return 6900 + 1200 * Math.log2(frequency / reference);
}

function identify(frequency, reference) {
  const exact = exactCents(frequency, reference);
  const midi = Math.round(exact / 100);
  const cents = Math.round(exact - midi * 100);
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
  let current, calibration, crossedAt, pendingAt;
  return (frequency, reference, time) => {
    const next = frequency ? identify(frequency, reference) : null;
    if (next && current && calibration === reference) {
      const direction = next.midi - current.midi;
      if (Math.abs(direction) === 1 && direction * next.cents <= -47) {
        pendingAt = undefined;
        crossedAt ??= time;
        if (time - crossedAt < 160) {
          return { ...current, cents: direction * 50, state: direction > 0 ? 'high' : 'low' };
        }
      } else {
        crossedAt = undefined;
      }
      // Keep the pointer, integer cents and tuning lights together at a
      // rounding boundary. A real change always gets through after 120 ms.
      const step = Math.abs(next.cents - current.cents);
      if (!direction && (step === 1 || (step === 2 && next.state !== current.state))) {
        // Only wait within 0.3 cent of the rounding threshold.
        const distance = Math.abs(exactCents(frequency, reference) - (current.midi * 100 + current.cents));
        pendingAt ??= time;
        if (time - pendingAt < 120 && distance < step - 0.2) return current;
      }
    }
    crossedAt = pendingAt = undefined;
    calibration = reference;
    current = next;
    return next;
  };
}

if (typeof module !== 'undefined') module.exports = { createDetector, createTracker, identify, createNoteReader };
