// Cliente de API para DeepSeek com suporte a streaming

export interface APIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface StreamingCallbacks {
  onThinking?: (chunk: string) => void;
  onContent?: (chunk: string) => void;
  onDone?: () => void;
}

export interface APIResponse {
  content: string;
  thinking?: string;
  finishReason?: string;
}

export async function callAPIStreaming(
  apiKey: string,
  messages: APIMessage[],
  callbacks: StreamingCallbacks,
  options: {
    maxTokens?: number;
    temperature?: number;
  } = {}
): Promise<APIResponse> {
  const { maxTokens = 4000, temperature = 0.7 } = options;

  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'deepseek-reasoner',
      messages,
      stream: true,
      max_tokens: maxTokens,
      temperature
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API Error: ${response.status} - ${errorText}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('No response body');
  }

  const decoder = new TextDecoder();
  let fullContent = '';
  let fullThinking = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      
      const data = line.slice(6).trim();
      if (data === '[DONE]') {
        callbacks.onDone?.();
        break;
      }

      try {
        const json = JSON.parse(data);
        const delta = json.choices?.[0]?.delta;
        
        if (delta) {
          // DeepSeek Reasoner usa reasoning_content para pensamento
          if (delta.reasoning_content) {
            fullThinking += delta.reasoning_content;
            callbacks.onThinking?.(delta.reasoning_content);
          }
          
          // Conteúdo normal
          if (delta.content) {
            fullContent += delta.content;
            callbacks.onContent?.(delta.content);
          }
        }
      } catch {
        // Skip invalid JSON
      }
    }
  }

  callbacks.onDone?.();
  return { content: fullContent, thinking: fullThinking };
}

// Versão sem streaming para chamadas simples
export async function callAPI(
  apiKey: string,
  messages: APIMessage[],
  options: {
    stream?: boolean;
    maxTokens?: number;
    temperature?: number;
    onChunk?: (chunk: string) => void;
  } = {}
): Promise<APIResponse> {
  const { 
    stream = false, 
    maxTokens = 4000, 
    temperature = 0.7,
    onChunk 
  } = options;

  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      stream,
      max_tokens: maxTokens,
      temperature
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API Error: ${response.status} - ${errorText}`);
  }

  if (stream && response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(l => l.startsWith('data: '));

      for (const line of lines) {
        const data = line.slice(6);
        if (data === '[DONE]') break;

        try {
          const json = JSON.parse(data);
          const content = json.choices?.[0]?.delta?.content || '';
          if (content) {
            fullContent += content;
            onChunk?.(content);
          }
        } catch {
          // Skip invalid JSON
        }
      }
    }

    return { content: fullContent };
  } else {
    const json = await response.json();
    return {
      content: json.choices?.[0]?.message?.content || '',
      finishReason: json.choices?.[0]?.finish_reason
    };
  }
}

export async function callAPIWithJSON<T>(
  apiKey: string,
  systemPrompt: string,
  userMessage: string,
  temperature = 0.3
): Promise<T> {
  const response = await callAPI(apiKey, [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userMessage }
  ], { temperature });

  // Extrair JSON da resposta
  let jsonStr = response.content.trim();
  
  // Remove markdown code blocks se existirem
  if (jsonStr.startsWith('```json')) {
    jsonStr = jsonStr.slice(7);
  } else if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.slice(3);
  }
  if (jsonStr.endsWith('```')) {
    jsonStr = jsonStr.slice(0, -3);
  }
  
  jsonStr = jsonStr.trim();

  try {
    return JSON.parse(jsonStr) as T;
  } catch {
    throw new Error(`Failed to parse JSON: ${jsonStr.slice(0, 200)}`);
  }
}
