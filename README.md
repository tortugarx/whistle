<div align="center">
  <img src="apps/refapp/app.png" width="64" height="64" alt="Whistle app icon">
  <h1>Whistle</h1>
  <p>Referee clock, scorekeeper and penalty timers for Bangle.js 2.</p>
  <p>
    <a href="https://espruino.github.io/BangleApps/?id=refapp">Try Whistle</a> ·
    <a href="apps/refapp/README.md">User guide</a> ·
    <a href="https://github.com/espruino/BangleApps/pull/4482">Store submission</a>
  </p>
</div>

## On the watch

| Match clock | Scoreboard | Active penalties |
| :---: | :---: | :---: |
| <img src="docs/screenshots/match-clock.png" width="176" height="176" alt="Match clock at 30:00 with the settings gear"> | <img src="docs/screenshots/scoreboard.png" width="176" height="176" alt="Two teams at zero with minus and plus controls"> | <img src="docs/screenshots/active-penalties.png" width="176" height="176" alt="Match clock at 09:51 with four separate penalty countdowns"> |
| The large digits show the match time. Press the side button to start or pause. | Swipe left from the clock. Tap **+** or **−** to adjust the score. For sports with multiple scoring values, tap the points value at the bottom to change it. | Penalties appear below the clock and count down independently. Hold one to cancel it. |

| Settings | Sport selection |
| :---: | :---: |
| <img src="docs/screenshots/settings.png" width="176" height="176" alt="Whistle menu with Sport, End buzz, Reset match and Minutes"> | <img src="docs/screenshots/sport-selection.png" width="176" height="176" alt="Sport menu showing Custom, Football, Handball and Basketball"> |
| Tap the gear to change the sport, match duration or vibration settings, or to reset the current match. | Open **Sport** to choose a preset or **Custom** for your own rules. The **>** marks the selected sport. |

*Screenshots captured on a Bangle.js 2.*

## Quick start

1. Open the [Whistle in the development App Loader](https://espruino.github.io/BangleApps/?id=refapp), connect your watch and tap the upload arrow next to **Whistle**.
2. Open **My Apps** and use Whistle’s interface to choose a sport, name the teams and set up penalties.
3. Launch **Whistle** on the watch. Press the side button to start or pause. Swipe left for the score or right to choose a penalty.

### Install with the Espruino Web IDE

If you prefer a manual install, download `whistle-0.11-install.txt` from the [GitHub release](https://github.com/tortugarx/whistle/releases/tag/v0.11).

1. Connect the watch to the [Espruino Web IDE](https://www.espruino.com/ide/).
2. Paste the entire installer into the left-hand console and press Enter.
3. Wait for `WHISTLE 0.11 OK`, then open **Whistle** from the watch launcher.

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
