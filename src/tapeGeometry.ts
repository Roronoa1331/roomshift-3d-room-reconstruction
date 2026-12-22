import {type Id,type Layout,type Point,type Key,R,clamp} from './designs'
import {type Rect,bodies,corners,obstacles,parts} from './spatial'
export type End=Point&{tag:string}
export type TapeLine={a:End,b:End,title:string}
export type TapePreset='aisle'|'window'|'entry'|'sill'
type Edge={a:Point,b:Point,tag:string}
export const gapNames:Record<TapePreset,string>={aisle:'Bed to fridge',window:'Seat to wardrobe',entry:'Passage width',sill:'Sill depth'}
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const along=(s:Edge,f:number)=>({x:s.a.x+f*(s.b.x-s.a.x),z:s.a.z+f*(s.b.z-s.a.z),tag:s.tag})
const project=(s:Edge,q:Point)=>{
 const x=s.b.x-s.a.x,z=s.b.z-s.a.z
 return along(s,clamp(((q.x-s.a.x)*x+(q.z-s.a.z)*z)/(x*x+z*z||1),0,1))
}
function sides(b:Rect){
 const c=corners(b)
 return c.map((a,i)=>({a,b:c[(i+1)%4],tag:b.tag}))
}
export function boundaries(id:Id,data:Layout):Edge[]{
 const room=[
    [0,0,R.w,0,'Window wall'],[0,0,0,R.d,'Bed wall'],[0,R.d,R.p,R.d,'Partition'],
    [R.p,R.d,R.p,R.l,'Passage wall'],[R.p,R.l,R.w,R.l,'Open entrance'],[R.w,R.l,R.w,0,'Right wall'],
    [R.winL,0,R.winL,-R.recess,'Sill return'],[R.winR,0,R.winR,-R.recess,'Sill return'],
    [R.winL,-R.recess,R.winR,-R.recess,'Window']
 ] as const
 const shell=room.map(([x,z,u,v,tag])=>({a:{x,z},b:{x:u,z:v},tag}))
 return [...shell,...bodies(id,data).flatMap(sides),...obstacles.filter(item=>item.tag==='Radiator').flatMap(sides)]
}
export function snapPoint(q:Point,edges:Edge[],radius=.075):End{
 const point={x:clamp(Math.round(q.x*100)/100,0,R.w),z:clamp(Math.round(q.z*100)/100,-R.recess,R.l),tag:'Free point'}
 if(point.x<R.p&&point.z>R.d){
    if(R.p-point.x<point.z-R.d)point.x=R.p
    else point.z=R.d
 }
 if(point.x<R.winL||point.x>R.winR)point.z=Math.max(0,point.z)
 if(radius<=0)return point
 let to:End=point,best=radius
 for(const edge of edges){
   const hit=project(edge,point)
   // A small preference for nearby corners helps select the same position by touch.
   for(const [option,cost] of [[hit,1],[along(edge,0),.71],[along(edge,1),.71]] as const){
     const score=distance(option,point)*cost
     if(score<best-.0000001){to=option;best=score}
   }
 }
 return to
}
/** Minimum segment distance between two disjoint, oriented furniture footprints. */
export function gap(id:Id,data:Layout,which:TapePreset):TapeLine{
 const title=gapNames[which]
 if(which==='entry')return {a:{x:R.p,z:R.d+.23,tag:'Passage wall'},b:{x:R.w,z:R.d+.23,tag:'Right wall'},title}
 if(which==='sill')return {a:{x:(R.winL+R.winR)/2,z:-R.recess,tag:'Window'},b:{x:(R.winL+R.winR)/2,z:0,tag:'Window wall'},title}
 const [left,right]:[Key,Key]=which==='aisle'?['bed','fridge']:['wardrobe','chair']
 const l=parts(id,left,data[left]!)[0],r=parts(id,right,data[right]!)[0]
 let best=Infinity,centered=Infinity,answer:TapeLine|undefined
 function consider(a:End,b:End){
   const dist=distance(a,b),cost=distance(a,l)+distance(b,r)
   if(dist<best-1e-7||Math.abs(dist-best)<1e-7&&cost<centered){
      answer={a,b,title};best=dist;centered=cost
   }
 }
 for(const one of sides(l))for(const two of sides(r)){
    for(const f of [0,.5,1]){
      const a=along(one,f),b=along(two,f)
      consider(a,project(two,a))
      consider(project(one,b),b)
    }
 }
 return answer!
}
