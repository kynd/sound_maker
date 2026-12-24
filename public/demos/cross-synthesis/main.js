import { demo, INK, BLUE, RED, LINE, blue, SAMPLES } from '../../lib/demo.js';

let n; const O = Object.fromEntries(['voice', 'drums', 'gravel', 'drops', 'guitar', 'glass', 'breath'].map((k) => [k, SAMPLES[k]]));
demo({
  sample: 'strings', samples: Object.keys(O),
  controls: { shape: { label: 'Shaped by', options: O, value: 'voice' }, amount: { label: 'Amount', min: 0, max: 1, value: 1 }, width: { label: 'Detail', min: 2, max: 60, value: 8, log: true, fmt: (x) => Math.round(x * 2 * 21.5) + ' Hz' } },
  restart: ['shape'],
  start(a, p) { n = a.node('cross', { amount: p.amount, width: p.width }, a.shaper((x) => Math.tanh(x * 1.6) / 1.4), 2); const A = a.gain(0.9, null), B = a.gain(1.2, null); A.connect(n, 0, 0); B.connect(n, 0, 1); a.play(a.sample, { loop: true, dest: A }); a.play(a.samples[p.shape], { loop: true, dest: B }); },
  live(a, p) { n.p({ amount: p.amount, width: p.width }); },
  draw(v, p) {
    const L = 30, W = v.w - 60, h = (v.h - 40) / 3, V = v.playing ? n?.view : null; [['a', 'Sound: pitch and grain', INK], ['b', 'Shaped by: loud and quiet regions', BLUE], ['out', 'Result', RED]].forEach(([k, t, c], i) => { const y = 34 + h * i, pts = []; v.text(t, L, y - 8 + (i ? 0 : 0), { color: c }); for (let j = 0; j < 160; j++) { const q = V?.[k] ? Math.min(1, Math.log1p(V[k][j] * 4) / 6) : 0.25 * Math.exp(-(((j - 60 - i * 20) / 20) ** 2)); pts.push([L + j / 159 * W, y + h * 0.78 - q * h * 0.7]); } v.line([[L, y + h * 0.78], ...pts, [L + W, y + h * 0.78]], { color: c, fill: 'rgba(0,0,0,.03)', width: 1.4 }); });
  },
});
