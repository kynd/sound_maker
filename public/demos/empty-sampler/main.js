import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, TAU } from '../../lib/demo.js';

// A 6 × 3 m room seen from above: two loudspeakers, four walls, one listener.
const RX = 6, RY = 3, C = 343, SP = [[1.2, 0.35], [4.8, 0.35]]; let ear = [3, 2], gs = [], os = [], field = null, fkey = '';
const at = (f, x, y, wall, s) => { // pressure from one speaker and its mirror images behind the walls
  let re = 0, im = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const sx = i === 0 ? s[0] : i < 0 ? -s[0] : 2 * RX - s[0], sy = j === 0 ? s[1] : j < 0 ? -s[1] : 2 * RY - s[1], d = Math.hypot(x - sx, y - sy) + 0.3, g = wall ** (Math.abs(i) + Math.abs(j)) / d, k = TAU * f * d / C; re += g * Math.cos(k); im -= g * Math.sin(k); } return Math.hypot(re, im); };
demo({
  controls: {
    f: { label: 'First tone', min: 180, max: 9000, value: 880, log: true, unit: 'Hz' }, d: { label: 'Second tone, +', min: 0, max: 24, value: 1.5, unit: 'Hz' }, hi: { label: 'Third tone', min: 2000, max: 14000, value: 7040, log: true, unit: 'Hz' }, wall: { label: 'Wall reflection', min: 0, max: 0.95, value: 0.7 }, on: { label: 'Tones come and go', toggle: true, value: true },
  },
  start(a, p) {
    gs = []; os = []; const gate = [a.gain(1), a.gain(1), a.gain(1)]; for (let k = 0; k < 3; k++) { const o = a.osc('sine', 100, null); os.push(o); gs.push([-1, 1].map((e) => { const g = a.gain(0, a.pan(e, gate[k])); o.connect(g); return g; })); }
    let st = [1, 1, 0]; gate[2].gain.value = 0; a.clock((t) => { if (p.on) { const k = Math.floor(Math.random() * 3); st[k] ^= 1; } else st = [1, 1, 1]; if (st.every((x) => !x)) st[0] = Math.random() < 0.5 ? 1 : 0; st.forEach((x, k) => gate[k].gain.setTargetAtTime(x, t, 0.006)); return 2 + Math.random() * 5; }, 5); this.gate = gate; this.listen(a, p);
  },
  listen(a, p) { [p.f, p.f + p.d, p.hi].forEach((f, k) => { a.set(os[k].frequency, f, 0.01); [-0.09, 0.09].forEach((e, i) => a.set(gs[k][i].gain, clamp((k === 2 ? 0.06 : 0.16) * at(f, ear[0] + e, ear[1], p.wall, SP[k % 2]), 0, 0.3), 0.04)); }); },
  live(a, p) { this.listen(a, p); },
  pointer(t, x, y, a, v) { ear = [clamp((x - 30) / (v.w - 60)) * RX, clamp((y - 40) / (v.h - 60)) * RY]; this.listen(a, v.p); },
  draw(v, p) {
    const L = 30, T = 40, W = v.w - 60, H = v.h - 60, key = p.f.toFixed(1) + p.wall.toFixed(2);
    if (key !== fkey) { fkey = key; const w = 200, h = 100; field = document.createElement('canvas'); field.width = w; field.height = h; const c = field.getContext('2d'), im = c.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = clamp(at(p.f, (i + 0.5) / w * RX, (j + 0.5) / h * RY, p.wall, SP[0]) * 0.62), o = (j * w + i) * 4; im.data[o] = 255 - 206 * q; im.data[o + 1] = 255 - 142 * q; im.data[o + 2] = 255 - 33 * q; im.data[o + 3] = 255; } c.putImageData(im, 0, 0); }
    v.g.imageSmoothingEnabled = true; v.g.drawImage(field, L, T, W, H); v.rect(L, T, W, H, null, '#999'); v.text('Loudness of the first tone across a room, from above. The listener can be dragged.', L, 26, { color: INK });
    SP.forEach(([x, y]) => v.rect(L + x / RX * W - 10, T + y / RY * H - 7, 20, 14, INK)); const x = L + ear[0] / RX * W, y = T + ear[1] / RY * H; v.dot(x, y, 10, '#fff'); v.ring(x, y, 10, RED, 2.5); v.dot(x - 11, y, 3, RED); v.dot(x + 11, y, 3, RED); v.text('6 m', L + W, T + H + 14, { size: 10, align: 'right', color: FAINT });
  },
});
