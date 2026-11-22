import * as vscode from 'vscode';
import * as path from 'path';
import { parseMarkdown } from './markdownParser';
import { getWebviewContent } from './webviewContent';

export class ReadmeReaderPanel {
  public static currentPanel: ReadmeReaderPanel | undefined;
  public static readonly viewType = 'readmeReader';

  private readonly _panel: vscode.WebviewPanel;
  private readonly _extensionUri: vscode.Uri;
  private _currentDocUri: vscode.Uri;
  private _disposables: vscode.Disposable[] = [];
  private _docWatcherDisposable: vscode.Disposable | undefined;
  private _terminal: vscode.Terminal | undefined;

  public static createOrShow(
    extensionUri: vscode.Uri,
    documentUri: vscode.Uri,
    autoStartSpeech: boolean = false
  ) {
    const column = vscode.window.activeTextEditor
      ? vscode.ViewColumn.Beside
      : vscode.ViewColumn.One;

    // If panel already exists, show it and load doc
    if (ReadmeReaderPanel.currentPanel) {
      ReadmeReaderPanel.currentPanel._panel.reveal(column);
      ReadmeReaderPanel.currentPanel.loadDocument(documentUri, autoStartSpeech);
      return;
    }

    // Otherwise, create a new panel
    const fileName = path.basename(documentUri.fsPath);
    const panel = vscode.window.createWebviewPanel(
      ReadmeReaderPanel.viewType,
      `📖 Roxy: ${fileName}`,
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [extensionUri],
      }
    );

    ReadmeReaderPanel.currentPanel = new ReadmeReaderPanel(
      panel,
      extensionUri,
      documentUri,
      autoStartSpeech
    );
  }

  private constructor(
    panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    documentUri: vscode.Uri,
    autoStartSpeech: boolean = false
  ) {
    this._panel = panel;
    this._extensionUri = extensionUri;
    this._currentDocUri = documentUri;

    // Load initial document
    this.loadDocument(documentUri, autoStartSpeech);

    // Listen for when panel is closed
    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

    // Handle messages from the webview
    this._panel.webview.onDidReceiveMessage(
      (message) => this._handleMessage(message),
      null,
      this._disposables
    );
  }

  public async loadDocument(uri: vscode.Uri, autoStartSpeech: boolean = false) {
    this._currentDocUri = uri;
    const fileName = path.basename(uri.fsPath);
    this._panel.title = `📖 Roxy: ${fileName}`;

    try {
      const document = await vscode.workspace.openTextDocument(uri);
      const rawMarkdown = document.getText();
      const parsed = parseMarkdown(rawMarkdown);

      // Discover other markdown files in workspace
      const workspaceFiles = await this._findWorkspaceMarkdownFiles();

      const config = vscode.workspace.getConfiguration('readmeReader');
      const initialTheme = config.get<string>('theme', 'auto');
      const initialFontSize = config.get<number>('fontSize', 16);
      const initialSpeechRate = config.get<number>('speechRate', 1.0);
      const initialFontFamily = config.get<string>('fontFamily', 'system-ui');
      const initialLineHeight = config.get<number>('lineHeight', 1.65);

      this._panel.webview.html = getWebviewContent(parsed, {
        fileName,
        filePath: uri.fsPath,
        workspaceFiles,
        initialTheme,
        initialFontSize,
        initialSpeechRate,
        initialFontFamily,
        initialLineHeight,
        autoStartSpeech,
      });

      // Watch for file edits in real-time
      this._setupDocWatcher(uri);
    } catch (err: any) {
      vscode.window.showErrorMessage(
        `Failed to open document in README Reader: ${err.message}`
      );
    }
  }

  private _setupDocWatcher(uri: vscode.Uri) {
    if (this._docWatcherDisposable) {
      this._docWatcherDisposable.dispose();
    }

    this._docWatcherDisposable = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() === uri.toString()) {
        const rawMarkdown = e.document.getText();
        const parsed = parseMarkdown(rawMarkdown);
        const fileName = path.basename(uri.fsPath);

        this._findWorkspaceMarkdownFiles().then((workspaceFiles) => {
          const config = vscode.workspace.getConfiguration('readmeReader');
          const initialTheme = config.get<string>('theme', 'auto');
          const initialFontSize = config.get<number>('fontSize', 16);
          const initialSpeechRate = config.get<number>('speechRate', 1.0);
          const initialFontFamily = config.get<string>('fontFamily', 'system-ui');
          const initialLineHeight = config.get<number>('lineHeight', 1.65);

          this._panel.webview.html = getWebviewContent(parsed, {
            fileName,
            filePath: uri.fsPath,
            workspaceFiles,
            initialTheme,
            initialFontSize,
            initialSpeechRate,
            initialFontFamily,
            initialLineHeight,
            autoStartSpeech: false,
          });
        });
      }
    });
  }

  private async _findWorkspaceMarkdownFiles(): Promise<string[]> {
    try {
      const uris = await vscode.workspace.findFiles('**/*.{md,markdown}', '**/node_modules/**', 25);
      return uris.map((u) => u.fsPath);
    } catch {
      return [this._currentDocUri.fsPath];
    }
  }

  private async _handleMessage(message: any) {
    switch (message.command) {
      case 'runCommand': {
        const code = message.code;
        if (!code) return;

        if (!this._terminal || this._terminal.exitStatus !== undefined) {
          this._terminal = vscode.window.createTerminal('Roxy Runner');
        }
        this._terminal.show();
        this._terminal.sendText(code);
        vscode.window.showInformationMessage(`Running: ${code.slice(0, 40)}...`);
        break;
      }

      case 'copyText': {
        const code = message.code;
        if (code) {
          await vscode.env.clipboard.writeText(code);
        }
        break;
      }

      case 'openExternal': {
        const url = message.url;
        if (url) {
          vscode.env.openExternal(vscode.Uri.parse(url));
        }
        break;
      }

      case 'switchDoc': {
        const filePath = message.filePath;
        if (filePath) {
          this.loadDocument(vscode.Uri.file(filePath));
        }
        break;
      }

      case 'saveConfig': {
        const { key, value } = message;
        if (key && value !== undefined) {
          const config = vscode.workspace.getConfiguration('readmeReader');
          await config.update(key, value, vscode.ConfigurationTarget.Global);
        }
        break;
      }

      case 'exportHtml': {
        await this.exportHtml();
        break;
      }
    }
  }

  public async exportHtml() {
    try {
      const document = await vscode.workspace.openTextDocument(this._currentDocUri);
      const parsed = parseMarkdown(document.getText());
      const baseName = path.basename(this._currentDocUri.fsPath, path.extname(this._currentDocUri.fsPath));

      const defaultUri = vscode.Uri.file(
        path.join(path.dirname(this._currentDocUri.fsPath), `${baseName}-reader-export.html`)
      );

      const targetUri = await vscode.window.showSaveDialog({
        defaultUri,
        filters: { 'HTML Document': ['html'] },
        title: 'Export Document to Offline HTML',
      });

      if (targetUri) {
        const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${path.basename(this._currentDocUri.fsPath)} — Export</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; max-width: 860px; margin: 40px auto; padding: 0 20px; color: #24292f; }
    h1, h2, h3 { border-bottom: 1px solid #d0d7de; padding-bottom: 0.3em; margin-top: 1.5em; }
    pre { background: #f6f8fa; border: 1px solid #d0d7de; border-radius: 6px; padding: 16px; overflow-x: auto; font-family: monospace; }
    code { background: #f6f8fa; padding: 2px 4px; border-radius: 4px; font-size: 85%; }
    blockquote { border-left: 4px solid #0969da; padding: 8px 16px; color: #57609a; background: #f6f8fa; margin: 1em 0; }
    table { width: 100%; border-collapse: collapse; margin: 1em 0; }
    th, td { border: 1px solid #d0d7de; padding: 6px 13px; }
    th { background: #f6f8fa; }
    img { max-width: 100%; height: auto; }
    @media print { body { max-width: 100%; margin: 0; padding: 0; } }
  </style>
</head>
<body>
  ${parsed.html}
</body>
</html>`;
        await vscode.workspace.fs.writeFile(targetUri, Buffer.from(fullHtml, 'utf8'));
        vscode.window.showInformationMessage(`Exported: ${path.basename(targetUri.fsPath)}`);
      }
    } catch (err: any) {
      vscode.window.showErrorMessage(`Export failed: ${err.message}`);
    }
  }

  public scrollToAnchor(anchor: string) {
    this._panel.webview.postMessage({ command: 'scrollToAnchor', anchor });
  }

  public dispose() {
    ReadmeReaderPanel.currentPanel = undefined;

    if (this._docWatcherDisposable) {
      this._docWatcherDisposable.dispose();
    }

    this._panel.dispose();

    while (this._disposables.length) {
      const x = this._disposables.pop();
      if (x) {
        x.dispose();
      }
    }
  }
}
