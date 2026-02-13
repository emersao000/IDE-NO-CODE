import { useCallback, useState, useMemo } from 'react';
import MonacoEditor from '@monaco-editor/react';
import { 
  X, Plus, ChevronRight, ChevronDown, 
  Folder, FolderOpen,
  FileJson, FileCode, FileText, File,
  Settings, Package, Code2
} from 'lucide-react';
import { useStore } from '../store';

// Estrutura de árvore de arquivos
interface TreeNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: TreeNode[];
  file?: {
    name: string;
    path: string;
    content: string;
    language: string;
  };
}

// Constrói a árvore a partir dos arquivos
function buildFileTree(files: Array<{ name: string; path: string; content: string; language: string }>): TreeNode[] {
  const root: TreeNode[] = [];
  
  // Ordena: pastas primeiro, depois arquivos
  const sortedFiles = [...files].sort((a, b) => {
    const aDepth = a.path.split('/').length;
    const bDepth = b.path.split('/').length;
    const aIsRoot = !a.path.includes('/');
    const bIsRoot = !b.path.includes('/');
    
    if (aIsRoot && !bIsRoot) return 1;
    if (!aIsRoot && bIsRoot) return -1;
    if (aDepth !== bDepth) return aDepth - bDepth;
    return a.path.localeCompare(b.path);
  });

  for (const file of sortedFiles) {
    const parts = file.path.split('/');
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;
      const currentPath = parts.slice(0, i + 1).join('/');

      let existing = current.find(n => n.name === part);

      if (!existing) {
        if (isFile) {
          existing = {
            name: part,
            path: currentPath,
            type: 'file',
            file: file
          };
        } else {
          existing = {
            name: part,
            path: currentPath,
            type: 'folder',
            children: []
          };
        }
        current.push(existing);
      }

      if (!isFile && existing.children) {
        current = existing.children;
      }
    }
  }

  // Ordena cada nível: pastas primeiro, depois arquivos
  const sortNodes = (nodes: TreeNode[]): TreeNode[] => {
    return nodes.sort((a, b) => {
      if (a.type === 'folder' && b.type === 'file') return -1;
      if (a.type === 'file' && b.type === 'folder') return 1;
      return a.name.localeCompare(b.name);
    }).map(node => {
      if (node.children) {
        node.children = sortNodes(node.children);
      }
      return node;
    });
  };

  return sortNodes(root);
}

// Componente de ícone de arquivo
function FileIcon({ name }: { name: string }) {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  
  // Package.json
  if (name === 'package.json') {
    return <Package size={16} className="text-green-600 flex-shrink-0" />;
  }
  
  // Config files
  if (name.includes('config') || name === 'tsconfig.json' || name === 'postcss.config.js') {
    return <Settings size={16} className="text-gray-500 flex-shrink-0" />;
  }
  
  // JSON files
  if (ext === 'json') {
    return <FileJson size={16} className="text-yellow-600 flex-shrink-0" />;
  }
  
  // TypeScript/JavaScript
  if (ext === 'tsx' || ext === 'ts') {
    return <Code2 size={16} className="text-blue-500 flex-shrink-0" />;
  }
  if (ext === 'jsx' || ext === 'js') {
    return <FileCode size={16} className="text-yellow-500 flex-shrink-0" />;
  }
  
  // HTML
  if (ext === 'html') {
    return <FileText size={16} className="text-orange-500 flex-shrink-0" />;
  }
  
  // CSS
  if (ext === 'css') {
    return <FileText size={16} className="text-blue-400 flex-shrink-0" />;
  }
  
  return <File size={16} className="text-gray-400 flex-shrink-0" />;
}

// Componente de nó da árvore
function TreeNodeItem({ 
  node, 
  depth, 
  activeFile, 
  setActiveFile, 
  deleteFile, 
  expandedFolders, 
  toggleFolder,
  filesCount
}: { 
  node: TreeNode;
  depth: number;
  activeFile: string | null;
  setActiveFile: (path: string) => void;
  deleteFile: (path: string) => void;
  expandedFolders: Set<string>;
  toggleFolder: (path: string) => void;
  filesCount: number;
}) {
  const isExpanded = expandedFolders.has(node.path);
  const isActive = node.type === 'file' && node.path === activeFile;
  const paddingLeft = depth * 12 + 8;

  if (node.type === 'folder') {
    return (
      <div>
        <button
          onClick={() => toggleFolder(node.path)}
          className="w-full flex items-center gap-1 py-1 hover:bg-gray-100 transition-colors group"
          style={{ paddingLeft }}
        >
          <span className="text-gray-400">
            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
          {isExpanded ? (
            <FolderOpen size={16} className="text-blue-500 flex-shrink-0" />
          ) : (
            <Folder size={16} className="text-blue-500 flex-shrink-0" />
          )}
          <span className="text-sm text-gray-700 truncate">{node.name}</span>
        </button>
        
        {isExpanded && node.children && (
          <div className="animate-fade-in">
            {node.children.map(child => (
              <TreeNodeItem
                key={child.path}
                node={child}
                depth={depth + 1}
                activeFile={activeFile}
                setActiveFile={setActiveFile}
                deleteFile={deleteFile}
                expandedFolders={expandedFolders}
                toggleFolder={toggleFolder}
                filesCount={filesCount}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // É um arquivo
  return (
    <button
      onClick={() => setActiveFile(node.path)}
      className={`w-full flex items-center gap-2 py-1 pr-2 transition-colors group ${
        isActive
          ? 'bg-blue-50 text-blue-700'
          : 'text-gray-600 hover:bg-gray-100'
      }`}
      style={{ paddingLeft: paddingLeft + 18 }}
    >
      <FileIcon name={node.name} />
      <span className="text-sm truncate flex-1 text-left">{node.name}</span>
      {filesCount > 1 && (
        <span
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Deletar ${node.name}?`)) {
              deleteFile(node.path);
            }
          }}
          className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-gray-200 rounded transition"
        >
          <X size={12} className="text-gray-400" />
        </span>
      )}
    </button>
  );
}

export function Editor() {
  const { files, activeFile, updateFile, deleteFile, setActiveFile, addFile } = useStore();
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['src', 'src/utils', 'src/components']));

  const currentFile = files.find(f => f.path === activeFile);
  
  // Constrói a árvore de arquivos
  const fileTree = useMemo(() => buildFileTree(files), [files]);

  const toggleFolder = useCallback((path: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  }, []);

  const handleEditorChange = useCallback(
    (value: string | undefined) => {
      if (value !== undefined && activeFile) {
        updateFile(activeFile, value);
      }
    },
    [activeFile, updateFile]
  );

  const handleAddFile = () => {
    const name = prompt('Nome do arquivo (ex: src/components/Button.tsx):');
    if (name && name.trim()) {
      const ext = name.split('.').pop() || 'tsx';
      let language = 'typescript';
      if (ext === 'css') language = 'css';
      if (ext === 'html') language = 'html';
      if (ext === 'json') language = 'json';
      if (ext === 'js' || ext === 'jsx') language = 'javascript';

      const path = name.trim();
      const fileName = path.split('/').pop() || path;
      const componentName = fileName.split('.')[0];

      let content = '';
      if (ext === 'tsx' || ext === 'jsx') {
        content = `export default function ${componentName}() {\n  return (\n    <div>\n      <h1>${componentName}</h1>\n    </div>\n  );\n}`;
      } else if (ext === 'ts' || ext === 'js') {
        content = `export function ${componentName}() {\n  // TODO: implement\n}`;
      }

      addFile({
        name: fileName,
        path: path,
        content,
        language
      });

      // Expande a pasta pai se existir
      const parentPath = path.split('/').slice(0, -1).join('/');
      if (parentPath) {
        setExpandedFolders(prev => new Set([...prev, parentPath]));
      }
    }
  };

  return (
    <div className="flex h-full bg-white">
      {/* File Explorer Sidebar */}
      <div className="w-60 border-r border-gray-200 flex flex-col bg-gray-50/50">
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Explorador de arquivos
          </span>
          <button
            onClick={handleAddFile}
            className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded transition"
            title="Novo arquivo"
          >
            <Plus size={16} />
          </button>
        </div>
        
        {/* File Tree */}
        <div className="flex-1 overflow-y-auto py-2">
          {fileTree.length === 0 ? (
            <div className="px-3 py-4 text-sm text-gray-400 text-center">
              Nenhum arquivo
            </div>
          ) : (
            fileTree.map(node => (
              <TreeNodeItem
                key={node.path}
                node={node}
                depth={0}
                activeFile={activeFile}
                setActiveFile={setActiveFile}
                deleteFile={deleteFile}
                expandedFolders={expandedFolders}
                toggleFolder={toggleFolder}
                filesCount={files.length}
              />
            ))
          )}
        </div>
        
        {/* Footer */}
        <div className="px-3 py-2 border-t border-gray-100 text-xs text-gray-400">
          {files.length} arquivo{files.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Monaco Editor */}
      <div className="flex-1 flex flex-col">
        {/* Tab Bar */}
        {currentFile && (
          <div className="flex items-center gap-1 px-2 py-1 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center gap-2 px-3 py-1 bg-white border border-gray-200 rounded text-sm">
              <FileIcon name={currentFile.name} />
              <span className="text-gray-700">{currentFile.name}</span>
            </div>
          </div>
        )}
        
        {/* Editor */}
        <div className="flex-1">
          {currentFile ? (
            <MonacoEditor
              height="100%"
              language={currentFile.language}
              value={currentFile.content}
              onChange={handleEditorChange}
              theme="vs-light"
              options={{
                fontSize: 14,
                fontFamily: 'JetBrains Mono, Fira Code, monospace',
                minimap: { enabled: false },
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                automaticLayout: true,
                tabSize: 2,
                padding: { top: 16 },
                renderLineHighlight: 'line',
                cursorBlinking: 'smooth',
                smoothScrolling: true,
                bracketPairColorization: { enabled: true }
              }}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              <div className="text-center">
                <FileCode size={48} className="mx-auto mb-2 opacity-50" />
                <p>Selecione um arquivo para editar</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
