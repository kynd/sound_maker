---
title: Spectral freeze
group: manipulation
order: 6
lead: Hold one instant of a voice, and it becomes a chord that never needs to breathe.
flow: Sample > FFT > Smear, thin out, hold > Inverse FFT > Out
---
A film can stop on one frame. Sound cannot, because a single instant of it is only one number. To hold a moment we need the spectrum around it: which frequencies are present, and how strong they are.

The demo measures that about 40 times a second. Freeze stops the measuring and keeps synthesizing from the last result. The syllable that was passing at that moment turns into a steady color.

Smear is a softer version. Every frequency rises with the sound but falls slowly, so each vowel leaves a trail over the next one. It resembles reverb without any room.

Keeping fewer partials removes the weakest frequencies first. With a hundred left the voice sounds as if it came through water. With a handful, only whistling sines remain, tracing the melody from a great distance.
