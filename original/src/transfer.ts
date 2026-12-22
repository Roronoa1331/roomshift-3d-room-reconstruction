import type {Stored,Project} from './project'
import {type Wood,layout,ids,keys,woods,type Layout,type Key,type Pose} from './designs'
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
 if(!obj||obj.format!=='roomshift-1'||!ids.includes(obj.id)||!obj.edit?.data||!obj.edit?.settings)throw Error('Unknown file format')
 const shape=layout(obj.id)
 const data:Layout={}
 for(const k of keys.filter(a=>shape[a])){
   const p=obj.edit.data[k]
   if(!p||![p.x,p.z,p.a].every(Number.isFinite)||Math.abs(p.a)>360||p.x<0||p.x>2.8||p.z<0||p.z>4.85)throw Error('Invalid position')
   data[k]={x:p.x,z:p.z,a:p.a}
 }
 const {wall,wood,temp,power,decor,night}=obj.edit.settings
 if(typeof wall!=='string'||!/^#[0-9a-f]{6}$/i.test(wall)||!Object.hasOwn(woods,wood)||typeof wood!=='string'||!Number.isFinite(temp)||temp<2200||temp>6500||!Number.isFinite(power)||power<5||power>175||typeof night!=='boolean'||typeof decor!=='boolean')throw Error('Invalid finish')
 return {name:String(obj.name||'Imported design').slice(0,46),id:obj.id,stamp:Date.now(),edit:{data,settings:{wall,wood:wood as Wood,temp,power,decor,night}}}
}
export async function exportGLB(r:Stored){
 const room=new RoomWorld(r.id,await fetchRoom(r.id),true)
 try{
   room.place(r.edit.data)
   room.light(r.edit.settings)
   room.group.name='ROOMSHIFT '+r.id
   room.group.userData={...room.group.userData,settings:r.edit.settings,notes:'Video-based study, estimated metric scale. Lighting and contact shadows depend on the viewer.'}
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
