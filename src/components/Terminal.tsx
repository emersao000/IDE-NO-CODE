import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Eraser, Play, TerminalSquare } from 'lucide-react';
import { useStore } from '../store';
import { runCommand } from '../webcontainer/manager';

type TabKey = 'terminal' | 'output' | 'problems';

function formatLine(line: string): { text: string; kind: 'error' | 'warn' | 'info' | 'normal' } {
  const t = line.trim();
  if (/(error|failed|ERR!|EACCES|ENOENT)/i.test(t)) return { text: line, kind: 'error' };
  if (/(warn|deprecated)/i.test(t)) return { text: line, kind: 'warn' };
  if (/^(\$|>|\[)/.test(t) || /(ready|local:|server|installed)/i.test(t)) return { text: line, kind: 'info' };
  return { text: line, kind: 'normal' };
}

export function Terminal() {
  const { terminalOutput, clearTerminal } = useStore();
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<TabKey>('terminal');
  const [command, setCommand] = useState('');
  const [running, setRunning] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);

  const problems = useMemo(() => {
    return terminalOutput.filter((l) => /(error|failed|ERR!)/i.test(l));
  }, [terminalOutput]);

  useEffect(() => {
    if (!open) return;
    const el = outputRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [terminalOutput, open, tab]);

  const run = async (cmd: string) => {
    const c = cmd.trim();
    if (!c) return;
    setRunning(true);
    setCommand('');
    try {
      await runCommand(c);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="border-t border-gray-200 bg-white">
      <div className="h-9 px-2 flex items-center justify-between bg-gray-50 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setOpen((v) => !v)}
            className="p-1.5 rounded hover:bg-gray-200 text-gray-600"
            title={open ? 'Recolher terminal' : 'Expandir terminal'}
          >
            {open ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
            <TerminalSquare size={14} />
            Terminal
          </div>

          <div className="ml-3 flex items-center gap-1 bg-white border border-gray-200 rounded-md p-0.5">
            {([
              { k: 'terminal', label: 'Terminal' },
              { k: 'output', label: 'Output' },
              { k: 'problems', label: `Problems${problems.length ? ` (${problems.length})` : ''}` },
            ] as Array<{ k: TabKey; label: string }>).map((t) => (
              <button
                key={t.k}
                onClick={() => setTab(t.k)}
                className={`px-2 py-1 text-[11px] rounded transition ${
                  tab === t.k ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={clearTerminal}
            className="p-1.5 rounded hover:bg-gray-200 text-gray-600"
            title="Limpar"
          >
            <Eraser size={16} />
          </button>
        </div>
      </div>

      {open && (
        <div className="h-56 flex flex-col">
          <div ref={outputRef} className="flex-1 overflow-auto px-3 py-2 font-mono text-xs bg-white">
            {tab !== 'problems' && terminalOutput.length === 0 && (
              <div className="text-gray-400">$ aguardando...</div>
            )}

            {tab === 'problems' ? (
              problems.length === 0 ? (
                <div className="text-gray-400">Nenhum problema encontrado.</div>
              ) : (
                problems.map((line, idx) => (
                  <div key={idx} className="whitespace-pre-wrap leading-5 text-red-600">{line}</div>
                ))
              )
            ) : (
              terminalOutput.map((line, idx) => {
                const { text, kind } = formatLine(line);
                const cls =
                  kind === 'error'
                    ? 'text-red-600'
                    : kind === 'warn'
                    ? 'text-amber-600'
                    : kind === 'info'
                    ? 'text-gray-700'
                    : 'text-gray-600';
                return (
                  <div key={idx} className={`whitespace-pre-wrap leading-5 ${cls}`}>
                    {text}
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!running) run(command);
            }}
            className="border-t border-gray-200 bg-gray-50 px-2 py-2 flex items-center gap-2"
          >
            <span className="font-mono text-xs text-gray-500 select-none">$</span>
            <input
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              className="flex-1 bg-white border border-gray-200 rounded-md px-2 py-1 text-xs font-mono text-gray-800 focus:outline-none focus:border-gray-400"
              placeholder={running ? 'Executando...' : 'Digite um comando (ex: npm run dev)'}
              disabled={running}
            />
            <button
              type="submit"
              disabled={running || !command.trim()}
              className="px-2.5 py-1.5 rounded-md bg-gray-900 text-white text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-800 transition flex items-center gap-1"
            >
              <Play size={14} />
              Rodar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
