/** Read the notice text bundled with each installed browser dependency. No network access. */
import {readFile,writeFile,readdir,stat} from 'node:fs/promises'
import {join,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const lock=JSON.parse(await readFile(join(root,'package-lock.json'),'utf8'))
export async function notices(){
 const lines=['ROOMSHIFT  /  Local dependencies and typefaces',
 'Project code and synthetic demo assets are MIT licensed. Rights to the case-study video remain with its owner. Dependency notices below refer to their respective packages.',
 'The optional reconstruction CLI uses FFmpeg and PyCOLMAP installed separately.']
 const seen=new Set()
 for(const [path,p] of Object.entries(lock.packages)){
    if(!path||p.dev)continue
    const folder=join(root,path)
    const entries=await readdir(folder).catch(()=>null)
    if(!entries)continue
    const key=path.split('node_modules/').at(-1)+'   '+p.version
    if(seen.has(key))continue
    seen.add(key)
    lines.push('\n'+'='.repeat(63),key,String(p.license||'See package metadata'))
    for(const file of entries.filter(n=>/^(license|licence|notice|ofl|copyright)([._-].*)?$/i.test(n))){
        if((await stat(join(folder,file))).isFile())lines.push((await readFile(join(folder,file),'utf8')).replace(/\r\n/g,'\n').trim())
    }
 }
 return lines.join('\n')+'\n'
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const s=await notices()
 await writeFile(join(root,'public','THIRD-PARTY.txt'),s)
 console.log('Recorded bundled dependency notices',s.length)
}
