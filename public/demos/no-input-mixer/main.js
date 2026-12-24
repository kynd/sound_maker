import { demo, INK, BLUE, RED, FAINT, LINE, blue } from '../../lib/demo.js';

let A, B, x1, x2, hist = [];
demo({
  controls: {
    gain: { label: 'Channel gain', min: 0.5, max: 12, value: 5, log: true, unit: '×' }, freq: { label: 'EQ frequency', min: 40, max: 9000, value: 620, log: true, unit: 'Hz' }, q: { label: 'EQ width', min: 0.2, max: 12, value: 1.4, log: true }, delay: { label: 'Loop delay', min: 0.03, max: 60, value: 1.9, log: true, unit: 'ms' },
    low: { label: 'Low EQ gain', min: 0, max: 5, value: 1.1 }, sag: { label: 'Power sag', min: 0, max: 2, value: 1.3 }, cross: { label: 'Cross send', min: 0, max: 1, value: 0.35 }, nudge: { label: 'Nudge the knobs', button: true }, wander: { label: 'Slow drift', toggle: true, value: true },
  },
  start(a, p) {
    const o = a.gain(0.9, a.limit(-18)); A = a.node('feedback', this.q(p, 1), a.pan(-0.5, o)); B = a.node('feedback', this.q(p, 1.37), a.pan(0.5, o)); x1 = a.gain(0); x2 = a.gain(0); x1.disconnect(); x2.disconnect(); A.connect(x1).connect(B); B.connect(x2).connect(A);
    a.clock((t, i) => { if (p.wander) { const w = 2 ** (Math.sin(t * 0.21) * 0.8 + Math.sin(t * 0.077) * 0.9); A.p({ freq: p.freq * w, gain: p.gain * (1 + 0.25 * Math.sin(t * 0.31)) }); B.p({ freq: p.freq * 1.37 / w, low: 60 + 50 * Math.sin(t * 0.13) }); } return 0.1; });
  },
  q: (p, m) => ({ gain: p.gain, freq: p.freq * m, q: p.q, delay: p.delay * m / 1000, lowGain: p.low, low: 90, drive: 1.6, bias: 0.12, starve: p.sag }),
  live(a, p) { A.p(this.q(p, 1)); B.p(this.q(p, 1.37)); a.set(x1.gain, p.cross); a.set(x2.gain, -p.cross); },
  press() { const r = (k, lo, hi) => window.__demo.set(k, lo * (hi / lo) ** Math.random()); r('freq', 60, 6000); r('gain', 1.5, 9); r('delay', 0.05, 30); r('q', 0.4, 6); r('sag', 0.1, 2); r('low', 0.1, 4); },
  draw(v, p) {
    const s = v.h - 60, L = 40, live = v.playing, tr = live && A?.view.trace, tb = live && B?.view.trace; v.text('The loop, drawn against its own past', L, 26, { color: INK }); v.rect(L, 40, s, s, null, LINE);
    const orbit = (t, at, c) => { if (!t) return; const pts = []; for (let i = 0; i < 480; i++) pts.push([L + s / 2 + t[(at + i) & 511] * s * 0.62, 40 + s / 2 - t[(at + i + 24) & 511] * s * 0.62]); v.line(pts, { color: c, width: 1 }); };
    orbit(tr, A?.view.at, INK); orbit(tb, B?.view.at, blue(0.8)); if (!tr) v.ring(L + s / 2, 40 + s / 2, s * 0.25, FAINT, 1);
    const x = L + s + 50, w = v.w - x - 40, y = 74, h = 34, box = (t, X, Y, W, c = INK) => { v.rect(X, Y, W, h, '#fff', c); v.text(t, X + W / 2, Y + 21, { align: 'center', color: c, size: 11 }); };
    [[0, INK, 'Channel 1'], [1, BLUE, 'Channel 2']].forEach(([k, c, t]) => { const Y = y + k * (v.h * 0.42); v.line([[x + w - 10, Y + h / 2], [x + w, Y + h / 2], [x + w, Y + h + 26], [x - 14, Y + h + 26], [x - 14, Y + h / 2], [x, Y + h / 2]], { color: c }); v.line([[x, Y + h / 2], [x + w, Y + h / 2]], { color: c }); const q = w / 3; box('EQ', x + 4, Y, q - 14, c); box('Gain', x + q + 4, Y, q - 14, c); box('Output', x + 2 * q + 4, Y, q - 14, c); v.text(t + ': output cabled into input', x, Y - 10, { size: 11, color: c }); });
  },
});
