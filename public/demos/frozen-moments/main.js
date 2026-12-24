import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, TAU } from '../../lib/demo.js';
import { master, S } from '../../lib/toys.js';

const C = [INK, BLUE, RED, '#2f8f83'], TUNE = { same: [0, 0, 0, 0], oct: [0, -12, 12, 0], fifth: [0, 7, -12, 14], minor: [0, 3, 7, -12], close: [0, 0.4, -0.35, 0.8], wide: [-24, -7, 5, 17] }, at = [0.12, 0.36, 0.6, 0.85]; let ns = [], hand = -1, box = null; const last = [];
function slice(a, p, k) { // one moment of the recording, resampled to its pitch
  const d = a.sample.getChannelData(0), r = 2 ** ((p.pitch + TUNE[p.tune][k]) / 12), n = Math.floor(Math.max(0.05, p.moment) * a.sr / r), s0 = at[k] * Math.max(0, d.length - n * r - 2), x = new Float32Array(Math.max(n, 2048)); let m = 0; for (let i = 0; i < x.length; i++) { const q = s0 + (i % n) * r, j = Math.floor(q), u = q - j; x[i] = (d[j] ?? 0) * (1 - u) + (d[j + 1] ?? 0) * u; m += x[i] ** 2; } const g = 0.11 / (Math.sqrt(m / x.length) + 0.004); for (let i = 0; i < x.length; i++) x[i] *= g; return x;
}
demo({
  sample: 'guitar', restartOnSample: false,
  presets: {
    'Four stills': {}, 'Ice organ': { sample: 'glass', tune: 'fifth', pitch: -12, size: '16384', tide: 0.8, period: 14, wash: 0.8 }, 'Held breath': { sample: 'voice', tune: 'close', moment: 0.08, tide: 0.5, period: 6, tone: 5000 }, 'Weather front': { sample: 'gong', tune: 'wide', moment: 0.8, size: '16384', tide: 1, period: 22, drift: 0.6, wash: 0.7 },
    'Flicker': { sample: 'epiano', tune: 'minor', size: '4096', trem: 0.95, rate: 7.3, tide: 0.6, period: 5, wash: 0.25 }, 'Grey wall': { sample: 'gravel', tune: 'oct', pitch: -7, moment: 0.3, size: '8192', tide: 0.3, tone: 1400, wash: 0.5 },
  },
  controls: {
    moment: { label: 'Length of a moment', min: 0.05, max: 1.5, value: 0.25, log: true, unit: 's' }, pitch: { label: 'Pitch', min: -24, max: 12, value: 0, step: 1, unit: 'semitones' }, tune: { label: 'Tuning of the four', options: { same: 'Same', oct: 'Octaves', fifth: 'Fifths', minor: 'Minor chord', close: 'Close together', wide: 'Far apart' }, value: 'same' }, size: { label: 'Blur', options: { 4096: 'Fine', 8192: 'Medium', 16384: 'Heavy' }, value: '8192' },
    tide: { sec: 'Tides', label: 'Depth', min: 0, max: 1, value: 0.7 }, period: { label: 'One wave lasts', min: 1, max: 40, value: 9, log: true, unit: 's' }, drift: { label: 'Moments wander', min: 0, max: 1, value: 0.1 }, trem: { label: 'Flutter', min: 0, max: 1, value: 0, rnd: [0, 0.6] }, rate: { label: 'Flutter speed', min: 1, max: 40, value: 6, log: true, unit: 'Hz' },
    tone: { sec: 'Air', label: 'Tone', min: 200, max: 14000, value: 9000, log: true, unit: 'Hz', rnd: [1500, 14000] }, wash: { label: 'Room', min: 0, max: 1, value: 0.45 },
  },
  restart: ['size'],
  onPreset() { [0.12, 0.36, 0.6, 0.85].forEach((x, k) => { at[k] = x; }); }, onShuffle() { at.forEach((_, k) => { at[k] = Math.random(); }); },
  start(a, p) {
    const o = master(a, 1.15); this.lp = a.filter('lowpass', p.tone, 0.5, o); this.rv = a.reverb(4, { dest: o, wet: 0, bright: 0.4 }); this.lp.connect(this.rv); this.lv = [1, 0, 0, 0]; ns = at.map((_, k) => { const g = a.gain(0, a.pan([-0.6, 0.6, -0.2, 0.25][k], this.lp)), tr = a.gain(1, g), dp = a.gain(0, tr.gain), l = a.osc('sine', p.rate * (1 + k * 0.13), dp), n = a.node('stretch', { data: slice(a, p, k), size: [+p.size], factor: 3, phase: k / 4 }, tr, 0); last[k] = at[k]; return { n, g, tr, dp, l }; }); const t0 = a.now;
    a.clock((t) => { ns.forEach((q, k) => { const u = 0.5 + 0.5 * Math.cos(((t - t0) / p.period * (1 + k * 0.17) - k / 4) * TAU), l = this.lv[k] = 1 - p.tide + p.tide * u ** 1.6; q.g.gain.setTargetAtTime(l * 0.72, t, 0.06); if (hand !== k && p.drift) at[k] = clamp(at[k] + S(p.drift) * 0.004); if (Math.abs(at[k] - last[k]) > 0.004) { last[k] = at[k]; q.n.p({ data: slice(a, p, k) }); } }); return 0.08; });
  },
  live(a, p, k) { a.set(this.lp.frequency, p.tone); a.set(this.rv.wet, p.wash * 1.1); ns.forEach((q, i) => { a.set(q.dp.gain, p.trem * 0.5); a.set(q.tr.gain, 1 - p.trem * 0.5); a.set(q.l.frequency, p.rate * (1 + i * 0.13)); if (['moment', 'pitch', 'tune', 'sample'].includes(k)) q.n.p({ data: slice(a, p, i) }); }); },
  pointer(t, x, y, a, v) { if (t === 'up' || !box) { hand = -1; return; } const u = clamp((x - box.x) / box.w); if (t === 'down') hand = at.map((q, k) => [Math.abs(q - u), k]).sort((m, n) => m[0] - n[0])[0][1]; if (hand >= 0) at[hand] = u; },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, h = v.h * 0.36, y = v.h - h - 14, D = a?.sample?.duration ?? 6; box = { x: L, w: W }; v.text('Four moments, each held still. They can be dragged along the recording.', L, 26, { color: INK }); v.wave(a?.sample, L, y, W, h, 'rgba(52,52,52,.35)');
    at.forEach((u, k) => { const x = L + u * W, l = v.playing ? this.lv?.[k] ?? 0 : [1, 0.6, 0.35, 0.7][k], H = (y - 60) * l, bw = W * 0.17, pts = []; for (let i = 0; i <= 60; i++) { const q = i / 60 * 2 - 1, w = Math.exp(-q * q * 5), n = v.playing ? Math.sin(q * 23 + v.t * (3 + k)) * Math.sin(q * 9 - v.t * 2.1) : Math.sin(q * 23) * 0.6; pts.push([x + q * bw, y - 6 - H * w * (0.85 + 0.15 * n)]); } v.g.globalAlpha = 0.18 + l * 0.35; v.line([[x - bw, y - 6], ...pts, [x + bw, y - 6]], { fill: C[k], width: 0, close: true }); v.g.globalAlpha = 1; v.rect(x, y, Math.max(2, p.moment / D * W), h, C[k] === INK ? 'rgba(52,52,52,.2)' : k === 1 ? blue(0.25) : k === 2 ? 'rgba(217,88,59,.25)' : 'rgba(47,143,131,.25)'); v.line([[x, y - 8], [x, y + h]], { color: C[k], width: 2 }); v.dot(x, y - 8, 6, C[k]); });
  },
});
