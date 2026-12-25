/**
 * LyraSnap - Unlimited Full-Page Screenshot Engine (v2.0 Seam-Free)
 * Developed by Lyra Intelligence
 */
(async () => {
  if (window.__lyraSnapRunning) return;
  window.__lyraSnapRunning = true;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function getFixedAndStickyElements() {
    const elements = [];
    const all = document.querySelectorAll("*");
    for (const el of all) {
      const style = window.getComputedStyle(el);
      if (style.position === "fixed" || style.position === "sticky") {
        elements.push({
          el,
          originalVisibility: el.style.visibility,
          originalPosition: el.style.position
        });
      }
    }
    return elements;
  }

  const fixedElements = getFixedAndStickyElements();

  try {
    const originalScrollX = window.scrollX;
    const originalScrollY = window.scrollY;
    const originalOverflow = document.documentElement.style.overflow;
    const originalScrollBehavior = document.documentElement.style.scrollBehavior;

    // Smooth scrolling disable කරලා instant scroll කරන්න
    document.documentElement.style.scrollBehavior = "auto";
    document.documentElement.style.overflow = "hidden";

    // පිටුවේ මැද ඉඳලා start කළත් උඩටම scroll වෙලා පටන් ගන්න
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    await sleep(300);

    const totalWidth = Math.max(
      document.documentElement.scrollWidth,
      document.body.scrollWidth
    );
    const totalHeight = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight
    );
    const viewportHeight = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(totalWidth * dpr);
    canvas.height = Math.round(totalHeight * dpr);

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false; // Crisp, sharp text & borders

    // 1px gap/seam lines පේන එක නවත්වන්න page background color එක fill කරන්න
    const bgColor = window.getComputedStyle(document.body).backgroundColor;
    const htmlBg = window.getComputedStyle(document.documentElement).backgroundColor;
    ctx.fillStyle =
      bgColor && bgColor !== "rgba(0, 0, 0, 0)"
        ? bgColor
        : htmlBg && htmlBg !== "rgba(0, 0, 0, 0)"
        ? htmlBg
        : "#0d1117";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2px overlap එකක් එක්ක scroll steps හදන්න (seam lines 100% නැති වෙන්න)
    const step = Math.max(100, viewportHeight - 2);
    const yPositions = [];
    for (let y = 0; y < totalHeight; y += step) {
      yPositions.push(y);
    }

    for (let i = 0; i < yPositions.length; i++) {
      const y = yPositions[i];
      window.scrollTo({ top: y, left: 0, behavior: "instant" });

      // පළවෙනි frame එකෙන් පස්සේ fixed/sticky headers hide කරන්න
      if (i > 0) {
        for (const item of fixedElements) {
          item.el.style.visibility = "hidden";
        }
      }

      await sleep(350);

      const response = await chrome.runtime.sendMessage({
        action: "captureVisibleTab"
      });
      if (!response || response.error) {
        throw new Error(response?.error || "Capture failed");
      }

      const img = new Image();
      img.src = response.dataUrl;
      await new Promise((resolve) => (img.onload = resolve));

      const actualScrollY = window.scrollY;
      ctx.drawImage(img, 0, Math.round(actualScrollY * dpr));

      chrome.runtime.sendMessage({
        action: "progress",
        percent: Math.round(((i + 1) / yPositions.length) * 100)
      });
    }

    // ඔක්කොම කලින් තිබ්බ විදිහට restore කරන්න
    for (const item of fixedElements) {
      item.el.style.visibility = item.originalVisibility;
      item.el.style.position = item.originalPosition;
    }
    document.documentElement.style.overflow = originalOverflow;
    document.documentElement.style.scrollBehavior = originalScrollBehavior;
    window.scrollTo(originalScrollX, originalScrollY);

    // Lossless PNG එක storage එකේ save කරලා Preview tab එක open කරන්න
    const dataUrl = canvas.toDataURL("image/png");
    const safeTitle = (document.title || "screenshot")
      .replace(/[^a-z0-9]/gi, "_")
      .slice(0, 30);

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
    for (const item of fixedElements) {
      item.el.style.visibility = item.originalVisibility;
      item.el.style.position = item.originalPosition;
    }
    chrome.runtime.sendMessage({ action: "error", message: err.message });
  } finally {
    window.__lyraSnapRunning = false;
  }
})();