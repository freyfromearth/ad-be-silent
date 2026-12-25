(() => {
  // These are player UI details that Twitch may change. Ignore silent display banners.
  const markers = '[data-a-target="video-ad-countdown"], [data-a-target="video-ad-label"]';
  const gapMs = 750;
  let inBreak = false;
  let endTimer;
  let retry;

  function hasAd() {
    return Array.from(document.querySelectorAll(markers)).some(node =>
      node.checkVisibility({ visibilityProperty: true }) && node.getClientRects().length > 0
    );
  }

  // Send only transitions. A manual unmute during the break should last.
  function report(active) {
    inBreak = active;
    clearTimeout(retry);
    browser.runtime.sendMessage({ type: "video-ad", active }).catch(() => {
      if (inBreak === active) {
        retry = setTimeout(() => {
          if (hasAd() === active) browser.runtime.sendMessage({ type: "video-ad", active }).catch(() => {});
        }, 500);
      }
    });
  }

  function check() {
    if (hasAd()) {
      clearTimeout(endTimer);
      endTimer = undefined;
      if (!inBreak) report(true);
    } else if (inBreak && endTimer === undefined) {
      // Short gaps between consecutive ads should stay quiet.
      endTimer = setTimeout(() => {
        endTimer = undefined;
        if (!hasAd()) report(false);
      }, gapMs);
    }
  }

  // Avoid rescanning the entire document on every chat update.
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
  // Catch CSS-only changes and a player that was still mounting at first detection.
  setInterval(check, 1500);
  window.addEventListener("pageshow", event => {
    if (event.persisted) {
      inBreak = false;
      check();
    }
  });
  check();
})();
