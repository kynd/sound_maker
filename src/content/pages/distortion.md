---
title: Distortion and bit reduction
group: manipulation
order: 10
lead: A bent line on a graph is enough to grow new harmonics out of any sound.
flow: Sample > Curve > Bits and sample rate > Out
---
Every distortion can be drawn as a curve: input level across, output level up. A straight line changes nothing. As soon as it bends, the wave comes out with a different shape, and a different shape means new harmonics.

A soft bend rounds the peaks like a warm amplifier. A hard corner cuts them flat and adds a long row of high partials. A wavefolder turns the peak around and sends it back down, several times if the drive is high, so quiet and loud moments have completely different colors.

Chords suffer more than single notes. The curve treats the sum as one wave, so it also creates every sum and difference between the notes. A clean interval growls, a dense one falls apart.

Digital systems bend in their own way. Few bits turn the curve into a staircase. A low sample rate freezes the wave between readings, and everything above half the rate folds back down as tones that were never played. Those false tones run against the melody: when the music goes up, they go down.
