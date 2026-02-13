// Chat Agent - Respostas conversacionais com streaming (API OBRIGATÓRIA)

import { callAPIStreaming } from './apiClient';
import { CHAT_PROMPT, EXPLAINER_PROMPT } from './prompts';
import { useStore } from '../store';

interface ChatStreamCallbacks {
  onThinking: (chunk: string) => void;
  onContent: (chunk: string) => void;
  onDone: () => void;
}

export async function generateChatResponseStreaming(
  message: string,
  conversationHistory: Array<{ role: string; content: string }>,
  apiKey: string,
  callbacks: ChatStreamCallbacks
): Promise<void> {
  const store = useStore.getState();

  // Marca que está pensando
  store.setLastMessageThinking(true);
  
  const messages = [
    { role: 'system' as const, content: CHAT_PROMPT },
    ...conversationHistory.slice(-5).map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content
    })),
    { role: 'user' as const, content: message }
  ];

  try {
    await callAPIStreaming(apiKey, messages, {
      onThinking: (chunk) => {
        callbacks.onThinking(chunk);
      },
      onContent: (chunk) => {
        // Quando começa o content, para de pensar
        store.setLastMessageThinking(false);
        store.setLastMessageStreaming(true);
        callbacks.onContent(chunk);
      },
      onDone: () => {
        store.setLastMessageThinking(false);
        store.setLastMessageStreaming(false);
        callbacks.onDone();
      }
    }, {
      maxTokens: 2000,
      temperature: 0.7
    });
  } catch (error) {
    store.setLastMessageThinking(false);
    store.setLastMessageStreaming(false);
    throw error;
  }
}

export async function explainConceptStreaming(
  concept: string,
  apiKey: string,
  callbacks: ChatStreamCallbacks
): Promise<void> {
  const store = useStore.getState();

  store.setLastMessageThinking(true);
  
  const messages = [
    { role: 'system' as const, content: EXPLAINER_PROMPT },
    { role: 'user' as const, content: `Explique: ${concept}` }
  ];

  try {
    await callAPIStreaming(apiKey, messages, {
      onThinking: callbacks.onThinking,
      onContent: (chunk) => {
        store.setLastMessageThinking(false);
        store.setLastMessageStreaming(true);
        callbacks.onContent(chunk);
      },
      onDone: () => {
        store.setLastMessageThinking(false);
        store.setLastMessageStreaming(false);
        callbacks.onDone();
      }
    }, {
      maxTokens: 2000,
      temperature: 0.5
    });
  } catch (error) {
    store.setLastMessageThinking(false);
    store.setLastMessageStreaming(false);
    throw error;
  }
}

// Exporta versões sem streaming para compatibilidade
export async function generateChatResponse(
  message: string,
  conversationHistory: Array<{ role: string; content: string }>,
  apiKey: string
): Promise<string> {
  return new Promise((resolve, reject) => {
    let result = '';
    generateChatResponseStreaming(
      message,
      conversationHistory,
      apiKey,
      {
        onThinking: () => {},
        onContent: (chunk) => { result += chunk; },
        onDone: () => resolve(result)
      }
    ).catch(reject);
  });
}

export async function explainConcept(
  concept: string,
  apiKey: string
): Promise<string> {
  return new Promise((resolve, reject) => {
    let result = '';
    explainConceptStreaming(
      concept,
      apiKey,
      {
        onThinking: () => {},
        onContent: (chunk) => { result += chunk; },
        onDone: () => resolve(result)
      }
    ).catch(reject);
  });
}
