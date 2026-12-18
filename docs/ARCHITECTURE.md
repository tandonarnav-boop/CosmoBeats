# Architecture walkthrough

## Start with a single frame

1. **src/main.tsx** mounts the canvas once and owns modes, panels and settings. A ref exposes the latest settings to the renderer without tearing down WebGL every time a slider moves.
2. **src/audio/player.ts** owns one media element, one active object URL and a lazily initialized AudioContext. The analyser precedes the gain node so lowering volume or muting preserves the visuals. Pausing instead releases the levels toward zero. Only files under 20 MB and 15 minutes are considered for a separate, low-rate seek overview.
3. **src/audio/analysis.ts** updates the shared signal in **src/state/config.ts**. The renderer reads this object directly. The optional analysis panel draws its own canvas at 20 updates per second.
4. **src/scene/universe.ts** schedules frames, caps elapsed time after interruptions, updates uniforms and projects labels. The GPU handles the surfaces, atmosphere and stars. On teardown the app detaches controls, frees geometries, textures and materials, stops frame callbacks, closes audio and revokes the active file URL.

## Signal path

For each 2,048-sample waveform the engine computes RMS as the square root of the mean squared amplitude. FFT bin spacing equals sample rate divided by 2,048. The band function sums power converted from decibels, then takes the square root. Bands cover 20–180 Hz, 180–2,200 Hz and 2,200–16,000 Hz up to the available Nyquist limit. Separate fixed gains, attack and release smooth them into normalized display envelopes. These percentages are neither loudness units nor shares of a total. The seek bars represent whole-track peaks, while the live panel shows the current signal.

The beat tracker measures increases in FFT magnitude, weighting the low end. An adaptive threshold, quiet gate and 265 ms lockout reduce repeated triggers. A median neighborhood of recent inter-onset intervals must agree before a BPM is shown. Two seconds without an onset clears tempo. Irregular rhythms, octave errors, quiet notes, browser scheduling and very fast music can confuse this estimator.

**src/audio/mood.ts** averages energy, relative brightness, bass weight and a tempo or onset-rate proxy for five seconds of active audio. It chooses the nearest of six hand-authored reference points. A large distance or narrow margin flags uncertainty. This does not analyze lyrics, chords or personal emotion. **src/scene/themes.ts** maps the result or manual selection to lighting, sky, atmosphere, star tint, motion and impact strength. The renderer interpolates changes.

## Graphics and navigation

**bodies.ts** defines all nine bodies as data. Each follows an angular coordinate and independent spin. A custom fragment shader combines Sun-facing illumination with fill and a view-dependent atmospheric rim. The rings use a radial pattern and a geometric planet shadow. **sky.ts** animates layered UV samples, solar convection and additive coronal rays. **stars.ts** draws a single bounded points buffer with shader-driven shimmer. This uses artistic lighting without global shadow maps.

**camera.ts** couples OrbitControls to eased focus and moving targets. **journey.ts** blends positions and look targets, climbing above the orbital plane in transit. Energy and transient envelopes affect progress. Manual camera input releases the guided path. The overview is rolled toward portrait on narrow screens.

Auto starts at Medium on small viewports and High elsewhere. Two low-rate measurement windows below 38 FPS can drop a tier. Quality limits pixel ratio and star count. The render loop skips hidden pages. Settings display a short sample of renderer counters, not device-wide memory or a benchmark.

## Editing guide

- To change the sound, edit the chord tables and envelopes in **src/audio/demo.worker.ts**. The worker generates stereo 24 kHz PCM in memory.
- To change the look, adjust **src/scene/themes.ts** or the shader uniforms. For layout use **src/style.css** and **src/ui/**.
- To add a preference, update **src/state/config.ts**, validation in **presets.ts** and the corresponding UI. Imported settings are whitelisted by key, type, range and enum. Add migrations before changing the saved schema in a future release.
- Added a detector or preference? Pin its behavior in **tests/** and exercise the real browser path in **scripts/browser.mjs**.

## Persistent audio

The library module in src/audio/library.ts owns the cosmobeats-music database. The songs store uses SHA-256 keys and contains a File plus read-only base metadata. The details store overlays edits, likes, play counts and analysis summaries for each ID. The settings store holds a snapshot of playlist IDs, ordered song references and transport state. The demo worker recreates the two built-in recordings on startup before resolving their references. Only the active playback file needs a long-lived object URL. Temporary metadata probes are never played.

The player loads the saved state once and keeps the existing media element connected across panel changes. Changing tracks revokes the old URL. Position is sampled about once per second and on pause, seek and page hide. Media Session actions delegate to the same transport. Playlist and queue operations change references. Permanent deletion removes the song and its details in a single transaction. Missing references are filtered on startup.
