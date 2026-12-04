import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { diarySyncPlugin } from './server/diarySyncPlugin.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), diarySyncPlugin()],
  server: {
    host: true,
  },
})
