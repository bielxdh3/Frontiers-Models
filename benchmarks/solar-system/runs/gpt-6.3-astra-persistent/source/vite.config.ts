import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/three.core')) return 'geometry'
          if (id.includes('/three/')) return 'webgl'
          if (id.includes('/node_modules/')) return 'interface'
        },
      },
    },
  },
})
