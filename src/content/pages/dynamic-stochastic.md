---
title: Dynamic stochastic synthesis
group: contemporary
order: 9
lead: Shake every corner of a waveform with random numbers and a tone turns into a creature.
flow: Corners > Random walk in height and time > Straight lines > Out
feedback: Next cycle starts from the last one
---
Most synthesis begins with an idea of what a sound is made of, such as sines or grains. Xenakis had no wish to. Late in his life he asked how to get to music from random numbers directly, without passing through any known sound, and wrote a program that draws the wave itself.

A wave here is a chain of a few points joined by straight lines. After each cycle every point moves a little, up or down, earlier or later. The next cycle uses the new positions. His piece *GENDY3* (1991) comes entirely from this program.

If the points move only in height, the pitch holds and the color boils. If they move in time, the length of the cycle changes, so the pitch wanders and jumps. With large steps the wave never repeats and the result is noise. In between live squeals, growls, insects, and moments that sound oddly like speech.

The limits are elastic walls. A point that tries to leave is bounced back, and when the lowest and highest pitch are set close together, the creature is pressed onto a single note and trembles there.

> **Two layers of chance.** The random numbers move the speed of each point, and the speed moves the point. That second-order walk makes the changes smoother than plain jitter. The steps follow a Cauchy distribution, which is mostly calm with rare big jumps.
