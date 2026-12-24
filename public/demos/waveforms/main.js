import { demo, TAU, INK, BLUE, FAINT, LINE, blue } from '../../lib/demo.js';

const amp = { // strength of harmonic n
  sawtooth: (n) => (n % 2 ? 1 : -1) / n, square: (n) => (n % 2 ? 1 / n : 0),
  triangle: (n) => (n % 2 ? ((n - 1) / 2 % 2 ? -1 : 1) / n ** 2 : 0), pulse: (n) => Math.sin(n * Math.PI * 0.12) / n * 0.9,
};
let osc, g;
demo({
  controls: {
    shape: { label: 'Waveform', options: ['sawtooth', 'square', 'triangle', 'pulse'], value: 'sawtooth' },
    n: { label: 'Harmonics', min: 1, max: 60, step: 1, value: 8, log: true },
    f: { label: 'Frequency', min: 30, max: 1200, value: 110, log: true, unit: 'Hz' },
  },
  start(a, p) { g = a.gain(0.22); osc = a.osc('sine', p.f, g); },
  live(a, p) {
    const n = Math.round(p.n), im = new Float32Array(n + 1); for (let k = 1; k <= n; k++) im[k] = amp[p.shape](k);
    osc.setPeriodicWave(a.ctx.createPeriodicWave(new Float32Array(n + 1), im, { disableNormalization: true })); a.set(osc.frequency, p.f);
  },
  draw(v, p) {
    const n = Math.round(p.n), L = 40, W = v.w - 80, mid = v.h * 0.36, H = v.h * 0.27, sum = [];
    for (let k = 1; k <= Math.min(n, 12); k++) { const pts = []; for (let x = 0; x <= W; x += 2) pts.push([L + x, mid + 14 - amp[p.shape](k) * 0.6 * Math.sin(k * x / W * TAU * 2) * H]); v.line(pts, { color: blue(0.55 / k ** 0.4), width: 1 }); }
    for (let x = 0; x <= W; x++) { let y = 0; for (let k = 1; k <= n; k++) y += amp[p.shape](k) * Math.sin(k * x / W * TAU * 2); sum.push([L + x, mid + 14 - y * H * 0.52]); }
    v.line([[L, mid + 14], [L + W, mid + 14]], { color: LINE }); v.line(sum, { width: 2.2 });
    const by = v.h - 26, bw = W / 60; v.line([[L, by], [L + W, by]], { color: LINE });
    for (let k = 1; k <= 60; k++) { const h = Math.abs(amp[p.shape](k)) * v.h * 0.24; v.rect(L + (k - 1) * bw + 1, by - Math.max(h, 1), Math.max(2, bw - 3), Math.max(h, 1), k <= n ? BLUE : '#dcdcdc'); }
    v.text('Harmonic 1', L, by + 16, { size: 10, color: FAINT }); v.text('60', L + W, by + 16, { size: 10, color: FAINT, align: 'right' });
    v.legend(L, 26, ['Sum', INK], ['and its first sine waves', BLUE]);
  },
});
