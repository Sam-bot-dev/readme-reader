# 🚀 Guide to Publishing Roxy to the VS Code Marketplace

This guide outlines the exact, simple steps to publish **Roxy — README Reader** publicly to the Visual Studio Code Marketplace and Open VSX Registry so anyone can install it with one click.

---

## Step 1: Create Your Publisher Account (1 Minute)

1. Go to **[Visual Studio Marketplace Management Portal](https://marketplace.visualstudio.com/manage)**.
2. Sign in with your GitHub or Microsoft account (`bavesh2006kumar@gmail.com`).
3. Click **Create publisher**.
4. Set your details:
   - **Name**: `Sam-bot-dev` *(must match `"publisher": "Sam-bot-dev"` in `package.json`)*
   - **Display Name**: `Sammy`
5. Click **Create**.

---

## Step 2: Generate a Marketplace Personal Access Token (PAT)

1. Go to **[Azure DevOps Tokens](https://dev.azure.com/)** and sign in.
2. In the top-right corner, click the **User Settings** icon (gear next to profile) > **Personal access tokens**.
3. Click **+ New Token**.
4. Fill in:
   - **Name**: `Roxy VS Code Marketplace Publisher`
   - **Organization**: Select `All accessible organizations`.
   - **Expiration**: `90 days` (or preferred).
   - **Scopes**: Click **Show all scopes** at the bottom, find **Marketplace**, and check **Acquire** and **Manage**.
5. Click **Create** and copy your token string (`PAT`).

---

## Step 3: Publish to the Public Marketplace

You have two easy ways to publish:

### Method A: One-Command Terminal Publish (Instant)
In your terminal, run:
```bash
cd /Users/sammy/Documents/GitHub/readme-reader
npx @vscode/vsce publish -p <YOUR_AZURE_PAT_TOKEN>
```
*That's it! Roxy will be published to `marketplace.visualstudio.com` within 2–5 minutes.*

---

### Method B: Automated GitHub Actions (Automated on Tag)
1. In your GitHub repository: **Settings > Secrets and variables > Actions > New repository secret**.
2. Name: `VSCE_PAT`
3. Value: Paste your Azure Personal Access Token.
4. Create and push a version tag:
   ```bash
   git tag v0.1.0
   git push origin v0.1.0
   ```
5. GitHub Actions will automatically run tests, build, and publish Roxy to the marketplace!

---

## Publishing to Open VSX (Cursor, VSCodium, Gitpod)

To also publish Roxy to [Open VSX](https://open-vsx.org):
1. Sign in to [open-vsx.org](https://open-vsx.org) with your GitHub account.
2. Go to **Settings > Access Tokens** and create an Open VSX Token.
3. Run:
   ```bash
   npx ovsx publish -p <YOUR_OVSX_TOKEN>
   ```
*(Or add `OVSX_PAT` to your GitHub repository secrets and GitHub Actions will publish to both simultaneously).*
