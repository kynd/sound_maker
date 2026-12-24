import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';
import { master, S } from '../../lib/toys.js';

const C = [INK, BLUE, RED], RT = [1, 1.41, 0.63]; let ns = [], cab = [], m = [[0, 1, 0], [0, 0, 1], [1, 0, 0]], geo = [], kick; const RING = [[0, 1, 0], [0, 0, 1], [1, 0, 0]];
demo({
  sample: 'drums', restartOnSample: false,
  presets: {
    'Fed by a drummer': {}, 'Self-sufficient': { feed: 0, gain: 4.5, sag: 1.4, cross: 0.6, drift: 0.6, cab: [[0, 1, 1], [1, 0, 1], [1, 1, 0]] }, 'Bass creature': { freq: 95, gain: 4, low: 2, delay: 6, feed: 0.5, sag: 1.6, cross: 0.4 }, 'Birds in the mixer': { freq: 3400, spread: 1.4, gain: 5, delay: 0.2, sag: 1.9, feed: 0.25, drift: 0.9, cross: 0.5, dry: 0 },
    'Rock with a pulse': { sample: 'gravel', freq: 420, q: 4, gain: 2.6, delay: 24, feed: 0.9, sag: 1.2, dry: 0.15 }, 'A voice falls in': { sample: 'voice', freq: 700, gain: 2.2, q: 2.5, delay: 45, feed: 0.8, cross: 0.75, dry: 0.3, sag: 0.8, cab: [[0, 1, 0], [1, 0, 1], [0, 1, 0]] },
  },
  controls: {
    feed: { label: 'Fed into the loops', min: 0, max: 1, value: 0.55 }, dry: { label: 'Heard directly', min: 0, max: 1, value: 0.25, rnd: [0, 0.5] }, speed: { label: 'Its speed', min: 0.25, max: 2, value: 1, log: true, unit: '×' },
    gain: { sec: 'Loops', label: 'Loop gain', min: 0.3, max: 12, value: 3, log: true, unit: '×', rnd: [1.5, 7] }, freq: { label: 'Filter', min: 40, max: 7000, value: 340, log: true, unit: 'Hz', rnd: [80, 3000] }, spread: { label: 'Loops differ', min: 0, max: 2, value: 1 }, q: { label: 'Narrowness', min: 0.3, max: 12, value: 1.8, log: true }, delay: { label: 'Loop delay', min: 0.05, max: 200, value: 3, log: true, unit: 'ms' }, low: { label: 'Bass gain', min: 0, max: 4, value: 0.8 }, sag: { label: 'Tires when loud', min: 0, max: 2, value: 1.2, rnd: [0.4, 2] },
    cross: { sec: 'Cables', label: 'Level of the cables', min: 0, max: 1, value: 0.45 }, travel: { label: 'Cables are long', min: 3, max: 900, value: 40, log: true, unit: 'ms' }, drift: { label: 'Knobs drift', min: 0, max: 1, value: 0.35 }, room: { label: 'Room', min: 0, max: 1, value: 0.15 }, patch: { label: 'Patch at random', button: true },
  },
  onPreset(x) { m = (x.cab ?? RING).map((r) => [...r]); }, onShuffle() { this.press('patch'); }, press() { m = m.map((r, i) => r.map((_, j) => i !== j && Math.random() < 0.5 ? 1 : 0)); },
  q: (p, k) => { const r = RT[k] ** p.spread; return { gain: p.gain, freq: p.freq * r, q: p.q, delay: p.delay / 1000 / r, lowGain: p.low, low: 80, drive: 1.5, bias: 0.1, starve: p.sag }; },
  start(a, p) {
    const o = master(a, 0.62), bus = a.gain(1, a.filter('highpass', 30, 0.6, o)); this.rv = a.reverb(2, { dest: o, wet: 0 }); bus.connect(this.rv); this.fd = a.gain(0, null); this.dr = a.gain(0, bus); kick = null; const play = () => { kick?.stop?.(); kick = a.play(a.sample, { loop: true, dest: this.fd }); kick.connect(this.dr); kick.playbackRate.value = p.speed; }; this.play = play; play(); this.smp = a.sample; ns = [0, 1, 2].map((k) => { const n = a.node('feedback', this.q(p, k), a.pan([0, -0.75, 0.75][k], bus)); this.fd.connect(n); return n; });
    cab = [0, 1, 2].map((i) => [0, 1, 2].map((j) => { if (i === j) return null; const g = a.gain(0, null), d = a.delay(0.04, null, 1); ns[i].connect(d).connect(g).connect(ns[j]); return { g, d }; }));
    a.clock((t) => { ns.forEach((n, k) => { const w = p.drift; if (w > 0.01) { const z = this.q(p, k); n.p({ freq: z.freq * 2 ** (w * (Math.sin(t * (0.17 + k * 0.05) + k) + 0.6 * Math.sin(t * (0.41 + k * 0.03)))), gain: z.gain * (1 + 0.4 * w * Math.sin(t * 0.29 + k * 2)) }); } }); cab.forEach((r, i) => r.forEach((c, j) => { if (c) { c.g.gain.setTargetAtTime(m[i][j] * p.cross * (i < j ? 0.8 : -0.8), t, 0.04); c.d.delayTime.setTargetAtTime(p.travel / 1000 * (1 + (i + j) * 0.21) / 1.7, t, 0.15); } })); return 0.05; });
  },
  live(a, p, k) { if (a.sample !== this.smp) { this.smp = a.sample; this.play(); } ns.forEach((n, i) => n.p(this.q(p, i))); a.set(this.fd.gain, p.feed ** 2 * 1.1); a.set(this.dr.gain, p.dry * 0.9); a.set(this.rv.wet, p.room); kick?.playbackRate.setTargetAtTime(p.speed, a.now, 0.03); },
  pointer(t, x, y) { if (t !== 'down') return; const g = geo.find((q) => Math.hypot(q.x - x, q.y - y) < 20); if (g) m[g.i][g.j] = m[g.i][g.j] ? 0 : 1; },
  draw(v, p) {
    const cx = v.w * 0.3, cy = v.h * 0.55, R = Math.min(v.h * 0.29, v.w * 0.17), P = [0, 1, 2].map((k) => [cx + Math.sin(k * 2.0944) * R * 1.35, cy - Math.cos(k * 2.0944) * R * 0.98]); v.text('Three loops and six cables. A click on a dot connects or cuts a cable.', 30, 26, { color: INK }); geo = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) { const [ax, ay] = P[i], [bx, by] = P[j], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), nx = -dy / l * 16, ny = dx / l * 16, o = m[i][j], x1 = ax + dx * 0.27 + nx, y1 = ay + dy * 0.27 + ny, x2 = ax + dx * 0.73 + nx, y2 = ay + dy * 0.73 + ny; v.line([[x1, y1], [x2, y2]], { color: o ? C[i] : '#e2e2e2', width: o ? 1 + p.cross * 4 : 1 }); const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; v.dot(mx, my, 6, o ? C[i] : '#fff'); v.ring(mx, my, 6, o ? C[i] : '#bbb', 1.5); if (o) { const u = v.playing ? (v.t * 0.9 + i * 0.3) % 1 : 0.85; v.dot(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, 3, C[i]); } geo.push({ x: mx, y: my, i, j }); }
    P.forEach(([x, y], k) => { const tr = v.playing && ns[k]?.view.trace, at = ns[k]?.view.at ?? 0, r = R * 0.36; v.dot(x, y, r, '#fff'); v.ring(x, y, r, C[k], 1.5); if (tr) v.line(Array.from({ length: 400 }, (_, i) => [x + tr[(at + i) & 511] * r * 0.95, y - tr[(at + i + 13) & 511] * r * 0.95]), { color: C[k], width: 0.8 }); });
    const X = v.w * 0.6, W = v.w - X - 30, h = (v.h - 60) / 3; ns.length && v.playing ? ns.forEach((n, k) => { const t = n.view.trace, at = n.view.at ?? 0, y = 44 + h * k + h / 2; v.line([[X, y], [X + W, y]], { color: LINE }); if (t) v.line(Array.from({ length: 512 }, (_, i) => [X + i / 511 * W, y - t[(at + i) & 511] * h * 0.42]), { color: C[k], width: 1.2 }); }) : C.forEach((c, k) => v.line([[X, 44 + h * (k + 0.5)], [X + W, 44 + h * (k + 0.5)]], { color: c, width: 1 }));
  },
});
