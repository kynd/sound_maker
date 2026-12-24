import { demo, INK, BLUE, FAINT, LINE, blue } from '../../lib/demo.js';

let d, f, hp, fb, wob; const ON = [];
demo({
  sample: 'guitar',
  controls: {
    time: { label: 'Delay time', min: 0.012, max: 1.6, value: 0.42, log: true, unit: 's' }, fb: { label: 'Feedback', min: 0, max: 1.15, value: 0.72 }, tone: { label: 'Loop low-pass', min: 200, max: 12000, value: 2600, log: true, unit: 'Hz' }, wob: { label: 'Tape wobble', min: 0, max: 1, value: 0.2 },
    hit: { label: 'Send a slice', button: true }, auto: { label: 'Send by itself', toggle: true, value: true },
  },
  start(a, p) {
    const sat = a.shaper((x) => Math.tanh(x * 1.1)); d = a.delay(p.time, sat, 3); f = a.filter('lowpass', p.tone, 0.3, null); hp = a.filter('highpass', 70, 0.5, f); fb = a.gain(p.fb, d); sat.connect(hp); f.connect(fb);
    wob = a.gain(0, d.delayTime); a.osc('sine', 0.7, wob); a.osc('sine', 5.3, a.gain(0.15, wob)); this.in = a.gain(1); this.in.connect(d);
    a.clock((t) => { if (p.auto) send(a, this.in, t); return 1.4 + Math.random() * 3; });
  },
  press(k, a) { send(a, this.in, a.now); },
  live(a, p) { a.set(d.delayTime, p.time, 0.12); a.set(f.frequency, p.tone); a.set(fb.gain, p.fb); a.set(wob.gain, p.wob * 0.006); },
  draw(v, p) {
    const L = 30, W = v.w - 60, y0 = v.h - 34, H = v.h - 84, T = 6; v.legend(L, 26, ['Sound sent in', INK], ['and its echoes, each darker than the last', BLUE]);
    const ev = v.playing || v.recent(12).length ? v.recent(14) : [{ age: 5, d: 0.3 }]; v.line([[L, y0], [L + W, y0]], { color: LINE });
    for (const m of ev) for (let k = 0; k < 60; k++) { const age = m.age - k * p.time, g = p.fb ** k; if (age < 0 || g < 0.015) break; const x = L + W - age / T * W; if (x < L) continue; const w = Math.max(2, m.d / T * W), dark = Math.exp(-k * 700 / p.tone); v.rect(x, y0 - Math.min(1.1, g) * H, Math.min(w, L + W - x), Math.min(1.1, g) * H, k ? blue(0.12 + 0.6 * dark) : INK); }
    v.text('6 s ago', L, y0 + 18, { size: 10, color: FAINT }); v.text('now', L + W, y0 + 18, { size: 10, color: FAINT, align: 'right' });
  },
});
function send(a, dest, t) { const b = a.sample, L = 0.12 + Math.random() * 0.35; a.play(b, { t, offset: Math.random() * Math.max(0, b.duration - L - 0.6), dur: L, gain: 0.8, release: 0.04, dest }); a.mark(t, { d: L }); }
