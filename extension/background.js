let blockedSites = [
  'facebook.com',
  'twitter.com',
  'instagram.com',
  'youtube.com',
  'reddit.com',
  'netflix.com',
  'tiktok.com',
];

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'FOCUS_START' && typeof request.sessionId === 'string' && request.sessionId.trim()) {
    chrome.storage.local.set({ focusMode: true, sessionId: request.sessionId }, () => sendResponse({ success: true }));
    return true;
  } else if (request.type === 'FOCUS_END') {
    chrome.storage.local.set({ focusMode: false, sessionId: null }, () => sendResponse({ success: true }));
    return true;
  } else if (request.type === 'CHECK_FOCUS_MODE') {
    chrome.storage.local.get(['focusMode'], (result) => {
      sendResponse({ focusMode: result.focusMode || false });
    });
    return true;
  } else if (request.type === 'GET_BLOCKED_SITES') {
    chrome.storage.local.get(['blockedSites'], (result) => {
      sendResponse({ sites: result.blockedSites || blockedSites });
    });
    return true;
  }
});

// Block navigation to distracting sites during focus mode
chrome.webNavigation.onBeforeNavigate.addListener(
  (details) => {
    if (details.frameId !== 0) return; // Only check main frame

    chrome.storage.local.get(['focusMode', 'blockedSites'], (result) => {
      if (result.focusMode) {
        const url = new URL(details.url);
        const sites = result.blockedSites || blockedSites;
        
        const isBlocked = sites.some((site) => url.hostname === site || url.hostname.endsWith(`.${site}`));
        
        if (isBlocked) {
          chrome.tabs.update(details.tabId, {
            url: chrome.runtime.getURL('blocked.html') + '?site=' + url.hostname,
          });
        }
      }
    });
  }
);

// Initialize storage
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    focusMode: false,
    sessionId: null,
    blockedSites: blockedSites,
  });
});
