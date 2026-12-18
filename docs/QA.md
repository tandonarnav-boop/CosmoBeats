# Release candidate verification

Local production build on macOS, 18 December 2026. The browsers were launched headless in isolated profiles. Tests used the built-in compositions, an in-memory 100 Hz WAV and deliberately invalid data. No personal tracks were used.

## Reproduce

Use Node 26 and npm. Install with `npm ci`. Run `npm test`, then `npm run build`. Start `npm run preview -- --port 4186 --strictPort`. In another terminal run `npm run browser`. The suite expects installed Chrome. It uses playwright-core and does not install browsers. Set CB_URL to change the preview URL. Set CB_CAPTURE=1 to regenerate the tracked JPEGs.

On this Mac the second browser was exercised with

```sh
CB_EXECUTABLE="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" npm run browser
```

## Automated results

| Coverage | Result |
| --- | --- |
| TypeScript strict check and Vite build | Passed. The primary chunk is about 836 kB minified / 228 kB gzip. Vite warns about chunk size and Lucide’s client directives. This client-only app has no server component boundary. |
| Vitest | 7 passed. Sine RMS, band separation, 120 BPM transients with extra onsets, silence, profile ambiguity, window reset and preset validation. |
| Chrome 156 and Brave 1.98.63 | Passed the shared playback, upload, invalid input, queue, repeat-one, shuffle toggle, seek, keyboard, live meter, camera, themes, settings, preset, layout and fallback flows. No page exceptions or console errors captured. |
| Chrome-specific pass | Also passed canvas picking, fullscreen entry/exit and hidden-interface flyby capture. Brave used planet label selection. |
| Responsive checks | Controls within viewport bounds at 820×1180, 390×844 and 667×375. Main desktop run at 1440×900. |
| WebGL fallback | Overrode WebGL 2 context creation to return null. Audio view and demo playback passed. |
| Demo analysis | Both sampled the first composition at 96 BPM, matching its programmed beat. The estimate was marked uncertain for mood. Other material can return a different tempo or no estimate. |
| Runtime audit | npm audit --omit=dev reported zero known vulnerabilities at check time. |

The analysis test checks a bass response above 0.5 with mid and treble below 0.04 on the synthetic tone. A first attempt expected a level above 0.65, too high for the windowed FFT of this signal. An early fallback test also caught Play becoming available before the demo worker finished. Transport now waits for a track.

Both browser runs sampled High at 58 FPS, 30 draw calls and 10 textures in the Settings readout. A separate Chrome probe instrumented object URL creation and revocation. One audio URL was live before and after 12 switches with four trips into and out of Journey. The final probe read 10 textures. These are short samples, not sustained benchmarks or proof of leak freedom.

## Visual review and remaining checks

Inspected Chrome screenshots of the opening composition, Earth, journey, analysis panel and portrait layout. Repositioned Venus, adjusted the portrait camera, softened ring aliasing and replaced the weak glow with an animated view-facing shader.

The automated suite does not measure sound quality, verify native touch hardware, test every codec, certify accessibility, test Safari/Firefox or simulate hours of playback. There is no ML loader to fail. Before public release, listen with headphones at a comfortable level, test two-finger pan and pinch on physical mobile hardware, and check the local build on the intended display at its native pixel ratio. Verify external links and asset paths on the selected host only after approval.

## Personal library upgrade · 18 December 2026

With the production preview running on 4186, run `npm run test:library`. Chrome uses an isolated persistent profile under ignored test-results and restarts the browser. To exercise Brave, set CB_EXECUTABLE to its macOS executable as above and run the same command. The alternate executable path tests reload within one browser session. The test creates only synthetic WAVs and silent MPEG frames with ID3 tags and the project cover.

- Chrome 156 passed the library suite including a full browser restart, a second reload after deletion, persisted cursor and list association, bulk WAV imports, identical bytes with different names, local metadata edits, album search, likes, play history, folder input, tagged MP3 cover and fields, playlist rename, duplication, deletion, reordering and JSON exchange. Automatic advance from a 300 Hz tone to 100 Hz triggered the live bass meter. Opening the creator preserved playback. The suite checked the queue at 390 px and simulated a QuotaExceededError on a song write.
- Brave identified itself via navigator.brave and passed the library flows with a reload before the final shuffle-order and rendering optimizations. The separate persistent-profile launch stalled. No Brave restart result is claimed.
- Final Chrome regression and library runs, seven Vitest tests, strict type checking and production build passed. No console errors captured. Renderer sample at 1440×900 was High, 58 FPS, 30 draws and 10 textures. The regression includes repeat-one, shuffle toggle, invalid drop, queue moves, fullscreen, camera selection, Journey override, Classic, presets, settings and WebGL fallback.
- Checks do not cover physical macOS media keys, Safari, Dock apps, actual disk exhaustion or eviction, large-library stress, every codec or concurrent tabs. Playlist shuffle was exercised without statistical randomness testing. No changes were made to the rendering or DSP modules.

## Production verification · 18 December 2026

All 30 published files at https://cosmobeats.vercel.app/ matched dist byte for byte. Seven local unit tests and both production browser suites passed. Local High sampled 58 FPS and the public site sampled 50 FPS at 1440×900, both with 30 draw calls and 10 textures. These are individual headless Chrome readings. The demo returned 96 BPM. The live synthetic library test verified a full Chrome profile restart. Prior Brave reload coverage is documented above.

Run `node scripts/solar-check.mjs` to inspect the real WebGL Sun transform. The local radius peaked at 1.953 from 1.860 idle and returned to baseline with audio reactions disabled. The production test also passed spin, bass growth and disable checks. For remote testing set CB_URL to the production URL. The first live run stalled on the Mac's headless audio device, reproducible on localhost with the same running context stuck at 0.005 seconds. Setting CB_SILENT=1 selects Chrome's silent output sink for these scripts, keeping signal analysis active. Both clocks advanced with that setting. No application workaround was needed.

Manual Safari verification opened the production page, installed CosmoBeats via Add to Dock and launched its separate window. The muted demo advanced and restored its paused position after refresh. A generated nine-second WAV played and restored after reload at 4.06 seconds. The test copy was removed and the app mute setting restored. This was not a Safari restart or an audible listening test.
