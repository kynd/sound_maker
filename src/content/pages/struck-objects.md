---
title: Struck objects
group: basics
order: 8
lead: Wood, metal, skin, and glass differ mostly in a short list of numbers.
flow: Strike > Bank of decaying sines > Out
---
Hit a metal bar and it bends in several ways at once. Each way of bending is called a mode, and each has its own frequency and its own time to die out. Add up a handful of decaying sine waves with the right numbers and the bar is in the room.

The numbers come from the shape. A string gives 1, 2, 3, 4. A free metal bar gives 1, 2.76, 5.40, 8.93, which agree with nothing, and the ear hears metal. Marimba makers carve an arch under each bar to pull the second mode to four times the first, two octaves up, and the bar begins to sing.

A church bell is tuned as well. Its strongest modes are named hum, prime, tierce, quint, and nominal, and the tierce sits a minor third above the prime. That is why a single bell can sound sad.

A soft mallet stays in contact with the surface longer, so it cannot push the fast modes. A hard one touches for a moment and wakes them all.

> **The numbers.** Each mode is $a\,e^{-t/\tau}\sin(2\pi f t)$. The demo computes them with a two-multiplication recursion per sample. The rows show the modes as simple waves; on a real skin or bell they are two-dimensional patterns.
