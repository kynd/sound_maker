import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, TAU } from '../../lib/demo.js';
import { master, echo, deg, SCALE, ROOT } from '../../lib/toys.js';

let P = [], t0 = 0; const INS = { pluck: 'Plucked strings', glass: 'Glass', vibraphone: 'Vibraphone', epiano: 'Electric piano', marimba: 'Marimba', click: 'Clicks' };
demo({
  presets: {
    'Wave and return': {}, 'Glass curtain': { ins: 'glass', count: 24, cycle: 90, slow: 30, root: 55, scale: 'whole', wash: 0.5, damp: 0.3 }, 'Three and four': { count: 7, cycle: 12, slow: 3, ins: 'marimba', root: 43, scale: 'penta', echo: 0.2 }, 'Underwater clock': { ins: 'epiano', count: 11, cycle: 80, slow: 14, rev: 1, wash: 0.65, scale: 'pure', root: 40, echo: 0.35 },
    'Comb': { ins: 'click', count: 24, cycle: 30, slow: 40, root: 57, scale: 'quarter', wash: 0.05, damp: 0.6 }, 'Large room': { ins: 'vibraphone', count: 9, cycle: 60, slow: 9, root: 38, scale: 'harm', wash: 0.8, damp: 0.1, swing: 0.5 },
  },
  controls: {
    count: { sec: 'Pendulums', label: 'Pendulums', min: 2, max: 24, value: 15, step: 1, rnd: [5, 24] }, cycle: { label: 'All meet again after', min: 5, max: 180, value: 45, log: true, unit: 's', rnd: [20, 90] }, slow: { label: 'Swings of the slowest', min: 1, max: 60, value: 15, step: 1, rnd: [5, 30] }, swing: { label: 'One side only', min: 0, max: 1, value: 0 }, shake: { label: 'Shake them', button: true }, meet: { label: 'Start together', button: true },
    ins: { sec: 'Strings', label: 'They touch', options: INS, value: 'pluck' }, scale: SCALE('penta'), root: ROOT(40), damp: { label: 'Damping', min: 0.02, max: 0.95, value: 0.35 }, rev: { label: 'Backwards', min: 0, max: 1, value: 0 },
    tide: { sec: 'Air', label: 'Loudness follows the wave', min: 0, max: 1, value: 0.4 }, echo: { label: 'Echo', min: 0, max: 0.9, value: 0.12 }, wash: { label: 'Room', min: 0, max: 1, value: 0.3 },
  },
  restart: ['count', 'cycle', 'slow'],
  start(a, p) {
    const o = master(a, 0.7), bus = a.gain(1, o); this.e = echo(a, { t: 0.375, dest: o }); this.rv = a.reverb(3.2, { dest: o, wet: 0 }); bus.connect(this.e); bus.connect(this.rv); t0 = a.now + 0.1; const n = Math.round(p.count), sh = this.sh ?? []; this.sh = null;
    P = Array.from({ length: n }, (_, k) => ({ f: (p.slow + k) / p.cycle, ph: sh[k] ?? 0, hit: -9 }));
    P.forEach((q, k) => { let c = Math.ceil((q.ph - 0.25) * 2 + 1e-6); const at = (j) => (0.25 + j / 2 - q.ph) / q.f; a.clock((t) => { const j = c++; if (!(j % 2 !== 0 && Math.random() < p.swing)) { const f = deg(p.scale, k, p.root), al = 1 - p.tide + p.tide * (0.5 + 0.5 * Math.cos((t - t0) * TAU / p.cycle * 3 - k / n * TAU)) * 1.3, z = +p.damp.toFixed(1), b = p.ins === 'pluck' ? a.tone('pluck', f, { damp: z, dur: 3 }) : p.ins === 'epiano' ? a.tone('epiano', f, { dur: 2.4 }) : p.ins === 'click' ? a.tone('noiseHit', { f: f * 4, q: 6, decay: 0.012, mode: 'band' }) : a.tone('struck', p.ins, f, { decay: 1.1 - z, hard: 0.35 }), d = Math.min(b.duration, 0.25 + (1 - p.damp) * 2.4); a.play(b, { t, dur: d, release: d * 0.35, reverse: Math.random() < p.rev, gain: 1.25 * al / Math.sqrt(n + 3) * (p.ins === 'click' ? 3 : 1), pan: n > 1 ? (k / (n - 1) - 0.5) * 1.5 : 0, dest: bus }); q.hit = t; a.mark(t, { k }); } return at(c) - at(c - 1); }, 0.1 + at(c)); });
  },
  live(a, p) { a.set(this.e.wet, p.echo * 0.8); a.set(this.e.fb, 0.2 + p.echo * 0.62); a.set(this.rv.wet, p.wash); },
  press(k, a, p) { if (k === 'shake') this.sh = Array.from({ length: 24 }, () => Math.random()); window.__demo.set('count', p.count); },
  draw(v, p) {
    const n = Math.round(p.count), L = 40, W = v.w * 0.56, y = v.h * 0.52, A = v.h * 0.36, w = W / n; v.legend(30, 26, ['Pendulums from above.', INK], ['Each crossing of the line touches a string.', BLUE]); v.line([[L, y], [L + W, y]], { color: BLUE, width: 2 }); const pts = [], t = v.playing ? v.t - t0 : p.cycle * 0.115;
    for (let k = 0; k < n; k++) { const q = P[k], f = (p.slow + k) / p.cycle, x = L + (k + 0.5) * w, z = Math.cos(TAU * (f * Math.max(0, t) + (v.playing ? q?.ph ?? 0 : 0))), Y = y - z * A, h = v.playing && q ? Math.max(0, 1 - (v.t - q.hit) * 3) * (v.t >= q.hit ? 1 : 0) : 0; v.line([[x, y - A], [x, y + A]], { color: '#efefef', width: 1 }); if (h) v.ring(x, y, 4 + (1 - h) * 16, blue(h), 2); pts.push([x, Y]); }
    v.line(pts, { color: 'rgba(52,52,52,.25)', width: 1 }); pts.forEach(([x, Y]) => v.dot(x, Y, Math.min(8, w * 0.32), INK)); const X = L + W + 36, WW = v.w - X - 30, T = 7; v.rect(X, 40, WW, v.h - 54, null, LINE); for (const m of v.recent(T)) v.dot(X + WW - m.age / T * WW, v.h - 24 - m.k / Math.max(1, n - 1) * (v.h - 76), 2.5, m.age < 0.12 ? RED : INK); const u = ((t / p.cycle) % 1 + 1) % 1; v.rect(X, v.h - 12, WW, 3, '#eee'); v.rect(X, v.h - 12, WW * u, 3, BLUE);
  },
});
