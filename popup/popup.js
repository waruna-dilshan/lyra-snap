const captureBtn = document.getElementById("captureBtn");
const statusBox = document.getElementById("statusBox");
const progressFill = document.getElementById("progressFill");
const statusText = document.getElementById("statusText");

captureBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  captureBtn.disabled = true;
  statusBox.classList.remove("hidden");
  statusText.textContent = "Starting...";

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["scripts/content.js"]
  });
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "progress") {
    progressFill.style.width = `${msg.percent}%`;
    statusText.textContent = `Capturing... ${msg.percent}%`;
  } else if (msg.action === "done") {
    statusText.textContent = "Done! Downloaded.";
    captureBtn.disabled = false;
  } else if (msg.action === "error") {
    statusText.textContent = `Error: ${msg.message}`;
    captureBtn.disabled = false;
  }
});