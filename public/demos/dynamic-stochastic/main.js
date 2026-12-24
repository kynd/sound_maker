import { demo, INK, BLUE, FAINT, LINE, blue } from '../../lib/demo.js';

let ns = [], gs = []; const trail = [];
demo({
  controls: { pts: { label: 'Corners', min: 3, max: 40, value: 12, step: 1, log: true }, amp: { label: 'Step in height', min: 0, max: 0.5, value: 0.035, log: false, step: 0.001 }, time: { label: 'Step in time', min: 0, max: 0.5, value: 0.05, step: 0.001 }, min: { label: 'Lowest pitch', min: 20, max: 1000, value: 70, log: true, unit: 'Hz' }, max: { label: 'Highest pitch', min: 40, max: 4000, value: 420, log: true, unit: 'Hz' }, voices: { label: 'Voices', min: 1, max: 5, value: 3, step: 1 }, gate: { label: 'Voices come and go', toggle: true, value: true } },
  start(a, p) { const o = a.gain(0.75); o.connect(a.reverb(1.2, { wet: 0.12 })); trail.length = 0; gs = []; ns = [0, 1, 2, 3, 4].map((k) => { const g = a.gain(0, a.pan([0, -0.7, 0.7, -0.35, 0.35][k], o)); gs.push(g); return a.node('gendy', this.q(p, k), g, 0); }); const on = [1, 1, 0, 1, 0]; a.clock((t) => { on[1 + Math.floor(Math.random() * 4)] ^= 1; gs.forEach((g, k) => g.gain.setTargetAtTime(k < p.voices && (on[k] || !p.gate) ? 0.75 / Math.sqrt(p.voices) : 0, t, 0.01)); return 0.3 + Math.random() * 2.2; }); },
  q: (p, k) => ({ points: Math.max(3, Math.round(p.pts * [1, 0.7, 1.4, 0.5, 2][k])), ampStep: p.amp, timeStep: p.time, min: p.min * [1, 2, 0.5, 3, 0.75][k], max: Math.max(p.max * [1, 2, 0.5, 3, 0.75][k], p.min * [1, 2, 0.5, 3, 0.75][k] * 1.02) }),
  live(a, p) { ns.forEach((n, k) => n.p(this.q(p, k))); },
  draw(v, p) {
    const L = 40, W = v.w - 80, y = v.h * 0.52, H = v.h * 0.4, V = v.playing && ns[0]?.view.A ? ns[0].view : (() => { const n = Math.round(p.pts); return { A: Array.from({ length: n }, (_, i) => Math.sin(i / n * 6.283) * 0.6), D: Array(n).fill(0.5) }; })(); v.legend(L, 26, ['One cycle of the first voice', INK], ['and its recent past', BLUE]); v.line([[L, y], [L + W, y]], { color: LINE });
    const lo = 1 / Math.max(p.max, p.min * 1.02), hi = 1 / p.min, len = V.D.map((d) => lo + (hi - lo) * d), tot = hi * V.A.length * 1, pts = [[L, y - V.A.at(-1) * H]]; let x = 0; V.A.forEach((q, i) => { x += len[i]; pts.push([L + x / tot * W, y - q * H]); }); if (v.playing && (!trail.length || v.t - trail.at(-1).t > 0.07)) { trail.push({ t: v.t, pts }); if (trail.length > 14) trail.shift(); } trail.forEach((q, i) => v.line(q.pts, { color: blue(0.04 + i * 0.022), width: 1 })); v.line(pts, { width: 2 }); pts.slice(1).forEach(([a, b]) => v.dot(a, b, 4, INK));
  },
});
