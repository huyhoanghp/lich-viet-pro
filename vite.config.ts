import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };
const BASE = process.env.VITE_BASE_PATH ?? '/lich-viet-pro/';

export default defineConfig({
  base: BASE,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    VitePWA({
      // autoUpdate + skipWaiting: bản mới tự kích hoạt ở lần mở app kế tiếp —
      // không phụ thuộc ND bấm "Tải lại" (sự cố ND kẹt bundle cũ, LOG #018)
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'offline.html'],
      manifest: {
        id: BASE,
        name: 'Lịch Việt Pro — Professional Calendar',
        short_name: 'Lịch Việt',
        description:
          'Lịch cá nhân mobile-first: dương lịch, lịch âm Việt Nam, quản lý sự kiện, nhắc lịch và đồng bộ Google Calendar hai chiều.',
        lang: 'vi',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#2563EB',
        background_color: '#F6F7F9',
        categories: ['productivity', 'lifestyle', 'utilities'],
        shortcuts: [
          {
            name: 'Tạo sự kiện',
            short_name: 'Tạo',
            url: './#/calendar?new=1',
            icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Việc cần làm',
            short_name: 'Việc',
            url: './#/tasks',
            icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Lịch hôm nay',
            short_name: 'Hôm nay',
            url: './#/agenda',
            icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }],
          },
        ],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  build: {
    sourcemap: false,
    target: 'es2020',
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
  } as never,
});
