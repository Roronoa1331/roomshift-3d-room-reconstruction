import * as T from 'three'
import {tween} from '../../src/tween'
import {type Id,type Key,type Layout,type Pose,type Settings,keys,clamp,deg,defaults,layout,R,size} from './designs'
import {check,walkable} from './spatial'
import {portrait} from './framing'
import { RoomWorld, type SurveyCam,type Shell,V,fetchRoom,lerp,ease } from './world'

export type View='orbit'|'plan'|'walk'|'room'|'desk'|'bed'|'focus'
export type StageMode='home'|'studio'|'scan'
export type ScanState='cloud'|'wire'|'material'|'match'|'build'
export type StageState={
 mode:StageMode;replay?:number;id:Id;data:Layout;settings:Settings;view:View;revision:number;
 selected:Key|null;split:number|null;ortho:boolean;walls:Shell;ceiling:boolean;wire:boolean;measure:boolean;
 move:boolean;explode:boolean;scan?:ScanState;pose?:SurveyCam;progress?:number;paused?:boolean;
 onSelect:(key:Key|null)=>void; onMove:(key:Key,p:Pose)=>void;onIssue:(s:string)=>void;onLoad:(b:boolean)=>void
}
type CameraState={pos:T.Vector3;aim:T.Vector3;zoom:number}
type DragState={x:number;y:number;sx:number;sy:number;mode:'rotate'|'pan'|'move'|'look';pick:Key|null;offset:T.Vector3;valid?:Pose;issue?:string}
export const camPresets={
 home:[.77,.555,6.48,1.465,1.115,1.92],
 orbit:[-.683,.593,6.38,1.65,.98,2.226],
 plan:[0,1.5707,6.33,1.42,.47,2.085],
 room:[1.959,1.66,3.315,1.207,1.048,1.06],
 desk:[.976,1.24,1.6,2.46,1.095,.865],
 bed:[2.17,1.53,1.015,.49,.99,2.34]
}
const SHOT_IN=1.12
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function angle(p:T.Vector3){return Math.atan2(p.x,p.z)}
export class Engine{
 gl:T.WebGLRenderer
 canvas:HTMLCanvasElement
 state:StageState
 worlds=new Map<Id,RoomWorld>()
 width=0;height=0
 small=false;dead=false
 loaded=false;lastLoad=0
 camera=new T.PerspectiveCamera(42,1,.014,70)
 ortho=new T.OrthographicCamera(-1,1,1,-1,.014,70)
 active:T.PerspectiveCamera|T.OrthographicCamera=this.camera
 aim=V(1.4,1.1,1.85); pos=V(5.1,4.85,7);span=6.3;fov=36
 homeSince=0;lastMove=0;lastTime=0;needs=true;paused=false
 from?:Id;sourceLayout?:Layout;mix=1;anim?:ReturnType<typeof tween>;motion?:ReturnType<typeof tween>
 cursor=new Map<number,{x:number,y:number}>()
 drag?:DragState
 ray=new T.Raycaster();plane=new T.Plane(V(0,1,0),0)
 keys=new Set<string>();walkInput=[0,0];moveAmt=0;explode=0
 animFrom?:Layout;editMix=1;edit?:ReturnType<typeof tween>
 controls=new AbortController()
 labels:HTMLElement[]=[]
 pins:HTMLElement[]=[]
 constructor(gl:T.WebGLRenderer,s:StageState){
   this.gl=gl;this.state=s;this.canvas=gl.domElement
   if(import.meta.env.DEV)(window as any).rsEngine=this
   this.small=this.canvas.clientWidth<720||navigator.maxTouchPoints>1
   gl.autoClear=false;gl.setClearColor(0x000000,0)
   gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.08
   gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap
   gl.shadowMap.autoUpdate=false
   gl.outputColorSpace=T.SRGBColorSpace
   this.homeSince=performance.now()*.001
   this.setSize()
   this.center(false)
   this.load()
   const ctx=this.controls.signal
   const cv=this.canvas
   cv.addEventListener('contextmenu',this.cancel,{signal:ctx})
   cv.addEventListener('pointerdown',this.down,{signal:ctx})
   cv.addEventListener('pointermove',this.move,{signal:ctx})
   cv.addEventListener('pointerup',this.up,{signal:ctx})
   cv.addEventListener('lostpointercapture',this.release,{signal:ctx})
   cv.addEventListener('pointercancel',this.release,{signal:ctx})
   cv.addEventListener('wheel',this.scroll,{signal:ctx,passive:false})
   window.addEventListener('keydown',this.keydown,{signal:ctx})
   window.addEventListener('keyup',this.keyup,{signal:ctx})
   window.addEventListener('blur',this.blur,{signal:ctx})
 }
 cancel=(e:Event)=>e.preventDefault()
 async load(){
    const {id,split,mode,scan}=this.state
    const tk=++this.lastLoad
    const list:Id[]=[id]
    if(split!=null&&id!=='original')list.push('original')
    const missing=list.some(v=>!this.worlds.has(v))
    if(missing)this.state.onLoad(false)
    try{
      const assets=await Promise.all(list.map(async key=>[key,await fetchRoom(key)] as const))
      if(this.dead||tk!==this.lastLoad)return
      for(const [key,raw] of assets){
        if(!this.worlds.has(key))this.worlds.set(key,new RoomWorld(key,raw,this.small))
      }
      const next=this.worlds.get(id)!
      if(mode==='scan'&&scan==='cloud')await next.survey()
      if(this.dead||tk!==this.lastLoad)return
      this.loaded=true;this.state.onLoad(true)
      this.needs=true;this.paused=false
      next.select(this.state.selected)
      if(this.from&&this.from!==id&&this.worlds.has(this.from)&&!reduced()&&mode!=='scan'){
         this.anim?.kill();this.mix=0
         this.anim=tween(1.22,'sine',value=>{this.mix=value},()=>{this.from=undefined;this.needs=true;this.trim()})
      }else{this.mix=1;this.from=undefined;this.trim()}
    }catch(err){
      console.error('Room load error',err)
      this.state.onIssue('The model could not load. Reopen the local package in a WebGL 2 browser.')
    }
 }
 trim(){
   const keep=new Set([this.state.id,this.from,'original'])
   for(const [id,w] of this.worlds)if(!keep.has(id)&&this.worlds.size>(this.small?2:3)){w.dispose();this.worlds.delete(id)}
 }
 update(s:StageState){
   if(this.dead)return
   const prev=this.state
   this.state=s;this.needs=true
   const changed=s.id!==prev.id
   if(changed){
     this.sourceLayout=prev.data;this.from=this.worlds.has(prev.id)?prev.id:undefined;this.edit?.kill();this.editMix=1
     this.anim?.kill();this.mix=1;this.drag=undefined
   }
   if(changed||s.split!=null&&prev.split==null||s.scan==='cloud'&&prev.scan!=='cloud')this.load()
   if(s.selected!==prev.selected||changed||s.split!==prev.split)this.worlds.get(s.id)?.select(s.split==null?s.selected:null)
   const replay=s.replay!==prev.replay&&!!s.replay
   if((s.data!==prev.data||replay)&&!changed&&!this.drag&&s.mode==='studio'){
     this.anim?.kill();this.from=undefined;this.mix=1
     this.animFrom=replay?layout('original'):prev.data;this.editMix=0;this.edit?.kill()
     const major=Object.keys(s.data).filter(k=>s.data[k as Key]!==prev.data[k as Key]).length>1
     this.edit=tween(reduced()?.001:replay?2.1:major?1.38:.4,major||replay?'linear':'sine',value=>{this.editMix=value},()=>{this.needs=true})
   }
   if(s.mode==='studio'&&s.data!==prev.data&&['room','bed','desk'].includes(s.view)||s.mode!==prev.mode||s.view!==prev.view||s.revision!==prev.revision||s.ortho!==prev.ortho||s.scan!==prev.scan||s.pose?.frame!==prev.pose?.frame||s.mode==='studio'&&s.view==='focus'&&s.selected!==prev.selected){
     this.center(s.mode!=='scan'&&prev.mode!=='scan'&&s.view!=='walk')
   }
   this.canvas.style.cursor=s.view==='walk'?'crosshair':s.move?'move':'grab'
 }
 setSize(){
   const w=this.canvas.clientWidth,h=this.canvas.clientHeight
   if(!w||!h)return false
   if(this.width!==w||this.height!==h){this.width=w;this.height=h;this.needs=true;return true}
   return false
 }
 zoomBy(f:number){
   this.motion?.kill()
   const delta=this.pos.clone().sub(this.aim),d=delta.length()
   const newD=clamp(d*f,.24,28)
   this.span=clamp(this.span*newD/d,.38,15)
   this.pos.copy(this.aim).addScaledVector(delta,newD/d)
   this.lastMove=performance.now()*.001;this.needs=true
 }
 center(animate=true){
   const {view,mode,selected,id,pose,scan,ortho}=this.state
   let p=V(),a=V(),span=6.15,fov=34
   this.camera.up.set(0,1,0);this.ortho.up.set(0,1,0)
   const aspect=this.width/Math.max(this.height,1)
   if(mode==='scan'&&pose&&scan==='match'){
     p=V(...pose.position);a=p.clone().add(V(...pose.forward));fov=pose.verticalFovDeg
     this.camera.up.copy(V(...pose.up));this.ortho.up.copy(this.camera.up);animate=false
   }else if(mode!=='home'&&view==='walk'){
     p=V(2.103,1.56,3.805);a=V(1.567,1.233,.17);fov=aspect<.85?84:68
     if(!walkable(id,this.state.data,{x:p.x,z:p.z})){
       p.set(2.111,1.57,4.507)
     }
   }else if(mode==='studio'&&(view==='bed'||view==='desk')&&id!=='original'){
     const target=portrait(id,view,this.state.data,aspect)
     p=target.pos;a=target.aim;span=target.span;fov=target.fov
   }else if(mode==='studio'&&(view==='room'||view==='bed'||view==='desk')){
     const [x,y,z,tx,ty,tz]=camPresets[view]
     p=V(x,y,z);a=V(tx,ty,tz);fov=aspect<.8?85:view==='desk'?55:65
     if(view==='room'&&Math.abs(this.state.data.bed?.a??0)===90){
       p=V(2.404,1.65,3.232);a=V(1.072,1.024,1.153);fov=aspect<.8?86:70
     }
     span=view==='desk'?1.63:2.78
   }else if(mode==='studio'&&view==='focus'&&selected){
     const target=portrait(id,selected,this.state.data,aspect)
     p=target.pos;a=target.aim;span=target.span;fov=target.fov
   }else{
     const k=mode==='home'?'home':view==='plan'?'plan':'orbit'
     let [az,el,s,x,y,z]=camPresets[k]
     if(mode==='home'){
       this.homeSince=performance.now()*.001
       az=aspect>.94?.936:.583
       el=aspect<1?.58:.546
       s=aspect>1.19?6.18:6.6
       x=1.45;y=.893;z=2.217
     }
     if(mode==='scan'){s=6.32;az=-.74;el=.53;y=1.18;z=2.035}
     if(view==='plan'&&mode==='studio'){s=6.79}
     if(this.state.explode){az=-1.16;el=.661;x=.945;y=1.705;z=2.167;s=10.1}
     const minW=this.state.explode?7.65:view==='plan'?3.57:mode==='studio'&&aspect<1?6.62:5.78
     span=Math.max(s,minW/Math.max(.2,aspect))
     a.set(x,y,z)
     fov=mode==='home'?29:32
     const dist=span/(2*Math.tan(deg(fov/2)))
     p=a.clone().add(V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(dist))
   }
   if(!ortho&&view!=='plan'&&mode==='studio'&&view==='orbit'&&aspect<.83)span*=1.03
   this.motion?.kill();this.lastMove=0
   const from=this.pos.clone(),ta=this.aim.clone(),sz=this.span,oldF=this.fov
   if(animate&&!reduced()){
      this.motion=tween(.92,'quartic',value=>{
        this.pos.lerpVectors(from,p,value);this.aim.lerpVectors(ta,a,value)
        this.span=lerp(sz,span,value);this.fov=lerp(oldF,fov,value);this.needs=true
      })
   }else{this.pos.copy(p);this.aim.copy(a);this.span=span;this.fov=fov}
   this.needs=true
 }
 keydown=(e:KeyboardEvent)=>{
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.ctrlKey||e.metaKey||e.altKey||this.state.paused)return
    if(this.state.view==='walk'&&['w','s','a','d','arrowleft','arrowright','arrowdown','arrowup'].includes(e.key.toLowerCase())){e.preventDefault();this.keys.add(e.key.toLowerCase())}
 }
 keyup=(e:KeyboardEvent)=>this.keys.delete(e.key.toLowerCase())
 blur=()=>{this.keys.clear();this.walkInput=[0,0];this.drag=undefined;this.cursor.clear()}
 scroll=(e:WheelEvent)=>{
    if(this.state.scan==='match')return
    if(this.state.view==='walk'){this.step(0,-Math.sign(e.deltaY)*.11);return}
    e.preventDefault()
    this.zoomBy(Math.exp(clamp(e.deltaY,-145,145)*.0016))
 }
 project(x:number,y:number,z:number){
   const p=V(x,y,z).project(this.active)
   return {x:(p.x*.5+.5)*this.width,y:(.5-p.y*.5)*this.height,visible:p.z<1&&p.z>=-1&&Math.abs(p.x)<1&&Math.abs(p.y)<1}
 }
 cast(x:number,y:number){
    const r=this.canvas.getBoundingClientRect()
    this.ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),this.active)
 }
 pick(x:number,y:number){
   const world=this.worlds.get(this.state.id)
   if(!world)return null
   this.cast(x,y)
   const hits=this.ray.intersectObjects(world.group.children,true)
   for(const {object} of hits){
     if(!object.visible||object.userData.shadowpad)continue
     let root=object
     while(root.parent&&root.parent!==world.group)root=root.parent
     if(!root.visible)continue
     if(root.userData.entity)return root.userData.entity as Key
     if(['north','west','east','ceiling','passage','return'].includes(root.userData.layer))break
   }
   return null
 }
 down=(e:PointerEvent)=>{
    if(this.state.paused||!this.loaded||!this.worlds.has(this.state.id)||this.state.scan==='match')return
    const {clientX:x,clientY:y}=e
    this.canvas.setPointerCapture(e.pointerId)
    this.cursor.set(e.pointerId,{x,y});this.lastMove=performance.now()*.001
    this.motion?.kill()
    if(this.cursor.size>1){this.drag=undefined;return}
    const s=this.state,walk=s.view==='walk'
    const pick=s.mode==='studio'&&s.split===null?this.pick(x,y):null
    const offset=V()
    let mode:DragState['mode']=walk?'look':e.button!==0||e.shiftKey||s.view==='plan'?'pan':'rotate'
    if(pick&&s.data[pick]&&!walk&&!s.explode&&!e.shiftKey&&e.button===0&&(s.move||s.selected===pick)){
       const p=s.data[pick]!
       if(this.ray.ray.intersectPlane(this.plane,offset)){
         offset.sub(V(p.x,0,p.z))
         mode='move';s.onSelect(pick)
       }
    }
    this.drag={x,y,sx:x,sy:y,mode,pick,offset}
    this.canvas.style.cursor=mode==='move'?'move':'grabbing'
 }
 turn(dx:number,dy:number){
    const d=this.pos.clone().sub(this.aim)
    const walk=this.state.view==='walk'
    const yaw=angle(d)-dx*.0061
    const el=clamp(Math.asin(d.y/d.length())+dy*(walk?-.0042:.0052),walk?-1.34:-.11,1.557)
    d.setFromSphericalCoords(d.length(),Math.PI/2-el,yaw)
    if(walk)this.aim.copy(this.pos).sub(d)
    else this.pos.copy(this.aim).add(d)
 }
 pan(dx:number,dy:number){
   const right=V().setFromMatrixColumn(this.active.matrixWorld,0),up=V().setFromMatrixColumn(this.active.matrixWorld,1)
   const vec=right.multiplyScalar(-dx*this.span/this.height).addScaledVector(up,dy*this.span/this.height)
   this.aim.add(vec);this.pos.add(vec)
 }
 move=(e:PointerEvent)=>{
   const c=this.cursor.get(e.pointerId)
   if(!c)return
   const x=e.clientX,y=e.clientY,dx=x-c.x,dy=y-c.y
   this.cursor.set(e.pointerId,{x,y});this.lastMove=performance.now()*.001
   this.needs=true
   if(this.cursor.size===2){
     const other=Array.from(this.cursor.entries()).find(([k])=>k!==e.pointerId)![1]
     const old=Math.hypot(other.x-c.x,other.y-c.y),now=Math.hypot(other.x-x,other.y-y)
     if(now>6&&this.state.view!=='walk'){this.zoomBy(old/now);this.pan(dx*.5,dy*.5)}
     return
   }
   const d=this.drag
   if(!d||Math.hypot(d.sx-x,d.sy-y)<4)return
   if(d.mode==='move'&&d.pick){
     this.cast(x,y)
     const ground=this.ray.ray.intersectPlane(this.plane,V())
     if(!ground)return
     const {id,data}=this.state,p=data[d.pick]!
     ground.sub(d.offset)
     const next={x:Math.round(ground.x*100)/100,z:Math.round(ground.z*100)/100,a:p.a}
     const fail=check(id,data,d.pick,next)
     const w=this.worlds.get(id)!
     if(fail){
       if(d.issue!==fail){d.issue=fail;this.state.onIssue('Blocked by '+fail.toLowerCase());w.select(d.pick,true)}
     }else{
       d.valid=next
       if(d.issue){d.issue='';this.state.onIssue('');w.select(d.pick)}
     }
   }else if(d.mode==='pan')this.pan(dx,dy)
   else this.turn(dx,dy)
 }
 up=(e:PointerEvent)=>{
   const d=this.drag,s=this.state
   if(d&&this.cursor.size===1){
     if(d.mode==='move'&&d.pick){
       if(d.valid&&!d.issue)s.onMove(d.pick,d.valid)
       this.worlds.get(s.id)?.select(d.pick)
     }
     if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<5&&s.mode==='studio'&&s.split===null)s.onSelect(d.pick)
   }
   this.release(e)
 }
 release=(e:PointerEvent)=>{
    this.cursor.delete(e.pointerId);this.drag=undefined;this.needs=true
    this.canvas.style.cursor=this.state.move?'move':this.state.view==='walk'?'crosshair':'grab'
 }
 step(side:number,forward:number){
   const f=this.aim.clone().sub(this.pos);f.y=0;f.normalize()
   const delta=V(-f.z,0,f.x).multiplyScalar(side).addScaledVector(f,forward)
   const start=this.pos.clone(),s=this.state
   if(walkable(s.id,s.data,{x:start.x+delta.x,z:start.z},.125))this.pos.x+=delta.x
   if(walkable(s.id,s.data,{x:this.pos.x,z:start.z+delta.z},.125))this.pos.z+=delta.z
   this.aim.add(this.pos.clone().sub(start));this.needs=true
 }
 advance(dt:number){
   const k=(...s:string[])=>s.some(v=>this.keys.has(v))?1:0
   const side=k('d','arrowright')-k('a','arrowleft')+this.walkInput[0],fwd=k('w','arrowup')-k('s','arrowdown')+this.walkInput[1]
   if(Math.abs(side)+Math.abs(fwd)>0){
     const k=1.12*Math.min(.06,dt)/Math.max(1,Math.hypot(fwd,side))
     this.step(side*k,fwd*k)
   }
 }
 frame(now:number,force=false){
   if(this.dead||!this.loaded||this.state.paused&&!force)return
   const dt=now-this.lastTime
   if(this.setSize())this.center(false)
   const s=this.state,w=this.worlds.get(s.id)
   if(!w||!this.width||!this.height)return
   const walk=s.view==='walk'
   if(walk)this.advance(dt)
   const focus=s.mode==='home'||s.scan==='cloud'
   const idle=focus&&!reduced()&&!this.lastMove&&!this.cursor.size
   const exploding=Math.abs(this.explode-Number(s.explode))>.001
   if(!force&&!this.needs&&this.mix>=1&&this.editMix>=1&&!exploding&&(!idle||dt<(this.small?.05:.031)))return
   this.lastTime=now;this.needs=false
   const aspect=this.width/this.height
   const flat=(s.ortho||s.view==='plan')&&s.mode!=='home'&&!walk
   this.active=flat?this.ortho:this.camera
   const c=this.active
   c.near=this.pos.distanceTo(this.aim)>5?.54:.016
   c.position.copy(this.pos)
   if(idle){
      const f=now-this.homeSince
      const offset=this.pos.clone().sub(this.aim)
      offset.applyAxisAngle(V(0,1,0),s.scan==='cloud'?.27*Math.sin(.41*f):.067*Math.sin(.31*f)-.085*Math.exp(-f*1.1))
      c.position.copy(this.aim).add(offset)
   }
   c.lookAt(this.aim)
   if(c instanceof T.OrthographicCamera){
      c.right=this.span*aspect*.5;c.left=-c.right;c.top=this.span*.5;c.bottom=-c.top
   }else{c.aspect=aspect;c.fov=this.fov}
   c.updateProjectionMatrix();c.updateMatrixWorld()
   this.explode=lerp(this.explode,+s.explode,reduced()?1:1-Math.exp(-4.5*Math.min(dt,.15)))
   if(!exploding)this.explode=+s.explode
   const p=s.progress??1
   const activeLayout=this.drag?.pick&&this.drag.valid?{...s.data,[this.drag.pick]:this.drag.valid}:s.data
   const old=this.from&&this.worlds.get(this.from),other=s.split!=null?this.worlds.get('original'):undefined
   const fromData=old?(this.sourceLayout??layout(old.id)):this.editMix<1?this.animFrom:undefined
   const t=old?this.mix:this.editMix
   w.place(activeLayout,fromData,t,this.explode);w.light(s.settings,now,s.mode==='home');w.follow(s.selected)
   // Keep the outside walls cut away during the flight into the room.
   // The interior shell closes after the eye has passed the wall and ceiling.
   const entering=s.mode==='studio'&&(['desk','bed'].includes(s.view)||s.view==='room'&&this.motion?.isActive())
   const eye=c.position
   const inside=eye.y<R.h-.08&&eye.x>.03&&eye.x<R.w-.03&&eye.z>.03&&(eye.z<R.d-.03||eye.x>R.p+.03)
   const walls=entering&&s.walls==='full'&&!inside?'cut':s.walls
   const ceiling=s.ceiling&&(!entering||inside)
   const gl=this.gl
   gl.setScissorTest(false);gl.clear()
   const draw=(r:RoomWorld,u:number,v:number,wire=false,cloud=false,ref=false)=>{
     if(v-u<=.00001)return
     r.shell(walls,ceiling,c,wire,cloud,this.explode)
     const w0=this.width
     gl.setScissorTest(true)
     gl.setScissor(Math.round(u*w0),0,Math.round(v*w0)-Math.round(u*w0),this.height)
     if(wire){
       gl.shadowMap.needsUpdate=false
       r.scene.overrideMaterial=r.surface;gl.render(r.scene,c)
       r.scene.overrideMaterial=r.wireMat;gl.render(r.scene,c)
       r.scene.overrideMaterial=null
     }else{
       // A cutaway casts different shadows as walls open. Regenerate after edits.
       const sig=[walls,ceiling,walls==='cut'&&Math.round(c.position.x*2),walls==='cut'&&Math.round(c.position.z*2),s.settings.night,s.settings.decor,ref,JSON.stringify(activeLayout)].join('|')
       if((r.scene.userData.shadow!==sig||this.mix<1||this.editMix<1||exploding||force||this.drag?.mode==='move')&&!cloud){
          r.scene.userData.shadow=sig;gl.shadowMap.needsUpdate=true
       }
       gl.render(r.scene,c)
     }
   }
   const edge=s.split??0
   if(other&&s.id!=='original'){
      other.place(layout('original'))
      other.light({...defaults('original'),night:s.settings.night},now)
      draw(other,0,edge,s.wire,false,true)
   }
   if(s.scan==='build'){
     draw(w,0,p,false)
     draw(w,p,1,true)
   }else if(old&&old!==other&&old!==w&&this.mix<1){
     old.place(activeLayout,this.sourceLayout??layout(old.id),this.mix,this.explode)
     draw(old,edge+(1-edge)*this.mix,1,s.wire)
     draw(w,edge,edge+(1-edge)*this.mix,s.wire)
   }else draw(w,other?edge:0,1,s.wire||s.scan==='wire',s.scan==='cloud')
   gl.setScissorTest(false)
   this.measureLabels()
   if(this.pins.length)this.updatePins(w)
 }
 updatePins(w:RoomWorld){
   const claimed:{x:number,y:number,pad:number}[]=[]
   const mini=this.width<602||this.height<490
   const offsets:Partial<Record<Key,[number,number]>>={bed:[-4,83],wardrobe:[-109,-12],desk:[-104,-44],chair:[14,-62],fridge:[85,-30],cabinet:[90,39]}
   for(const el of this.pins){
     const key=el.dataset.pin as Key
     const base=w.parts[key]?.position
     if(!base||this.explode<.51||!this.state.explode){el.hidden=true;continue}
     const {x:x0,y:y0,visible}=this.project(base.x,base.y+size(w.id,key).h*.63,base.z)
     const pad=mini?14:21+(el.textContent?.length??3)*3.8
     const [ox,oy]=offsets[key]!
     const k=mini?0:clamp(Math.min(this.height/700,this.width/880),.75,1.62)
     const x=clamp(x0+ox*k,pad+7,this.width-pad-7),y=clamp(y0+oy*k,48,this.height-44)
     const hidden=!visible||claimed.some(c=>Math.abs(c.x-x)<pad+c.pad&&Math.abs(c.y-y)<32)
     el.hidden=hidden
     if(hidden)continue
     el.classList.toggle('mini',mini)
     const rod=el.firstElementChild as HTMLElement
     rod.style.width=Math.hypot(x0-x,y0-y)+'px'
     rod.style.transform='rotate('+Math.atan2(y0-y,x0-x)+'rad)'
     el.style.opacity=String(ease((this.explode-.51)/.41))
     el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
     claimed.push({x,y,pad})
   }
 }
 measureLabels(){
   const s=this.state
   if(!s.measure||!this.labels.length)return
   const lines=this.labels[0].parentElement?.querySelectorAll<HTMLElement>('.dim-path')
   const project=(raw:string)=>{const [x,y,z]=raw.split(',').map(Number);return this.project(x,y,z)}
   this.labels.forEach((el,i)=>{
     const ob=s.selected&&this.worlds.get(s.id)?.parts[s.selected]
     const pt=s.explode&&s.selected&&ob?this.project(ob.position.x,ob.position.y+size(s.id,s.selected).h+.15,ob.position.z):project(el.dataset.p!)
     el.hidden=!pt.visible||!s.measure
     const line=lines?.[i]
     if(line&&el.dataset.a&&el.dataset.b){
       const a=project(el.dataset.a),b=project(el.dataset.b)
       const d=Math.hypot(b.x-a.x,b.y-a.y)
       if(d<18)el.hidden=true
       line.hidden=!a.visible||!b.visible||el.hidden
       line.style.width=d+'px'
       line.style.transform='translate('+a.x+'px,'+a.y+'px) rotate('+Math.atan2(b.y-a.y,b.x-a.x)+'rad)'
     }
     const x=clamp(pt.x,el.offsetWidth/2+6,this.width-el.offsetWidth/2-6)
     el.style.transform='translate('+x+'px,'+clamp(pt.y,18,this.height-18)+'px) translate(-50%,-50%)'
   })
 }
 snapshot(){
   this.frame(performance.now()/1000,true)
   return this.canvas.toDataURL('image/png')
 }
 dispose(){
   this.dead=true;this.controls.abort();this.anim?.kill();this.edit?.kill();this.motion?.kill()
   this.worlds.forEach(r=>r.dispose());this.worlds.clear()
   this.canvas.style.cursor=''
 }
}
