import * as vscode from 'vscode';
import * as path from 'path';
import { ReadmeReaderPanel } from './readerPanel';

let statusBarItem: vscode.StatusBarItem | undefined;

export function activate(context: vscode.ExtensionContext) {
  console.log('README Reader extension activated.');

  // Command: Open README Reader
  const openCommand = vscode.commands.registerCommand(
    'readme-reader.open',
    async (uri?: vscode.Uri) => {
      const targetUri = await resolveTargetUri(uri);
      if (targetUri) {
        ReadmeReaderPanel.createOrShow(context.extensionUri, targetUri, false);
      }
    }
  );

  // Command: Read Aloud (Auto-start Speech)
  const readAloudCommand = vscode.commands.registerCommand(
    'readme-reader.readAloud',
    async (uri?: vscode.Uri) => {
      const targetUri = await resolveTargetUri(uri);
      if (targetUri) {
        ReadmeReaderPanel.createOrShow(context.extensionUri, targetUri, true);
      }
    }
  );

  // Command: Switch Workspace Markdown Document
  const switchDocCommand = vscode.commands.registerCommand(
    'readme-reader.switchDoc',
    async () => {
      const mdFiles = await vscode.workspace.findFiles(
        '**/*.{md,markdown}',
        '**/node_modules/**',
        50
      );

      if (mdFiles.length === 0) {
        vscode.window.showInformationMessage('No Markdown documents found in the current workspace.');
        return;
      }

      const items = mdFiles.map((f) => ({
        label: path.basename(f.fsPath),
        description: vscode.workspace.asRelativePath(f),
        uri: f,
      }));

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: 'Select a Markdown document to open in README Reader',
      });

      if (selected) {
        ReadmeReaderPanel.createOrShow(context.extensionUri, selected.uri, false);
      }
    }
  );

  // Command: Refresh
  const refreshCommand = vscode.commands.registerCommand(
    'readme-reader.refresh',
    () => {
      if (ReadmeReaderPanel.currentPanel) {
        // reload
        vscode.commands.executeCommand('readme-reader.open');
      }
    }
  );

  // Command: Export Clean Offline HTML
  const exportHtmlCommand = vscode.commands.registerCommand(
    'readme-reader.exportHtml',
    async () => {
      if (ReadmeReaderPanel.currentPanel) {
        await ReadmeReaderPanel.currentPanel.exportHtml();
      } else {
        vscode.commands.executeCommand('readme-reader.open');
      }
    }
  );

  // Command: Jump to Section
  const jumpToSectionCommand = vscode.commands.registerCommand(
    'readme-reader.jumpToSection',
    async () => {
      const activeDoc = vscode.window.activeTextEditor?.document;
      const targetUri = await resolveTargetUri(activeDoc?.uri);
      if (!targetUri) return;

      const doc = await vscode.workspace.openTextDocument(targetUri);
      const parsed = require('./markdownParser').parseMarkdown(doc.getText());

      if (parsed.toc.length === 0) {
        vscode.window.showInformationMessage('No headings found in this document.');
        return;
      }

      const items = parsed.toc.map((item: any) => ({
        label: `${'  '.repeat(item.level - 1)}H${item.level} · ${item.title}`,
        anchor: item.anchor,
      }));

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: 'Select a heading to jump to in README Reader',
      });

      if (selected) {
        ReadmeReaderPanel.createOrShow(context.extensionUri, targetUri, false);
        setTimeout(() => {
          if (ReadmeReaderPanel.currentPanel) {
            ReadmeReaderPanel.currentPanel.scrollToAnchor((selected as any).anchor);
          }
        }, 300);
      }
    }
  );

  // Status Bar Item
  setupStatusBarItem(context);

  context.subscriptions.push(
    openCommand,
    readAloudCommand,
    switchDocCommand,
    refreshCommand,
    exportHtmlCommand,
    jumpToSectionCommand
  );
}

async function resolveTargetUri(uri?: vscode.Uri): Promise<vscode.Uri | undefined> {
  // 1. Direct URI passed from explorer or editor title
  if (uri && uri.fsPath) {
    return uri;
  }

  // 2. Currently active editor if it's markdown
  const activeEditor = vscode.window.activeTextEditor;
  if (
    activeEditor &&
    (activeEditor.document.languageId === 'markdown' ||
      activeEditor.document.fileName.endsWith('.md'))
  ) {
    return activeEditor.document.uri;
  }

  // 3. Search for root README.md / README in workspace
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (workspaceFolders && workspaceFolders.length > 0) {
    const readmeUris = await vscode.workspace.findFiles(
      '{README.md,readme.md,README,Readme.md,README.markdown}',
      '**/node_modules/**',
      5
    );

    if (readmeUris.length > 0) {
      return readmeUris[0];
    }

    // 4. Fallback to any markdown file in workspace
    const anyMd = await vscode.workspace.findFiles(
      '**/*.{md,markdown}',
      '**/node_modules/**',
      1
    );
    if (anyMd.length > 0) {
      return anyMd[0];
    }
  }

  vscode.window.showWarningMessage(
    'No README or Markdown file found in workspace. Open a .md file first.'
  );
  return undefined;
}

function setupStatusBarItem(context: vscode.ExtensionContext) {
  const config = vscode.workspace.getConfiguration('readmeReader');
  const show = config.get<boolean>('showStatusBarItem', true);

  if (show) {
    statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    statusBarItem.command = 'readme-reader.open';
    statusBarItem.text = '$(book) README';
    statusBarItem.tooltip = 'Click to open README in Interactive Reader View';
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);
  }
}

export function deactivate() {
  if (statusBarItem) {
    statusBarItem.dispose();
  }
}
