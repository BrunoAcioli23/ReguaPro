import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

const src = (p: string) => fileURLToPath(new URL(`./src/${p}`, import.meta.url))

export default defineConfig(({ mode }) => {
  // `npm run demo`: troca o Firebase por um banco falso no navegador, com dados fictícios.
  // Só existe neste modo; o build de produção usa o Firebase de verdade.
  const demo = mode === 'demo'
  if (demo && process.argv.includes('build')) throw new Error('O modo demonstração é só para rodar local (npm run demo).')

  return {
    plugins: [react(), tailwindcss()],
    build: {
      rolldownOptions: {
        output: {
          // Firebase muda pouco: em chunk separado fica no cache do navegador entre deploys.
          codeSplitting: {
            groups: [
              { name: 'firebase', test: /node_modules[\/](@firebase|firebase)[\/]/ },
              { name: 'react', test: /node_modules[\/](react|react-dom|react-router|scheduler)[\/]/ },
            ],
          },
        },
      },
      chunkSizeWarningLimit: 700,
    },
    resolve: {
      alias: [
        ...(demo
          ? [
              { find: /^firebase\/app$/, replacement: src('demo/app.ts') },
              { find: /^firebase\/auth$/, replacement: src('demo/auth.ts') },
              { find: /^firebase\/firestore$/, replacement: src('demo/firestore.ts') },
              { find: /^firebase\/storage$/, replacement: src('demo/storage.ts') },
            ]
          : []),
        { find: /^@\//, replacement: src('') },
      ],
    },
  }
})
