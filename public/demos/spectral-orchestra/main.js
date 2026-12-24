import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, lerp } from '../../lib/demo.js';

const N = 21; let stage = 0, vs = [];
demo({
  controls: { f0: { label: 'Fundamental', min: 30, max: 110, value: 41.2, unit: 'Hz' }, inh: { label: 'Inharmonicity', min: 0, max: 1, value: 0 }, drift: { label: 'Drift away from the spectrum', toggle: true, value: true }, breath: { label: 'Length of a breath', min: 3, max: 16, value: 7.5, unit: 's' }, grain: { label: 'Bow and air noise', min: 0, max: 1, value: 0.35 }, bright: { label: 'High instruments', min: 0, max: 1, value: 0.6 } },
  start(a, p) {
    const o = a.gain(1.15); o.connect(a.reverb(2.6, { wet: 0.4, bright: 0.5 })); stage = 0;
    a.clock((t, i) => {
      const B = p.breath, x = clamp(p.inh + (p.drift ? Math.max(0, (i % 12) / 11) : 0)); stage = x; for (let k = 0; k < 4; k++) { const g = a.gain(0, a.filter('lowpass', 420, 1, o)), q = t + [0, 0.45, 0.8, 1.05][k] * (B / 7.5), z = a.osc('sawtooth', p.f0 * (k === 3 ? 1 : 1), g, q); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(0.2 + k * 0.05, q + 0.03); g.gain.exponentialRampToValueAtTime(0.001, q + (k === 3 ? 2.2 : 0.4)); z.stop(q + 2.4); }
      for (let n = 2; n <= N; n++) { const enter = t + B * (0.16 + 0.018 * n * (1 - x) + x * Math.random() * 0.3), end = t + B * (0.93 - 0.012 * n) + Math.random() * 0.4, f = p.f0 * n ** (1 + x * 0.09 * Math.sin(n * 2.7)) * (1 + x * 0.05 * Math.cos(n * 5.1)), lv = 0.13 / n ** (0.95 - p.bright * 0.5) * (n % 2 || n < 5 ? 1 : 0.75), g = a.gain(0, a.pan(((n * 0.618) % 1) * 1.6 - 0.8, o)), kind = n % 3, d = Math.max(0.6, end - enter);
        const z = a.osc(kind === 0 ? 'triangle' : kind === 1 ? 'sine' : 'sawtooth', f, kind === 2 ? a.filter('lowpass', Math.min(16000, f * 1.6), 0.7, g) : g, enter), vb = a.osc('sine', 4.5 + (n % 5) * 0.3, a.gain(4 + x * 14, z.detune), enter); g.gain.setValueAtTime(0, enter); g.gain.linearRampToValueAtTime(lv, enter + d * 0.4); g.gain.setValueAtTime(lv, enter + d * 0.6); g.gain.linearRampToValueAtTime(0, enter + d); z.stop(enter + d + 0.05); vb.stop(enter + d + 0.05);
        const ng = a.gain((0.4 + x * 3) * p.grain * 0.8, g); a.play(a.noiseBuffer('white'), { t: enter, dur: d, loop: true, offset: Math.random() * 3, dest: a.filter('bandpass', Math.min(16000, f * 2), 5, ng), gain: 1 }); a.mark(enter, { n, f, d, lv, kind }); }
      return B * 1.06; });
  },
  draw(v, p) {
    const L = 60, W = v.w - 90, y0 = 40, H = v.h - 58, T = 18, lo = Math.log(30), hi = Math.log(2600), Y = (f) => y0 + H - (Math.log(f) - lo) / (hi - lo) * H, C = [INK, BLUE, RED]; v.legend(L, 26, ['Low brass and winds,', INK], ['flutes,', BLUE], ['strings: one partial each', RED]); v.rect(L, y0, W, H, null, LINE);
    for (let n = 1; n <= N; n++) { const y = Y(p.f0 * n); if (y < y0) break; v.line([[L, y], [L + W, y]], { color: '#efefef', width: 1 }); if (n < 9 || n % 4 === 0) v.text(n, L - 8, y + 4, { size: 10, align: 'right', color: FAINT }); }
    v.g.save(); v.g.beginPath(); v.g.rect(L, y0, W, H); v.g.clip(); for (const m of v.recent(T + 12)) { const x1 = L + W - m.age / T * W, w = Math.min(m.d, m.age) / T * W, th = 2 + m.lv * 60, y = Y(m.f); v.line([[x1, y], [x1 + w * 0.4, y - th / 2], [x1 + Math.min(w, m.d / T * W * 0.6), y - th / 2], [x1 + w, y], [x1 + Math.min(w, m.d / T * W * 0.6), y + th / 2], [x1 + w * 0.4, y + th / 2]], { fill: [ 'rgba(52,52,52,.65)', blue(0.65), 'rgba(217,88,59,.65)'][m.kind], width: 0, close: true }); } if (!v.recent(30).length) for (let n = 2; n <= N; n++) v.line([[L + W * (0.2 + n * 0.01), Y(p.f0 * n)], [L + W * (0.85 - n * 0.008), Y(p.f0 * n)]], { color: C[n % 3], width: 4 / n ** 0.4 }); v.g.restore();
    if (v.playing) v.text(stage < 0.05 ? 'harmonic' : stage > 0.8 ? 'noise' : `${Math.round(stage * 100)} % away`, L + W, 26, { align: 'right' });
  },
});
