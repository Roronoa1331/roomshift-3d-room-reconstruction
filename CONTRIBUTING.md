# Contributing to ROOMSHIFT

Bug fixes, documentation, reproducible geometry fixtures and accessibility improvements are welcome. Check the open issues first. For a feature that changes file formats, coordinate conventions or dependencies, describe the proposed approach in an issue so that maintainers can discuss compatibility with you.

## Local workflow

1. Fork and clone the project, then create a branch from `main`.
2. Install Node 22.22+ or Node 24, run `npm ci`, then start the app with `npm run dev`.
3. Make a focused change. Use the existing geometry and layout functions where possible and add a regression check when an existing check would miss the bug.
4. Run `npm test` and `npm run build`. For UI work, install Chromium with `npx playwright-core install chromium` and run `npm run test:browser`. On Linux CI images, `--with-deps` also installs browser system dependencies.
5. Open a pull request describing the effect on users, your verification and any format changes.

## Working with scan data

Use generated or explicitly redistributable fixtures. Keep real footage, recordings, unredacted screenshots, model weights and outputs containing personal data outside the repository. The ignored `local/` directory is suitable for personal reconstructions.

To update the synthetic assets, change the generator, run `npm run demo`, and review the asset and manifest changes together. FFmpeg with libx264 and Playwright Chromium are required for regeneration. Pixel bytes can vary with browser and renderer versions. The checked-in manifest records the reviewed output shipped with the release. The original room walkthrough and the media in `public/original/` are owner-authorized case study assets. Use synthetic or explicitly redistributable assets for contributions. Treat the published original media as an allowlisted, reviewed snapshot.

Preserve the browser planner's coordinate convention. X runs across the room, Y is up, and positive Z points toward the entry. Browser layouts and model dimensions use metres, while raw COLMAP output uses arbitrary units. Use [private reporting](SECURITY.md) for security issues.
