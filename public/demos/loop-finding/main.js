import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp, TAU } from '../../lib/demo.js';

const V = [{ at: 0.02, n: 0 }, { at: 0.21, n: 0 }, { at: 0.55, n: 0 }]; let srcs = [], filt, drag = -1;
demo({
  sample: 'epiano',
  controls: { len: { label: 'Loop length', min: 0.02, max: 1.6, value: 0.36, log: true, unit: 's' }, ratio: { label: 'Length ratio', min: 1, max: 1.5, value: 1.13, unit: '×' }, creep: { label: 'Search speed', min: 0, max: 1, value: 0.25 }, cut: { label: 'Filter', min: 120, max: 9000, value: 1100, log: true, unit: 'Hz' }, sweep: { label: 'Filter movement', min: 0, max: 1, value: 0.5 }, dust: { label: 'Dust', min: 0, max: 1, value: 0.4 }, find: { label: 'Find new loops', button: true } },
  start(a, p) {
    filt = a.filter('lowpass', p.cut, 3); const hp = a.filter('highpass', 90, 0.5, filt), b = a.sample, D = b.duration;
    V.forEach((h, k) => a.clock((t) => { const L = p.len * [1, p.ratio, p.ratio ** 2 / 1][k]; h.at = (h.at + p.creep * L * 0.02 * [1, 0.7, 1.3][k]) % 1; const off = Math.min(h.at * D, D - L - 0.03); a.play(b, { t, offset: Math.max(0, off), dur: L + 0.012, gain: 0.42, pan: (k - 1) * 0.7, attack: 0.006, release: 0.012, dest: hp }); h.t = t; h.L = L; h.c = (h.c ?? 0) + 1; return L; }, 0.05 + k * 0.8));
    a.clock((t) => { filt.frequency.setTargetAtTime(p.cut * 2 ** (p.sweep * 1.6 * Math.sin(t * 0.4)), t, 0.05); return 0.05; }); this.d = a.gain(0); a.play(a.samples.vinyl, { loop: true, dest: this.d, gain: 1.6 });
    a.clock((t, i) => { a.blip(55, { t, dur: 0.22, gain: 0.3, attack: 0.004 }); return p.len * 4 >= 0.3 ? p.len * (p.len < 0.2 ? 4 : 2) : 0.5; }, 3);
  },
  samples: ['vinyl'],
  live(a, p) { a.set(this.d.gain, p.dust); },
  press() { V.forEach((h) => { h.at = Math.random() * 0.9; }); },
  pointer(t, x, y, a, v) { const u = clamp((x - 30) / (v.w - 60), 0, 0.98); if (t === 'down') drag = V.map((h, i) => [Math.abs(h.at - u), i]).sort((p, q) => p[0] - q[0])[0][1]; V[drag].at = u; },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, h = v.h * 0.4, S = a?.sample, D = S?.duration ?? 8, C = [BLUE, RED, INK]; v.text('Three small windows on one recording. They can be moved.', L, 26, { color: INK }); v.wave(S, L, 40, W, h, 'rgba(52,52,52,.35)');
    V.forEach((q, k) => { const len = p.len * p.ratio ** k, x = L + q.at * W, w = Math.max(3, len / D * W); v.g.globalAlpha = 0.22; v.rect(x, 40, w, h, C[k]); v.g.globalAlpha = 1; v.rect(x, 40, w, h, null, C[k]); const cx = L + W * (0.2 + k * 0.3), cy = 40 + h + (v.h - h - 40) / 2, R = Math.min(56, (v.h - h - 60) / 2) * (0.7 + 0.2 * k), u = v.playing && q.L ? clamp((v.t - q.t) / q.L, -1, 1) : 0; v.ring(cx, cy, R, '#ccc', 1); const pts = []; for (let i = 0; i <= 200; i++) { const s = S ? S.getChannelData(0)[Math.floor((q.at * D + i / 200 * len) * S.sampleRate)] ?? 0 : 0, r = R * (1 + s * 0.6), an = i / 200 * TAU - TAU / 4; pts.push([cx + Math.cos(an) * r, cy + Math.sin(an) * r]); } v.line(pts, { color: C[k], width: 1.4 }); const an = u * TAU - TAU / 4; v.line([[cx, cy], [cx + Math.cos(an) * R, cy + Math.sin(an) * R]], { color: C[k] }); v.dot(cx + Math.cos(an) * R, cy + Math.sin(an) * R, 4, C[k]); });
  },
});
