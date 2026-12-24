import { demo, INK, BLUE, RED, LINE, blue } from '../../lib/demo.js';

let pre = null, preOf = null, tail = 0;
async function preverb(a, b, secs) { // reverse, add reverb, reverse again: the echo arrives before its cause
  const n = Math.ceil((b.duration + secs) * a.sr), o = new OfflineAudioContext(1, n, a.sr), s = o.createBufferSource(), c = o.createConvolver(), ir = o.createBuffer(1, Math.ceil(secs * a.sr), a.sr), d = ir.getChannelData(0);
  let lp = 0; for (let i = 0; i < d.length; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.45; d[i] = lp * Math.exp(-5.5 * i / d.length); } c.buffer = ir; s.buffer = a.reversed(b); s.connect(c).connect(o.destination); const dry = o.createGain(); dry.gain.value = 0.35; s.connect(dry).connect(o.destination); s.start();
  return a.reversed(await o.startRendering());
}
let cur = null, t0 = 0;
demo({
  sample: 'guitar',
  controls: { mode: { label: 'Mode', options: { back: 'Backwards', turn: 'Turn back and forth', pre: 'Reversed echo', forward: 'Forwards' }, value: 'back' }, len: { label: 'Turn length', min: 0.06, max: 2, value: 0.45, log: true, unit: 's' }, tail: { label: 'Echo length', min: 0.5, max: 5, value: 2.4, unit: 's' } },
  restart: ['mode', 'tail'],
  start(a, p) {
    const S = a.sample; let on = true;
    if (p.mode === 'turn') { let at = 0; a.clock((t, i) => { const L = Math.min(p.len, S.duration / 2), rev = i % 2 === 1; if (!rev && i) at += L * 0.5; if (at + L > S.duration) at = 0; a.play(S, { t, offset: at, dur: L + 0.02, reverse: rev, gain: 0.7, attack: 0.012, release: 0.02 }); a.mark(t, { at, L, rev }); return L; }); return; }
    const run = (b, extra = 0) => { if (!on) return; cur = b; a.clock((t) => { a.play(b, { t, reverse: p.mode === 'back', gain: 0.75 }); a.mark(t, { at: 0, L: b.duration, rev: p.mode === 'back', extra }); return b.duration + 0.2; }); };
    if (p.mode === 'pre') preverb(a, S, p.tail).then((b) => run(b, p.tail)); else run(S);
    return () => { on = false; };
  },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, m = v.recent(30).at(-1), S = p.mode === 'pre' && cur ? cur : a?.sample, h = v.h - 110, D = S?.duration ?? 1;
    v.legend(L, 26, ['Forwards', INK], ['and backwards', RED]); v.wave(S, L, 50, W, h, p.mode === 'back' ? 'rgba(217,88,59,.7)' : 'rgba(52,52,52,.7)');
    if (p.mode === 'pre' && m) { const x = L + m.extra / D * W; v.line([[x, 44], [x, 50 + h]], { color: BLUE }); v.text('The sound itself starts here', x + 6, 48, { size: 11, color: BLUE }); }
    if (m && v.playing) { const u = Math.min(1, m.age / m.L), at = m.at + (m.rev ? 1 - u : u) * m.L, c = m.rev ? RED : BLUE; if (p.mode === 'turn') v.rect(L + m.at / D * W, 50, m.L / D * W, h, m.rev ? 'rgba(217,88,59,.12)' : blue(0.1)); const x = L + at / D * W; v.line([[x, 50], [x, 50 + h]], { color: c, width: 2 }); const s = m.rev ? -1 : 1, y = 62 + h; v.line([[x, y], [x + 18 * s, y]], { color: c, width: 2 }); v.line([[x + 12 * s, y - 5], [x + 18 * s, y], [x + 12 * s, y + 5]], { color: c, width: 2 }); }
  },
});
