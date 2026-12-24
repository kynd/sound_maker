import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, TAU } from '../../lib/demo.js';

let P = []; const drop = (p) => { P = Array.from({ length: 4 }, (_, k) => ({ L: p.len * (1 + (k - 1.5) * 0.12 * p.diff), A: 1.05, w: k, x: 1, ph: 0, lv: 0 })); }; drop({ len: 1.6, diff: 1 });
demo({
  controls: { len: { label: 'Cable length', min: 0.4, max: 4, value: 1.6, unit: 'm', log: true }, diff: { label: 'Difference in length', min: 0, max: 2, value: 1, unit: '×' }, gain: { label: 'Amplifier', min: 0.3, max: 3, value: 1.15, log: true, unit: '×' }, fric: { label: 'Air resistance', min: 0.004, max: 0.2, value: 0.025, log: true }, room: { label: 'Speaker tone', min: 120, max: 2400, value: 520, log: true, unit: 'Hz' }, again: { label: 'Let go again', button: true } },
  start(a, p) {
    drop(p); const o = a.gain(0.42); const n = P.map((_, k) => a.node('feedback', { gain: 0, freq: p.room * [1, 1.26, 0.8, 1.62][k], q: 5, delay: 0.0016 * (1 + k * 0.23), lowGain: 0, low: 60, drive: 1.3, bias: 0.05, starve: 0.2 }, a.pan(k / 1.5 - 1, o))); this.n = n; const dt = 0.012;
    a.clock((t) => { P.forEach((q, k) => { const w = Math.sqrt(9.81 / q.L); q.ph += w * dt * (1 - q.A * q.A / 16); q.A *= Math.exp(-p.fric * dt * 2.4); q.x = q.A * Math.cos(q.ph); const d = Math.abs(q.x) * q.L, near = 1 / (1 + (d / 0.16) ** 2); q.near = near; n[k].p({ gain: p.gain * (0.25 + 2.7 * near), freq: p.room * [1, 1.26, 0.8, 1.62][k] * (1 - 0.05 * Math.min(1, d)), delay: 0.0016 * (1 + k * 0.23) + d * 0.0006 }); q.lv += ((near > 0.35 ? 1 : 0) - q.lv) * 0.3; }); return dt; });
  },
  press(k, a, p) { drop(p); },
  live(a, p, k) { if (k === 'len' || k === 'diff') P.forEach((q, i) => { q.L = p.len * (1 + (i - 1.5) * 0.12 * p.diff); }); },
  draw(v, p) {
    const cw = v.w / 4, top = 44, gy = v.h - 34, LL = gy - top - 26, mx = Math.max(...P.map((q) => q.L)); v.text('A microphone howls when it passes over its loudspeaker', 30, 26, { color: INK }); v.line([[30, top], [v.w - 30, top]], { width: 3 });
    P.forEach((q, k) => { const cx = cw * (k + 0.5), l = LL * (0.75 + 0.25 * q.L / mx), an = q.x * 0.75, x = cx + Math.sin(an) * l * Math.min(1, cw * 0.48 / (l * 0.68)), y = top + Math.cos(an) * l, hot = v.playing ? q.near ?? 0 : 0; for (let r = 0; r < 3; r++) if (hot > 0.2) v.ring(cx, gy - 4, 16 + r * 13 + (v.t * 60 % 13), blue(hot * (0.6 - r * 0.18)), 2); v.line([[cx, top], [x, y]], { width: 1.5 }); v.line([[cx - 26, gy + 14], [cx + 26, gy + 14], [cx + 16, gy - 4], [cx - 16, gy - 4]], { fill: hot > 0.35 ? BLUE : '#ddd', color: INK, close: true, width: 1.2 }); v.dot(x, y, 9, hot > 0.35 ? RED : INK); });
  },
});
