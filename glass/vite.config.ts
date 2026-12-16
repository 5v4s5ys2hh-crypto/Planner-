import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Builds the glass islands into one script and one stylesheet that index.html loads.
// The output in dist/ is committed: the planner is served as static files with no build.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: { entry: 'src/main.tsx', name: 'PlannerGlass', formats: ['iife'], fileName: () => 'glass.js', cssFileName: 'glass' },
  },
})
