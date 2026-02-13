// Intent Detector Agent - Classifica a intenção do usuário (API OBRIGATÓRIA)

import type { Intent, IntentType } from './types';
import { callAPIWithJSON } from './apiClient';
import { INTENT_DETECTOR_PROMPT } from './prompts';

// Palavras-chave para detecção local rápida (complementa API)
const INTENT_KEYWORDS: Record<IntentType, string[]> = {
  chat: [
    'oi', 'olá', 'ola', 'hey', 'bom dia', 'boa tarde', 'boa noite',
    'tudo bem', 'obrigado', 'obrigada', 'valeu', 'brigado', 'tchau',
    'até mais', 'fala', 'eai', 'e ai', 'blz', 'beleza'
  ],
  create_project: [
    'crie', 'criar', 'cria', 'faça', 'faca', 'fazer', 'gere', 'gerar',
    'construa', 'construir', 'desenvolva', 'desenvolver', 'monte',
    'landing page', 'página', 'pagina', 'site', 'aplicação', 'aplicacao',
    'app', 'dashboard', 'painel', 'formulário', 'formulario', 'todo list',
    'lista de tarefas', 'ecommerce', 'loja', 'blog', 'portfolio'
  ],
  edit_file: [
    'edite', 'editar', 'modifique', 'modificar', 'altere', 'alterar',
    'atualize', 'atualizar', 'no arquivo', 'no app.tsx', 'no código'
  ],
  add_feature: [
    'adicione', 'adicionar', 'inclua', 'incluir', 'coloque', 'colocar',
    'insira', 'inserir', 'acrescente', 'acrescentar', 'ponha', 'por',
    'botão', 'botao', 'campo', 'input', 'seção', 'secao', 'modal'
  ],
  fix_bug: [
    'corrija', 'corrigir', 'conserte', 'consertar', 'fix', 'fixar',
    'erro', 'bug', 'problema', 'não funciona', 'quebrado', 'travando'
  ],
  explain: [
    'explique', 'explicar', 'me explica', 'o que é', 'o que significa',
    'como funciona', 'qual a diferença', 'por que', 'porque'
  ],
  refactor: [
    'refatore', 'refatorar', 'melhore', 'melhorar', 'otimize', 'otimizar',
    'limpe', 'limpar', 'organize', 'organizar', 'simplifique'
  ],
  style: [
    'mude a cor', 'mudar cor', 'estilo', 'visual', 'aparência', 'aparencia',
    'design', 'tema', 'layout', 'fonte', 'tamanho', 'espaçamento',
    'margem', 'padding', 'sombra', 'borda', 'redondo', 'arredondado'
  ],
  question: [
    'como', 'qual', 'quais', 'quando', 'onde', 'posso', 'dá pra',
    'é possível', 'existe', 'tem como', 'você sabe', 'voce sabe'
  ]
};

const PROJECT_KEYWORDS: Record<string, string[]> = {
  landing: ['landing', 'página inicial', 'pagina inicial', 'home', 'institucional'],
  todo: ['todo', 'tarefa', 'tarefas', 'lista', 'checklist', 'to-do'],
  dashboard: ['dashboard', 'painel', 'admin', 'administrativo', 'gestão', 'gestao'],
  login: ['login', 'cadastro', 'autenticação', 'autenticacao', 'signin', 'signup', 'registro'],
  form: ['formulário', 'formulario', 'form', 'contato', 'inscrição', 'inscricao'],
  ecommerce: ['ecommerce', 'loja', 'shop', 'carrinho', 'produto', 'produtos'],
  blog: ['blog', 'artigo', 'artigos', 'post', 'posts', 'notícias', 'noticias'],
  portfolio: ['portfolio', 'portfólio', 'galeria', 'trabalhos', 'projetos'],
  calculator: ['calculadora', 'calculator', 'calcular', 'cálculo', 'calculo'],
  weather: ['clima', 'weather', 'tempo', 'previsão', 'previsao', 'temperatura']
};

function detectLocalIntent(message: string): Intent {
  const lowerMessage = message.toLowerCase().trim();
  
  // Detectar tipo de intenção
  let detectedType: IntentType = 'chat';
  let maxScore = 0;
  
  for (const [type, keywords] of Object.entries(INTENT_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (lowerMessage.includes(keyword)) {
        score++;
      }
    }
    if (score > maxScore) {
      maxScore = score;
      detectedType = type as IntentType;
    }
  }
  
  // Extrair entidades
  let projectType: string | undefined;
  for (const [type, keywords] of Object.entries(PROJECT_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerMessage.includes(keyword)) {
        projectType = type;
        break;
      }
    }
    if (projectType) break;
  }
  
  // Detectar ação
  let action: string | undefined;
  if (lowerMessage.match(/\b(cri|fa[çz]|ger|constru|desenvolv)/)) action = 'criar';
  else if (lowerMessage.match(/\b(adicion|inclu|coloc|insir)/)) action = 'adicionar';
  else if (lowerMessage.match(/\b(edit|modific|alter|atualiz)/)) action = 'editar';
  else if (lowerMessage.match(/\b(corrij|consert|fix)/)) action = 'corrigir';
  else if (lowerMessage.match(/\b(explic|ensina)/)) action = 'explicar';
  else if (lowerMessage.match(/\b(mud|troc)/)) action = 'mudar';
  
  // Calcular confiança
  const confidence = maxScore > 0 ? Math.min(0.5 + (maxScore * 0.15), 0.95) : 0.3;
  
  // Construir reasoning
  let reasoning = '';
  if (detectedType === 'chat') {
    reasoning = 'Mensagem parece ser conversa casual ou saudação';
  } else if (detectedType === 'create_project') {
    reasoning = `Pedido para criar ${projectType || 'aplicação'} detectado`;
  } else if (detectedType === 'add_feature') {
    reasoning = 'Pedido para adicionar funcionalidade';
  } else if (detectedType === 'style') {
    reasoning = 'Pedido para modificar aparência visual';
  } else {
    reasoning = `Detectado como ${detectedType} baseado em palavras-chave`;
  }
  
  return {
    type: detectedType,
    confidence,
    entities: {
      projectType,
      action
    },
    reasoning
  };
}

export async function detectIntent(
  message: string,
  apiKey: string
): Promise<Intent> {
  // Primeiro faz detecção local (rápida)
  const localIntent = detectLocalIntent(message);
  
  // Se confiança muito alta, usa local para ganhar velocidade
  if (localIntent.confidence > 0.9) {
    return localIntent;
  }
  
  // Usa API para melhor detecção
  try {
    const apiIntent = await callAPIWithJSON<Intent>(
      apiKey,
      INTENT_DETECTOR_PROMPT,
      message,
      0.1 // baixa temperatura para consistência
    );
    
    return {
      ...apiIntent,
      confidence: Math.max(apiIntent.confidence, localIntent.confidence)
    };
  } catch (error) {
    console.warn('Intent detection API failed, using local:', error);
    return localIntent;
  }
}
