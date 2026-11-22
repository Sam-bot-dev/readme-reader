# Contributing to README Reader

Thank you for contributing to **README Reader**! This project is an open-source Visual Studio Code extension built with TypeScript and esbuild.

## Development Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Sam-bot-dev/readme-reader.git
   cd readme-reader
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Build the extension**:
   ```bash
   npm run bundle
   ```

4. **Run unit tests**:
   ```bash
   npm test
   ```

## Testing Inside VS Code

- Open the project in Visual Studio Code.
- Press `F5` to open the **Extension Development Host**.
- In the new development window, open any markdown document or project README.
- Press `Cmd+Alt+R` (or `Ctrl+Alt+R`) to test the interactive reader.

## Architecture Guidelines

- **100% Native & Offline**: All rendering, speech synthesis, and code execution must run directly inside the VS Code editor client. No external web services or network calls.
- **Fast Bundling**: Production bundles are built via `esbuild.js` into `dist/extension.js`. Keep dependencies minimal to ensure instant activation.
- **Strict Typing**: All source files in `src/` must pass `npx tsc --noEmit`.

## Submitting Pull Requests

1. Create a feature branch (`git checkout -b feature/my-feature`).
2. Commit your changes using conventional commits (`feat:`, `fix:`, `docs:`, `test:`).
3. Ensure all tests pass (`npm test`).
4. Push your branch and open a Pull Request.
