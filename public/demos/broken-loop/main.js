import { demo, INK, BLUE, RED, FAINT, LINE, blue } from '../../lib/demo.js';
import { master, echo, pick } from '../../lib/toys.js';

const M = ['Play', 'Backwards', 'Stutter', 'Half speed', 'Leave out'], C = [INK, RED, BLUE, '#2f8f83', '#d5d5d5'], N = 16;
let lane = Array(N).fill(0), order = lane.map((_, i) => i), box = null, now = -1; const parse = (s) => [...s].map((c) => parseInt(c, 16));
demo({
  sample: 'drums', restartOnSample: false,
  presets: {
    'Almost whole': { rev: 0.04, stut: 0.06, jump: 0.05, half: 0 }, 'Scratched disc': { sample: 'epiano', step: 0.13, jump: 0.35, stut: 0.4, grain: 0.5, echo: 0.15, lane: '0020020000202004' }, 'Tape goes backwards': { sample: 'guitar', step: 0.24, rev: 0.7, pitch: -5, half: 0.2, echo: 0.45, bits: 16 },
    'Eight-bit fever': { step: 0.095, bits: 4, rate: 7000, stut: 0.35, jump: 0.3, pitch: 5, grain: 0.9 }, 'Slow machine': { step: 0.3, pitch: -12, half: 0.45, rev: 0.15, echo: 0.55, bits: 9, rate: 14000, lane: '0300400030024010' }, 'Voice in pieces': { sample: 'voice', step: 0.11, jump: 0.6, rev: 0.25, stut: 0.2, drop: 0.2, echo: 0.3 },
  },
  controls: {
    step: { label: 'Length of a step', min: 0.05, max: 0.5, value: 0.118, log: true, unit: 's', rnd: [0.08, 0.3] }, swing: { label: 'Swing', min: 0, max: 0.6, value: 0.12 }, pitch: { label: 'Tape speed', min: -24, max: 24, value: 0, step: 1, unit: 'semitones', rnd: [-12, 7] },
    jump: { sec: 'Accidents', label: 'Wrong piece', min: 0, max: 1, value: 0.12 }, rev: { label: 'Backwards', min: 0, max: 1, value: 0.08 }, stut: { label: 'Stutter', min: 0, max: 1, value: 0.12 }, half: { label: 'Half speed', min: 0, max: 1, value: 0.05 }, drop: { label: 'Leave out', min: 0, max: 0.9, value: 0.05, rnd: [0, 0.35] }, grain: { label: 'Fineness of stutter', min: 0, max: 1, value: 0.4 },
    bits: { sec: 'Machine', label: 'Bits', min: 2, max: 16, value: 12, step: 1 }, rate: { label: 'Sampling rate', min: 1000, max: 44000, value: 26000, log: true, unit: 'Hz', rnd: [5000, 44000] }, echo: { label: 'Echo', min: 0, max: 0.9, value: 0.12 }, mix: { label: 'Reorder the pieces', button: true }, back: { label: 'Put them back', button: true },
  },
  onPreset(x) { lane = x.lane ? parse(x.lane) : Array(N).fill(0); order = x.order ? parse(x.order) : lane.map((_, i) => i); },
  onShuffle() { lane = lane.map(() => Math.random() < 0.75 ? 0 : pick([1, 2, 3, 4])); },
  start(a, p) {
    const o = master(a, 0.95), e = this.e = echo(a, { t: p.step * 3, fb: 0.5, wet: p.echo, dest: o }); const cr = this.cr = a.node('crush', { bits: p.bits, rate: p.rate }, o); cr.connect(e);
    a.clock((t, i) => {
      const s = i % N, b = a.sample, L = b.duration / N, r = Math.random; let m = lane[s], k = order[s]; if (r() < p.jump) k = Math.floor(r() * N); if (!m) m = r() < p.rev ? 1 : r() < p.stut ? 2 : r() < p.half ? 3 : r() < p.drop ? 4 : 0;
      const d = p.step * (i % 2 ? 1 - p.swing : 1 + p.swing), rate = 2 ** (p.pitch / 12) * (m === 3 ? 0.5 : 1), off = k * L; a.mark(t, { s, k, m, d });
      if (m === 2) { const n = Math.round(2 + p.grain * 10 * (0.4 + r() * 0.6)); for (let j = 0; j < n; j++) a.play(b, { t: t + j / n * d, offset: off, dur: d / n, rate: rate * (1 + (r() < 0.3 ? j * 0.04 : 0)), attack: 0.001, release: 0.003, gain: 0.95 - j / n * 0.35, dest: cr }); } else if (m !== 4) a.play(b, { t, offset: off, dur: Math.min(d * 1.02, L / rate), rate, reverse: m === 1, attack: 0.001, release: 0.006, dest: cr });
      return d;
    });
  },
  live(a, p) { this.cr.p({ bits: p.bits, rate: p.rate }); a.set(this.e.wet, p.echo); a.set(this.e.dt, p.step * 3, 0.1); a.set(this.e.fb, 0.3 + p.echo * 0.45); },
  press(k) { order = order.map((_, i) => i); if (k === 'mix') order.sort(() => Math.random() - 0.5); },
  pointer(t, x, y, a, v) { if (t !== 'down' || !box) return; const i = Math.floor((x - box.x) / box.w * N); if (i < 0 || i >= N) return; if (y > box.y) lane[i] = (lane[i] + 1) % 5; else { const s = now >= 0 ? now : 0; order[s] = i; } },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, h1 = v.h * 0.32, y1 = 40, y2 = y1 + h1 + 46, h2 = v.h - y2 - 14, w = W / N, m = v.recent(0.6).at(-1); now = v.playing ? m?.s ?? -1 : -1; box = { x: L, y: y1 + h1 + 20, w: W };
    v.text('The recording in sixteen pieces', L, 26, { color: INK }); v.wave(a?.sample, L, y1, W, h1, 'rgba(52,52,52,.6)'); for (let i = 1; i < N; i++) v.line([[L + i * w, y1], [L + i * w, y1 + h1]], { color: LINE, width: 1 }); if (m && v.playing) v.rect(L + m.k * w, y1, w, h1, m.m === 1 ? 'rgba(217,88,59,.25)' : blue(0.22));
    v.legend(L, y2 - 12, ['A click on a step changes what happens there:', '#777'], ...M.map((n, i) => [n.toLowerCase(), i === 4 ? '#aaa' : C[i]]));
    for (let i = 0; i < N; i++) { const q = order[i], on = now === i, c = C[on ? m.m : lane[i]]; v.rect(L + i * w + 1, y2, w - 2, h2, on ? blue(0.12) : '#f8f8f8'); v.rect(L + i * w + 4, y2 + h2 - 8 - (on ? m.k : q) / 15 * (h2 - 20), w - 8, 5, c); if (v.playing && m) v.line([[L + (on ? m.k + 0.5 : -9) * w, y1 + h1], [L + (on ? i + 0.5 : -9) * w, y2]], { color: BLUE, width: 1 }); }
  },
});
