import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins:[react()],base:'./',server:{host:'127.0.0.1', port:5178, strictPort:true, watch:{ignored:['**/media/**','**/pydeps/**','**/geometry/**','**/frames/**','**/renders/**','**/models/**']}},
  build:{target:'es2022',chunkSizeWarningLimit:1200,rollupOptions:{ output:{manualChunks(id){
    if(id.includes('/node_modules/three/')) return 'spatial'
    if(id.includes('node_modules/@react-three')) return 'fiber'
  }}}}
})
