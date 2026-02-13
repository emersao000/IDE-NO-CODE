// Stack Loader - Carrega templates no Store e WebContainer
import type { FileItem } from '../types';

export interface StackManifest {
  id: string;
  name: string;
  description: string;
  version: string;
  icon: string;
  tags: string[];
  files: string[];
  entryPoint: string;
  scripts: {
    install: string;
    dev: string;
  };
}

// ─────────────────────────────────────────────────────────
// TEMPLATE: React + Vite + Tailwind CSS
// ─────────────────────────────────────────────────────────
export const REACT_VITE_TAILWIND_STACK: FileItem[] = [
  {
    name: 'package.json',
    path: 'package.json',
    language: 'json',
    content: `{
  "name": "arena-project",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "@vitejs/plugin-react": "^4.2.0",
    "vite": "^5.0.0"
  }
}`
  },
  {
    name: 'vite.config.js',
    path: 'vite.config.js',
    language: 'javascript',
    content: `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})`
  },
  {
    name: 'tailwind.config.cjs',
    path: 'tailwind.config.cjs',
    language: 'javascript',
    content: `/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
`
  },
  {
    name: 'postcss.config.cjs',
    path: 'postcss.config.cjs',
    language: 'javascript',
    content: `module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
`
  },
  {
    name: 'index.html',
    path: 'index.html',
    language: 'html',
    content: `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Arena Project</title>
  </head>
  <body class="antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>`
  },
  {
    name: 'main.jsx',
    path: 'src/main.jsx',
    language: 'javascript',
    content: `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)`
  },
  {
    name: 'App.jsx',
    path: 'src/App.jsx',
    language: 'javascript',
    content: `import { useState } from 'react'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
      <div className="text-center space-y-6 p-8">
        <div className="w-16 h-16 bg-gray-900 rounded-2xl flex items-center justify-center mx-auto shadow-lg">
          <span className="text-white text-2xl font-bold">A</span>
        </div>
        
        <h1 className="text-4xl font-bold text-gray-900">
          Arena IDE
        </h1>
        
        <p className="text-gray-600 max-w-md">
          Descreva no chat o que você quer criar. 
          A IA vai gerar o código e você verá o resultado aqui.
        </p>
        
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => setCount(c => c + 1)}
            className="px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition font-medium shadow-md"
          >
            Cliques: {count}
          </button>
          
          <button
            onClick={() => setCount(0)}
            className="px-6 py-3 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium border border-gray-200"
          >
            Resetar
          </button>
        </div>
        
        <p className="text-xs text-gray-400 mt-8">
          React 18 + Vite + Tailwind CSS
        </p>
      </div>
    </div>
  )
}

export default App`
  },
  {
    name: 'index.css',
    path: 'src/index.css',
    language: 'css',
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  color-scheme: light;
}

html, body {
  height: 100%;
}

body {
  margin: 0;
  font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji";
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

@keyframes fade-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-fade-in {
  animation: fade-in .25s ease-out both;
}
`
  },
  {
    name: 'cn.ts',
    path: 'src/utils/cn.ts',
    language: 'typescript',
    content: `// Utility para combinar classes Tailwind condicionalmente
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}`
  },
  {
    name: 'Button.tsx',
    path: 'src/components/Button.tsx',
    language: 'typescript',
    content: `interface ButtonProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  onClick,
  disabled = false,
  className = ''
}: ButtonProps) {
  const baseStyles = 'font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const variants = {
    primary: 'bg-gray-900 text-white hover:bg-gray-800 focus:ring-gray-500',
    secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200 focus:ring-gray-300',
    outline: 'border border-gray-300 text-gray-700 hover:bg-gray-50 focus:ring-gray-300'
  };
  
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };
  
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={\`\${baseStyles} \${variants[variant]} \${sizes[size]} \${disabled ? 'opacity-50 cursor-not-allowed' : ''} \${className}\`}
    >
      {children}
    </button>
  );
}`
  },
  {
    name: 'Card.tsx',
    path: 'src/components/Card.tsx',
    language: 'typescript',
    content: `interface CardProps {
  children: React.ReactNode;
  title?: string;
  className?: string;
}

export default function Card({ children, title, className = '' }: CardProps) {
  return (
    <div className={\`bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden \${className}\`}>
      {title && (
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        </div>
      )}
      <div className="p-6">
        {children}
      </div>
    </div>
  );
}`
  }
];

// ─────────────────────────────────────────────────────────
// FUNÇÕES DE CARREGAMENTO
// ─────────────────────────────────────────────────────────

export type StackId = 'react-vite-tailwind';

const STACKS: Record<StackId, FileItem[]> = {
  'react-vite-tailwind': REACT_VITE_TAILWIND_STACK
};

export function getStack(id: StackId): FileItem[] {
  return STACKS[id] || REACT_VITE_TAILWIND_STACK;
}

export function getDefaultStack(): FileItem[] {
  return REACT_VITE_TAILWIND_STACK;
}

export function getAvailableStacks(): { id: StackId; name: string; icon: string }[] {
  return [
    { id: 'react-vite-tailwind', name: 'React + Vite + Tailwind', icon: '⚛️' }
  ];
}
