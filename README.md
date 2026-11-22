# README Reader for VS Code

An interactive, distraction-free reading extension for documentation and markdown files in Visual Studio Code.

## Key Features

- **Reading View**: Clean typography with dark, light, sepia, and high-contrast themes.
- **Text-to-Speech Narration**: Listen to documentation with built-in voice narration, playback speed controls, and synchronized text highlighting.
- **One-Click Command Runner**: Detects terminal commands (npm, pip, cargo, docker, git) and lets you execute them in an integrated terminal with one click.
- **Dynamic Table of Contents**: Automatically extracts headings and provides smooth scroll navigation with active section tracking.
- **Quick Links & Badges**: Gathers external links and badges into a structured sidebar panel.
- **Live Search**: In-document search with match counts and keyboard navigation.

## How to Test Locally

1. Open this repository folder in VS Code.
2. Press `F5` to start the Extension Development Host.
3. In the new window, open any project containing a `README.md`.
4. Click the book icon in the editor toolbar or run `README Reader: Open in Interactive Reader` from the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`).

## Building the Package

To build the extension package (.vsix):
```bash
npm run bundle:prod
npx vsce package --no-dependencies
```

To install the resulting `.vsix` file:
```bash
code --install-extension readme-reader-0.1.0.vsix
```
