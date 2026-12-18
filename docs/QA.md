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

