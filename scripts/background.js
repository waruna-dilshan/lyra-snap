/**
 * LyraSnap - Background Service Worker (v2.0)
 * Developed by Lyra Intelligence
 */
chrome.commands.onCommand.addListener(async (command) => {
  if (command === "capture-full-page") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;
    await chrome.storage.local.set({
      lyraSnapConfig: { mode: "full" }
    });
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["scripts/content.js"]
    });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "captureVisibleTab") {
    chrome.tabs.captureVisibleTab(null, { format: "png" }, (dataUrl) => {
      if (chrome.runtime.lastError) {
        sendResponse({ error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ dataUrl });
      }
    });
    return true;
  }

  if (message.action === "openPreview") {
    chrome.tabs.create({ url: chrome.runtime.getURL("preview/preview.html") });
  }
});