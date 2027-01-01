# ✨ Roxy — README Reader

<!-- Banner reserved for future update:
<p align="center">
  <img src="assets/banner.png" alt="Roxy — README Reader Banner" width="100%" style="border-radius: 12px; margin-bottom: 16px;" />
</p>
-->

<p align="center">
  <img src="assets/icon.png" alt="Roxy Mascot" width="100" style="border-radius: 20px;" />
</p>

<p align="center">
  <em>Your cute, interactive documentation companion for Visual Studio Code.</em>
</p>

> **100% Native & Offline**: Runs entirely inside your VS Code window as a native editor panel. No external websites, no browser windows, and no web servers required.

**Roxy** transforms markdown documentation into an interactive, distraction-free reading experience right inside Visual Studio Code. With Roxy by your side, you get custom typography themes, an interactive outline, an audio narration player, and a one-click terminal code runner.

---

## ⚡ Features

- **📖 Native Reading Experience**: Opens directly beside your code in a dedicated VS Code tab.
- **🎨 5 Color Themes**: Auto (adapts to VS Code), GitHub Dark, GitHub Light, Sepia Warm, and AMOLED Black.
- **🎙️ Built-in Audio Reader (TTS)**: Listens to documentation aloud with real-time sentence tracking, speed controls (0.8x - 2.0x), and voice selection.
- **▶ One-Click Terminal Runner**: Detects runnable terminal commands (`npm`, `yarn`, `pnpm`, `pip`, `cargo`, `docker`, `git`, `brew`) and runs them directly in your integrated VS Code terminal.
- **📑 Auto Outline & Scroll-Spy**: Dynamic Table of Contents sidebar that highlights your reading position as you scroll.
- **🔍 In-Doc Live Search**: Fast keyword search with match counter and navigation.
- **📊 Document Analytics**: Overview of estimated reading time, word count, character count, and code block totals.
- **💾 Offline HTML & PDF Export**: Export clean, standalone HTML files or print to PDF with a print-optimized stylesheet.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Cmd + Alt + R` / `Ctrl + Alt + R` | Open current Markdown document in README Reader |
| `J` | Jump to next heading |
| `K` | Jump to previous heading |
| `Space` | Toggle audio narration (Play / Pause) |
| `/` | Focus search bar |
| `T` | Toggle outline sidebar |
| `?` | Show keyboard shortcuts cheat sheet |
| `Esc` | Clear search or close open overlays |

---

## 🛠️ Available Commands

Access these from the VS Code Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`):

- `Roxy: Open in Interactive Reader`
- `Roxy: Read Aloud (Text-to-Speech)`
- `Roxy: Quick Jump to Section`
- `Roxy: Switch Workspace Markdown Document`
- `Roxy: Export Clean Offline HTML`
- `Roxy: Refresh View`

---

## 🧪 Testing Locally

To test in Extension Development mode:
1. Open this repository in VS Code.
2. Press `F5` (or run `npm run bundle` then start debugging).
3. In the new development host window, open any project with a `README.md`.
4. Press `Cmd+Alt+R` or click the book icon (`📖`) in the editor tab bar.

---

## 📦 Building and Publishing

1. **Build production bundle and package**:
   ```bash
   npm run bundle:prod
   yes | npx vsce package --no-dependencies
   ```

2. **Install the `.vsix` into your local VS Code**:
   ```bash
   code --install-extension roxy-readme-reader-0.1.0.vsix
   ```

3. **Publishing to Marketplace**:
   Once ready to publish publicly, generate a Personal Access Token on [marketplace.visualstudio.com](https://marketplace.visualstudio.com) and run:
   ```bash
   npx vsce publish
   ```
