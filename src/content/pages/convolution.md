---
title: Convolution
group: manipulation
order: 8
lead: Any recording can serve as a room, so drums can play inside a gong.
flow: Sound > × every moment of the space > Sum > Out
---
Clap once in a church and record what comes back. That recording holds everything the church does to a sound. If a click sets off one copy of it, a longer sound can be treated as a row of clicks, thousands per second, each setting off its own copy at its own level. Adding all the copies puts the sound in the church:

$$
y[n] = \sum_{k} x[k]\; h[n-k]
$$

Nothing in the formula says that $h$ must be a room. With a tam-tam in its place, every drum hit excites the metal. With water drops, each hit scatters into dozens of drops. With a voice, the drums stammer in vowels.

In terms of frequencies, convolution multiplies the two spectra. Only what both sounds share survives, so the pairing matters. Noisy, percussive sounds bring out the space best because they contain a bit of everything.

A long space blurs the rhythm. A very short one, cut to 50 ms, acts as a filter or a small box.
