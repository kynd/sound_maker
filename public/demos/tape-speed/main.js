import { demo, INK, BLUE, FAINT, LINE, blue, TAU } from '../../lib/demo.js';

let src, wow, flut, pos = 0, last = 0, spin = 0, held = 1;
demo({
  sample: 'piano',
  controls: {
    speed: { label: 'Speed', min: 0.12, max: 4, value: 0.5, log: true, unit: '×' }, wow: { label: 'Wow, 0.6 Hz', min: 0, max: 1, value: 0.3 }, flut: { label: 'Flutter, 9 Hz', min: 0, max: 1, value: 0.15 },
    back: { label: 'Play backwards', toggle: true, value: false }, hold: { label: 'Hand on the reel', toggle: true, value: false },
  },
  restart: ['back'],
  start(a, p) {
    pos = 0; last = a.now; const hiss = a.gain(0.012); a.noise('white', a.filter('highshelf', 5000, 0.7, hiss));
    const sat = a.shaper((x) => Math.tanh(x * 1.6) / 1.6); const lp = a.filter('lowpass', 9000, 0.5, sat);
    src = a.play(p.back ? a.reversed(a.sample) : a.sample, { loop: true, dest: lp, gain: 0.7, rate: p.speed });
    wow = a.gain(0, src.playbackRate); flut = a.gain(0, src.playbackRate); a.osc('sine', 0.6, wow); a.osc('sine', 9.1, flut);
  },
  live(a, p) { a.set(src.playbackRate, p.hold ? 0 : p.speed, p.hold ? 0.35 : 0.18); a.set(wow.gain, p.wow * 0.05 * p.speed); a.set(flut.gain, p.flut * 0.03 * p.speed); },
  draw(v, p, a) {
    if (v.playing) { const dt = Math.min(0.1, v.t - last), w = p.wow * 0.05 * Math.sin(v.time * TAU * 0.6) * 4; held += ((p.hold ? 0 : 1) - held) * dt * 4; const s = p.speed * held * (1 + w); pos = (pos + dt * s / a.sample.duration) % 1; spin += dt * s * 3; last = v.t; }
    const y = v.h * 0.36, R = v.h * 0.24, x1 = v.w * 0.24, x2 = v.w * 0.76, r1 = R * (0.92 - pos * 0.42), r2 = R * (0.5 + pos * 0.42), hy = y + R + 22;
    for (const [x, r] of [[x1, r1], [x2, r2]]) { v.dot(x, y, r, '#e4e4e4'); v.ring(x, y, R, FAINT, 1); v.dot(x, y, R * 0.34, '#fff'); for (let k = 0; k < 3; k++) { const t = spin + k * TAU / 3; v.line([[x + Math.cos(t) * R * 0.1, y + Math.sin(t) * R * 0.1], [x + Math.cos(t) * R * 0.34, y + Math.sin(t) * R * 0.34]], { width: 3 }); } v.ring(x, y, R * 0.34); }
    v.line([[x1 - r1, y], [x1 - r1 * 0.5, hy], [x2 + r2 * 0.5, hy], [x2 + r2, y]], { width: 1.5 }); v.rect(v.w / 2 - 22, hy - 20, 44, 18, INK); v.text('Playback head', v.w / 2, hy - 28, { align: 'center', size: 11 });
    const wy = hy + 12, wh = v.h - wy - 8; v.wave(a?.sample, 30, wy, v.w - 60, wh, 'rgba(52,52,52,.45)'); const px = 30 + (p.back ? 1 - pos : pos) * (v.w - 60); v.line([[px, wy], [px, wy + wh]], { color: BLUE, width: 2 });
  },
});
