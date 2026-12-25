const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const id = "abcdefghijklmnop".repeat(2);
const countdown = "video-ad-countdown";
const label = "video-ad-label";
const flush = () => new Promise(resolve => setImmediate(resolve));

const builds = [
  { browser: "Opera GX", folder: "opera", popupName: "Opera" },
  { browser: "Chrome", folder: "chrome", minimum: "121" },
  { browser: "Microsoft Edge", folder: "edge", minimum: "121" }
];

for (const { browser, folder, popupName = browser, minimum } of builds) {
  describe(browser, () => {
    const source = name => readFileSync(join(__dirname, "..", folder, name), "utf8");

    test("limits site access to Twitch and loads the packaged MV3 entry points", () => {
      const manifest = JSON.parse(source("manifest.json"));
      assert.equal(manifest.manifest_version, 3);
      if (minimum) assert.equal(manifest.minimum_chrome_version, minimum);
      assert.equal(manifest.update_url, undefined);
      assert.deepEqual(manifest.host_permissions, ["https://www.twitch.tv/*"]);
      assert.deepEqual(manifest.permissions ?? [], []);
      assert.equal(manifest.content_scripts.length, 1);
      const [watcher] = manifest.content_scripts;
      assert.deepEqual(watcher.matches, manifest.host_permissions);
      assert.equal(watcher.all_frames ?? false, false);
      assert.deepEqual(watcher.js, ["watch.js"]);
      assert.equal(manifest.background.service_worker, "background.js");
      assert.equal(manifest.action.default_popup, "popup.html");
      assert.match(source(manifest.action.default_popup), /src="popup\.js"/);
    });

    function fixture() {
      const tabs = new Map(), updates = [];
      let receive, navigate;
      function restart() {
        const chrome = {
          runtime: { id, onMessage: { addListener(fn) { receive = fn; } } },
          tabs: {
            onUpdated: { addListener(fn, ...args) {
              assert.equal(args.length, 0, "Chromium does not accept a Firefox event filter");
              navigate = fn;
            } },
            async get(tabId) { return structuredClone(tabs.get(tabId)); },
            async update(tabId, change) {
              const tab = tabs.get(tabId);
              updates.push([tabId, structuredClone(change)]);
              tab.mutedInfo = { muted: change.muted, reason: "extension", extensionId: id };
              return structuredClone(tab);
            }
          }
        };
        runInNewContext(source("background.js"), { chrome, URL });
      }
      restart();

      function open(tabId) {
        const tab = { id: tabId, url: "https://www.twitch.tv/example", mutedInfo: { muted: false } };
        tabs.set(tabId, tab);
        const sender = { id, tab, frameId: 0, url: tab.url };
        const replies = [];
        function sendMessage(message) {
          return new Promise(resolve => {
            // Only a literal true keeps the reply channel open for asynchronous sendResponse.
            const keepOpen = receive(message, structuredClone(sender), resolve);
            if (keepOpen !== true) resolve(undefined);
          }).then(reply => {
            replies.push(reply);
            return reply;
          });
        }
        let observer, poll, node, fromPopup;
        const timers = new Set();
        runInNewContext(source("watch.js"), {
          chrome: { runtime: { id, sendMessage, onMessage: { addListener(fn) { fromPopup = fn; } } } },
          document: {
            visibilityState: "visible", hidden: false, addEventListener() {},
            querySelectorAll: selector => node?.matches(selector) ? [node] : []
          },
          window: { addEventListener() {} },
          MutationObserver: class {
            constructor(fn) { observer = fn; }
            observe() {}
          },
          setInterval(fn) { poll = fn; },
          setTimeout(fn, ms) { const timer = { fn, ms }; timers.add(timer); return timer; },
          clearTimeout(timer) { timers.delete(timer); }
        });
        async function show(target, visible = true) {
          const previous = node;
          node = target && {
            nodeType: 1, matches: selector => selector.includes('[data-a-target="' + target + '"]'),
            querySelector: () => null, checkVisibility: () => visible, getClientRects: () => [{}]
          };
          observer([{ type: "childList", addedNodes: node ? [node] : [], removedNodes: previous ? [previous] : [] }]);
          await flush();
        }
        function popup(type = "status", senderId = id) {
          let status;
          fromPopup({ type }, { id: senderId }, reply => { status = structuredClone(reply); });
          return status;
        }
        // Let pending messages settle on both sides of each simulated timer.
        async function fire(ms) {
          await flush();
          const timer = [...timers].find(t => t.ms === ms);
          assert.ok(timer, "expected a pending " + ms + " ms timer");
          timers.delete(timer);
          timer.fn();
          await flush();
        }
        async function finish() { await show(); await fire(750); }
        return {
          tab, sender, replies, show, finish, poll: () => poll(), timers, popup, fire,
          setCssVisible(value) { node.checkVisibility = () => value; }
        };
      }
      return {
        open, updates, restart,
        send(from, active = true) { return receive({ type: "video-ad", active }, from, () => {}); },
        loading(tab) { navigate(tab.id, { status: "loading" }, structuredClone(tab)); }
      };
    }

    test("mutes just the reporting tab and restores it after worker restart", async () => {
      const f = fixture(), a = f.open(3), b = f.open(12);
      await a.show(countdown);
      assert.equal(b.tab.mutedInfo.muted, false);
      await b.show(label);
      f.restart();
      await a.finish();
      assert.equal(b.tab.mutedInfo.muted, true);
      await b.finish();
      assert.deepEqual(f.updates, [
        [3, { muted: true }], [12, { muted: true }], [3, { muted: false }], [12, { muted: false }]
      ]);
      for (const page of [a, b]) assert.deepEqual(page.replies.map(r => r?.ok), [true, true]);
    });

    test("respects existing user and third-party mutes", async () => {
      const f = fixture(), a = f.open(4);
      for (const owner of [{ reason: "user" }, { reason: "extension", extensionId: "another" }]) {
        a.tab.mutedInfo = { muted: true, ...owner };
        await a.show(label);
        await a.finish();
      }
      assert.deepEqual(f.updates, []);
    });

    test("preserves manual audio changes across short gaps in one break", async () => {
      const f = fixture(), a = f.open(5);
      await a.show(label);
      a.tab.mutedInfo = { muted: false, reason: "user" };
      await a.show();
      assert.equal(a.timers.size, 1);
      await a.show(countdown);
      assert.equal(a.timers.size, 0);
      assert.equal(a.tab.mutedInfo.muted, false);
      a.tab.mutedInfo = { muted: true, reason: "user" };
      await a.finish();
      assert.deepEqual(f.updates, [[5, { muted: true }]]);
    });

    test("ignores banners, hidden indicators, invalid messages and other origins", async () => {
      const f = fixture(), a = f.open(8);
      await a.show("sda-wrapper");
      await a.show(countdown, false);
      a.poll();
      for (const override of [{ frameId: 1 }, { id: "another" }, { documentLifecycle: "prerender" },
        { url: "https://www.twitch.tv.example.org/" }]) {
        f.send({ ...a.sender, ...override });
      }
      f.send(a.sender, "true");
      await flush();
      assert.deepEqual(a.replies, []);
      assert.deepEqual(f.updates, []);
    });

    test("releases its own mute on navigation and ignores stale starts", async () => {
      const f = fixture(), a = f.open(9);
      await a.show(countdown);
      a.tab.url = undefined; // Other sites are outside the extension's host permission.
      f.loading(a.tab);
      f.send(a.sender);
      await flush();
      assert.deepEqual(f.updates, [[9, { muted: true }], [9, { muted: false }]]);
    });

    test("queues a release when navigation starts during a pending mute", async () => {
      const f = fixture(), a = f.open(3);
      const mute = a.show(countdown);
      f.loading(a.tab);
      await mute;
      assert.equal(a.tab.mutedInfo.muted, false);
      assert.deepEqual(f.updates, [[3, { muted: true }], [3, { muted: false }]]);
    });

    test("popup runs one audio check without a real marker and saves the outcome", async () => {
      const f = fixture(), a = f.open(3);
      assert.equal(a.popup("test", "another"), undefined);
      assert.equal(a.popup().test, "idle");
      assert.equal(a.popup("test").test, "running");
      a.popup("test");
      assert.equal(a.timers.size, 1);
      await a.fire(5000);
      assert.equal(a.tab.mutedInfo.muted, true);
      await a.fire(750);
      assert.deepEqual(a.popup(), { active: false, visible: false, test: "passed", last: "none" });
      assert.deepEqual(f.updates, [[3, { muted: true }], [3, { muted: false }]]);
    });

    test("popup never claims a successful check after a user override", async () => {
      const f = fixture(), a = f.open(3);
      a.popup("test");
      await flush();
      a.tab.mutedInfo = { muted: false, reason: "user" };
      await a.fire(5000);
      await a.fire(750);
      assert.equal(a.popup().test, "unconfirmed");
      assert.deepEqual(f.updates, [[3, { muted: true }]]);
    });

    test("keeps audio muted if a real marker interrupts the popup check", async () => {
      const f = fixture(), a = f.open(2);
      a.popup("test");
      await a.show(label);
      assert.equal(a.timers.size, 0);
      assert.equal(a.tab.mutedInfo.muted, true);
      assert.equal(a.popup("test").test, "interrupted");
      await a.finish();
      assert.equal(a.popup().last, "restored");
      assert.equal(a.popup().test, "interrupted");
      assert.deepEqual(f.updates, [[2, { muted: true }], [2, { muted: false }]]);
    });

    test("recognizes a CSS-only marker change during the popup release delay", async () => {
      const f = fixture(), a = f.open(2);
      await a.show(label, false);
      a.popup("test");
      await a.fire(5000);
      a.setCssVisible(true);
      await a.fire(750);
      assert.equal(a.tab.mutedInfo.muted, true);
      a.setCssVisible(false);
      a.poll();
      await a.fire(750);
      assert.equal(a.popup().test, "interrupted");
      assert.equal(a.tab.mutedInfo.muted, false);
    });

    function openPopup(page) {
      // Use the popup's own element IDs so a missing control breaks the test.
      const ui = {};
      for (const [, name] of source("popup.html").matchAll(/\bid="([^"]+)"/g)) {
        ui[name] = { dataset: {}, addEventListener(event, fn) { this[event] = fn; } };
      }
      let refresh;
      const chrome = {
        runtime: { id },
        tabs: {
          async query() { return [structuredClone(page.tab)]; },
          async get() { return structuredClone(page.tab); },
          async sendMessage(tabId, message, options) {
            assert.equal(tabId, page.tab.id);
            assert.equal(options.frameId, 0);
            return page.popup(message.type);
          }
        }
      };
      runInNewContext(source("popup.js"), {
        chrome, document: { getElementById: name => ui[name] }, setInterval(fn) { refresh = fn; }
      });
      return { ui, refresh };
    }

    test("panel keeps a click during a poll and shows the result after reopening", async () => {
      const page = fixture().open(4);
      const { ui, refresh } = openPopup(page);
      await flush();
      assert.equal(ui.controls.hidden, false);
      assert.equal(ui.test.disabled, false);
      assert.equal(ui.status.textContent, "Monitoring");
      refresh();
      ui.test.click();
      await flush();
      await refresh();
      assert.equal(ui.test.disabled, true);
      assert.equal(ui.audio.textContent, "Muted by us");
      await page.fire(5000);
      await page.fire(750);
      const reopened = openPopup(page).ui;
      await flush();
      assert.equal(reopened.audio.textContent, "Unmuted");
      assert.match(reopened.result.textContent, /^Test passed/);
      assert.ok(reopened.result.textContent.includes(`${popupName} confirmed`));
      assert.equal(reopened.last.textContent, "None this page");
    });

    test("panel explains unavailable tabs and disables the check for existing mutes", async () => {
      const page = fixture().open(9);
      page.tab.mutedInfo = { muted: true, reason: "user" };
      const { ui } = openPopup(page);
      await flush();
      assert.equal(ui.test.disabled, true);
      assert.match(ui.result.textContent, /Unmute this tab/);
      assert.equal(page.popup().test, "idle");

      const missing = openPopup({ tab: page.tab, popup() { throw new Error("No receiver"); } }).ui;
      await flush();
      assert.equal(missing.controls.hidden, true);
      assert.match(missing.issue.textContent, /Refresh/);

      const other = openPopup({ tab: { id: 5 } }).ui;
      await flush();
      assert.equal(other.controls.hidden, true);
      assert.match(other.issue.textContent, /www.twitch.tv/);
    });

    test("panel reports live marker and audio state separately from the local test", async () => {
      const page = fixture().open(7);
      const { ui, refresh } = openPopup(page);
      await flush();
      await page.show(label);
      await refresh();
      assert.equal(ui.status.textContent, "Ad break");
      assert.equal(ui.marker.textContent, "Visible");
      assert.equal(ui.audio.textContent, "Muted by us");
      assert.equal(ui.last.textContent, "Muted");
      assert.equal(ui.test.disabled, true);
      await page.finish();
      await refresh();
      assert.equal(ui.marker.textContent, "Absent");
      assert.equal(ui.audio.textContent, "Unmuted");
      assert.equal(ui.last.textContent, "Restored");
      assert.equal(ui.test.disabled, false);
      assert.doesNotMatch(ui.result.textContent, /Test passed/);
    });
  });
}
