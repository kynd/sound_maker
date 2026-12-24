import { demo, INK, BLUE, FAINT, LINE, blue, clamp, lerp } from '../../lib/demo.js';

const V = { a: [800, 1150], e: [400, 2000], i: [290, 2300], o: [450, 800], u: [325, 700], æ: [660, 1700], ø: [370, 1550] };
let bp, src, nz, cur = [800, 1150], goal = [800, 1150], hand = false;
const X = (f2, v) => v.w - 40 - Math.log(f2 / 550) / Math.log(2700 / 550) * (v.w * 0.55), Y = (f1, v) => 44 + Math.log(f1 / 230) / Math.log(950 / 230) * (v.h - 74);
demo({
  controls: {
    f: { label: 'Pitch', min: 45, max: 500, value: 118, log: true, unit: 'Hz' }, breath: { label: 'Breath', min: 0, max: 1, value: 0.12 }, tight: { label: 'Resonance', min: 2, max: 40, value: 11, log: true },
    size: { label: 'Throat size', min: 0.5, max: 1.7, value: 1, unit: '×' }, speak: { label: 'Wander', toggle: true, value: true },
  },
  start(a, p) {
    const sum = a.gain(1.8); bp = [1, 0.55, 0.22, 0.1].map((g, i) => a.filter('bandpass', [800, 1150, 2800, 3700][i], 10, a.gain(g, sum)));
    const s = a.gain(1, null); bp.forEach((b) => s.connect(b)); src = a.osc('sawtooth', p.f, a.gain(0.6, s)); const vib = a.osc('sine', 5.2, a.gain(14, src.detune)); nz = a.gain(0, s); a.noise('white', nz);
    const ks = Object.values(V); a.clock((t, i) => { if (p.speak && !hand) { goal = ks[Math.floor(Math.random() * ks.length)]; src.detune.setTargetAtTime([0, 200, -300, 500, 0][i % 5], t, 0.08); } return 0.35 + Math.random() * 0.6; });
    a.clock((t) => { cur = cur.map((c, i) => c + (goal[i] - c) * 0.16); [cur[0], cur[1], 2800, 3700].forEach((f, i) => bp[i].frequency.setTargetAtTime(clamp(f / p.size, 60, 12000), t, 0.02)); return 0.03; });
  },
  live(a, p) { a.set(src.frequency, p.f); a.set(nz.gain, p.breath * 1.6); bp.forEach((b, i) => a.set(b.Q, p.tight * (1 + i * 0.4))); },
  pointer(t, x, y, a, v) { hand = t !== 'up'; goal = [230 * (950 / 230) ** clamp((y - 44) / (v.h - 74)), 550 * (2700 / 550) ** clamp((v.w - 40 - x) / (v.w * 0.55))]; if (t === 'up' && !v.p.speak) hand = false; },
  draw(v, p) {
    const L = 30, w = v.w * 0.32; v.text('Mouth', L, 26, { color: INK }); v.text('Drag through the vowels', v.w - 40, 26, { align: 'right' });
    v.rect(v.w - 40 - v.w * 0.55, 40, v.w * 0.55, v.h - 60, null, LINE); for (const [k, [a, b]] of Object.entries(V)) v.text(k, X(b, v), Y(a, v) + 7, { size: 20, color: '#aaa', align: 'center' });
    v.dot(X(cur[1], v), Y(cur[0], v), 7, BLUE);
    // Tube profile: wide back or wide front, from the two resonances
    const open = clamp((cur[0] - 250) / 600), front = clamp((cur[1] - 700) / 1600), cy = v.h * 0.52, H = v.h * 0.3, top = [], bot = [];
    for (let i = 0; i <= 50; i++) { const u = i / 50, hump = Math.exp(-(((u - lerp(0.35, 0.78, front)) / 0.2) ** 2)), r = H * (0.2 + 0.62 * (1 - hump * (1.05 - open * 0.75)) * (0.55 + 0.45 * Math.sin(Math.PI * u))) * (u > 0.92 ? 0.3 + open * 0.8 : 1); top.push([L + u * w, cy - r * 0.62]); bot.push([L + u * w, cy + r * 0.62]); }
    v.line([...top, ...bot.reverse()], { fill: blue(0.08), width: 2, close: true }); v.text('Throat', L, cy + H * 0.9 + 14, { size: 11 }); v.text('Lips', L + w, cy + H * 0.9 + 14, { size: 11, align: 'right' });
    v.text(`${Math.round(cur[0])} Hz, ${Math.round(cur[1])} Hz`, L, v.h - 12, { mono: true, color: INK });
  },
});
