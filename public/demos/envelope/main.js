import { demo, INK, BLUE, LINE, FAINT, blue, mtof } from '../../lib/demo.js';

const NOTES = [50, 57, 62, 60, 53, 65];
const env = (p, u) => { const { a: A, d, s, r, hold } = p; if (u < 0) return 0; const up = (x) => x < A ? x / A : s + (1 - s) * Math.exp(-(x - A) / (d / 3)); if (u < hold) return up(u); return up(hold) * Math.exp(-(u - hold) / (r / 4)); };
demo({
  controls: {
    src: { label: 'Source', options: { sawtooth: 'Sawtooth', sine: 'Sine', noise: 'Noise' }, value: 'sawtooth' },
    a: { label: 'Attack', min: 0.001, max: 1.5, value: 0.005, log: true, unit: 's' }, d: { label: 'Decay', min: 0.02, max: 2, value: 0.4, log: true, unit: 's' },
    s: { label: 'Sustain level', min: 0, max: 1, value: 0.25 }, r: { label: 'Release', min: 0.01, max: 3, value: 0.6, log: true, unit: 's' },
    hold: { label: 'Note length', min: 0.02, max: 2, value: 0.7, log: true, unit: 's' },
  },
  start(a, p) {
    const f = a.filter('lowpass', 2600, 0.5);
    a.clock((t, i) => {
      const q = { ...p }, len = q.hold + q.r * 1.6, g = a.gain(0, f), n = 80, c = new Float32Array(n); for (let k = 0; k < n; k++) c[k] = env(q, k / (n - 1) * len) * 0.3; c[n - 1] = 0;
      const m = NOTES[i % NOTES.length], end = t + len;
      if (q.a < 0.03) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + q.a); g.gain.setTargetAtTime(q.s * 0.3, t + q.a, q.d / 3); g.gain.setTargetAtTime(0, t + Math.max(q.a, q.hold), q.r / 4); } else g.gain.setValueCurveAtTime(c, t, len);
      if (q.src === 'noise') a.play(a.noiseBuffer('white'), { t, dur: len, dest: g, gain: 1.4, offset: Math.random() }); else { const o = a.osc(q.src, mtof(m), g, t); o.stop(end + 0.05); }
      a.mark(t, { q, len }); return Math.max(0.5, len * 0.95 + 0.1);
    });
  },
  draw(v, p) {
    const L = 40, W = v.w - 80, y0 = v.h - 50, H = v.h - 110, last = v.recent(20).at(-1), len = p.hold + p.r * 1.6, X = (t) => L + t / len * W, pts = [];
    for (let i = 0; i <= 500; i++) pts.push([X(i / 500 * len), y0 - env(p, i / 500 * len) * H]);
    v.line([[L, y0], ...pts, [L + W, y0]], { fill: blue(0.08), width: 0, close: true }); v.line(pts, { width: 2 }); v.line([[L, y0], [L + W, y0]], { color: LINE });
    v.line([[X(p.hold), 40], [X(p.hold), y0]], { color: FAINT, width: 1 }); v.text('Key released', X(p.hold) + 6, 50, { size: 11 }); v.text('Key pressed', L + 6, y0 + 20, { size: 11 });
    if (last && v.playing) { const u = last.age; if (u < len) { v.line([[X(u), 40], [X(u), y0]], { color: BLUE, width: 1 }); v.dot(X(u), y0 - env(last.q, u) * H, 6, BLUE); } }
  },
});
