# Whistle

Whistle is a referee clock and scoreboard for the **Bangle.js 2**. It supports
eight sports, a custom profile and multiple independent penalty timers.

## Install

1. Open the [Whistle test App Loader](https://tortugarx.github.io/BangleApps/?q=Whistle).
2. Connect your Bangle.js 2 and tap the upload arrow next to **Whistle**.
3. Open **My Apps** to choose your sport and team names, then launch Whistle on the watch.

## Use it on the watch

| Control | Action |
| --- | --- |
| Side button once | Start or pause the clock and penalties |
| Side button twice | Start the first enabled penalty |
| Side button four times | Cancel all penalties |
| Swipe left from the clock | Open the scoreboard |
| Swipe right from the clock | Choose a penalty |
| Gear on the start screen | Open settings or reset the match |

See the [full guide](apps/refapp/README.md) for all sport presets, half-time and set changes, and rule sources.

## Development

The package for the Bangle.js App Loader lives in [`apps/refapp`](apps/refapp).
Run the simulation tests with:

```sh
node --test tests/refapp.test.js
```

Follow the [BangleApps pull request](https://github.com/espruino/BangleApps/pull/4482) for the official store submission.
