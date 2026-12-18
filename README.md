# CosmoBeats 2.0 — The Audio-Reactive Universe

[Launch CosmoBeats](https://cosmobeats.vercel.app/) · [v2.0.0 release](https://github.com/tandonarnav-boop/CosmoBeats/releases/tag/v2.0.0) · [Library transfer guide](docs/LIBRARY.md#move-from-localhost-to-the-production-site-or-safari-dock)

**Don't just listen to music. Explore it.**

A browser instrument by Arnav Tandon. Drop a song into a living solar system, follow Earth through its orbit or let a guided camera travel between nine worlds. Two original tracks are synthesized locally so visitors can start with a single click.

![CosmoBeats in Explore mode with the demo track ready](docs/explore.jpg)

## First flight

1. Press **Play** on *Stellar Drift*. Try **Next** for *Lunar Bloom*, or use **Add music** for your own files.
2. Drag to orbit, right-drag to pan and scroll to zoom. On touchscreens use a single finger to orbit and two fingers to pan or pinch. Select a world or its label to follow it. **Explore** returns to the overview.
3. Choose **Journey** for automatic flybys. Drag to take control immediately. Hide the controls with the eye button. Journey pause holds the camera independently of playback.
4. Choose **Classic** and select a planet to hear from its character through a short message.

The left dock, shown above the player on phones, controls audio reactions, live analysis, mood, Universe Creator and the home view. The queue icon opens your music library. **Settings** includes graphics quality, reduced motion, credits and shortcuts. Reduced motion disables guided travel, automatic orbit and spin, plus shockwaves. It leaves direct camera control available.

| Key | Action |
| --- | --- |
| Space | Play or pause when a control does not have keyboard focus |
| ← / → | Seek five seconds |
| M | Mute or unmute |
| A / L | Toggle audio analysis or the music library |
| H / F | Hide controls or toggle fullscreen |
| 0 / Escape | Return home or dismiss the current overlay |

## Music library

Press **L** or use the queue icon. **Upload Music** copies files into local browser storage. The folder button appears in supporting browsers. Open **Songs** to search, sort and switch sections. Choose the heart to like a song or the three dots to edit its details, assign it to playlists, change its queue position or delete it. **My Playlists** includes creation and JSON exchange. **Now Playing** shows the current artwork and playback statistics.

[Library guide, storage scope and backup](docs/LIBRARY.md)

## Run locally

Use Node 26 and npm. Development was tested with Node 26.15.0. Install the locked packages and start the loopback server.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For production verification run `npm test`, `npm run build` and `npm run preview -- --port 4186`. Run `npm run browser` in another terminal with Chrome installed. See [test results and instructions](docs/QA.md).

## What the music controls

The Sun follows the low end. Midrange energizes the rings, highs brighten the stars, and a transient detector launches expanding waves. Sustained energy changes light, travel and orbital pace. Silence relaxes those effects while the universe continues to drift.

![Live analysis over the running composition](docs/analysis.jpg)

The panel separates normalized measured levels from estimated tempo and mood. Auto chooses among Happy, Sad, Romantic, Energetic, Calm and Dark using a five-second **heuristic**. It has no trained model. An uncertain label means several profiles are close or none fits well. The estimate can disagree with your interpretation. Select a manual theme at any time.

## Under the hood

React and TypeScript provide the controls. Three.js and custom GLSL render the scene. A worker synthesizes the demos, and Web Audio analyzes the selected track. Vite builds a static site. There is no backend, analytics service, login or music upload.

```mermaid
flowchart LR
    W[Demo worker] --> Q[Persistent queue]
    F[Local files] --> I[(IndexedDB)]
    I --> Q
    Q --> A[Media element]
    A --> FFT[Web Audio analyser]
    FFT --> V[Volume and speakers]
    FFT --> DSP[Band envelopes and beat tracker]
    DSP --> M[Mood heuristic]
    DSP --> U[Live analysis]
    DSP --> R[Three.js render loop]
    M --> R
    C[React controls] --> R
    C <--> P[Local presets]
    R --> G[GLSL materials and camera]
```

[Architecture and audio walkthrough](docs/ARCHITECTURE.md) · [Credits and dependency licenses](docs/CREDITS.md) · [Release notes](RELEASE_NOTES.md) · [Recovery log](PROJECT_STATUS.md)

![Earth in a guided flyby with the interface hidden](docs/journey.jpg)

[Planet details](docs/earth.jpg) · [Portrait layout](docs/mobile.jpg)

## Privacy and limits

- Music, edited tags, artwork, history, playlists and queue are stored in IndexedDB. The resume cursor is in localStorage. Stay on the same browser profile and origin. Private browsing, eviction or clearing site data can remove the library. See [storage and backup](docs/LIBRARY.md).
- Preferences and named presets use localStorage for this origin. Clearing site data or changing host or port can make them unavailable. Export JSON for a portable copy. Presets contain visual settings, never music.
- Playback depends on browser codecs and a user gesture. Long or large files use a standard time slider instead of an offline peak preview. Supported embedded tags and artwork appear automatically. Untagged songs use filenames and cosmic cover art.
- Relative size, distance, velocity and orbital planes are art directed. Planets may pass behind one another and labels can disappear to prevent overlap. The composition is not an ephemeris.
- WebGL 2 is needed for the 3D view. Audio and analysis remain usable without it. The default Auto quality can step down under sustained low frame rates. Set a quality level manually to override it.
- This is a new implementation of the concept from the Full-Power Frontend Workshop at SRM IST, Kattankulathur on 26 October 2026. No original source was recovered.

## License

The [MIT license](LICENSE) applies only to original program code, including the synthesizer implementation. The CosmoBeats name and marks, artwork, screenshots, musical compositions and recordings are excluded. Third-party assets and dependencies retain their own terms. See [credits](docs/CREDITS.md).
