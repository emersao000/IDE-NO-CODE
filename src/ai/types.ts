// Tipos do sistema de IA multi-agente

export type IntentType = 
  | 'chat'
  | 'create_project'
  | 'edit_file'
  | 'add_feature'
  | 'fix_bug'
  | 'explain'
  | 'refactor'
  | 'style'
  | 'question';

export interface Intent {
  type: IntentType;
  confidence: number;
  entities: {
    projectType?: string;
    targetFile?: string;
    feature?: string;
    technology?: string;
    action?: string;
  };
  reasoning: string;
}

export type TaskType = 
  | 'create_file'
  | 'edit_file'
  | 'delete_file'
  | 'analyze'
  | 'plan'
  | 'generate_code'
  | 'style'
  | 'review';

export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface AgentTask {
  id: string;
  type: TaskType;
  title: string;
  description: string;
  status: TaskStatus;
  data?: {
    path?: string;
    content?: string;
    prompt?: string;
    changes?: string;
  };
  result?: {
    success: boolean;
    output?: string;
    error?: string;
  };
}

export interface Plan {
  objective: string;
  approach: string;
  tasks: AgentTask[];
  estimatedComplexity: 'simple' | 'medium' | 'complex';
}

export interface FileOperation {
  type: 'create' | 'update' | 'delete';
  path: string;
  content?: string;
  language?: string;
}

export interface AgentContext {
  userMessage: string;
  conversationHistory: Array<{ role: string; content: string }>;
  currentFiles: Array<{ name: string; content: string }>;
  intent?: Intent;
  plan?: Plan;
  images?: string[];
}

export interface AgentResponse {
  thinking: string;
  message: string;
  files?: FileOperation[];
  tasks?: AgentTask[];
}

export interface StreamCallbacks {
  onThinking: (text: string) => void;
  onActivity: (activity: string) => void;
  onTask: (task: { id: string; title: string; status: string }) => void;
  onTaskUpdate: (taskId: string, status: string) => void;
  onFile: (file: FileOperation) => void;
  onMessage: (message: string) => void;
  onComplete: () => void;
  onError: (error: string) => void;
}
