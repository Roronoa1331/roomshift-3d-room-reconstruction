import {mkdir,writeFile} from 'node:fs/promises'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {makeRoom} from '../modeling/room'
import {ids} from '../src/designs'

// GLTFExporter uses the browser FileReader API to assemble its binary chunks.
class BinaryReader {
 result?: ArrayBuffer
 onloadend?: () => void
 async readAsArrayBuffer(blob: Blob) {
   this.result=await blob.arrayBuffer()
   this.onloadend?.()
 }
}
Object.assign(globalThis,{FileReader:BinaryReader})
await mkdir('public/rooms',{recursive:true})
const exporter=new GLTFExporter()
for(const id of ids) {
 const bytes=await exporter.parseAsync(makeRoom(id),{binary:true,trs:true}) as ArrayBuffer
 await writeFile('public/rooms/'+id+'.glb',new Uint8Array(bytes))
}
console.log('Generated',ids.length,'synthetic room presets')
