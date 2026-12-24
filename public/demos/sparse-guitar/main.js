import { demo, INK, BLUE, FAINT, LINE, blue, mtof } from '../../lib/demo.js';

const N = [40, 45, 50, 52, 55, 57, 59, 62, 64, 66, 69, 71]; let lastAt = 0, next = 0, longest = 0;
demo({
  controls: {
    gap: { label: 'Average silence', min: 0.4, max: 25, value: 4.5, log: true, unit: 's' }, soft: { label: 'Softness', min: 0, max: 1, value: 0.6 }, double: { label: 'Two notes at once', min: 0, max: 1, value: 0.25 }, harm: { label: 'Harmonics', min: 0, max: 1, value: 0.35 }, ring: { label: 'Damped notes', min: 0, max: 1, value: 0.25 }, room: { label: 'Room tone', min: 0, max: 1, value: 0.4 },
  },
  start(a, p) {
    const rv = a.reverb(1.4, { wet: 0.22, bright: 0.3 }); this.b = a.gain(1); this.b.connect(rv); this.rt = a.gain(0); a.noise('pink', a.filter('lowpass', 420, 0.4, this.rt)); longest = 0; lastAt = a.now; let prev = 5;
    a.clock((t) => {
      if (t > lastAt) longest = Math.max(longest, t - lastAt); lastAt = t; const n = Math.random() < p.double ? 2 : 1; const ns = []; for (let k = 0; k < n; k++) { prev = Math.max(0, Math.min(N.length - 1, prev + Math.round((Math.random() - 0.5) * 9))); const h = Math.random() < p.harm, m = N[prev] + (h ? 12 : 0), damped = Math.random() < p.ring;
        a.play(a.tone('pluck', +mtof(m).toFixed(1), { damp: h ? 0.12 : 0.35, bright: +(0.75 - p.soft * 0.65).toFixed(2), pos: h ? 0.5 : 0.24, dur: 6, seed: prev }), { t: t + k * (0.02 + Math.random() * 0.12), gain: (0.5 - p.soft * 0.28) * (0.6 + Math.random() * 0.4), dur: damped ? 0.18 : undefined, release: 0.08, dest: this.b }); ns.push(m); }
      a.mark(t, { ns }); next = t + Math.max(0.12, -Math.log(1 - Math.random()) * p.gap); return next - t;
    }, 0.6);
  },
  live(a, p) { a.set(this.rt.gain, p.room * 0.03); },
  draw(v, p) {
    const L = 30, W = v.w - 60, T = 45, y0 = v.h - 34, H = v.h - 100, ev = v.playing || v.recent(60).length ? v.recent(T + 8) : [{ age: 4, ns: [55] }, { age: 14, ns: [62, 45] }, { age: 31, ns: [59] }];
    v.line([[L, y0], [L + W, y0]], { color: LINE }); ev.forEach((m, i) => { const x = L + W - m.age / T * W, prev = ev[i + 1], x2 = prev ? L + W - prev.age / T * W : L + W; if (x > L && x2 - x > 34) { v.line([[Math.max(L, x) + 6, y0 + 8], [x2 - 6, y0 + 8]], { color: FAINT, width: 1 }); const s = m.age - (prev?.age ?? 0); if (x2 - x > 40) v.text(s.toFixed(1) + ' s', (Math.max(L, x) + x2) / 2, y0 + 22, { align: 'center', size: 10, color: FAINT }); } if (x < L) return; for (const n of m.ns) { const y = y0 - (n - 36) / 50 * H; v.line([[x, y], [Math.min(x + 70, x2), y]], { color: 'rgba(52,52,52,.25)', width: 1 }); v.dot(x, y, 4.5, m.age < 0.5 ? BLUE : INK); } });
    const s = ev.length ? ev.at(-1).age : v.time; v.text('Silence so far', L, 26, { color: INK }); v.text(`${(v.playing ? s : 0).toFixed(1)} s`, L + 96, 26, { mono: true, color: BLUE, size: 13 }); v.text(`Longest ${longest.toFixed(1)} s`, L + W, 26, { align: 'right' });
  },
});
