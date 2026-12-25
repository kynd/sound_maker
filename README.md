# Sound Maker

Experiments in making sound from scratch, in the browser: 107 pages, each with one idea, a playable
demo, and a drawing of the mechanism while it runs.

**https://www.kynd.info/sound_maker/**

- **Synthesizers and instruments** (10): waveforms, noise, FM, strings, bars, tubes, voice
- **Manipulating sound** (12): tape speed, reverse, chop, grains, stretch, freeze, convolution
- **Quiet, broken, spliced** (20): ideas from Onkyokei, Berliner Reduktionismus, Clicks & Cuts, and 1990s Chicago
- **Contemporary music** (20): from the twelve-tone row to pressed bows
- **Sound toys** (20): instruments that combine ideas from the other pages, with presets
- **Layered toys** (21): several ideas at once that push, open, and set off each other, and a
  table with nodes and cables for building your own
- **Sound and light** (4): panels of lamps that are switched by the sound

Every demo can record its output as a WAV file.

## Running it

```
npm install
npm run dev
```

Open `http://localhost:4321/sound_maker/`. `npm run build` writes the static site to `dist/`, and a
push to `main` deploys it to GitHub Pages. [documentation.md](documentation.md) explains how to add a page.

All sound is computed with the Web Audio API and no audio library. The bundled samples are
synthesized by `scripts/make-samples.mjs`.
