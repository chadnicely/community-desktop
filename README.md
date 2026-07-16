# Nicely Community — Desktop

A thin Electron shell that loads the **live** Nicely Community web app
(`https://community-web-ashen.vercel.app`). Web deploys appear here on next open —
no reinstall. The shell itself auto-updates from GitHub Releases.

## What it does
- Own window with the Nicely name + icon (title bar, taskbar/dock, Start menu).
- Remembers window size/position.
- App menu: reload, copy/paste, quit, About (shows version), Check for Updates.
- External links open in the real browser; the app stays on our site.
- Members stay logged in between launches (persistent session).
- Friendly offline screen with Retry.
- Auto-update: downloads new shell versions in the background, prompts to restart.

## Build (maintainers)
Installers are built by GitHub Actions (`.github/workflows/build.yml`) for
Windows/macOS/Linux and published to a GitHub Release.

- Cut a release: bump `version` in `package.json`, commit, then
  `git tag vX.Y.Z && git push --tags`. CI builds and publishes.
- Local Windows build: `npm install && npm run dist:win` → `dist/`.

## Download page
`docs/index.html` (served via GitHub Pages) auto-detects the visitor's OS and links
to the latest installer.

## Signing (TODO)
Current builds are **unsigned test builds**. Add:
- Windows: an OV/EV code-signing cert (`CSC_LINK` / `CSC_KEY_PASSWORD`).
- macOS: Apple Developer signing + notarization (`APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`), which also enables Mac auto-update.
Then remove `CSC_IDENTITY_AUTO_DISCOVERY: false` from the workflow.
