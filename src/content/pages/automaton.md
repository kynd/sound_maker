---
title: Automaton
group: toys
order: 18
sub: Machines
lead: Eight tiny rules decide which cell lives next, and every newborn cell plays a note.
flow: Row of 32 cells > Rule > New cells > Strings, slices, clicks > Echo and room > Out
feedback: The new row is the next input
uses: [data-as-sound, twelve-tone-row, cells-in-c, micro-cuts, stochastic-glissandi]
---
A row of cells, each black or white. The next row follows from this one: every cell looks at itself and its two neighbors and consults a table with eight entries. There are only 256 such tables, and Stephen Wolfram numbered them all in the 1980s.

Most are boring. Some draw triangles inside triangles. Rule 30 produces something that passes for pure chance, although nothing in it is random. Rule 110 lets small figures wander through a regular background and collide.

As music, the position of a cell is its pitch. Triangles become chords that thin out from the middle and start again. Wandering figures become lines that rise or fall. The structure is easier to see than to hear, but the ear notices that something is being followed.

A few mistakes help. When one cell in a thousand is flipped by accident, the pattern breaks in one spot, and the damage spreads from there until a new order has grown over it.
