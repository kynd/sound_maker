import { demo, INK, BLUE, RED, FAINT, LINE, blue, mtof, clamp } from '../../lib/demo.js';

const PAT = [38, 57, 50, 62, 45, 57, 54, 62], hist = []; let fz, dg, gg, bal = 0; const H = [38, 45, 50, 57, 62, 66];
demo({
  controls: { swallow: { label: 'Drone', min: 0, max: 1, value: 0.12 }, grow: { label: 'Drone grows by itself', toggle: true, value: true }, bpm: { label: 'Picking tempo', min: 60, max: 200, value: 126, step: 1, unit: 'bpm' }, buzz: { label: 'Wheel buzz', min: 0, max: 1, value: 0.5 }, loose: { label: 'Loose timing', min: 0, max: 1, value: 0.35 } },
  start(a, p) {
    gg = a.gain(1); const rv = a.reverb(1.1, { wet: 0.18, dest: gg }); const gi = a.gain(1, gg); gi.connect(rv); fz = a.node('freeze', { hold: 0.985, keep: 0.42, freeze: 0 }, this.fg = a.gain(0)); gi.connect(fz); hist.length = 0;
    dg = a.gain(0); const bz = a.shaper((x) => Math.tanh(x * 5) * 0.4, a.filter('peaking', 1900, 1.2, a.filter('lowpass', 4600, 0.5, dg))); this.pre = a.gain(0.25, bz); this.clean = a.gain(0.25, dg); H.forEach((m, i) => { const s = a.gain(0.3 / (1 + i * 0.25), this.pre); s.connect(this.clean); for (const d of [-4, 5]) { const o = a.osc('sawtooth', mtof(m), s); o.detune.value = d; } const l = a.osc('sine', 0.07 + i * 0.043, a.gain(0.14, s.gain)); }); const wh = a.osc('sine', 2.4, a.gain(0.12, dg.gain));
    a.clock((t, i) => { const s = 30 / p.bpm, j = (Math.random() - 0.5) * 0.05 * p.loose, bar = Math.floor(i / 16) % 4, n = PAT[i % 8] + ([4, 5, 7].includes(i % 8) ? [0, 2, 5, 0][bar] - (bar === 2 && i % 8 === 4 ? 0 : 0) : 0); if (Math.random() > 0.07 * p.loose) { a.play(a.tone('pluck', +mtof(n).toFixed(1), { damp: 0.22, bright: 0.72, pos: 0.14, dur: 4, seed: i % 3 }), { t: t + 0.03 + j, gain: (i % 2 ? 0.38 : 0.5) * (0.8 + Math.random() * 0.3), dest: gi, pan: 0 }); a.mark(t, { n }); } return s; });
    a.clock((t) => { if (p.grow && p.swallow < 1) window.__demo.set('swallow', Math.min(1, p.swallow + 0.25 / 100)); return 0.25; });
  },
  live(a, p) { const x = p.swallow; a.set(gg.gain, 1 - x * 0.62, 0.2); a.set(this.fg.gain, x ** 1.2 * 1.6, 0.2); a.set(dg.gain, x ** 1.7 * 0.95, 0.2); a.set(this.pre.gain, p.buzz * 0.5); a.set(this.clean.gain, (1 - p.buzz) * 0.5); },
  draw(v, p) {
    const L = 30, W = v.w - 60, y0 = 44, HH = v.h - 64, T = 9, Y = (n) => y0 + HH - (n - 34) / 36 * HH; v.legend(L, 26, ['Picked notes', INK], ['and what they leave behind', BLUE]); v.rect(L, y0, W, HH, null, LINE);
    H.forEach((m, i) => { const th = p.swallow ** 1.3 * HH * 0.13, pts = [], bot = []; for (let k = 0; k <= 90; k++) { const x = L + k / 90 * W, w = th * (0.7 + 0.3 * Math.sin(k * 0.13 + v.t * (0.5 + i * 0.2) + i)) + 0.5; pts.push([x, Y(m) - w / 2]); bot.push([x, Y(m) + w / 2]); } v.line([...pts, ...bot.reverse()], { fill: blue(0.2 + 0.5 * p.swallow), width: 0, close: true }); });
    v.g.save(); v.g.beginPath(); v.g.rect(L, y0, W, HH); v.g.clip(); for (const e of v.recent(T)) { const x = L + W - e.age / T * W; v.g.globalAlpha = clamp(1.1 - p.swallow * 0.8); v.line([[x, Y(e.n)], [Math.min(L + W, x + 60), Y(e.n)]], { color: 'rgba(52,52,52,.3)' }); v.dot(x, Y(e.n), 5, INK); v.g.globalAlpha = 1; } v.g.restore();
  },
});
