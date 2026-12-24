import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, TAU } from '../../lib/demo.js';

let wounds = [[0.9, 0.45, 0.5], [2.3, 0.62, 0.7], [4.4, 0.5, 0.9]], heads = []; const S = 1 / 75;
demo({
  sample: 'strings',
  controls: { stick: { label: 'Damage', min: 0, max: 1, value: 0.75 }, loop: { label: 'Jump back', min: 1, max: 60, value: 14, step: 1, log: true, unit: 'sectors' }, voices: { label: 'Discs at once', min: 1, max: 4, value: 3, step: 1 }, rate: { label: 'Playback pitch', min: 0.25, max: 2, value: 1, log: true, unit: '×' }, err: { label: 'Error noise', min: 0, max: 1, value: 0.35 }, low: { label: 'High cut', min: 400, max: 14000, value: 5200, log: true, unit: 'Hz' }, clean: { label: 'Clean the disc', button: true } },
  start(a, p) {
    this.f = a.filter('lowpass', p.low, 0.4); const b = a.sample, D = b.duration; heads = [];
    for (let k = 0; k < 4; k++) { const h = { pos: k * D * 0.23, k, stuck: 0, L: 0 }; heads.push(h); const pan = a.pan((k - 1.5) / 2.2, this.f), r = [1, 0.5, 1.5, 0.75][k];
      a.clock((t) => { if (k >= Math.round(p.voices)) { h.off = true; return 0.2; } h.off = false; const rate = p.rate * r, n = Math.max(1, Math.round(p.loop * (0.6 + 0.4 * k)));
        if (h.stuck <= 0) { h.L = (3 + Math.floor(Math.random() * 40)) * S; if (Math.random() < p.stick && wounds.length) { h.stuck = 3 + Math.floor(Math.random() * 18 * p.stick); h.L = n * S; h.at = h.pos; h.w = Math.floor(Math.random() * wounds.length); } }
        const L = h.L, at = h.stuck > 0 ? h.at : h.pos; if (at + L * rate > D - 0.05) { h.pos = 0; h.at = 0; h.stuck = 0; return 0.001; }
        a.play(b, { t, offset: at, dur: L, rate, gain: 0.52, attack: 0, release: 0.0004, dest: pan }); if (h.stuck > 0) { h.stuck--; if (Math.random() < p.err) a.play(a.noiseBuffer('white'), { t, offset: Math.random() * 3, dur: 0.0015 + Math.random() * 0.002, gain: 0.35, attack: 0, release: 0.0002, dest: pan }); a.mark(t, { k, skip: 1, w: h.w, at: at / D, L }); if (!h.stuck) h.pos = h.at + L * rate * 1.4; } else { h.pos = at + L * rate; a.mark(t, { k, at: at / D, L }); } return L; }, 0.05 + k * 1.3); }
  },
  live(a, p) { a.set(this.f.frequency, p.low); },
  press() { wounds = []; },
  pointer(t, x, y, a, v) { const cx = v.w * 0.27, cy = v.h * 0.52, R = v.h * 0.44, r = Math.hypot(x - cx, y - cy) / R; if (r < 0.25 || r > 1) return; const an = Math.atan2(y - cy, x - cx); if (t === 'down') wounds.push([an, r, 0.3]); else if (t === 'drag' && wounds.length) { const w = wounds.at(-1); w[2] = clamp(Math.abs(r - w[1]) + 0.3, 0.3, 1.2); } if (wounds.length > 14) wounds.shift(); },
  draw(v, p) {
    const cx = v.w * 0.27, cy = v.h * 0.52, R = v.h * 0.44, m = v.recent(6), hot = new Set(m.filter((q) => q.skip && q.age < 0.2).map((q) => q.w)); v.dot(cx, cy, R, '#f3f4f6'); for (let k = 0; k < 12; k++) v.ring(cx, cy, R * (0.3 + k * 0.058), blue(0.1), 1); v.ring(cx, cy, R, INK); v.dot(cx, cy, R * 0.2, '#fff'); v.ring(cx, cy, R * 0.2, FAINT, 1); v.ring(cx, cy, R * 0.08);
    wounds.forEach(([an, r, l], i) => v.line([[cx + Math.cos(an) * R * r, cy + Math.sin(an) * R * r], [cx + Math.cos(an + 0.25) * R * Math.min(0.98, r + l * 0.4), cy + Math.sin(an + 0.25) * R * Math.min(0.98, r + l * 0.4)]], { color: hot.has(i) ? RED : '#888', width: hot.has(i) ? 4 : 2 }));
    heads.forEach((h) => { if (h.off || !v.playing) return; const q = m.filter((z) => z.k === h.k).at(-1); if (!q) return; const r = 0.28 + q.at * 0.68, an = q.skip ? wounds[q.w]?.[0] ?? 0 : v.t * 9 + h.k; v.dot(cx + Math.cos(an) * R * r, cy + Math.sin(an) * R * r, 5, q.skip ? RED : BLUE); });
    v.text('The disc can be scratched', 24, 26, { color: INK }); const x = v.w * 0.55, W = v.w - x - 24, y0 = 44, H = v.h - 66, T = 6; v.text('Read position over time', x, 26); v.rect(x, y0, W, H, null, LINE); for (const q of m) { const x1 = x + W - q.age / T * W, w = q.L / T * W; if (x1 < x) continue; const y = y0 + H - 4 - q.at * (H - 8); v.line([[x1, y], [Math.min(x + W, x1 + w), y - q.L / 7 * H]], { color: q.skip ? RED : INK, width: 1.6 }); }
  },
});
