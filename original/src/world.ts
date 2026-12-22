import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { type Id, type Key,type Layout,type Settings,layout,size,woods,deg,clamp,defaults,R } from './designs'
import {asset,json} from './assets'
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const lerp=T.MathUtils.lerp
export const ease=(t:number)=>{const q=clamp(t,0,1);return q*q*(3-2*q)}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const cache=new Map<Id,Promise<T.Group>>()
export function fetchRoom(id:Id){
  if(!cache.has(id)){
    const task=loader.loadAsync(asset('rooms/'+id+'.glb')).then(g=>{
      const scene=g.scene
      scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()}})
      return scene
    })
    cache.set(id,task)
    task.catch(()=>cache.delete(id))
  }
  return cache.get(id)!
}
export type Shell='cut'|'full'|'off'
type Root=T.Group
export type SurveyCam={frame:number,time:number,position:[number,number,number],forward:[number,number,number],up:[number,number,number],verticalFovDeg:number,fit:string,component:string}
export type Transfer={progress:number,explode:number,wire:boolean}
type Paint={mat:T.MeshStandardMaterial,base:T.Color,glow:number,obj:T.Mesh,style:string,baseEm:T.Color}
const color=(s:string)=>new T.Color(s)
// Match the film's lifted work area and lower bed zone. Units are model metres.
const offsets:Record<Key,[number,number,number,number]>={
 bed:[-1.94,.36,.36,.04],wardrobe:[-1.46,.98,-.1,.05],chair:[-.34,4.82,1.84,.08],
 desk:[-.33,3.51,.074,.12],fridge:[-.56,3.79,1.86,.11],bin:[-1.59,.76,-.24,.14],
 cabinet:[-1.68,.73,1.16,.07],shoes:[-1.02,.47,.31,.1],scale:[-.36,.36,.55,.06],rug:[-.64,.24,.18,0]
}
export function kelvin(v:number){
 const cold=color('#e5f2ff'),hot=color('#ffb264')
 return hot.lerp(cold,clamp((v-2100)/4400,0,1)**.72)
}
function texture(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;draw(c.getContext('2d')!)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4
 return tex
}
let contact:T.Texture|undefined,shadow:T.Texture|undefined,windowTex:T.Texture|undefined
function contactTexture(){
 if(!contact)contact=texture(256,256,g=>{
   const im=g.createImageData(256,256)
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const a=Math.abs(x-128),b=Math.abs(y-128)
    const d=Math.hypot(Math.max(0,a-87),Math.max(0,b-87))
    im.data[(y*256+x)*4+3]=Math.round(255*(1-ease(d/39))**1.55)
   }
   g.putImageData(im,0,0)
 })
 return contact
}
function sky(){
 if(!windowTex)windowTex=texture(256,256,g=>{
    const grd=g.createLinearGradient(0,0,0,256)
    grd.addColorStop(0,'#142139');grd.addColorStop(1,'#526985');g.fillStyle=grd;g.fillRect(0,0,256,256)
    let n=1169;const rnd=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296}
    for(let x=0;x<256;x+=31){
      const top=rnd()*165+54
      g.fillStyle='#121d2c';g.fillRect(x,top,27,256)
      for(let y=top+7;y<256;y+=9)for(let k=0;k<3;k++)if(rnd()<.17){
        g.fillStyle=rnd()<.5?'#ffdcaa':'#b3d7f0';g.shadowBlur=3;g.shadowColor=g.fillStyle;g.fillRect(x+4+k*8,y,2,3);g.shadowBlur=0
      }
    }
 })
 return windowTex
}
export function studioShadow(){
 if(!shadow)shadow=texture(256,256,g=>{
   const grd=g.createRadialGradient(128,128,2,128,128,128)
   grd.addColorStop(0,'rgba(0,0,0,.90)');grd.addColorStop(.45,'rgba(0,0,0,.80)');grd.addColorStop(.72,'rgba(0,0,0,.36)');grd.addColorStop(1,'rgba(0,0,0,0)')
   g.fillStyle=grd;g.fillRect(0,0,256,256)
 })
 const m=new T.Mesh(new T.PlaneGeometry(6.3,7.3),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,toneMapped:false}))
 m.rotation.x=-Math.PI/2;m.position.set(1.4,-.235,1.985)
 return m
}
function archShade(m:T.MeshStandardMaterial,floor:boolean){
 m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 at;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nat=(modelMatrix*vec4(transformed,1.)).xyz;')
   const letIn=floor?
   'float wall=min(min(at.x,2.8-at.x),min(at.z,at.x<1.70?3.34-at.z:8.));float vign=1.-.35*exp(-13.*max(wall,0.));':
   'float wall=min(min(abs(at.x),abs(at.x-2.8)),abs(at.z));float corner=abs(normal.y)>.6?8.:(abs(normal.x)>.999?abs(at.z):min(abs(at.x),abs(at.x-2.8))); float vign=1.-.23*exp(-12.*max(at.y,0.))-.085*exp(-3.*abs(at.y-2.7));'
   // Additional contact falloff along vertical joints across the shell.
   shader.fragmentShader='varying vec3 at;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',letIn+'outgoingLight*=vign;\n#include <opaque_fragment>')
 }
 m.customProgramCacheKey=()=>floor?'woodfloor-v2':'walls-v2'
}
export class RoomWorld{
 id:Id
 scene=new T.Scene()
 group:T.Group
 parts:Partial<Record<Key,Root>>={}
 mats:Paint[]=[]
 lastStyle=''
 lightState=''
 ambient=new T.HemisphereLight('#fffafa','#c1a58a',1.58)
 key=new T.DirectionalLight('#ffe8cd',2.1)
 rim=new T.DirectionalLight('#ffeede',1.04)
 lamp=new T.PointLight('#ffc278',1,2.4)
 desk=new T.PointLight('#ffe8c3',1,2)
 bounce=new T.PointLight('#ffeccf',2,5)
 window=new T.PointLight('#eef7ff',2,4)
 floor=studioShadow()
 glow:T.Sprite[]=[]
 badge=new T.Group()
 clouds?:T.Group
 wireMat=new T.MeshBasicMaterial({color:'#f0c397',transparent:true,opacity:.56,wireframe:true,toneMapped:false})
 surface=new T.MeshBasicMaterial({color:'#131518',side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2})
 contacts:Partial<Record<Key,T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>>>={}
 skyM?:T.MeshStandardMaterial
 lighting=defaults('original')
 constructor(id:Id,raw:T.Group,small:boolean){
   this.id=id;this.group=raw.clone(true)
   this.scene.add(this.group,this.ambient,this.key,this.key.target,this.rim,this.rim.target,this.lamp,this.desk,this.bounce,this.window,this.floor,this.badge)
   this.floor.renderOrder=-2
   this.key.castShadow=true
   this.key.shadow.mapSize.setScalar(small?1024:2048)
   Object.assign(this.key.shadow.camera,{left:-3.2,right:3.2,top:3.2,bottom:-3.2,near:.05,far:14})
   this.key.shadow.camera.updateProjectionMatrix()
   this.key.shadow.bias=-.00018;this.key.shadow.normalBias=.006;this.key.shadow.radius=3
   this.key.position.set(3.8,5.8,-1.52);this.key.target.position.set(1.2,0,1.37)
   this.rim.position.set(-3.5,4.1,4.85);this.rim.target.position.set(1.34,.87,1.53)
   this.bounce.position.set(1.438,2.43,1.822);this.window.position.set(1.26,1.52,-.018)
   this.group.children.forEach(root=>{
     const key=root.userData.entity as Key|undefined
     root.userData.rest=root.position.clone()
     if(key){
       this.parts[key]=root as T.Group
       if(key!=='rug'){
         const {w,d}=size(id,key)
         const m=new T.MeshBasicMaterial({map:contactTexture(),transparent:true,opacity:.48,depthWrite:false,toneMapped:false})
         const pad=new T.Mesh(new T.PlaneGeometry(w*1.42,d*1.42),m)
         pad.rotation.x=-Math.PI/2;pad.position.y=.0035
         pad.renderOrder=-1
         root.add(pad);pad.userData.shadowpad=true;this.contacts[key]=pad
       }
     }
     root.traverse(o=>{
       if(!(o instanceof T.Mesh)||o.userData.shadowpad)return
       const m:T.MeshStandardMaterial=o.material=o.material.clone()
       const name=m.name
       const skyMesh=name.startsWith('glass:')
       o.castShadow=!skyMesh&&!['ceiling','fixture','floor'].includes(root.userData.layer)
       o.receiveShadow=!skyMesh
       if(m.map)m.map.anisotropy=4
       if(skyMesh){
         this.skyM=m;m.map=sky();m.emissiveMap=m.map
         m.side=T.DoubleSide
       }
       if(name.startsWith('wall:')||name==='Timber floor')archShade(m,name==='Timber floor')
       this.mats.push({mat:m,base:m.color.clone(),baseEm:m.emissive.clone(),glow:m.emissiveIntensity,obj:o,style:name})
     })
   })
   this.place(layout(id));this.light(defaults(id));this.select(null)
 }
 async survey(){
   if(this.clouds)return
   const cloud=this.clouds=new T.Group()
   const [pts,cam]=await Promise.all([json<number[][]>('scan/points.json'),json<{cameras:SurveyCam[]}>('scan/cameras.json')])
   const colors:number[]=[],p:number[]=[]
   pts.forEach(([x,y,z,r,g,b])=>{
     p.push(x,y,z)
     const c=new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace).lerp(color('#ffcb82'),.26)
     colors.push(...c.toArray())
   })
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   const points=new T.Points(geo,new T.PointsMaterial({vertexColors:true,size:.018,sizeAttenuation:true,transparent:true,opacity:.99,toneMapped:false}))
   cloud.add(points)
   const lines:number[]=[]
   for(const c of cam.cameras){
     const pos=V(...c.position),f=V(...c.forward),u=V(...c.up),r=V().crossVectors(f,u).normalize()
     const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>pos.clone().addScaledVector(f,.113).addScaledVector(r,.078*x).addScaledVector(u,.044*y))
     corners.forEach((q,j)=>lines.push(...pos.toArray(),...q.toArray(),...q.toArray(),...corners[(j+1)%4].toArray()))
   }
   const frusta=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(lines,3))
   cloud.add(new T.LineSegments(frusta,new T.LineBasicMaterial({color:'#eeaa73',transparent:true,opacity:.45,toneMapped:false})))
   const bounds=new T.Box3(V(0,0,0),V(R.w,R.h,R.d))
   const box=new T.Box3Helper(bounds,0x5b6876)
   cloud.add(box)
   this.scene.add(cloud)
 }
 place(data:Layout,from?:Layout,t=1,explode=0){
   for(const [key,root] of Object.entries(this.parts) as [Key,Root][]){
     const p=data[key]||from?.[key]
     if(!p)continue
     const a=from?.[key]||p
     const angDelta=((p.a-a.a+540)%360)-180
     const travel=Math.hypot(p.x-a.x,p.z-a.z)
     // A short lift distinguishes large illustrative transfers from fine edits.
     const big=travel>.45||Math.abs(angDelta)>=89
     const delay=key==='rug'?.14:key==='bed'?.045:key==='wardrobe'?.09:key==='desk'?0:.11
     const e=big?ease((t-delay)/.84):ease(t)
     const mid=e>0&&e<1?Math.sin(e*Math.PI):0
     const arc=key==='chair'?mid*.043:0
     const lift=big?mid*(key==='rug'?.01:key==='chair'?.48:key==='desk'?.42:key==='wardrobe'?.08:.21):0
     root.position.set(lerp(a.x,p.x,e)+arc,lift,lerp(a.z,p.z,e))
     root.rotation.y=deg(a.a+e*angDelta)
     if(explode>0){
        const [x,y,z,delay]=offsets[key]
        const stage=ease((explode-delay)/(1-delay))
        root.position.y=stage*y
        root.position.x+=stage*x
        root.position.z+=stage*z
     }
   }
   this.attach()
 }
 attach(){
   const bedside=this.parts.cabinet,desk=this.parts.desk
   if(bedside)this.lamp.position.copy(V(.05,.772,-.12).applyQuaternion(bedside.quaternion).add(bedside.position))
   if(desk)this.desk.position.copy(V(this.id==='academia'?-.39:this.id==='japandi'?.43:0,1.064,.37).applyQuaternion(desk.quaternion).add(desk.position))
 }
 light(s:Settings,clock=0,home=false){
   const tag=JSON.stringify(s)+home
   const {id}=this
   const night=s.night,tech=id==='future',study=id==='academia',japan=id==='japandi'
   const power=s.power/100,ambient=kelvin(s.temp)
   if(this.lightState!==tag){
     this.lightState=tag
     const base=night?tech||study?.83:1.06:1.52
     this.ambient.color.copy(ambient).lerp(color(night?'#a3baf5':'#fffcf8'),night?.39:.56)
     this.ambient.groundColor.copy(color(night?'#765966':'#c2ab91'))
     this.ambient.intensity=base*(.38+.62*power)
     this.key.color.copy(ambient).lerp(color(night?'#afceff':'#ffefd8'),night?.66:.49)
     this.key.intensity=(night?tech?.91:1.08:2.18)*(.3+.7*power)
     this.key.position.set(night?3.21:3.94,night?5:4.86,night?3.85:-2.24)
     this.rim.color.copy(color(night?tech?'#8582ff':study?'#ffb378':'#d8e0ff':'#ffe4c3'))
     this.rim.intensity=(night?.65:.84)*power
     this.lamp.color.copy(color(tech?'#57c8ff':'#ffaf5a'))
     this.lamp.intensity=(tech?.68:japan||study?.72:id==='minimal'?.43:0)*power
     this.desk.color.copy(tech?color('#60ccff'):ambient)
     this.desk.intensity=(id==='original'||id==='reset'?.13:tech?.97:study?.66:.39)*power
     this.window.color.copy(color(night?'#699aff':'#fff4df'))
     this.window.intensity=night?.72:2.6
     this.bounce.color.copy(ambient)
     for(const {mat,base,baseEm,glow,obj,style} of this.mats){
       if(style.startsWith('wall:'))mat.color.set(s.wall)
       else if(style.startsWith('wood:')){
         if(s.wood==='design')mat.color.copy(base)
         else mat.color.set(woods[s.wood]).lerp(base,.09)
       }
       if(style.startsWith('emit:')||glow>0&&baseEm.getHex()>0)mat.emissiveIntensity=glow*power
       if(style.startsWith('glass:')){
         mat.color.copy(color(night?'#151a26':'#f8fbff'))
         mat.emissive.copy(color(night?'#95bfff':'#fff5ea'))
         mat.emissiveIntensity=night?.94:1.78
         mat.map=mat.emissiveMap=night?sky():brightSky()
       }
       if(obj.userData.decor)obj.visible=s.decor
     }
   }
   this.bounce.intensity=(night?tech?.84:study?1.65:3.18:1.92)*power*(home?1+Math.sin(clock*.84)*.052:1)
   this.lighting=s
 }
 shell(mode:Shell,ceiling:boolean,camera:T.Camera,wire:boolean,survey=false,explode=0){
   const p=camera.position
   const vis:Record<string,boolean>={west:p.x>.03,east:p.x<R.w-.03,north:p.z>0,return:p.z<R.d-.001,passage:p.x>R.p-.01}
   if(p.y>R.h&&p.z>2.73&&p.x>R.w)vis.passage=false
   if(p.y>R.h&&p.z>2.95)vis.return=false
   for(const root of this.group.children){
     const layer=root.userData.layer
     let visible=true
     if(layer==='ceiling'||layer==='fixture')visible=ceiling
     else if(layer!=='item'&&layer!=='floor')visible=mode==='full'||(mode==='cut'&&vis[layer]!==false)
     if(root.userData.decor&&!this.lighting.decor)visible=false
     root.visible=visible
   }
   for(const c of Object.values(this.contacts)){c.visible=!wire&&explode===0}
   this.group.visible=!survey
   if(this.clouds)this.clouds.visible=survey
   this.floor.visible=!wire&&!survey&&p.y>0
   this.badge.visible=!wire&&!survey
 }
 select(key:Key|null,error=false){
   this.badge.children.forEach(o=>{if(o instanceof T.Line){o.geometry.dispose();o.material.dispose()}})
   this.badge.clear()
   if(!key||!this.parts[key])return
   const {w,d}=size(this.id,key)
   const pts:number[]=[]
   for(const s of [-1,1])for(const t of [-1,1]){
     const x=s*(w*.5+.024),z=t*(d*.5+.024),f=Math.min(.14,w*.26,d*.26)
     pts.push(x-s*f,.024,z,x,.024,z,x,.024,z,x,.024,z-t*f)
   }
   const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3))
   const obj=new T.LineSegments(geo,new T.LineBasicMaterial({color:error?'#ff6557':'#ffce8a',depthTest:false,toneMapped:false,transparent:true,opacity:.98}))
   obj.renderOrder=20
   this.badge.add(obj)
 }
 follow(key:Key|null){
   const p=key&&this.parts[key];if(!p)return
   this.badge.position.copy(p.position);this.badge.rotation.y=p.rotation.y
 }
 dispose(){
   this.key.shadow.dispose();this.wireMat.dispose();this.surface.dispose()
   this.mats.forEach(m=>m.mat.dispose())
   for(const ob of [this.badge,this.clouds,this.floor,...Object.values(this.contacts)])ob?.traverse(o=>{
    if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points){
      o.geometry.dispose();if(!Array.isArray(o.material))o.material.dispose()
    }
   })
 }
}
let bright:T.Texture|undefined
function brightSky(){
 if(!bright)bright=texture(128,128,g=>{
   const d=g.createLinearGradient(0,0,0,128)
   d.addColorStop(0,'#d6e9ff');d.addColorStop(.72,'#fff5da');d.addColorStop(1,'#d7ccbb')
   g.fillStyle=d;g.fillRect(0,0,128,128)
 })
 return bright
}
