import { demo, INK, BLUE, FAINT, LINE, blue, clamp } from '../../lib/demo.js';

const F = (n) => 100 * 5 ** (n / 25), marks = [];
demo({
  controls: { step: { label: 'Scale step', options: { 25: '25 steps in 5:1', 12: 'Semitones', 5: 'Whole-tone width' }, value: '25' }, w: { label: 'Spacing inside a mixture', min: 1, max: 5, value: 2, step: 1, unit: 'steps' }, rnd: { label: 'Spacing varies', toggle: true, value: true }, dens: { label: 'Overlap', min: 0.3, max: 6, value: 2, log: true }, rate: { label: 'Speed', min: 0.3, max: 4, value: 1, log: true, unit: '×' }, echo: { label: 'Echo chamber', min: 0, max: 1, value: 0.75 } },
  start(a, p) {
    const dry = a.gain(0.35), rv = a.reverb(1.7, { bright: 0.9, wet: 1, dest: this.e = a.gain(0) }); dry.gain.value = 0.35; const bus = a.gain(1, dry); bus.connect(rv); this.dry = dry; let c = 40, left = 0, wd = 2;
    a.clock((t) => { if (left-- <= 0) { left = 3 + Math.floor(Math.random() * 9); wd = p.rnd ? 1 + Math.floor(Math.random() * 5) : Math.round(p.w); c = 4 + Math.random() * 56; } const n0 = clamp(c + (Math.random() - 0.5) * 34, 0, 80 - 4 * wd), d = (0.12 + Math.random() ** 2 * 2.6) / p.rate, up = Math.random() < 0.5, lv = 0.03 + Math.random() * 0.085, st = { 25: 1, 12: 0.897, 5: 1.8 }[p.step], fr = [0, 1, 2, 3, 4].map((k) => F((Math.round(n0) + k * wd) * (p.step === '25' ? 1 : st))).filter((f) => f < 16500);
      for (const f of fr) { const g = a.gain(0, bus), o = a.osc('sine', f, g, t); g.gain.setValueAtTime(0, t); if (up) { g.gain.linearRampToValueAtTime(lv, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.004); } else { g.gain.linearRampToValueAtTime(lv, t + 0.004); g.gain.linearRampToValueAtTime(0, t + d); } o.stop(t + d + 0.02); } a.mark(t, { fr, d, up, lv }); return d / p.dens * (0.3 + Math.random() * 1.4); });
  },
  live(a, p) { a.set(this.e.gain, p.echo * 1.5); a.set(this.dry.gain, 1 - p.echo * 0.75); },
  draw(v, p) {
    const L = 30, W = v.w - 60, y0 = 40, H1 = v.h * 0.6, y2 = y0 + H1 + 14, H2 = v.h - y2 - 14, T = 9, Y = (f) => y0 + H1 - 6 - Math.log(f / 90) / Math.log(18000 / 90) * (H1 - 12); v.text('Above, five sines in each block. Below, how loud they are.', L, 26, { color: INK }); v.rect(L, y0, W, H1, null, LINE); v.rect(L, y2, W, H2, null, LINE);
    const ev = v.recent(14).length ? v.recent(14) : [[7, 24, 1.2, 1], [5.4, 40, 0.8, 0], [4.8, 10, 1.6, 1], [2.6, 55, 0.5, 0]].map(([age, n, d, up]) => ({ age, d, up, lv: 0.08, fr: [0, 2, 4, 6, 8].map((k) => F(n + k)) }));
    v.g.save(); v.g.beginPath(); v.g.rect(L, 0, W, v.h); v.g.clip(); for (const m of ev) { const x = L + W - m.age / T * W, w = Math.min(m.d, m.age) / T * W, a1 = 0.12 + m.lv * 4; v.rect(x, Y(m.fr.at(-1)), w, Y(m.fr[0]) - Y(m.fr.at(-1)), blue(a1 * 0.45)); for (const f of m.fr) v.line([[x, Y(f)], [x + w, Y(f)]], { color: BLUE, width: 1 }); const h = m.lv / 0.12 * H2, u = Math.min(1, m.age / m.d); v.line(m.up ? [[x, y2 + H2], [x + w, y2 + H2 - h * u], [x + w, y2 + H2]] : [[x, y2 + H2], [x, y2 + H2 - h], [x + w, y2 + H2 - h * (1 - u)], [x + w, y2 + H2]], { fill: 'rgba(52,52,52,.18)', color: INK, width: 1, close: true }); } v.g.restore();
  },
});
