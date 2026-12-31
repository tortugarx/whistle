const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const appDirectory = path.join(__dirname, "../apps/refapp");
const profilesSource = fs.readFileSync(path.join(appDirectory, "profiles.js"), "utf8");
const appSource = fs.readFileSync(path.join(appDirectory, "app.js"), "utf8");
const settingsSource = fs.readFileSync(path.join(appDirectory, "settings.js"), "utf8");
const profilesModule = {};
vm.runInNewContext(profilesSource, { exports: profilesModule });

function watch(settings) {
  let time = 0;
  let presses;
  let refresh;
  let pending;
  let screen = [];
  let vibrations = 0;
  let menu;
  let prompt;
  let loaded;
  let icons = 0;
  const handlers = {};
  const graphics = {
    getWidth: () => 176,
    getHeight: () => 176,
    stringWidth: text => String(text).length * 8,
    clear() { screen = []; icons = 0; return this; },
    drawImage() { icons++; return this; },
    drawString(text, x, y) { screen.push({ text, x, y }); return this; }
  };
  for (const name of ["reset", "setBgColor", "setColor", "setFont", "setFontAlign", "drawLine", "drawRect", "fillRect", "flip"]) {
    graphics[name] = function () { return this; };
  }
  vm.runInNewContext(appSource, {
    require(name) {
      if (name === "refappprofiles") return profilesModule;
      assert.equal(name, "Storage");
      return {
        readJSON: () => settings,
        read: file => file === "refapp.settings.js" ? settingsSource : JSON.stringify(settings)
      };
    },
    g: graphics,
    Bangle: {
      on(event, handler) { handlers[event] = handler; },
      buzz() { vibrations++; }
    },
    atob,
    BTN: 1,
    getTime: () => time,
    E: {
      showMenu(value) { menu = value; },
      showPrompt(text, options) {
        return new Promise(resolve => { prompt = { text, options, resolve }; });
      }
    },
    load(file) { loaded = file; },
    setWatch(handler) { presses = handler; return 1; },
    clearWatch() { presses = undefined; },
    setInterval(handler) { refresh = handler; },
    setTimeout(handler) { pending = handler; return 1; },
    clearTimeout() { pending = undefined; }
  });
  return {
    at(value) { time = value; refresh(); },
    beginPress() { presses(); },
    resolvePress() { const resolved = pending; pending = undefined; if (resolved) resolved(); },
    press(count = 1) {
      for (let index = 0; index < count; index++) presses();
      const resolved = pending;
      pending = undefined;
      if (resolved) resolved();
    },
    swipe(horizontal) { time += 0.3; handlers.swipe(horizontal); },
    tap(x, y, type = 0) { time += 0.2; handlers.touch(0, { x, y, type }); },
    text() {
      const entries = screen.map(entry => entry.text);
      if (screen.length && screen[0].y === 91 && /^[0-9]$/.test(entries[0])) {
        const end = screen.findIndex(entry => entry.y !== screen[0].y);
        const digits = entries.splice(0, end < 0 ? entries.length : end);
        entries.unshift(digits.join(""));
      }
      return entries;
    },
    positions() { return screen.map(entry => [entry.x, entry.y]); },
    icons() { return icons; },
    menuTitle() { return menu && menu[""].title; },
    menuLabels() { return Object.keys(menu); },
    selectMenu(label) { menu[label](); },
    closeMenu() { menu[""].back(); },
    answerPrompt(label) { prompt.resolve(prompt.options.buttons[label]); },
    loadedApp() { return loaded; },
    vibrationCount() { return vibrations; }
  };
}

test("football continues into stoppage time and restarts the next half at 45 minutes", () => {
  const app = watch({ sport: "football" });
  app.press();
  app.at(2800);
  assert.deepEqual(app.text(), ["46:40"]);
  app.press();
  assert.ok(app.text().includes("Next half"));
  app.tap(88, 85);
  assert.ok(app.text().includes("Next half"));
  app.tap(106, 20);
  assert.deepEqual(app.text(), ["45:00"]);
  app.press();
  app.at(2810);
  assert.deepEqual(app.text(), ["45:09"]);
});

test("FIBA scoring supports multiple point values and a five-minute overtime", () => {
  const app = watch({ sport: "basketball", periods: 1 });
  app.press();
  app.at(600);
  assert.ok(app.text().includes("Overtime"));
  app.tap(106, 20);
  assert.deepEqual(app.text(), ["05:00"]);
  app.swipe(-1);
  app.tap(88, 165);
  app.tap(170, 45);
  assert.ok(app.text().includes("2"));
  assert.ok(app.text().includes("Points: 2"));
});

for (const [sport, minutes, advanceLabel] of [
  ["handball", 30, "Next half"], ["basketball", 10, "Next quarter"],
  ["fieldhockey", 15, "Next quarter"], ["icehockey", 20, "Next period"],
  ["futsal", 20, "Next half"]
]) {
  test(sport + " stops at the period boundary and waits for a new start", () => {
    const app = watch({ sport });
    const start = minutes + ":00";
    assert.deepEqual(app.text(), [start]);
    app.press();
    app.at(minutes * 60 + 10);
    assert.deepEqual(app.text(), ["00:00", advanceLabel]);
    app.tap(106, 20);
    app.at(minutes * 60 + 30);
    assert.deepEqual(app.text(), [start]);
    app.press();
    app.at(minutes * 60 + 31.2);
    assert.deepEqual(app.text(), [(minutes - 1 < 10 ? "0" : "") + (minutes - 1) + ":59"]);
  });
}

test("rugby waits for the referee to end the half when play continues at 40 minutes", () => {
  const app = watch({ sport: "rugby" });
  app.press();
  app.at(2408);
  assert.deepEqual(app.text(), ["40:08"]);
  app.press();
  assert.ok(app.text().includes("Next half"));
  app.tap(106, 20);
  assert.deepEqual(app.text(), ["40:00"]);
});

test("volleyball requires a two-point lead and finishes the deciding set", () => {
  const app = watch({ sport: "volleyball", setsToWin: 1, setTarget: 25, decidingTarget: 3 });
  for (let index = 0; index < 3; index++) app.tap(170, 45);
  for (let index = 0; index < 2; index++) app.tap(170, 120);
  assert.ok(!app.text().includes("Finish match >"));
  app.tap(170, 45);
  assert.ok(app.text().includes("Finish match >"));
  app.tap(88, 165);
  assert.ok(app.text().includes("Sets 1:0"));
});

test("the next-set action shows only after a set is won and resets rally points", () => {
  const app = watch({ sport: "volleyball", setsToWin: 2, setTarget: 2 });
  assert.ok(app.text().includes("Set 1  |  Sets 0:0"));
  app.tap(170, 45);
  assert.ok(!app.text().includes("Next set >"));
  app.tap(170, 45);
  assert.ok(app.text().includes("Next set >"));
  app.tap(88, 165);
  assert.ok(app.text().includes("Set 2  |  Sets 1:0"));
  assert.equal(app.text().filter(text => text === "0").length, 2);
});

test("field hockey penalties expire separately and can be cancelled individually", () => {
  const app = watch({ sport: "fieldhockey" });
  app.press();
  app.swipe(1);
  assert.deepEqual(app.text(), ["Tap a penalty", "Green card", "02:00", "Yellow card", "05:00"]);
  app.tap(88, 13);
  assert.ok(app.text().includes("Tap a penalty"));
  app.tap(88, 130);
  app.press(2);
  assert.ok(app.text().includes("Tap a penalty"));
  app.tap(88, 65);
  assert.equal(app.text().length, 3);
  app.tap(130, 150, 2);
  assert.equal(app.text().length, 2);
  app.at(123);
  assert.equal(app.vibrationCount(), 1);
  assert.equal(app.text().length, 1);
  app.press(2);
  app.tap(88, 65);
  app.press(4);
  assert.equal(app.text().length, 1);
});

test("a double press starts the only enabled penalty directly", () => {
  const app = watch({ sport: "handball" });
  app.press(2);
  assert.deepEqual(app.text(), ["30:00", "02:00"]);
});

test("a pause crossing a second boundary never displays a second that is rolled back", () => {
  for (const [sport, initial, advanced] of [
    ["football", "00:00", "00:01"], ["handball", "30:00", "29:59"]
  ]) {
    const app = watch({ sport });
    app.press();
    app.at(0.8);
    app.beginPress();
    app.at(1.2);
    assert.deepEqual(app.text(), [initial]);
    app.resolvePress();
    assert.deepEqual(app.text(), [initial]);
    app.press();
    app.at(1.5);
    assert.deepEqual(app.text(), [advanced]);
  }
});

test("the gear opens settings and returning preserves a running match", () => {
  const app = watch({ sport: "handball" });
  app.press();
  app.at(10);
  app.tap(13, 13);
  assert.equal(app.menuTitle(), "Whistle");
  app.at(13);
  assert.deepEqual(app.text(), ["29:50"]);
  app.closeMenu();
  assert.deepEqual(app.text(), ["29:47"]);
  app.press();
  app.at(15);
  assert.deepEqual(app.text(), ["29:47"]);
});

test("the sport submenu uses short, separate menu entries", () => {
  const app = watch({ sport: "handball" });
  app.tap(13, 13);
  app.selectMenu("Sport");
  assert.equal(app.menuTitle(), "Sport");
  assert.ok(app.menuLabels().includes("Basketball"));
  assert.ok(app.menuLabels().includes("> Handball"));
  assert.ok(!app.menuLabels().some(label => label.includes("(")));
  app.closeMenu();
  assert.equal(app.menuTitle(), "Whistle");
});

test("the clock uses stable digit positions around the display midpoint", () => {
  const app = watch({ sport: "handball" });
  const initial = app.positions();
  assert.equal(initial.length, 5);
  assert.equal(initial[2][0], 91);
  assert.ok(initial.every(position => position[1] === 91));
  app.press();
  app.at(1);
  assert.deepEqual(app.positions(), initial);
});

test("the gear and its touch target exist only on each sport's start screen", () => {
  const handball = watch({ sport: "handball" });
  assert.equal(handball.icons(), 1);
  handball.swipe(-1);
  assert.equal(handball.icons(), 0);
  handball.tap(18, 18);
  assert.equal(handball.menuTitle(), undefined);
  handball.swipe(1);
  handball.swipe(1);
  assert.equal(handball.icons(), 0);
  const volleyball = watch({ sport: "volleyball" });
  assert.equal(volleyball.icons(), 1);
  volleyball.tap(18, 18);
  assert.equal(volleyball.menuTitle(), "Whistle");
});

test("resetting a match requires confirmation and leaves preferences intact", async () => {
  const settings = { sport: "handball", minutes: 25 };
  const app = watch(settings);
  app.press();
  app.at(10);
  app.tap(13, 13);
  app.selectMenu("Reset match");
  app.answerPrompt("Cancel");
  await Promise.resolve();
  assert.equal(app.loadedApp(), undefined);
  assert.equal(app.menuTitle(), "Whistle");
  app.selectMenu("Reset match");
  app.answerPrompt("Reset");
  await Promise.resolve();
  assert.equal(app.loadedApp(), "refapp.app.js");
  assert.deepEqual(settings, { sport: "handball", minutes: 25 });
  assert.deepEqual(watch(settings).text(), ["25:00"]);
});
