# Documentation

How the site is put together, and how to add a page. The format follows
[Geom](https://github.com/kynd/geom); the light theme follows
[kynd.info/writing](https://www.kynd.info/writing/).

## A page is two files

| File | Holds |
|---|---|
| `src/content/pages/<slug>.md` | Text and frontmatter |
| `public/demos/<slug>/main.js` | The demo: one call to `demo({...})` |

Nothing else needs editing. The sidebar, index, search, demo page
(`/demos/<slug>/`), and previous/next links come from the frontmatter:

```yaml
title: Granular synthesis
group: manipulation        # basics | manipulation | scenes | contemporary
order: 4                   # position inside the group
sub: Onkyokei              # optional small heading inside the group
lead: One sentence, also shown in the index.
flow: Sample > Grains > Sum > Out     # drawn as boxes and arrows
feedback: Filter           # optional label on a return path
```

Math is written `$...$` and `$$...$$`. Groups live in `src/data/groups.ts`.

## A demo

```js
import { demo, INK, BLUE } from '../../lib/demo.js';

let osc;
demo({
  sample: 'voice',        // optional: adds the sample menu, Record, and Open file; gives a.sample
  samples: ['vinyl'],     // optional: fixed samples, a.samples.vinyl
  controls: {
    f: { label: 'Pitch', min: 40, max: 900, value: 220, log: true, unit: 'Hz' },
    kind: { label: 'Shape', options: { sine: 'Sine', square: 'Square' }, value: 'sine' },
    auto: { label: 'Play a pattern', toggle: true, value: true },
    hit: { label: 'Strike', button: true },
  },
  restart: ['kind'],                       // controls that rebuild the sound
  start(a, p) { osc = a.osc('sine', p.f, a.gain(0.2)); /* may return a cleanup function */ },
  live(a, p, key) { a.set(osc.frequency, p.f); }, // after start and on every change
  press(key, a, p) {},                     // buttons
  pointer(type, x, y, a, v) {},            // 'down' | 'drag' | 'up' on the drawing
  draw(v, p, a) { v.text('Hello', 30, 26); },     // a is null before the first play
});
```

Demos start paused and draw a still first frame. Everything a demo connects to the default
output is faded and torn down on pause, so demos never clean up nodes themselves.

- `a` (audio): `osc`, `gain`, `filter`, `delay`, `pan`, `limit`, `shaper`, `reverb`, `noise`, `play`
  (buffer or slice), `tone` (cached instrument note), `blip`, `node` (AudioWorklet), `clock`
  (look-ahead scheduler), `mark` (timed event for the drawing). The last argument of the graph
  helpers is the destination: left out it means the output, `null` means unconnected.
- `v` (view): `v.w`, `v.h`, `v.t`, `v.playing`, and `text`, `legend`, `line`, `curve`, `dot`,
  `ring`, `rect`, `wave`, `spectrum`, `score`, `recent`. The strip with waveform and spectrogram
  under each drawing is automatic.

## Library

| File | Holds |
|---|---|
| `public/lib/dsp.js` | Pure DSP: FFT, filters, friction, and instruments. No Web Audio |
| `public/lib/worklets.js` | Processors with sample-level feedback: feedback, friction, tube, gendy, crush, freeze, cross, stretch |
| `public/lib/demo.js` | Audio helpers, controls, recording, drawing |
| `scripts/make-samples.mjs` | Renders `public/samples/*.mp3` from `dsp.js` (`npm run samples`, needs ffmpeg) |

The samples are synthesized by these models. None is a microphone recording. A visitor's own
recording is stored in IndexedDB in their browser and is never uploaded.

## Writing

English, in the voice of Geom's writing guide: open with a concrete image, one idea per paragraph,
intuition before math, no conclusion. Text describes what a demo is or does and does not give
instructions. Control labels name what they change.
