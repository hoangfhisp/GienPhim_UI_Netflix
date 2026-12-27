import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      /* Proxy /api/* → ophim1.com để tránh CORS */
      '/api': {
        target: 'https://ophim1.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        secure: true,
      },
    },
  },
  build: {
    // Use lightningcss only for minification (not as a transformer) – faster than default
    cssMinify: 'lightningcss',
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      checks: {
        pluginTimings: false,
      },
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/react-router-dom/') || id.includes('node_modules/react-router/')) {
            return 'vendor-router';
          }
          if (id.includes('node_modules/axios/')) {
            return 'vendor-axios';
          }
          if (id.includes('node_modules/artplayer/')) {
            return 'vendor-artplayer';
          }
          if (id.includes('node_modules/hls.js/')) {
            return 'vendor-hls';
          }
          if (id.includes('node_modules/react-markdown/') || id.includes('node_modules/remark-gfm/') || id.includes('node_modules/micromark') || id.includes('node_modules/mdast') || id.includes('node_modules/unist') || id.includes('node_modules/hast')) {
            return 'vendor-markdown';
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
        },
      },
    },
  },
})


