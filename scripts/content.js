/**
 * LyraSnap - Adaptive Full-Page Screenshot Engine (v2.0)
 * Infinite Scroll Detection + Skeleton/Image Slow-Load Prompt + !important Fixed/YouTube Sidebar Hide + Zero-Watermark Pill
 * Developed by Lyra Intelligence
 */
(async () => {
  if (window.__lyraSnapRunning) return;
  window.__lyraSnapRunning = true;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitRepaint = () =>
    new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  let skipCurrentWait = null;

  const msgListener = (msg) => {
    if (msg.action === "skipWait" && typeof skipCurrentWait === "function") {
      skipCurrentWait();
    }
  };
  chrome.runtime.onMessage.addListener(msgListener);

  const cfgData = await chrome.storage.local.get("lyraSnapConfig");
  const mode = cfgData?.lyraSnapConfig?.mode || "full";

  // Fixed/Sticky & YouTube sidebar hiding style (with !important to beat SPA/YouTube CSS)
  const hideStyle = document.createElement("style");
  hideStyle.id = "lyra-snap-hide-fixed";
  hideStyle.textContent = `
    ytd-mini-guide-renderer,
    ytd-guide-renderer,
    tp-yt-app-drawer#guide,
    #guide,
    #guide-content,
    #guide-wrapper,
    #masthead-container,
    ytd-masthead,
    [data-lyra-fixed="true"] {
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
  `;

  // In-Page Glassmorphism Floating Pill (No opacity transition so it hides instantly)
  const pill = document.createElement("div");
  pill.id = "lyra-snap-floating-pill";
  pill.style.cssText = `
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2147483647;
    background: rgba(12, 12, 15, 0.94);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    color: #f4f4f5;
    border: 1px solid rgba(225, 29, 72, 0.5);
    box-shadow: 0 10px 34px rgba(0, 0, 0, 0.65);
    border-radius: 999px;
    padding: 9px 16px;
    font: 500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    display: flex;
    align-items: center;
    gap: 10px;
    max-width: 90vw;
  `;
  pill.innerHTML = `
    <span style="width:8px;height:8px;border-radius:50%;background:#e11d48;box-shadow:0 0 8px #e11d48;flex-shrink:0;"></span>
    <span id="lyra-pill-text">LyraSnap • Initializing...</span>
    <button id="lyra-skip-btn" style="
      display: none;
      margin-left: 6px;
      border: 1px solid #fb7185;
      background: #e11d48;
      color: #ffffff;
      font: 600 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      white-space: nowrap;
    ">Capture Now</button>
  `;
  document.documentElement.appendChild(pill);

  const pillText = pill.querySelector("#lyra-pill-text");
  const pillSkipBtn = pill.querySelector("#lyra-skip-btn");

  pillSkipBtn.addEventListener("click", () => {
    if (typeof skipCurrentWait === "function") skipCurrentWait();
  });

  function updatePill(text, showSkip = false) {
    if (pillText) pillText.textContent = text;
    if (pillSkipBtn) pillSkipBtn.style.display = showSkip ? "inline-block" : "none";
  }

  // Detect known infinite-scroll platforms
  function isKnownInfiniteSite() {
    const host = window.location.hostname.toLowerCase();
    return /(youtube\.com|facebook\.com|instagram\.com|x\.com|twitter\.com|reddit\.com|tiktok\.com|pinterest\.com|linkedin\.com)/.test(
      host
    );
  }

  // Check if current viewport has loading images OR skeleton/spinner loaders
  function getLoadingItemsCount() {
    const pendingImgs = Array.from(document.images).filter((img) => {
      const rect = img.getBoundingClientRect();
      const inView = rect.bottom > 0 && rect.top < window.innerHeight;
      return inView && !img.complete && img.src;
    });

    const loaderSelectors = [
      "tp-yt-paper-spinner[active]",
      "ytd-continuation-item-renderer",
      "[role='progressbar']",
      "[aria-busy='true']",
      ".skeleton",
      ".shimmer"
    ];
    const visibleLoaders = Array.from(
      document.querySelectorAll(loaderSelectors.join(","))
    ).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    });

    return { pendingImgs, loadingCount: pendingImgs.length + visibleLoaders.length };
  }

  // Adaptive Smart Wait + Slow-Load User Prompt
  async function waitForFrameReady(promptAfterMs = 800, maxWaitMs = 3500) {
    await waitRepaint();
    await sleep(150);

    const { pendingImgs, loadingCount } = getLoadingItemsCount();
    if (loadingCount === 0) return;

    await new Promise((resolve) => {
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        clearTimeout(promptTimer);
        clearTimeout(maxTimer);
        skipCurrentWait = null;
        chrome.runtime.sendMessage({ action: "clearSlowLoad" });
        updatePill("LyraSnap • Capturing...", false);
        resolve();
      };

      skipCurrentWait = done;

      if (pendingImgs.length > 0) {
        let remaining = pendingImgs.length;
        const onImgSettled = () => {
          remaining -= 1;
          if (remaining <= 0 && getLoadingItemsCount().loadingCount === 0) done();
        };
        pendingImgs.forEach((img) => {
          img.addEventListener("load", onImgSettled, { once: true });
          img.addEventListener("error", onImgSettled, { once: true });
        });
      }

      const promptTimer = setTimeout(() => {
        const msg =
          pendingImgs.length > 0
            ? `Some items (${pendingImgs.length}) are still loading...`
            : "Page is still loading content...";
        updatePill(msg, true);
        chrome.runtime.sendMessage({
          action: "slowLoad",
          count: pendingImgs.length || 1
        });
      }, promptAfterMs);

      const maxTimer = setTimeout(done, maxWaitMs);
    });

    await sleep(50);
  }

  async function playShutterFlash() {
    const flash = document.createElement("div");
    flash.style.cssText = `
      position: fixed;
      inset: 0;
      background: #ffffff;
      opacity: 0.35;
      z-index: 2147483647;
      pointer-events: none;
      transition: opacity 0.35s ease;
    `;
    document.documentElement.appendChild(flash);
    await sleep(30);
    flash.style.opacity = "0";
    await sleep(360);
    flash.remove();
  }

  // Mark all fixed and sticky elements with data-lyra-fixed="true"
  function markFixedAndStickyElements() {
    const all = document.querySelectorAll("*");
    for (const el of all) {
      if (el.id === "lyra-snap-floating-pill") continue;
      const style = window.getComputedStyle(el);
      if (style.position === "fixed" || style.position === "sticky") {
        el.setAttribute("data-lyra-fixed", "true");
      }
    }
  }

  function cleanupFixedStyles() {
    hideStyle.remove();
    document.querySelectorAll("[data-lyra-fixed]").forEach((el) => {
      el.removeAttribute("data-lyra-fixed");
    });
  }

  if (mode === "full") {
    markFixedAndStickyElements();
  }

  try {
    const safeTitle = (document.title || "screenshot")
      .replace(/[^a-z0-9]/gi, "_")
      .slice(0, 30);

    if (mode === "visible") {
      pill.style.display = "none";
      await waitRepaint();
      await sleep(60);

      const response = await chrome.runtime.sendMessage({ action: "captureVisibleTab" });
      if (!response || response.error) throw new Error(response?.error || "Capture failed");
      pill.remove();
      await playShutterFlash();
      await chrome.storage.local.set({
        lyraSnapPreview: {
          dataUrl: response.dataUrl,
          title: safeTitle,
          timestamp: new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19),
          author: "Lyra Intelligence"
        }
      });
      chrome.runtime.sendMessage({ action: "openPreview" });
      chrome.runtime.sendMessage({ action: "done" });
      return;
    }

    const originalScrollX = window.scrollX;
    const originalScrollY = window.scrollY;
    const originalOverflow = document.documentElement.style.overflow;
    const originalScrollBehavior = document.documentElement.style.scrollBehavior;

    document.documentElement.style.scrollBehavior = "auto";
    document.documentElement.style.overflow = "hidden";

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    await sleep(250);

    const totalWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    const totalHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    const viewportHeight = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;

    // Notify user if this is an infinite-scroll page
    let infiniteNotified = false;
    if (isKnownInfiniteSite()) {
      infiniteNotified = true;
      updatePill(
        "Infinite scroll detected — capturing currently loaded content only.",
        false
      );
      chrome.runtime.sendMessage({
        action: "infiniteDetected",
        message: "Infinite scroll page detected. Capturing only the currently loaded content."
      });
      await sleep(1600);
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(totalWidth * dpr);
    canvas.height = Math.round(totalHeight * dpr);

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const bgColor = window.getComputedStyle(document.body).backgroundColor;
    const htmlBg = window.getComputedStyle(document.documentElement).backgroundColor;
    ctx.fillStyle =
      bgColor && bgColor !== "rgba(0, 0, 0, 0)"
        ? bgColor
        : htmlBg && htmlBg !== "rgba(0, 0, 0, 0)"
        ? htmlBg
        : "#0d1117";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const step = Math.max(100, viewportHeight - 2);
    const yPositions = [];
    for (let y = 0; y < totalHeight; y += step) yPositions.push(y);

    const totalFrames = yPositions.length;
    const startTime = performance.now();

    for (let i = 0; i < totalFrames; i++) {
      const y = yPositions[i];
      window.scrollTo({ top: y, left: 0, behavior: "instant" });

      // Detect dynamic infinite growth on unknown sites
      const currentHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      );
      if (!infiniteNotified && currentHeight > totalHeight + 300) {
        infiniteNotified = true;
        chrome.runtime.sendMessage({
          action: "infiniteDetected",
          message: "Infinite scroll page detected. Capturing only the currently loaded content."
        });
      }

      // Inject !important hide style starting from the 2nd frame
      if (i === 1) {
        document.head.appendChild(hideStyle);
      }

      updatePill(`LyraSnap • Capturing ${i + 1}/${totalFrames}`, false);
      await waitForFrameReady(800, 3500);

      // Hide pill instantly & wait for compositor repaint before capture
      pill.style.display = "none";
      await waitRepaint();
      await sleep(60);

      const response = await chrome.runtime.sendMessage({ action: "captureVisibleTab" });
      pill.style.display = "flex";

      if (!response || response.error) throw new Error(response?.error || "Capture failed");

      const img = new Image();
      img.src = response.dataUrl;
      await new Promise((resolve) => (img.onload = resolve));

      ctx.drawImage(img, 0, Math.round(window.scrollY * dpr));

      const current = i + 1;
      const percent = Math.round((current / totalFrames) * 100);
      const elapsedSec = (performance.now() - startTime) / 1000;
      const etaSec = Math.max(0, Math.round((elapsedSec / current) * (totalFrames - current)));

      chrome.runtime.sendMessage({ action: "progress", current, total: totalFrames, percent, etaSec });
    }

    cleanupFixedStyles();
    document.documentElement.style.overflow = originalOverflow;
    document.documentElement.style.scrollBehavior = originalScrollBehavior;
    window.scrollTo(originalScrollX, originalScrollY);
    pill.remove();

    await playShutterFlash();

    const dataUrl = canvas.toDataURL("image/png");
    await chrome.storage.local.set({
      lyraSnapPreview: {
        dataUrl,
        title: safeTitle,
        timestamp: new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19),
        author: "Lyra Intelligence"
      }
    });

    chrome.runtime.sendMessage({ action: "openPreview" });
    chrome.runtime.sendMessage({ action: "done" });
  } catch (err) {
    cleanupFixedStyles();
    pill.remove();
    chrome.runtime.sendMessage({ action: "error", message: err.message });
  } finally {
    cleanupFixedStyles();
    chrome.runtime.onMessage.removeListener(msgListener);
    window.__lyraSnapRunning = false;
  }
})();