const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const id = require("../addon/manifest.json").browser_specific_settings.gecko.id;
const source = name => readFileSync(join(__dirname, "..", "addon", name), "utf8");

function background(tab, updates) {
  let receive, navigate;
  const browser = {
    runtime: { id, onMessage: { addListener(fn) { receive = fn; } } },
    tabs: {
      onUpdated: { addListener(fn) { navigate = fn; } },
      async get() { return structuredClone(tab); },
      async update(tabId, { muted }) {
        updates.push({ tabId, muted });
        tab.mutedInfo = { muted, reason: "extension", extensionId: id };
      }
    }
  };
  runInNewContext(source("background.js"), { browser });
  return { receive, navigate };
}

function fixture() {
  const tab = { id: 8, url: "https://www.twitch.tv/example", mutedInfo: { muted: false } };
  const sender = { id, tab, frameId: 0, url: tab.url };
  const updates = [];
  let worker = background(tab, updates);
  let observer, timer;
  let nodes = [];
  let response = Promise.resolve();
  const send = (message, from = sender) => worker.receive(message, from);
  runInNewContext(source("watch.js"), {
    browser: { runtime: { sendMessage(message) { return response = send(message); } } },
    document: { querySelectorAll: selector => nodes.filter(n => n.matches(selector)) },
    window: { addEventListener() {} },
    MutationObserver: class {
      constructor(fn) { observer = fn; }
      observe() {}
    },
    setInterval() {}, // Mutations drive this simulation.
    setTimeout(fn, ms) { timer = { fn, ms }; return timer; },
    clearTimeout(handle) { if (handle === timer) timer = undefined; }
  });
  return {
    tab, updates, send, sender,
    restart() { worker = background(tab, updates); },
    navigate() { worker.navigate(tab.id, { status: "loading" }, tab); },
    async show(...targets) {
      const previous = nodes;
      nodes = targets.map(target => ({
        nodeType: 1,
        matches: selector => selector.includes('[data-a-target="' + target + '"]'),
        querySelector: () => null,
        checkVisibility: () => true,
        getClientRects: () => [{}]
      }));
      observer([{ type: "childList", addedNodes: nodes, removedNodes: previous }]);
      await response;
    },
    async finish() {
      assert.equal(timer?.ms, 750);
      const { fn } = timer;
      timer = undefined;
      fn();
      await response;
    },
    hasTimer: () => Boolean(timer)
  };
}

test("a fresh background page restores a mute after the countdown", async () => {
  const f = fixture();
  await f.show("video-ad-countdown");
  assert.deepEqual(f.updates, [{ tabId: 8, muted: true }]);
  f.restart();
  await f.show();
  assert.equal(f.tab.mutedInfo.muted, true);
  await f.finish();
  assert.deepEqual(f.updates[1], { tabId: 8, muted: false });
});

test("a short gap between ads does not toggle the audio", async () => {
  const f = fixture();
  await f.show("video-ad-label");
  await f.show();
  assert.ok(f.hasTimer());
  await f.show("video-ad-countdown");
  assert.ok(!f.hasTimer());
  await f.show();
  await f.finish();
  assert.deepEqual(f.updates.map(update => update.muted), [true, false]);
});

test("the viewer's existing mute is preserved", async () => {
  const f = fixture();
  f.tab.mutedInfo = { muted: true, reason: "user" };
  await f.show("video-ad-label");
  await f.show();
  await f.finish();
  assert.deepEqual(f.updates, []);
});

test("manual unmute and re-mute during a break take priority", async () => {
  const f = fixture();
  await f.show("video-ad-label");
  f.tab.mutedInfo = { muted: false, reason: "user" };
  await f.show("video-ad-countdown");
  assert.equal(f.tab.mutedInfo.muted, false);
  f.tab.mutedInfo = { muted: true, reason: "user" };
  await f.show();
  await f.finish();
  assert.deepEqual(f.updates, [{ tabId: 8, muted: true }]);
});

test("other page elements and messages from subframes are ignored", async () => {
  const f = fixture();
  await f.show("sda-wrapper", "chat-line");
  await f.send({ type: "video-ad", active: true }, { ...f.sender, frameId: 2 });
  await f.send({ type: "video-ad", active: true }, { ...f.sender, url: "https://example.org/" });
  assert.deepEqual(f.updates, []);
});

test("navigating away releases the extension's mute", async () => {
  const f = fixture();
  await f.show("video-ad-countdown");
  f.tab.url = undefined;
  f.navigate();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.tab.mutedInfo.muted, false);
});
