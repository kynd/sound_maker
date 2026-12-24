---
title: Cross-synthesis
group: manipulation
order: 12
lead: Strings can speak if a voice tells them, many times a second, which frequencies to let through.
flow: Sound > FFT > × shape of the second sound > Inverse FFT > Out
---
A voice is a buzz and a mouth. Take the mouth movements from one recording and give them to another sound, and that sound starts to talk. The vocoder did this with a bank of filters. The demo does it with the Fourier transform.

For every short window it draws a smooth line over both spectra. The line keeps the hills and ignores the single harmonics. Then it divides the first sound by its own hills and multiplies it with the hills of the second.

Detail sets how smooth that line is. A coarse line transfers loudness and vowels. A very fine one begins to transfer the pitch as well, and the two sounds fight over the same harmonics.

A rich, steady sound is the best thing to shape, because a mouth cannot emphasize what is missing. Drums as the second sound do not speak, but they print their rhythm onto the strings.
