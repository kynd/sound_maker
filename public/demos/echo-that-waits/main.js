import { demo, rig, cut, tick, thump, deg, euclid, BPM, AMT, REL, AIR, SCALE, ROOT, SCALES, grid, last, INK, BLUE, RED, LINE, blue, red, clamp, S, pick } from '../../lib/rig.js';

const R = rig({ stab: ['Chord', BLUE, 0.85], cuts: ['Cuts', INK, 0.8], echo: ['Echo', '#8a63b8', 1.1] }, [['stab', 'echo', 'duck', (p) => p.wait, { sens: 4 }], ['cuts', 'echo', 'duck', (p) => p.wait * 0.8, { sens: 4 }], ['cuts', 'echo', 'mod', () => 1, { id: 'wow', verb: 'shaken by' }]], { time: () => 0.1 });
let rows = [[1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0]]; const B0 = rows.map((r) => [...r]), g = (s) => [...s].map(Number); const NMS = ['Chord', 'Cut'];
demo({
  sample: 'drums', restartOnSample: false,
  presets: {
    'After you': {}, 'Tunnel dub': { bpm: 72, fb: 0.88, beats: 3, tone: 900, wait: 1, rel: 0.6, dirt: 0.6, wash: 0.5, root: 33, rows: ['1000000000000000', '0000100000001010'] }, 'Bright rain': { tone: 5500, beats: 1, fb: 0.8, scale: 'pure', root: 57, rel: 0.3, sample: 'glass', rows: ['1000001000100000', '0010010010010010'] }, 'Broken answering machine': { sample: 'voice', dirt: 1, fb: 0.7, beats: 2, bits: 4, shake: 0.8, bpm: 104, rows: ['0000000010000000', '1000100110001001'] },
    'It does not wait': { wait: 0, fb: 0.6, beats: 3, bpm: 118 }, 'One chord, long answer': { fb: 0.96, wait: 1, rel: 1.6, tone: 1600, beats: 5, wash: 0.6, rows: ['1000000000000000', '0000000000000000'], bpm: 84, shake: 0.4 },
  },
  controls: {
    at: AMT('Part of it', 0.2), wild: AMT('Random parts', 0.3), wait: { sec: 'Between', ...AMT('Echo waits', 0.95, [0.5, 1]) }, rel: REL(0.35), shake: AMT('Cuts shake the tape', 0.25),
    fb: { sec: 'Echo', label: 'Repeats', min: 0, max: 1.02, value: 0.78, rnd: [0.5, 0.92] }, beats: { label: 'Distance', min: 1, max: 8, value: 3, step: 1, unit: '16ths' }, tone: { label: 'Tone', min: 200, max: 9000, value: 1900, log: true, unit: 'Hz' }, sweep: AMT('Tone moves', 0.5), dirt: AMT('Saturation', 0.35), bits: { label: 'Bits', min: 2, max: 14, value: 14, step: 1, rnd: [5, 14] },
    bpm: { sec: 'Pulse', ...BPM(96) }, scale: SCALE('minor'), root: ROOT(45), wash: { label: 'Room', min: 0, max: 1, value: 0.2 }, ...R.levels,
  },
  onPreset(x) { rows = x.rows ? x.rows.map(g) : B0.map((r) => [...r]); }, onShuffle() { rows = [euclid(16, pick([1, 2, 3]), pick([0, 3, 6])).map(Number), euclid(16, pick([2, 3, 5, 7]), pick([1, 2, 4])).map(Number)]; },
  start(a, p) {
    const L = R.start(a, p), send = a.gain(0.75, null), d = this.d = a.delay(0.3, null, 2), hp = a.filter('highpass', 120, 0.5, null), bp = this.bp = a.filter('lowpass', p.tone, 1.6, null), cr = this.cr = a.node('crush', { bits: p.bits, rate: 24000 }, null), sat = a.shaper((x) => Math.tanh(x * 2) / 1.6, null), f = this.f = a.gain(0, null); L.stab.connect(send); L.cuts.connect(send); send.connect(d); d.connect(hp).connect(bp).connect(sat).connect(cr); cr.connect(L.echo); cr.connect(f).connect(d); const w = this.w = a.gain(0, d.delayTime); R.mod.wow.connect(w);
    const n = SCALES[p.scale][1].length; a.clock((t, i) => { const s = i % 16, st = 15 / p.bpm; if (rows[0][s]) { const c = [0, 0, -2, 1][(i >> 5) % 4]; [0, 2, 4].forEach((k) => a.play(a.tone('epiano', deg(p.scale, Math.round(k * n / 7) + c + n, p.root), { dur: 1.2, bright: 0.8 }), { t, dur: 0.3, release: 0.2, gain: 0.3, dest: L.stab })); } if (rows[1][s]) a.play(cut(a, a.sample, Math.random() < p.wild ? Math.random() : p.at, 0.4), { t, dur: Math.min(0.16, st), attack: 0.002, release: 0.03, gain: 0.95, dest: L.cuts }); a.mark(t, { s, k: rows[0][s] ? 0 : rows[1][s] ? 1 : null }); return st; });
    a.clock((t) => { bp.frequency.setTargetAtTime(p.tone * 2 ** (p.sweep * 1.8 * Math.sin(t * 0.8)), t, 0.05); return 0.05; });
  },
  live(a, p) { a.set(this.f.gain, p.fb * (0.92 + p.dirt * 0.1)); a.set(this.d.delayTime, p.beats * 15 / p.bpm, 0.08); a.set(this.w.gain, p.shake * 0.02); this.cr.p({ bits: p.bits }); R.live(a, p); },
  pointer(t, x, y, a, v) { if (t !== 'down' || R.tap(x, y)) return; const h = grid.hit(this.gb, rows, x, y, NMS); if (h) rows[h[0]][h[1]] ^= 1; },
  draw(v, p) { const b = R.area(v), s = last(v, 's')?.s; this.gb = { ...b, h: 76 }; v.text('What is played. Below, how long it stays.', 30, 26, { color: INK }); grid.draw(v, this.gb, rows, v.playing ? s : -1, { names: NMS, colors: [BLUE, INK] }); const y0 = b.y + 94, h = b.h - 94, T = 6, step = p.beats * 15 / p.bpm; v.rect(b.x, y0, b.w, h, '#fafafa'); v.g.save(); v.g.beginPath(); v.g.rect(b.x, y0, b.w, h); v.g.clip(); const ev = v.playing ? v.recent(T).filter((m) => m.k != null) : [{ k: 0, age: 4 }, { k: 1, age: 2.4 }]; for (const m of ev) for (let j = 0; j < 26; j++) { const age = m.age - j * step; if (age < 0) break; const q = p.fb ** j; if (q < 0.03) break; const x = b.x + b.w - age / T * b.w, y = y0 + h * (0.12 + 0.8 * j / 14); v.dot(x, y, 1.5 + q * 7, j ? `rgba(138,99,184,${0.15 + q * 0.7})` : m.k ? INK : BLUE); } v.g.restore(); R.draw(v, p); },
});
