import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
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
      includeAssets: ['brand/silica-app-icon.svg', 'brand/silica-mark.svg', 'brand/silica-mark-light.svg'],
      manifest: {
        name: 'Silica Customer Portal',
        short_name: 'Silica',
        description: 'Track deliveries, create orders, chat with drivers, and manage your Silica account.',
        theme_color: '#0b101b',
        background_color: '#0b101b',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/brand/silica-app-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
});
