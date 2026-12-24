import { demo, INK, BLUE, FAINT, LINE, blue, RATIOS, mtof, TAU } from '../../lib/demo.js';

const SC = [0, 3, 5, 7, 10, 12, 15, 17]; const base = { bar: 72, marimba: 48, vibraphone: 57, membrane: 38, bell: 57, glass: 76 };
const hit = (a, p, n, t, g = 0.5) => { const f = mtof(base[p.kind] + p.tune + n); a.play(a.tone('struck', p.kind, +f.toFixed(1), { hard: +p.hard.toFixed(2), decay: +p.decay.toFixed(2), dur: 5 }), { t, gain: g, pan: (n - 8) / 16 }); a.mark(t, { f, n, g }); };
demo({
  controls: {
    kind: { label: 'Object', options: { bar: 'Metal bar', marimba: 'Marimba', vibraphone: 'Vibraphone', membrane: 'Drum skin', bell: 'Church bell', glass: 'Glass' }, value: 'bar' },
    tune: { label: 'Pitch', min: -24, max: 12, value: 0, step: 1, unit: 'semitones' }, hard: { label: 'Mallet hardness', min: 0, max: 1, value: 0.5 }, decay: { label: 'Ring time', min: 0.1, max: 2, value: 0.8, log: true, unit: '×' },
    hit: { label: 'Strike', button: true }, auto: { label: 'Play a pattern', toggle: true, value: true },
  },
  start(a, p) { a.clock((t) => { if (p.auto) hit(a, p, SC[Math.floor(Math.random() * 8)], t, 0.22 + Math.random() * 0.25); return [0.18, 0.36, 0.36, 0.54, 0.9][Math.floor(Math.random() * 5)]; }); },
  press(k, a, p) { hit(a, p, 0, a.now, 0.6); },
  draw(v, p) {
    const r = RATIOS[p.kind], n = Math.min(r.length, 6), m = v.recent(6).at(-1), L = 30, W = v.w - 60, h = (v.h - 50) / n, T = { bar: 3, marimba: 0.9, vibraphone: 5, membrane: 0.7, bell: 8, glass: 1.6 }[p.kind] * p.decay;
    v.text('Each mode bends the object its own way', L, 26, { color: INK });
    for (let i = 0; i < n; i++) {
      const y = 42 + h * (i + 0.5), e = m ? Math.exp(-i * (1.7 - 1.52 * p.hard)) * Math.exp(-m.age * 6.9 / Math.max(0.03, T / (1 + i * 0.7))) : 0, pts = [], c = Math.cos((m?.age ?? 0) * TAU * (1.4 + i * 1.1));
      for (let k = 0; k <= 80; k++) { const u = k / 80; pts.push([L + 100 + u * (W * 0.55), y - Math.sin((i + 1) * Math.PI * u) * (m ? c * Math.sqrt(e) : 0.4) * h * 0.42]); }
      v.line([[L + 100, y], [L + 100 + W * 0.55, y]], { color: LINE }); v.line(pts, { width: 2, color: e > 0.02 ? BLUE : INK });
      v.text('× ' + r[i].toFixed(2), L, y + 4, { mono: true, color: INK }); const x = L + 100 + W * 0.55 + 24, w = L + W - x; v.rect(x, y - 4, w, 8, '#f3f3f3'); v.rect(x, y - 4, w * Math.sqrt(e), 8, blue(0.8));
    }
  },
});
