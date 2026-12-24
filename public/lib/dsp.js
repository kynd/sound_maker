// Pure DSP: no Web Audio, no DOM. Shared by the demos, the AudioWorklets,
// and scripts/make-samples.mjs, so a sample and a live demo use the same models.

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalize(x, peak = 0.9) {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m;
  return x;
}

export function fadeEdges(x, sr, a = 0.002, r = 0.02) {
  const n = x.length, na = a * sr, nr = r * sr;
  for (let i = 0; i < na && i < n; i++) x[i] *= i / na;
  for (let i = 0; i < nr && i < n; i++) x[n - 1 - i] *= i / nr;
  return x;
}

// Two-pole resonator / state variable filter
export class SVF {
  constructor(sr, f = 1000, q = 1) { this.sr = sr; this.a = 0; this.b = 0; this.set(f, q); }
  set(f, q) {
    this.g = Math.tan(Math.PI * clamp(f, 5, this.sr * 0.47) / this.sr);
    this.k = 1 / Math.max(0.05, q);
    this.a1 = 1 / (1 + this.g * (this.g + this.k));
  }
  run(x) {
    const v3 = x - this.b;
    const v1 = this.a1 * (this.a + this.g * v3);
    const v2 = this.b + this.g * v1;
    this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b;
    this.low = v2; this.band = v1 * this.k; this.high = x - this.k * v1 - v2;
    return v2;
  }
}

// In-place radix-2 FFT
export class FFT {
  constructor(n) {
    this.n = n; this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos(TAU * i / n); this.sin[i] = Math.sin(TAU * i / n); }
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
  }
  run(re, im, inverse = false) {
    const { n, rev, cos, sin } = this;
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= n; size *= 2) {
      const h = size / 2, step = n / size;
      for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < h; j++, k += step) {
        const c = cos[k], s = inverse ? sin[k] : -sin[k];
        const p = i + j, q = p + h;
        const tr = re[q] * c - im[q] * s, ti = re[q] * s + im[q] * c;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
}

// Resonant body made of independent modes, rubbed by a bow.
// Friction sticks at low sliding speed and lets go at high sliding speed.
export class Friction {
  constructor(sr, modes) { this.sr = sr; this.force = 0; this.speed = 0.2; this.rough = 0; this.setModes(modes); }
  setModes(modes) { // [{f, d (seconds to -60 dB), a}]
    this.m = modes.filter((m) => m.f < this.sr * 0.45).map((m) => {
      const w = TAU * m.f / this.sr, r = Math.exp(-6.91 / (m.d * this.sr));
      return { c: r * Math.cos(w), s: r * Math.sin(w), x: 0, v: 0, a: m.a ?? 1 };
    });
    this.vel = 0;
  }
  run() {
    const n = this.rough ? (Math.random() * 2 - 1) * this.rough : 0;
    const dv = this.speed * (1 + n) - this.vel; // sliding speed
    const k = 40;
    const phi = Math.sqrt(2 * k) * dv * Math.exp(-k * dv * dv + 0.5);
    const F = this.force * phi;
    this.slip = dv; this.f = F;
    let vel = 0, out = 0;
    for (const m of this.m) {
      const v = m.v * m.c - m.x * m.s + F * m.a, x = m.v * m.s + m.x * m.c;
      m.v = v; m.x = x; vel += v * m.a; out += x;
    }
    this.vel = vel;
    return out;
  }
}

/* ── Instruments: each returns a Float32Array ─────────────────────────── */

export function pluck(sr, f, { dur = 3, damp = 0.4, pos = 0.18, bright = 0.6, seed = 1 } = {}) {
  const r = rng(seed + Math.round(f * 7)), n = Math.floor(dur * sr), out = new Float32Array(n);
  const s = clamp(damp, 0.02, 0.98) * 0.5, period = sr / f - s;
  const L = Math.max(2, Math.floor(period - 0.2)), frac = period - L, ap = (1 - frac) / (1 + frac);
  const line = new Float32Array(L);
  let lp = 0;
  for (let i = 0; i < L; i++) { lp += (r() * 2 - 1 - lp) * clamp(bright, 0.03, 1); line[i] = lp; }
  const raw = line.slice(), cut = Math.max(1, Math.floor(L * pos));
  for (let i = 0; i < L; i++) line[i] = raw[i] - raw[(i - cut + L) % L];
  let mean = 0; for (const v of line) mean += v / L; for (let i = 0; i < L; i++) line[i] -= mean;
  const g = Math.exp(-6.91 / (f * lerp(9, 2.5, damp)));
  let p = 0, prev = 0, ax = 0, ay = 0;
  for (let i = 0; i < n; i++) {
    const x = line[p]; out[i] = x;
    const y = g * ((1 - s) * x + s * prev); prev = x;
    ay = ap * y + ax - ap * ay; ax = y;
    line[p] = ay; p = (p + 1) % L;
  }
  return fadeEdges(normalize(out), sr, 0.0005, 0.05);
}

// Sum of decaying sines. modes: [{f, a, d}]
export function modal(sr, modes, { dur = 3, attack = 0.0008, noise = 0, seed = 3 } = {}) {
  const n = Math.floor(dur * sr), out = new Float32Array(n), r = rng(seed);
  for (const { f, a, d } of modes) {
    if (f > sr * 0.45 || f < 10) continue;
    const w = TAU * f / sr, c = 2 * Math.cos(w), g = Math.exp(-6.91 / (d * sr));
    let y1 = Math.sin(-w + r() * 0.4), y2 = Math.sin(-2 * w), e = a;
    for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; out[i] += y * e; e *= g; if (e < 1e-6) break; }
  }
  if (noise) { let e = noise; const g = Math.exp(-6.91 / (0.03 * sr)); for (let i = 0; i < n && e > 1e-5; i++) { out[i] += (r() * 2 - 1) * e; e *= g; } }
  return fadeEdges(normalize(out), sr, attack, 0.05);
}

export const RATIOS = {
  bar: [1, 2.756, 5.404, 8.933, 13.34, 18.64],
  marimba: [1, 3.98, 9.4, 15.8],
  vibraphone: [1, 4, 10.1, 17.4],
  membrane: [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.5, 3.6, 4.06],
  bell: [0.5, 1, 1.2, 1.5, 2, 2.51, 2.66, 3.01, 4.1, 5.43, 6.8],
  glass: [1, 2.32, 4.25, 6.63, 9.38, 12.2],
};

export function struck(sr, kind, f, { decay = 1, hard = 0.5, dur, damp = 0 } = {}) {
  const base = { bar: 3, marimba: 0.9, vibraphone: 5, membrane: 0.7, bell: 8, glass: 1.6 }[kind] * decay;
  const modes = RATIOS[kind].map((r, i) => ({
    f: f * r, a: Math.exp(-i * lerp(1.7, 0.18, hard)), d: Math.max(0.03, base / (1 + i * (0.7 + damp * 4))),
  }));
  return modal(sr, modes, { dur: dur ?? Math.min(6, base * 1.1 + 0.2), noise: hard * 0.12 });
}

// A dense, irregular plate: tam-tam, sheet metal
export function plateModes(f = 60, n = 60, seed = 5, decay = 6) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const fr = f * (1 + i * 0.83 + r() * 1.3); out.push({ f: fr, a: 0.3 + r() * 0.7, d: decay / (1 + fr / 1400) }); }
  return out;
}

export function piano(sr, f, { dur = 5, vel = 0.6, muted = 0 } = {}) {
  const B = 0.00025 * (f / 220) ** 1.2, modes = [], T = clamp(9 * (220 / f) ** 0.6, 0.8, 14) * (1 - muted * 0.93);
  for (let n = 1; n < 34; n++) {
    const fr = n * f * Math.sqrt(1 + B * n * n);
    if (fr > 12000) break;
    const a = Math.abs(Math.sin(n * Math.PI / 7.6)) / n ** lerp(1.7, 0.85, vel);
    for (const [c, k] of [[-0.35, 0.5], [0.3, 0.35], [0, 0.15]]) modes.push({ f: fr * 2 ** (c / 1200), a: a * k, d: T / (1 + 0.22 * n) * (k < 0.2 ? 2.2 : 1) });
  }
  return modal(sr, modes, { dur, attack: 0.0015, noise: 0.05 * vel, seed: Math.round(f) });
}

export function epiano(sr, f, { dur = 2.5, bright = 0.5 } = {}) {
  const n = Math.floor(dur * sr), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = Math.exp(-t * 1.7), b = Math.exp(-t * 6);
    out[i] = e * Math.sin(TAU * f * t + bright * 1.6 * b * Math.sin(TAU * f * t)) + 0.13 * bright * Math.exp(-t * 14) * Math.sin(TAU * f * 13.98 * t);
  }
  return fadeEdges(normalize(out), sr, 0.002, 0.08);
}

export const VOWELS = {
  a: [[800, 1], [1150, 0.5], [2900, 0.12], [3900, 0.06]],
  e: [[400, 1], [2000, 0.3], [2800, 0.16], [3600, 0.06]],
  i: [[290, 1], [2300, 0.24], [3100, 0.2], [3800, 0.06]],
  o: [[450, 1], [800, 0.42], [2830, 0.05], [3800, 0.03]],
  u: [[325, 1], [700, 0.22], [2700, 0.03], [3800, 0.02]],
};

// path: [{t, f, v, amp, breath}] with linear interpolation between points
export function voice(sr, path, { seed = 9 } = {}) {
  const dur = path[path.length - 1].t, n = Math.floor(dur * sr), out = new Float32Array(n), r = rng(seed);
  const fl = [0, 1, 2, 3].map(() => new SVF(sr, 500, 8));
  let ph = 0, k = 0, prev = 0, drift = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    while (k < path.length - 2 && t > path[k + 1].t) k++;
    const A = path[k], B = path[k + 1], u = clamp((t - A.t) / (B.t - A.t));
    if (i % 32 === 0) {
      drift += (r() - 0.5) * 0.004 - drift * 0.01;
      const va = VOWELS[A.v], vb = VOWELS[B.v];
      fl.forEach((s, j) => { const f = lerp(va[j][0], vb[j][0], u); s.set(f, f / (60 + j * 35)); s.amp = lerp(va[j][1], vb[j][1], u); });
    }
    const f = lerp(A.f, B.f, u) * (1 + 0.012 * Math.sin(TAU * 5.3 * t) + drift);
    ph += f / sr; if (ph >= 1) ph -= 1;
    const g = ph < 0.6 ? 0.5 - 0.5 * Math.cos(Math.PI * ph / 0.4 * (ph < 0.4 ? 1 : 1)) : 0; // glottal opening
    const src = (g - prev) * 9 + (r() * 2 - 1) * lerp(A.breath ?? 0.02, B.breath ?? 0.02, u); prev = g;
    let y = 0; for (const s of fl) { s.run(src); y += s.band * s.amp; }
    out[i] = y * lerp(A.amp ?? 1, B.amp ?? 1, u);
  }
  return fadeEdges(normalize(out), sr, 0.01, 0.03);
}

export function kick(sr, { f = 48, sweep = 180, decay = 0.35, click = 0.3 } = {}) {
  const n = Math.floor((decay * 1.6 + 0.05) * sr), out = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / sr; ph += (f + sweep * Math.exp(-t * 38)) / sr; out[i] = Math.sin(TAU * ph) * Math.exp(-t * 4.6 / decay) + click * (Math.random() * 2 - 1) * Math.exp(-t * 900); }
  return fadeEdges(normalize(out), sr, 0.0003, 0.02);
}

export function noiseHit(sr, { f = 7000, q = 0.8, decay = 0.05, mode = 'high', seed = 2 } = {}) {
  const n = Math.floor(decay * 2 * sr), out = new Float32Array(n), r = rng(seed), s = new SVF(sr, f, q);
  for (let i = 0; i < n; i++) { s.run(r() * 2 - 1); out[i] = s[mode] * Math.exp(-i / sr * 6.9 / decay); }
  return fadeEdges(normalize(out), sr, 0.0002, 0.003);
}
