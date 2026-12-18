# Static release checklist

## Local candidate

The repository is named CosmoBeats on branch main. No remote is required for development. The public GitHub lookup for tandonarnav-boop/CosmoBeats returned 404, which cannot rule out a private repository. Recheck from the intended authenticated account before any creation.

1. Review the candidate, screenshots, attribution and [test record](QA.md). Verify the current author metadata, intended public attribution and the actual files staged for release.
2. Choose the final license and scope with the author's approval. Keep public/THIRD-PARTY-NOTICES.txt. Do not treat the recommendation in CREDITS.md as a grant.
3. Run `npm ci`, `npm test`, `npm run build` and the browser checks. Confirm `dist/index.html`, the generated worker, fonts, images, favicon and notices are present.
4. Upload only the static output after publication approval. The package is private to prevent accidental npm publishing.

## After explicit approval

- If the name is free, create the approved GitHub repository, add its remote, push the reviewed main history and verify file visibility. If it exists, inspect the existing history before choosing how to proceed. Never force push.
- The included vercel.json selects a static Vite build with output in dist. Use the tested Node version or a supported compatible version, with no secrets or backend. Avoid connecting a repository to automatic deployments before deployment approval. An alternative is to publish the contents of dist via GitHub Pages. Relative asset paths support a repository subpath.
- Verify the hosted root and direct asset responses, WebGL startup, demo worker, playback, audio analysis, keyboard access and small screens in a fresh browser. Confirm local audio stays local. Verify both repository and demo links.
- Only with release approval, create a reviewed version tag and publish the notes. Separately obtain portfolio approval, locate and back up the latest editable source, update its project data with the verified URLs and authentic captures, compare layouts and get live deployment approval.

## Recovery

The last completed phase and known limitations are in PROJECT_STATUS.md. On the development Mac, .recovery contains ignored Git bundles for the baseline and each phase. Verify with `git bundle verify .recovery/phase-7.bundle` inside the repository. To restore elsewhere, clone the bundle into an empty path and run npm ci. Back up the bundle off-device separately for protection against disk loss. Presets belong to the browser origin and should be exported through Universe Creator.
