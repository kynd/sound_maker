import { demo, INK, BLUE, FAINT, LINE, blue, mtof } from '../../lib/demo.js';

let n; const MEL = [50, 53, 57, 55, 50, 48, 45, 57];
demo({
  controls: {
    breath: { label: 'Breath pressure', min: 0, max: 1.4, value: 0.85 }, f: { label: 'Tube pitch', min: 55, max: 700, value: 147, log: true, unit: 'Hz' },
    stiff: { label: 'Reed stiffness', min: 0.1, max: 0.8, value: 0.33 }, noise: { label: 'Air noise', min: 0, max: 1, value: 0.12 }, bright: { label: 'Tube hardness', min: 0.08, max: 0.95, value: 0.5 },
    mel: { label: 'Play a melody', toggle: true, value: true },
  },
  start(a, p) {
    const lp = a.filter('lowpass', 5000, 0.5); n = a.node('tube', { freq: p.f, breath: p.breath, noise: p.noise, stiff: p.stiff, bright: p.bright, on: 1 }, lp, 0);
    a.clock((t, i) => { if (p.mel) { n.p({ freq: p.f * mtof(MEL[i % 8]) / mtof(50), on: 1 }); setTimeout(() => p.mel && n.p({ on: i % 4 === 3 ? 0 : 1 }), 520); } return i % 4 === 3 ? 1.1 : 0.55; });
  },
  live(a, p) { n.p({ breath: p.breath, stiff: p.stiff, noise: p.noise, bright: p.bright }); if (!p.mel) n.p({ freq: p.f, on: 1 }); },
  draw(v, p) {
    const L = 120, W = v.w - 180, y = v.h * 0.5, R = v.h * 0.2, b = v.playing && n?.view.bore; 
    v.text('Pressure along the tube', L, 26, { color: INK });
    v.line([[L, y - R], [L + W, y - R]], { width: 2 }); v.line([[L, y + R], [L + W, y + R]], { width: 2 });
    for (let i = 0; i < 120; i++) { const q = b ? b[i] : 0; v.rect(L + i / 120 * W, y - R + 2, W / 120 + 0.5, R * 2 - 4, q > 0 ? blue(Math.min(0.85, q * 0.6)) : `rgba(217,88,59,${Math.min(0.85, -q * 0.6)})`); }
    if (b) { const pts = []; for (let i = 0; i < 120; i++) pts.push([L + i / 119 * W, y - Math.max(-1, Math.min(1, b[i] * 0.6)) * R]); v.line(pts, { width: 1.5 }); }
    const gap = b ? Math.max(0, Math.min(1, 0.5 - b[0] * 0.3)) : 0.5; v.line([[L - 60, y - R], [L, y - R]], { width: 2 }); v.line([[L, y + R], [L - 30, y + R * 0.7], [L - 60, y - R + gap * R * 0.9]], { color: INK, width: 4 }); v.text('Reed', L - 60, y + R + 20); 
    for (let i = 0; i < 4; i++) { const x = L - 100 + (v.playing ? (v.t * 60 * p.breath + i * 14) % 40 : i * 10); v.line([[x, y - R * 0.6 + i * 9], [x + 10, y - R * 0.6 + i * 9]], { color: FAINT }); }
    v.text('Open end', L + W, y + R + 20, { align: 'right' });
  },
});
