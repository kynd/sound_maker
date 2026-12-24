import { demo, INK, BLUE, RED, FAINT, LINE, blue, TAU, modal } from '../../lib/demo.js';
import { master, echo, euclid, deg, SCALE, ROOT, steps } from '../../lib/toys.js';

const C = [INK, BLUE, RED, '#2f8f83'], H = ['h1', 'h2', 'h3', 'h4'], LEN = { same: [16, 16, 16, 16], near: [16, 15, 14, 13], odd: [16, 12, 10, 7], prime: [13, 11, 7, 5] }; let pat = [], made = ['', '', '', ''], geo = null;
const fill = (p, force) => H.forEach((h, k) => { const n = LEN[p.lens][k], key = n + ':' + Math.round(p[h]); if (force || made[k] !== key) { made[k] = key; pat[k] = euclid(n, Math.min(n, Math.round(p[h])), k * 3); } });
demo({
  presets: {
    'Four taps': {}, 'Glass insects': { lens: 'prime', h1: 5, h2: 6, h3: 3, h4: 2, root: 60, oct: 3, ring: 0.25, width: 0.05, scale: 'whole', step: 0.09, echo: 0.35 }, 'Dub room': { lens: 'odd', h1: 3, h2: 2, h3: 3, h4: 1, root: 36, ring: 0.6, width: 1.6, echo: 0.72, step: 0.15, scale: 'minor', beat: 3 },
    'Long bells': { lens: 'near', h1: 2, h2: 1, h3: 2, h4: 1, root: 48, ring: 4, width: 0.4, step: 0.2, scale: 'pure', bend: 0.35, echo: 0.3 }, 'Swarm': { lens: 'prime', h1: 13, h2: 11, h3: 7, h4: 5, step: 0.052, ring: 0.09, width: 0.1, oct: 3.5, scale: 'quarter', echo: 0.2 }, 'Only edges': { ring: 0.03, width: 3.2, dry: 1, h1: 7, h2: 4, h3: 5, h4: 3, lens: 'odd', step: 0.1, echo: 0.1 },
  },
  controls: {
    step: { sec: 'Rhythm', label: 'Length of a step', min: 0.04, max: 0.4, value: 0.125, log: true, unit: 's', rnd: [0.07, 0.24] }, lens: { label: 'Steps around each ring', options: { same: '16, 16, 16, 16', near: '16, 15, 14, 13', odd: '16, 12, 10, 7', prime: '13, 11, 7, 5' }, value: 'odd' },
    ...Object.fromEntries([5, 4, 3, 2].map((n, i) => [H[i], { label: `Clicks on ring ${i + 1}`, min: 0, max: 16, value: n, step: 1, rnd: [1, 8] }])), beat: { label: 'Accent every', min: 1, max: 9, value: 4, step: 1, unit: 'steps' },
    width: { sec: 'Click', label: 'Width of a click', min: 0.03, max: 6, value: 0.3, log: true, unit: 'ms' }, dry: { label: 'Bare click', min: 0, max: 1, value: 0.35 }, ring: { label: 'Object rings for', min: 0.02, max: 6, value: 0.5, log: true, unit: 's' }, bend: { label: 'Out of tune inside', min: 0, max: 1, value: 0.12 },
    scale: { sec: 'Pitch', ...SCALE('minor') }, root: ROOT(45), oct: { label: 'Range', min: 0, max: 4, value: 2, unit: 'octaves', step: 0.5 }, echo: { label: 'Echo', min: 0, max: 0.9, value: 0.3 },
  },
  restart: ['lens'],
  tone(a, f, p) { // A rectangular click of width w excites each mode by |sin(pi f w)|
    const w = p.width / 1000, R = [1, 2 + p.bend * 0.76, 3 + p.bend * 2.4, 4.2 + p.bend * 4.7], key = ['cg', f, p.width.toFixed(2), p.ring.toFixed(2), p.bend.toFixed(2)].join(); if (a.cache.has(key)) return a.cache.get(key);
    const m = R.map((r, i) => ({ f: f * r, a: (0.02 + Math.abs(Math.sin(Math.PI * f * r * w))) / (1 + i * 0.7), d: Math.max(0.012, p.ring / (1 + i * 0.8)) })); const b = a.buffer(modal(a.sr, m, { dur: Math.min(5, p.ring * 1.1 + 0.05), attack: 0.0004 })); a.cache.set(key, b); return b;
  },
  start(a, p) {
    fill(p); const o = master(a, 0.8), e = this.e = echo(a, { t: p.step * 3, dest: o }); const bus = a.gain(1, o); bus.connect(e); let near = 0;
    a.clock((t, i) => { const n = steps(p.scale, p.oct); for (let k = 0; k < 4; k++) { const s = i % LEN[p.lens][k]; if (!pat[k][s]) continue; const j = Math.round((k + (s * (k + 2)) % 5 / 5) / 4 * n), f = deg(p.scale, j, p.root), acc = i % Math.round(p.beat) === 0 ? 1 : 0.6, pan = [-0.3, 0.5, -0.7, 0.75][k]; a.play(this.tone(a, f, p), { t, attack: 0, gain: 0.42 * acc, pan, dest: bus }); if (p.dry) { const w = Math.max(1, Math.round(p.width / 1000 * a.sr)), key = 'px' + w; if (!a.cache.has(key)) a.cache.set(key, a.buffer(new Float32Array(w + 2).fill(1, 0, w))); a.play(a.cache.get(key), { t, attack: 0, release: 0, gain: 0.4 * p.dry * acc, pan, dest: bus }); } a.mark(t, { k, s }); } near = i; return p.step; });
  },
  live(a, p) { fill(p); a.set(this.e.wet, p.echo * 0.8); a.set(this.e.fb, 0.25 + p.echo * 0.62); a.set(this.e.dt, p.step * 3, 0.1); },
  pointer(t, x, y, a, v) { if (t !== 'down' || !geo) return; let best = null, bd = 18; geo.forEach((q) => { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } }); if (best) pat[best.k][best.s] = !pat[best.k][best.s]; },
  draw(v, p) {
    fill(p); const cx = v.w / 2, cy = v.h / 2 + 12, R = v.h * 0.44; v.text('Four rings of steps. A click plants or removes one.', 30, 26, { color: INK }); geo = []; const ev = v.recent(0.35), st = v.recent(1);
    for (let k = 0; k < 4; k++) { const n = LEN[p.lens][k], r = R * (1 - k * 0.21), rx = r * Math.min(1.9, v.w * 0.45 / R); const pts = Array.from({ length: 91 }, (_, i) => [cx + Math.cos(i / 90 * TAU) * rx, cy + Math.sin(i / 90 * TAU) * r]); v.line(pts, { color: LINE, width: 1 }); for (let s = 0; s < n; s++) { const an = s / n * TAU - TAU / 4, x = cx + Math.cos(an) * rx, y = cy + Math.sin(an) * r, hit = ev.filter((m) => m.k === k && m.s === s).at(-1); geo.push({ x, y, k, s }); if (hit) { v.ring(x, y, 7 + hit.age * 60, blue(0.6 - hit.age * 1.6), 1.5); } v.dot(x, y, pat[k][s] ? (hit ? 8 : 5.5) : 2, pat[k][s] ? C[k] : '#ccc'); } }
  },
});
