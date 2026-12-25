import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, modal } from '../../lib/demo.js';
import { master, echo, deg, SCALE, ROOT, steps, S, euclid, MATERIALS as NM, mix } from '../../lib/toys.js';

let box, pos = null, cur = [0, 0, 1, 2, 4, 3];
demo({
  presets: {
    'Something in between': {}, 'Wood that is not wood': { x: 0.45, y: 0.55, ring: 0.35, hard: 0.35, hits: 9, step: 0.12, scale: 'hira', echo: 0.15 }, 'Slow bells of rubber': { x: 0.75, y: 0.9, ring: 1.6, hard: 0.15, step: 0.3, hits: 5, root: 34, swell: 0.4, wash: 0.6 },
    'Travelling workshop': { roam: 0.9, hits: 11, step: 0.14, scat: 0.25, scale: 'penta', echo: 0.3 }, 'Every blow another thing': { scat: 1, x: 0.5, y: 0.5, step: 0.1, hits: 12, ring: 0.6, oct: 3, scale: 'quarter', echo: 0.2 }, 'Glass breath': { x: 1, y: 0.35, swell: 1, ring: 1.2, step: 0.42, hits: 8, wash: 0.8, scale: 'pure', root: 50 },
  },
  controls: {
    x: { sec: 'Material', label: 'Left to right', min: 0, max: 1, value: 0.4 }, y: { label: 'Top to bottom', min: 0, max: 1, value: 0.3 }, scat: { label: 'Every blow differs', min: 0, max: 1, value: 0.08 }, roam: { label: 'Wanders by itself', min: 0, max: 1, value: 0.25 }, ring: { label: 'Ringing', min: 0.05, max: 3, value: 1, log: true, unit: '×' },
    hard: { sec: 'Blow', label: 'Hardness of the mallet', min: 0, max: 1, value: 0.5 }, swell: { label: 'Swell, no blow', min: 0, max: 1, value: 0 }, step: { label: 'Length of a step', min: 0.05, max: 0.8, value: 0.17, log: true, unit: 's', rnd: [0.09, 0.4] }, hits: { label: 'Blows in 16 steps', min: 1, max: 16, value: 10, step: 1 }, turn: { label: 'Melody changes', min: 0, max: 1, value: 0.15 },
    scale: { sec: 'Pitch', ...SCALE('penta') }, root: ROOT(45), oct: { label: 'Range', min: 0.5, max: 4, value: 2, step: 0.5, unit: 'octaves' }, echo: { label: 'Echo', min: 0, max: 0.9, value: 0.15 }, wash: { label: 'Room', min: 0, max: 1, value: 0.25 },
  },
  tone(a, f, x, y, p) { const q = (z) => Math.round(z * 12) / 12, X = q(x), Y = q(y), key = ['mm', f, X, Y, p.ring.toFixed(1), p.hard.toFixed(1)].join(); if (a.cache.has(key)) return a.cache.get(key); const m = mix(X, Y).map((o, i) => ({ f: f * o.r, a: Math.exp(-i * (1.1 - p.hard)), d: Math.max(0.02, o.d * p.ring) })), b = a.buffer(modal(a.sr, m, { dur: Math.min(4.5, Math.max(...m.map((o) => o.d)) + 0.08), noise: p.hard * 0.15 })); a.cache.set(key, b); return b; },
  start(a, p) {
    const o = master(a, 0.8), bus = a.gain(1, o); this.e = echo(a, { t: p.step * 3, dest: o }); this.rv = a.reverb(2.6, { dest: o, wet: 0, bright: 0.45 }); bus.connect(this.e); bus.connect(this.rv); let mel = Array.from({ length: 16 }, () => Math.random());
    a.clock((t, i) => { const s = i % 16; if (Math.random() < p.turn * 0.5) mel[Math.floor(Math.random() * 16)] = Math.random(); const w = p.roam, cx = clamp(p.x + w * 0.55 * Math.sin(t * 0.31) * Math.cos(t * 0.13)), cy = clamp(p.y + w * 0.55 * Math.sin(t * 0.23 + 1)); pos = [cx, cy]; if (euclid(16, Math.round(p.hits))[s]) { const x = clamp(cx + S(p.scat) * 0.6), y = clamp(cy + S(p.scat) * 0.6), f = deg(p.scale, Math.round(mel[s] * steps(p.scale, p.oct)), p.root), b = this.tone(a, f, x, y, p), acc = s % 4 ? 0.7 : 1, sw = p.swell * Math.min(0.5, p.step * 2.5); a.play(b, { t, attack: sw, dur: Math.min(b.duration, 3.5), release: 0.3, gain: 0.46 * acc * (1 + p.swell * 0.9), pan: mel[s] * 1.2 - 0.6, dest: bus }); a.mark(t, { x, y, f }); } return p.step; });
  },
  live(a, p) { a.set(this.e.wet, p.echo * 0.8); a.set(this.e.fb, 0.2 + p.echo * 0.62); a.set(this.e.dt, p.step * 3, 0.1); a.set(this.rv.wet, p.wash); },
  pointer(t, x, y) { if (t === 'up' || !box) return; const u = (x - box.x) / box.w, w = (y - box.y) / box.h; if (u < -0.1 || u > 1.1) return; window.__demo.set('x', clamp(u)); window.__demo.set('y', clamp(w)); },
  draw(v, p) {
    const s = v.h - 74, x0 = 40, y0 = 48, w = Math.min(s * 1.35, v.w * 0.44); box = { x: x0, y: y0, w, h: s }; const [cx, cy] = v.playing && pos ? pos : [p.x, p.y], P = (x, y) => [x0 + x * w, y0 + y * s]; v.text('Four materials and everything between them. The point can be dragged.', 30, 26, { color: INK }); v.rect(x0, y0, w, s, '#fafafa', LINE); for (let i = 1; i < 4; i++) { v.line([P(i / 4, 0), P(i / 4, 1)], { color: LINE, width: 1 }); v.line([P(0, i / 4), P(1, i / 4)], { color: LINE, width: 1 }); }
    NM.forEach((n, i) => v.text(n, x0 + (i % 2 ? w - 8 : 8), y0 + (i > 1 ? s - 10 : 18), { align: i % 2 ? 'right' : 'left', color: INK })); for (const m of v.recent(1.5)) { const [x, y] = P(m.x, m.y); v.ring(x, y, 5 + m.age * 22, blue(0.6 * (1 - m.age / 1.5)), 1.5); } v.dot(...P(p.x, p.y), 5, '#c5c5c5'); v.dot(...P(cx, cy), 8, RED);
    const X = x0 + w + 46, W = v.w - X - 30, L = Math.log2, m = v.recent(2).at(-1), md = mix(m?.x ?? cx, m?.y ?? cy), f = m?.f ?? 130; v.text('Overtones of the last blow: where they lie and how long they ring', X, y0 + 4 - 12 + 2, { size: 11 }); const FX = (r) => X + 6 + (L(r) + 1) / 6.7 * (W - 12); for (const r of [1, 2, 4, 8, 16, 32]) { v.line([[FX(r), y0 + 8], [FX(r), y0 + s - 14]], { color: '#f0f0f0', width: 1 }); v.text(r + '×', FX(r), y0 + s, { size: 10, color: FAINT, align: 'center' }); }
    md.forEach((o, i) => { const e = m ? Math.exp(-m.age * 6.9 / Math.max(0.05, o.d * p.ring)) : 1, h = clamp((Math.log10(o.d * p.ring) + 2) / 3) * (s - 40), a1 = Math.exp(-i * (1.1 - p.hard) * 0.5); v.line([[FX(o.r), y0 + s - 14], [FX(o.r), y0 + s - 14 - h]], { color: `rgba(52,52,52,${0.12 + a1 * 0.25})`, width: 4 }); v.line([[FX(o.r), y0 + s - 14], [FX(o.r), y0 + s - 14 - h * e]], { color: BLUE, width: 4 }); });
  },
});
