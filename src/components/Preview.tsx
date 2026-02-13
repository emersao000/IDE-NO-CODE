import { useEffect, useRef, useState } from 'react';
import { RefreshCw, ExternalLink, Loader2, RotateCcw } from 'lucide-react';
import { useStore } from '../store';
import {
  bootWebContainer,
  mountFiles,
  installDependencies,
  startDevServer,
  writeFile
} from '../webcontainer/manager';

type Status =
  | 'booting'
  | 'mounting'
  | 'installing'
  | 'starting'
  | 'ready'
  | 'needs-reload'
  | 'error';

export function Preview() {
  const {
    files,
    previewUrl,
    setPreviewUrl,
    addTerminalOutput,
    clearTerminal,
    isContainerReady,
    setContainerReady
  } = useStore();

  const [status, setStatus] = useState<Status>('booting');
  const [errorMsg, setErrorMsg] = useState('');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const hasBooted = useRef(false);
  const prevFilesRef = useRef<string>('');

  // ── BOOT ──
  useEffect(() => {
    if (hasBooted.current) return;
    hasBooted.current = true;

    async function boot() {
      clearTerminal();
      addTerminalOutput('🔍 Verificando ambiente...');

      const isolated = window.crossOriginIsolated === true;
      const hasSAB = typeof SharedArrayBuffer !== 'undefined';

      addTerminalOutput(`   crossOriginIsolated: ${isolated}`);
      addTerminalOutput(`   SharedArrayBuffer: ${hasSAB}`);
      addTerminalOutput('');

      if (!isolated || !hasSAB) {
        addTerminalOutput('⚠️  Cross-Origin Isolation não está ativo.');
        addTerminalOutput('');
        addTerminalOutput('   O Service Worker precisa de um reload para ativar.');
        addTerminalOutput('   Clique em "Recarregar" abaixo.');
        setStatus('needs-reload');
        return;
      }

      try {
        // Boot
        setStatus('booting');
        addTerminalOutput('🚀 Iniciando WebContainer...');
        await bootWebContainer();
        addTerminalOutput('   ✓ WebContainer iniciado');
        addTerminalOutput('');

        // Mount
        setStatus('mounting');
        addTerminalOutput('📁 Montando arquivos...');
        const currentFiles = useStore.getState().files;
        await mountFiles(currentFiles);
        addTerminalOutput(`   ✓ ${currentFiles.length} arquivos montados`);
        addTerminalOutput('');

        // Install
        setStatus('installing');
        addTerminalOutput('📦 npm install');
        addTerminalOutput('─'.repeat(40));
        await installDependencies((data) => {
          addTerminalOutput(data);
        });
        addTerminalOutput('─'.repeat(40));
        addTerminalOutput('   ✓ Dependências instaladas');
        addTerminalOutput('');

        // Dev server
        setStatus('starting');
        addTerminalOutput('🔧 npm run dev');
        addTerminalOutput('─'.repeat(40));
        await startDevServer(
          (data) => {
            addTerminalOutput(data);
          },
          (url) => {
            addTerminalOutput('─'.repeat(40));
            addTerminalOutput(`   ✓ Servidor: ${url}`);
            addTerminalOutput('');
            addTerminalOutput('🎉 Preview disponível!');
            setPreviewUrl(url);
            setContainerReady(true);
            setStatus('ready');
          }
        );
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        addTerminalOutput('');
        addTerminalOutput(`❌ Erro: ${msg}`);
        setErrorMsg(msg);
        setStatus('error');
      }
    }

    boot();
  }, []);

  // ── SYNC FILES ──
  useEffect(() => {
    if (!isContainerReady) return;

    const filesHash = files.map(f => `${f.path}:${f.content.length}`).join('|');
    if (filesHash === prevFilesRef.current) return;
    prevFilesRef.current = filesHash;

    const timeout = setTimeout(async () => {
      for (const file of files) {
        try {
          await writeFile(file.path, file.content);
        } catch {
          // ignora
        }
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [files, isContainerReady]);

  const handleRefresh = () => {
    if (iframeRef.current && previewUrl) {
      iframeRef.current.src = previewUrl;
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200">
        <button
          onClick={handleRefresh}
          className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded transition"
          title="Atualizar"
        >
          <RefreshCw size={16} />
        </button>

        <div className="flex-1 flex items-center gap-2 px-3 py-1.5 bg-white rounded border border-gray-200 text-sm">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
            status === 'ready' ? 'bg-green-500' :
            status === 'error' || status === 'needs-reload' ? 'bg-yellow-500' :
            'bg-gray-400 animate-pulse'
          }`} />
          <span className="text-gray-500 truncate flex-1">
            {status === 'ready' && previewUrl ? previewUrl :
             status === 'booting' ? 'Iniciando WebContainer...' :
             status === 'mounting' ? 'Montando arquivos...' :
             status === 'installing' ? 'npm install...' :
             status === 'starting' ? 'npm run dev...' :
             status === 'needs-reload' ? 'Recarregue para ativar' :
             status === 'error' ? 'Erro' : 'Aguardando...'}
          </span>
        </div>



        <button
          onClick={() => previewUrl && window.open(previewUrl, '_blank')}
          disabled={!previewUrl}
          className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded transition disabled:opacity-40"
          title="Abrir em nova aba"
        >
          <ExternalLink size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Preview */}
        <div className="flex-1 relative bg-white">
          {/* WebContainer pronto - mostra iframe */}
          {status === 'ready' && previewUrl && (
            <iframe
              ref={iframeRef}
              src={previewUrl}
              className="w-full h-full border-0"
              title="Preview"
            />
          )}

          {/* Carregando */}
          {(status === 'booting' || status === 'mounting' || status === 'installing' || status === 'starting') && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
              <Loader2 size={32} className="text-gray-400 animate-spin" />
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">
                  {status === 'booting' ? 'Iniciando WebContainer...' :
                   status === 'mounting' ? 'Montando arquivos...' :
                   status === 'installing' ? 'Instalando dependências...' :
                   'Iniciando servidor...'}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {status === 'installing' ? 'npm install pode levar até 30s' :
                   'Aguarde alguns segundos'}
                </p>
              </div>
            </div>
          )}

          {/* Precisa reload */}
          {status === 'needs-reload' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8">
              <RotateCcw size={32} className="text-gray-400" />
              <div className="text-center max-w-sm">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Service Worker ativado
                </p>
                <p className="text-xs text-gray-500 mb-4">
                  O WebContainer precisa de Cross-Origin Isolation. 
                  Recarregue a página para ativar.
                </p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-800 transition"
                >
                  Recarregar página
                </button>
              </div>
            </div>
          )}

          {/* Erro */}
          {status === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8">
              <div className="text-center max-w-sm">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Erro ao iniciar WebContainer
                </p>
                <p className="text-xs text-gray-500 mb-4">
                  {errorMsg}
                </p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-800 transition"
                >
                  Tentar novamente
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
