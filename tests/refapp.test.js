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
  let due;
  let pending;
  let screen = [];
  let vibrations = 0;
  let menu;
  let scroller;
  let ui;
  let prompt;
  let loaded;
  let icons = 0;
  const handlers = {};
  const graphics = {
    theme: { bg: 0, fg: 65535 },
    clearRect() { screen = []; icons = 0; return this; },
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
        writeJSON(file, value) {
          assert.equal(file, "refapp.settings.json");
          settings = value;
        },
        read: file => file === "refapp.settings.js" ? settingsSource : JSON.stringify(settings)
      };
    },
    g: graphics,
    Bangle: {
      appRect: { x: 0, y: 0, w: 176, h: 176 },
      setUI(value) { ui = value; },
      on(event, handler) { handlers[event] = handler; },
      buzz() { vibrations++; }
    },
    atob,
    BTN: 1,
    getTime: () => time,
    E: {
      showMenu(value) {
        menu = value;
        ui = undefined;
        if (menu) {
          scroller = { scroll: menu[""].scroll };
          return { scroller };
        }
      },
      showPrompt(text, options) {
        return new Promise(resolve => { prompt = { text, options, resolve }; });
      }
    },
    load(file) { loaded = file; },
    setWatch(handler) { presses = handler; return 1; },
    clearWatch() { presses = undefined; },
    setTimeout(handler, delay) {
      if (handler.name === "tick") {
        assert.equal(refresh, undefined);
        refresh = handler;
        due = time + delay / 1000;
        return 2;
      }
      pending = handler;
      return 1;
    },
    clearTimeout(id) {
      if (id === 2) refresh = undefined;
      else pending = undefined;
    }
  });
  return {
    at(value) {
      time = value;
      if (refresh && due <= time) {
        const callback = refresh;
        refresh = undefined;
        callback();
      }
    },
    nextTick() { return refresh && due; },
    beginPress() { presses(); },
    resolvePress() { const resolved = pending; pending = undefined; if (resolved) resolved(); },
    press(count = 1) {
      for (let index = 0; index < count; index++) presses();
      const resolved = pending;
      pending = undefined;
      if (resolved) resolved();
    },
    swipe(horizontal) { time += 0.3; handlers.swipe(horizontal); },
    tap(x, y, type = 0) {
      time += 0.2;
      if (ui) {
        ui.drag({ x, y, b: 1 });
        ui.drag({ x, y, b: 0 });
        ui.touch(0, { x, y, type });
      } else handlers.touch(0, { x, y, type });
    },
    hold(x, y, repeats) {
      ui.drag({ x, y, b: 1 });
      for (let i = 0; i < repeats; i++) pending();
      ui.drag({ x, y, b: 0 });
      assert.equal(pending, undefined);
    },
    text() {
      const entries = screen.map(entry => entry.text);
      if (screen.length && screen.length >= 5 && screen[2].text === ":" && /^[0-9]$/.test(entries[0])) {
        const end = screen.findIndex(entry => entry.y !== screen[0].y);
        const digits = entries.splice(0, end < 0 ? entries.length : end);
        entries.unshift(digits.join(""));
      }
      return entries;
    },
    positions() { return screen.map(entry => [entry.x, entry.y]); },
    icons() { return icons; },
    scrollMenu(y) { scroller.scroll = y; },
    menuOffset() { return scroller.scroll; },
    menuTitle() { return menu && menu[""].title; },
    menuValue(label) { return menu[label].value; },
    menuLabels() { return Object.keys(menu); },
    changeValue(label, value) { menu[label].onchange(value); },
    selectMenu(label) { menu[label](); },
    closeMenu() { menu[""].back(); },
    answerPrompt(label) { prompt.resolve(prompt.options.buttons[label]); },
    loadedApp() { return loaded; },
    sport() { return settings.sport; },
    promptText() { return prompt && prompt.text; },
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

test("each score adds points and its minus button stops at zero", () => {
  const app = watch({ sport: "football" });
  app.swipe(-1);
  app.tap(12, 12);
  app.tap(88, 80);
  assert.deepEqual(app.text(), ["HOME", "0", "AWAY", "0"]);
  app.tap(44, 80);
  app.tap(44, 131);
  app.tap(132, 66);
  assert.deepEqual(app.text(), ["HOME", "2", "AWAY", "1"]);
  app.tap(44, 132);
  app.tap(132, 160);
  app.tap(132, 175);
  assert.deepEqual(app.text(), ["HOME", "1", "AWAY", "0"]);
});

test("tied basketball games allow five-minute overtime", () => {
  const app = watch({ sport: "basketball", periods: 1 });
  app.press();
  app.at(600);
  assert.ok(app.text().includes("Overtime"));
  app.tap(106, 20);
  assert.deepEqual(app.text(), ["05:00"]);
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
  for (let index = 0; index < 3; index++) app.tap(44, 54);
  for (let index = 0; index < 2; index++) app.tap(132, 54);
  assert.ok(!app.text().includes("Finish match >"));
  app.tap(44, 54);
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
  assert.ok(app.text().includes("Set 2  |  Sets 0:1"));
  assert.equal(app.text().filter(text => text === "0").length, 2);
});

test("field hockey penalties expire separately and can be cancelled individually", () => {
  const app = watch({ sport: "fieldhockey" });
  app.press();
  app.swipe(1);
  assert.deepEqual(app.text(), ["Green card", "02:00", "Yellow card", "05:00"]);
  app.tap(88, 130);
  app.press(2);
  assert.ok(app.text().includes("Green card"));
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

test("a single enabled penalty starts immediately on double press or right swipe", () => {
  const app = watch({ sport: "handball" });
  app.press(2);
  assert.deepEqual(app.text(), ["30:00", "02:00"]);
  app.swipe(1);
  assert.deepEqual(app.text(), ["30:00", "02:00", "02:00"]);
  app.press(4);
  assert.deepEqual(app.text(), ["30:00"]);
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
  const fieldhockey = watch({ sport: "fieldhockey" });
  assert.equal(fieldhockey.icons(), 1);
  fieldhockey.swipe(-1);
  assert.equal(fieldhockey.icons(), 0);
  fieldhockey.tap(18, 18);
  assert.equal(fieldhockey.menuTitle(), undefined);
  fieldhockey.swipe(1);
  fieldhockey.swipe(1);
  assert.equal(fieldhockey.icons(), 0);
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

test("switching sports before kick-off needs no confirmation", () => {
  const app = watch({ sport: "football" });
  app.tap(18, 18);
  app.selectMenu("Sport");
  app.selectMenu("Handball");
  assert.equal(app.promptText(), undefined);
  assert.equal(app.sport(), "handball");
  app.closeMenu();
  assert.equal(app.loadedApp(), "refapp.app.js");
});

test("cancel keeps the score and only a confirmed sport change resets it", async () => {
  const app = watch({ sport: "volleyball" });
  app.tap(44, 60);
  app.tap(18, 18);
  app.selectMenu("Sport");
  app.selectMenu("> Volleyball");
  assert.equal(app.promptText(), undefined);
  app.selectMenu("Sport");
  app.selectMenu("Handball");
  assert.equal(app.sport(), "volleyball");
  app.answerPrompt("Cancel");
  await Promise.resolve();
  app.closeMenu();
  app.closeMenu();
  assert.ok(app.text().includes("1"));
  assert.equal(app.loadedApp(), undefined);
  app.tap(18, 18);
  app.selectMenu("Sport");
  app.selectMenu("Handball");
  app.answerPrompt("Switch");
  await Promise.resolve();
  assert.equal(app.sport(), "handball");
  assert.equal(app.loadedApp(), "refapp.app.js");
});

test("running time, paused time and a penalty each protect a scoreless match", () => {
  for (const state of ["running", "paused", "penalty"]) {
    const app = watch({ sport: "handball" });
    app.press(state === "penalty" ? 2 : 1);
    app.at(5);
    if (state === "paused") app.press();
    app.tap(18, 18);
    app.selectMenu("Sport");
    app.selectMenu("Football");
    assert.match(app.promptText(), /reset this match/);
    assert.equal(app.sport(), "handball");
  }
});

test("editing multiple penalties during play updates both pickers and keeps active timers", () => {
  const app = watch({ sport: "handball" });
  app.press(2);
  app.tap(18, 18);
  app.selectMenu("Penalties");
  app.selectMenu("Penalty 2  Off");
  app.tap(45, 55);
  app.selectMenu("Penalty 3  Off");
  app.tap(45, 105);
  app.closeMenu();
  app.closeMenu();
  assert.equal(app.loadedApp(), undefined);
  app.press(2);
  assert.deepEqual(app.text(), ["Suspension", "02:00", "01:00", "05:00"]);
  app.tap(88, 100);
  assert.deepEqual(app.text(), ["30:00", "01:00", "02:00"]);
  app.swipe(1);
  app.tap(88, 150);
  assert.deepEqual(app.text(), ["30:00", "01:00", "02:00", "05:00"]);
});

test("second button edge opens the picker immediately and four presses clear it", () => {
  const app = watch({ sport: "icehockey" });
  app.beginPress();
  app.at(0.2);
  app.beginPress();
  assert.ok(app.text().includes("Misconduct"));
  app.tap(88, 100);
  assert.deepEqual(app.text(), ["20:00", "05:00"]);
  app.press(4);
  assert.deepEqual(app.text(), ["20:00"]);
});

test("double press with no enabled penalties leads directly to duration setup", () => {
  const app = watch({ sport: "football" });
  app.press(2);
  assert.ok(app.text().includes("Set durations"));
  app.tap(88, 110);
  app.selectMenu("Penalty 1  Off");
  app.tap(130, 55);
  app.closeMenu();
  assert.deepEqual(app.text(), ["00:00"]);
  app.press(2);
  assert.deepEqual(app.text(), ["00:00", "02:00"]);
});

test("period presets apply immediately and custom edits can be discarded", () => {
  const app = watch({ sport: "handball" });
  app.tap(18, 18);
  app.selectMenu("Match time");
  app.selectMenu("Period  30 min");
  app.tap(130, 155);
  app.hold(40, 100, 3);
  assert.ok(app.text().includes("26 min"));
  assert.equal(app.icons(), 1);
  app.tap(130, 20);
  assert.ok(app.text().includes("26 min"));
  app.tap(39, 36);
  assert.ok(app.text().includes("Custom"));
  app.tap(38, 35);
  app.selectMenu("Period  30 min");
  app.tap(45, 155);
  assert.ok(app.menuLabels().includes("Period  45 min"));
});

test("custom penalty time changes once per tap and can be disabled directly", () => {
  const app = watch({ sport: "handball" });
  app.tap(18, 18);
  app.selectMenu("Penalties");
  app.selectMenu("Penalty 1  2:00");
  app.tap(130, 155);
  app.tap(130, 100);
  app.tap(85, 155);
  app.selectMenu("Penalty 1  2:05");
  app.tap(45, 155);
  assert.ok(app.menuLabels().includes("Penalty 1  Off"));
});

test("clock sleeps when idle and wakes for hidden alarms without losing time", () => {
  assert.equal(watch({ sport: "volleyball" }).nextTick(), undefined);
  const app = watch({ sport: "handball" });
  assert.equal(app.nextTick(), undefined);
  app.press();
  assert.equal(app.nextTick(), 1);
  app.swipe(-1);
  assert.equal(app.nextTick(), 1800);
  app.at(1800);
  assert.equal(app.vibrationCount(), 1);
  assert.equal(app.nextTick(), undefined);
  app.swipe(1);
  assert.ok(app.text().includes("Next half"));
});

test("fractional penalty deadlines run independently and pause with the clock", () => {
  const app = watch({ sport: "handball" });
  app.press();
  app.at(0.2);
  app.press(2);
  app.at(1);
  assert.ok(Math.abs(app.nextTick() - 1.2) < 0.002);
  app.at(1.21);
  assert.ok(app.text().includes("01:59"));
  app.press();
  assert.equal(app.nextTick(), undefined);
  app.at(10);
  app.press();
  app.swipe(-1);
  app.at(129);
  assert.equal(app.vibrationCount(), 1);
  assert.ok(app.nextTick() > 1800);
});

test("stoppage time catches up after the scoreboard sleeps past regulation", () => {
  const app = watch({ sport: "football" });
  app.press();
  app.swipe(-1);
  app.at(2700);
  assert.equal(app.vibrationCount(), 1);
  assert.equal(app.nextTick(), undefined);
  app.at(2750);
  app.swipe(1);
  assert.deepEqual(app.text(), ["45:50"]);
  assert.equal(app.nextTick(), 2751);
});

test("period alarms still stop play in settings", () => {
  const app = watch({ sport: "handball" });
  app.press();
  app.tap(18, 18);
  assert.equal(app.nextTick(), 1800);
  app.at(1800);
  assert.equal(app.vibrationCount(), 1);
  app.closeMenu();
  assert.ok(app.text().includes("Next half"));
  assert.equal(app.nextTick(), undefined);
});

test("all sports score one per tap even with legacy point settings", () => {
  for (const sport of Object.keys(profilesModule.profiles)) {
    const app = watch({ sport, points: [3, 5, 1] });
    if (sport !== "volleyball") app.swipe(-1);
    app.tap(44, 60);
    app.tap(132, 60);
    app.tap(44, sport === "volleyball" ? 114 : 150);
    assert.deepEqual(app.text().slice(-4), ["HOME", "0", "AWAY", "1"]);
  }
});

test("watch color selections survive sport changes", () => {
  const settings = { sport: "handball" };
  const app = watch(settings);
  app.tap(18, 18);
  app.selectMenu("Team colors");
  app.changeValue("Home", 2);
  app.changeValue("Away", 3);
  app.closeMenu();
  app.selectMenu("Sport");
  app.selectMenu("Basketball");
  app.selectMenu("Team colors");
  assert.equal(app.menuValue("Home"), 2);
  assert.equal(app.menuValue("Away"), 3);
});

test("seven penalties move the clock up and all timer rows remain touchable", () => {
  const app = watch({ sport: "custom", penalties: [
    { name: "Penalty 1", seconds: 15 }, { name: "Penalty 2", seconds: 120 }
  ] });
  const initialY = app.positions()[0][1];
  for (let i = 0; i < 7; i++) {
    app.press(2);
    assert.deepEqual(app.text(), ["00:15", "02:00"]);
    app.tap(88, i === 0 ? 13 : 140);
  }
  assert.ok(app.positions()[0][1] < initialY);
  const [x, y] = app.positions()[5];
  assert.ok(y < 127);
  app.tap(x, y, 2);
  assert.ok(!app.text().includes("00:15"));
  assert.equal(app.text().length, 7);
  app.press(4);
  assert.equal(app.positions()[0][1], initialY);
});

test("settings and sports restore their own scroll positions", () => {
  const app = watch({ sport: "football" });
  app.tap(18, 18);
  app.scrollMenu(64);
  app.selectMenu("Sport");
  app.scrollMenu(99);
  app.closeMenu();
  assert.equal(app.menuOffset(), 64);
  app.selectMenu("Sport");
  assert.equal(app.menuOffset(), 99);
});

test("the penalty duration header backs out without applying an edit", () => {
  const app = watch({ sport: "handball" });
  app.tap(18, 18);
  app.selectMenu("Penalties");
  app.selectMenu("Penalty 1  2:00");
  assert.equal(app.icons(), 0);
  app.tap(130, 155);
  app.tap(130, 100);
  app.tap(88, 20);
  assert.ok(app.text().includes("Custom"));
  app.tap(88, 20);
  assert.ok(app.menuLabels().includes("Penalty 1  2:00"));
});
