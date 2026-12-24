import { demo, INK, BLUE, LINE, blue, mtof } from '../../lib/demo.js';

const CH = { minor9: [38, 45, 50, 53, 57, 64], fifths: [36, 43, 50, 57, 64, 71], whole: [42, 48, 50, 52, 56, 66], cluster: [55, 56, 57, 58, 59, 60] }; let bank = [], dry, out;
demo({
  sample: 'gravel',
  controls: {
    chord: { label: 'Tuning', options: { minor9: 'Minor ninth', fifths: 'Fifths', whole: 'Whole tones', cluster: 'Cluster' }, value: 'fifths' }, shift: { label: 'Transpose', min: -12, max: 24, value: 0, step: 1, unit: 'semitones' },
    ring: { label: 'Ring time', min: 0.02, max: 8, value: 1.6, log: true, unit: 's' }, high: { label: 'Overtones', min: 0, max: 1, value: 0.5 }, dry: { label: 'Original', min: 0, max: 1, value: 0.08 },
  },
  start(a, p) { out = a.gain(1, a.shaper((x) => Math.tanh(x * 1.2) / 1.2)); const inp = a.gain(1, null); dry = a.gain(0); bank = []; for (let n = 0; n < 6; n++) { const pan = a.pan((n - 2.5) / 4, out); for (let h = 1; h <= 5; h++) { const g = a.gain(0, pan), f = a.filter('bandpass', 200, 50, g); inp.connect(f); bank.push({ n, h, f, g }); } } a.play(a.sample, { loop: true, dest: inp }); inp.connect(dry); },
  live(a, p) { for (const { n, h, f, g } of bank) { const F = Math.min(15000, mtof(CH[p.chord][n] + p.shift) * h), Q = Math.PI * F * p.ring / h ** 0.6 / 6.9; a.set(f.frequency, F, 0.06); a.set(f.Q, Math.max(1, Q), 0.06); a.set(g.gain, h > 1 && !p.high ? 0 : 2.6 * p.high ** (h - 1) * (1 + Q) ** 0.42, 0.06); } a.set(dry.gain, p.dry * 0.9); },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, y0 = v.h - 22, H = v.h - 80, d = v.playing && v.freqData(); v.text('Thirty tuned resonators, each ringing when the sound contains its pitch', L, 26, { color: INK }); v.line([[L, y0], [L + W, y0]], { color: LINE });
    for (let n = 0; n < 6; n++) for (let h = 5; h >= 1; h--) { const F = mtof(CH[p.chord][n] + p.shift) * h, x = v.fx(F, L, W, 50, 8000), bin = a ? F / a.sr * 4096 : 0, lv = d ? Math.max(0, Math.min(1, (Math.max(d[Math.floor(bin)], d[Math.ceil(bin)]) + 90) / 65)) : 0.3 / h, w = 3 + 26 / (1 + p.ring * 2) / h; if (x > L + W) continue; const pts = []; for (let i = -20; i <= 20; i++) pts.push([x + i / 20 * w * 2, y0 - lv * H * Math.exp(-((i / 8) ** 2))]); v.line(pts, { fill: h === 1 ? blue(0.25) : 'rgba(52,52,52,.08)', color: h === 1 ? BLUE : '#999', width: 1.5 }); }
  },
});
