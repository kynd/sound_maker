import { demo, INK, BLUE, FAINT, LINE, blue } from '../../lib/demo.js';

let src, f, dust, g;
const hist = [];
demo({
  controls: {
    color: { label: 'Source', options: { white: 'White', pink: 'Pink', brown: 'Brown', dust: 'Dust' }, value: 'pink' },
    f: { label: 'Band center', min: 60, max: 9000, value: 900, log: true, unit: 'Hz' },
    q: { label: 'Band narrowness', min: 0.1, max: 60, value: 0.6, log: true },
    density: { label: 'Dust density', min: 1, max: 3000, value: 40, log: true, unit: '/s' },
  },
  restart: ['color'],
  start(a, p) {
    g = a.gain(1); f = a.filter('bandpass', p.f, p.q, g); hist.length = 0;
    if (p.color === 'dust') { const x = new Float32Array(32); x[0] = 1; const b = a.buffer(x); a.clock((t) => { a.play(b, { t, dest: f, gain: 0.4 + Math.random() * 1.4, attack: 0 }); a.mark(t, { y: Math.random() }); return -Math.log(1 - Math.random()) / p.density; }); }
    else src = a.noise(p.color, f);
  },
  live(a, p) { a.set(f.frequency, p.f); a.set(f.Q, p.q); a.set(g.gain, 0.5 * (1 + p.q) ** 0.42 * (p.color === 'dust' ? 2 : 1)); },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, d = v.timeData();
    v.text('Random values, one per sample', L, 26, { color: INK });
    const h = v.h * 0.34, y0 = 40 + h / 2; v.line([[L, y0], [L + W, y0]], { color: LINE });
    const n = Math.min(400, W / 2 | 0); for (let i = 0; i < n; i++) { const y = v.playing && d ? d[i * 2] * 1.6 : Math.sin(i * 91.7) * Math.cos(i * 37.1) * 0.7; v.dot(L + i / n * W, y0 - Math.max(-1, Math.min(1, y)) * h / 2, 1.6, INK); }
    v.text('Average spectrum', L, y0 + h / 2 + 26, { color: BLUE });
    const y = y0 + h / 2 + 34; v.spectrum(L, y, W, v.h - y - 14, { color: BLUE, fill: blue(0.08) });
  },
});
