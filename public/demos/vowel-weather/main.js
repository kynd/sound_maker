import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, mtof } from '../../lib/demo.js';
import { master, echo, pick, S, ROOT } from '../../lib/toys.js';

const V = { ee: [290, 2300], eh: [500, 1850], ah: [800, 1200], oh: [450, 800], oo: [325, 700], uh: [560, 1400] }, IV = { one: [0, 0.1, -0.1, 0.06], fifth: [0, 7, 12, -5], minor: [0, 3, 7, 10], cluster: [0, 1, 2, 3], wide: [-12, 0, 14, 19] }, C = [INK, BLUE, RED, '#2f8f83']; let M = [0, 1, 2, 3].map((k) => ({ x: Object.values(V)[k], to: Object.values(V)[k] })), hand = -1, box;
demo({
  sample: 'gravel',
  presets: {
    'Four singers': {}, 'Wind with a mouth': { src: 'noise', mouths: 2, res: 30, speed: 0.5, syl: 0, wash: 0.6, size: 0.8 }, 'Talking gravel': { src: 'sample', sample: 'gravel', mouths: 3, res: 16, syl: 0.8, tempo: 5, wash: 0.15, tune: 'wide' }, 'Broken machine': { src: 'gendy', mouths: 2, tune: 'fifth', res: 9, syl: 0.6, tempo: 7, echo: 0.35, root: 33 },
    'Giants': { src: 'saw', root: 24, size: 1.7, mouths: 4, tune: 'cluster', speed: 0.8, syl: 0.2, tempo: 1.2, wash: 0.7 }, 'Insects': { src: 'saw', root: 60, size: 0.5, res: 24, mouths: 4, tune: 'one', syl: 1, tempo: 12, speed: 6, echo: 0.25 },
  },
  controls: {
    src: { label: 'Sound in the throat', options: { saw: 'Vocal cords', noise: 'Breath', sample: 'The sound above', gendy: 'Random waveform' }, value: 'saw' }, root: ROOT(43, 24, 64), tune: { label: 'Singers sing', options: { one: 'One note', fifth: 'Fifths', minor: 'A minor chord', cluster: 'A cluster', wide: 'Wide intervals' }, value: 'fifth' }, breath: { label: 'Breath', min: 0, max: 1, value: 0.12, rnd: [0, 0.5] },
    mouths: { sec: 'Mouths', label: 'Mouths', min: 1, max: 4, value: 4, step: 1 }, size: { label: 'Throat size', min: 0.45, max: 2, value: 1, log: true, unit: '×' }, res: { label: 'Resonance', min: 2, max: 50, value: 11, log: true, rnd: [5, 30] }, speed: { label: 'Vowels change', min: 0.1, max: 10, value: 1.3, log: true, unit: 'per second', rnd: [0.4, 6] },
    syl: { sec: 'Speech', label: 'Syllables', min: 0, max: 1, value: 0.35 }, tempo: { label: 'Speed of speech', min: 0.5, max: 20, value: 3.2, log: true, unit: 'per second', rnd: [1, 9] }, glide: { label: 'Melody', min: 0, max: 1, value: 0.2 }, echo: { label: 'Echo', min: 0, max: 0.9, value: 0.1 }, wash: { label: 'Room', min: 0, max: 1, value: 0.35 },
  },
  restart: ['src'],
  start(a, p) {
    const o = master(a, 2); this.bus = a.gain(1, o); this.e = echo(a, { t: 0.29, dest: o }); this.rv = a.reverb(3, { dest: o, wet: 0 }); this.bus.connect(this.e); this.bus.connect(this.rv);
    M.forEach((m, k) => { const amp = m.amp = a.gain(0, a.pan([-0.2, 0.55, -0.7, 0.8][k], this.bus)); m.bp = [1, 0.6, 0.24].map((g, i) => a.filter('bandpass', 800, p.res, a.gain(g, amp))); const s = a.gain(1, null); m.bp.forEach((b) => s.connect(b)); m.lv = 0;
      m.cord = null; if (p.src === 'saw') { m.cord = a.osc('sawtooth', 100, a.gain(0.55, s)); a.osc('sine', 4.8 + k * 0.37, a.gain(12, m.cord.detune)); } if (p.src === 'sample') { m.play = a.play(a.sample, { loop: true, offset: k * 0.3 % a.sample.duration, gain: 4.5, dest: s }); } if (p.src === 'gendy') m.gn = a.node('gendy', { points: 9 + k * 3, ampStep: 0.05, timeStep: 0.04, min: 90, max: 130 }, a.gain(2.2, s), 0); m.nz = a.gain(0, s); a.noise('white', m.nz); let mel = 0;
      a.clock((t) => { if (hand !== k) m.to = pick(Object.values(V)); return (0.4 + Math.random() * 1.2) / p.speed; }); a.clock((t) => { if (Math.random() < p.glide) mel = pick([0, 2, 3, 5, 7, -2, -5]); else if (Math.random() < 0.3) mel = 0; const n = p.root + IV[p.tune][k] + mel, f = mtof(n); m.cord?.frequency.setTargetAtTime(f, t, 0.05); m.play?.playbackRate.setTargetAtTime(p.src === 'sample' ? 2 ** ((n - 43) / 12) : 1, t, 0.03); m.gn?.p({ min: f * 0.96, max: f * 1.05 }); const on = k < p.mouths, d = (0.6 + Math.random() * 0.8) / p.tempo, top = on ? 0.95 / Math.sqrt(p.mouths) * (0.7 + Math.random() * 0.4) : 0; m.amp.gain.setTargetAtTime(top, t, 0.02); if (p.syl > 0.02) m.amp.gain.setTargetAtTime(top * (1 - p.syl), t + d * 0.62, Math.min(0.05, d * 0.12)); m.nz.gain.setTargetAtTime((p.src === 'noise' ? 0.9 : 0) + p.breath * 0.7, t + 0.01, 0.02); m.top = top; if (on) a.mark(t, { k, d }); return d; });
      a.clock((t) => { const j = clamp(0.03 * p.speed + 0.03, 0, 0.5); m.x = m.x.map((c, i) => c + (m.to[i] - c) * j); [m.x[0], m.x[1], 2900].forEach((f, i) => { m.bp[i].frequency.setTargetAtTime(clamp(f / p.size, 50, 14000), t, 0.015); m.bp[i].Q.setTargetAtTime(p.res, t, 0.03); }); return 0.03; }); });
  },
  live(a, p) { const mk = Math.sqrt(p.res / 11); a.set(this.bus.gain, 0.95 * (p.src === 'noise' ? 1.5 : 1) * mk ** 0.7); a.set(this.e.wet, p.echo * 0.8); a.set(this.e.fb, 0.2 + p.echo * 0.6); a.set(this.rv.wet, p.wash); },
  pointer(t, x, y, a, v) { if (t === 'up' || !box) { hand = -1; return; } const f = box.inv(x, y); if (t === 'down') hand = M.slice(0, Math.round(v.p.mouths)).map((m, k) => [Math.hypot(box.X(m.x[1]) - x, box.Y(m.x[0]) - y), k]).sort((q, r) => q[0] - r[0])[0][1]; M[hand].to = f; },
  draw(v, p) {
    const L = 40, W = v.w - 80, T = 44, H = v.h - 70, l = Math.log, X = (f2) => L + (1 - l(f2 / 600) / l(2700 / 600)) * W, Y = (f1) => T + l(f1 / 250) / l(950 / 250) * H; box = { X, Y, inv: (x, y) => [250 * (950 / 250) ** clamp((y - T) / H), 600 * (2700 / 600) ** clamp(1 - (x - L) / W)] }; v.text('Every mouth is a point between the vowels, and can be dragged', L, 26, { color: INK });
    v.line([V.ee, V.eh, V.ah, V.oh, V.oo].map(([a, b]) => [X(b), Y(a)]), { color: LINE, width: 1.5, close: true }); for (const [n, [f1, f2]] of Object.entries(V)) v.text(n, X(f2), Y(f1) + 5, { size: 17, align: 'center', color: '#b9b9b9' });
    const ev = v.recent(0.5); M.slice(0, Math.round(p.mouths)).forEach((m, k) => { const x = X(m.x[1]), y = Y(m.x[0]), q = ev.filter((e) => e.k === k).at(-1), op = v.playing ? (q ? 1 - Math.min(1, q.age / q.d) * p.syl : 1 - p.syl) : 0.8, h = 4 + (m.x[0] - 250) / 700 * 24, w = 12 + (m.x[1] - 600) / 2000 * 22; v.g.beginPath(); v.g.ellipse(x, y, w, Math.max(1.5, h * op), 0, 0, 7); v.g.fillStyle = '#fff'; v.g.fill(); v.g.strokeStyle = C[k]; v.g.lineWidth = 4; v.g.stroke(); });
  },
});
