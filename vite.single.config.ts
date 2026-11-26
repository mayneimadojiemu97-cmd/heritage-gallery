import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds one self-contained HTML file for previewing (npm run build:preview)
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  publicDir: false,
  build: { outDir: 'dist-preview', assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 10_000 },
})
