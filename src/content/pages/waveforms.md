---
title: Waveforms
group: basics
order: 1
lead: A sharp corner in a waveform is a crowd of sine waves that agree for an instant.
flow: Sine × n > Sum > Out
---
An oscillator repeats one shape, and the speed of the repetition is the pitch. The shape itself decides the color. A sine wave is smooth and sounds hollow. A sawtooth jumps once per cycle, and the jump sounds like brass or a buzzing string.

The jump is built from sines. Each one runs at a whole multiple of the base frequency, and the multiples are called harmonics. The sawtooth uses all of them, each at $1/n$ of the strength of the first:

$$
s(t) = \sum_{n=1}^{N} \frac{\sin(2\pi n f t)}{n}
$$

With one harmonic there is only the sine. Every added harmonic steepens the slope and brightens the tone. The square wave keeps the odd harmonics only, which gives it the woody sound of a clarinet. The triangle keeps the same odd ones at $1/n^2$, so they fade quickly and the result stays soft.

> **The small overshoot.** The ripple next to each corner never goes away, however many harmonics join in. It gets narrower but keeps its height, about 9% of the jump. This is the Gibbs phenomenon.
