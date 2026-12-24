import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, TAU } from '../../lib/demo.js';
import { master, echo, deg, SCALE, ROOT, steps, pick, S } from '../../lib/toys.js';

let scr = [], dust = [], geo = null, spin = 0; const RND = (n) => Array.from({ length: n }, () => ({ an: Math.random(), r: Math.random() })); scr = RND(5);
const INS = { pluck: 'Plucked string', glass: 'Glass', vibraphone: 'Vibraphone', piano: 'Piano', click: 'Only the click', mix: 'A bit of each' };
demo({
  presets: {
    'Old record': {}, 'Rain on glass': { ins: 'glass', dens: 14, rpm: 10, root: 57, scale: 'hira', oct: 2.5, decay: 0.8, echo: 0.25, wash: 0.5 }, 'Music box in dust': { ins: 'vibraphone', dens: 1.2, rpm: 33, scale: 'penta', root: 57, scratch: 9, decay: 0.7, wash: 0.35, noise: 0.5 },
    'Sandstorm': { ins: 'mix', dens: 45, gust: 1, rpm: 20, scale: 'quarter', oct: 4, decay: 0.12, echo: 0.3, wash: 0.2 }, 'Backwards garden': { ins: 'pluck', dens: 7, gust: 0.15, rev: 0.85, decay: 1.6, wash: 0.65, echo: 0.4, scale: 'pure', root: 40 }, 'Locked scratch': { ins: 'piano', dens: 0.2, rpm: 78, scratch: 7, scale: 'minor', root: 36, oct: 3, decay: 0.5, echo: 0.1 },
  },
  controls: {
    dens: { sec: 'Dust', label: 'Dust', min: 0.05, max: 80, value: 5, log: true, unit: 'per second', rnd: [0.5, 25] }, gust: { label: 'Comes in gusts', min: 0, max: 1, value: 0.4 }, rpm: { label: 'Turntable', min: 3, max: 120, value: 33, log: true, unit: 'rpm', rnd: [8, 80] }, scratch: { label: 'Scratches', min: 0, max: 16, value: 5, step: 1 }, noise: { label: 'Surface noise', min: 0, max: 1, value: 0.25 },
    ins: { sec: 'Harp', label: 'Each click plays', options: INS, value: 'pluck' }, scale: SCALE('penta'), root: ROOT(45), oct: { label: 'Range', min: 0.5, max: 4, value: 2.5, step: 0.5, unit: 'octaves' }, decay: { label: 'Ringing', min: 0.05, max: 3, value: 0.8, log: true, unit: '×' }, rev: { label: 'Backwards', min: 0, max: 1, value: 0.08 },
    echo: { sec: 'Air', label: 'Echo', min: 0, max: 0.9, value: 0.2 }, time: { label: 'Echo time', min: 0.03, max: 1.2, value: 0.34, log: true, unit: 's' }, wash: { label: 'Room', min: 0, max: 1, value: 0.3 },
  },
  onPreset() { scr = RND(16); }, onShuffle() { scr = RND(16); },
  hit(a, p, t, r, loud, an) {
    const i = Math.round(r * steps(p.scale, p.oct)), f = deg(p.scale, i, p.root), k = p.ins === 'mix' ? pick(['pluck', 'glass', 'vibraphone', 'piano', 'click']) : p.ins, q = Math.max(0.05, Math.round(p.decay * 20) / 20); a.play(a.tone('noiseHit', { f: 2500, q: 0.7, decay: 0.002, mode: 'band' }), { t, gain: 0.25 * loud, rate: 0.6 + r, attack: 0, pan: S(0.6), dest: this.bus }); a.mark(t, { r, an, loud }); if (k === 'click') return;
    const b = k === 'pluck' ? a.tone('pluck', f, { damp: clamp(0.62 - q * 0.2, 0.05, 0.9), dur: Math.min(4, 0.3 + q * 1.8), bright: 0.5 }) : k === 'piano' ? a.tone('piano', f, { dur: Math.min(5, 0.4 + q * 2.5), vel: 0.5 }) : a.tone('struck', k, f, { decay: q * (k === 'glass' ? 1 : 0.5), hard: 0.35 }), d = Math.min(b.duration, 0.12 + q * 2.4), rev = Math.random() < p.rev; a.play(b, { t, dur: d, release: d * 0.4, reverse: rev, gain: 0.4 * loud * (rev ? 1.5 : 1), pan: r * 1.4 - 0.7, dest: this.bus });
  },
  start(a, p) {
    const o = master(a, 0.8); this.bus = a.gain(1, o); this.e = echo(a, { t: p.time, dest: o }); this.rv = a.reverb(3, { dest: o, wet: 0, bright: 0.4 }); this.bus.connect(this.e); this.bus.connect(this.rv); this.nz = a.gain(0, o); a.play(a.noiseBuffer('pink'), { loop: true, dest: a.filter('bandpass', 1500, 0.3, this.nz) }); if (scr.length < 16) scr = [...scr, ...RND(16 - scr.length)]; let g = 0.5, ph = 0;
    a.clock((t) => { g = clamp(g + S(0.35)); const k = 1 - p.gust + p.gust * 3 * g ** 3; this.hit(a, p, t, Math.random(), 0.25 + Math.random() ** 2 * 0.75, (ph + (t % 1)) % 1); return -Math.log(1 - Math.random() * 0.99) / (p.dens * Math.max(0.03, k)); }, 0.1);
    a.clock((t) => { const d = 0.01, n = ph + d * p.rpm / 60; for (const s of scr.slice(0, Math.round(p.scratch))) { const u = s.an < ph % 1 ? s.an + 1 : s.an; if (u >= ph % 1 && u < (ph % 1) + d * p.rpm / 60) this.hit(a, p, t, s.r, 0.85, s.an); } ph = n; this.ph = ph; this.pt = t; return d; });
  },
  live(a, p) { a.set(this.e.wet, p.echo * 0.8); a.set(this.e.fb, 0.2 + p.echo * 0.65); a.set(this.e.dt, p.time, 0.1); a.set(this.rv.wet, p.wash); a.set(this.nz.gain, p.noise * 0.12); },
  pointer(t, x, y, a, v) { if (t !== 'down' || !geo) return; const r = Math.hypot(x - geo.x, y - geo.y) / geo.R; if (r > 1.05) return; const s = { an: ((Math.atan2(y - geo.y, x - geo.x) / TAU + 0.25 + spin) % 1 + 1) % 1, r: clamp((1 - r) / 0.75) }; const n = Math.round(v.p.scratch); if (n < 16) { scr.splice(n, 0, s); v.p.scratch = n + 1; window.__demo.ctl.scratch.set(n + 1); } else { scr.shift(); scr.splice(15, 0, s); } },
  draw(v, p) {
    const R = v.h * 0.42, cx = v.w * 0.27, cy = v.h * 0.54, u = spin = v.playing && this.pt ? this.ph + (v.t - this.pt) * p.rpm / 60 : 0; geo = { x: cx, y: cy, R }; v.text('A click on the record adds a scratch. Closer to the middle is higher.', 30, 26, { color: INK }); v.dot(cx, cy, R, '#f4f4f4'); for (let i = 1; i < 9; i++) v.ring(cx, cy, R * (0.25 + i * 0.085), '#e6e6e6', 1); v.ring(cx, cy, R, INK, 1); v.dot(cx, cy, R * 0.16, '#fff'); v.dot(cx, cy, 3); const P = (an, r) => { const q = (an - u) * TAU - TAU / 4, z = R * (1 - r * 0.75); return [cx + Math.cos(q) * z, cy + Math.sin(q) * z]; };
    scr.slice(0, Math.round(p.scratch)).forEach((s) => { const [x, y] = P(s.an, s.r); v.line([[x - 6, y - 4], [x + 6, y + 4]], { color: RED, width: 2.5 }); }); v.line([[cx, cy - R - 10], [cx, cy - R * 0.25]], { color: INK, width: 1.5 });
    const x = v.w * 0.53, W = v.w - x - 30; v.rect(x, 40, W, v.h - 54, null, LINE); for (const m of v.recent(5)) { const X = x + W - m.age / 5 * W, Y = v.h - 24 - m.r * (v.h - 76); v.line([[X, Y], [Math.min(x + W, X + p.decay * 40 * (0.5 + m.loud)), Y]], { color: blue(0.35), width: 1.5 }); v.dot(X, Y, 1.5 + m.loud * 3.5, m.age < 0.15 ? RED : INK); if (m.age < 0.2) v.dot(cx, cy - R * (1 - m.r * 0.75), 6 * (1 - m.age * 4), BLUE); }
  },
});
