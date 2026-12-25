# LyraSnap 📸

<div align="center">

**Fast, unlimited, privacy-first full-page screenshot Chrome extension (Manifest V3)**

*Developed by Lyra Intelligence*

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![Privacy: 100% Local](https://img.shields.io/badge/Privacy-100%25%20Local-brightgreen?style=flat-square)](#privacy)
[![No Watermarks](https://img.shields.io/badge/Watermarks-None-blue?style=flat-square)](#features)

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| **♾️ Unlimited Full-Page Capture** | Scroll-and-stitch engine with zero daily limits, no watermarks, and no sign-up required. |
| **📌 Smart Sticky/Fixed Header Handling** | Automatically hides fixed/sticky headers after the first frame so they never duplicate in the final image. |
| **✂️ Interactive Preview & Crop Tool** | Drag-to-select cropper with live pixel dimensions (`px`), reset support, and instant right-click copy. |
| **📤 Multi-Format Export** | Download as lossless **PNG**, high-quality **JPG**, **One-Click Copy**, or **Exact-Size Single-Page PDF** (zero A4 splitting). |
| **🏷️ Optional Brand Footer** | Toggleable Lyra Intelligence footer strip with page title and timestamp. |
| **🔒 100% Local & Private** | Zero external servers — all processing happens inside your browser. No tracking, no telemetry, no data leaves your machine. |

---

## 📦 Installation (Developer Mode)

1. **Clone this repository:**
   ```bash
   git clone https://github.com/waruna-dilshan/lyra-snap.git
   ```

2. **Open Chrome** and navigate to:
   ```
   chrome://extensions/
   ```

3. **Enable Developer mode** using the toggle in the top-right corner.

4. **Click "Load unpacked"** and select the `lyra-snap` folder.

5. **Pin the extension** to your toolbar for quick access. Done! 🎉

---

## 🚀 Usage

1. Navigate to any webpage you want to capture.
2. Click the **LyraSnap** icon in your Chrome toolbar.
3. Choose your capture mode and let the scroll-and-stitch engine do the rest.
4. Use the **interactive preview** to crop, reset, or copy.
5. Export as **PNG**, **JPG**, **PDF**, or copy directly to clipboard.

> 💡 **Tip:** Toggle the *Brand Footer* option in the preview panel to add/remove the Lyra Intelligence footer strip before exporting.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Extension Platform** | Chrome Extension Manifest V3 |
| **Core Logic** | Vanilla JavaScript (HTML5 Canvas, Pure JS PDF Generator) |
| **UI / Styling** | HTML5 / CSS3 (Minimal dark-mode UI) |
| **Architecture** | 100% client-side — no backend, no external dependencies |

---

## 🔐 Privacy

LyraSnap is built with privacy as a first-class principle:

- ✅ **No external servers** — all image processing runs locally in your browser.
- ✅ **No analytics or telemetry** — we don't collect usage data.
- ✅ **No account required** — install and use immediately.
- ✅ **No watermarks or limits** — capture as much as you want, freely.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Developed with ❤️ by [Lyra Intelligence](https://github.com/waruna-dilshan)**

⭐ If LyraSnap saved you time, consider giving the repo a star!

</div>

