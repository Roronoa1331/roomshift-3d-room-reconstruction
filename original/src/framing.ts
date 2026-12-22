import {Vector3} from 'three'
import {type Id,type Key,type Layout,deg,layout,size,R,clamp} from './designs'
import {type Rect,corners,parts,bodies,obstacles} from './spatial'

// Preferred three-quarter directions for the initial orientation, measured in degrees.
// A furniture edit rotates this local preference with the piece.
const portraits:Record<Key,[number,number]>={
 bed:[113,34],desk:[-59,20],wardrobe:[62,20],chair:[32,23],
 fridge:[-64,21],scale:[-106,52],cabinet:[151,37],bin:[-85,43],shoes:[-139,45],rug:[-146,56]
}
type Prism={x:number,z:number,w:number,d:number,c:number,s:number,h:number}
function prism(r:Rect,h:number):Prism{
 return {x:r.x,z:r.z,w:r.w*.5+.015,d:r.d*.5+.015,c:Math.cos(deg(r.a)),s:Math.sin(deg(r.a)),h}
}
/** Intersect a bounded sight line with an oriented obstacle using its local slab intervals. */
function blocks(p:Vector3,q:Vector3,r:Prism){
 if(Math.min(p.y,q.y)>r.h)return false
 const px=p.x-r.x,pz=p.z-r.z
 const x=px*r.c-pz*r.s,z=pz*r.c+px*r.s
 const vx=(q.x-p.x)*r.c-(q.z-p.z)*r.s,vz=(q.z-p.z)*r.c+(q.x-p.x)*r.s
 let t0=.008,t1=.995
 if(Math.abs(vx)<1e-7){if(Math.abs(x)>r.w)return false}
 else{
   const a=(-r.w-x)/vx,b=(r.w-x)/vx
   t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b))
 }
 if(Math.abs(vz)<1e-7){if(Math.abs(z)>r.d)return false}
 else{
   const a=(-r.d-z)/vz,b=(r.d-z)/vz
   t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b))
 }
 return t0<t1&&p.y+(q.y-p.y)*(p.y>=q.y?t1:t0)<r.h
}
/** Fit the selected bounding box, then choose an angle with a clear view of its key points. */
export function portrait(id:Id,key:Key,data:Layout,ratio:number){
 const initial=layout(id)[key]!,at=data[key]??initial
 const {w,h,d}=size(id,key)
 const regular=key==='bed'?.69:key==='cabinet'&&id!=='original'&&id!=='reset'&&id!=='student'?.9:key==='wardrobe'&&id==='original'?2.46:h
 const look=new Vector3(at.x,Math.max(.085,regular*.46),at.z)
 const [yaw,tilt]=portraits[key]
 const vertices=parts(id,key,at).flatMap(r=>corners(r).flatMap(({x,z})=>[new Vector3(x,0,z),new Vector3(x,regular,z)]))
 const probes=vertices.map(v=>v.clone().lerp(look,.23))
 probes.push(look,look,look,look.clone().setY(.22*regular),look.clone().setY(.79*regular))
 // Parts above the eye and the narrow dogleg at the entrance are frequent blockers.
 const solids=bodies(id,data,key).filter(r=>r.id!=='rug'&&r.id!=='scale').map(r=>prism(r,
   r.tag==='Keyboard tray'?.73:r.id==='bed'?.58:r.id==='cabinet'?.65:size(id,r.id!).h))
 solids.push(...obstacles.map((r,i)=>prism(r,[R.h,.56,2.6,2.06][i])))
 solids.push(prism({x:2.695,z:3.204,w:.21,d:.55,a:0,tag:'Hanging clothes'},1.79))
 const small=Math.max(w,d,h)<.85
 let best=Infinity,clear=0
 const answer={pos:new Vector3(),aim:look,fov:0,span:0,visible:0}
 const aspect=clamp(ratio,.32,4.2)
 for(const turn of [0,-12,12,-25,25,-42,42,-64,64,-91,91,-118,118,-151,151,180]){
   const a=deg(yaw+turn+at.a-initial.a)
   for(const elevation of [tilt,tilt+12,tilt-9,tilt+24,69,78]){
     if(elevation>81)continue
     const b=deg(elevation)
     const dir=new Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b))
     const right=new Vector3(Math.cos(a),0,-Math.sin(a))
     const up=new Vector3().crossVectors(dir,right)
     const ext=vertices.map(v=>{
       const rel=v.clone().sub(look)
       return {k:rel.dot(dir),u:Math.abs(rel.dot(right)),v:Math.abs(rel.dot(up))}
     })
     for(const angle of [49,60,70,78]){
       const tan=Math.tan(deg(angle)*.5)
       const margin=small?.64:.79
       const dist=Math.max(small?.87:1.1,...ext.map(({k,u,v})=>k+Math.max(u/aspect,v)/(margin*tan)))
       const eye=look.clone().addScaledVector(dir,dist)
       const edge=Math.max(.09-eye.x,eye.x-R.w+.09,.1-eye.z,eye.z-R.l+.08,eye.y-R.h+.1,0)
       const corner=eye.z>R.d-.01&&eye.x<R.p+.045&&eye.y<R.h+.09
       const cost=Math.abs(turn)*.008+Math.abs(tilt-elevation)*.014+Math.abs(angle-51)*.011+Math.min(2,edge)*.94+
          (corner?3:0)+Math.max(0,.58-eye.y)*1.1+Math.max(0,dist-3.1)*.08
       if(cost>=best)continue
       const seen=probes.filter(q=>!solids.some(r=>blocks(eye,q,r))).length
       const score=cost+(probes.length-seen)*.75
       if(score<best){
         best=score;clear=seen
         answer.pos.copy(eye);answer.span=2*dist*tan;answer.fov=angle;answer.visible=clear/probes.length
       }
     }
   }
 }
 return answer
}
