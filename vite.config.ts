import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { pageInfo } from './scripts/page-info.ts'

export default defineConfig({
  server: {
    // Wait until a file is fully saved. Otherwise an empty or old copy can be served until a restart.
    watch: { awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 30 } },
  },
  plugins: [react(), pageInfo()],
})
