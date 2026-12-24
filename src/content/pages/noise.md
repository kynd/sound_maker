---
title: Noise
group: basics
order: 2
lead: Random numbers played as sound contain every pitch at once, so a filter can carve any color out of them.
flow: Random numbers > Bandpass filter > Out
---
Breath, rain, a cymbal, tape hiss: many sounds have no repeating shape at all. Their raw material is a stream of random numbers.

White noise gives every hertz the same energy. Our ears count in octaves, and higher octaves contain more hertz, so white noise sounds bright and thin. Pink noise lowers the level by 3 dB per octave to balance that. Brown noise falls by 6 dB per octave. It is a random walk, each value a small step away from the last, and it sounds like a distant waterfall.

A bandpass filter keeps one region. Wide, it turns noise into wind. Narrow, it starts to ring, and at some point the hiss becomes a wavering pitch. There is no exact border between noise and tone.

Dust is noise with most of the samples missing. A few clicks a second are separate events. Past a few hundred per second they fuse into a rough texture, and a narrow band makes them sound like water or insects.
