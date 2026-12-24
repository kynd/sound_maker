import { demo, INK, BLUE, RED, FAINT, LINE, blue, mtof } from '../../lib/demo.js';

let ng, sg, gate, hg, dc; const MEL = [57, 60, 64, 62, 55, 57, 52, 59]; let cur = 57;
const sig = (p, i, t) => p.sig * Math.sin(i * 0.052 * 2 ** ((cur - 57) / 12) + t * 6);
demo({
  controls: {
    sig: { label: 'Melody level', min: 0, max: 0.6, value: 0.22 }, noise: { label: 'Room noise', min: 0, max: 0.6, value: 0.17 }, th: { label: 'Threshold', min: 0.05, max: 0.8, value: 0.3 }, hear: { label: 'Hear the input', min: 0, max: 1, value: 0 }, breathe: { label: 'Noise comes in waves', toggle: true, value: true },
  },
  start(a, p) { const o = a.gain(1.9, a.limit(-14)), lp = a.filter('lowpass', 3800, 0.5, o); gate = a.shaper((x) => x, lp); gate.oversample = 'none'; hg = a.gain(0); ng = a.gain(0, gate); sg = a.gain(p.sig, gate); ng.connect(hg); sg.connect(hg); a.noise('white', a.filter('lowpass', 5000, 0.5, ng)); const s = a.osc('triangle', 220, sg);
    a.clock((t, i) => { cur = MEL[i % 8]; s.frequency.setTargetAtTime(mtof(cur), t, 0.01); return i % 8 === 7 ? 1.4 : 0.7; }); a.clock((t) => { this.nl = p.noise * (p.breathe ? 1.1 + 0.95 * Math.sin(t * 0.45 + 0.6) : 1); ng.gain.setTargetAtTime(this.nl * 2.2, t, 0.05); return 0.05; }); },
  live(a, p) { a.set(sg.gain, p.sig); a.set(hg.gain, p.hear * 0.8); const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.abs(x) > p.th ? (x - Math.sign(x) * p.th) * 1.8 : 0; } gate.curve = c; },
  draw(v, p) {
    const L = 30, W = v.w - 60, y = v.h * 0.4, A = v.h * 0.4, nl = v.playing ? this.nl ?? p.noise : p.noise, y2 = v.h - 34, B = v.h * 0.14, pts = [], out = [], T = p.th * A; let s = 7 + Math.floor(v.t * 14); const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
    v.rect(L, y - T, W, T * 2, '#f6f6f6'); v.line([[L, y - T], [L + W, y - T]], { color: RED, width: 1 }); v.line([[L, y + T], [L + W, y + T]], { color: RED, width: 1 }); v.text('Threshold', L + W - 4, y - T - 6, { color: RED, size: 11, align: 'right' }); const m = [];
    for (let i = 0; i < W; i += 1.5) { const q = sig(p, i, v.t), x = q + r() * nl * 2.2; m.push([L + i, y - q * A]); pts.push([L + i, y - x * A]); const o = Math.abs(x) > p.th ? x - Math.sign(x) * p.th : 0; out.push([L + i, y2 - o * B * 4]); if (o) v.line([[L + i, y - Math.sign(x) * T], [L + i, y - x * A]], { color: BLUE, width: 2 }); }
    v.line(pts, { color: 'rgba(52,52,52,.35)', width: 1 }); v.line(m, { width: 2 }); v.line(out, { color: BLUE, width: 1.2 }); v.legend(L, 26, ['Hidden melody,', INK], ['noise added to it,', '#999'], ['and what gets through', BLUE]);
  },
});
