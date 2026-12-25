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
group: manipulation        # basics | manipulation | scenes | contemporary | toys | layers | lights
order: 4                   # position inside the group
sub: Onkyokei              # optional small heading inside the group
lead: One sentence, also shown in the index.
flow: Sample > Grains > Sum > Out     # drawn as boxes and arrows
feedback: Filter           # optional label on a return path
uses: [granular, reverse]  # optional: slugs of pages this one builds on, shown as links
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

### Presets and sections

Sound toys add two things. `presets` puts a row of buttons above the controls; each preset lists
only the values that differ from the defaults. Keys that are not controls (a pattern, a chord) go to
`onPreset(extra, name, a, p)`. A **Shuffle** button comes with it; a control can narrow its random range
with `rnd: [min, max]` or stay out with `rnd: false`, and `onShuffle()` can reroll other state.
`sec: 'Echo'` on a control starts a labelled group.

`public/lib/toys.js` holds what the toys share: scales, even rhythms, a limiter (`master`), an echo.

### Layered toys

`public/lib/rig.js` re-exports `demo.js` and `toys.js`, so a layered toy needs one import. A rig is
a list of layers and a list of links:

```js
const R = rig({ pad: ['Pad', BLUE, 0.8, { f: (p) => p.tone }], beat: ['Beat', INK, 0.8] },
  [['beat', 'pad', 'duck', (p) => p.push], ['beat', 'pad', 'filter', (p) => p.open]]);
```

| Link | What the first layer does to the second |
|---|---|
| `duck` | pushes it down, 0 to 1 |
| `open` | keeps it closed until the first one sounds, 0 to 1 |
| `filter` | raises its filter, in octaves |
| `mod` | gives a control signal at `R.mod[id]`, to connect to any AudioParam |

`R.start(a, p)` returns the inputs of the layers, `R.live(a, p)` belongs in `live`, `...R.levels` in
`controls`. `R.draw(v, p)` paints the lanes on the right, `R.area(v)` is the space left for the
picture. The links listen through the `follow` worklet, which measures loudness.

### Patch table

All kinds of nodes are in the object `T` in `public/demos/patch-table/main.js`. A kind has a name,
choices, up to two sliders, and a function that builds its sound; the drawing and the cables need
nothing else. Every cable has a delay of 3 ms, since Web Audio only allows circles that contain a
delay, and every effect softens its input so that a circle stays bounded. Presets are written as a
list of nodes and a string of cables: `0>2` carries sound, `1!2` goes to the red ring.

### Sound and light

`new Lamps(columns, rows)` keeps the brightness and color of each lamp. A demo lights lamps with
`set` or `sprite` in `draw`, from the marks of the sounds (`a.mark` and `v.recent`) or from an
analyser, and then calls `draw(v, box)`.

## Recording

Every demo has a recorder below its controls; demos need no code for it. The `tap` worklet copies the
output after the soft ceiling and before the volume slider, so the slider does not affect a take.
**The top** stops the demo, waits for the old sound to fade, and restarts it with the first sample
of the take. **This point** joins a running demo. A set length is exact to the sample; the longest take
is 10 minutes. Takes are 24-bit stereo WAV with a few milliseconds of fade at each end. Pausing ends a take.
**Use as a sound** stores the take in the visitor's browser (IndexedDB, key `take`) and adds it to every
Sound menu, next to a microphone recording (key `mine`).

## Library

| File | Holds |
|---|---|
| `public/lib/dsp.js` | Pure DSP: FFT, filters, friction, and instruments. No Web Audio |
| `public/lib/worklets.js` | Processors with sample-level feedback: feedback, friction, tube, gendy, crush, freeze, cross, stretch, follow, strings, and the recorder's tap |
| `public/lib/demo.js` | Audio helpers, controls, presets, recording, drawing |
| `public/lib/toys.js` | Scales, rhythms, limiter, and echo for the sound toys |
| `public/lib/rig.js` | Layers that act on each other, for the layered toys |
| `public/lib/lamps.js` | The panel of lamps in *Sound and light* |
| `scripts/make-samples.mjs` | Renders `public/samples/*.mp3` from `dsp.js` (`npm run samples`, needs ffmpeg) |

The samples are synthesized by these models. None is a microphone recording. A visitor's own
recording is stored in IndexedDB in their browser and is never uploaded.

## Writing

English, in the voice of Geom's writing guide: open with a concrete image, one idea per paragraph,
intuition before math, no conclusion. Text describes what a demo is or does and does not give
instructions. Control labels name what they change.
