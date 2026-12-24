import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';
import { master, echo, deg, SCALE, ROOT, S } from '../../lib/toys.js';

const N = 32; let row = [], rows = [], geo = null; const seed = (k) => { row = Array.from({ length: N }, (_, i) => k === 'one' ? +(i === 16) : k === 'half' ? +(i % 2 === 0 && i > 8 && i < 24) : +(Math.random() < 0.3)); rows = []; }; seed('one');
const INS = { slice: 'Slices of the sound', pluck: 'Strings', sine: 'Sine tones', click: 'Clicks', glass: 'Glass', marimba: 'Marimba' };
demo({
  sample: 'epiano', restartOnSample: false,
  presets: {
    'Triangles': {}, 'Rule 30, unpredictable': { rule: '30', ins: 'sine', step: 0.09, scale: 'whole', oct: 4, len: 0.8, max: 5, echo: 0.3, root: 45 }, 'Little gliders': { rule: '110', ins: 'marimba', step: 0.13, scale: 'minor', root: 36, max: 4, seed: 'some' }, 'Traffic': { rule: '184', ins: 'click', step: 0.07, scale: 'quarter', max: 8, seed: 'some', only: false, len: 0.3, root: 50 },
    'Sample weaving': { rule: '150', ins: 'slice', sample: 'voice', step: 0.16, max: 4, len: 1.4, flip: 0.05, wash: 0.4 }, 'Slow crystals': { rule: '60', ins: 'glass', step: 0.38, scale: 'pure', root: 55, max: 3, wash: 0.8, echo: 0.4 },
  },
  controls: {
    rule: { sec: 'Rule', label: 'Rule', options: Object.fromEntries([30, 45, 60, 73, 90, 105, 110, 150, 184].map((r) => [r, 'Rule ' + r])), value: '90' }, step: { label: 'Length of a row', min: 0.04, max: 0.6, value: 0.15, log: true, unit: 's', rnd: [0.08, 0.35] }, flip: { label: 'Mistakes', min: 0, max: 0.3, value: 0.01, rnd: [0, 0.06] }, seed: { label: 'Starts from', options: { one: 'One cell', half: 'A pattern', some: 'Random cells' }, value: 'one' }, only: { label: 'Only newborn cells sound', toggle: true, value: true }, max: { label: 'Notes at once', min: 1, max: 12, value: 4, step: 1 }, neu: { label: 'Start again', button: true },
    ins: { sec: 'Notes', label: 'A cell plays', options: INS, value: 'pluck' }, scale: SCALE('penta'), root: ROOT(40), oct: { label: 'Range', min: 1, max: 5, value: 3.5, step: 0.5, unit: 'octaves' }, len: { label: 'Length of a note', min: 0.05, max: 3, value: 1, log: true, unit: '×' }, echo: { label: 'Echo', min: 0, max: 0.9, value: 0.15 }, wash: { label: 'Room', min: 0, max: 1, value: 0.2 },
  },
  onPreset(x, n, a, p) { seed(p.seed); }, onShuffle() { this.re = true; }, press(k, a, p) { seed(p.seed); },
  start(a, p) {
    if (this.re) { seed(p.seed); this.re = false; } const o = master(a, 0.8), bus = a.gain(1, o); this.e = echo(a, { t: p.step * 3, dest: o }); this.rv = a.reverb(2.6, { dest: o, wet: 0 }); bus.connect(this.e); bus.connect(this.rv); let prev = Array(N).fill(0), dead = 0;
    a.clock((t) => {
      const now = row, on = []; for (let i = 0; i < N; i++) if (now[i] && (!p.only || !prev[i])) on.push(i); const sel = on.map((i) => [Math.random(), i]).sort((x, y) => x[0] - y[0]).slice(0, Math.round(p.max)).map((q) => q[1]), g = 0.5 / Math.sqrt(Math.max(1, sel.length));
      for (const i of sel) { const u = i / (N - 1), pan = u * 1.5 - 0.75, f = deg(p.scale, Math.round(u * p.oct * 12 * 0.42 * (p.scale === 'quarter' ? 4.6 : 1)), p.root), d = Math.max(0.05, p.step * 2.2 * p.len); if (p.ins === 'slice') { const D = a.sample.duration, r = 2 ** Math.round(S(0.8)); a.play(a.sample, { t, offset: u * Math.max(0, D - d * r - 0.02), dur: d, rate: r, attack: 0.004, release: d * 0.5, gain: g * 1.35, pan, dest: bus }); } else if (p.ins === 'sine') a.blip(f, { t, dur: d * 1.4, gain: g * 0.75, attack: 0.008, pan, dest: bus }); else { const b = p.ins === 'pluck' ? a.tone('pluck', f, { damp: 0.4, dur: 2.5 }) : p.ins === 'click' ? a.tone('noiseHit', { f: clamp(f * 5, 200, 12000), q: 5, decay: 0.015, mode: 'band' }) : a.tone('struck', p.ins, f, { hard: 0.35, decay: 0.8 }); a.play(b, { t, dur: Math.max(0.06, d * 2), release: d, gain: g * (p.ins === 'click' ? 1.9 : 1.15), pan, dest: bus }); } }
      rows.push({ t, c: [...now], s: new Set(sel) }); if (rows.length > 40) rows.shift(); prev = now; row = now.map((_, i) => { const k = now[(i - 1 + N) % N] * 4 + now[i] * 2 + now[(i + 1) % N]; return ((+p.rule >> k) & 1) ^ +(Math.random() < p.flip * 0.25); }); const s = row.reduce((x, y) => x + y, 0); dead = s === 0 || s === N || row.every((x, i) => x === now[i]) ? dead + 1 : 0; if (dead > 3) { if (s === N) row = row.map(() => 0); row[Math.floor(Math.random() * N)] ^= 1; dead = 0; } return p.step;
    });
  },
  live(a, p, k) { a.set(this.e.wet, p.echo * 0.8); a.set(this.e.fb, 0.2 + p.echo * 0.62); a.set(this.e.dt, p.step * 3, 0.1); a.set(this.rv.wet, p.wash); if (k === 'seed') seed(p.seed); },
  pointer(t, x, y, a, v) { if (!geo || t === 'up') return; const i = Math.floor((x - geo.x) / geo.w); if (i >= 0 && i < N) { if (t === 'down') this.pen = row[i] ? 0 : 1; row[i] = this.pen; } },
  draw(v, p) {
    const x0 = 30, W = v.w * 0.7, w = W / N, R = 17, y0 = 40, h = (v.h - 52) / R; geo = { x: x0, w }; v.text('A new row grows from the last one. The picture can be drawn on.', x0, 26, { color: INK }); let show = v.playing ? rows.filter((r) => r.t <= v.t).slice(-R) : []; if (!show.length) { let c = Array.from({ length: N }, (_, i) => +(i === 16)); show = Array.from({ length: R }, () => { const q = { c }; c = c.map((_, i) => (+p.rule >> (c[(i - 1 + N) % N] * 4 + c[i] * 2 + c[(i + 1) % N])) & 1); return q; }); }
    show.forEach((r, k) => { const y = y0 + (R - show.length + k) * h, last = k === show.length - 1; r.c.forEach((c, i) => { if (c) v.rect(x0 + i * w + 0.5, y + 0.5, w - 1, h - 1, r.s?.has(i) ? (last ? RED : blue(0.35 + 0.6 * k / show.length)) : `rgba(52,52,52,${0.08 + 0.2 * k / show.length})`); }); }); v.rect(x0, y0, W, h * R, null, LINE);
    const X = x0 + W + 36, cw = Math.min(12, (v.w - X - 30) / 8), rh = (v.h - 60) / 8; v.text('The rule', X, 34, { size: 11 }); for (let k = 7; k >= 0; k--) { const y = y0 + 6 + (7 - k) * rh; for (let b = 0; b < 3; b++) v.rect(X + b * (cw + 1), y, cw, cw, (k >> (2 - b)) & 1 ? INK : '#fff', '#999'); v.line([[X + cw * 3 + 9, y + cw / 2], [X + cw * 3 + 21, y + cw / 2]], { color: '#999', width: 1 }); v.rect(X + cw * 3 + 28, y, cw, cw, (+p.rule >> k) & 1 ? BLUE : '#fff', '#999'); }
  },
});
