import { demo, INK, BLUE, RED, FAINT, LINE, blue, TAU, noiseHit, struck } from '../../lib/demo.js';

let ev = [{ a: 0.4, r: 0.55 }, { a: 2.6, r: 0.7 }, { a: 2.75, r: 0.7 }, { a: 4.9, r: 0.42 }], th = 0, last = 0, arm = 0.62, hum, tex, tf, tilt;
const MAT = { rubber: { f: 380, q: 0.8, g: 0.5, hit: ['membrane', 120] }, metal: { f: 2900, q: 2.5, g: 0.28, hit: ['bar', 640] }, felt: { f: 900, q: 0.4, g: 0.2, hit: ['membrane', 70] }, paper: { f: 4800, q: 0.7, g: 0.35, hit: ['membrane', 260] } };
demo({
  controls: {
    rpm: { label: 'Speed', options: { 16: '16 rpm', 33.33: '33 rpm', 45: '45 rpm', 78: '78 rpm' }, value: '33.33' }, mat: { label: 'Needle on', options: { rubber: 'Rubber mat', metal: 'Bare metal', felt: 'Felt', paper: 'Sandpaper' }, value: 'metal' },
    press: { label: 'Needle pressure', min: 0, max: 1, value: 0.5 }, hum: { label: 'Motor hum', min: 0, max: 1, value: 0.35 }, amp: { label: 'Amplifier gain', min: 0.3, max: 6, value: 1.3, log: true, unit: '×' }, clear: { label: 'Clean the platter', button: true },
  },
  start(a, p) {
    this.g = a.gain(1, a.shaper((x) => Math.tanh(x * 1.5) / 1.5)); hum = a.gain(0, this.g); [1, 2, 3, 5].forEach((k, i) => a.osc('sine', 50 * k, a.gain([0.3, 0.5, 0.2, 0.1][i], hum)));
    tex = a.gain(0, this.g); tf = a.filter('bandpass', 1000, 1, tex); a.noise('pink', tf); tilt = a.gain(0, tex.gain); this.lfo = a.osc('sine', 0.5, tilt); const rum = a.gain(0.5, this.g); a.noise('brown', a.filter('lowpass', 70, 1, rum));
    th = 0; last = a.now; let prev = 0, phase = 0, pt = null;
    a.clock((t) => { if (pt == null) pt = t; const w = +p.rpm / 60 * TAU; const n = phase + (t - pt) * w; for (const e of ev) { const k = Math.ceil((phase - e.a) / TAU) * TAU + e.a; if (k >= phase && k < n && Math.abs(e.r - arm) < 0.16) { const when = pt + (k - phase) / w, m = MAT[p.mat]; a.play(a.tone('noiseHit', { f: 1200 + e.r * 3000, q: 1.5, decay: 0.012, mode: 'band', seed: e.a * 99 | 0 }), { t: when, gain: 0.5 + p.press * 0.6, dest: this.g }); a.play(a.tone('struck', m.hit[0], m.hit[1] * (0.8 + e.r * 0.5), { decay: 0.25, hard: 0.6 }), { t: when, gain: 0.25 + p.press * 0.6, dest: this.g }); a.mark(when, { e }); } } phase = n; pt = t; return 0.02; });
  },
  live(a, p) { const m = MAT[p.mat]; a.set(this.g.gain, p.amp); a.set(hum.gain, p.hum * 0.14); a.set(tf.frequency, m.f); a.set(tf.Q, m.q); a.set(tex.gain, m.g * p.press * (+p.rpm / 33) ** 0.7); a.set(tilt.gain, m.g * p.press * 0.6); a.set(this.lfo.frequency, +p.rpm / 60); },
  press() { ev = []; },
  pointer(t, x, y, a, v) { const cx = v.w * 0.42, cy = v.h * 0.52, R = v.h * 0.44, r = Math.hypot(x - cx, y - cy) / R; if (r > 1.02) { return; } if (x > cx + R * 0.35 && Math.abs(y - cy) < R * 0.14) { arm = Math.max(0.3, Math.min(0.92, r)); return; } if (t !== 'move' && r > 0.2 && (t === 'down' || !ev.length || Math.hypot(ev.at(-1).x - x, ev.at(-1).y - y) > 12)) ev.push({ a: ((Math.atan2(y - cy, x - cx) + th) % TAU + TAU) % TAU, r, x, y }); if (ev.length > 80) ev.shift(); },
  draw(v, p) {
    if (v.playing) { th = (v.time - 0.05) * +p.rpm / 60 * TAU; } const cx = v.w * 0.42, cy = v.h * 0.52, R = v.h * 0.44, fill = { rubber: '#d9d9d9', metal: '#f1f3f5', felt: '#e9e6e2', paper: '#e8ded0' }[p.mat];
    v.dot(cx, cy, R, fill); for (let r = 0.25; r < 1; r += 0.125) v.ring(cx, cy, R * r, 'rgba(0,0,0,.07)', 1); v.ring(cx, cy, R, INK, 1.5); v.dot(cx, cy, 4); v.line([[cx + Math.cos(-th) * R * 0.94, cy + Math.sin(-th) * R * 0.94], [cx + Math.cos(-th) * R, cy + Math.sin(-th) * R]], { width: 3 });
    const now = v.recent(0.25).map((m) => m.e); for (const e of ev) { const q = e.a - th, on = now.includes(e); v.dot(cx + Math.cos(q) * R * e.r, cy + Math.sin(q) * R * e.r, on ? 8 : 4, on ? RED : INK); }
    v.ring(cx, cy, R * arm, blue(0.35), 1); const nx = cx + R * arm; v.line([[v.w * 0.86, cy - R * 0.85], [v.w * 0.84, cy - R * 0.1], [nx, cy]], { width: 4, color: '#777' }); v.dot(v.w * 0.86, cy - R * 0.85, 12, '#777'); v.dot(nx, cy, 6, BLUE); v.text('The platter can be marked,', 24, 26, { color: INK }); v.text('the needle can be moved.', 24, 44, { color: INK });
  },
});
