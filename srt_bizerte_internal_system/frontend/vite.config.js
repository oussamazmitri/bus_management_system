import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': 'http://localhost:5000',
      '/gest_ligne': 'http://localhost:5000',
      '/gest_bus': 'http://localhost:5000',
      '/gest_station': 'http://localhost:5000',
      '/gest_user': 'http://localhost:5000',
      '/stats': 'http://localhost:5000',
      '/gest_agence': 'http://localhost:5000',
      '/gest_ligne_station': 'http://localhost:5000'
    }
  }
})
