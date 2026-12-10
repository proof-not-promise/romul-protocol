import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const kit = fileURLToPath(new URL('../../', import.meta.url))

export default defineConfig({
  root,
  plugins: [react()],
  server: {
    port: 3300,
    fs: { allow: [kit] }
  },
  resolve: {
    alias: { '@kit': `${kit}src` },
    dedupe: [
      'react',
      'react-dom',
      'wagmi',
      'viem',
      'ethers',
      '@tanstack/react-query',
      '@reown/appkit',
      '@reown/appkit-adapter-wagmi'
    ]
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 4000
  },
  optimizeDeps: {
    include: ['wagmi', 'viem', '@reown/appkit', '@reown/appkit-adapter-wagmi']
  }
})
