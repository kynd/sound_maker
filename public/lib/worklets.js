// AudioWorklet processors for sounds that need sample-by-sample feedback.
// Numeric params arrive over the port and glide; `view` messages go back for drawing.
import { SVF, FFT, Friction, TAU, clamp } from './dsp.js';

class Base extends AudioWorkletProcessor {
  constructor(o) {
    super(); this.p = {}; this.goal = {}; this.tick = 0;
    Object.assign(this.p, o.processorOptions); Object.assign(this.goal, o.processorOptions);
    this.alive = true;
    this.port.onmessage = ({ data }) => {
      if (data === 'end') { this.alive = false; return; }
      for (const k in data) { this.goal[k] = data[k]; if (typeof data[k] !== 'number') { this.p[k] = data[k]; this.got?.(k, data[k]); } }
    };
  }
  glide(c = 0.08) { for (const k in this.goal) if (typeof this.goal[k] === 'number') this.p[k] += (this.goal[k] - this.p[k]) * c; }
  view(make, every = 12) { if (this.tick++ % every === 0) this.port.postMessage(make()); }
}

// Taps the output for the recorder. {go: frames} starts (0 = until stopped), {halt: true} ends.
registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.on = false; this.port.onmessage = ({ data }) => { if (data.go != null) { this.on = true; this.left = data.go || Infinity; this.fresh(); } else if (data.halt && this.on) this.finish(); }; }
  fresh() { this.n = 0; this.L = new Float32Array(8192); this.R = new Float32Array(8192); }
  flush(end) { const L = this.L.slice(0, this.n), R = this.R.slice(0, this.n); this.port.postMessage({ L, R, end }, [L.buffer, R.buffer]); this.n = 0; }
  finish() { this.on = false; this.flush(true); }
  process([x]) {
    if (!this.on) return true; const n = x[0]?.length ?? 128;
    for (let i = 0; i < n; i++) { this.L[this.n] = x[0]?.[i] ?? 0; this.R[this.n++] = x[1]?.[i] ?? x[0]?.[i] ?? 0; if (--this.left <= 0) { this.finish(); break; } if (this.n === 8192) this.flush(false); }
    return true;
  }
});

// Delay loop with a resonant filter, gain and saturation: a mixer patched into itself.
registerProcessor('feedback', class extends Base {
  constructor(o) { super(o); this.buf = new Float32Array(sampleRate); this.w = 0; this.f = new SVF(sampleRate); this.lo = new SVF(sampleRate); this.dc = 0; this.y = 0; this.env = 0; this.trace = new Float32Array(512); this.ti = 0; }
  process(ins, [[out]]) {
    this.glide(); const p = this.p, B = this.buf, N = B.length, inp = ins[0]?.[0];
    this.f.set(p.freq ?? 800, p.q ?? 2); this.lo.set(p.low ?? 90, 0.8);
    for (let i = 0; i < out.length; i++) {
      const d = clamp((p.delay ?? 0.002) * sampleRate, 1, N - 2), r = this.w - d + N, k = Math.floor(r), u = r - k;
      const z = B[k % N] * (1 - u) + B[(k + 1) % N] * u;
      const x = z + (Math.random() - 0.5) * 2e-5 + (inp ? inp[i] : 0);
      this.f.run(x); this.lo.run(x);
      let y = this.f.band * (p.gain ?? 1) + this.lo.low * (p.lowGain ?? 0);
      y = Math.tanh(y * (p.drive ?? 1) + (p.bias ?? 0)) - Math.tanh(p.bias ?? 0);
      this.dc += (y - this.dc) * 0.0006; y -= this.dc;
      if (p.starve) { this.env += (Math.abs(y) - this.env) * 0.0004; y *= clamp(1 - p.starve * this.env * 2.4, -1, 1); }
      B[this.w] = y; this.w = (this.w + 1) % N; out[i] = y; this.y = y;
      this.trace[this.ti++ & 511] = y;
    }
    this.view(() => ({ trace: this.trace.slice(), at: this.ti & 511 }));
    return this.alive;
  }
});

// Bowed or rubbed modal object
registerProcessor('friction', class extends Base {
  constructor(o) { super(o); this.b = new Friction(sampleRate, this.p.modes); this.dc = 0; this.tr = new Float32Array(256); this.i = 0; }
  got(k, v) { if (k === 'modes') this.b.setModes(v); }
  process(_, [[out]]) {
    this.glide(0.03); const b = this.b, p = this.p;
    b.force = p.force; b.speed = p.speed; b.rough = p.rough ?? 0;
    for (let i = 0; i < out.length; i++) {
      const y = b.run(), n = (p.hiss ?? 0) * b.force * b.slip * (Math.random() * 2 - 1);
      out[i] = Math.tanh((y * (p.gain ?? 1) + n) * 1);
      if (i % 4 === 0) this.tr[this.i++ & 255] = b.vel;
    }
    this.view(() => ({ vel: this.tr.slice(), at: this.i & 255 }));
    return this.alive;
  }
});

// Clarinet-like tube: a delay line with a pressure-controlled reed at one end
registerProcessor('tube', class extends Base {
  constructor(o) { super(o); this.buf = new Float32Array(8192); this.w = 0; this.lp = 0; this.br = 0; }
  process(_, [[out]]) {
    this.glide(0.05); const p = this.p, N = 8192, B = this.buf;
    const L = clamp(sampleRate / p.freq / 2 - 1.5, 2, N - 2);
    for (let i = 0; i < out.length; i++) {
      this.br += ((p.on ? p.breath : 0) - this.br) * 0.0006;
      const breath = this.br * (1 + (p.noise ?? 0.1) * (Math.random() * 2 - 1) + 0.03 * Math.sin(TAU * 5 * (currentTime + i / sampleRate)));
      const r = this.w - L + N, k = Math.floor(r), u = r - k;
      const bore = B[k % N] * (1 - u) + B[(k + 1) % N] * u;
      this.lp += (bore - this.lp) * (p.bright ?? 0.5);
      const back = -0.95 * this.lp, diff = back - breath;
      const reed = clamp(0.7 - (p.stiff ?? 0.35) * diff, -1, 1);
      B[this.w] = breath + diff * reed; this.w = (this.w + 1) % N;
      out[i] = bore * 0.35;
    }
    this.view(() => { const n = 120, s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = B[(this.w - 1 - Math.floor(i / n * L) + N * 2) % N]; return { bore: s }; });
    return this.alive;
  }
});

// Dynamic stochastic synthesis: a waveform polygon whose corners random-walk
registerProcessor('gendy', class extends Base {
  constructor(o) { super(o); this.n = 0; this.k = 0; this.t = 0; this.len = 1; this.y0 = 0; this.y1 = 0; }
  resize(n) { this.n = n; this.A = Array.from({ length: n }, (_, i) => Math.sin(TAU * i / n) * 0.6); this.D = Array(n).fill(0.5); this.va = Array(n).fill(0); this.vd = Array(n).fill(0); this.k = 0; }
  process(_, [[out]]) {
    this.glide(0.2); const p = this.p, n = Math.round(p.points); if (n !== this.n) this.resize(n);
    const fold = (x, a, b) => { for (let g = 0; g < 8 && (x < a || x > b); g++) x = x < a ? 2 * a - x : 2 * b - x; return clamp(x, a, b); };
    const cauchy = () => clamp(Math.tan(Math.PI * (Math.random() - 0.5)) * 0.12, -1, 1);
    for (let i = 0; i < out.length; i++) {
      if (this.t >= this.len) {
        this.t -= this.len; const k = this.k = (this.k + 1) % n;
        this.va[k] = fold(this.va[k] + cauchy() * p.ampStep, -p.ampStep, p.ampStep); this.A[k] = fold(this.A[k] + this.va[k], -1, 1);
        this.vd[k] = fold(this.vd[k] + cauchy() * p.timeStep, -p.timeStep, p.timeStep); this.D[k] = fold(this.D[k] + this.vd[k], 0, 1);
        const lo = sampleRate / p.max / n, hi = sampleRate / Math.min(p.min, p.max) / n;
        this.len = Math.max(1, lo + (hi - lo) * this.D[k]); this.y0 = this.y1; this.y1 = this.A[k];
      }
      out[i] = (this.y0 + (this.y1 - this.y0) * Math.min(1, this.t / this.len)) * 0.5; this.t++;
    }
    this.view(() => ({ A: this.A.slice(), D: this.D.slice() }), 10);
    return this.alive;
  }
});

// Fewer amplitude steps, fewer samples per second
registerProcessor('crush', class extends Base {
  constructor(o) { super(o); this.h = 0; this.y = 0; }
  process([ins], [[out]]) {
    this.glide(); const x = ins[0], p = this.p, q = 2 ** (p.bits - 1);
    for (let i = 0; i < out.length; i++) { this.h += p.rate / sampleRate; if (this.h >= 1) { this.h %= 1; this.y = Math.round((x ? x[i] : 0) * q) / q; } out[i] = this.y; }
    return this.alive;
  }
});

// Overlapping FFT frames; subclasses edit re/im between analysis and synthesis
class Spectral extends Base {
  constructor(o, N = 2048, ins = 1) {
    super(o); this.N = N; this.hop = N / 4; this.fft = new FFT(N); this.win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(TAU * i / N));
    this.in = Array.from({ length: ins }, () => new Float32Array(N)); this.ola = new Float32Array(N); this.pos = 0; this.w = 0;
  }
  frame(k) { const re = new Float32Array(this.N), im = new Float32Array(this.N), b = this.in[k]; for (let i = 0; i < this.N; i++) re[i] = b[(this.w + i) % this.N] * this.win[i]; this.fft.run(re, im); return [re, im]; }
  emit(re, im) {
    const { N } = this;
    for (let i = 1; i < N / 2; i++) { re[N - i] = re[i]; im[N - i] = -im[i]; } im[0] = 0; im[N / 2] = 0;
    this.fft.run(re, im, true);
    for (let i = 0; i < N; i++) this.ola[(this.w + i) % N] += re[i] * this.win[i] / 1.5;
  }
  process(ins, [[out]]) {
    this.glide();
    for (let i = 0; i < out.length; i++) {
      this.in.forEach((b, k) => { b[this.w] = ins[k]?.[0]?.[i] ?? 0; });
      out[i] = this.ola[this.w]; this.ola[this.w] = 0; this.w = (this.w + 1) % this.N;
      if (++this.pos >= this.hop) { this.pos = 0; this.edit(); }
    }
    return this.alive;
  }
}
const mags = (re, im, n) => { const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = Math.hypot(re[i], im[i]); return m; };
const small = (m) => { const o = new Float32Array(160); for (let i = 0; i < 160; i++) { const a = Math.floor(2 * (m.length / 2) ** (i / 160)), b = Math.max(a + 1, Math.floor(2 * (m.length / 2) ** ((i + 1) / 160))); for (let j = a; j < b && j < m.length; j++) o[i] = Math.max(o[i], m[j]); } return o; };

// hold 0..1 smears magnitudes over time; `keep` leaves only the strongest bins
registerProcessor('freeze', class extends Spectral {
  constructor(o) { super(o, 4096); this.mem = new Float32Array(2049); }
  edit() {
    const [re, im] = this.frame(0), p = this.p, M = this.N / 2 + 1, m = mags(re, im, M), h = p.freeze ? 1 : p.hold;
    for (let i = 0; i < M; i++) this.mem[i] = this.mem[i] * h + m[i] * (1 - h);
    let floor = 0;
    if (p.keep < 0.995) { const s = Array.from(this.mem).sort((a, b) => b - a); floor = s[Math.floor(M * Math.max(0.0015, p.keep ** 3))]; }
    const smear = Math.min(1, h * 1.2);
    for (let i = 0; i < M; i++) {
      const a = this.mem[i] >= floor ? this.mem[i] : 0;
      const ph = Math.atan2(im[i], re[i]) * (1 - smear) + smear * Math.random() * TAU, g = a * (1 + smear * 0.6);
      re[i] = g * Math.cos(ph); im[i] = g * Math.sin(ph);
    }
    const v = small(mags(re, im, M)); this.emit(re, im);
    this.port.postMessage({ spec: v });
  }
});

// Input 0 supplies pitch and grain, input 1 supplies the spectral envelope
registerProcessor('cross', class extends Spectral {
  constructor(o) { super(o, 2048, 2); }
  env(m) { const w = Math.round(this.p.width ?? 12), n = m.length, o = new Float32Array(n); let s = 0; for (let i = -w; i < n; i++) { if (i + w < n) s += m[i + w]; if (i - w - 1 >= 0) s -= m[i - w - 1]; if (i >= 0) o[i] = s / (2 * w + 1); } return o; }
  edit() {
    const [ar, ai] = this.frame(0), [br, bi] = this.frame(1), M = this.N / 2 + 1, a = mags(ar, ai, M), b = mags(br, bi, M), ea = this.env(a), eb = this.env(b), x = this.p.amount;
    for (let i = 0; i < M; i++) { const g = Math.min(60, eb[i] / (ea[i] + 0.02)), k = 1 - x + x * g; ar[i] *= k; ai[i] *= k; }
    this.n = (this.n ?? 0) + 1; if (this.n % 3 === 0) this.port.postMessage({ a: small(a), b: small(b), out: small(mags(ar, ai, M)) });
    this.emit(ar, ai);
  }
});

// Extreme stretch: long windows, kept magnitudes, random phases
registerProcessor('stretch', class extends Base {
  constructor(o) { super(o); this.setup(); }
  got(k) { if (k === 'size') this.setup(); if (k === 'data') this.at = 0; }
  setup() { const N = this.N = this.p.size[0]; this.fft = new FFT(N); this.win = Float32Array.from({ length: N }, (_, i) => Math.sin(Math.PI * i / N)); this.ola = new Float32Array(N); this.w = 0; this.at ??= 0; this.pos = N / 2 - Math.floor((this.p.phase ?? 0) * N / 2); }
  process(_, [[out]]) {
    this.glide(); const { N } = this, d = this.p.data;
    for (let i = 0; i < out.length; i++) {
      if (this.pos++ >= N / 2) {
        this.pos = 1; const re = new Float32Array(N), im = new Float32Array(N), s = Math.floor(this.at);
        for (let j = 0; j < N; j++) re[j] = d[(s + j) % d.length] * this.win[j];
        this.fft.run(re, im);
        for (let j = 1; j < N / 2; j++) { const m = Math.hypot(re[j], im[j]), ph = Math.random() * TAU; re[j] = m * Math.cos(ph); im[j] = m * Math.sin(ph); re[N - j] = re[j]; im[N - j] = -im[j]; }
        re[0] = im[0] = re[N / 2] = im[N / 2] = 0; this.fft.run(re, im, true);
        for (let j = 0; j < N; j++) this.ola[(this.w + j) % N] += re[j] * this.win[j] * 1.3;
        this.at = (this.at + N / 2 / Math.max(1, this.p.factor)) % d.length;
        this.port.postMessage({ at: this.at / d.length, win: N / d.length });
      }
      out[i] = this.ola[this.w]; this.ola[this.w] = 0; this.w = (this.w + 1) % N;
    }
    return this.alive;
  }
});

// Loudness of the input as a control signal, 0 to 1. `sens` decides how loud counts as fully on.
registerProcessor('follow', class extends Base {
  constructor(o) { super(o); this.pk = 0; this.e = 0; }
  process([x], [[out]]) {
    this.glide(); const p = this.p, dec = Math.exp(-1 / (0.012 * sampleRate)), at = 1 - Math.exp(-1 / (Math.max(0.0005, p.atk ?? 0.004) * sampleRate)), re = 1 - Math.exp(-3 / (Math.max(0.01, p.rel ?? 0.2) * sampleRate));
    for (let i = 0; i < out.length; i++) {
      let m = 0; for (const c of x) m = Math.max(m, Math.abs(c[i])); this.pk = Math.max(m * (p.sens ?? 2.5), this.pk * dec);
      const g = Math.min(1, this.pk); this.e += (g - this.e) * (g > this.e ? at : re); out[i] = this.e;
    }
    this.view(() => ({ e: this.e }), 6);
    return this.alive;
  }
});

// A row of tuned strings that whatever comes in sets ringing
registerProcessor('strings', class extends Base {
  constructor(o) { super(o); this.s = []; this.tune(); }
  got(k) { if (k === 'freqs') this.tune(); }
  tune() { this.p.freqs.forEach((f, i) => { this.s[i] ??= { b: new Float32Array(4096), w: 0, lp: 0, e: 0 }; this.s[i].f = f; }); this.s.length = this.p.freqs.length; }
  process([x], [[out]]) {
    this.glide(); const p = this.p, c = clamp(p.bright ?? 0.6, 0.02, 1), inp = x[0], g = 0.9 / Math.sqrt(this.s.length); out.fill(0);
    for (const s of this.s) {
      const L = clamp(sampleRate / s.f - (1 - c) / c, 2, 4090), fb = Math.min(0.9995, 10 ** (-3 / (s.f * Math.max(0.02, p.ring ?? 1))));
      for (let i = 0; i < out.length; i++) {
        const r = s.w - L + 4096, k = Math.floor(r), u = r - k, y = s.b[k & 4095] * (1 - u) + s.b[(k + 1) & 4095] * u; s.lp += (y - s.lp) * c;
        s.b[s.w] = Math.tanh(s.lp * fb + (inp ? inp[i] : 0) * 0.5); s.w = (s.w + 1) & 4095; out[i] += y * g; s.e += (y * y - s.e) * 0.0005;
      }
    }
    this.view(() => ({ e: this.s.map((s) => Math.sqrt(s.e)) }), 8);
    return this.alive;
  }
});
