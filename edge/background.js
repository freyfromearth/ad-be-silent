"use strict";

const twitch = "https://www.twitch.tv/";
const pending = new Map();

// Chromium assigns an ID on installation. The tab keeps mute ownership even
// when the service worker sleeps and all of its JavaScript state is discarded.
function ours(info) {
  return info?.muted && info.extensionId === chrome.runtime.id;
}

async function apply(id, active) {
  const tab = await chrome.tabs.get(id);
  if (active) {
    if (!tab.url?.startsWith(twitch)) return "unavailable";
    if (ours(tab.mutedInfo)) return "muted";
    if (tab.mutedInfo?.muted !== false) return "unchanged";
  } else if (!ours(tab.mutedInfo)) {
    return "unchanged";
  }

  await chrome.tabs.update(id, { muted: active });
  const { mutedInfo } = await chrome.tabs.get(id);
  if (active && ours(mutedInfo)) return "muted";
  if (!active && mutedInfo?.muted === false) return "restored";
  return "unconfirmed";
}

// Keep changes in order for each tab, even on navigation during a mute.
function enqueue(id, active) {
  const previous = pending.get(id) || Promise.resolve();
  const task = previous.catch(() => {}).then(() => apply(id, active));
  pending.set(id, task);
  return task.finally(() => {
    if (pending.get(id) === task) pending.delete(id);
  });
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !Number.isInteger(sender.tab?.id) ||
      sender.frameId !== 0 || !sender.url?.startsWith(twitch) ||
      (sender.documentLifecycle && sender.documentLifecycle !== "active") ||
      message?.type !== "video-ad" || typeof message.active !== "boolean") return;

  enqueue(sender.tab.id, message.active).then(
    result => reply({ ok: true, result }),
    () => reply({ ok: false })
  );
  return true; // Keep the response channel open for the asynchronous tab update.
});

chrome.tabs.onUpdated.addListener((id, change, tab) => {
  if (change.status === "loading" && (ours(tab.mutedInfo) || pending.has(id))) {
    // At this point the tab might have left Twitch or closed.
    enqueue(id, false).catch(() => {});
  }
});
