<div align="center">

<img src="Theme/Icon/rynoos_logo.svg" alt="RynoOS" width="96" height="96">

# RynoOS

**A desktop operating system that runs in your browser · 27.1**

Pure HTML + CSS + JavaScript. No backend required. All your data stays in your own browser.

[**Live Demo**](https://rynoos.pages.dev/27.1/) · [中文 README](README.md) · [License: GPLv3](LICENSE)

</div>

---

> **About this repository**: This repository holds the complete source of RynoOS 27.1 (the official website edition) for download, study, and further development.
> To try or install the finished system, go to [Releases](../../releases) and use the "Download source code (.zip)" button on the release page. We do not upload `.zip` archives directly into the repository.

## What is RynoOS?

RynoOS is a simulated desktop OS built with web technologies: first-run setup (OOBE), lock screen and login, taskbar, Start menu, multiple windows, snap layouts, a virtual file system, Settings, notification center, control center, widgets, and a built-in AI assistant named **Daola**.

It is a fork and continuation of [**FluentOS-On-Web**](https://github.com/YoYoPAN1115/FluentOS-On-Web), maintained by KevinAnanda.

## Quick start

No build tools needed. Serve the repository files with any static HTTP server:

```bash
# Option 1: Python
python -m http.server 8000

# Option 2: Node.js
npx serve .
```

Then open `http://localhost:8000/`. On first launch the OOBE wizard runs; the default PIN is **1234**.

> Opening `index.html` directly via `file://` also works, but some browser features (asset preloading, camera, geolocation) may be limited. A local HTTP server is recommended.

## Features

- 🖥️ **Complete desktop experience**: OOBE, lock screen, login, multiple windows, Task View, snap layouts
- ✨ **"Ask Daola" liquid glass bar**: Win11-style taskbar search button with a WebGL2 multi-pass glass pipeline, six-dot thinking orb, adaptive answer height, and an editable question bar
- 🤖 **Daola AI (local-first)**: An offline conversational engine that remembers topics and nicknames and handles follow-up questions; when the local dictionary has no answer it says so honestly, and developers can add entries in `Daola/Ai.txt`
- 🧠 **Transparent local memory**: Memory consent is asked explicitly during OOBE; saving shows "Saving memory → Memory saved" pinned at the top of the answer, manageable in the "Daola Memory Manager" app; illegal content and identity impersonation are always rejected
- 🔑 **Optional self-provided API**: You may configure your own OpenAI-compatible endpoint on your device. RynoOS provides no model endpoint, ships no API key, and never stores keys in the cloud. The system prompt includes the memory command, refusal of illegal content, and anti-impersonation rules
- 📁 **Files & office suite**: Virtual file system plus document / spreadsheet / presentation viewing and editing
- ⚙️ **System settings**: Accounts, personalization, apps, languages, privacy, Daola AI, Developer Center
- 🌐 **Six languages**: Simplified Chinese, English, ภาษาไทย (Thai), 日本語 (Japanese), 繁體中文 (Traditional Chinese), Bahasa Melayu
- 🎨 **Fluent / Win11 design language**: Mica, acrylic, rounded motion, dark mode
- 📱 **PWA friendly**: Installable to the desktop

## Repository layout

| Path | Description |
|---|---|
| `index.html` | System entry page and OOBE markup |
| `css/` | System, app, glass bar, and memory manager styles |
| `js/core/` | State, storage, i18n, Daola glass / memory / local chat core modules |
| `js/ui/` | Desktop, window manager, taskbar, OOBE, glass bar UI modules |
| `js/apps/` | Built-in apps: Files, Browser, Settings, Daola AI, and more |
| `Daola/Ai.txt` | Daola offline dictionary (add your own Q&A here) |
| `Theme/` | Wallpapers, icons, and preload assets |
| `docs/` | Project documentation |

## Privacy & compliance

- RynoOS is a purely static site: it collects no personal data and has no commercial charge. All system data is saved locally in your browser (localStorage / IndexedDB).
- The official project does not provide an LLM API, does not preconfigure API keys, and never saves keys in the cloud. If you configure an API, requests go directly from your browser to your own endpoint.
- The Bilibili Toy edition is a separate branch that follows platform compliance rules (no external navigation, no external iframes, no external service requests, strict CSP), so its source differs from this website edition.

See the [Trademark Notice](https://rynoos.pages.dev/trademark.html) and [About & Privacy](https://rynoos.pages.dev/about.html#privacy).

## License

This project is a derivative work and **keeps the license notice from the original NyouOS era** (full text in [LICENSE](LICENSE)):

- Upstream **FluentOS-On-Web**: Copyright (c) YoYoPAN1115, MIT License
- Modifications and additions in NyouOS / RynoOS: Copyright (C) KevinAnanda, GNU General Public License v3 (or any later version)

From this fork onward, the whole project is distributed under GPLv3 while preserving the original copyright notice required by the MIT License. If you distribute modified versions or deploy a public site, you must do so under GPLv3 and retain both the upstream and project copyright notices.

## Third-party trademarks

Names and icons such as WeChat, Alipay, Taobao, JD, Douyin, Bilibili, and QQ Music in the App Shop are used only to identify third-party app sources. Their trademarks and graphics belong to their respective owners. RynoOS has no affiliation with or endorsement from these companies. "Fluent Design" is a Microsoft design language; this project is not affiliated with Microsoft.

## Contact

- Official email: <nyouos@163.com>
- GitHub: <https://github.com/Kevinananda2026/RynoOS>
- Website: <https://rynoos.pages.dev>

---

<div align="center">

© 2025-2026 **KevinAnanda** · Fork of [FluentOS-On-Web](https://github.com/YoYoPAN1115/FluentOS-On-Web) by YoYoPAN1115 · MIT / GPLv3

</div>
