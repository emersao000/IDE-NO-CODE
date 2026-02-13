import { useState, useEffect, useRef } from 'react';
import { Settings, Code, Eye, X, Save, Key, Wifi, WifiOff, TerminalSquare } from 'lucide-react';
import { Chat } from './components/Chat';
import { Editor } from './components/Editor';
import { Preview } from './components/Preview';
import { Terminal } from './components/Terminal';
import { useStore } from './store';

function ResizableChatPanel() {
  const [w, setW] = useState(420);
  const draggingRef = useRef(false);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const next = Math.max(320, Math.min(640, e.clientX));
      setW(next);
    };
    const onUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  return (
    <div style={{ width: w }} className="border-r border-gray-200 flex bg-white min-w-[320px] max-w-[640px]">
      <div className="flex-1 flex flex-col">
        <Chat />
      </div>
      {/* Divider/handle */}
      <div
        className="w-1.5 cursor-col-resize hover:bg-gray-200 active:bg-gray-300 transition"
        onMouseDown={() => {
          draggingRef.current = true;
          document.body.style.cursor = 'col-resize';
          document.body.style.userSelect = 'none';
        }}
        title="Arraste para redimensionar"
      />
    </div>
  );
}

export function App() {
  const { 
    viewMode, 
    setViewMode, 
    showSettings, 
    setShowSettings, 
    apiKey, 
    setApiKey,
    isApiConnected,
    terminalOpen,
    setTerminalOpen
  } = useStore();
  const [tempApiKey, setTempApiKey] = useState(apiKey);

  // Verificar conexão ao carregar
  useEffect(() => {
    // Carregar API Key da variável de ambiente se não tiver uma salva
    const envApiKey = import.meta.env.VITE_DEEPSEEK_API_KEY;

    if (!apiKey && envApiKey) {
      setApiKey(envApiKey);
      testApiConnection(envApiKey);
    } else if (apiKey) {
      testApiConnection(apiKey);
    }
  }, []);

  const testApiConnection = async (key: string) => {
    try {
      const response = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 1
        })
      });
      
      useStore.getState().setIsApiConnected(response.ok);
      return response.ok;
    } catch {
      useStore.getState().setIsApiConnected(false);
      return false;
    }
  };

  const handleSaveSettings = async () => {
    if (tempApiKey) {
      const isConnected = await testApiConnection(tempApiKey);
      if (isConnected) {
        setApiKey(tempApiKey);
        setShowSettings(false);
      } else {
        alert('API Key inválida. Verifique e tente novamente.');
      }
    } else {
      setApiKey('');
      setShowSettings(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50 overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-4 h-12 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-gray-900 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-xs">A</span>
          </div>
          <span className="font-medium text-gray-900 text-sm">Arena IDE</span>
        </div>

        <div className="flex items-center gap-2">
          {/* API Status */}
          <div className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs ${
            isApiConnected 
              ? 'bg-green-50 text-green-700' 
              : 'bg-gray-100 text-gray-500'
          }`}>
            {isApiConnected ? (
              <>
                <Wifi size={12} />
                <span>Conectado</span>
              </>
            ) : (
              <>
                <WifiOff size={12} />
                <span>Desconectado</span>
              </>
            )}
          </div>

          {/* View Mode Toggle */}
          <div className="flex bg-gray-100 rounded-md p-0.5">
            <button
              onClick={() => setViewMode('code')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition ${
                viewMode === 'code'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Code size={14} />
              Code
            </button>
            <button
              onClick={() => setViewMode('preview')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition ${
                viewMode === 'preview'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Eye size={14} />
              Preview
            </button>
          </div>

          <button
            onClick={() => setTerminalOpen(!terminalOpen)}
            className={`p-1.5 rounded transition ${
              terminalOpen
                ? 'bg-gray-100 text-gray-700'
                : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
            }`}
            title="Terminal"
          >
            <TerminalSquare size={16} />
          </button>

          <button
            onClick={() => {
              setTempApiKey(apiKey);
              setShowSettings(true);
            }}
            className={`p-1.5 rounded transition ${
              isApiConnected
                ? 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                : 'text-orange-500 hover:bg-orange-50'
            }`}
            title="Configurações"
          >
            <Settings size={16} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <ResizableChatPanel />

        {/* Right Panel - Code or Preview + Terminal embaixo */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white min-w-0">
          <div className="flex-1 overflow-hidden">
            {viewMode === 'code' ? <Editor /> : <Preview />}
          </div>
          {terminalOpen && <Terminal />}
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Configurações</h2>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1 text-gray-400 hover:bg-gray-100 rounded transition"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1.5">
                  <Key size={12} />
                  API Key (DeepSeek)
                </label>
                <input
                  type="password"
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full px-3 py-2 rounded-md border border-gray-200 focus:border-gray-400 focus:outline-none text-sm text-gray-900 placeholder:text-gray-400"
                />
                <p className="text-xs text-gray-500 mt-1.5">
                  Obtenha em{' '}
                  <a
                    href="https://platform.deepseek.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-700 underline"
                  >
                    platform.deepseek.com
                  </a>
                </p>
              </div>

              {/* Status */}
              <div className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs ${
                isApiConnected 
                  ? 'bg-green-50 text-green-700' 
                  : 'bg-gray-50 text-gray-600'
              }`}>
                {isApiConnected ? (
                  <>
                    <Wifi size={14} />
                    <span>Conectado à API DeepSeek</span>
                  </>
                ) : (
                  <>
                    <WifiOff size={14} />
                    <span>Configure uma API Key válida para usar</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex gap-2 px-4 py-3 bg-gray-50 border-t border-gray-100">
              <button
                onClick={() => setShowSettings(false)}
                className="flex-1 px-3 py-2 text-gray-600 hover:bg-gray-200 rounded-md transition text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveSettings}
                className="flex-1 px-3 py-2 bg-gray-900 text-white rounded-md text-sm hover:bg-gray-800 transition flex items-center justify-center gap-1.5"
              >
                <Save size={14} />
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
