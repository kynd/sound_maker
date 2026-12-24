import { demo, INK, BLUE, RED, FAINT, LINE, blue, clamp } from '../../lib/demo.js';

const R = { one: [1], chord: [4, 5, 6], poly: [3, 4], bell: [5, 7, 9, 11] }, C = [INK, BLUE, RED, '#2f8f83']; let dir = 1; const last = [];
demo({
  controls: { rate: { label: 'Pulses per second', min: 0.5, max: 600, value: 1.2, log: true }, glide: { label: 'Slide up and down', toggle: true, value: true }, voices: { label: 'Pulse trains', options: { one: 'One', poly: '3 against 4', chord: '4 : 5 : 6', bell: '5 : 7 : 9 : 11' }, value: 'chord' }, snd: { label: 'Each pulse is a', options: { click: 'Click', wood: 'Knock on wood', drop: 'Drop' }, value: 'wood' }, col: { label: 'Pulse color', min: 200, max: 6000, value: 1100, log: true, unit: 'Hz' } },
  start(a, p) {
    const o = a.gain(1); o.connect(a.reverb(1, { wet: 0.15 })); const rs = R[p.voices], base = rs[0]; dir = 1;
    rs.forEach((r, k) => { a.clock((t) => { const f = p.rate * r / base, n = p.snd === 'click' ? a.tone('noiseHit', { f: p.col, q: 1.5, decay: 0.002, mode: 'band' }) : p.snd === 'wood' ? a.tone('struck', 'bar', +(p.col * (1 + k * 0.12)).toFixed(0), { decay: 0.012, hard: 0.35, dur: 0.05 }) : a.tone('kick', { f: p.col * 0.6, sweep: p.col, decay: 0.03, click: 0 }); a.play(n, { t, gain: 1.25 / Math.sqrt(rs.length) / Math.max(1, (f / 60) ** 0.5), dur: 0.05, attack: 0, dest: o, pan: rs.length > 1 ? (k / (rs.length - 1) - 0.5) * 1.2 : 0 }); if (f < 90) a.mark(t, { k }); return 1 / f; }); });
    a.clock((t) => { if (p.glide) { const n = p.rate * 2 ** (dir * 0.035); if (n > 420) dir = -1; if (n < 0.7) dir = 1; window.__demo.set('rate', clamp(n, 0.5, 600)); } return 0.06; });
  },
  restart: ['voices'],
  draw(v, p) {
    const L = 40, W = v.w - 80, rs = R[p.voices], X = (f) => L + Math.log(f / 0.5) / Math.log(1200) * W, y = v.h * 0.3; v.text('One scale from rhythm to pitch', L, 26, { color: INK });
    v.g.fillStyle = (() => { const g = v.g.createLinearGradient(L, 0, L + W, 0); g.addColorStop(0, '#f4f4f4'); g.addColorStop(0.44, '#f4f4f4'); g.addColorStop(0.6, '#dbe6fa'); g.addColorStop(1, '#a9c4f3'); return g; })(); v.g.fillRect(L, y - 22, W, 44); [1, 2, 4, 8, 16, 30, 60, 125, 250, 500].forEach((f) => { v.line([[X(f), y + 22], [X(f), y + 28]], { color: '#999', width: 1 }); v.text(f, X(f), y + 42, { size: 10, align: 'center', color: FAINT }); }); v.text('rhythm', X(2), y - 30, { align: 'center', size: 11 }); v.text('flutter', X(15), y - 30, { align: 'center', size: 11 }); v.text('pitch', X(150), y - 30, { align: 'center', size: 11 });
    rs.forEach((r, k) => { const x = X(p.rate * r / rs[0]); if (x < L + W + 4) { v.line([[x, y - 24], [x, y + 24]], { color: C[k], width: 3 }); } });
    const y1 = v.h * 0.52, H = v.h - y1 - 16, rh = H / rs.length, win = clamp(6 / p.rate * 2, 0.02, 4); v.text(`The last ${win < 0.1 ? (win * 1000).toFixed(0) + ' ms' : win.toFixed(1) + ' s'}`, L, y1 - 8, { size: 11 }); rs.forEach((r, k) => { const yy = y1 + rh * (k + 0.5), f = p.rate * r / rs[0]; v.line([[L, yy], [L + W, yy]], { color: LINE }); if (f < 85 && v.playing) for (const m of v.recent(win).filter((m) => m.k === k)) v.rect(L + W - m.age / win * W - 1.5, yy - rh * 0.36, 3, rh * 0.72, C[k]); else for (let i = 0, n = f * win; i < n && i < 400; i++) v.rect(L + (i + 0.5) / n * W, yy - rh * 0.36, Math.max(1, Math.min(3, W / n / 2)), rh * 0.72, C[k]); });
  },
});
