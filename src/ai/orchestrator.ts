import type { AgentContext } from './types';
import { detectIntent } from './intentDetector';
import { createPlan } from './planner';
import { generateSingleFile } from './coder';
import { generateChatResponseStreaming, explainConceptStreaming } from './chatAgent';
import { useStore } from '../store';
import { writeFile } from '../webcontainer/manager';
import type { FileAction } from '../types';

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function msgId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

// ──────────────────────────────────────────────────
// ORQUESTRADOR PRINCIPAL
// ──────────────────────────────────────────────────
export async function processUserMessage(
  userMessage: string,
  images: string[] = []
): Promise<void> {
  const store = useStore.getState();
  const apiKey = store.apiKey;

  // Sem API key
  if (!apiKey) {
    store.addMessage({
      id: msgId(), role: 'user', type: 'text',
      content: userMessage,
      images: images.length > 0 ? images : undefined,
      timestamp: Date.now()
    });
    store.addMessage({
      id: msgId(), role: 'assistant', type: 'text',
      content: '⚠️ **API Key não configurada**\n\nConfigure sua API Key do DeepSeek em ⚙️ para começar.',
      timestamp: Date.now()
    });
    return;
  }

  store.setIsProcessing(true);

  // 1. Mensagem do usuário
  store.addMessage({
    id: msgId(), role: 'user', type: 'text',
    content: userMessage,
    images: images.length > 0 ? images : undefined,
    timestamp: Date.now()
  });

  // 2. Placeholder para pensamento
  const thinkingId = msgId();
  store.addMessage({
    id: thinkingId, role: 'assistant', type: 'text',
    content: '', isThinking: true,
    timestamp: Date.now()
  });

  try {
    // 3. Detectar intenção
    const context: AgentContext = {
      userMessage,
      conversationHistory: store.messages
        .filter(m => m.type === 'text' && m.content)
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content })),
      currentFiles: store.files.map(f => ({ name: f.name, content: f.content })),
      images
    };

    const intent = await detectIntent(userMessage, apiKey);
    context.intent = intent;

    // 4. Rotear
    switch (intent.type) {
      case 'chat':
        await handleChat(thinkingId, context, apiKey);
        break;
      case 'question':
      case 'explain':
        await handleExplanation(thinkingId, context, apiKey);
        break;
      case 'create_project':
      case 'add_feature':
      case 'edit_file':
      case 'fix_bug':
      case 'refactor':
      case 'style':
        await handleCoding(thinkingId, context, apiKey);
        break;
      default:
        await handleChat(thinkingId, context, apiKey);
    }

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido';
    useStore.getState().updateMessage(thinkingId, {
      content: `❌ Ocorreu um erro: ${errorMsg}`,
      isThinking: false, isStreaming: false
    });
  } finally {
    useStore.getState().setIsProcessing(false);
  }
}


// ──────────────────────────────────────────────────
// CHAT - streaming de pensamento e resposta
// ──────────────────────────────────────────────────
async function handleChat(
  assistantId: string,
  context: AgentContext,
  apiKey: string
): Promise<void> {
  await generateChatResponseStreaming(
    context.userMessage,
    context.conversationHistory,
    apiKey,
    {
      onThinking: (chunk) => {
        const msg = useStore.getState().messages.find(m => m.id === assistantId);
        useStore.getState().updateMessage(assistantId, {
          thinking: (msg?.thinking || '') + chunk,
          isThinking: true
        });
      },
      onContent: (chunk) => {
        const msg = useStore.getState().messages.find(m => m.id === assistantId);
        useStore.getState().updateMessage(assistantId, {
          content: (msg?.content || '') + chunk,
          isThinking: false,
          isStreaming: true
        });
      },
      onDone: () => {
        useStore.getState().updateMessage(assistantId, {
          isThinking: false, isStreaming: false
        });
      }
    }
  );
}

async function handleExplanation(
  assistantId: string,
  context: AgentContext,
  apiKey: string
): Promise<void> {
  await explainConceptStreaming(
    context.userMessage,
    apiKey,
    {
      onThinking: (chunk) => {
        const msg = useStore.getState().messages.find(m => m.id === assistantId);
        useStore.getState().updateMessage(assistantId, {
          thinking: (msg?.thinking || '') + chunk,
          isThinking: true
        });
      },
      onContent: (chunk) => {
        const msg = useStore.getState().messages.find(m => m.id === assistantId);
        useStore.getState().updateMessage(assistantId, {
          content: (msg?.content || '') + chunk,
          isThinking: false,
          isStreaming: true
        });
      },
      onDone: () => {
        useStore.getState().updateMessage(assistantId, {
          isThinking: false, isStreaming: false
        });
      }
    }
  );
}


// ──────────────────────────────────────────────────
// CODING - Cria arquivos UM POR UM
// ──────────────────────────────────────────────────
async function handleCoding(
  thinkingId: string,
  context: AgentContext,
  apiKey: string
): Promise<void> {
  const s = () => useStore.getState();

  // FASE 1: Pensamento
  try {
    await generateChatResponseStreaming(
      `Analise brevemente: "${context.userMessage}". Pense passo a passo em poucas linhas.`,
      [],
      apiKey,
      {
        onThinking: (chunk) => {
          const msg = s().messages.find(m => m.id === thinkingId);
          s().updateMessage(thinkingId, {
            thinking: (msg?.thinking || '') + chunk,
            isThinking: true
          });
        },
        onContent: () => {},
        onDone: () => {}
      }
    );
  } catch {
    // continua sem pensamento
  }

  s().updateMessage(thinkingId, { isThinking: false });

  // FASE 2: Plano
  const plan = await createPlan(context, apiKey);
  context.plan = plan;

  const planId = msgId();
  s().addMessage({
    id: planId, role: 'assistant', type: 'plan',
    content: plan.objective,
    plan: plan.tasks.map(t => t.title),
    timestamp: Date.now()
  });

  await delay(300);

  // FASE 3: Determinar arquivos a criar
  // IMPORTANTE: já existe uma stack React+Vite+Tailwind (Tailwind via CDN no index.html).
  // Para evitar quebrar CSS/stack, não permitimos que a IA recrie arquivos base.
  const BASE_FILES = new Set([
    'package.json',
    'vite.config.js',
    'index.html',
    'src/main.jsx'
  ]);

  const filesToCreate: string[] = [];

  for (const task of plan.tasks) {
    const title = task.title.toLowerCase();

    // Só permitimos mexer nesses arquivos quando fizer sentido
    if (title.includes('app.jsx') || title.includes('app.tsx') || title.includes('componente principal') || title.includes('app principal')) {
      filesToCreate.push('src/App.jsx');
    } else if (title.includes('index.css') || title.includes('estilos') || title.includes('css')) {
      filesToCreate.push('src/index.css');
    } else if (task.type === 'create_file' && task.data?.path) {
      filesToCreate.push(task.data.path);
    }
  }

  // Se não encontrou arquivos específicos, sempre edita o App
  if (filesToCreate.length === 0) {
    filesToCreate.push('src/App.jsx');
  }

  // Remover duplicatas e bloquear arquivos base
  const uniqueFiles = [...new Set(filesToCreate)].filter((p) => !BASE_FILES.has(p));

  // Se filtrou tudo (ex: o plano tentou criar index.html), cai no App
  if (uniqueFiles.length === 0) uniqueFiles.push('src/App.jsx');

  // FASE 4: Criar mensagem de ações (começa vazia)
  const actionsId = msgId();
  const fileActions: FileAction[] = [];
  
  s().addMessage({
    id: actionsId, role: 'assistant', type: 'actions',
    content: '', fileActions: [],
    timestamp: Date.now()
  });

  // FASE 5: Gerar cada arquivo UM POR UM
  const createdFiles: { path: string; content: string }[] = [];

  for (const filePath of uniqueFiles) {
    // Adiciona ação como "running"
    fileActions.push({
      type: 'create',
      path: filePath,
      status: 'running',
      content: undefined
    });
    s().updateMessage(actionsId, { fileActions: [...fileActions] });

    await delay(200);

    try {
      // Gera o arquivo
      const generated = await generateSingleFile(
        context.userMessage,
        filePath,
        [...context.currentFiles, ...createdFiles.map(f => ({ name: f.path, content: f.content }))],
        apiKey
      );

      // Atualiza para "done" com conteúdo
      const actionIndex = fileActions.length - 1;
      fileActions[actionIndex] = {
        type: 'create',
        path: filePath,
        status: 'done',
        content: generated.content
      };
      s().updateMessage(actionsId, { fileActions: [...fileActions] });

      // Adiciona ao store
      const fileName = filePath.split('/').pop() || filePath;
      s().addFile({
        name: fileName,
        path: filePath,
        content: generated.content,
        language: generated.language
      });

      // Escreve no WebContainer
      try {
        await writeFile(filePath, generated.content);
      } catch (e) {
        console.error('WebContainer write error:', e);
      }

      createdFiles.push({ path: filePath, content: generated.content });

    } catch (error) {
      // Marca como erro
      const actionIndex = fileActions.length - 1;
      fileActions[actionIndex].status = 'error';
      s().updateMessage(actionsId, { fileActions: [...fileActions] });
    }

    await delay(100);
  }

  // FASE 6: Mensagem final
  const successCount = fileActions.filter(a => a.status === 'done').length;
  const fileList = fileActions.filter(a => a.status === 'done').map(a => `\`${a.path}\``).join(', ');

  s().updateMessage(thinkingId, {
    content: successCount > 0
      ? `✅ **Pronto!** ${successCount} arquivo${successCount > 1 ? 's' : ''} criado${successCount > 1 ? 's' : ''}: ${fileList}\n\nClique em **Preview** para ver o resultado ou expanda os arquivos acima para ver o código.`
      : '❌ Não foi possível criar os arquivos. Tente novamente.',
    isThinking: false,
    isStreaming: false
  });
}
