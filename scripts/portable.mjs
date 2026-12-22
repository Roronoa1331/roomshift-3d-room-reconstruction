/**
 * Build a file:// app. Media bytes stay in a non-executable local script block.
 * No CDN, service worker, server, or model downloads are needed after this step.
 */
import {build} from 'vite'
import react from '@vitejs/plugin-react'
import {readFile,readdir,writeFile,mkdir,stat} from 'node:fs/promises'
import {extname,join,relative,resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {notices} from './licenses.mjs'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const args=process.argv.slice(2)
const original=args.includes('--original')
const app=original?join(root,'original'):root
const output=resolve(args.find(arg=>arg!=='--original')||join(root,'standalone',original?'ROOMSHIFT-Original.html':'ROOMSHIFT.html'))
const source=join(root,'public',...(original?['original']:[]))
const mime={'.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp4':'video/mp4','.json':'application/json','.vtt':'text/vtt'}
const assets={}
async function walk(dir){
 for(const item of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
   const path=join(dir,item.name),key=relative(source,path).replaceAll('\\','/'),ext=extname(item.name)
   if(item.isDirectory()){await walk(path);continue}
   if(!item.isFile()||!mime[ext]||!/^((gallery|rooms|scan)\/[-a-zA-Z0-9.]+|case-study\/room-video\.mp4|film\.mp4)$/.test(key))continue
   if(/^scan\/z\d+\.png$/.test(key))continue
   assets[key]=mime[ext]+','+(await readFile(path)).toString('base64')
 }
}
await walk(source)
if(!assets['scan/source.mp4']||!assets['rooms/original.glb']||!assets['scan/trajectory.json'])throw Error('Required files are missing')
{
 for(const id of ['original','reset','minimal','japandi','future','academia','student']){
    if(id!=='original')for(const v of ['wide','bed','work','cover','pano'])if(!assets['gallery/'+id+'-layout-'+v+'.webp'])throw Error('Missing layout visual '+id+'-'+v)
    if(!assets['rooms/'+id+'.glb'])throw Error('Missing model '+id)
    for(const v of ['wide','bed','work','cover','pano'])if(!assets['gallery/'+id+'-'+v+'.webp'])throw Error('Missing gallery item '+id+'-'+v)
 }
 for(const kind of ['f','d'])if(Object.keys(assets).filter(k=>k.startsWith('scan/'+kind)&&k.endsWith('.jpg')).length!==(original?17:10))throw Error('Incomplete keyframe or depth set')
}
const bundle=await build({root,base:'./',configFile:false,plugins:[react()],publicDir:false,logLevel:'warn',build:{
  write:false,target:'es2022',assetsInlineLimit:1024*1024,cssCodeSplit:false,chunkSizeWarningLimit:2600,reportCompressedSize:false,
  rollupOptions:{input:join(app,'src/main.tsx'),output:{format:'iife',name:'Roomshift',inlineDynamicImports:true}}
}})
const parts=bundle.output
if(parts.filter(p=>p.type==='chunk').length!==1||parts.some(p=>p.type==='asset'&&!p.fileName.endsWith('.css')))throw Error('Not every dependency was bundled')
const js=parts.find(p=>p.type==='chunk').code.replace(/<\/script/gi,'<\\/script')
const css=parts.filter(p=>p.type==='asset').map(p=>p.source).join('\n')
if(css.includes('url(./')||css.includes('url(/assets'))throw Error('Missing inlined CSS dependencies')
const doc=await readFile(join(app,'index.html'),'utf8')
const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; img-src blob: data:; font-src data:; media-src blob:; connect-src blob: data:; worker-src blob:; base-uri 'none'; form-action 'none'">`
const header=doc.split('</head>')[0]+policy+'<style>'+css+'</style>\n</head>\n'
const media='<script id="rs-data" type="application/json">'+JSON.stringify(assets)+'</script>'
const init='<script>window.__ROOMSHIFT__=JSON.parse(document.getElementById("rs-data").textContent);document.getElementById("rs-data").remove()</script>'
const meshopt=original?await readFile(join(source,'MESHOPT-NOTICE.txt'),'utf8'):''
const rights=((await notices())+'\n'+meshopt).replace(/<\/script/gi,'<\\/script')
const html=header+'<body><div id="root"></div><script id="rs-notices" type="text/plain">'+rights+'</script>'+media+init+'<script>'+js+'</script></body>\n</html>\n'
await mkdir(dirname(output),{recursive:true})
await writeFile(output,html,'utf8')
console.log('Offline site packaged with',Object.keys(assets).length,'local assets',((await stat(output)).size/1048576).toFixed(1),'MiB')
