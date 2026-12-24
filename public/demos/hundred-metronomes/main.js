import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';

const N = 100; let ms = []; const deal = (p) => { ms = Array.from({ length: N }, (_, i) => ({ bpm: 50 + Math.random() * 160 * p.spread + (1 - p.spread) * 40, wind: 0.35 + Math.random() * 0.65, last: -9, n: 0, s: Math.floor(Math.random() * 4), pan: (i % 20) / 10 - 0.95 })); }; deal({ spread: 1 });
demo({
  controls: { wind: { label: 'Winding lasts up to', min: 10, max: 240, value: 70, log: true, unit: 's', step: 1 }, spread: { label: 'Range of tempos', min: 0, max: 1, value: 1 }, wood: { label: 'Case size', min: 0.5, max: 2, value: 1, log: true, unit: '×' }, again: { label: 'Wind up again', button: true } },
  restart: ['spread', 'wind'],
  start(a, p) { deal(p); const o = a.gain(0.75); o.connect(a.reverb(0.8, { wet: 0.25, bright: 0.6 })); this.t0 = a.now; ms.forEach((m) => a.clock((t) => { if (t - this.t0 > m.wind * p.wind) { m.dead = true; return null; } m.n++; a.play(a.tone('struck', 'bar', [1450, 1720, 2050, 2480][m.s], { decay: 0.012, hard: 0.55, dur: 0.06 }), { t, rate: (m.n % 2 ? 1 : 0.94) / p.wood * (0.95 + m.wind * 0.1), gain: 0.2 + Math.random() * 0.03, attack: 0, dest: o, pan: m.pan }); m.last = t; return 60 / m.bpm; }, 0.1 + Math.random() * 1.2)); },
  press(k, a, p) { window.__demo.set('wind', p.wind); },
  draw(v, p) {
    const L = 30, W = v.w - 60, cols = v.w > 700 ? 20 : 13, rows = Math.ceil(N / cols), cw = W / cols, ch = (v.h - 60) / rows; const alive = ms.filter((m) => !m.dead).length; v.text(`${alive} of 100 still ticking`, L, 26, { color: INK });
    ms.forEach((m, i) => { const x = L + (i % cols + 0.5) * cw, y = 48 + (Math.floor(i / cols) + 0.5) * ch, s = Math.min(cw * 0.36, ch * 0.42), per = 60 / m.bpm, u = v.playing && !m.dead ? (v.t - m.last) / per : 0.5, an = m.dead ? 0 : (m.n % 2 ? 1 : -1) * Math.cos(Math.PI * u) * 0.5, hot = v.playing && !m.dead && v.t - m.last < 0.07 && v.t >= m.last, c = m.dead ? '#d5d5d5' : INK; v.line([[x - s * 0.7, y + s], [x - s * 0.35, y - s], [x + s * 0.35, y - s], [x + s * 0.7, y + s]], { color: c, width: 1, close: true }); v.line([[x, y + s * 0.75], [x + Math.sin(an) * s * 1.7, y + s * 0.75 - Math.cos(an) * s * 1.7]], { color: hot ? RED : c, width: hot ? 2.5 : 1.3 }); const q = 1 - (m.bpm - 50) / 200; v.dot(x + Math.sin(an) * s * (0.6 + q), y + s * 0.75 - Math.cos(an) * s * (0.6 + q), hot ? 3 : 2, hot ? RED : c); });
  },
});
