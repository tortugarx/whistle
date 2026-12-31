<div align="center">
  <img src="apps/refapp/app.png" width="64" height="64" alt="Whistle app icon">
  <h1>Whistle</h1>
  <p>Keep time, track scores and manage simultaneous penalties on Bangle.js 2.</p>
  <p>
    <a href="https://espruino.github.io/BangleApps/?id=refapp">App Loader</a> ·
    <a href="https://github.com/tortugarx/whistle/releases/latest">Latest release</a> ·
    <a href="apps/refapp/README.md">User guide</a>
  </p>
</div>

## On the watch

| Match clock | Scoreboard |
| :---: | :---: |
| ![Match clock](apps/refapp/screenshots/match-clock.png) | ![Team scores](apps/refapp/screenshots/scoreboard.png) |
| Press the side button to start or pause. | Swipe left. Tap a score to add one, or **−** to subtract one. |
| **Timed penalties** | **Period change** |
| ![Active penalty countdowns](apps/refapp/screenshots/active-penalties.png) | ![Next period beside the gear](apps/refapp/screenshots/next-period.png) |
| Double-press to start a penalty. Choose a duration if several are enabled. Hold a countdown to cancel it. | Tap **Next period**, then press the side button when play resumes. |

## Install

### App Loader

1. Open [Whistle in the development App Loader](https://espruino.github.io/BangleApps/?id=refapp), connect your Bangle.js 2 and select the upload arrow.
2. Open **My Apps** and tap the floppy disk beside **Whistle**. Choose a sport, name the teams, pick colors and set up penalties.
3. Select **Save to watch**, then open Whistle on the watch.

The App Loader follows the BangleApps release schedule. For a specific Whistle version, use its GitHub release.

### Manual installation

1. Download [whistle-0.30-install.txt](https://github.com/tortugarx/whistle/releases/download/v0.30/whistle-0.30-install.txt) and connect to the [Espruino Web IDE](https://www.espruino.com/ide/).
2. Enter `load()` in the left console and wait for the watch face. Closing Whistle ends the current match.
3. Paste the entire installer into the same console and press Enter. Wait for `WHISTLE 0.30 OK`.
4. Launch Whistle. Use the gear to set up the match directly on the watch.

## Running a match

Choose football, handball, basketball, volleyball, rugby union, field hockey, ice hockey, futsal or **Custom**. Each tap adds one point in every sport.

**At half-time**, return to the clock by swiping right from the scoreboard. Handball and futsal stop at zero. In football and rugby, press the side button at the whistle after regulation time. Tap **Next half** beside the gear. Press the side button again at kick-off. The score and remaining penalties carry over.

See the [user guide](apps/refapp/README.md) for overtime, set changes, penalty controls and default rules.

## Development

The [App Loader package](apps/refapp) contains the watch app, settings, shared sport profiles and the web interface. Run the tests from the repository root with Node.js 20 or later.

```sh
node --test tests/refapp.test.js
```

To capture a screenshot, open the desired screen on the watch and enter `g.dump()` in the Web IDE's left console. Save the image at its native 176 × 176 resolution.
