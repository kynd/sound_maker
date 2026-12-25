import { demo, rig, cut, matter, thump, tick, euclid, steps, deg, BPM, AMT, REL, CUT, SPEED, AIR, SCALE, ROOT, MATERIALS, last, inside, INK, BLUE, RED, LINE, blue, clamp, S } from '../../lib/rig.js';

const R = rig({ morph: ['Morph', BLUE, 0.85], loop: ['Loop', '#2f8f83', 0.8, { f: (p) => p.cut, q: (p) => p.res }], kick: ['Kick', INK, 0.75, { dry: 1 }] }, [['kick', 'loop', 'duck', (p) => p.duck], ['morph', 'loop', 'filter', (p) => p.open, { rel: (p) => p.rel * 1.4 }], ['kick', 'morph', 'duck', (p) => p.duck * 0.4]]);
let pos = [0.4, 0.3], mel = Array.from({ length: 16 }, Math.random);
demo({
  sample: 'strings', restartOnSample: false,
  presets: {
    'Low tide': {}, 'Glass over drums': { sample: 'drums', x: 0.95, y: 0.4, cut: 260, open: 5, duck: 0.4, hits: 5, bpm: 88, scale: 'hira', root: 57, wash: 0.45 }, 'Skin and voices': { sample: 'voice', x: 0.15, y: 0.9, ring: 0.7, hits: 11, open: 3.5, cut: 500, duck: 0.9, rel: 0.5, bpm: 118, root: 40 },
    'Kick you cannot hear': { l_kick: 0, duck: 1, rel: 0.55, hits: 3, sample: 'piano', cut: 1800, open: 2, bpm: 104, x: 0.8, y: 0.8, wash: 0.5 }, 'Rubber gamelan': { x: 0.6, y: 0.5, roam: 0.9, hits: 13, ring: 0.4, sample: 'gong', speed: 0.6, cut: 200, open: 5, bpm: 126, scale: 'pure' }, 'Backwards sea': { sample: 'guitar', back: 1, speed: 0.5, cut: 900, open: 3, kicks: 2, hits: 4, ring: 2.2, x: 0.7, y: 0.95, bpm: 70, wash: 0.7, echo: 0.4 },
  },
  controls: {
    at: AMT('Part of the recording', 0.1), speed: SPEED(1), back: AMT('Backwards', 0, [0, 0.6]),
    x: { sec: 'Morph', ...AMT('Left to right', 0.4) }, y: AMT('Top to bottom', 0.3), roam: AMT('Wanders by itself', 0.3), ring: { label: 'Ringing', min: 0.1, max: 3, value: 1, log: true, unit: '×' }, hits: { label: 'Blows in 16 steps', min: 0, max: 16, value: 7, step: 1, rnd: [3, 12] },
    duck: { sec: 'Between', ...AMT('Kick pushes the loop', 0.8) }, rel: REL(0.35), open: { label: 'Blows open the loop', min: 0, max: 6, value: 4, unit: 'octaves', rnd: [1, 5] }, cut: CUT(320, 'Loop when closed'), res: { label: 'Resonance', min: 0.3, max: 14, value: 2, log: true, rnd: [0.6, 6] },
    bpm: { sec: 'Pulse', ...BPM(96) }, kicks: { label: 'Kicks in 16 steps', min: 0, max: 12, value: 4, step: 1, rnd: [2, 7] }, scale: SCALE('penta'), root: ROOT(45), ...AIR(0.15, 0.3), ...R.levels,
  },
  onPreset() { mel = mel.map(Math.random); },
  start(a, p) {
    const L = R.start(a, p); a.clock((t, i) => {
      const st = 15 / p.bpm, s = i % 16, w = p.roam * 0.5; if (Math.random() < 0.04) mel[Math.floor(Math.random() * 16)] = Math.random(); pos = [clamp(p.x + w * Math.sin(t * 0.37)), clamp(p.y + w * Math.sin(t * 0.29 + 1))];
      if (s % 8 === 0) { const d = st * 8, rev = Math.random() < p.back, part = (p.at + (s ? 0.12 : 0)) % 1; a.play(cut(a, a.sample, part, d * p.speed), { t, rate: p.speed, reverse: rev, dur: d + 0.01, attack: 0.01, release: 0.02, dest: L.loop }); }
      if (euclid(16, p.kicks)[s]) thump(a, t, L.kick); if (euclid(16, p.hits, 2)[s]) { const f = deg(p.scale, Math.floor(mel[s] * steps(p.scale, 2)), p.root); a.play(matter(a, f, pos[0], pos[1], p.ring), { t, gain: 0.5, pan: mel[s] - 0.5, dest: L.morph }); a.mark(t, { x: pos[0], y: pos[1] }); } return st;
    });
  },
  live: R.live, pointer(t, x, y, a, v) { if (t === 'down' && R.tap(x, y)) return; const b = R.area(v); if (t !== 'up' && inside(b, x, y)) { window.__demo.set('x', clamp((x - b.x) / b.w)); window.__demo.set('y', clamp((y - b.y) / b.h)); } },
  draw(v, p) { const b = R.area(v), P = (x, y) => [b.x + x * b.w, b.y + y * b.h]; v.text('The material of the blows. The point can be dragged.', 30, 26, { color: INK }); v.rect(b.x, b.y, b.w, b.h, '#fafafa', LINE); MATERIALS.forEach((n, i) => v.text(n, b.x + (i % 2 ? b.w - 8 : 8), b.y + (i > 1 ? b.h - 10 : 18), { align: i % 2 ? 'right' : 'left', color: INK })); const e = v.playing ? R.env(1) : 0.4, k = v.playing ? R.env(0) : 0.2; for (let i = 0; i < 5; i++) { const y0 = b.h * (0.35 + i * 0.13) + k * p.duck * 34; v.line(Array.from({ length: 60 }, (_, j) => { const u = j / 59; return [b.x + u * b.w, b.y + y0 + Math.sin(u * 9 + i * 1.3 + v.t * 0.7) * (4 + e * 13)]; }), { color: `rgba(47,143,131,${0.15 + e * 0.5})`, width: 1 + e * 2 }); } for (const m of v.recent(1)) v.ring(...P(m.x, m.y), 5 + m.age * 34, blue(0.8 * (1 - m.age)), 2); v.dot(...P(p.x, p.y), 5, '#c5c5c5'); v.dot(...P(...(v.playing ? pos : [p.x, p.y])), 8, RED); R.draw(v, p); },
});
