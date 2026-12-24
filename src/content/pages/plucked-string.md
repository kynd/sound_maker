---
title: Plucked string
group: basics
order: 7
lead: A burst of noise trapped in a short loop turns into a string by itself.
flow: Noise burst > Delay, one period > Out
feedback: Average of neighbors
---
A plucked string starts as a mess. The pick leaves a kinked shape, the kink runs to both ends, reflects, and comes back. Each round trip smooths it a little, and after a second only the slow, round motion is left.

Kevin Karplus and Alex Strong found in the early 1980s that a computer can do the same with almost no work. Fill a short buffer with noise. Play it in a loop, and on every pass replace each value with the average of itself and its neighbor:

```js
y = (line[i] + line[i - 1]) * 0.5 * decay;
```

The length of the buffer is the pitch. The averaging is a gentle lowpass filter, and it runs again on every pass, so high harmonics die first, as they do on steel.

Where the string is plucked matters. A pluck at one fifth of the length cannot excite the fifth harmonic, because that harmonic stands still at that point. Close to the bridge almost nothing is cancelled and the sound is thin and bright. In the middle all the even harmonics disappear.

> **Tuning.** A buffer holds a whole number of samples, and high notes need fractions. This version adds a one-sample allpass filter to the loop that delays the signal by the missing fraction.
