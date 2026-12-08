import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The page calls /inventory and /buy on its own origin.
// Vite forwards those to the API, so dev doesn't depend on CORS.
const apiProxy = {
  '/inventory': 'http://localhost:3001',
  '/order': 'http://localhost:3001',
}

export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
})
