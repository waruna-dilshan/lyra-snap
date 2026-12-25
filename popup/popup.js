/**
 * LyraSnap - Popup Controller (v2.0 Adaptive + Skip Prompt)
 * Developed by Lyra Intelligence
 */
const captureBtn = document.getElementById("captureBtn");
const statusBox = document.getElementById("statusBox");
const progressFill = document.getElementById("progressFill");
const frameText = document.getElementById("frameText");
const etaText = document.getElementById("etaText");
const statusText = document.getElementById("statusText");
const slowLoadBox = document.getElementById("slowLoadBox");
const slowLoadText = document.getElementById("slowLoadText");
const skipWaitBtn = document.getElementById("skipWaitBtn");

let selectedMode = "full";
let activeTabId = null;

document.querySelectorAll(".seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedMode = btn.dataset.mode;
  });
});

skipWaitBtn.addEventListener("click", () => {
  if (activeTabId) {
    chrome.tabs.sendMessage(activeTabId, { action: "skipWait" });
  }
  slowLoadBox.classList.add("hidden");
});

captureBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;
  activeTabId = tab.id;

  captureBtn.disabled = true;
  statusBox.classList.remove("hidden");
  slowLoadBox.classList.add("hidden");
  progressFill.style.width = "4%";
  frameText.textContent = selectedMode === "visible" ? "Capturing viewport..." : "Scanning page...";
  etaText.textContent = "0%";
  statusText.textContent = "Locking layout & hiding sticky bars...";

  await chrome.storage.local.set({
    lyraSnapConfig: { mode: selectedMode }
  });

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["scripts/content.js"]
  });
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "slowLoad") {
    slowLoadText.textContent = `Some items (${msg.count}) are still loading...`;
    slowLoadBox.classList.remove("hidden");
  }

  if (msg.action === "infiniteDetected") {
    statusText.textContent = msg.message;
  }

  if (msg.action === "clearSlowLoad") {
    slowLoadBox.classList.add("hidden");
  }

  if (msg.action === "progress") {
    progressFill.style.width = `${msg.percent}%`;
    frameText.textContent = `Frame ${msg.current} / ${msg.total}`;
    etaText.textContent = `${msg.percent}%`;
    statusText.textContent = msg.etaSec > 0 ? `Stitching canvas • ~${msg.etaSec}s left` : "Finalizing PNG...";
  }

  if (msg.action === "done") {
    slowLoadBox.classList.add("hidden");
    progressFill.style.width = "100%";
    frameText.textContent = "Capture Complete";
    etaText.textContent = "100%";
    statusText.textContent = "Opening preview studio...";
    setTimeout(() => {
      captureBtn.disabled = false;
    }, 800);
  }

  if (msg.action === "error") {
    slowLoadBox.classList.add("hidden");
    frameText.textContent = "Capture Failed";
    statusText.textContent = msg.message || "Please reload the page and try again.";
    captureBtn.disabled = false;
  }
});