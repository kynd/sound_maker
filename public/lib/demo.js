// Demo scaffolding: audio graph helpers, scheduler, controls, and drawing.
// Every demo is one call to demo({...}). See documentation.md for the options.
import * as D from './dsp.js';
export * from './dsp.js';

export const INK = '#343434', MUTED = '#777777', FAINT = '#b9b9b9', LINE = '#e8e8e8', BLUE = 'rgb(49,113,222)', RED = '#d9583b';
export const blue = (a) => `rgba(49,113,222,${a})`, ink = (a) => `rgba(52,52,52,${a})`, red = (a) => `rgba(217,88,59,${a})`;
const ROOT = new URL('../', import.meta.url).href;

export const SAMPLES = {
  guitar: 'Guitar phrase', piano: 'Piano chord', voice: 'Synthetic voice', epiano: 'Electric piano loop', strings: 'String ensemble',
  bowed: 'Bowed metal', gong: 'Tam-tam', glass: 'Glass', breath: 'Breath in a tube', drops: 'Water drops', gravel: 'Gravel', vinyl: 'Vinyl noise', drums: 'Drum loop',
};

/* ── Audio helpers, passed to demos as `a` ────────────────────────────── */
class Audio {
  constructor() {
    const c = this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.sr = c.sampleRate; this.cache = new Map(); this.rev = new WeakMap(); this.marks = []; this.clocks = new Set(); this.live = new Set();
    // Soft ceiling: linear up to 0.6, then bends towards 1
    const shape = c.createWaveShaper(), n = 4097, cv = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 8, m = Math.abs(x); cv[i] = Math.sign(x) * (m < 0.6 ? m : 0.6 + 0.38 * Math.tanh((m - 0.6) / 0.38)); }
    shape.curve = cv; this.pre = c.createGain(); this.pre.gain.value = 1 / 8;
    this.volume = c.createGain(); this.analyser = c.createAnalyser(); this.analyser.fftSize = 4096; this.analyser.smoothingTimeConstant = 0;
    this.analyser.minDecibels = -100; this.analyser.maxDecibels = -20;
    this.pre.connect(shape).connect(this.analyser); shape.connect(this.volume).connect(c.destination); this.final = shape;
  }
  get now() { return this.ctx.currentTime; }
  begin() { this.out = this.ctx.createGain(); this.out.gain.setValueAtTime(0, this.now); this.out.gain.linearRampToValueAtTime(1, this.now + 0.03); this.out.connect(this.pre); this.marks = []; this.t0 = this.now; }
  end() {
    const o = this.out, live = [...this.live]; this.clocks.clear(); this.live.clear();
    o.gain.cancelScheduledValues(this.now); o.gain.setTargetAtTime(0, this.now, 0.02);
    setTimeout(() => { o.disconnect(); for (const s of live) { try { s.port ? s.port.postMessage('end') : s.stop(); } catch {} s.disconnect(); } }, 140);
  }
  to(node, dest = this.out) { if (dest) node.connect(dest); return node; } // dest null: leave unconnected
  gain(v = 1, dest) { const g = this.ctx.createGain(); g.gain.value = v; return this.to(g, dest); }
  pan(v = 0, dest) { const g = this.ctx.createStereoPanner(); g.pan.value = v; return this.to(g, dest); }
  limit(db = -14, dest) { const g = this.ctx.createDynamicsCompressor(); g.threshold.value = db; g.ratio.value = 14; g.knee.value = 8; g.attack.value = 0.002; g.release.value = 0.12; return this.to(g, dest); }
  filter(type, f, q = 0.7, dest) { const g = this.ctx.createBiquadFilter(); g.type = type; g.frequency.value = f; g.Q.value = q; return this.to(g, dest); }
  delay(t, dest, max = 4) { const g = this.ctx.createDelay(max); g.delayTime.value = t; return this.to(g, dest); }
  shaper(fn, dest) { const g = this.ctx.createWaveShaper(), n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = fn(i / (n - 1) * 2 - 1); g.curve = c; g.oversample = '4x'; return this.to(g, dest); }
  osc(type, f, dest, t) { const o = this.ctx.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; this.to(o, dest); o.start(t); return this.keep(o); }
  keep(s) { this.live.add(s); s.onended = () => { this.live.delete(s); s.disconnect(); }; return s; }
  set(param, v, tc = 0.03) { param.setTargetAtTime(v, this.now, tc); }
  buffer(data) { const chans = Array.isArray(data) ? data : [data]; const b = this.ctx.createBuffer(chans.length, chans[0].length, this.sr); chans.forEach((x, i) => b.copyToChannel(x, i)); return b; }
  // Cached instrument tone: a.tone('pluck', 220, {damp: .3})
  tone(name, ...args) { const k = name + JSON.stringify(args); if (!this.cache.has(k)) { if (this.cache.size > 400) this.cache.delete(this.cache.keys().next().value); this.cache.set(k, this.buffer(D[name](this.sr, ...args))); } return this.cache.get(k); }
  noiseBuffer(color = 'white', secs = 4) {
    const k = 'noise' + color + secs; if (this.cache.has(k)) return this.cache.get(k);
    const x = new Float32Array(secs * this.sr); let b = 0, p = [0, 0, 0];
    for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1;
      if (color === 'white') x[i] = w * 0.5;
      else if (color === 'brown') { b = (b + 0.02 * w) / 1.02; x[i] = b * 3; }
      else { p[0] = 0.99765 * p[0] + w * 0.099; p[1] = 0.963 * p[1] + w * 0.2965; p[2] = 0.57 * p[2] + w * 1.0527; x[i] = (p[0] + p[1] + p[2] + w * 0.1848) * 0.12; } }
    const B = this.buffer(x); this.cache.set(k, B); return B;
  }
  noise(color, dest) { return this.play(this.noiseBuffer(color), { loop: true, dest, attack: 0 }); }
  reversed(b) { if (!this.rev.has(b)) { const r = this.ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) r.copyToChannel(b.getChannelData(c).slice().reverse(), c); this.rev.set(b, r); } return this.rev.get(b); }
  // Play a buffer or a slice of it. `offset` is always measured in the forward buffer; `dur` is heard time.
  play(b, { t = this.now, offset = 0, dur, rate = 1, gain = 1, pan, dest = this.out, loop = false, loopStart, loopEnd, attack = 0.003, release = 0.01, reverse = false } = {}) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); t = Math.max(t, this.now);
    s.buffer = reverse ? this.reversed(b) : b; s.playbackRate.value = rate; s.loop = loop;
    if (loopStart != null) { s.loopStart = loopStart; s.loopEnd = loopEnd; }
    const natural = (b.duration - offset) / rate, d = loop ? dur : Math.min(dur ?? natural, natural);
    const at = reverse ? Math.max(0, b.duration - offset - (d ?? 0) * rate) : offset;
    if (attack) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); } else g.gain.setValueAtTime(gain, t);
    if (d != null) { const r = Math.min(release, d / 2); g.gain.setValueAtTime(gain, Math.max(t + attack, t + d - r)); g.gain.linearRampToValueAtTime(0, Math.max(t + attack, t + d - r) + r); }
    s.connect(g); if (pan != null) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(dest); } else g.connect(dest);
    s.start(t, at); if (d != null) s.stop(t + d + 0.03);
    this.keep(s); s.gain = g.gain; return s;
  }
  // Shaped sine/triangle/... tone
  blip(f, { t = this.now, dur = 0.2, gain = 0.3, attack = 0.005, type = 'sine', dest = this.out, pan, to } = {}) {
    const g = this.ctx.createGain(); g.connect(pan != null ? this.pan(pan, dest) : dest);
    const o = this.osc(type, f, g, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(1e-4, t + Math.max(attack + 0.002, dur)); o.stop(t + dur + 0.02); return o;
  }
  // Convolution reverb with a synthetic decaying noise response
  reverb(secs = 2, { bright = 0.5, dest = this.out, wet = 1 } = {}) {
    const n = Math.floor(secs * this.sr), ch = [0, 1].map(() => { const x = new Float32Array(n); let lp = 0, e = 0; for (let i = 0; i < n; i++) { const u = i / n, c = D.lerp(bright, bright * 0.12, u); lp += ((Math.random() * 2 - 1) - lp) * c; x[i] = lp * Math.exp(-6.9 * u); e += x[i] ** 2; } const k = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) x[i] *= k; return x; });
    const c = this.ctx.createConvolver(); c.normalize = false; c.buffer = this.buffer(ch); const g = this.gain(wet, dest); c.connect(g); c.wet = g.gain; return c;
  }
  // AudioWorklet node. node.p({..}) sets params, node.view holds the latest data from the processor.
  node(name, params = {}, dest, inputs = 1) {
    const w = new AudioWorkletNode(this.ctx, name, { numberOfInputs: inputs, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: params });
    w.view = {}; w.port.onmessage = (e) => { w.view = e.data; }; w.p = (o) => w.port.postMessage(o); this.live.add(w); return this.to(w, dest);
  }
  // clock(fn): fn(time, i) schedules sound at `time` and returns seconds until the next call (null ends it)
  clock(fn, start = 0.05) { const c = { fn, next: this.now + start, i: 0 }; this.clocks.add(c); return c; }
  pump() { for (const c of [...this.clocks]) { if (c.next < this.now - 0.4) c.next = this.now; let guard = 0; while (this.clocks.has(c) && c.next < this.now + 0.14 && guard++ < 400) { const d = c.fn(c.next, c.i++); if (d == null) { this.clocks.delete(c); break; } c.next += Math.max(d, 0.0005); } } }
  mark(t, data = {}) { this.marks.push({ t, ...data }); if (this.marks.length > 4000) this.marks.splice(0, 1000); }
}

/* ── Your own recording, kept in this browser only ────────────────────── */
const db = () => new Promise((ok, no) => { const r = indexedDB.open('sound-maker', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const dbPut = async (v, key = 'mine') => { const d = await db(); return new Promise((ok, no) => { const x = d.transaction('s', 'readwrite'); x.objectStore('s').put(v, key); x.oncomplete = ok; x.onerror = () => no(x.error); }); };
const dbGet = async (key = 'mine') => { const d = await db(); return new Promise((ok) => { const r = d.transaction('s').objectStore('s').get(key); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); };

// 24-bit stereo WAV from [{L, R}, ...], with short fades so a cut in the middle of a sound does not click
function wav(parts, sr) {
  const n = parts.reduce((s, q) => s + q.L.length, 0), b = new DataView(new ArrayBuffer(44 + n * 6)), str = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))), f1 = Math.min(n / 2, sr * 0.004), f2 = Math.min(n / 2, sr * 0.015);
  str(0, 'RIFF'); b.setUint32(4, 36 + n * 6, true); str(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 6, true); b.setUint16(32, 6, true); b.setUint16(34, 24, true); str(36, 'data'); b.setUint32(40, n * 6, true);
  let i = 0, o = 44; for (const { L, R } of parts) for (let j = 0; j < L.length; j++, i++) { const g = Math.min(1, i / f1, (n - 1 - i) / f2); for (const x of [L[j], R[j]]) { const q = Math.round(D.clamp(x * g, -1, 1) * 8388607); b.setInt16(o, q & 0xffff, true); b.setInt8(o + 2, q >> 16); o += 3; } }
  return { blob: new Blob([b.buffer], { type: 'audio/wav' }), secs: n / sr };
}

/* ── Demo ─────────────────────────────────────────────────────────────── */
export function demo(spec) {
  const embedded = new URLSearchParams(location.search).has('embedded');
  document.documentElement.classList.toggle('embedded', embedded);
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; parent?.append(e); return e; };
  const root = document.getElementById('demo'), canvas = el('canvas', 'stage', root), bar = el('div', 'bar', root);
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', spec.alt ?? document.title + ' visualization');
  const g = canvas.getContext('2d');
  const p = {}, ctl = {}; let a = null, playing = false, busy = false, stopFn = null, raf = 0, timer = 0;
  const controls = { ...(spec.sample ? { sample: { sec: spec.presets && 'Sound', label: 'Sound', options: { ...SAMPLES }, value: spec.sample } } : {}), ...spec.controls };
  const v = { p, w: 960, h: 440, playing: false, t: 0, px: 0.5, py: 0.5 };

  // Controls
  const ICON = { play: '<svg viewBox="0 0 10 12" width="13" height="13" fill="currentColor"><path d="M1 0l9 6-9 6z"/></svg>', stop: '<svg viewBox="0 0 10 12" width="13" height="13" fill="currentColor"><path d="M0 0h3.5v12H0zM6.5 0H10v12H6.5z"/></svg>' };
  const playBtn = el('button', 'play', bar); playBtn.innerHTML = ICON.play; playBtn.setAttribute('aria-label', 'Play');
  const panel = el('div', 'panel', bar);
  const fmt = (c, x) => { if (c.fmt) return c.fmt(x); const s = Math.abs(x) >= 100 ? Math.round(x) : Math.abs(x) >= 10 ? x.toFixed(c.step >= 1 ? 0 : 1) : x.toFixed(c.step >= 1 ? 0 : c.step >= 0.1 ? 1 : 2); return s + (c.unit ? ' ' + c.unit : ''); };
  const main = panel; let into = main;
  if (spec.presets) {
    const row = el('div', 'presets', main); el('span', 'sec-name', row, 'Presets');
    for (const name of Object.keys(spec.presets)) { const b = el('button', 'ctl-btn chip', row, name); b.dataset.preset = name; b.classList.toggle('on', !Object.keys(spec.presets[name]).length); b.onclick = () => preset(name); }
    const sh = el('button', 'ctl-btn chip shuffle', row, 'Shuffle'); sh.title = 'Random settings'; sh.onclick = shuffle;
  }
  for (const [k, c] of Object.entries(controls)) {
    if (c.sec) { const s = el('div', 'sec', main); el('span', 'sec-name', s, c.sec); into = el('div', 'panel', s); }
    build(k, c, into);
  }
  function build(k, c, panel) {
    if (c.button) { const b = el('button', 'ctl-btn', panel, c.label); b.onclick = async () => { if (!playing) await start(); if (playing) spec.press?.(k, a, p); draw(); }; ctl[k] = { set() {}, press: () => b.click() }; return; }
    p[k] = c.value;
    if (c.options) {
      const opts = Array.isArray(c.options) ? Object.fromEntries(c.options.map((o) => [o, o[0].toUpperCase() + o.slice(1)])) : c.options;
      const w = el('label', 'ctl sel', panel); el('span', 'name', w, c.label); const s = el('select', '', w);
      for (const [val, name] of Object.entries(opts)) { const o = el('option', '', s, name); o.value = val; }
      s.value = c.value; s.onchange = () => set(k, s.value); ctl[k] = { set: (x) => { s.value = x; }, el: s, options: Object.keys(opts) };
    } else if ('toggle' in c) {
      const b = el('button', 'ctl-btn tog', panel, c.label); const show = () => { b.classList.toggle('on', p[k]); b.setAttribute('aria-pressed', p[k]); }; show();
      b.onclick = () => set(k, !p[k]); ctl[k] = { set: show, toggle: true };
    } else {
      c.step ??= (c.max - c.min) / 200;
      const w = el('label', 'ctl', panel), top = el('span', 'name', w, c.label), val = el('output', '', top), r = el('input', '', w); r.type = 'range';
      const toR = (x) => c.log ? Math.log(x / c.min) / Math.log(c.max / c.min) : (x - c.min) / (c.max - c.min);
      const fromR = (u) => { const x = c.log ? c.min * (c.max / c.min) ** u : c.min + u * (c.max - c.min); return c.log && !(c.step >= 1 && c.max < 100) ? x : Math.round(x / c.step) * c.step; };
      r.min = 0; r.max = 1; r.step = 'any'; const show = (x) => { val.textContent = fmt(c, x); r.value = toR(x); r.style.setProperty('--u', toR(x)); r.setAttribute('aria-valuetext', val.textContent); }; show(c.value);
      r.oninput = () => set(k, D.clamp(fromR(+r.value), c.min, c.max)); ctl[k] = { set: show, min: c.min, max: c.max };
    }
  }
  if (spec.sample) {
    const panel = ctl.sample.el.closest('.panel'), mic = el('button', 'ctl-btn', panel, 'Record mic'), file = el('input', '', panel); file.type = 'file'; file.accept = 'audio/*'; file.hidden = true;
    const open = el('button', 'ctl-btn', panel, 'Open file'); open.onclick = () => file.click(); file.onchange = () => file.files[0] && mine(file.files[0]);
    let mr = null; mic.onclick = async () => {
      if (mr) { mr.stop(); return; }
      if (playing) stop();
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        const parts = []; mr = new MediaRecorder(st); mr.ondataavailable = (e) => parts.push(e.data);
        mr.onstop = () => { st.getTracks().forEach((t) => t.stop()); const type = mr.mimeType; mr = null; mic.textContent = 'Record mic'; mic.classList.remove('rec'); mine(new Blob(parts, { type })); };
        mr.start(); mic.textContent = 'Stop mic'; mic.classList.add('rec'); const cur = mr; setTimeout(() => { if (mr === cur && mr) mr.stop(); }, 12000);
      } catch { say('The microphone is not available.'); }
    };
    addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) mine(f); });
    dbGet().then((b) => b && addMine()).catch(() => {}); dbGet('take').then((b) => b && addMine('take')).catch(() => {});
  }
  const addMine = (key = 'mine') => { const s = ctl.sample?.el; if (s && !s.querySelector(`[value=${key}]`)) { const o = el('option', '', s, key === 'mine' ? 'Your recording' : 'Your last take'); o.value = key; } };
  async function mine(blob) { const ab = await blob.arrayBuffer(); await dbPut(ab).catch(() => {}); mineData = ab; addMine(); a?.cache.delete('smp:mine'); try { await set('sample', 'mine'); if (!playing) await start(); } catch { say('This file could not be decoded.'); } }
  let mineData = null;
  const vol = el('label', 'ctl vol', bar); el('span', 'name', vol, 'Volume'); const vr = el('input', '', vol); vr.type = 'range'; vr.min = 0; vr.max = 1; vr.step = 'any';
  vr.value = +(localStorage.getItem('sm-volume') ?? 0.7); const applyVol = () => { vr.style.setProperty('--u', vr.value); if (a) a.set(a.volume.gain, vr.value ** 2 * 1.4); }; vr.oninput = () => { localStorage.setItem('sm-volume', vr.value); applyVol(); }; applyVol();
  const msg = el('div', 'msg', root); let msgT; function say(t) { msg.textContent = t; msg.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => msg.classList.remove('on'), 4000); }

  async function getSample(name) {
    const k = 'smp:' + name; if (a.cache.has(k)) return a.cache.get(k);
    let raw; if (name === 'mine' || name === 'take') raw = ((name === 'mine' && mineData) || await dbGet(name)).slice(0); else { const r = await fetch(`${ROOT}samples/${name}.mp3`); if (!r.ok) throw new Error('sample ' + name); raw = await r.arrayBuffer(); }
    let b = await a.ctx.decodeAudioData(raw);
    if (name === 'mine' || name === 'take') { // trim silence, keep at most 12 s, normalize
      const x = b.getChannelData(0); let i = 0, j = x.length - 1, m = 0; for (const s of x) m = Math.max(m, Math.abs(s)); while (i < j && Math.abs(x[i]) < m * 0.03) i++; while (j > i && Math.abs(x[j]) < m * 0.01) j--;
      j = Math.max(j, Math.min(x.length - 1, i + a.sr * 0.3)); b = a.buffer(D.fadeEdges(D.normalize(x.slice(i, Math.min(j, i + 12 * a.sr)), 0.9), a.sr)); }
    a.cache.set(k, b); return b;
  }

  // Apply many values at once; keys that are not controls go to spec.onPreset
  async function apply(vals, name) {
    const old = { ...p }, extra = {}; for (const [k, x] of Object.entries(vals)) if (k in p && ctl[k]) { p[k] = x; ctl[k].set(x); } else extra[k] = x;
    if (name || Object.keys(extra).length) spec.onPreset?.(extra, name, a, p);
    if (a && spec.sample && p.sample !== old.sample) { try { a.sample = await getSample(p.sample); } catch { p.sample = old.sample; ctl.sample.set(p.sample); say('This sound could not be loaded.'); } }
    root.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('on', b.dataset.preset === name));
    if (!playing) await start(); else if (name || (spec.restart ?? []).some((k) => p[k] !== old[k]) || (p.sample !== old.sample && spec.restartOnSample !== false)) { a.end(); stopFn?.(); launch(); } else spec.live?.(a, p, null);
    draw();
  }
  function preset(name) { const base = {}; for (const [k, c] of Object.entries(controls)) if (!c.button) base[k] = c.value; return apply({ ...base, ...spec.presets[name] }, name); }
  // Random values, kept away from the far ends. A control can narrow it with rnd: [min, max] or opt out with rnd: false
  function shuffle() {
    const o = {}; for (const [k, c] of Object.entries(controls)) { if (c.button || c.rnd === false) continue;
      if (c.options) { const q = Object.keys(Array.isArray(c.options) ? Object.fromEntries(c.options.map((x) => [x, x])) : c.options); o[k] = q[Math.floor(Math.random() * q.length)]; } else if ('toggle' in c) o[k] = Math.random() < 0.5;
      else { const [lo, hi] = c.rnd ?? [c.min, c.max], u = c.rnd ? Math.random() : 0.08 + Math.random() * 0.84, x = c.log ? lo * (hi / lo) ** u : lo + (hi - lo) * u; o[k] = c.step >= 1 ? Math.round(x) : x; } }
    spec.onShuffle?.(); return apply(o, null);
  }

  async function set(k, x) {
    root.querySelector('[data-preset].on')?.classList.remove('on'); p[k] = x; ctl[k]?.set(x);
    if (k === 'sample' && a) { try { a.sample = await getSample(x); } catch (e) { say('This sound could not be loaded.'); throw e; } }
    if (playing) { if ((spec.restart ?? []).includes(k) || (k === 'sample' && spec.restartOnSample !== false)) { a.end(); stopFn?.(); launch(); } else spec.live?.(a, p, k); }
    draw();
  }
  function launch() { a.begin(); stopFn = spec.start(a, p) ?? null; spec.live?.(a, p, null); }
  async function start(before) {
    if (playing || busy) return; busy = true;
    try {
      if (!a) { a = new Audio(); v.a = a; applyVol(); await a.ctx.audioWorklet.addModule(new URL('./worklets.js', import.meta.url)); a.samples = {}; a.tap = new AudioWorkletNode(a.ctx, 'tap', { channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [1] }); a.final.connect(a.tap).connect(a.ctx.destination); a.tap.port.onmessage = taped; }
      await a.ctx.resume();
      if (spec.sample) a.sample = await getSample(p.sample);
      for (const s of spec.samples ?? []) a.samples[s] = await getSample(s);
      parent !== window && parent.postMessage({ demoPlaying: true }, location.origin);
      playing = v.playing = true; if (typeof before === 'function') before(); launch();
      playBtn.innerHTML = ICON.stop; playBtn.setAttribute('aria-label', 'Pause'); playBtn.classList.add('on');
      timer = setInterval(() => a.pump(), 25); raf = requestAnimationFrame(loop);
    } catch (e) { console.error(e); say('The sound could not start.'); }
    busy = false;
  }
  function stop() { if (!playing) return; if (rec.on) setTimeout(endTake, 160); playing = v.playing = false; clearInterval(timer); cancelAnimationFrame(raf); stopFn?.(); a.end(); a.held = a.now; playBtn.innerHTML = ICON.play; playBtn.setAttribute('aria-label', 'Play'); playBtn.classList.remove('on'); draw(); }
  /* Recording the output: before the volume slider, as heard at full level */
  const rec = { on: false, parts: [], secs: 0 }, MAX = 600;
  const rb = el('div', 'recbar', root), rBtn = el('button', 'ctl-btn rec-btn', rb);
  const pick = (label, opts, key) => { const w = el('label', 'ctl sel', rb); el('span', 'name', w, label); const s = el('select', '', w); for (const [val, name] of Object.entries(opts)) { const o = el('option', '', s, name); o.value = val; } const old = localStorage.getItem(key); if (old in opts) s.value = old; s.addEventListener('change', () => localStorage.setItem(key, s.value)); return s; };
  const rFrom = pick('Record from', { top: 'The top', here: 'This point' }, 'sm-rec-from'), rLen = pick('Length', { 0: 'Until stopped', 5: '5 s', 10: '10 s', 30: '30 s', 60: '1 min', 120: '2 min', 300: '5 min', own: 'Other…' }, 'sm-rec-len');
  const ownW = el('label', 'ctl own', rb); el('span', 'name', ownW, 'Seconds'); const own = el('input', '', ownW); own.type = 'number'; own.min = 0.1; own.max = MAX; own.step = 0.1; own.value = localStorage.getItem('sm-rec-own') ?? 20; own.onchange = () => { own.value = D.clamp(+own.value || 20, 0.1, MAX); localStorage.setItem('sm-rec-own', own.value); };
  const showOwn = () => { ownW.hidden = rLen.value !== 'own'; }; rLen.addEventListener('change', showOwn); showOwn();
  const take = el('div', 'take', rb), clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; let url = null;
  const showRec = () => { rBtn.classList.toggle('rec', rec.on); rBtn.textContent = !rec.on ? 'Record output' : rec.max ? `Stop ${clock(rec.secs)} / ${clock(rec.max)}` : `Stop ${clock(rec.secs)}`; rFrom.disabled = rLen.disabled = own.disabled = rec.on; }; showRec();
  function beginTake() { rec.on = true; rec.parts = []; rec.secs = 0; const s = rLen.value === 'own' ? D.clamp(+own.value || 20, 0.1, MAX) : +rLen.value; rec.max = s; a.tap.port.postMessage({ go: Math.round((s || MAX) * a.sr) }); showRec(); }
  function endTake() { if (rec.on) a.tap.port.postMessage({ halt: true }); }
  function taped({ data }) {
    if (data.L.length) rec.parts.push(data); rec.secs += data.L.length / a.sr; if (!data.end) return showRec();
    rec.on = false; showRec(); if (!rec.parts.length) return; const w = wav(rec.parts, a.sr); rec.parts = []; take.replaceChildren(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(w.blob); rec.last = w;
    const au = el('audio', '', take); au.controls = true; au.src = url; au.onplay = () => stop(); const d = new Date(), z = (x) => String(x).padStart(2, '0');
    const save = el('a', 'ctl-btn', take, `Save WAV, ${w.secs.toFixed(1)} s`); save.href = url; save.download = `sound-maker-${location.pathname.split('/').filter(Boolean).pop()}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.wav`;
    const use = el('button', 'ctl-btn', take, 'Use as a sound'); use.title = 'Adds this take to the Sound menu of every page that has one'; use.onclick = async () => { try { await dbPut(await w.blob.arrayBuffer(), 'take'); a.cache.delete('smp:take'); addMine('take'); if (spec.sample) { au.pause(); await set('sample', 'take'); if (!playing) await start(); } else say('Saved as “Your last take” in the Sound menu of the sample pages.'); } catch { say('This take could not be stored.'); } };
  }
  rBtn.onclick = async () => {
    if (rec.on) return endTake(); if (busy) return; take.querySelector('audio')?.pause();
    if (rFrom.value === 'here' && playing) return beginTake();
    if (playing) { stop(); await new Promise((r) => setTimeout(r, 220)); } // let the old sound fade before the first sample
    await start(beginTake);
  };
  playBtn.onclick = () => playing ? stop() : start();
  addEventListener('message', (e) => { if (e.origin === location.origin && e.data === 'demo-stop') stop(); });
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !/BUTTON|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); playBtn.click(); } });

  // Drawing
  const STRIP = spec.strip === false ? 0 : 92, sg = document.createElement('canvas'), sgx = sg.getContext('2d', { willReadFrequently: true }); let fd, td;
  Object.assign(v, {
    g, INK, BLUE, RED,
    text(s, x, y, { size = 12, color = MUTED, align = 'left', weight = 400, mono = false } = {}) { g.font = `${weight} ${size}px ${mono ? "'Google Sans Code',monospace" : "'Sora','Noto Sans JP',sans-serif"}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); },
    // Caption built from differently colored parts
    legend(x, y, ...parts) { for (const [s, c] of parts) { v.text(s, x, y, { color: c }); x += g.measureText(s + ' ').width + 2; } },
    line(pts, { color = INK, width = 1.5, close = false, fill } = {}) { g.beginPath(); for (let i = 0; i < pts.length; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]); if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (width) { g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.stroke(); } },
    dot(x, y, r = 3, color = INK) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fillStyle = color; g.fill(); },
    ring(x, y, r, color = INK, width = 1.5) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.strokeStyle = color; g.lineWidth = width; g.stroke(); },
    rect(x, y, w, h, fill, stroke) { if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.strokeRect(x, y, w, h); } },
    // Array of -1..1 as a curve
    curve(d, x, y, w, h, o = {}) { const n = d.length, m = Math.min(n, Math.floor(w)), pts = []; for (let i = 0; i < m; i++) pts.push([x + i / (m - 1) * w, y + h / 2 - d[Math.floor(i / (m - 1) * (n - 1))] * h / 2 * (o.amp ?? 1)]); v.line(pts, o); },
    bars(d, x, y, w, h, color = INK, max = 1) { const bw = w / d.length; g.fillStyle = color; for (let i = 0; i < d.length; i++) { const b = D.clamp(d[i] / max) * h; g.fillRect(x + i * bw, y + h - b, Math.max(1, bw - 1), b); } },
    // Min/max outline of an AudioBuffer (or a gentle placeholder before loading)
    wave(b, x, y, w, h, color = ink(0.75), from = 0, to = 1) { const n = Math.floor(w); g.fillStyle = color; if (!b) { for (let i = 0; i < n; i += 3) { const u = i / n, e = (Math.sin(u * 40) * 0.3 + 0.5) * Math.exp(-((u * 4) % 1) * 2.2) * h * 0.4; g.fillRect(x + i, y + h / 2 - e, 1, e * 2 + 1); } return; }
      b._pk ??= {}; const key = n + ':' + from + ':' + to; let pk = b._pk[key]; if (!pk) { const d = b.getChannelData(0), s0 = from * d.length, st = (to - from) * d.length / n, inc = Math.max(1, Math.floor(st / 40)); pk = new Float32Array(n * 2); for (let i = 0; i < n; i++) { let lo = 0, hi = 0; for (let j = Math.floor(s0 + i * st); j < s0 + (i + 1) * st; j += inc) { const q = d[j] || 0; if (q < lo) lo = q; if (q > hi) hi = q; } pk[i * 2] = lo; pk[i * 2 + 1] = hi; } if (Object.keys(b._pk).length > 12) b._pk = {}; b._pk[key] = pk; }
      for (let i = 0; i < n; i++) g.fillRect(x + i, y + h / 2 - pk[i * 2 + 1] * h / 2, 1, Math.max(1, (pk[i * 2 + 1] - pk[i * 2]) * h / 2)); },
    // Marks from the last `secs` seconds, each with .age
    recent(secs) { if (!a) return []; const t = v.t; return a.marks.filter((m) => m.t <= t && t - m.t < secs).map((m) => ({ ...m, age: t - m.t })); },
    // Scrolling score. y: 0 (bottom) to 1 (top)
    score(secs, x, y, w, h, fn) { v.rect(x, y, w, h, null, LINE); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (const m of v.recent(secs + 6)) { const px = x + w - m.age / secs * w; fn(m, px, (q) => y + h - 8 - q * (h - 16), w / secs); } g.restore(); },
    timeData() { if (!a) return null; td ??= new Float32Array(4096); a.analyser.getFloatTimeDomainData(td); return td; },
    freqData() { if (!a) return null; fd ??= new Float32Array(2048); a.analyser.getFloatFrequencyData(fd); return fd; },
    level() { const d = v.timeData(); if (!d) return 0; let s = 0; for (const x of d) s += x * x; return Math.sqrt(s / d.length); },
    fx: (f, x, w, lo = 40, hi = 16000) => x + Math.log(f / lo) / Math.log(hi / lo) * w,
    spectrum(x, y, w, h, o = {}) { const { lo = 40, hi = 16000, color = INK, fill } = o; for (const f of [100, 1000, 10000]) if (f > lo && f < hi) { const q = v.fx(f, x, w, lo, hi); v.line([[q, y], [q, y + h]], { color: LINE, width: 1 }); v.text(f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz', q + 4, y + 10, { size: 10, color: FAINT }); }
      const d = v.freqData(); if (!d) return v.line([[x, y + h], [x + w, y + h]], { color: FAINT, width: 1 }); const pts = [], n = Math.floor(w); for (let i = 0; i < n; i++) { const f0 = lo * (hi / lo) ** (i / n) / a.sr * 4096, f1 = lo * (hi / lo) ** ((i + 1) / n) / a.sr * 4096; let m = -120; if (f1 - f0 < 1) { const k = Math.floor(f0), u = f0 - k; m = d[k] * (1 - u) + d[k + 1] * u; } else for (let k = Math.floor(f0); k < f1; k++) m = Math.max(m, d[k]); pts.push([x + i, y + h - D.clamp((m + 100) / 80) * h]); }
      if (fill) v.line([[x, y + h], ...pts, [x + w, y + h]], { width: 0, fill, close: true }); v.line(pts, { color, width: 1.2 }); },
  });
  function spectrogram(x, y, w, h) {
    const W = Math.floor(w), H = Math.floor(h); if (sg.width !== W || sg.height !== H) { sg.width = W; sg.height = H; sgx.fillStyle = '#fff'; sgx.fillRect(0, 0, W, H); }
    const d = playing && v.freqData();
    if (d) { sgx.drawImage(sg, -2, 0); const im = sgx.createImageData(2, H); for (let j = 0; j < H; j++) { const f0 = 50 * 300 ** (1 - (j + 1) / H) / a.sr * 4096, f1 = 50 * 300 ** (1 - j / H) / a.sr * 4096; let m = -120; for (let k = Math.floor(f0); k <= f1; k++) m = Math.max(m, d[k]); const u = D.clamp((m + 92) / 62) ** 1.4; for (let i = 0; i < 2; i++) { const q = (j * 2 + i) * 4; im.data[q] = 255 - u * 203; im.data[q + 1] = 255 - u * 203; im.data[q + 2] = 255 - u * 203; im.data[q + 3] = 255; } } sgx.putImageData(im, W - 2, 0); }
    g.drawImage(sg, x, y, w, h); v.rect(x, y, w, h, null, LINE);
  }
  function strip() {
    const y = v.H - STRIP + 6, h = STRIP - 20, w1 = Math.floor(v.w * 0.28), x2 = 20 + w1 + 14, w2 = v.w - x2 - 20;
    v.rect(20, y, w1, h, null, LINE); const d = v.timeData();
    if (d) { let s = 0; for (let i = 1; i < 2000; i++) if (d[i - 1] <= 0 && d[i] > 0) { s = i; break; } v.curve(d.subarray(s, s + 1400), 21, y, w1 - 2, h, { width: 1.2, amp: 1 }); } else v.line([[20, y + h / 2], [20 + w1, y + h / 2]], { color: FAINT, width: 1 });
    spectrogram(x2, y, w2, h); for (const [q, w] of [[21, 44], [x2 + 1, 158]]) v.rect(q, y + 1, w, 16, 'rgba(255,255,255,.8)'); v.text('Output', 26, y + 13, { size: 10, color: FAINT }); v.text('Spectrogram, 50 Hz–15 kHz', x2 + 6, y + 13, { size: 10, color: FAINT });
  }
  function draw() { v.t = playing ? a.now : a?.held ?? 0; v.time = a ? v.t - a.t0 : 0; g.setTransform(v.s, 0, 0, v.s, 0, 0); g.clearRect(0, 0, v.w, v.H); g.save(); spec.draw(v, p, a); g.restore(); if (STRIP) strip(); }
  function loop() { if (!playing) return; draw(); raf = requestAnimationFrame(loop); }
  function size() {
    const cw = canvas.clientWidth || 960; v.w = Math.max(520, Math.min(cw, 960)); const css = v.w / cw;
    v.H = embedded ? Math.round(D.clamp(v.w * 0.5, 400, 470)) : Math.max(400, Math.round((innerHeight - bar.offsetHeight) * css) - 1);
    v.h = v.H - STRIP; const cssH = v.H / css; canvas.style.height = cssH + 'px'; const r = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(cw * r); canvas.height = Math.round(cssH * r); v.s = r / css; draw();
    if (parent !== window) parent.postMessage({ demoHeight: Math.ceil(root.getBoundingClientRect().height) }, location.origin);
  }
  if (spec.pointer) {
    canvas.style.touchAction = 'none'; canvas.style.cursor = 'crosshair'; let down = false;
    const at = (e) => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * v.w, y = (e.clientY - r.top) / r.height * v.H; return [x, y]; };
    canvas.addEventListener('pointerdown', async (e) => { const [x, y] = at(e); if (y > v.h) return; down = true; canvas.setPointerCapture(e.pointerId); if (!playing) await start(); v.down = down; spec.pointer('down', x, y, a, v); draw(); });
    canvas.addEventListener('pointermove', (e) => { const [x, y] = at(e); if (a && (down || spec.hover)) { spec.pointer(down ? 'drag' : 'move', x, y, a, v); if (!playing) draw(); } });
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { if (!down) return; down = v.down = false; const [x, y] = at(e); if (a) spec.pointer('up', x, y, a, v); draw(); });
  }
  new ResizeObserver(size).observe(root); addEventListener('resize', size); queueMicrotask(size); document.fonts?.ready.then(draw);
  window.__demo = { rec, preset, shuffle, presets: Object.keys(spec.presets ?? {}), get a() { return a; }, p, ctl, controls, set, start, stop, get playing() { return playing; }, v };
  return { set, start, stop, p };
}
