// The whole service worker. The clock lives entirely in the panel document, so
// there is nothing to keep alive here — no timers, no state, no storage.
//
// Without this file the toolbar icon would do nothing: an action with no popup
// and no behaviour is inert. openPanelOnActionClick is what turns the click into
// "toggle the side panel".
//
// It runs on every worker wake rather than only inside onInstalled, because the
// MV3 worker is torn down and restarted freely and the behaviour has to hold
// after a browser restart as much as after a fresh install.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {
  // Older build than minimum_chrome_version claims, or the API is unavailable;
  // the panel is still reachable from the extensions menu.
});
