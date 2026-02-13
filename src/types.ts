export interface FileItem {
  name: string;
  path: string;
  content: string;
  language: string;
}

export interface FileAction {
  type: 'read' | 'create' | 'edit' | 'delete';
  path: string;
  content?: string;
  status: 'pending' | 'running' | 'done' | 'error';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  type: 'text' | 'status' | 'plan' | 'actions';
  content: string;
  thinking?: string;
  isThinking?: boolean;
  isStreaming?: boolean;
  images?: string[];
  fileActions?: FileAction[];
  plan?: string[];
  timestamp: number;
}

export interface Task {
  id: string;
  title: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
}

export type ViewMode = 'code' | 'preview';

export interface AppState {
  // Files
  files: FileItem[];
  activeFile: string | null;
  
  // Chat
  messages: ChatMessage[];
  isProcessing: boolean;
  
  // UI
  viewMode: ViewMode;
  showSettings: boolean;
  apiKey: string;
  isApiConnected: boolean;
  
  // WebContainer
  previewUrl: string | null;
  terminalOutput: string[];
  isContainerReady: boolean;
  terminalOpen: boolean;
  
  // Actions
  setFiles: (files: FileItem[]) => void;
  addFile: (file: FileItem) => void;
  updateFile: (path: string, content: string) => void;
  deleteFile: (path: string) => void;
  setActiveFile: (path: string | null) => void;
  
  addMessage: (message: ChatMessage) => void;
  updateMessage: (id: string, updates: Partial<ChatMessage>) => void;
  updateLastMessage: (content: string) => void;
  updateLastMessageThinking: (thinking: string) => void;
  setLastMessageThinking: (isThinking: boolean) => void;
  setLastMessageStreaming: (isStreaming: boolean) => void;
  appendToLastMessage: (chunk: string) => void;
  setIsProcessing: (processing: boolean) => void;
  
  setViewMode: (mode: ViewMode) => void;
  setShowSettings: (show: boolean) => void;
  setApiKey: (key: string) => void;
  setIsApiConnected: (connected: boolean) => void;
  
  setPreviewUrl: (url: string | null) => void;
  addTerminalOutput: (line: string) => void;
  clearTerminal: () => void;
  setContainerReady: (ready: boolean) => void;
  setTerminalOpen: (open: boolean) => void;
}
