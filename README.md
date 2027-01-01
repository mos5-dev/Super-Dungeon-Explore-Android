# Super Dungeon Explore for Android

**Development version 0.9.33** · Unofficial fan project

You can now tap the center of a large enemy’s base to target it when it straddles a doorway. Range and line of sight still apply. **Open chest · 1 AP** is now yellow.

## Play on Android

**[Download the latest Android APK](https://github.com/mos5-dev/Super-Dungeon-Explore-Android/releases/latest/download/Dungeon-Explore.apk)**

Open this link on your Android phone. The APK includes the game content. You can play without a GitHub account or a separate asset download.

1. Open **Dungeon-Explore.apk** from your downloads.
2. If Android asks, review the permission to install apps from your browser or file manager.
3. Tap **Install** or **Update**, then **Open**.

**Updating from 0.9.28 or 0.9.29?** Reopen the game, choose **Download**, then **Open Downloads**. Tap **Dungeon-Explore-v0.9.33.apk** and confirm **Update**. Keep the game installed to preserve your saves. Versions 0.9.30 and 0.9.31 can still use **Update now** for this upgrade.

**Updating from 0.9.32 or later?** Reopen the game, choose **Download**, then **Open Downloads**. Tap **Dungeon-Explore-Update.apk** or the filename shown on the update card and confirm **Update** in Android.

Since 0.9.32 the game requests only internet access. A green **Up to date** check on the title screen confirms you have the latest release. The game verifies the download. The game reuses its last unchanged installer when it still has access. Files saved by your browser stay untouched.

The game works offline. The app contacts GitHub for release information and downloads the full APK only when you choose to update. Your saved games stay on your phone.

When reporting a bug, include the game version, phone model, game set and what you tapped before the issue. A screenshot helps.

## Work with the source

This repository contains the Android WebView host, game engine, touch interface, computer opponents and automated tests. You can run the rules tests directly from a checkout. Building the playable app also requires local game content.

## Run the source tests

Use Node.js 24 with npm. From the repository root, run

```sh
npm test
```

These tests use only Node built-ins. You can run them offline without installing dependencies, the Android SDK or game assets. They cover setup, combat, targeting, rewards, expansion selection, tutorial progress and saved games. They also check version labels, the bundle's script and stylesheet lists, gallery entries and WebView resource loading.

For a focused check, run `node Source/tabletop-rules.cjs` or `node Source/lesson-rules.cjs`.

## Find the code

| Area | Entry points |
| --- | --- |
| Game state and turn order | `Source/data.js`, `Source/setup.js`, `Source/combat.js` |
| Monster decisions | `Source/consul.js` |
| Movement and targeting | `Source/board.js`, `Source/range.js`, `Source/aim.js` |
| Touch controls and rendering | `Source/touch.js`, `Source/table.js`, `Source/viewer.mjs` |
| Editions and expansion selection | `Source/releases.js`, `Source/expansions.js`, `Source/classic.js` |
| Android host and version | `Android/GameActivity.java`, `Android/AndroidManifest.xml` |
| Update checks and installation | `Android/GameUpdater.java`, `Android/UpdateRelease.java`, `Source/updates.js` |

## Build the Android WebView files

The playable game needs a compatible local content pack. These files are excluded from the repository.

| Location | Contents |
| --- | --- |
| `Source/textures/` | WebP game art and textures |
| `Source/rulebook/` | `Rulebook.md`, `library.json` and numbered WebP pages starting at `1.webp` |
| `Source/fonts/` | WOFF2 fonts referenced by the stylesheets |
| `Models/<key>/<name>.glb` | One model for each key and name in [models.json](Source/miniatures/models.json) |

Once the files are in place, run these commands from the repository root.

```sh
npm ci
npm run build:web
node Source/mobile-assets.cjs dist
```

The build bundles the 3D viewer in memory and combines the assets with the scripts and styles listed in `Source/bundle.cjs`. It writes `Play.html` at the repository root. The last command splits that page into resources under `dist/` for offline use in the WebView.

These steps stop before APK packaging. The app icon, packaging script and signing credentials stay local. Signed APKs are distributed through [GitHub Releases](https://github.com/mos5-dev/Super-Dungeon-Explore-Android/releases). Keep both `Play.html` and `dist/` out of version control. Some generated JavaScript files contain entire models and images.

## Test the phone interface

With Chrome installed and `npm ci` complete, run the touch scenarios in a mobile browser layout. This PowerShell example tests the split resources.

```powershell
$env:PHONE = (Resolve-Path -LiteralPath './dist/Play.html').Path
npm run test:phone
```

You can also point `PHONE` at an extracted Android `assets/Play.html` with its sibling files intact. If `PHONE` is unset, the tests use the root `Play.html`. To save screenshots, set `REF` to a local output folder. Run a separate device check to verify behavior in the Android host.

## Project status

This project is independent of the tabletop game's publisher. Any license for original code does not grant rights to third-party artwork, game materials or trademarks. The Three.js notice is in [Source/THREE-LICENSE.txt](Source/THREE-LICENSE.txt).
