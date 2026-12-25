"use strict";

// This function runs in the tab's isolated world. The timer belongs to the
// tab, so dismissing the popup does not cancel removal of the test element.
function probe(start) {
  if (location.origin !== "https://www.twitch.tv" || !document.body) return "wrong";
  const key = "ad-be-silent-temporary-countdown";
  if (document.getElementById(key)) return "busy";
  const markers = '[data-a-target="video-ad-countdown"], [data-a-target="video-ad-label"]';
  const visible = node => node.checkVisibility({ visibilityProperty: true }) && node.getClientRects().length > 0;
  if (Array.from(document.querySelectorAll(markers)).some(visible)) return "ad";
  if (!start) return "clear";

  const badge = document.createElement("span");
  badge.id = key;
  badge.setAttribute("data-a-target", "video-ad-countdown");
  badge.setAttribute("aria-hidden", "true");
  Object.assign(badge.style, {
    position: "fixed", left: "18px", top: "68px", zIndex: "2147483647",
    pointerEvents: "none", display: "block", background: "#211b38", color: "#ecdeff",
    border: "1px solid #baa4ff", borderRadius: "8px", padding: "8px 13px",
    font: "600 14px/1.45 system-ui, sans-serif", boxShadow: "0 2px 12px #0004"
  });
  const end = Date.now() + 5000;
  let timer;
  function remove() {
    clearInterval(timer);
    badge.remove();
    window.removeEventListener("pagehide", remove);
  }
  function tick() {
    const seconds = Math.ceil((end - Date.now()) / 1000);
    if (seconds <= 0) return remove();
    badge.textContent = "Simulated ad  ·  " + seconds + "s";
  }
  tick();
  window.addEventListener("pagehide", remove, {once:true});
  timer = setInterval(tick, 250);
  setTimeout(remove, 5000);
  document.body.appendChild(badge);
  if (!visible(badge)) {
    remove();
    return "hidden";
  }
  return "ready";
}

const owner = "ad-be-silent@local.invalid";
const get = id => document.getElementById(id);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function display(title, detail, state = "") {
  get("title").textContent = title;
  get("title").className = state;
  get("detail").textContent = detail;
  get("again").hidden = !state;
}
function warn(title, detail) { display(title, detail, "warn"); }

async function run() {
  for (const id of ["marker", "mute", "restore"]) get(id).className = "";
  display("Checking this tab…", "Keep this panel open until the test finishes.");
  const [tab] = await browser.tabs.query({active:true, currentWindow:true});
  if (!tab?.url?.startsWith("https://www.twitch.tv/")) {
    return warn("Open a Twitch stream", "Click the tester on www.twitch.tv with Ad Be Silent loaded.");
  }
  if (tab.mutedInfo?.muted !== false) {
    return warn("Start with sound on", "Unmute the Firefox tab and the player, then run the test again.");
  }
  const checkPage = async start => {
    const [frame] = await browser.scripting.executeScript({
      target: {tabId: tab.id}, func: probe, args: [start]
    });
    if (frame?.error || !frame?.result) throw new Error("Page check failed");
    return frame.result;
  };
  const status = await checkPage(true);
  if (status === "busy") return warn("Test already running", "Allow the previous countdown to finish, then try again.");
  if (status === "ad") return warn("Ad marker already visible", "Wait until the existing ad break ends before testing.");
  if (status !== "ready") return warn("Countdown unavailable", "Open a regular Twitch stream outside fullscreen and retry.");
  get("marker").className = "done";
  display("Testing the mute…", "Leave this panel open and the volume controls alone for about six seconds.");

  const start = Date.now();
  let muted = false;
  while (Date.now() - start < 4850) {
    const info = (await browser.tabs.get(tab.id)).mutedInfo;
    if (info?.muted) {
      if (info.extensionId !== owner) {
        return warn("Mute source unclear", "Firefox did not identify Ad Be Silent as the source. Check other mute controls.");
      }
      muted = true;
      get("mute").className = "done";
    } else if (muted) {
      return warn("Tab unmuted early", "Let the countdown finish without changing the tab’s sound. Then retry.");
    }
    await sleep(150);
  }
  await sleep(350);
  const after = await checkPage(false);
  if (after !== "clear") {
    return warn("Another marker is visible", "Wait until the tab is clear of ads and test again.");
  }
  if (!muted) {
    return warn("No mute detected", "Check that Ad Be Silent is loaded and can access www.twitch.tv. Refresh the stream and retry.");
  }
  display("Checking sound…", "The countdown ended. Waiting for Firefox to restore the tab’s sound.");
  for (let i = 0; i < 20; i++) {
    const info = (await browser.tabs.get(tab.id)).mutedInfo;
    if (info?.muted === false) {
      if (info.reason === "user" || (info.extensionId && info.extensionId !== owner)) {
        return warn("Another control intervened", "Run again without changing the tab’s audio.");
      }
      get("restore").className = "done";
      return display("Passed", "Ad Be Silent muted this tab and sound returned after the simulated ad.", "pass");
    }
    await sleep(150);
  }
  warn("Tab still muted", "If no real ad is playing, click the tab’s speaker icon to restore sound.");
}

function launch() {
  if (get("again").disabled) return;
  get("again").disabled = true;
  run().catch(() => warn("Test interrupted", "Check Twitch site access, refresh the stream and open this panel again."))
    .finally(() => { get("again").disabled = false; });
}
get("again").addEventListener("click", launch);
launch();
