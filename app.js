'use strict';

const el = id => document.getElementById(id);
const prefsKey = 'webTuner.prefs';
const storageKey = 'webTuner.language';
const a4Key = 'webTuner.a4';
const PREFS_SCHEMA = 1;
const language = el('language');
const dialog = document.querySelector('dialog');
const mic = el('mic'), speaker = el('tone');

function readPrefs() {
  let savedLang = null;
  let savedA4 = 440;
  let hasSchemaPrefs = false;
  try {
    const raw = localStorage.getItem(prefsKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.schemaVersion === PREFS_SCHEMA) {
        hasSchemaPrefs = true;
        savedLang = matchLanguage(parsed.language);
        const num = Number(parsed.a4);
        if (Number.isInteger(num) && num >= 415 && num <= 466) savedA4 = num;
      }
    }
  } catch {}
  if (!hasSchemaPrefs) {
    try {
      savedLang = matchLanguage(localStorage.getItem(storageKey));
      const legacy = Number(localStorage.getItem(a4Key));
      if (Number.isInteger(legacy) && legacy >= 415 && legacy <= 466) savedA4 = legacy;
    } catch {}
  }
  return { language: savedLang, a4: savedA4 };
}

function writePrefs() {
  try {
    localStorage.setItem(prefsKey, JSON.stringify({
      schemaVersion: PREFS_SCHEMA,
      language: choice || null,
      a4: reference
    }));
  } catch {}
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  try {
    localStorage.setItem(a4Key, String(reference));
  } catch {}
}

function resetPrefs() {
  for (const key of [prefsKey, storageKey, a4Key]) {
    try { localStorage.removeItem(key); } catch {}
  }
}

const initialPrefs = readPrefs();
const launchQuery = new URLSearchParams(location.search);
let choice = matchLanguage(launchQuery.get('lang')) || initialPrefs.language;
const queryA4 = Number(launchQuery.get('a4'));
let reference = Number.isInteger(queryA4) && queryA4 >= 415 && queryA4 <= 466 ? queryA4 : initialPrefs.a4;
const HOLD_MS = 2000;
let t, session, tone, frequency, error, toastTimer, toastFadeTimer;
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

function showCrashBanner() {
  try { if (typeof stop === 'function') stop(); } catch {}
  const banner = el('crashBanner');
  if (!banner) return;
  if (t) {
    if (el('crashText')) el('crashText').textContent = t.crashText;
    if (el('crashReload')) el('crashReload').textContent = t.crashReload;
    if (el('crashReset')) el('crashReset').textContent = t.crashReset;
    if (el('crashDismiss')) el('crashDismiss').setAttribute('aria-label', t.close);
  }
  banner.hidden = false;
}
window.addEventListener('error', event => {
  if (event?.target && event.target !== window) return;
  if (!event?.error && !event?.message) return;
  showCrashBanner();
});
window.addEventListener('unhandledrejection', event => {
  if (event?.reason?.name === 'AbortError') return;
  showCrashBanner();
});
if (el('crashReload')) el('crashReload').onclick = () => location.reload();
if (el('crashReset')) el('crashReset').onclick = () => { resetPrefs(); location.reload(); };
if (el('crashDismiss')) el('crashDismiss').onclick = () => { el('crashBanner').hidden = true; };

function showToast(key) {
  const toast = el('toast');
  if (!toast || !t) return;
  clearTimeout(toastTimer);
  clearTimeout(toastFadeTimer);
  toast.dataset.toastKey = key;
  toast.textContent = t[key];
  toast.hidden = false;
  toast.getBoundingClientRect();
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    toastFadeTimer = setTimeout(() => {
      toast.hidden = true;
      delete toast.dataset.toastKey;
    }, 220);
  }, 1800);
}

function setRichText(node, text) {
  node.replaceChildren();
  const parts = String(text).split(/\*\*([^*]+)\*\*/g);
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    if (i % 2 === 1) {
      const strong = document.createElement('strong');
      strong.textContent = parts[i];
      node.append(strong);
    } else {
      node.append(document.createTextNode(parts[i]));
    }
  }
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code];
  document.documentElement.lang = code;
  updateInstallName(code);
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  const langTitle = `${t.language}: ${t.name}`;
  language.title = langTitle;
  if (language.parentElement) language.parentElement.title = langTitle;
  const calReadout = document.querySelector('.calibration > div');
  if (calReadout) calReadout.title = t.resetA4;
  for (const id of ['language','help','close']) el(id).setAttribute('aria-label',t[id]);
  if (el('crashDismiss')) el('crashDismiss').setAttribute('aria-label', t.close);
  for (const node of document.querySelectorAll('[data-text]')) {
    if (node.dataset.rich) setRichText(node, t[node.dataset.text]);
    else node.textContent = t[node.dataset.text];
  }
  const shareStatus = el('shareStatus');
  if (shareStatus?.dataset.statusKey) {
    shareStatus.textContent = shareStatus.dataset.statusKey === 'shareFailed'
      ? t.shareFailed + ' ' + currentShareUrl()
      : t[shareStatus.dataset.statusKey];
  }
  const toast = el('toast');
  if (toast && !toast.hidden && toast.dataset.toastKey) {
    toast.textContent = t[toast.dataset.toastKey];
  }
  if (el('moreApps')) el('moreApps').setAttribute('aria-label', t.moreAppsLabel);
  render();
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  writePrefs();
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
el('help').onclick = () => {
  const shareStatus = el('shareStatus');
  if (shareStatus) { delete shareStatus.dataset.statusKey; shareStatus.textContent = ''; }
  dialog.showModal();
};
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (dialog.open) return;
  const target = event.target;
  if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
  if (event.key === '?') {
    event.preventDefault();
    el('help').click();
  } else if (event.code === 'Space' || event.key === ' ') {
    if (target && /^(BUTTON|A)$/.test(target.tagName)) return;
    event.preventDefault();
    mic.click();
  } else if (event.key === '-' || event.key === '_') {
    event.preventDefault();
    calibrate(-1);
  } else if (event.key === '+' || event.key === '=') {
    event.preventDefault();
    calibrate(1);
  }
});

function currentShareUrl() {
  return 'https://peterkuo.github.io/tuner/' + (reference !== 440 ? '?a4=' + reference : '');
}

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const shareUrl = currentShareUrl();
    const shareStatus = el('shareStatus');
    const clearStatus = () => {
      if (!shareStatus) return;
      delete shareStatus.dataset.statusKey;
      shareStatus.textContent = '';
    };
    const showStatus = key => {
      if (!shareStatus) return;
      shareStatus.dataset.statusKey = key;
      shareStatus.textContent = key === 'shareFailed' ? t.shareFailed + ' ' + shareUrl : t[key];
    };
    clearStatus();
    if (navigator.share) {
      try {
        await navigator.share({ title: homeNames[document.documentElement.lang] || 'Tuner', url: shareUrl });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('shareCopied');
        return;
      }
    } catch {}
    showStatus('shareFailed');
  };
}

// Both the needle and ticks use the same circular scale, in cents.
const tall = matchMedia('(max-aspect-ratio: 13/20)');
function point(cents, radius) {
  if (tall.matches) {
    const angle = cents * Math.PI / 135;
    return [330 + Math.sin(angle) * (radius-66), 346 - Math.cos(angle) * (radius-66)];
  }
  const angle = cents * Math.PI / 187.5;
  return [330 + Math.sin(angle) * radius, 412 - Math.cos(angle) * radius];
}
function mark(type, attrs, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', type);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  node.textContent = text;
  el('scale').append(node);
}
function arc(radius, limit, color, width) {
  const r = tall.matches ? radius - 66 : radius;
  mark('path',{d:'M'+point(-limit,radius)+' A'+r+' '+r+' 0 0 1 '+point(limit,radius),
    fill:'none',stroke:color,'stroke-width':width,'stroke-linecap':'butt'});
}
function drawScale() {
  el('scale').replaceChildren();
  el('dial').setAttribute('viewBox',tall.matches ? '0 0 660 377' : '0 0 660 246');
  for (const item of document.querySelectorAll('.hub,.accidentals')) {
    item.setAttribute('transform', tall.matches ? 'translate(0,130)' : 'translate(0,0)');
  }
  arc(332,50,'currentColor',2);
  arc(347,3,'#5d966f',30);
  for (let c = -50; c <= 50; c++) {
    const major = c%10 === 0;
    const [x1,y1] = point(c,332);
    const [x2,y2] = point(c,major ? 362 : c%5===0 ? 354 : 344);
    mark('line',{x1,y1,x2,y2,stroke:'currentColor','stroke-width':major?3.5:c%5===0?2.5:1.5});
    if (major) {
      const [x,y] = point(c,383);
      mark('text',{x,y:y+7}, c > 0 ? '+'+c : String(c).replace('-','−'));
    }
  }
}
drawScale();
tall.addEventListener('change', () => {
  // Move the needle with its pivot, without animating between coordinate systems.
  drawScale();
  render(true);
});

function setText(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
function render(reposition = false) {
  const reading = session?.reading;
  const holding = Boolean(session?.holding && reading);
  const state = error ? 'error' : session ? (holding ? 'hold' : reading?.state || (session.stream ? 'listen' : 'pending'))
    : tone ? 'playing' : 'idle';
  const screen = el('screen');
  if (screen.dataset.state !== state) screen.dataset.state = state;
  setText(el('status'), t[error || state]);
  setText(el('hint'), t[tone ? 'volume' : 'visible']);
  setText(mic.querySelector('span'), t[session ? 'stop' : 'start']);
  mic.setAttribute('aria-pressed', Boolean(session));
  speaker.setAttribute('aria-pressed', Boolean(tone));
  speaker.title = t[tone ? 'stop' : 'play'];
  speaker.setAttribute('aria-label',speaker.title);
  setText(el('reference'), String(reference));
  el('minus').disabled = reference <= 415;
  el('plus').disabled = reference >= 466;
  const waiting = session && !reading;
  const {note, octave, cents} = reading || {note:'A',octave:4,cents:0};
  const label = waiting ? '–' : note+octave;
  if (el('note').textContent !== label) {
    // A different note has a new zero. Do not sweep through the green zone.
    reposition = true;
    el('note').textContent = label[0];
    if (!waiting) {
      if (note.length > 1) el('note').append(Object.assign(document.createElement('sup'), {textContent:'♯'}));
      el('note').append(Object.assign(document.createElement('sub'), {textContent:octave}));
    }
  }
  const shownFreq = holding ? session.lastFrequency : frequency;
  setText(el('frequency'),waiting ? '— Hz' : (shownFreq || reference).toFixed(1)+' Hz');
  setText(el('cents'),reading ? (cents > 0 ? '+' : '') + cents + ' ¢' : '');
  const [x,y] = point(cents,362);
  const pivot = tall.matches ? 346 : 216;
  const angle = Math.atan2(x-330,pivot-y);
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const needle = el('needle');
  if (reposition) needle.style.transition = 'none';
  needle.setAttribute('d',`M${330-2*dx} ${pivot-2*dy}L${x-dx} ${y-dy}L${x+dx} ${y+dy}L${330+2*dx} ${pivot+2*dy}Z`);
  if (reposition) {
    needle.getBoundingClientRect();
    needle.style.transition = '';
  }
}

function setReference(value) {
  const next = Math.min(466, Math.max(415, value));
  if (next === reference) return;
  reference = next;
  writePrefs();
  if (tone) tone.osc.frequency.value = reference;
  if (session) {
    if (session.holding && session.lastFrequency) {
      session.lastReading = identify(session.lastFrequency, reference);
      session.reading = session.lastReading;
    } else {
      session.reading = session.readNote(frequency, reference, performance.now());
    }
  }
  render();
}
function calibrate(delta) {
  setReference(reference + delta);
}
function bindRepeat(button, delta) {
  let delayTimer, repeatTimer, pointerUsed = false;
  const clearRepeat = () => {
    clearTimeout(delayTimer);
    clearInterval(repeatTimer);
    delayTimer = repeatTimer = undefined;
  };
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || button.disabled) return;
    pointerUsed = true;
    calibrate(delta);
    clearRepeat();
    delayTimer = setTimeout(() => {
      repeatTimer = setInterval(() => {
        if (button.disabled) return clearRepeat();
        calibrate(delta);
      }, 75);
    }, 400);
  });
  for (const name of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture', 'blur']) {
    button.addEventListener(name, clearRepeat);
  }
  button.addEventListener('click', () => {
    if (pointerUsed) { pointerUsed = false; return; }
    calibrate(delta);
  });
}
bindRepeat(el('minus'), -1);
bindRepeat(el('plus'), 1);
const calReadout = document.querySelector('.calibration > div');
if (calReadout) calReadout.addEventListener('dblclick', () => setReference(440));

const AudioEngine = window.AudioContext || window.webkitAudioContext;
function closeAudio(ctx) {
  if (ctx && ctx.state !== 'closed') ctx.close().catch(()=>{});
}
function stop(reason) {
  const active = session;
  session = undefined;
  frequency = undefined;
  error = reason;
  if (active) {
    clearInterval(active.timer);
    active.stream?.getTracks().forEach(track => track.stop());
    closeAudio(active.ctx);
  }
  if (tone) {
    clearTimeout(tone.timer);
    closeAudio(tone.ctx);
    tone = undefined;
  }
  for (const bar of el('signal').children) bar.classList.remove('on');
  render();
}

mic.onclick = async () => {
  if (session) return stop();
  stop();
  if (!navigator.mediaDevices?.getUserMedia || !AudioEngine) return stop('unavailable');
  const active = session = {readNote: createNoteReader()};
  render();
  try {
    const ctx = active.ctx = new AudioEngine();
    // Resume inside the tap, before the permission prompt. A late grant must
    // never reopen the mic after cancellation or after leaving the page.
    ctx.resume().catch(() => { if (active === session) stop('failed'); });
    const stream = await navigator.mediaDevices.getUserMedia({audio:{
      echoCancellation:false, noiseSuppression:false, autoGainControl:false, channelCount:1
    }});
    if (session !== active) return stream.getTracks().forEach(track=>track.stop());
    active.stream = stream;
    const track = stream.getAudioTracks()[0];
    if (track) track.onended = () => { if (session === active) stop('failed'); };
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2 ** Math.ceil(Math.log2(ctx.sampleRate * 0.08));
    const samples = new Float32Array(analyser.fftSize);
    const input = active.input = ctx.createMediaStreamSource(stream);
    input.connect(analyser);
    const detect = createDetector(ctx.sampleRate, samples.length);
    const update = createTracker();
    render();
    active.timer = setInterval(() => {
      if (active !== session) return;
      analyser.getFloatTimeDomainData(samples);
      const result = detect(samples);
      const level = Math.max(0,Math.ceil(Math.log2(result.rms / 0.003)));
      Array.from(el('signal').children).forEach((bar,i) => bar.classList.toggle('on',i < level));
      const time = performance.now();
      frequency = update(result.frequency, time);
      const reading = active.readNote(frequency, reference, time);
      if (reading) {
        // Show corrections immediately. Limit changes to the last Hz digit
        // while the needle is steady, including the final update after settling.
        const wasHolding = active.holding;
        active.holding = false;
        active.holdUntil = 0;
        active.lastReading = reading;
        active.lastFrequency = frequency;
        const value = frequency?.toFixed(1);
        if (wasHolding || reading.midi !== active.reading?.midi || reading.cents !== active.reading?.cents ||
            (value !== active.shownHz && time - active.shownAt >= 160)) {
          active.shownAt = time;
          active.shownHz = value;
          active.reading = reading;
          render();
        }
      } else if (active.lastReading) {
        if (!active.holding) {
          active.holding = true;
          active.holdUntil = time + HOLD_MS;
          active.reading = active.lastReading;
          render();
        } else if (time >= active.holdUntil) {
          active.holding = false;
          active.holdUntil = 0;
          active.lastReading = null;
          active.lastFrequency = undefined;
          active.reading = null;
          active.shownHz = undefined;
          render();
        }
      } else if (active.reading) {
        active.reading = null;
        active.shownHz = undefined;
        render();
      }
    }, 40);
  } catch (err) {
    if (active === session) stop(err.name === 'NotAllowedError' ? 'denied' : 'failed');
  }
};

speaker.onclick = async () => {
  if (tone) return stop();
  stop();
  if (!AudioEngine) return stop('audioError');
  const active = tone = {};
  try {
    const ctx = active.ctx = new AudioEngine();
    const osc = active.osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = reference;
    osc.connect(gain).connect(ctx.destination);
    gain.gain.setValueAtTime(0,ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.24,ctx.currentTime+0.04);
    gain.gain.setValueAtTime(0.24,ctx.currentTime+4.85);
    gain.gain.linearRampToValueAtTime(0,ctx.currentTime+5);
    osc.start();
    active.timer = setTimeout(() => { if (tone===active) stop(); },5050);
    render();
    await ctx.resume();
  } catch {
    if (tone === active) stop('audioError');
  }
};
document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop(); });
window.addEventListener('pagehide',()=>stop());
translate();
