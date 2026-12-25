"use strict";

const byId = id => document.getElementById(id);
const button = byId("test");
let tabId;
let busy = false;
let queuedTest = false;

function connected(ok, title) {
  byId("controls").hidden = !ok;
  byId("issue").hidden = ok;
  byId("status").dataset.live = String(ok);
  byId("status").textContent = title;
}

function render(state, info) {
  const running = state.test === "running";
  const mine = info?.muted && info.extensionId === chrome.runtime.id;
  const ready = info?.muted === false;
  connected(true, running ? "Testing" : state.active ? "Ad break" : "Monitoring");
  byId("marker").textContent = state.visible ? "Visible" : "Absent";
  byId("audio").textContent = ready ? "Unmuted" : mine ? "Muted by us" :
    info?.muted ? "Already muted" : "Unknown";
  byId("last").textContent = ({
    none: "None this page", muted: "Muted", restored: "Restored",
    unchanged: "Left unchanged", unconfirmed: "Unconfirmed", unavailable: "Unavailable"
  })[state.last] || "Unknown";
  button.disabled = running || state.active || !ready;
  button.textContent = running ? "Testing tab audio…" : "Run 5-second mute test";
  const result = byId("result");
  let message = "Start with audible video. This tests tab audio without requesting an ad.";
  let tone = "";
  if (running) {
    message = "The test finishes even if you close this panel. Sound should return in about six seconds.";
  } else if (state.active) {
    message = "Twitch showed an ad indicator. You can run a test between breaks.";
  } else if (state.test === "unconfirmed" || mine) {
    tone = "warn";
    message = "Couldn’t confirm both audio changes. Check the tab’s mute setting before trying again.";
  } else if (!ready) {
    message = "Unmute this tab before testing. Existing mutes are left alone.";
  } else if (state.test === "passed") {
    tone = "good";
    message = "Test passed. Microsoft Edge confirmed both mute and restore. Live ad detection is a separate check.";
  } else if (state.test === "interrupted") {
    message = "Test interrupted. Try again while the stream is playing normally.";
  }
  result.dataset.tone = tone;
  result.textContent = message;
}

async function update(type = "status") {
  if (busy) {
    if (type === "test") queuedTest = true;
    return;
  }
  busy = true;
  try {
    if (tabId === undefined) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.url?.startsWith("https://www.twitch.tv/")) {
        connected(false, "Inactive");
        byId("issue").textContent = "Open a stream on www.twitch.tv in a regular tab and allow site access for Ad Be Silent.";
        return;
      }
      tabId = tab.id;
    }
    if (type === "test" && (await chrome.tabs.get(tabId)).mutedInfo?.muted !== false) type = "status";
    const state = await chrome.tabs.sendMessage(tabId, { type }, { frameId: 0 });
    if (!state) throw new Error("Missing watcher");
    const tab = await chrome.tabs.get(tabId);
    render(state, tab.mutedInfo);
  } catch {
    connected(false, "Disconnected");
    byId("issue").textContent = "Refresh this Twitch tab once after installation. If the panel still can’t connect, check the extension’s site access.";
  } finally {
    busy = false;
    if (queuedTest) {
      queuedTest = false;
      update("test");
    }
  }
}

button.addEventListener("click", () => update("test"));
update();
setInterval(() => update(), 500);
