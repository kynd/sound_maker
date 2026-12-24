---
title: Envelope
group: basics
order: 3
lead: The first few milliseconds tell the ear what object it is hearing.
flow: Source > Envelope × level > Out
---
A steady tone sounds like a machine. Give it a sudden start and a slow fade, and it turns into something that was hit. Let it swell over half a second, and now somebody is bowing it. The waveform is the same each time; only the loudness over time has changed.

The classic envelope has four parts. Attack is the time to reach full level. Decay is the fall to the sustain level, which holds as long as the key is down. Release is the fade after the key comes up.

The demo plays the same notes again and again while the shape changes. With an attack under about 10 ms the note begins with a click, and the ear reads that as contact. The same envelope on noise goes from a snare to a wave on a beach.

> **Why the fades curve.** Things that lose energy in nature lose it in proportion to what is left. The fall is therefore an exponential, $e^{-t/\tau}$, fast at first and then slower. A straight-line fade sounds as if it stops short.
