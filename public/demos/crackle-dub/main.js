import { demo, INK, BLUE, RED, FAINT, LINE, blue, mtof } from '../../lib/demo.js';

let d, fb, f, cr, wet; const BASS = [33, 0, 0, 33, 0, 0, 36, 0, 0, 31, 0, 0, 0, 0, 28, 0], CH = [[57, 60, 64, 67], [57, 60, 64, 67], [55, 59, 62, 67], [53, 57, 60, 64]];
demo({
  controls: { crackle: { label: 'Crackle', min: 0.5, max: 90, value: 14, log: true, unit: '/s' }, fault: { label: 'Fault size', min: 0, max: 1, value: 0.5 }, fb: { label: 'Echo feedback', min: 0, max: 1.02, value: 0.7 }, cut: { label: 'Filter', min: 150, max: 8000, value: 900, log: true, unit: 'Hz' }, chord: { label: 'Chord', min: 0, max: 1, value: 0.7 }, bass: { label: 'Bass', min: 0, max: 1, value: 0.8 }, bpm: { label: 'Tempo', min: 60, max: 130, value: 84, step: 1, unit: 'bpm' } },
  start(a, p) {
    const o = a.gain(0.95); d = a.delay(0.4, null, 3); f = a.filter('bandpass', p.cut, 0.8, o); fb = a.gain(p.fb, null); const sat = a.shaper((x) => Math.tanh(x * 1.2), null); d.connect(f); f.connect(sat); sat.connect(fb); fb.connect(d); cr = a.gain(1, o); cr.connect(d); wet = a.gain(0.8, d); const direct = a.gain(0.3, o);
    a.clock((t) => { const big = Math.random() < 0.08 + p.fault * 0.15, g = (big ? 0.5 : 0.1 + Math.random() * 0.2) * (0.5 + p.fault); a.play(a.tone('noiseHit', { f: big ? 1400 : 4200, q: big ? 3 : 1, decay: big ? 0.012 : 0.0025, mode: 'band', seed: Math.floor(Math.random() * 12) }), { t, gain: g, rate: 0.6 + Math.random() * 0.9, dest: cr, pan: Math.random() * 1.6 - 0.8, attack: 0 }); a.mark(t, { k: 'c', g, y: Math.random() }); return -Math.log(1 - Math.random()) / p.crackle; });
    a.clock((t, i) => { const s = 15 / p.bpm, q = i % 16, bar = Math.floor(i / 16) % 4; const n = BASS[q]; if (n) { a.blip(mtof(n + [0, 0, -2, -4][bar]), { t, dur: s * 2.6, gain: 0.42 * p.bass, attack: 0.012 }); a.mark(t, { k: 'b', y: (n - 24) / 16 }); } if (q === 4 || q === 12 || (q === 7 && Math.random() < 0.4)) { for (const m of CH[bar]) for (const dt of [-6, 6]) { const g = a.gain(0, wet), z = a.osc('sawtooth', mtof(m), g, t); z.detune.value = dt; g.connect(direct); g.gain.setValueAtTime(0.09 * p.chord, t); g.gain.setTargetAtTime(0, t + 0.02, 0.035); z.stop(t + 0.3); } a.mark(t, { k: 'h' }); } return s * (q % 2 ? 0.94 : 1.06); });
  },
  live(a, p) { a.set(d.delayTime, 45 / p.bpm, 0.1); a.set(fb.gain, p.fb * 1.25); a.set(f.frequency, p.cut); a.set(wet.gain, 1); },
  draw(v, p) {
    const L = 30, W = v.w - 60, y = 40, H = v.h - 60, T = 6, e = 45 / p.bpm; v.legend(L, 26, ['Crackle', INK], ['chord and its echoes', BLUE], ['bass', RED]); v.rect(L, y, W, H, null, LINE); v.g.save(); v.g.beginPath(); v.g.rect(L, y, W, H); v.g.clip();
    for (const m of v.recent(T + 5)) { const x = L + W - m.age / T * W; if (m.k === 'c') v.dot(x, y + 10 + m.y * (H * 0.4), m.g * 7 + 0.7, INK); else if (m.k === 'b') v.dot(x, y + H - 18 - m.y * 30, 7, RED); else for (let k = 0; k * e < m.age && k < 24; k++) { const g = p.fb ** k; if (g < 0.03) break; const X = x + k * e / T * W; v.rect(X, y + H * 0.66 - g * H * 0.2, 5, g * H * 0.2, blue(0.15 + 0.8 * g)); } } v.g.restore();
  },
});
