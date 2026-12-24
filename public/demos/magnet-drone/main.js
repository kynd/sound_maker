import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, mtof } from '../../lib/demo.js';
import { master, S, ROOT } from '../../lib/toys.js';

const N = 7, LIM = { 3: [[1, 1], [9, 8], [4, 3], [3, 2], [16, 9]], 5: [[1, 1], [9, 8], [6, 5], [5, 4], [4, 3], [3, 2], [5, 3], [15, 8]], 7: [[1, 1], [8, 7], [7, 6], [5, 4], [4, 3], [7, 5], [3, 2], [7, 4]], 11: [[1, 1], [12, 11], [11, 9], [11, 8], [3, 2], [18, 11], [11, 6]] }, C = [INK, BLUE, RED, '#2f8f83', '#8a63b8', '#b58a2b', '#777'];
const list = (l) => [0, 1, 2, 3].flatMap((o) => LIM[l].map(([a, b]) => ({ s: 12 * Math.log2(a / b) + 12 * o, n: `${a}:${b}`, o }))); let pos = [0, 7.4, 12.3, 15.6, 19.2, 24.2, 27.5], vel = Array(N).fill(0), hist = [], vs = [], hand = -1, box;
demo({
  presets: {
    'Pulled into place': {}, 'No magnets': { mag: 0, drift: 0.35, wave: 'triangle', pos: [0, 0.3, 12.2, 12.5, 19.1, 19.4, 24.2] }, 'Eternal seventh': { lim: '7', mag: 1, drift: 0.05, root: 33, wave: 'sawtooth', tone: 1100, pos: [0, 7, 12, 21.7, 24, 28, 33.7] }, 'Strange metal': { lim: '11', mag: 0.7, ring: 0.75, wave: 'sine', root: 45, wash: 0.6 },
    'Restless strings': { mag: 0.55, drift: 1, wave: 'sawtooth', tone: 2500, trem: 0.4, wash: 0.4, root: 40 }, 'One note, seven ways': { mag: 0, drift: 0.12, root: 45, wave: 'sine', wash: 0.2, pos: [12, 12.08, 11.95, 12.15, 11.88, 12.03, 24.05] },
  },
  controls: {
    root: { sec: 'Pitch', ...ROOT(36, 24, 57) }, lim: { label: 'Magnets at ratios of', options: { 3: '2 and 3', 5: '2, 3, and 5', 7: '2, 3, 5, and 7', 11: '2, 3, and 11' }, value: '5' }, mag: { label: 'Strength of the magnets', min: 0, max: 1, value: 0.6 }, drift: { label: 'Restlessness', min: 0, max: 1, value: 0.25 }, count: { label: 'Voices', min: 1, max: 7, value: 6, step: 1, rnd: [3, 7] }, toss: { label: 'Throw them about', button: true },
    wave: { sec: 'Sound', label: 'Waveform', options: ['sine', 'triangle', 'sawtooth'], value: 'triangle' }, tone: { label: 'Tone', min: 150, max: 9000, value: 2600, log: true, unit: 'Hz', rnd: [700, 6000] }, ring: { label: 'Voices multiply', min: 0, max: 1, value: 0 }, trem: { label: 'Swell', min: 0, max: 1, value: 0.25 }, wash: { label: 'Room', min: 0, max: 1, value: 0.3 },
  },
  onPreset(x) { pos = [...(x.pos ?? [0, 7.4, 12.3, 15.6, 19.2, 24.2, 27.5])]; vel.fill(0); }, onShuffle() { pos = pos.map((_, i) => i ? Math.random() * 34 : 0); },
  start(a, p) {
    hist = []; const o = master(a, 0.75); this.lp = a.filter('lowpass', p.tone, 0.5, o); this.rv = a.reverb(3.5, { dest: o, wet: 0, bright: 0.4 }); this.lp.connect(this.rv); this.dry = a.gain(1, this.lp); this.rg = a.gain(0, this.lp);
    vs = pos.map((x, k) => { const g = a.gain(0, a.pan(k / 3 - 1, this.dry)), z = a.osc(p.wave, mtof(p.root + x), g); return { g, z, w: Math.random() * 6 }; }); for (let k = 0; k < N - 1; k++) { const m = a.gain(0, a.pan(S(0.8), this.rg)); vs[k].g.connect(m); vs[k + 1].z.connect(m.gain); }
    a.clock((t) => { const M = list(p.lim); pos.forEach((x, k) => { if (hand !== k) { let q = M[0]; for (const m of M) if (Math.abs(m.s - x) < Math.abs(q.s - x)) q = m; vel[k] = vel[k] * 0.9 + S(p.drift ** 1.5) * 0.06 + (q.s - x) * p.mag ** 2 * 0.05; pos[k] = clamp(x + vel[k], 0, 36); } vs[k].z.frequency.setTargetAtTime(mtof(p.root + pos[k]), t, 0.015); const sw = 1 - p.trem * (0.5 + 0.5 * Math.sin(t * (0.23 + k * 0.071) + vs[k].w)); vs[k].g.gain.setTargetAtTime(k < p.count ? 0.4 / Math.sqrt(p.count) * sw / (1 + pos[k] / 40) * (p.wave === 'sawtooth' ? 0.65 : 1) : 0, t, 0.05); }); hist.push({ t, x: [...pos] }); if (hist.length > 260) hist.shift(); return 0.04; });
  },
  live(a, p) { a.set(this.lp.frequency, p.tone); a.set(this.rv.wet, p.wash); a.set(this.dry.gain, 1 - p.ring * 0.85); a.set(this.rg.gain, p.ring * 2.2); vs.forEach((q) => { q.z.type = p.wave; }); },
  press() { pos = pos.map((_, i) => Math.random() * 35); vel.fill(0); },
  pointer(t, x, y, a, v) { if (t === 'up' || !box) { hand = -1; return; } const s = clamp((box.b - y) / box.h) * 36; if (t === 'down') hand = pos.slice(0, Math.round(v.p.count)).map((q, k) => [Math.abs(q - s), k]).sort((m, n) => m[0] - n[0])[0][1]; if (hand >= 0) { pos[hand] = s; vel[hand] = 0; } },
  draw(v, p) {
    const L = 58, W = v.w - 100, y0 = 40, H = v.h - 54, b = y0 + H, Y = (s) => b - s / 36 * H, T = 9; box = { b, h: H }; v.text('Voices, and the pitches that attract them. Any voice can be dragged.', 30, 26, { color: INK });
    for (const m of list(p.lim)) if (m.s <= 36) { v.line([[L, Y(m.s)], [L + W, Y(m.s)]], { color: m.n === '1:1' ? '#cfcfcf' : `rgba(0,0,0,${0.03 + p.mag * 0.07})`, width: 1 }); if (m.o === 0 || m.n === '1:1' || m.n === '3:2') v.text(m.n === '1:1' ? `${2 ** m.o}:1` : m.o ? '' : m.n, L - 8, Y(m.s) + 3, { size: 9, align: 'right', color: FAINT }); }
    for (let k = 0; k < Math.round(p.count); k++) { const h = hist.filter((q) => q.t <= v.t && v.t - q.t < T), pts = h.map((q) => [L + W - (v.t - q.t) / T * W, Y(q.x[k])]); if (v.playing && pts.length > 1) v.line(pts, { color: C[k], width: 1.6 }); v.dot(L + W, Y(pos[k]), 7, C[k]); v.text(Math.round(mtof(p.root + pos[k])), L + W + 12, Y(pos[k]) + 4, { size: 10, color: C[k] }); }
  },
});
