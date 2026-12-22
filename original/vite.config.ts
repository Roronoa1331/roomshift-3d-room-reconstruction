import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  root: fileURLToPath(new URL('.',import.meta.url)),
  publicDir:false,
  plugins:[react()],
  base:'./',
  build:{
    outDir:fileURLToPath(new URL('../dist/original',import.meta.url)),
    emptyOutDir:false,
    target:'es2022',
    chunkSizeWarningLimit:1200,
    rollupOptions:{output:{manualChunks(id){
      if(id.includes('/node_modules/three/'))return 'spatial'
      if(id.includes('node_modules/@react-three'))return 'fiber'
    }}}
  }
})
