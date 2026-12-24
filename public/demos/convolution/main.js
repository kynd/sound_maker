import { demo, INK, BLUE, LINE, SAMPLES } from '../../lib/demo.js';

let wet, dry, ir = null, irView = null; const O = { room: 'Large hall', gong: SAMPLES.gong, glass: SAMPLES.glass, bowed: SAMPLES.bowed, drops: SAMPLES.drops, voice: SAMPLES.voice, gravel: SAMPLES.gravel };
demo({
  sample: 'drums', samples: ['gong', 'glass', 'bowed', 'drops', 'voice', 'gravel'],
  controls: { space: { label: 'Space', options: O, value: 'gong' }, len: { label: 'Space length', min: 0.05, max: 6, value: 2.5, log: true, unit: 's' }, rev: { label: 'Reverse the space', toggle: true, value: false }, mix: { label: 'Mix', min: 0, max: 1, value: 0.85 } },
  restart: ['space', 'len', 'rev'],
  start(a, p) {
    wet = a.gain(0); dry = a.gain(0); const n = Math.floor(p.len * a.sr), x = new Float32Array(n), s = p.space === 'room' ? null : a.samples[p.space].getChannelData(0); let e = 0, lp = 0;
    for (let i = 0; i < n; i++) { const u = i / n; if (s) x[i] = (s[i] ?? 0) * Math.min(1, (1 - u) * 6); else { lp += (Math.random() * 2 - 1 - lp) * (0.6 - 0.5 * u); x[i] = lp * Math.exp(-6 * u); } }
    if (p.rev) x.reverse(); for (const q of x) e += q * q; const k = 1 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) x[i] *= k; ir = a.buffer(x); let pk = 0; for (const q of x) pk = Math.max(pk, Math.abs(q)); irView = a.buffer(x.map((q) => q / pk));
    const c = a.ctx.createConvolver(); c.normalize = false; c.buffer = ir; c.connect(wet); const src = a.play(a.sample, { loop: true, dest: c, gain: 0.28 }); a.play(a.sample, { loop: true, dest: dry, gain: 0.6 });
  },
  live(a, p) { a.set(wet.gain, p.mix * 1.1); a.set(dry.gain, 1 - p.mix); },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, h = v.h * 0.3, y2 = v.h * 0.54; v.text('Sound', L, 26, { color: INK }); v.wave(a?.sample, L, 34, W, h); v.rect(L, y2 - 10, 190, 18, "#fff"); v.text(`Space: ${O[p.space]}, ${p.len.toFixed(2)} s`, L, y2 + 4, { color: BLUE }); v.wave(irView, L, y2 + 10, Math.max(30, W * p.len / 6), h * 1.1, BLUE);
    if (a?.sample && v.playing) { const D = a.sample.duration, t = v.time % D, x = L + t / D * W; v.line([[x, 34], [x, 34 + h]], { color: BLUE, width: 2 }); v.line([[x, 34 + h], [L, y2 + 12]], { color: LINE }); v.text('×', x, 34 + h + 16, { color: BLUE, align: 'center', size: 15 }); }
    v.text('Every sample of the sound starts its own copy of the space', L + W, y2 + 4, { size: 11, align: 'right' });
  },
});
