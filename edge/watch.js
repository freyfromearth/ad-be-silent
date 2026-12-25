(() => {
  "use strict";
  const markers = '[data-a-target="video-ad-countdown"], [data-a-target="video-ad-label"]';
  let active = false;
  let visible = false;
  let endTimer, retry, testTimer;
  let sequence = 0;
  let test = "idle";
  let testMuted = false;
  let last = "none";

  function hasAd() {
    return Array.from(document.querySelectorAll(markers)).some(node =>
      node.checkVisibility({ visibilityProperty: true }) && node.getClientRects().length > 0
    );
  }

  // Only report transitions. If a viewer manually unmutes during a break,
  // subsequent countdown changes must leave that choice intact.
  function report(start) {
    active = start;
    const token = ++sequence;
    const forTest = test === "running";
    clearTimeout(retry);

    async function send(again) {
      let response;
      try {
        response = await chrome.runtime.sendMessage({ type: "video-ad", active: start });
      } catch { /* The worker might have just restarted. */ }
      if (token !== sequence) return;
      if (!response?.ok && !again) {
        retry = setTimeout(() => {
          if (token === sequence) send(true);
        }, 500);
        return;
      }

      const result = response?.result || "unconfirmed";
      if (forTest && test === "running") {
        if (start) testMuted = result === "muted";
        else test = testMuted && result === "restored" ? "passed" : "unconfirmed";
      } else {
        last = result;
      }
    }
    send(false);
  }

  function refreshMarker() {
    visible = hasAd();
    if (visible && test === "running") {
      // A real marker takes priority. Do not release our mute mid-ad or
      // attribute the end of the actual ad to the test.
      clearTimeout(testTimer);
      testTimer = undefined;
      test = "interrupted";
    }
  }

  function check() {
    refreshMarker();
    if (visible || testTimer !== undefined) {
      clearTimeout(endTimer);
      endTimer = undefined;
      if (!active) report(true);
    } else if (active && endTimer === undefined) {
      endTimer = setTimeout(() => {
        endTimer = undefined;
        refreshMarker();
        if (!visible && testTimer === undefined) report(false);
      }, 750);
    }
  }

  // The popup starts a local test with the same mute and release path.
  // Its timer lives here so closing the popup cannot strand the tab muted.
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id || !["test", "status"].includes(message?.type)) return;
    if (message.type === "test" && !active && test !== "running" && !hasAd()) {
      test = "running";
      testMuted = false;
      testTimer = setTimeout(() => {
        testTimer = undefined;
        check();
      }, 5000);
      check();
    }
    reply({ active, visible, test, last });
  });

  const observer = new MutationObserver(changes => {
    for (const change of changes) {
      if (change.type === "attributes" ||
          [...change.addedNodes, ...change.removedNodes].some(node =>
            node.nodeType === 1 && (node.matches(markers) || node.querySelector(markers)))) {
        check();
        return;
      }
    }
  });
  observer.observe(document, { subtree: true, childList: true,
    attributes: true, attributeFilter: ["data-a-target", "hidden"] });
  setInterval(check, 1500);
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    ++sequence;
    clearTimeout(testTimer);
    clearTimeout(endTimer);
    clearTimeout(retry);
    testTimer = endTimer = undefined;
    if (test === "running") test = "interrupted";
    active = false;
    check();
  });
  check();
})();
