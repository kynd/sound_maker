import { demo, INK, BLUE, FAINT, LINE, TAU, mtof } from '../../lib/demo.js';

let c, m, mg, og; const N = [45, 52, 57, 60, 64, 57, 67, 62];
demo({
  controls: {
    mode: { label: 'Playing', options: { drone: 'Drone', notes: 'Notes' }, value: 'notes' },
    f: { label: 'Carrier', min: 40, max: 1200, value: 220, log: true, unit: 'Hz' }, ratio: { label: 'Modulator ratio', min: 0.1, max: 8, value: 1.41, step: 0.01 },
    index: { label: 'Modulation index', min: 0, max: 14, value: 3.2 }, dec: { label: 'Note decay', min: 0.08, max: 5, value: 1.6, log: true, unit: 's' },
  },
  restart: ['mode'],
  start(a, p) {
    if (p.mode === 'drone') { og = a.gain(0.2); c = a.osc('sine', p.f, og); mg = a.gain(0, c.frequency); m = a.osc('sine', p.f * p.ratio, mg); return; }
    a.clock((t, i) => {
      const f = p.f * mtof(N[i % 8]) / 220, g = a.gain(0), car = a.osc('sine', f, g, t), k = a.gain(0, car.frequency), mod = a.osc('sine', f * p.ratio, k, t);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.24, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, p.dec / 4);
      k.gain.setValueAtTime(p.index * f * p.ratio, t); k.gain.setTargetAtTime(p.index * f * p.ratio * 0.08, t, p.dec / 6);
      for (const o of [car, mod]) o.stop(t + p.dec * 1.6 + 0.1); a.mark(t, {}); return [0.36, 0.36, 0.18, 0.54][i % 4];
    });
  },
  live(a, p) { if (p.mode === 'drone') { a.set(c.frequency, p.f); a.set(m.frequency, p.f * p.ratio); a.set(mg.gain, p.index * p.f * p.ratio); } },
  draw(v, p) {
    const L = 30, W = v.w - 60, last = v.recent(4).at(-1), I = p.mode === 'notes' && last && v.playing ? p.index * (0.08 + 0.92 * Math.exp(-last.age / (p.dec / 6))) : p.index, A = v.h * 0.12, y1 = 40 + A, y2 = y1 + A * 2.7;
    const mod = [], car = []; for (let i = 0; i <= W; i++) { const u = i / W * 5 * TAU; mod.push([L + i, y1 - Math.sin(u * p.ratio) * A * Math.min(1, 0.12 + I / 14)]); car.push([L + i, y2 - Math.sin(u + I * Math.sin(u * p.ratio)) * A]); }
    v.legend(L, 24, ['Modulator bends the time of', BLUE], ['the carrier', INK]); v.line(mod, { color: BLUE }); v.line(car, { width: 1.8 });
    const y0 = v.h - 24, h = y0 - (y2 + A + 14), f = p.f, fm = f * p.ratio;
    for (let n = -20; n <= 20; n++) { const q = Math.abs(f + n * fm), b = Math.abs(bessel(Math.abs(n), I)); if (q > 30 && q < 16000 && b > 0.004) { const x = v.fx(q, L, W, 30); v.line([[x, y0], [x, y0 - b * h]], { color: n ? BLUE : INK, width: 2.5 }); } }
    v.line([[L, y0], [L + W, y0]], { color: LINE }); v.text('Predicted sidebands', L, y0 + 15, { size: 10, color: FAINT });
  },
});
function bessel(n, x) { let s = 0; const M = 60; for (let i = 0; i < M; i++) { const t = (i + 0.5) / M * Math.PI; s += Math.cos(n * t - x * Math.sin(t)); } return s / M; }
