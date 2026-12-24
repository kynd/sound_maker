import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';

let valves = [0, 0, 0], bank = [], ng; const SEMI = [2, 1, 3];
const drop = () => valves.reduce((s, x, i) => s + x * SEMI[i], 0);
const set = (a, i, t) => { valves[i] ^= 1; a.play(a.tone('struck', 'bar', 1900 + i * 340, { decay: 0.05, hard: 0.9 }), { t, gain: 0.16, pan: 0.1 * i }); a.play(a.tone('noiseHit', { f: 900 + i * 200, q: 2, decay: 0.03, mode: 'band' }), { t, gain: 0.22 }); };
const slap = (a, t, g = 1) => { a.play(a.tone('struck', 'membrane', +(233 * 2 ** (-drop() / 12)).toFixed(1), { decay: 0.12, hard: 0.7 }), { t, gain: 0.6 * g }); a.play(a.tone('noiseHit', { f: 1500, q: 1, decay: 0.02, mode: 'band' }), { t, gain: 0.4 * g }); a.mark(t, { slap: 1 }); };
demo({
  controls: {
    air: { label: 'Air', min: 0, max: 1, value: 0.6 }, tone: { label: 'Tube resonance', min: 0, max: 1, value: 0.45 }, mouth: { label: 'Mouth shape', min: 300, max: 7000, value: 1900, log: true, unit: 'Hz' }, gurgle: { label: 'Water in the tube', min: 0, max: 1, value: 0.2 }, half: { label: 'Valves half down', min: 0, max: 1, value: 0 },
    v0: { label: 'Valve 1', button: true }, v1: { label: 'Valve 2', button: true }, v2: { label: 'Valve 3', button: true }, slap: { label: 'Tongue slap', button: true }, auto: { label: 'Play by itself', toggle: true, value: true },
  },
  start(a, p) {
    ng = a.gain(0, null); a.noise('white', ng); const o = a.gain(0.85); bank = [2, 3, 4, 5, 6, 8, 10].map((n) => { const g = a.gain(1, o), f = a.filter('bandpass', 116.5 * n, 10, g); ng.connect(f); return { n, f, g }; }); this.m = a.filter('bandpass', p.mouth, 0.8, o); this.mg = a.gain(1, this.m); ng.connect(this.mg); this.o = o;
    let lv = 0.8; ng.gain.value = p.air * 2; a.clock((t) => { if (!p.auto) { ng.gain.setTargetAtTime(p.air * 2.4, t, 0.05); return 0.2; } const r = Math.random(); if (r < 0.3) set(a, Math.floor(Math.random() * 3), t); else if (r < 0.42) slap(a, t, 0.5 + Math.random() * 0.5); if (Math.random() < 0.3) { lv = Math.random() < 0.3 ? 0 : 0.25 + Math.random() * 0.75; ng.gain.setTargetAtTime(p.air * lv * 2.4, t, 0.04 + Math.random() * 0.5); } return [0.09, 0.14, 0.3, 0.7, 1.6][Math.floor(Math.random() * 5)]; });
    a.clock((t) => { const k = 2 ** (-drop() / 12), g = p.gurgle && Math.random() < 0.5 ? 1 - Math.random() * p.gurgle : 1; o.gain.setTargetAtTime(0.85 * g, t, 0.008); bank.forEach((b, i) => { b.f.frequency.setTargetAtTime(116.5 * b.n * (k + (1 - k) * p.half * 0.5) * (1 + (p.half ? Math.sin(b.n * 5) * p.half * 0.08 : 0)), t, 0.006); }); return 0.02 + Math.random() * 0.05; });
  },
  press(k, a) { k === 'slap' ? slap(a, a.now) : set(a, +k[1], a.now); },
  live(a, p) { bank.forEach((b) => { const Q = 3 + p.tone ** 2 * 160; a.set(b.f.Q, Q); a.set(b.g.gain, p.tone * 0.9 * Q ** 0.35 / b.n ** 0.4); }); a.set(this.m.frequency, p.mouth); a.set(this.mg.gain, 1.1 - p.tone * 0.8); },
  draw(v, p, a) {
    const y = v.h * 0.4, L = 50, W = v.w - 100, lv = v.playing ? clamp(v.level() * 6) : 0.4, x1 = L + W * 0.3; v.text('Air takes a longer way when a valve is down', L, 26, { color: INK });
    const path = [[L, y]]; for (let i = 0; i < 3; i++) { const x = x1 + i * W * 0.13, d = valves[i], len = SEMI[i] * v.h * 0.075; path.push([x, y]); if (d) path.push([x, y + len], [x + W * 0.05, y + len], [x + W * 0.05, y]); v.line([[x, y], [x, y + len], [x + W * 0.05, y + len], [x + W * 0.05, y]], { color: '#ddd', width: 9 }); v.rect(x - 3, y - 60 + d * 24, W * 0.05 + 6, 42, d ? BLUE : '#fff', d ? BLUE : INK); v.text(i + 1, x + W * 0.025, y - 34 + d * 24, { align: 'center', color: d ? '#fff' : INK }); }
    path.push([L + W * 0.76, y]); v.line([[L, y], [L + W * 0.76, y]], { color: '#ddd', width: 9 }); v.line(path, { color: blue(0.25 + lv * 0.75), width: 3 + lv * 5 }); v.line([[L + W * 0.76, y - 5], [L + W * 0.88, y - 12], [L + W, y - 58]], { width: 2 }); v.line([[L + W * 0.76, y + 5], [L + W * 0.88, y + 12], [L + W, y + 58]], { width: 2 }); v.line([[L - 14, y - 12], [L, y - 4], [L, y + 4], [L - 14, y + 12]], { width: 2 });
    for (let i = 0; i < 26 * lv; i++) { const u = (i * 0.618 + v.t * 0.7) % 1; v.dot(L + W + u * 40, y + Math.sin(i * 7) * 58 * (0.7 + u), 1.4, blue(1 - u)); }
    const y1 = v.h * 0.74; v.spectrum(L, y1, W, v.h - y1 - 8, { fill: blue(0.08), color: BLUE }); if (v.recent(0.2).some((m) => m.slap)) v.ring(L - 6, y, 24, RED, 3);
  },
});
