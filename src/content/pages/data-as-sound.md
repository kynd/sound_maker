---
title: Data as sound
group: scenes
sub: Clicks & Cuts
order: 15
lead: Every file is a row of numbers, and a loudspeaker will play any row of numbers.
flow: File bytes > Rows > Repeats > Out
---
A sound file and a program differ only in how we agree to read them. Send the bytes of a text to the loudspeaker as if they were air pressure, and the text makes a noise. Ryoji Ikeda has based installations and records on raw data, and Yasunao Tone converted images and characters into sound.

The demo plays its own source code. Letters lie close together in the table of characters, spaces and line breaks lie far away, so ordinary code has a rough, regular texture. Indented passages buzz. Long names murmur.

Repeating each row several times makes a pitch out of its length. A row of 128 bytes at 8000 bytes per second repeats 62 times a second, close to a low B. The content decides only the color, and it changes with each new row.

A compressed MP3 is pure noise, and that is a sign of good compression: any pattern left over could have been used to make the file smaller. The formula is the opposite, a few operations on a counter that fold into rhythm and melody.

> **Bytebeat.** Playing a short expression in a counter `t` as 8-bit audio was popularized by Ville-Matias Heikkilä in 2011. The formula here is `((t>>6 | t | t>>(t>>16))*10 + ((t>>11)&7)*3) & 255`.
