import { WebContainer } from '@webcontainer/api';
import type { FileItem } from '../types';

let instance: WebContainer | null = null;
let bootPromise: Promise<WebContainer> | null = null;

// ──────────────────────────────────────
// BOOT
// ──────────────────────────────────────

export async function bootWebContainer(): Promise<WebContainer> {
  if (instance) return instance;
  if (bootPromise) return bootPromise;

  bootPromise = (async () => {
    try {
      instance = await WebContainer.boot();
      return instance;
    } catch (error) {
      bootPromise = null;
      throw error;
    }
  })();

  return bootPromise;
}

export function getWebContainer(): WebContainer | null {
  return instance;
}

// ──────────────────────────────────────
// FILE SYSTEM
// ──────────────────────────────────────

interface FileTreeFile {
  file: { contents: string };
}

interface FileTreeDir {
  directory: FileTree;
}

interface FileTree {
  [key: string]: FileTreeFile | FileTreeDir;
}

function buildFileTree(files: FileItem[]): FileTree {
  const tree: FileTree = {};

  for (const file of files) {
    const parts = file.path.split('/');
    let current = tree;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;

      if (isLast) {
        current[part] = { file: { contents: file.content } };
      } else {
        if (!current[part]) {
          current[part] = { directory: {} };
        }
        const node = current[part];
        if ('directory' in node) {
          current = node.directory;
        }
      }
    }
  }

  return tree;
}

export async function mountFiles(files: FileItem[]): Promise<void> {
  if (!instance) throw new Error('WebContainer não iniciado');
  const tree = buildFileTree(files);
  await instance.mount(tree);
}

export async function writeFile(filePath: string, content: string): Promise<void> {
  if (!instance) return;

  const parts = filePath.split('/');
  if (parts.length > 1) {
    const dirPath = parts.slice(0, -1).join('/');
    try {
      await instance.fs.mkdir(dirPath, { recursive: true });
    } catch {
      // diretório já existe
    }
  }

  await instance.fs.writeFile(filePath, content);
}

// ──────────────────────────────────────
// COMMANDS
// ──────────────────────────────────────

export async function installDependencies(
  onOutput: (data: string) => void
): Promise<void> {
  if (!instance) throw new Error('WebContainer não iniciado');

  const process = await instance.spawn('npm', ['install', '--yes']);

  const outputStream = new WritableStream({
    write(data) {
      onOutput(data);
    }
  });

  process.output.pipeTo(outputStream);

  const exitCode = await process.exit;
  if (exitCode !== 0) {
    throw new Error(`npm install falhou com código ${exitCode}`);
  }
}

export async function startDevServer(
  onOutput: (data: string) => void,
  onServerReady: (url: string) => void
): Promise<void> {
  if (!instance) throw new Error('WebContainer não iniciado');

  // Importante: registrar o listener ANTES de spawnar para não perder o evento.
  instance.on('server-ready', (_port: number, url: string) => {
    onServerReady(url);
  });

  const process = await instance.spawn('npm', ['run', 'dev', '--', '--host', '0.0.0.0', '--port', '5173']);

  const outputStream = new WritableStream({
    write(data) {
      onOutput(data);
    }
  });

  process.output.pipeTo(outputStream);
}

export async function runCommand(command: string): Promise<number> {
  if (!instance) throw new Error('WebContainer não iniciado');
  const parts = command.split(' ').filter(Boolean);
  const bin = parts[0];
  const args = parts.slice(1);

  const store = (await import('../store')).useStore.getState();
  store.addTerminalOutput(`$ ${command}`);

  const process = await instance.spawn(bin, args);
  const outputStream = new WritableStream({
    write(data) {
      store.addTerminalOutput(String(data));
    }
  });
  process.output.pipeTo(outputStream);
  const exitCode = await process.exit;
  store.addTerminalOutput(`(exit ${exitCode})`);
  return exitCode;
}
