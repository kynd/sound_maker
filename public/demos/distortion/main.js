import { demo, INK, BLUE, FAINT, LINE, blue, clamp } from '../../lib/demo.js';

let sh, cr, pre; const F = { soft: (x) => Math.tanh(x), hard: (x) => clamp(x, -1, 1), fold: (x) => Math.sin(x * 1.57), rect: (x) => Math.abs(Math.tanh(x)) * 2 - 1 };
demo({
  sample: 'epiano',
  controls: {
    kind: { label: 'Curve', options: { soft: 'Soft clip', hard: 'Hard clip', fold: 'Wavefolder', rect: 'Rectifier' }, value: 'fold' }, drive: { label: 'Drive', min: 0.3, max: 40, value: 4, log: true, unit: '×' }, bias: { label: 'Offset', min: 0, max: 1, value: 0.1 },
    bits: { label: 'Bit depth', min: 1, max: 16, value: 16, unit: 'bits', step: 0.1 }, rate: { label: 'Sample rate', min: 300, max: 44100, value: 44100, log: true, unit: 'Hz' },
  },
  start(a, p) { const dcb = a.filter('highpass', 25, 0.5, a.gain(0.42)); cr = a.node('crush', { bits: p.bits, rate: p.rate }, dcb); sh = a.shaper((x) => x, cr); a.play(a.sample, { loop: true, dest: sh, gain: 1 }); },
  live(a, p, k) { cr.p({ bits: p.bits, rate: p.rate }); const n = 4097, c = new Float32Array(n), f = F[p.kind]; for (let i = 0; i < n; i++) c[i] = f((i / (n - 1) * 2 - 1) * p.drive + p.bias) * 0.95; sh.curve = c; },
  draw(v, p) {
    const s = Math.min(v.h - 60, v.w * 0.34), x0 = 40, y0 = 40, f = (x) => { const y = F[p.kind](x * p.drive + p.bias), q = 2 ** (p.bits - 1); return Math.round(y * q) / q; }, pts = [];
    v.rect(x0, y0, s, s, null, LINE); v.line([[x0, y0 + s / 2], [x0 + s, y0 + s / 2]], { color: LINE }); v.line([[x0 + s / 2, y0], [x0 + s / 2, y0 + s]], { color: LINE });
    for (let i = 0; i <= 400; i++) { const x = i / 200 - 1; pts.push([x0 + i / 400 * s, y0 + s / 2 - f(x) * s * 0.47]); } v.line(pts, { color: BLUE, width: 2 }); v.text('Out', x0 + 4, y0 + 14, { size: 11 }); v.text('In', x0 + s - 4, y0 + s / 2 - 6, { size: 11, align: 'right' });
    const X = x0 + s + 40, W = v.w - X - 30, A = 0.55, h = s / 2 - 16, inp = [], out = [], step = Math.max(1, W / 2 / (p.rate / 220)); for (let i = 0; i <= W; i++) { const j = Math.floor(i / step) * step; inp.push([X + i, y0 + h / 2 + 10 - A * Math.sin(i / W * 12.57) * h * 0.5]); out.push([X + i, y0 + h * 1.5 + 32 - f(A * Math.sin(j / W * 12.57)) * h * 0.47]); }
    v.text('A sine going in', X, y0 + 2); v.line(inp); v.text('and what comes out', X, y0 + h + 24, { color: BLUE }); v.line(out, { color: BLUE, width: 2 });
    if (v.playing) { const u = Math.sin(v.t * 2.5) * A; v.dot(x0 + (u + 1) / 2 * s, y0 + s / 2 - f(u) * s * 0.47, 5, INK); }
  },
});
