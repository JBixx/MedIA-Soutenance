import { defineConfig, loadEnv, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Backend vers lequel le serveur de dev relaie /api et /uploads (même origine que la page).
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000'
  // HTTPS optionnel : obligatoire pour la caméra/micro (WebRTC) depuis un autre appareil du réseau.
  const useHttps = env.VITE_DEV_HTTPS === 'true'

  // Domaines publics autorisés en plus de localhost / IP (partage via ngrok).
  const allowedHosts = ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app', '.ngrok.dev', '.ngrok.io']

  const plugins: PluginOption[] = [react()]
  if (useHttps) plugins.push(basicSsl())

  return {
    plugins,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 3001,
      host: true,
      open: false,
      allowedHosts,
      // Pré-compile les écrans au démarrage : le premier affichage de chaque page est immédiat.
      warmup: {
        clientFiles: ['./src/main.tsx', './src/App.tsx', './src/HospitalApp.tsx', './src/pages/**/*.tsx'],
      },
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true, ws: true },
        '/uploads': { target: proxyTarget, changeOrigin: true },
      },
    },
    preview: {
      port: 4173,
      allowedHosts,
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true, ws: true },
        '/uploads': { target: proxyTarget, changeOrigin: true },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            charts: ['recharts'],
            motion: ['framer-motion'],
          },
        },
      },
    },
  }
})
