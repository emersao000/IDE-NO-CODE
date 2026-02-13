// Planner Agent - Cria plano de execução (API OBRIGATÓRIA)

import type { Plan, AgentTask, AgentContext, IntentType } from './types';
import { callAPIWithJSON } from './apiClient';
import { PLANNER_PROMPT } from './prompts';

function generateTaskId(): string {
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// Planos base para estruturação inicial
function getBasePlan(intent: IntentType, projectType?: string): Plan {
  switch (intent) {
    case 'create_project':
      return getProjectCreationPlan(projectType);
    case 'add_feature':
      return {
        objective: 'Adicionar nova funcionalidade',
        approach: 'Analisar código existente e integrar nova feature',
        estimatedComplexity: 'medium',
        tasks: [
          {
            id: generateTaskId(),
            type: 'analyze',
            title: 'Analisar código atual',
            description: 'Entender estrutura existente',
            status: 'pending'
          },
          {
            id: generateTaskId(),
            type: 'edit_file',
            title: 'Implementar feature',
            description: 'Adicionar a nova funcionalidade ao código',
            status: 'pending',
            data: { path: 'src/App.jsx' }
          }
        ]
      };
    case 'edit_file':
    case 'style':
      return {
        objective: 'Modificar código existente',
        approach: 'Edição focada no que foi solicitado',
        estimatedComplexity: 'simple',
        tasks: [
          {
            id: generateTaskId(),
            type: 'edit_file',
            title: 'Aplicar modificações',
            description: 'Fazer as alterações solicitadas',
            status: 'pending',
            data: { path: 'src/App.jsx' }
          }
        ]
      };
    case 'fix_bug':
      return {
        objective: 'Corrigir problema no código',
        approach: 'Diagnóstico e correção',
        estimatedComplexity: 'medium',
        tasks: [
          {
            id: generateTaskId(),
            type: 'analyze',
            title: 'Diagnosticar problema',
            description: 'Identificar causa do erro',
            status: 'pending'
          },
          {
            id: generateTaskId(),
            type: 'edit_file',
            title: 'Aplicar correção',
            description: 'Corrigir o problema identificado',
            status: 'pending',
            data: { path: 'src/App.jsx' }
          }
        ]
      };
    default:
      return {
        objective: 'Processar solicitação',
        approach: 'Análise e resposta',
        estimatedComplexity: 'simple',
        tasks: [
          {
            id: generateTaskId(),
            type: 'generate_code',
            title: 'Gerar código',
            description: 'Criar código solicitado',
            status: 'pending'
          }
        ]
      };
  }
}

function getProjectCreationPlan(projectType?: string): Plan {
  const baseTasks: AgentTask[] = [
    {
      id: generateTaskId(),
      type: 'plan',
      title: 'Definir arquitetura',
      description: 'Planejar estrutura e componentes',
      status: 'pending'
    },
    {
      id: generateTaskId(),
      type: 'generate_code',
      title: 'Criar aplicação',
      description: 'Implementar código completo',
      status: 'pending',
      data: { path: 'src/App.jsx' }
    }
  ];

  switch (projectType) {
    case 'landing':
      return {
        objective: 'Criar landing page profissional',
        approach: 'Estrutura completa com header, hero, features, CTA e footer',
        estimatedComplexity: 'medium',
        tasks: baseTasks
      };
    case 'todo':
      return {
        objective: 'Criar aplicação de tarefas',
        approach: 'App funcional com CRUD completo',
        estimatedComplexity: 'medium',
        tasks: baseTasks
      };
    case 'dashboard':
      return {
        objective: 'Criar dashboard administrativo',
        approach: 'Painel com sidebar, stats e gráficos',
        estimatedComplexity: 'complex',
        tasks: baseTasks
      };
    case 'login':
      return {
        objective: 'Criar formulário de autenticação',
        approach: 'Interface de login/cadastro com validação',
        estimatedComplexity: 'medium',
        tasks: baseTasks
      };
    default:
      return {
        objective: `Criar ${projectType || 'aplicação'}`,
        approach: 'Desenvolvimento completo com React e Tailwind',
        estimatedComplexity: 'medium',
        tasks: baseTasks
      };
  }
}

export async function createPlan(
  context: AgentContext,
  apiKey: string
): Promise<Plan> {
  const intent = context.intent;
  
  if (!intent) {
    throw new Error('Intent is required to create plan');
  }
  
  // Tenta criar plano via API
  try {
    const contextInfo = `
INTENÇÃO: ${intent.type}
PROJETO: ${intent.entities.projectType || 'não especificado'}
MENSAGEM: ${context.userMessage}
ARQUIVOS EXISTENTES: ${context.currentFiles.map(f => f.name).join(', ') || 'nenhum'}
    `.trim();
    
    const plan = await callAPIWithJSON<Plan>(
      apiKey,
      PLANNER_PROMPT,
      contextInfo,
      0.3
    );
    
    // Adiciona IDs se não existirem
    plan.tasks = plan.tasks.map(task => ({
      ...task,
      id: task.id || generateTaskId(),
      status: task.status || 'pending'
    }));
    
    return plan;
  } catch (error) {
    console.warn('Planning API failed, using base plan:', error);
    return getBasePlan(intent.type, intent.entities.projectType);
  }
}
