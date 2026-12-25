const twitch = "https://www.twitch.tv/";
const pending = new Map();

function mutedByUs(info) {
  return info?.muted && info.extensionId === browser.runtime.id;
}

// Firefox retains the reason for the last mute change when the background page sleeps.
async function apply(tabId, active) {
  const tab = await browser.tabs.get(tabId);
  if (active) {
    if (tab.url?.startsWith(twitch) && tab.mutedInfo?.muted === false) {
      await browser.tabs.update(tabId, { muted: true });
    }
  } else if (mutedByUs(tab.mutedInfo)) {
    await browser.tabs.update(tabId, { muted: false });
  }
}

// Serialize changes within each tab, including navigation during a mute request.
function enqueue(tabId, active) {
  const previous = pending.get(tabId) || Promise.resolve();
  const task = previous.catch(() => {}).then(() => apply(tabId, active));
  pending.set(tabId, task);
  return task.finally(() => {
    if (pending.get(tabId) === task) pending.delete(tabId);
  });
}

browser.runtime.onMessage.addListener((message, sender) => {
  if (sender.id !== browser.runtime.id || !sender.tab || sender.frameId !== 0 ||
      !sender.url?.startsWith(twitch) || message?.type !== "video-ad" ||
      typeof message.active !== "boolean") return;
  return enqueue(sender.tab.id, message.active);
});

// A different page in the same tab should not inherit our mute.
browser.tabs.onUpdated.addListener((id, change, tab) => {
  if (change.status === "loading" && (mutedByUs(tab.mutedInfo) || pending.has(id))) {
    enqueue(id, false).catch(() => {}); // The tab may already have closed.
  }
}, { properties: ["status"] });
