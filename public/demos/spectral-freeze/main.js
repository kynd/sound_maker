import { demo, INK, BLUE, FAINT, LINE, blue } from '../../lib/demo.js';

let n; const hist = [];
demo({
  sample: 'voice',
  controls: { hold: { label: 'Smear', min: 0, max: 0.995, value: 0.86 }, keep: { label: 'Partials kept', min: 0.02, max: 1, value: 0.55, fmt: (x) => Math.max(3, Math.round(2049 * Math.max(0.0015, x ** 3))) + '' }, freeze: { label: 'Freeze', toggle: true, value: false }, dry: { label: 'Original', min: 0, max: 1, value: 0 } },
  start(a, p) { hist.length = 0; const o = a.gain(1.1); n = a.node('freeze', { hold: p.hold, keep: p.keep, freeze: 0 }, o); this.d = a.gain(0); this.t = a.now; const s = a.play(a.sample, { loop: true, dest: n, gain: 0.8 }); a.play(a.sample, { loop: true, dest: this.d, gain: 0.8 }); n.port.onmessage = (e) => { n.view = e.data; hist.push(e.data.spec); if (hist.length > 150) hist.shift(); }; },
  live(a, p) { n.p({ hold: p.hold, keep: p.keep, freeze: p.freeze ? 1 : 0 }); a.set(this.d.gain, p.dry); },
  draw(v, p) {
    const L = 30, W = v.w - 60, y0 = v.h - 20, N = 26, H = v.h - 60; v.text(p.freeze ? 'Frozen: the same spectrum, again and again' : 'Spectrum over time, newest in front', L, 26, { color: INK });
    for (let k = N - 1; k >= 0; k--) { const s = hist[hist.length - 1 - k * 4], u = k / N, x0 = L + u * W * 0.12, w = W * (1 - u * 0.24), y = y0 - u * H * 0.62, pts = []; for (let i = 0; i < 160; i++) { const q = s ? Math.min(1, Math.log1p(s[i] * 3) / 6.5) : k % 5 === 0 ? 0.25 * Math.exp(-(((i - 40 - k) / 14) ** 2)) : 0; pts.push([x0 + i / 159 * w, y - q * H * 0.42 * (1 - u * 0.4)]); } v.line([[x0, y], ...pts, [x0 + w, y]], { fill: 'rgba(255,255,255,.86)', color: k ? `rgba(52,52,52,${0.75 - u * 0.6})` : BLUE, width: k ? 1 : 2 }); }
  },
});
