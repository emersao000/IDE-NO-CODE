// Task Manager - Utilitários para tarefas (o orchestrator agora executa diretamente)

import type { AgentTask, TaskStatus } from './types';

// Cria tarefas a partir do plano
export function createTasksFromPlan(tasks: AgentTask[]): AgentTask[] {
  return tasks.map(task => ({
    ...task,
    status: 'pending' as TaskStatus
  }));
}

// Calcula progresso das tarefas
export function calculateProgress(tasks: AgentTask[]): {
  total: number;
  completed: number;
  percentage: number;
} {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'completed').length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  
  return { total, completed, percentage };
}
