import { demo, INK, BLUE, RED, FAINT, LINE, blue } from '../../lib/demo.js';

let c, dc, am, g, lfo;
demo({
  sample: 'piano',
  controls: { f: { label: 'Carrier', min: 0.5, max: 4000, value: 310, log: true, unit: 'Hz' }, shape: { label: 'Carrier shape', options: ['sine', 'square', 'triangle'], value: 'sine' }, dc: { label: 'Keep original', min: 0, max: 1, value: 0 }, drift: { label: 'Carrier drift', min: 0, max: 1, value: 0.1 } },
  start(a, p) { g = a.gain(1.1); const m = a.gain(0, g); a.play(a.sample, { loop: true, dest: m, gain: 0.7 }); am = a.gain(1, m.gain); c = a.osc(p.shape, p.f, am); const k = a.ctx.createConstantSource(); k.offset.value = 0; k.connect(m.gain); k.start(); a.keep(k); dc = k.offset; lfo = a.gain(0, c.detune); a.osc('sine', 0.13, lfo); },
  live(a, p) { c.type = p.shape; a.set(c.frequency, p.f); a.set(dc, p.dc); a.set(am.gain, 1 - p.dc * 0.5); a.set(lfo.gain, p.drift * 1200); },
  draw(v, p) {
    const L = 30, W = v.w - 60, h = v.h * 0.15, S = (i) => Math.sin(i * 0.11) * Math.exp(-(i % 260) / 200), C = (i) => { const s = Math.sin(i * (0.05 + Math.log(p.f / 0.5) * 0.045)); return p.shape === 'square' ? Math.sign(s) : p.shape === 'triangle' ? Math.asin(s) / 1.571 : s; }, row = (fn, y, o) => { const pts = []; for (let i = 0; i <= W; i++) pts.push([L + i, y - fn(i) * h * 0.46]); v.line([[L, y], [L + W, y]], { color: LINE }); v.line(pts, o); };
    const y = 40 + h / 2; v.text('Sound', L, 24); row(S, y, { color: INK }); v.text('× carrier', L, y + h * 0.62 + 8, { color: BLUE }); row(C, y + h * 1.25 + 8, { color: BLUE }); v.text('= product', L, y + h * 1.9 + 16, { color: RED }); row((i) => S(i) * (C(i) * (1 - p.dc * 0.5) + p.dc), y + h * 2.55 + 14, { color: RED });
    const y1 = y + h * 3.2 + 14; v.spectrum(L, y1, W, v.h - y1 - 8, { color: INK, fill: 'rgba(0,0,0,.05)' });
  },
});
