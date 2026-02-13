// Coder Agent - Gera código UM ARQUIVO POR VEZ

import { callAPI } from './apiClient';
import { CODER_PROMPT } from './prompts';

export interface GeneratedFile {
  path: string;
  content: string;
  language: string;
}

function getLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() || 'jsx';
  if (ext === 'json') return 'json';
  if (ext === 'css') return 'css';
  if (ext === 'html') return 'html';
  if (ext === 'ts' || ext === 'tsx') return 'typescript';
  return 'javascript';
}

// Gera UM único arquivo
export async function generateSingleFile(
  prompt: string,
  filePath: string,
  existingFiles: { name: string; content: string }[],
  apiKey: string
): Promise<GeneratedFile> {
  const lang = getLanguage(filePath);
  const isJsx = lang === 'javascript' || lang === 'typescript';
  
  const contextFiles = existingFiles
    .slice(0, 3)
    .map(f => `// ${f.name}\n${f.content.slice(0, 500)}`)
    .join('\n\n');

  const userPrompt = `
Crie APENAS o arquivo: ${filePath}

Contexto do projeto:
${prompt}

${contextFiles ? `Arquivos existentes:\n${contextFiles}` : ''}

IMPORTANTE:
- Retorne APENAS o conteúdo do arquivo ${filePath}
- NÃO inclua blocos de markdown (\`\`\`)
- NÃO inclua explicações
- Código limpo e funcional
- Use Tailwind CSS para estilos
${isJsx ? '- Use JSX com export default' : ''}
`.trim();

  const response = await callAPI(
    apiKey,
    [
      { role: 'system', content: CODER_PROMPT },
      { role: 'user', content: userPrompt }
    ],
    { maxTokens: 4000, temperature: 0.7 }
  );

  // Limpar markdown se presente
  let content = response.content;
  if (content.startsWith('```')) {
    content = content.replace(/^```\w*\n?/, '').replace(/\n?```$/, '');
  }
  content = content.trim();

  return {
    path: filePath,
    content,
    language: lang
  };
}

// Edita um arquivo existente
export async function editCode(
  instructions: string,
  currentCode: string,
  apiKey: string
): Promise<string> {
  const userPrompt = `
CÓDIGO ATUAL:
\`\`\`jsx
${currentCode}
\`\`\`

INSTRUÇÕES:
${instructions}

Retorne o código completo modificado. Apenas o código, sem explicações.
`.trim();

  const response = await callAPI(
    apiKey,
    [
      { role: 'system', content: CODER_PROMPT },
      { role: 'user', content: userPrompt }
    ],
    { maxTokens: 4000, temperature: 0.3 }
  );

  let code = response.content;
  if (code.startsWith('```')) {
    code = code.replace(/^```\w*\n?/, '').replace(/\n?```$/, '');
  }
  return code.trim();
}

// Para compatibilidade
export async function generateCode(): Promise<never[]> {
  return [];
}
