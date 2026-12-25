// Small helpers shared by the sound toys
import { clamp, mtof } from './dsp.js';

export const SCALES = {
  penta: ['Pentatonic', [0, 2, 4, 7, 9]], minor: ['Minor', [0, 2, 3, 5, 7, 8, 10]], hira: ['Hirajoshi', [0, 2, 3, 7, 8]], whole: ['Whole tones', [0, 2, 4, 6, 8, 10]],
  pure: ['Ratios of 2, 3, 7', [0, 2.04, 2.67, 4.98, 7.02, 9.69]], harm: ['Harmonics 8 to 16', [0, 2.04, 3.86, 5.51, 7.02, 8.41, 9.69, 10.88]], quarter: ['Quarter tones', Array.from({ length: 24 }, (_, i) => i / 2)],
};
export const SCALE = (value = 'penta') => ({ label: 'Scale', options: Object.fromEntries(Object.entries(SCALES).map(([k, x]) => [k, x[0]])), value });
export const ROOT = (value = 45, min = 28, max = 64) => ({ label: 'Lowest note', min, max, value, step: 1, fmt: (m) => ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][Math.round(m) % 12] + (Math.floor(m / 12) - 1) });
export const deg = (scale, i, root) => { const s = SCALES[scale][1], n = s.length, o = Math.floor(i / n); return +mtof(root + 12 * o + s[i - o * n]).toFixed(1); };
export const steps = (scale, octaves) => Math.max(1, Math.round(SCALES[scale][1].length * octaves));
export const euclid = (n, k, rot = 0) => Array.from({ length: n }, (_, i) => { const j = (i + rot) % n; return k > 0 && (j * k) % n < k; });
export const pick = (x) => x[Math.floor(Math.random() * x.length)];
export const S = (x = 1) => (Math.random() * 2 - 1) * x;

// Level into a gentle limiter; toys can stack up a lot of sound
export const master = (a, g = 1) => a.gain(g, a.limit(-12));
// Filtered, saturating echo. Connect sound to it; .wet, .fb, .dt and .tone are its params
export function echo(a, { t = 0.3, fb = 0.4, wet = 0.3, tone = 2600, dest } = {}) {
  const inp = a.gain(1, null), d = a.delay(t, null, 3), hp = a.filter('highpass', 130, 0.5, null), lp = a.filter('lowpass', tone, 0.5, null), sat = a.shaper((x) => Math.tanh(x * 1.4) / 1.4, null), f = a.gain(fb, null), w = a.gain(wet, dest);
  inp.connect(d); d.connect(hp).connect(lp).connect(sat); sat.connect(f).connect(d); sat.connect(w); return Object.assign(inp, { wet: w.gain, fb: f.gain, dt: d.delayTime, tone: lp.frequency });
}
// Smooth random walk between 0 and 1
export const wander = (x = Math.random()) => { let to = x; return (rate) => { if (Math.random() < rate * 0.6) to = Math.random(); x += (to - x) * clamp(rate); return x; }; };

// Four materials as overtone ratios and ring times; mix(x, y) blends them on a square
const M = { string: { r: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], d: (i) => 2.6 / (1 + i * 0.35) }, bar: { r: [1, 2.756, 5.404, 8.933, 13.34, 18.64, 24.8, 31.9, 39.8, 48.5], d: (i) => 2.6 / (1 + i * 0.8) }, skin: { r: [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.5, 3.6, 4.06], d: (i) => 0.45 / (1 + i * 0.4) }, bell: { r: [0.5, 1, 1.2, 1.5, 2, 2.51, 2.66, 3.01, 4.1, 5.43], d: (i) => 5.5 / (1 + i * 0.45) } };
const K = ['string', 'bar', 'skin', 'bell'];
export const MATERIALS = ['String', 'Metal bar', 'Skin', 'Bell'];
const wts = (x, y) => [(1 - x) * (1 - y), x * (1 - y), (1 - x) * y, x * y];
export const mix = (x, y) => { const w = wts(x, y); return M.string.r.map((_, i) => ({ r: Math.exp(K.reduce((s, k, j) => s + w[j] * Math.log(M[k].r[i]), 0)), d: Math.exp(K.reduce((s, k, j) => s + w[j] * Math.log(M[k].d(i)), 0)) })); };
