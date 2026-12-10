import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3200
  },
  build: {
    outDir: 'dist'
  },
  optimizeDeps: {
    include: ['wagmi', 'viem', '@reown/appkit', '@reown/appkit-adapter-wagmi']
  }
})
