import { useState, useRef, useEffect } from 'react';
import { Send, ImagePlus, Loader2, Brain, Eye, FilePlus, FileEdit, Trash2, Check, AlertCircle, ChevronDown, ChevronRight } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { dracula } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useStore } from '../store';
import { processUserMessage } from '../ai/orchestrator';
import type { FileAction, ChatMessage } from '../types';

// ── Detecta linguagem pela extensão do arquivo ──
function detectLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() || '';
  const languageMap: { [key: string]: string } = {
    'ts': 'typescript',
    'tsx': 'typescript',
    'js': 'javascript',
    'jsx': 'javascript',
    'py': 'python',
    'java': 'java',
    'cpp': 'cpp',
    'c': 'c',
    'cs': 'csharp',
    'php': 'php',
    'rb': 'ruby',
    'go': 'go',
    'rs': 'rust',
    'sql': 'sql',
    'html': 'html',
    'css': 'css',
    'scss': 'scss',
    'json': 'json',
    'yaml': 'yaml',
    'yml': 'yaml',
    'xml': 'xml',
    'md': 'markdown',
    'bash': 'bash',
    'sh': 'bash',
  };
  return languageMap[ext] || 'text';
}

function renderMarkdown(text: string): string {
  return text
    .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre class="bg-gray-900 text-gray-100 p-3 rounded-lg overflow-x-auto my-2 text-xs font-mono"><code>$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code class="bg-gray-100 px-1.5 py-0.5 rounded text-gray-800 font-mono text-xs">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/^### (.+)$/gm, '<h3 class="text-sm font-semibold text-gray-900 mt-3 mb-1">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-base font-semibold text-gray-900 mt-3 mb-1">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-lg font-bold text-gray-900 mt-3 mb-1">$1</h1>')
    .replace(/^- (.+)$/gm, '<li class="ml-3 text-gray-700 text-sm">• $1</li>')
    .replace(/\n/g, '<br/>');
}

// ── Ícone de ação de arquivo ──
function FileActionIcon({ action }: { action: FileAction }) {
  switch (action.type) {
    case 'read':
      return <Eye size={14} className="text-gray-400" />;
    case 'create':
      return <FilePlus size={14} className="text-emerald-500" />;
    case 'edit':
      return <FileEdit size={14} className="text-blue-500" />;
    case 'delete':
      return <Trash2 size={14} className="text-red-400" />;
  }
}

// ── Mensagem de plano ──
function PlanMessage({ message }: { message: ChatMessage }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="animate-fade-in">
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 transition mb-1"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        📋 Plano de execução
      </button>
      {!collapsed && (
        <div className="bg-gray-50 rounded-lg border border-gray-100 p-3 space-y-1">
          {message.plan?.map((step, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-gray-600">
              <span className="text-gray-300 font-mono w-4 text-right flex-shrink-0">{i + 1}.</span>
              <span>{step}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Mensagem de ações de arquivo ──
function ActionsMessage({ message }: { message: ChatMessage }) {
  const [expandedPath, setExpandedPath] = useState<string | null>(null);

  if (!message.fileActions || message.fileActions.length === 0) return null;

  const toggleExpand = (path: string) => {
    setExpandedPath(expandedPath === path ? null : path);
  };

  const getActionLabel = (action: FileAction) => {
    if (action.status === 'running') {
      return action.type === 'create' ? 'Creating' : action.type === 'edit' ? 'Editing' : action.type === 'delete' ? 'Deleting' : 'Reading';
    }
    if (action.status === 'done') {
      return action.type === 'create' ? 'Created' : action.type === 'edit' ? 'Edited' : action.type === 'delete' ? 'Deleted' : 'Read';
    }
    if (action.status === 'error') {
      return 'Error';
    }
    return 'Pending';
  };

  const getStatusColor = (action: FileAction) => {
    if (action.status === 'done') return 'text-emerald-600';
    if (action.status === 'error') return 'text-red-500';
    if (action.status === 'running') return 'text-gray-500';
    return 'text-gray-400';
  };

  return (
    <div className="animate-fade-in space-y-1 max-w-full" style={{ minWidth: 0 }}>
      {message.fileActions.map((action, i) => (
        <div key={i} className="rounded-lg overflow-hidden border border-gray-100" style={{ minWidth: 0 }}>
          {/* Header da ação */}
          <button
            onClick={() => action.content && toggleExpand(action.path)}
            disabled={!action.content}
            className={`w-full flex items-center gap-2 px-3 py-2 text-left transition ${
              action.content ? 'hover:bg-gray-50 cursor-pointer' : 'cursor-default'
            } ${expandedPath === action.path ? 'bg-gray-50' : 'bg-white'}`}
            style={{ minWidth: 0 }}
          >
            <FileActionIcon action={action} />

            <span className={`text-xs font-medium ${getStatusColor(action)}`}>
              {getActionLabel(action)}
            </span>

            <span className="text-xs text-gray-700 font-mono flex-1 truncate" style={{ minWidth: 0 }}>
              {action.path}
            </span>

            {/* Status icon */}
            {action.status === 'running' && (
              <Loader2 size={14} className="text-gray-400 animate-spin" />
            )}
            {action.status === 'done' && (
              <Check size={14} className="text-emerald-500" />
            )}
            {action.status === 'error' && (
              <AlertCircle size={14} className="text-red-400" />
            )}
            
            {/* Expand indicator */}
            {action.content && (
              <span className="text-gray-400">
                {expandedPath === action.path ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </span>
            )}
          </button>

          {/* Código expandido com syntax highlighting */}
          {expandedPath === action.path && action.content && (
            <div className="border-t border-emerald-100 bg-emerald-50 overflow-hidden" style={{ minWidth: 0 }}>
              <div style={{
                maxWidth: '100%',
                width: '100%',
                overflowX: 'auto',
                overflowY: 'auto',
                maxHeight: '16rem',
                boxSizing: 'border-box'
              }}>
                <SyntaxHighlighter
                  language={detectLanguage(action.path)}
                  style={{
                    ...dracula,
                    hljs: {
                      ...dracula.hljs,
                      background: 'transparent',
                      color: dracula.hljs.color,
                    }
                  }}
                  customStyle={{
                    margin: 0,
                    padding: '12px',
                    fontSize: '12px',
                    backgroundColor: 'transparent',
                    minWidth: 0,
                  }}
                  showLineNumbers
                  lineNumberStyle={{
                    color: '#6B7280',
                    paddingRight: '12px',
                    minWidth: '40px',
                    textAlign: 'right',
                  }}
                  wrapLines
                  wrapLongLines
                >
                  {action.content}
                </SyntaxHighlighter>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Bloco de pensamento ──
function ThinkingBlock({ message }: { message: ChatMessage }) {
  if (!message.thinking) return null;

  return (
    <div className="mb-3 animate-fade-in">
      <div className="flex items-center gap-2 mb-1.5">
        <div className="relative flex items-center justify-center w-5 h-5 rounded bg-gray-100">
          <Brain size={12} className="text-gray-400" />
          {message.isThinking && (
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-gray-400 rounded-full animate-pulse" />
          )}
        </div>
        <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">
          {message.isThinking ? 'Pensando...' : 'Raciocínio'}
        </span>
      </div>
      <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
        <div className="text-xs text-gray-500 leading-relaxed whitespace-pre-wrap">
          {(message.thinking || '').split('\n').map((line, i, arr) => (
            <span key={i}>
              {line}
              {i < arr.length - 1 && <br />}
            </span>
          ))}
          {message.isThinking && (
            <span className="inline-block w-1.5 h-3.5 bg-gray-300 ml-0.5 animate-blink align-middle" />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Componente principal ──
export function Chat() {
  const [input, setInput] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const messagesRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { messages, isProcessing, isApiConnected } = useStore();

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() && images.length === 0) return;
    if (isProcessing) return;

    const messageText = input;
    const messageImages = [...images];
    
    setInput('');
    setImages([]);

    await processUserMessage(messageText, messageImages);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            if (ev.target?.result) {
              setImages(prev => [...prev, ev.target!.result as string]);
            }
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      for (const file of files) {
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            if (ev.target?.result) {
              setImages(prev => [...prev, ev.target!.result as string]);
            }
          };
          reader.readAsDataURL(file);
        }
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  // ── Renderiza uma mensagem baseada no tipo ──
  const renderMessage = (message: ChatMessage) => {
    // Mensagem de plano
    if (message.type === 'plan') {
      return <PlanMessage message={message} />;
    }

    // Mensagem de ações de arquivo
    if (message.type === 'actions') {
      return <ActionsMessage message={message} />;
    }

    // Mensagem do usuário
    if (message.role === 'user') {
      return (
        <div className="flex justify-end">
          <div className="max-w-[85%] rounded-xl px-3 py-2 bg-gray-900 text-white">
            {message.images && message.images.length > 0 && (
              <div className="flex gap-1.5 mb-1.5 flex-wrap">
                {message.images.map((img, i) => (
                  <img key={i} src={img} alt="Anexo" className="w-16 h-16 object-cover rounded" />
                ))}
              </div>
            )}
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          </div>
        </div>
      );
    }

    // Mensagem do assistente
    return (
      <div>
        {/* Bloco de pensamento */}
        <ThinkingBlock message={message} />

        {/* Conteúdo da mensagem */}
        {message.content ? (
          <div className="max-w-[85%] rounded-xl px-3 py-2 bg-gray-100 text-gray-900">
            <div className="relative">
              <div
                className="text-sm leading-relaxed"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }}
              />
              {message.isStreaming && (
                <span className="inline-block w-1.5 h-3.5 bg-gray-400 ml-0.5 animate-blink" />
              )}
            </div>
          </div>
        ) : message.isThinking ? (
          // Apenas os dots quando está pensando mas sem conteúdo
          <div className="max-w-[85%] rounded-xl px-3 py-2 bg-gray-100">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        ) : !message.thinking ? (
          // Loader quando não tem nada ainda
          <div className="max-w-[85%] rounded-xl px-3 py-2 bg-gray-100">
            <Loader2 size={14} className="text-gray-300 animate-spin" />
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Mensagens */}
      <div ref={messagesRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center">
            <p className="text-gray-400 text-xs">
              {isApiConnected 
                ? 'Digite o que você quer criar...' 
                : 'Configure a API Key para começar'}
            </p>
          </div>
        )}
        
        {messages.map((message) => (
          <div key={message.id}>
            {renderMessage(message)}
          </div>
        ))}
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-100 bg-white">
        <div className="p-3">
          {/* Image Previews */}
          {images.length > 0 && (
            <div className="flex gap-1.5 mb-2 flex-wrap">
              {images.map((img, i) => (
                <div key={i} className="relative">
                  <img src={img} alt="Preview" className="w-12 h-12 object-cover rounded border border-gray-200" />
                  <button
                    onClick={() => removeImage(i)}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-gray-900 text-white rounded-full text-[10px] hover:bg-gray-700 flex items-center justify-center"
                    title="Remover"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileUpload}
            className="hidden"
          />

          {/* Composer */}
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                // auto-grow
                const el = e.target;
                el.style.height = '0px';
                el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
              }}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={isApiConnected ? 'Escreva sua solicitação... (Enter envia, Shift+Enter quebra linha)' : 'Configure a API Key...'}
              rows={5}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 pr-24 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none leading-5 resize-none min-h-[120px]"
              disabled={isProcessing || !isApiConnected}
            />

            {/* Botões dentro do container */}
            <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="h-9 w-9 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-white rounded-lg transition"
                title="Inserir imagem / screenshot"
                disabled={isProcessing || !isApiConnected}
              >
                <ImagePlus size={18} />
              </button>

              <button
                onClick={handleSend}
                disabled={isProcessing || (!input.trim() && images.length === 0) || !isApiConnected}
                className="h-9 w-9 flex items-center justify-center bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition disabled:opacity-30 disabled:cursor-not-allowed"
                title="Enviar"
              >
                {isProcessing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}
              </button>
            </div>
          </div>

          {/* Hint */}
          <div className="mt-2 text-[11px] text-gray-400">
            Enter envia • Shift+Enter quebra linha • Cole prints com Ctrl+V
          </div>
        </div>
      </div>
    </div>
  );
}
