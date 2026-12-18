# Releasing CosmoBeats

Run npm ci, npm test and npm run build on a clean checkout. Serve dist on port 4186 with Vite preview. Run npm run browser, npm run test:library and node scripts/solar-check.mjs with synthetic audio. Never use a personal profile for automation.

The live [production app](https://cosmobeats.vercel.app/) uses a Vercel Hobby project. The initial automatic build failed on an already compiled directory. The successful deployment used the Build Output API with only dist in .vercel/output/static and a version 3 route mapping / to /index.html followed by filesystem handling. Keep private data, local tool directories, test profiles, credentials and browser exports outside the deployment. Verify the public alias and compare asset bytes before release.

Push only the reviewed main branch and release tag. Keep local backup tags private. Include third-party notices with the static assets. The MIT grant covers original program code only. Publish version notes from RELEASE_NOTES.md and verify the public tag, source and demo URL.

For local recovery see PROJECT_STATUS.md. Source backups are separate from the music library. See [library transfer](LIBRARY.md) before changing origins.
