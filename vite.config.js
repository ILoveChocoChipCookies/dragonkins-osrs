import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Served at the root of dragonkinsosrs.com. Everything in public/ (images, icons, css/, data/,
  // CNAME…) is copied to the site as it is; see src/lib/siteAssets.js.
  base: '/',
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  test: {
    include: ['src/**/*.test.{js,jsx}'],
  },
})
