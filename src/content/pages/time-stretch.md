---
title: Time stretch
group: manipulation
order: 5
lead: Seven seconds of guitar hold several minutes of slow weather.
flow: Sample > FFT > Random phases > Inverse FFT > Overlap > Out
---
Slowing a tape lowers the pitch. To stretch a sound without that, the program has to invent time that was never recorded.

It takes a window of the recording and measures how strong each frequency is. Then it throws away the timing information inside the window, the phases, and replaces it with random numbers. The result is a stretch of sound with the same color and no events in it. It can last as long as we like, because nothing in it repeats.

Window after window, the reading position creeps forward while the output runs at normal speed. At a factor of 16 a pluck becomes a swell. At 400 a single chord lasts most of an hour.

A long window keeps harmonies clean and smears the attacks completely. A short window follows the rhythm but cannot tell low notes apart, so the sound gets rough and watery. No window does both well.

> **Paulstretch.** The method with random phases is known from the program Paul's Extreme Sound Stretch by Nasca Octavian Paul. Both channels here use different random phases, which spreads the sound between the ears.
