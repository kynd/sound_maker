import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, plateModes } from '../../lib/demo.js';

let n, hand = false, lx, ly, lt, auto = { s: 0.2, f: 0.4 };
const M = { cymbal: { m: plateModes(240, 34, 8, 5).map((m) => ({ ...m, a: m.a * 0.075 })), g: 0.3, h: 0.03 }, bowl: { m: [[228, 9], [631, 7], [1187, 5], [1880, 3.5], [2690, 2.4]].map(([f, d]) => ({ f, d, a: 0.11 })), g: 0.35, h: 0.01 }, foam: { m: [[410, 0.05], [980, 0.04], [1730, 0.035], [2600, 0.03], [3900, 0.02]].map(([f, d]) => ({ f, d, a: 0.3 })), g: 0.9, h: 0.25 }, wood: { m: [[92, 0.16], [205, 0.12], [390, 0.1], [710, 0.07], [1240, 0.05]].map(([f, d]) => ({ f, d, a: 0.24 })), g: 1.1, h: 0.18 }, glass: { m: [[810, 1.6], [1960, 1.1], [3420, 0.7], [5110, 0.4]].map(([f, d]) => ({ f, d, a: 0.1 })), g: 0.45, h: 0.02 } };
demo({
  controls: {
    obj: { label: 'Surface', options: { cymbal: 'Cymbal, bowed', bowl: 'Metal bowl', foam: 'Styrofoam', wood: 'Wooden board', glass: 'Glass edge' }, value: 'cymbal' }, force: { label: 'Pressure', min: 0, max: 1, value: 0.4 }, speed: { label: 'Speed', min: 0.01, max: 0.8, value: 0.16, log: true, unit: 'm/s' }, rough: { label: 'Roughness', min: 0, max: 1.5, value: 0.25 }, breathe: { label: 'Moving hand', toggle: true, value: true },
  },
  restart: ['obj'],
  start(a, p) { const m = M[p.obj]; n = a.node('friction', { modes: m.m, force: 0, speed: p.speed, rough: p.rough, gain: m.g, hiss: m.h }, a.gain(0.32), 0); a.clock((t) => { if (!hand) { const b = p.breathe ? 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.9) + 0.4 * Math.sin(t * 2.3)) : 1; auto = { f: p.force * b, s: p.speed * (p.breathe ? 0.7 + 0.5 * Math.sin(t * 0.53) : 1) }; n.p({ force: auto.f, speed: auto.s }); } return 0.03; }); },
  live(a, p) { n.p({ rough: p.rough }); },
  pointer(t, x, y, a, v) { const now = performance.now(); if (t === 'down') { hand = true; lx = x; ly = y; lt = now; return; } if (t === 'up') { hand = false; return; } const dt = Math.max(8, now - lt), s = clamp(Math.hypot(x - lx, y - ly) / dt * 0.25, 0, 0.9); auto = { s: auto.s * 0.8 + s * 0.2, f: v.p.force }; n?.p({ force: auto.f, speed: auto.s }); lx = x; ly = y; lt = now; },
  draw(v, p) {
    const L = 40, w = v.w * 0.42, y = v.h * 0.55, H = v.h * 0.3, X = (d) => L + (d + 1) / 2 * w, phi = (d) => Math.sqrt(80) * d * Math.exp(-40 * d * d + 0.5), pts = []; v.text('Friction against sliding speed', L, 26, { color: INK });
    for (let i = 0; i <= 200; i++) { const d = i / 100 - 1; pts.push([X(d), y - phi(d) * H]); } v.line([[L, y], [L + w, y]], { color: LINE }); v.line([[X(0), y - H * 1.1], [X(0), y + H * 1.1]], { color: LINE }); v.line(pts, { width: 2 }); v.text('grip', X(0.02), y - H - 10, { size: 11, color: BLUE }); v.text('slide', X(0.45), y - 12, { size: 11, color: RED });
    const t = v.playing && n?.view.vel, at = n?.view.at ?? 0; if (t) for (let i = 0; i < 90; i++) { const d = clamp(auto.s - t[(at - 1 - i * 2 + 512) & 255], -1, 1); v.dot(X(d), y - phi(d) * H, 3, Math.abs(d) < 0.11 ? blue(0.35) : 'rgba(217,88,59,.35)'); } else v.dot(X(p.speed), y - phi(p.speed) * H, 5, BLUE);
    const x1 = L + w + 50, W = v.w - x1 - 30; v.text('Speed of the surface', x1, 26, { color: INK }); v.line([[x1, y - clamp(auto.s) * H * 1.6], [x1 + W, y - clamp(auto.s) * H * 1.6]], { color: BLUE, width: 1 }); v.text('speed of the bow', x1 + W, y - clamp(auto.s) * H * 1.6 - 6, { size: 10, align: 'right', color: BLUE }); v.line([[x1, y], [x1 + W, y]], { color: LINE }); if (t) { const q = []; for (let i = 0; i < 256; i++) q.push([x1 + i / 255 * W, y - clamp(t[(at + i) & 255], -1, 1) * H * 1.6]); v.line(q, { width: 1.6 }); }
    v.text('Dragging across the picture moves the bow', x1, v.h - 10, { size: 11 });
  },
});
