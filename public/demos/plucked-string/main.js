import { demo, INK, BLUE, FAINT, LINE, TAU, mtof, clamp } from '../../lib/demo.js';

const STR = [40, 47, 52, 55, 59, 64], hits = STR.map(() => ({ t: -99, pos: 0.2, amp: 0 }));
const PAT = [0, 3, 4, 2, 5, 3, 1, 4, 2, 0, 5, 4];
const hit = (a, p, s, t, pos, g = 0.5) => { const f = mtof(STR[s] + p.tune); a.play(a.tone('pluck', Math.round(f * 10) / 10, { damp: +p.damp.toFixed(2), pos: +pos.toFixed(2), bright: +p.bright.toFixed(2), dur: 4 }), { t, gain: g, pan: (s - 2.5) / 5 }); a.mark(t, { s, pos, g }); };
demo({
  controls: {
    tune: { label: 'Tuning', min: -12, max: 12, value: 0, step: 1, unit: 'semitones' }, damp: { label: 'Damping', min: 0.02, max: 0.98, value: 0.3 },
    pos: { label: 'Pluck position', min: 0.02, max: 0.5, value: 0.18 }, bright: { label: 'Pick hardness', min: 0.05, max: 1, value: 0.6 }, auto: { label: 'Play a pattern', toggle: true, value: true },
  },
  start(a, p) { a.clock((t, i) => { if (p.auto) hit(a, p, PAT[i % 12], t, clamp(p.pos + (Math.random() - 0.5) * 0.05, 0.02, 0.5), 0.36 + (i % 3 ? 0 : 0.14)); return 0.21; }); },
  pointer(t, x, y, a, v) { const s = Math.floor((y - 44) / ((v.h - 66) / 6)), pos = clamp((x - 40) / (v.w - 80), 0.02, 0.98); if (s < 0 || s > 5) return; if (t === 'down' || s !== v.ls) hit(a, v.p, s, a.now, pos > 0.5 ? 1 - pos : pos); v.ls = s; },
  draw(v, p) {
    const L = 40, W = v.w - 80, gap = (v.h - 66) / 6; v.text('Pluck the strings, or drag across them', L, 26, { color: INK });
    const rec = v.recent(4);
    STR.forEach((m, s) => {
      const y = 44 + gap * (s + 0.5), h = rec.filter((q) => q.s === s).at(-1), pts = [];
      const f = 2.2 + s * 0.25, age = h?.age ?? 9, d = h?.pos ?? 0.2, N = 14, c = [];
      for (let n = 1; n <= N; n++) c.push(Math.sin(n * Math.PI * d) / n ** 2 / (d * (1 - d)) * 0.2 * Math.cos(n * age * f * TAU) * Math.exp(-age * (0.9 + n * n * 0.05 * (0.2 + p.damp * 3))));
      for (let i = 0; i <= 160; i++) { let q = 0; if (h) for (let n = 1; n <= N; n++) q += c[n - 1] * Math.sin(n * Math.PI * i / 160); pts.push([L + i / 160 * W, y - q * gap * 1.1]); }
      v.line(pts, { width: 2.4 - s * 0.28, color: age < 0.25 ? BLUE : INK }); v.dot(L, y, 3); v.dot(L + W, y, 3); if (h && age < 0.4) v.ring(L + d * W, y, 5 + age * 30, `rgba(49,113,222,${1 - age * 2.5})`);
    });
    v.line([[L + p.pos * W, 40], [L + p.pos * W, v.h - 16]], { color: LINE, width: 1 }); v.text('Motion slowed down about 100 times', L + W, v.h - 6, { size: 10, color: FAINT, align: 'right' });
  },
});
