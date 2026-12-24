import { demo, INK, BLUE, FAINT, LINE, blue, mtof } from '../../lib/demo.js';

const SEQ = [33, 33, 45, 33, 36, 40, 33, 43]; let f, f2, resp, last = 0;
demo({
  controls: {
    cut: { label: 'Cutoff', min: 60, max: 9000, value: 420, log: true, unit: 'Hz' }, q: { label: 'Resonance', min: 0, max: 24, value: 11, unit: 'dB' },
    env: { label: 'Envelope amount', min: 0, max: 5, value: 2.4, unit: 'oct' }, dec: { label: 'Filter decay', min: 0.03, max: 1.2, value: 0.22, log: true, unit: 's' },
    det: { label: 'Detune', min: 0, max: 40, value: 9, unit: 'cents' }, rate: { label: 'Tempo', min: 50, max: 180, value: 104, step: 1, unit: 'bpm' },
  },
  start(a, p) {
    const g = a.gain(0.2); f2 = a.filter('lowpass', 300, 0, g); f = a.filter('lowpass', 300, 0, f2);
    a.clock((t, i) => {
      const step = 30 / p.rate, n = mtof(SEQ[i % 8] + (i % 32 > 23 ? -4 : 0)), e = a.gain(0, f), acc = i % 8 === 0 || i % 8 === 3 ? 1 : 0.7;
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(acc, t + 0.004); e.gain.setTargetAtTime(0, t + step * 0.75, 0.03);
      for (const d of [-1, 1]) { const o = a.osc('sawtooth', n, e, t); o.detune.value = d * p.det; o.stop(t + step + 0.15); }
      for (const x of [f, f2]) { x.frequency.cancelScheduledValues(t); x.frequency.setValueAtTime(Math.min(16000, p.cut * 2 ** (p.env * acc)), t); x.frequency.setTargetAtTime(p.cut, t, p.dec / 2.5); }
      a.mark(t, { n, k: p.cut * 2 ** (p.env * acc) }); return step;
    });
  },
  live(a, p) { f.Q.value = p.q * 0.6; f2.Q.value = p.q * 0.4; },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, y0 = v.h - 26, H = v.h - 80, m = v.recent(3).at(-1), base = m?.n ?? 55, cut = v.playing && m ? p.cut + (m.k - p.cut) * Math.exp(-m.age / (p.dec / 2.5)) : p.cut;
    const mag = (x) => { const r = (x / cut) ** 2, q = 10 ** (p.q / 40); return 1 / Math.sqrt((1 - r) ** 2 + r / q ** 2) ** 2 * (q > 1 ? 1 / q ** 0.7 : 1); }, Y = (g) => y0 - Math.max(0, Math.min(1.05, (20 * Math.log10(g + 1e-6) + 54) / 74)) * H;
    for (const q of [100, 1000, 10000]) { const x = v.fx(q, L, W); v.line([[x, 40], [x, y0]], { color: LINE, width: 1 }); v.text(q >= 1000 ? q / 1000 + ' kHz' : q + ' Hz', x + 4, y0 + 15, { size: 10, color: FAINT }); }
    for (let n = 1; n * base < 16000; n++) { const x = v.fx(n * base, L, W); v.line([[x, y0], [x, Y(1 / n)]], { color: '#dedede', width: 2 }); v.line([[x, y0], [x, Y(mag(n * base) / n)]], { color: INK, width: 2 }); }
    const pts = []; for (let i = 0; i <= W; i += 2) pts.push([L + i, Y(mag(40 * 400 ** (i / W)))]); v.line([[L, y0], ...pts, [L + W, y0]], { fill: blue(0.07), width: 0, close: true }); v.line(pts, { color: BLUE, width: 2 });
    v.legend(L, 26, ['Harmonics before', FAINT], ['and after', INK], ['the filter', BLUE]);
  },
});
