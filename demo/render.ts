import * as T from 'three'
import {RoomWorld, fetchRoom} from '../src/world'
import {R, defaults, type Id} from '../src/designs'
import {arranged} from '../src/arrangements'

const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.18
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.setClearColor('#25282b')
document.body.append(renderer.domElement)
const camera = new T.PerspectiveCamera(53,16/9,.035,40)
const depth = new T.ShaderMaterial({
 vertexShader:'varying float d; void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
 fragmentShader:'varying float d;void main(){float k=1.-clamp((d-.35)/5.4,0.,1.);gl_FragColor=vec4(vec3(k),1.);}'
})
const worlds = new Map<Id,RoomWorld>()
async function world(id: Id, variant: boolean){
 let item=worlds.get(id)
 if (!item) {
   item=new RoomWorld(id,await fetchRoom(id),true)
   worlds.set(id,item)
 }
 item.place(arranged(id,variant?undefined:'film'))
 item.light(defaults(id))
 return item
}
function capture(format='image/webp',quality=.87){
 return renderer.domElement.toDataURL(format,quality).split(',')[1]
}
async function gallery(id: Id, view: 'wide'|'bed'|'work'|'pano', variant: boolean){
 const item=await world(id,variant)
 if(view==='pano') {
   const target=new T.WebGLCubeRenderTarget(512)
   const cube=new T.CubeCamera(.035,40,target)
   cube.position.set(R.w*.51,1.55,R.d*.55)
   item.shell('full',true,cube,false)
   cube.update(renderer,item.scene)
   const map = new T.ShaderMaterial({
     uniforms:{cube:{value:target.texture}},
     vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
     fragmentShader:`uniform samplerCube cube;varying vec2 v;
      void main(){float phi=(v.x-.5)*6.2831853;float lat=(v.y-.5)*3.1415927;
      gl_FragColor=textureCube(cube,vec3(sin(phi)*cos(lat),sin(lat),-cos(phi)*cos(lat)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
   })
   const plane=new T.PlaneGeometry(2,2)
   const scene=new T.Scene()
   scene.add(new T.Mesh(plane,map))
   renderer.setSize(1200,600)
   renderer.render(scene,new T.Camera())
   const image=capture()
   target.dispose()
   plane.dispose()
   map.dispose()
   return image
 }
 const part=view==='wide'?undefined:item.parts[view==='bed'?'bed':'desk']
 if(part) {
   camera.position.set(part.position.x+(part.position.x<R.w/2?1.15:-1.15),1.78,part.position.z+.8)
   camera.lookAt(part.position.x,.69,part.position.z)
 } else {
   camera.position.set(5.4,4.8,7.6)
   camera.lookAt(1.66,.62,2.4)
 }
 camera.fov=part?66:35
 camera.updateProjectionMatrix()
 item.shell(view==='wide'?'cut':'full',false,camera,false)
 renderer.setSize(896,504)
 renderer.render(item.scene,camera)
 return capture()
}
async function scan(frame: number, count: number, keyframe: boolean){
 const item=await world('original',false)
 const t=frame/(count-1)
 camera.fov=58
 camera.position.set(2.5-.94*t+.24*Math.sin(t*8),1.56+.17*Math.sin(t*5),5.23-3.20*t)
 camera.lookAt(1.48+.7*Math.sin(t*6),.93+.25*t,Math.max(.17,camera.position.z-2.5))
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
 item.shell('full',true,camera,false)
 renderer.setSize(1280,720)
 renderer.render(item.scene,camera)
 const image=capture('image/jpeg')
 const pose={
   frame,time:frame/12,position:camera.position.toArray(),
   forward:camera.getWorldDirection(new T.Vector3()).toArray(),
   up:new T.Vector3(0,1,0).applyQuaternion(camera.quaternion).toArray(),
   verticalFovDeg:camera.fov,fit:'Simulated',component:'synthetic',
 }
 const labels={bed:'Bed',desk:'Desk',chair:'Chair',wardrobe:'Wardrobe',cabinet:'Side cabinet',bin:'Bin',fridge:'Fridge'} as const
 const boxes=Object.entries(labels).flatMap(([key,label])=>{
   const part=item.parts[key as keyof typeof labels]!
   const b=new T.Box3().setFromObject(part,true)
   const corners=[]
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])corners.push(new T.Vector3(x,y,z))
   if(corners.some(point=>point.clone().applyMatrix4(camera.matrixWorldInverse).z>=-.3))return []
   for (const point of corners) point.project(camera)
   const clamp=T.MathUtils.clamp
   const x0=clamp(Math.min(...corners.map(p=>(p.x+1)*640)),0,1280)
   const x1=clamp(Math.max(...corners.map(p=>(p.x+1)*640)),0,1280)
   const y0=clamp(Math.min(...corners.map(p=>(1-p.y)*360)),0,720)
   const y1=clamp(Math.max(...corners.map(p=>(1-p.y)*360)),0,720)
   return x1-x0>20&&y1-y0>20?[[label,...[x0,y0,x1,y1].map(Math.round)]]:[]
 })
 if(!keyframe)return {image,pose,boxes}
 for(const pad of Object.values(item.contacts))pad.visible=false
 item.floor.visible=false
 item.scene.overrideMaterial=depth
 renderer.render(item.scene,camera)
 item.scene.overrideMaterial=null
 return {image,pose,boxes,depthImage:capture('image/jpeg')}
}
async function points() {
 const item=await world('original',false)
 const ray=new T.Raycaster()
 const output:number[][]=[]
 item.group.updateMatrixWorld(true)
 for (const origin of [new T.Vector3(2.45,1.35,4.72),new T.Vector3(1.71,1.30,1.62)]) {
   for(let i=0;i<72;i++)for(let j=1;j<18;j++){
     const az=i*Math.PI/36, y=(j-9)/10
     ray.set(origin,new T.Vector3(Math.cos(az),y,Math.sin(az)).normalize())
     const hit=ray.intersectObject(item.group,true).find(h=>h.object instanceof T.Mesh&&!h.object.userData.shadowpad)
     if(!hit)continue
     const color=(hit.object as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material.color.clone().convertLinearToSRGB()
     output.push([...hit.point.toArray().map(v=>+v.toFixed(4)),...color.toArray().map(v=>Math.round(v*255))])
   }
 }
 return output
}
Object.assign(window,{roomshiftDemo:{gallery,scan,points}})
