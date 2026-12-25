/**
 * LyraSnap - Preview, Crop & Multi-Format Export Engine
 * Developed by Lyra Intelligence
 */
const previewImg = document.getElementById("previewImg");
const cropOverlay = document.getElementById("cropOverlay");
const cropBox = document.getElementById("cropBox");
const cropDims = document.getElementById("cropDims");

const cropToggleBtn = document.getElementById("cropToggleBtn");
const applyCropBtn = document.getElementById("applyCropBtn");
const cancelCropBtn = document.getElementById("cancelCropBtn");
const resetImgBtn = document.getElementById("resetImgBtn");

const brandStampToggle = document.getElementById("brandStampToggle");
const previewBrandFooter = document.getElementById("previewBrandFooter");
const footerMeta = document.getElementById("footerMeta");
const fileInfo = document.getElementById("fileInfo");

const copyBtn = document.getElementById("copyBtn");
const downloadPngBtn = document.getElementById("downloadPng");
const downloadJpgBtn = document.getElementById("downloadJpg");
const downloadPdfBtn = document.getElementById("downloadPdf");
const toast = document.getElementById("toast");

let currentData = null;
let originalDataUrl = null;
let activeDataUrl = null;

// Crop selection state
let isDragging = false;
let startX = 0;
let startY = 0;
let selection = null;

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2000);
}

chrome.storage.local.get("lyraSnapPreview", (result) => {
  if (!result.lyraSnapPreview) return;
  currentData = result.lyraSnapPreview;
  originalDataUrl = currentData.dataUrl;
  activeDataUrl = currentData.dataUrl;
  previewImg.src = activeDataUrl;
  document.title = `LyraSnap - ${currentData.title} | Lyra Intelligence`;
  footerMeta.textContent = `${currentData.title} • ${currentData.timestamp}`;
  fileInfo.textContent = `${currentData.title} • Right-click image to copy`;
});

// Brand Footer Toggle
brandStampToggle.addEventListener("change", () => {
  previewBrandFooter.classList.toggle("hidden", !brandStampToggle.checked);
});

// --- Crop Mode Controls ---
function enterCropMode() {
  selection = null;
  cropBox.classList.add("hidden");
  cropOverlay.classList.remove("hidden");
  cropToggleBtn.classList.add("hidden");
  applyCropBtn.classList.remove("hidden");
  cancelCropBtn.classList.remove("hidden");
}

function exitCropMode() {
  isDragging = false;
  selection = null;
  cropOverlay.classList.add("hidden");
  cropBox.classList.add("hidden");
  cropToggleBtn.classList.remove("hidden");
  applyCropBtn.classList.add("hidden");
  cancelCropBtn.classList.add("hidden");
}

cropToggleBtn.addEventListener("click", enterCropMode);
cancelCropBtn.addEventListener("click", exitCropMode);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !cropOverlay.classList.contains("hidden")) {
    exitCropMode();
  }
});

// Mouse Drag Selection on Image
cropOverlay.addEventListener("mousedown", (e) => {
  const rect = cropOverlay.getBoundingClientRect();
  startX = e.clientX - rect.left;
  startY = e.clientY - rect.top;
  isDragging = true;

  selection = { x: startX, y: startY, w: 0, h: 0 };
  cropBox.style.left = `${startX}px`;
  cropBox.style.top = `${startY}px`;
  cropBox.style.width = "0px";
  cropBox.style.height = "0px";
  cropBox.classList.remove("hidden");
});

cropOverlay.addEventListener("mousemove", (e) => {
  if (!isDragging) return;
  const rect = cropOverlay.getBoundingClientRect();
  const currX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
  const currY = Math.max(0, Math.min(e.clientY - rect.top, rect.height));

  const x = Math.min(startX, currX);
  const y = Math.min(startY, currY);
  const w = Math.abs(currX - startX);
  const h = Math.abs(currY - startY);

  selection = { x, y, w, h };
  cropBox.style.left = `${x}px`;
  cropBox.style.top = `${y}px`;
  cropBox.style.width = `${w}px`;
  cropBox.style.height = `${h}px`;

  // Real pixel dimensions calculation
  const scaleX = previewImg.naturalWidth / previewImg.clientWidth;
  const scaleY = previewImg.naturalHeight / previewImg.clientHeight;
  cropDims.textContent = `${Math.round(w * scaleX)} × ${Math.round(h * scaleY)} px`;
});

window.addEventListener("mouseup", () => {
  isDragging = false;
});

applyCropBtn.addEventListener("click", () => {
  if (!selection || selection.w < 10 || selection.h < 10) {
    exitCropMode();
    return;
  }

  const scaleX = previewImg.naturalWidth / previewImg.clientWidth;
  const scaleY = previewImg.naturalHeight / previewImg.clientHeight;

  const sx = Math.round(selection.x * scaleX);
  const sy = Math.round(selection.y * scaleY);
  const sw = Math.round(selection.w * scaleX);
  const sh = Math.round(selection.h * scaleY);

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    activeDataUrl = canvas.toDataURL("image/png");
    previewImg.src = activeDataUrl;
    resetImgBtn.classList.remove("hidden");
    exitCropMode();
    showToast(`Cropped (${sw}×${sh} px)`);
  };
  img.src = activeDataUrl;
});

resetImgBtn.addEventListener("click", () => {
  if (!originalDataUrl) return;
  activeDataUrl = originalDataUrl;
  previewImg.src = activeDataUrl;
  resetImgBtn.classList.add("hidden");
  showToast("Reset to full screenshot");
});

// --- Export Helpers ---
function buildExportCanvas(format = "png") {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const addStamp = brandStampToggle.checked;
      const footerHeight = addStamp ? 48 : 0;

      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height + footerHeight;
      const ctx = canvas.getContext("2d");

      if (format === "jpg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.drawImage(img, 0, 0);

      if (addStamp) {
        ctx.fillStyle = "#0a0a0a";
        ctx.fillRect(0, img.height, canvas.width, footerHeight);

        ctx.fillStyle = "#262626";
        ctx.fillRect(0, img.height, canvas.width, 1);

        ctx.fillStyle = "#d4d4d8";
        ctx.font = "500 16px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
        ctx.textBaseline = "middle";
        const midY = img.height + footerHeight / 2;

        ctx.textAlign = "left";
        ctx.fillText("Captured by LyraSnap", 24, midY);

        ctx.textAlign = "center";
        ctx.fillStyle = "#71717a";
        ctx.fillText(`${currentData.title} • ${currentData.timestamp}`, canvas.width / 2, midY);

        ctx.textAlign = "right";
        ctx.fillStyle = "#f5f5f7";
        ctx.fillText("Developed by Lyra Intelligence", canvas.width - 24, midY);
      }

      const mime = format === "jpg" ? "image/jpeg" : "image/png";
      const quality = format === "jpg" ? 0.98 : 1.0;
      resolve(canvas.toDataURL(mime, quality));
    };
    img.src = activeDataUrl;
  });
}

// Pure JS Exact-Size Single-Page PDF Generator (Zero Dependencies)
function buildExactSizePdf(jpegDataUrl, widthPx, heightPx) {
  const base64 = jpegDataUrl.split(",")[1];
  const binary = atob(base64);
  const imgBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    imgBytes[i] = binary.charCodeAt(i);
  }

  // Convert pixels to PDF points (72 dpi standard: 1px ≈ 0.75pt)
  const ptW = +(widthPx * 0.75).toFixed(2);
  const ptH = +(heightPx * 0.75).toFixed(2);

  const enc = new TextEncoder();
  const parts = [];
  const offsets = [0];
  let byteLen = 0;

  const pushStr = (s) => {
    const b = enc.encode(s);
    parts.push(b);
    byteLen += b.length;
  };
  const pushBytes = (b) => {
    parts.push(b);
    byteLen += b.length;
  };
  const startObj = (n) => {
    offsets[n] = byteLen;
    pushStr(`${n} 0 obj\n`);
  };

  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  // 1: Catalog
  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2: Pages
  startObj(2);
  pushStr("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  // 3: Page (exact screenshot width & height)
  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (JPEG)
  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
  );
  pushBytes(imgBytes);
  pushStr("\nendstream\nendobj\n");

  // 5: Content stream (draw image full-bleed on page)
  const content = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im0 Do\nQ\n`;
  startObj(5);
  pushStr(`<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

  // XRef table
  const xrefOffset = byteLen;
  pushStr("xref\n0 6\n0000000000 65535 f \n");
  for (let i = 1; i <= 5; i++) {
    pushStr(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
  }

  pushStr(
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  return new Blob(parts, { type: "application/pdf" });
}

function triggerDownload(url, ext) {
  if (!currentData) return;
  const link = document.createElement("a");
  link.href = url;
  link.download = `LyraSnap_by_LyraIntelligence_${currentData.title}_${currentData.timestamp}.${ext}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// One-Click Copy to Clipboard
copyBtn.addEventListener("click", async () => {
  if (!activeDataUrl) return;
  try {
    const dataUrl = await buildExportCanvas("png");
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": blob })
    ]);
    showToast("Copied to clipboard!");
  } catch {
    showToast("Use Right-Click → Copy Image");
  }
});

downloadPngBtn.addEventListener("click", async () => {
  if (!currentData) return;
  const url = await buildExportCanvas("png");
  triggerDownload(url, "png");
});

downloadJpgBtn.addEventListener("click", async () => {
  if (!currentData) return;
  const url = await buildExportCanvas("jpg");
  triggerDownload(url, "jpg");
});

downloadPdfBtn.addEventListener("click", async () => {
  if (!currentData) return;
  try {
    const jpgUrl = await buildExportCanvas("jpg");
    const img = new Image();
    img.onload = () => {
      const pdfBlob = buildExactSizePdf(jpgUrl, img.naturalWidth, img.naturalHeight);
      const pdfUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = pdfUrl;
      link.download = `LyraSnap_by_LyraIntelligence_${currentData.title}_${currentData.timestamp}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 1000);
      showToast("Exact-size PDF downloaded!");
    };
    img.src = jpgUrl;
  } catch (err) {
    showToast("PDF export failed");
  }
});