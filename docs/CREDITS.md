# Credits and redistribution notes

## Original work

CosmoBeats originated as Arnav Tandon's Full-Power Frontend Workshop concept. The implementation here includes an original SVG identity, shader artwork, procedural texture baker, two synthesized compositions and screenshots of this build. The demo synthesizer generates all samples at runtime. There are no bundled commercial recordings.

Earth uses the [Natural Earth 1:110m land dataset](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) under its [public domain terms](https://www.naturalearthdata.com/about/terms-of-use/). The coastline mask is combined with procedural ocean, land and clouds.

The baked textures are checked in. For optional regeneration on macOS with Node 26, create .local, fetch [the land GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson) into .local/land.json, then run `node scripts/art.mjs sky` and `node scripts/art.mjs planets` separately. The baker uses sips for JPEG compression. Generated pixels may differ across system converters or dataset revisions.

## Libraries

The distribution includes [the full third-party notices](../public/THIRD-PARTY-NOTICES.txt). Keep that file with the static build.

| Dependency | Use | License |
| --- | --- | --- |
| React, React DOM 19.3.1 and Scheduler 0.28.0 | Application UI | MIT |
| Three.js 0.187.0 including OrbitControls | WebGL rendering and interaction | MIT |
| jsmediatags 3.9.7 | On-demand embedded metadata and artwork reader | BSD-3-Clause |
| Lucide React 1.94.0 | Icons | ISC with MIT terms for Feather-derived icons |
| Manrope Variable 5.3.2, Space Grotesk Variable 5.3.1 via Fontsource | Locally served fonts | SIL OFL 1.1 |
| Vite 8.4.4, Vitest 5.1.2, Prettier 3.10.3, React and Three type packages | Development and testing | MIT |
| TypeScript 7.1.2 and playwright-core 1.66.0 | Type checks and browser automation | Apache-2.0 |

See package-lock.json for the resolved tree, versions and package license metadata. Development tools are not shipped in dist.

## Mood estimation

The [Essentia MTG catalog](https://essentia.upf.edu/models.html) was evaluated. The published MTG weights carry CC BY-NC-SA 4.0 terms or require separate arrangements. To keep this build lightweight and avoid restricting downstream distribution, no model, inference runtime or weights are included. The heuristic is the only automatic path and works locally with no model service or loading state.

## Recommendation

MIT is recommended for the original application code for a permissive portfolio release, subject to the author's decision. Keep third-party notices and font terms intact. Decide separately which original branding, artwork and compositions to include in the grant. No license has been applied to original work in this candidate.
