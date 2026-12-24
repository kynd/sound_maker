---
title: Frequency modulation
group: basics
order: 6
lead: Vibrato fast enough stops sounding like vibrato and becomes a new timbre.
flow: Modulator > × index > Carrier pitch > Out
---
A singer's vibrato moves the pitch about six times a second. Speed the movement up to a few hundred times a second and the ear no longer follows it. New frequencies appear on both sides of the original instead. John Chowning at Stanford noticed this in 1967, and it later became the engine of the Yamaha DX7.

Two sine waves are enough. One, the modulator, pushes the phase of the other, the carrier:

$$
y(t) = \sin\big(2\pi f_c t + I \sin(2\pi f_m t)\big)
$$

The new frequencies sit at $f_c \pm n f_m$. The ratio between modulator and carrier decides where they fall. A whole number such as 1 or 2 gives a harmonic tone. A ratio like 1.41 gives a bell or a piece of pipe.

The index $I$ decides how many there are. In the note mode it falls faster than the loudness does, so every note starts bright and ends as nearly a sine. Struck metal behaves the same way.

> **Reflected frequencies.** When $f_c - n f_m$ goes below zero, the partial folds back as a positive frequency with its phase flipped. In a non-integer ratio those reflections land between the others and make the sound rougher.
