import { create } from 'zustand';
import type { AppState, FileItem, ChatMessage } from './types';
import { getDefaultStack } from './stacks/loader';

// Carrega a stack padrão
const initialFiles = getDefaultStack();

export const useStore = create<AppState>((set) => ({
  // Files - carrega a stack por padrão
  files: initialFiles,
  activeFile: initialFiles.length > 0 ? initialFiles[0].path : null,
  
  // Chat
  messages: [],
  isProcessing: false,
  
  // UI
  viewMode: 'preview',
  showSettings: false,
  apiKey: '',
  isApiConnected: false,
  
  // WebContainer
  previewUrl: null,
  terminalOutput: [],
  isContainerReady: false,
  terminalOpen: false,

  // File Actions
  setFiles: (files: FileItem[]) => set({ files }),
  
  addFile: (file: FileItem) => set((state) => {
    // Verifica se já existe
    const exists = state.files.some(f => f.path === file.path);
    if (exists) {
      // Atualiza o existente
      return {
        files: state.files.map(f => f.path === file.path ? { ...f, content: file.content } : f),
        activeFile: file.path
      };
    }
    // Adiciona novo
    return {
      files: [...state.files, file],
      activeFile: file.path
    };
  }),

  updateFile: (path: string, content: string) => set((state) => ({
    files: state.files.map((f) => 
      f.path === path ? { ...f, content } : f
    )
  })),

  deleteFile: (path: string) => set((state) => ({
    files: state.files.filter((f) => f.path !== path),
    activeFile: state.activeFile === path 
      ? (state.files.find(f => f.path !== path)?.path || null)
      : state.activeFile
  })),

  setActiveFile: (path: string | null) => set({ activeFile: path }),

  // Chat Actions
  addMessage: (message: ChatMessage) => set((state) => ({
    messages: [...state.messages, message]
  })),

  updateMessage: (id: string, updates: Partial<ChatMessage>) => set((state) => ({
    messages: state.messages.map((m) =>
      m.id === id ? { ...m, ...updates } : m
    )
  })),

  updateLastMessage: (content: string) => set((state) => ({
    messages: state.messages.map((m, i) =>
      i === state.messages.length - 1 ? { ...m, content } : m
    )
  })),

  updateLastMessageThinking: (thinking: string) => set((state) => ({
    messages: state.messages.map((m, i) =>
      i === state.messages.length - 1 ? { ...m, thinking } : m
    )
  })),

  setLastMessageThinking: (isThinking: boolean) => set((state) => ({
    messages: state.messages.map((m, i) =>
      i === state.messages.length - 1 ? { ...m, isThinking } : m
    )
  })),

  setLastMessageStreaming: (isStreaming: boolean) => set((state) => ({
    messages: state.messages.map((m, i) =>
      i === state.messages.length - 1 ? { ...m, isStreaming } : m
    )
  })),

  appendToLastMessage: (chunk: string) => set((state) => ({
    messages: state.messages.map((m, i) =>
      i === state.messages.length - 1 ? { ...m, content: m.content + chunk } : m
    )
  })),

  setIsProcessing: (processing: boolean) => set({ isProcessing: processing }),

  // UI Actions
  setViewMode: (mode) => set({ viewMode: mode }),
  setShowSettings: (show: boolean) => set({ showSettings: show }),
  setApiKey: (key: string) => set({ apiKey: key, isApiConnected: key.length > 0 }),

  setIsApiConnected: (connected: boolean) => set({ isApiConnected: connected }),

  // WebContainer Actions
  setPreviewUrl: (url: string | null) => set({ previewUrl: url }),
  addTerminalOutput: (line: string) => set((state) => {
    // Filtra/controla sequências ANSI comuns (ex: spinner do npm) para não poluir o UI.
    // Remove ESC[...] e alguns controles como CR (\r).
    const cleaned = line
      .replace(/\r/g, '')
      .replace(/\u001b\[[0-9;]*[A-Za-z]/g, '');

    const next = [...state.terminalOutput, cleaned]
      .filter((l) => l !== '')
      .slice(-2000);

    return { terminalOutput: next };
  }),
  clearTerminal: () => set({ terminalOutput: [] }),
  setContainerReady: (ready: boolean) => set({ isContainerReady: ready }),
  setTerminalOpen: (open: boolean) => set({ terminalOpen: open })
}));
