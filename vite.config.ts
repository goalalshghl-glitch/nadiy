import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        // مكتبات ثابتة في ملفات منفصلة: تحديث التطبيق لا يعيد تنزيلها
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react'
          if (id.includes('node_modules/dexie')) return 'dexie'
          if (id.includes('node_modules/@supabase')) return 'supabase'
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'nadiy-character.glb', 'LICENSE-character.txt'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2,glb,txt}'],
        // ملف الشخصية ~14MB؛ يدخل كاش PWA ليعمل العرض دون إنترنت
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
      },
      manifest: {
        name: 'ناديي NADIY',
        short_name: 'ناديي',
        description: 'Your Body. Your Plan. Your Progress.',
        lang: 'ar',
        dir: 'rtl',
        start_url: './',
        display: 'standalone',
        background_color: '#171D1B',
        theme_color: '#171D1B',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
