# Puffin Putt

<img src="dist/puffin.svg" alt="A puffin in a mint cap with a putter" width="128"> <img src="dist/feather.svg" alt="A golden feather" width="56">

**Nine islands · Par 27 · Nine golden feathers**

Putt your way from Gull Point to Puffin Peak. Bank shots off striped rails, slip past round bumpers and use the sand to slow a tricky approach. Each hole has a golden feather to collect if you fancy a detour.

[Download Puffin Putt](https://github.com/FengyanWong/puffin-putt/archive/refs/heads/main.zip), extract the archive and open [dist/index.html](dist/index.html) in your browser. The whole course works offline.

## Line up a shot

Click, tap or drag on the course to aim. The farther your target is from the ball, the more power you get. Check the dotted guide and press **Putt**. Try tapping the flag on the first hole for a shot straight through the feather.

| Action | Keyboard |
| --- | --- |
| Turn by 1° | Left or Right |
| Turn by 5° | Shift + Left or Right |
| Adjust power | Up or Down |
| Putt | Space |
| Restart the hole | R |

Open the **Scorecard** to jump to any hole. Your browser saves your progress, best scores and collected feathers when local storage is available. Sound is optional.

## Under the hood

The dotted preview and the ball animation share the same fixed-step simulation in [golf.js](dist/golf.js). Run `node verify.cjs` from the project root to check the course and shot physics. No packages are required.

The game includes original SVG artwork and local copies of [DM Sans](dist/assets/dm-sans-license.txt) and [Fraunces](dist/assets/fraunces-license.txt) under the SIL Open Font License.

[Explore the rest of Pocket Arcade](https://github.com/FengyanWong/pocket-arcade)
