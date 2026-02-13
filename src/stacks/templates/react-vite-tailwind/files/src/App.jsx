import { useState } from 'react'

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
            className="px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition font-medium shadow-md hover:shadow-lg"
          >
            Cliques: {count}
          </button>
          
          <button
            onClick={() => setCount(0)}
            className="px-6 py-3 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium border border-gray-200 shadow-sm"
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

export default App
