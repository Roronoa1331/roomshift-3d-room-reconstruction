import {useState,useRef,useLayoutEffect,useEffect,type PointerEvent} from 'react'
import {ArrowUpRight,Camera,ChevronsLeftRight,ChevronLeft,ChevronRight,Minus,Plus,RefreshCw,Columns2,Box,ScanEye,Focus,Expand,Sun,Moon} from 'lucide-react'
import * as T from 'three'
import type {Project} from './project'
import {type Id,ids,looks,clamp,defaults} from './designs'
import {viewUrl} from './lighting'
import {arranged,signatures,ideas} from './arrangements'
import {lightReady} from './assets'
import {IconButton} from './common'

type FocusKey='window'|'desk'|'bed'|'entry'
const anchors:Record<FocusKey,[number,number]>={
 window:[-.035,-.215],desk:[.58,-.32],bed:[-1.751,-.496],entry:[2.653,-.34]
}
const abs=(n:number)=>Math.abs(n)
const TAU=Math.PI*2
function closest(target:number,here:number){return target+TAU*Math.round((here-target)/TAU)}
function panoRequest(style:Id,night:boolean){
 const t=new T.TextureLoader()
 return t.loadAsync(viewUrl(style,'pano',night)).then(texture=>{
   texture.wrapS=T.RepeatWrapping
   texture.minFilter=T.LinearMipmapLinearFilter
   texture.magFilter=T.LinearFilter
   texture.generateMipmaps=true
   texture.anisotropy=4
   texture.needsUpdate=true
   return texture
 })
}
/** An analytic projection uses the same eye ray for the two equirectangular captures. */
class Viewer{
 canvas:HTMLCanvasElement
 gl:T.WebGLRenderer
 scene=new T.Scene()
 cam=new T.Camera()
 g=new T.PlaneGeometry(2,2)
 m=new T.ShaderMaterial({
   uniforms:{
     room:{value:null as T.Texture|null},origin:{value:null as T.Texture|null},last:{value:null as T.Texture|null},
     cameraPose:{value:new T.Vector4(0,0,1,1)},cut:{value:0},phase:{value:1}
   },
   vertexShader:'varying vec2 vUv;void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
    uniform vec4 cameraPose;
    uniform sampler2D room;
    uniform sampler2D last;
    uniform sampler2D origin;
    uniform float phase;
    uniform float cut;
    varying vec2 vUv;
    void main() {
       vec2 p=(vUv*2.0-1.0)*vec2(cameraPose.z,1.)*cameraPose.w;
       float s=sin(cameraPose.y),c=cos(cameraPose.y);
       vec3 v=normalize(vec3(p.x,p.y*c+s,c-p.y*s));
       float u=(atan(v.x,v.z)+cameraPose.x)/6.28318530718+.5;
       vec2 uv=vec2(u,asin(clamp(v.y,-1.,1.))/3.14159265+.5);
       // Wrap azimuth continuously even across the +/- pi seam.
       vec2 ux=dFdx(uv); ux.x-=floor(ux.x+0.5);
       vec2 uy=dFdy(uv); uy.x-=floor(uy.x+0.5);
       vec3 col=textureGrad(room,uv,ux,uy).rgb;
       if(phase<1.) col=mix(textureGrad(last,uv,ux,uy).rgb,col,smoothstep(0.,1.,phase));
       if(vUv.x<cut) col=textureGrad(origin,uv,ux,uy).rgb;
       gl_FragColor=vec4(col,1.);
    }`
 })
 observer:ResizeObserver
 stops=new AbortController()
 job=0;dead=false;dirty=true;token=0;start=0
 yaw=-.22;pitch=-.215;fov=70
 toYaw=-.035;toPitch=-.215;toFov=70
 pointer=new Map<number,[number,number]>()
 bases=new Set<T.Texture>()
 style:Id='original'
 current?:T.Texture
 prev?:T.Texture
 originals=new Map<boolean,Promise<T.Texture>>()
 loaded:(v:'idle'|'loading'|'fail')=>void
 constructor(canvas:HTMLCanvasElement,loaded:Viewer['loaded']){
   this.canvas=canvas;this.loaded=loaded
   this.gl=new T.WebGLRenderer({canvas,powerPreference:'low-power',antialias:false,stencil:false,alpha:true})
   this.gl.setPixelRatio(Math.min(1.75,devicePixelRatio))
   const quad=new T.Mesh(this.g,this.m);quad.frustumCulled=false
   this.scene.add(quad)
   const adjust=()=>{
     this.gl.setSize(canvas.clientWidth,canvas.clientHeight,false)
     this.dirty=true
   }
   this.toFov=this.fov=canvas.clientWidth<650?88:70
   adjust()
   this.observer=new ResizeObserver(adjust);this.observer.observe(canvas)

   const signal=this.stops.signal
   canvas.addEventListener('pointerdown',this.down,{signal})
   canvas.addEventListener('pointermove',this.move,{signal})
   canvas.addEventListener('lostpointercapture',this.lift,{signal})
   canvas.addEventListener('pointerup',this.lift,{signal})
   canvas.addEventListener('pointercancel',this.lift,{signal})
   canvas.addEventListener('wheel',this.scroll,{signal,passive:false})
   window.addEventListener('keydown',this.key,{signal})
   this.job=requestAnimationFrame(this.draw)
 }
 async load(id:Id,night:boolean){
   this.style=id
   this.loaded('loading')
   const ticket=++this.token
   try{
    if(!this.originals.has(night)){
      const req=panoRequest('original',night).then(tex=>{
        if(this.dead)tex.dispose()
        else this.bases.add(tex)
        return tex
      }).catch(e=>{this.originals.delete(night);throw e})
      this.originals.set(night,req)
    }
    const origin=this.originals.get(night)!
    const [tex,base]=await Promise.all([id==='original'?origin:panoRequest(id,night),origin])
    if(this.dead||this.token!==ticket){if(tex!==base)tex.dispose();return}
    if(this.prev&&!this.bases.has(this.prev)&&this.prev!==this.current)this.prev.dispose()
    this.prev=this.current??tex;this.current=tex
    this.m.uniforms.room.value=tex;this.m.uniforms.last.value=this.prev;this.m.uniforms.origin.value=base
    this.start=performance.now();this.dirty=true;this.loaded('idle')
   }catch{if(this.token===ticket&&!this.dead)this.loaded('fail')}
 }
 compare(cut:number){this.m.uniforms.cut.value=cut;this.dirty=true}
 aim(k:FocusKey){
    let [yaw,pitch]=anchors[k]
    if((k==='bed'||k==='desk')&&this.style!=='original'){
       const pos=arranged(this.style)[k]!
       const dx=pos.x-1.534,dz=2.393-pos.z
       yaw=Math.atan2(dx,dz);pitch=Math.atan2(k==='bed'?-.81:-.425,Math.hypot(dx,dz))
    }
    this.toYaw=closest(yaw,this.yaw);this.toPitch=pitch;this.toFov=this.canvas.clientWidth<650?88:70
 }
 down=(e:globalThis.PointerEvent)=>{
   this.canvas.setPointerCapture(e.pointerId);this.pointer.set(e.pointerId,[e.clientX,e.clientY]);this.canvas.style.cursor='grabbing'
 }
 move=(e:globalThis.PointerEvent)=>{
   const d=this.pointer.get(e.pointerId);if(!d)return
   const x=e.clientX,y=e.clientY
   this.pointer.set(e.pointerId,[x,y])
   if(this.pointer.size===1){
    const sc=Math.tan(this.fov*Math.PI/360)/this.canvas.clientHeight*1.98
    this.toYaw-=(x-d[0])*sc;this.toPitch=clamp(this.toPitch+(y-d[1])*sc,-1.48,1.48)
   }else if(this.pointer.size===2){
    const [a,b]=[...this.pointer].find(([i])=>i!==e.pointerId)![1]
    const now=Math.hypot(a-x,b-y)
    if(now>4)this.zoom(this.toFov*(Math.hypot(a-d[0],b-d[1])/now-1))
   }
 }
 lift=(e:globalThis.PointerEvent)=>{this.pointer.delete(e.pointerId);this.canvas.style.cursor='grab'}
 zoom=(d:number)=>{this.toFov=clamp(this.toFov+d,34,102)}
 scroll=(e:WheelEvent)=>{e.preventDefault();this.zoom(e.deltaY*.033)}
 key=(e:KeyboardEvent)=>{
   if(e.target instanceof HTMLInputElement||(e.target as Element)?.getAttribute('role')==='slider')return
   if(e.key==='ArrowLeft')this.toYaw-=.16
   else if(e.key==='ArrowRight')this.toYaw+=.16
   else if(e.key==='ArrowUp')this.toPitch=clamp(this.toPitch+.13,-1.48,1.48)
   else if(e.key==='ArrowDown')this.toPitch=clamp(this.toPitch-.13,-1.48,1.48)
   else if(e.key==='+'||e.key==='=')this.zoom(-6)
   else if(e.key==='-')this.zoom(6)
   else return
   e.preventDefault()
 }
 draw=(time:number)=>{
   if(this.dead)return
   this.job=requestAnimationFrame(this.draw)
   if(!this.current)return
   const delta=abs(this.yaw-this.toYaw)+abs(this.pitch-this.toPitch)+abs(this.fov-this.toFov)*.015
   if(!this.dirty&&delta<.0001&&this.m.uniforms.phase.value>=1)return
   this.dirty=false
   const ease=this.pointer.size?.57:.167
   this.yaw=T.MathUtils.lerp(this.yaw,this.toYaw,ease);this.pitch=T.MathUtils.lerp(this.pitch,this.toPitch,ease);this.fov=T.MathUtils.lerp(this.fov,this.toFov,ease)
   const u=this.m.uniforms
   u.phase.value=this.current===this.prev?1:clamp((time-this.start)/460,0,1)
   u.cameraPose.value.set(this.yaw,this.pitch,this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight),Math.tan(this.fov*Math.PI/360))
   this.gl.render(this.scene,this.cam)
   if(u.phase.value===1&&this.prev&&this.prev!==this.current){
      if(!this.bases.has(this.prev))this.prev.dispose()
      this.prev=this.current;u.last.value=this.current
   }
 }
 dispose(){
   this.dead=true;this.stops.abort();this.observer.disconnect();cancelAnimationFrame(this.job)
   for(const t of new Set([this.current,this.prev,...this.bases]))t?.dispose()
   this.g.dispose();this.m.dispose();this.gl.dispose();this.gl.forceContextLoss()
 }
}
export function Panorama({p,light,setNight}:{p:Project,light:boolean|null,setNight:(n:boolean)=>void}){
 const [style,set]=useState(p.id),[status,hint]=useState<'loading'|'idle'|'fail'>('loading')
 const [at,slide]=useState(.51),[comparing,compare]=useState(false)
 const night=light??(style===p.id?p.settings.night:defaults(style).night)
 const cv=useRef<HTMLCanvasElement>(null),viewer=useRef<Viewer|null>(null)
 const step=(i:number)=>{
   const n=ids[(ids.indexOf(style)+i+ids.length)%ids.length]
   if(n==='original')compare(false)
   set(n)
 }
 useLayoutEffect(()=>{
    try{viewer.current=new Viewer(cv.current!,hint)}catch{hint('fail')}
    return ()=>{viewer.current?.dispose();viewer.current=null}
 },[])
 useEffect(()=>{viewer.current?.load(style,night)},[style,night])
 useEffect(()=>viewer.current?.compare(comparing?at:0),[at,comparing])
 const cycle=()=>{if(style==='original')set('japandi');compare(!comparing)}
 function scrub(e:PointerEvent<HTMLDivElement>){
   const r=e.currentTarget.parentElement!.getBoundingClientRect()
   slide(clamp((e.clientX-r.left)/r.width,.018,.982))
 }
 return <section className="sphere">
   <canvas className="pano" ref={cv} aria-label="Drag to look around the room, or use the arrow keys" tabIndex={0}/>
   {status==='loading'&&<div className="loading"><i className="spin"/>Opening panorama</div>}
   {status==='fail'&&<figure className="pano-error"><img src={viewUrl(style,'wide',night)} alt="Room preview"/><p>Enable WebGL 2 to use the 360° tour.</p></figure>}
   <div className="pano-head">
     <div className="pano-name"><span className="eyebrow">360° · {lightReady?(night?'Night study':'Daylight study'):style==='original'?'Original':ideas[signatures[style]].name+' · style pick'}</span><h2>{looks[style].title}</h2></div>
     <div className="pano-changes">
       <IconButton title="Previous panorama" onClick={()=>step(-1)}><ChevronLeft/></IconButton>
       <span>0{ids.indexOf(style)+1} / 07</span>
       <IconButton title="Next panorama" onClick={()=>step(1)}><ChevronRight/></IconButton>
       {lightReady&&<><span className="pano-separator"/>
       <IconButton title={night?'Show day panorama':'Show night panorama'} onClick={()=>setNight(!night)}>{night?<Sun/>:<Moon/>}</IconButton></>}
     </div>
   </div>
   {comparing&&<>
     <div className="pano-split" style={{left:at*100+'%'}} role="slider" tabIndex={0} aria-label="Compare panoramic rooms" aria-valuemin={2} aria-valuemax={98} aria-valuenow={Math.round(at*100)}
       onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);scrub(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))scrub(e)}} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){slide(clamp(at+(e.key==='ArrowRight'?.04:-.04),.018,.982));e.preventDefault()}}}>
       <i><ChevronsLeftRight size={23}/></i>
     </div>
     <div className="pano-legend"><span style={{opacity:at<.15?0:1}}>Original</span><span style={{opacity:at>.85?0:1}}>{looks[style].short}</span></div>
   </>}
   <div className="pano-zooms">
      <IconButton title="Zoom closer" onClick={()=>viewer.current?.zoom(-8)}><Plus/></IconButton>
      <IconButton title="Zoom wider" onClick={()=>viewer.current?.zoom(8)}><Minus/></IconButton>
      <IconButton title="Reset panorama view" onClick={()=>viewer.current?.aim('window')}><Focus/></IconButton>
   </div>
   <div className="pano-foot">
     <span className="pano-hint">Drag to look around · Scroll or pinch to zoom</span>
     <div className="pano-controls">
       <button className="secondary" aria-pressed={comparing} onClick={cycle}><Columns2 size={16}/>Compare</button>
       <div className="views">
        {([['window','Window'],['desk','Desk'],['bed','Bed'],['entry','Entry']] as [FocusKey,string][]).map(([key,label])=>
          <button key={key} aria-label={'Look at '+key} onClick={()=>viewer.current?.aim(key)}>{label}</button>)}
       </div>
       <button className="primary" onClick={()=>{p.open(null);p.setDesign(style);p.go('studio')}}>Open in 3D<ArrowUpRight size={16}/></button>
     </div>
   </div>
 </section>
}
