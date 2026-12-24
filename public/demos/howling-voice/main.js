import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';

let x = 0.4, plot = null, fs = [], src; const R = (p) => 2.7 + p * 1.29;
demo({
  controls: {
    press: { label: 'Pressure', min: 0, max: 1, value: 0.72 }, f: { label: 'Fold rate', min: 6, max: 900, value: 74, log: true, unit: 'Hz' }, throat: { label: 'Throat resonance', min: 1, max: 40, value: 14, log: true }, open: { label: 'Mouth', min: 0, max: 1, value: 0.5 }, squeak: { label: 'Whistle register', min: 0, max: 1, value: 0.35 }, air: { label: 'Air', min: 0, max: 1, value: 0.25 }, live: { label: 'Unsteady breath', toggle: true, value: true },
  },
  start(a, p) {
    const o = a.gain(1.3, a.limit(-14)), dc = a.filter('highpass', 60, 0.5, o); src = a.gain(1, null); fs = [700, 1500, 3100].map((f, i) => { const b = a.filter('bandpass', f, 10, a.gain([1, 0.7, 0.4][i], dc)); src.connect(b); return b; });
    const n = Math.round(a.sr * 0.0012), pulse = new Float32Array(n); for (let i = 0; i < n; i++) pulse[i] = i < n * 0.7 ? (i / n / 0.7) ** 2 * 0.5 : -(1 - (i / n - 0.7) / 0.3); const P = a.buffer(pulse);
    this.air = a.gain(0, src); a.noise('white', this.air); const wh = a.gain(0, dc), wo = a.osc('triangle', 1400, wh); this.wh = wh; let breath = 1, hold = 0, wander = 0;
    a.clock((t) => { // successive pulses follow the logistic map
      if (p.live && hold-- < 0) { breath = Math.random() < 0.2 ? 0 : 0.55 + Math.random() * 0.6; wander = (Math.random() - 0.5) * 1.6; hold = 10 + Math.random() * 60 * p.f / 70; } else if (!p.live) { breath = 1; wander = 0; }
      const r = R(clamp(p.press * (0.8 + breath * 0.25))); x = clamp(r * x * (1 - x), 0.02, 0.98); const F = p.f * 2 ** wander;
      if (breath) { a.play(P, { t, dest: src, gain: 0.5 + x * 2.2, attack: 0, release: 0.0001 }); a.mark(t, { x, r }); }
      const w = breath ? p.squeak * (x > 0.55 ? 1 : 0.1) * 0.12 : 0; wh.gain.setTargetAtTime(w, t, 0.004); wo.frequency.setTargetAtTime(900 + 2600 * x * (0.5 + p.press), t, 0.002);
      return Math.max(0.0009, (0.45 + x) / F);
    });
  },
  live(a, p) { [[380, 900], [1100, 1900], [2700, 3400]].forEach(([lo, hi], i) => { a.set(fs[i].frequency, lo + (hi - lo) * p.open); a.set(fs[i].Q, p.throat); }); a.set(this.air.gain, p.air * 0.12); },
  draw(v, p) {
    const L = 40, W = v.w * 0.52, H = v.h - 80, y0 = v.h - 30; if (!plot || plot.w !== Math.floor(W)) { const c = document.createElement('canvas'); c.width = Math.floor(W) * 2; c.height = Math.floor(H) * 2; const q = c.getContext('2d'); q.fillStyle = 'rgba(52,52,52,.16)'; for (let i = 0; i < c.width; i++) { const r = R(i / c.width); let z = 0.4; for (let k = 0; k < 260; k++) { z = r * z * (1 - z); if (k > 160) q.fillRect(i, c.height * (1 - z), 1.4, 1.4); } } plot = { c, w: Math.floor(W) }; }
    v.text('Every pulse follows from the one before', L, 26, { color: INK }); v.g.drawImage(plot.c, L, y0 - H, W, H); v.line([[L, y0], [L + W, y0]], { color: LINE }); v.text('Pressure', L, y0 + 18, { size: 11 }); v.text('steady', L + W * 0.08, y0 - 8, { size: 10, color: FAINT }); v.text('doubling', L + W * 0.36, y0 - 8, { size: 10, color: FAINT }); v.text('chaos', L + W * 0.86, y0 - 8, { size: 10, color: FAINT });
    const X = L + p.press * W; v.line([[X, y0 - H], [X, y0]], { color: blue(0.3), width: 1 }); const m = v.recent(1.2); m.slice(-60).forEach((q, i, s) => v.dot(L + (q.r - 2.7) / 1.29 * W, y0 - q.x * H, 3, blue((i + 1) / s.length)));
    const x1 = L + W + 40, w1 = v.w - x1 - 30, last = m.slice(-36), bw = w1 / 36; v.text('Pulse strength', x1, 60); last.forEach((q, i) => v.rect(x1 + i * bw, y0 - q.x * H * 0.8, Math.max(2, bw - 2), q.x * H * 0.8, i === last.length - 1 ? BLUE : 'rgba(52,52,52,.55)')); v.line([[x1, y0], [x1 + w1, y0]], { color: LINE });
  },
});
