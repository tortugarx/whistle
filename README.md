<div align="center">
  <img src="apps/refapp/app.png" width="64" height="64" alt="Whistle app icon">
  <h1>Whistle</h1>
  <p>Referee clock, scorekeeper and penalty timers for Bangle.js 2.</p>
  <p>
    <a href="https://tortugarx.github.io/BangleApps/?q=Whistle">Try Whistle</a> ·
    <a href="apps/refapp/README.md">User guide</a> ·
    <a href="https://github.com/espruino/BangleApps/pull/4482">Store submission</a>
  </p>
</div>

## On the watch

| Match clock | Scoreboard | Penalty picker |
| :---: | :---: | :---: |
| <img src="docs/screenshots/match-clock.png" width="176" height="176" alt="15-minute match clock with an active two-minute penalty"> | <img src="docs/screenshots/scoreboard.png" width="176" height="176" alt="Falcons lead Tigers 3 to 1"> | <img src="docs/screenshots/penalties.png" width="176" height="176" alt="Two-minute green card and five-minute yellow card options"> |

*Screenshots from the Bangle.js 2 emulator.*

## Quick start

1. Open the [Whistle test App Loader](https://tortugarx.github.io/BangleApps/?q=Whistle), connect your watch and tap the upload arrow next to **Whistle**.
2. Open **My Apps** and use Whistle’s interface to choose a sport, name the teams and set up penalties.
3. Launch **Whistle** on the watch. Press the side button to start or pause. Swipe left for the score or right to choose a penalty.

Whistle includes presets for football, handball, basketball, volleyball, rugby union, field hockey, ice hockey and futsal. The [user guide](apps/refapp/README.md) covers the custom profile, halftime, set changes and penalty controls.

## Capture a screenshot from your watch

1. Connect the Bangle.js 2 to the [Espruino Web IDE](https://www.espruino.com/ide/).
2. Open Whistle on the watch and go to the screen you want to capture.
3. Enter `g.dump()` in the IDE’s left-hand console and press Enter.
4. Save the image from the console. On a desktop, right-click it and choose **Save image as**.

## Development

The App Loader package lives in [`apps/refapp`](apps/refapp).

```sh
node --test tests/refapp.test.js
```
