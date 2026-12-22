import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readdir,readFile,writeFile} from 'node:fs/promises'

const current={}
async function collect(directory){
 for(const entry of (await readdir('public'+directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   const path=directory+'/'+entry.name
   if(entry.isDirectory()){
     await collect(path)
     continue
   }
   assert(entry.isFile() && /^\/(rooms\/[a-z]+\.glb|gallery\/[a-z-]+\.webp|scan\/([fd]\d{3}\.jpg|source\.mp4|[a-z]+\.json)|case-study\/room-video\.mp4|THIRD-PARTY\.txt|\.nojekyll)$/.test(path),'Unexpected public asset: '+path)
   current[path.slice(1)]=createHash('sha256').update(await readFile('public'+path)).digest('hex')
 }
}
await collect('')
assert(Object.keys(current).length>=100,'Demo assets are incomplete')
if(process.argv.includes('--record')){
 await writeFile('demo/assets.json',JSON.stringify(current,null,2)+'\n')
}else{
 const expected=JSON.parse(await readFile('demo/assets.json','utf8'))
 const differences=[...new Set([...Object.keys(current),...Object.keys(expected)])].filter(path=>current[path]!==expected[path])
 assert.equal(differences.length,0,'Review regenerated or unexpected public assets: '+differences.join(', '))
}
console.log('Verified',Object.keys(current).length,'public files')
