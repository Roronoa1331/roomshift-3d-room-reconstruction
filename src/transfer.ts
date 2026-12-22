import type {Stored,Project} from './project'
import {parseLayout} from './layoutRecord'
import {RoomWorld,fetchRoom} from './world'
import {saveFile} from './assets'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
export function record(p:Project,name:string):Stored{
 return {id:p.id,name:name.trim().slice(0,46)||'My '+p.id,stamp:Date.now(),edit:{settings:p.settings,data:p.data}}
}
export function backup(r:Stored){saveFile(JSON.stringify({format:'roomshift-1',...r},null,2),'ROOMSHIFT-'+r.id+'.json','application/json')}
export async function readFile(file:File):Promise<Stored>{
 if(file.size>32000)throw Error('Choose a ROOMSHIFT layout JSON file.')
 const obj=JSON.parse(await file.text())
 if(!obj||obj.format!=='roomshift-1')throw Error('Unknown file format')
 return {...parseLayout(obj),stamp:Date.now()}
}
export async function exportGLB(r:Stored){
 const room=new RoomWorld(r.id,await fetchRoom(r.id),true)
 try{
   room.place(r.edit.data)
   room.light(r.edit.settings)
   room.group.name='ROOMSHIFT '+r.id
   room.group.userData={...room.group.userData,settings:r.edit.settings,notes:'Synthetic room in metres. Lighting and contact shadows depend on the viewer.'}
   room.group.children.forEach(item=>{
      if(item.userData.decor)item.visible=r.edit.settings.decor
      delete item.userData.rest
   })
   for(const pad of Object.values(room.contacts))pad.visible=false
   room.group.updateMatrixWorld(true)
   const bytes=await new GLTFExporter().parseAsync(room.group,{binary:true,trs:true,onlyVisible:true})
   if(!(bytes instanceof ArrayBuffer))throw Error('Export incomplete')
   saveFile(bytes,'ROOMSHIFT-'+r.id+'-custom.glb','model/gltf-binary')
 }finally{room.dispose()}
}
