# Super Dungeon Explore for Android

**Development version 0.9.36** · Unofficial fan project

Lead a party of heroes or command the monsters as the Consul. Play against the computer or take turns on one Android phone.

**[Download the latest Android APK](https://github.com/mos5-dev/Super-Dungeon-Explore-Android/releases/latest/download/Dungeon-Explore.apk)** · [Installation and updates](#play-on-android) · [Release notes](https://github.com/mos5-dev/Super-Dungeon-Explore-Android/releases/latest)

## Screenshots

Tap any screenshot to see it at full size.

<p align="center">
  <a href="docs/screenshots/forest-battle.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/forest-battle.jpg" alt="The Hidden Shrine Infiltrator and two allies face ninjas beside a treasure chest in the woods."></a>
  <a href="docs/screenshots/sparkle-burst.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/sparkle-burst.jpg" alt="The Glimmerdusk Ranger aims Sparkle Burst at Rex and a Gouger between pools of lava."></a>
  <a href="docs/screenshots/defense-roll.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/defense-roll.jpg" alt="Rex blocks Sparkle Burst with two defense stars against the Ranger’s one attack star."></a>
</p>

In the woods, the Infiltrator can open the chest or fight the ninjas. In the lava room, the Ranger catches two enemies with **Sparkle Burst**. Each gets its own defense roll.

### Build your adventure

Choose expansions for your base set, recruit a party and rotate the dungeon tiles to lay out your map.

<p align="center">
  <a href="docs/screenshots/expansions.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/expansions.jpg" alt="Forgotten King with Caverns of Roxor, Von Drakk Manor and Super Ninja Ambush! selected."></a>
  <a href="docs/screenshots/hero-selection.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/hero-selection.jpg" alt="The Ember Mage’s stats and abilities alongside the Royal Paladin and Glimmerdusk Ranger."></a>
  <a href="docs/screenshots/dungeon-tiles.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/dungeon-tiles.jpg" alt="The Consul previews a woods tile and can rotate it before placing it on the map."></a>
</p>

### Inside Von Drakk Manor

Roll for initiative, fight through the undead and decide who gets to carry the Mournful Vial.

<p align="center">
  <a href="docs/screenshots/initiative.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/initiative.jpg" alt="Von Wilding and a Dust Coven Necromancer compare Will dice before rolling for initiative."></a>
  <a href="docs/screenshots/von-drakk.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/von-drakk.jpg" alt="Von Wilding, the Sister of Light and the Celestial Herald face Von Drakk and his undead on an icy board."></a>
  <a href="docs/screenshots/treasure.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/treasure.jpg" alt="The Mournful Vial treasure card shows its Just a Drop ability and which heroes can equip it."></a>
</p>

### Learn the game

Follow the tutorial on the board, rotate the 3D miniatures and look up rules offline during a turn.

<p align="center">
  <a href="docs/screenshots/tutorial.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/tutorial.jpg" alt="A tutorial highlights the square the Royal Paladin must reach to open a chest."></a>
  <a href="docs/screenshots/miniature-viewer.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/miniature-viewer.jpg" alt="The Forgotten King’s 3D miniature and stat card with controls to rotate the model."></a>
  <a href="docs/screenshots/rulebook.jpg?raw=1"><img width="32%" src="docs/screenshots/previews/rulebook.jpg" alt="The offline rulebook opens with links to setup, initiative, combat and boss fights."></a>
</p>

## Play on Android

**[Download the latest Android APK](https://github.com/mos5-dev/Super-Dungeon-Explore-Android/releases/latest/download/Dungeon-Explore.apk)**

Open this link on your Android phone. The APK includes the game content. You can play without a GitHub account or a separate asset download.

1. Open **Dungeon-Explore.apk** from your downloads.
2. If Android asks, review the permission to install apps from your browser or file manager.
3. Tap **Install** or **Update**, then **Open**.

**Updating from 0.9.28 or 0.9.29?** Reopen the game, choose **Download**, then **Open Downloads**. Tap **Dungeon-Explore-v0.9.36.apk** and confirm **Update**. Keep the game installed to preserve your saves. Versions 0.9.30 and 0.9.31 can still use **Update now** for this upgrade.

**Updating from 0.9.32 through 0.9.34?** Choose **Download** and **Open Downloads** once more. Tap the file shown on the update card, then **Update**. Keep the game installed to preserve your saves.

**New in 0.9.36** · The game remembers successful update checks for four hours, even after a restart. Tap the version status on the title screen to check sooner. If GitHub asks the game to wait, a manual check shows when to try again in your local time. You can keep playing.

**Updating from 0.9.35 or later?** Tap **Update now** in the game and confirm **Update** in Android. Android may ask for permission to install updates from Dungeon Explore the first time. If you cancel, tap **Install update** to reuse the verified download while it’s cached.

The updater uses GitHub for version checks and downloads. It verifies the APK and passes it directly to Android. It keeps the download in private storage until installation or replacement, leaving Downloads untouched. The green **Up to date** check shows the result of the last successful check. Play and saves work offline.

**New in 0.9.34** · Sweep 2 hits a 3 × 2 area from a small base or 4 × 2 from a large base. Choose a side to check the targets. The hero roster uses the miniatures. Setup highlights the next room and **Center on START** marks the entrance.

**Inspect a rule** · Hover with a pointer or hold a control, square, figure or status icon. Tap a die or the star total for the roll details. Previewing an attack’s range leaves the activation and AP untouched.

[Report a rules issue or gameplay bug](https://github.com/mos5-dev/Super-Dungeon-Explore-Android/issues/new?template=gameplay.yml). Include the version and ruleset. A card name, board position, screenshot or rulebook page helps us reproduce the result. We check the report against the selected edition, add a regression test for confirmed bugs and link the fix to the issue.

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
