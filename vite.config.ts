import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { createRequire } from 'node:module';

const { buildInfo } = createRequire(import.meta.url)('./build-info.cjs');
const build = buildInfo(process.cwd());

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(build.version),
    __APP_COMMIT__: JSON.stringify(build.commit),
    __APP_BUILT_AT__: JSON.stringify(build.builtAt),
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://api.silica.ke',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'brand/silica-app-icon.svg',
        'brand/silica-mark.svg',
        'brand/silica-mark-light.svg',
        'brand/apple-touch-icon.png',
        'brand/splash-silica.png',
      ],
      manifest: {
        name: 'Silica Customer Portal',
        short_name: 'Silica',
        description: 'Track deliveries, create orders, chat with drivers, and manage your Silica account.',
        theme_color: '#f8fafc',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/brand/silica-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/brand/silica-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/brand/silica-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/brand/silica-app-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        importScripts: ['/push-sw.js'],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
});
