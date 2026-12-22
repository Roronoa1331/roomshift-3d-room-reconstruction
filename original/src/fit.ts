import {type Id,type Layout,R} from './designs'
import {bodies,coords,hit,measure,obstacles,type Rect,type Stats} from './spatial'

/** A temporary, axis-aligned test item. Distances in centimetres at the interface, metres in the solver. */
export type Trial={w:number,d:number,x:number,z:number}
export const cm=(m:number)=>Math.round(m*100)
export const trialRect=(a:Trial):Rect=>({...a,a:0,tag:'Test footprint'})
const box=(x:number,z:number,w:number,d:number,tag:string):Rect=>({x,z,w,d,tag,a:0})
export function constraints(id:Id,data:Layout){
 const furniture=bodies(id,data).filter(r=>r.id!=='rug')
 const hard=[...furniture,...obstacles]
 const working:Rect[]=[
  box((R.p+R.w)*.5,(R.l+R.d)*.5,R.w-R.p,R.l-R.d,'Entry passage'),
  box(1.412,.285,1.065,.242,'Radiator approach'),
  box(2.5,.19,.6,.38,'Behind the hutch'),
  box(2.70,3.185,.2,.57,'Coat hooks')
 ]
 for(const f of furniture){
    const gap=f.id==='wardrobe'?.46:f.id==='fridge'?.46:f.id==='cabinet'?.3:f.id==='desk'&&f.tag!=='Keyboard tray'?.54:0
    if(!gap)continue
    const name=f.id==='wardrobe'?'Wardrobe doors':f.id==='fridge'?'Fridge door':f.id==='cabinet'?'Bedside access':'Desk access'
    working.push({...coords(f,f.a,0,(f.d+gap)/2),w:f.w,d:gap,a:f.a,tag:name})
    if(f.id==='fridge')working.push({...f,w:f.w+.16,d:f.d+.16,tag:'Refrigerator buffer'})
 }
 return {hard,working}
}
interface Concern{message:string,hard:boolean}
export function concern(b:Rect,context:ReturnType<typeof constraints>):Concern|null{
 if(b.x-b.w/2<.005||b.z-b.d/2<.005||b.x+b.w/2>R.w-.005||b.z+b.d/2>R.l-.005)return {message:'Room boundary',hard:true}
 for(const ob of context.hard)if(hit(b,ob,.004))return {message:ob.tag,hard:true}
 for(const ob of context.working)if(hit(b,ob))return {message:ob.tag,hard:false}
 return null
}
export type Suggestion={trial:Trial,stats:Stats,count:number}
/**
 * Score a finite set of candidate locations. Reject overlaps and estimated use zones.
 * Try both axes on a 5 cm grid. Candidates that preserve the current route get priority.
 * Recompute a 2.5 cm route on shortlisted placements before ranking them.
 */
export function suggest(id:Id,data:Layout,w:number,d:number,base:Stats):Suggestion|null{
 const context=constraints(id,data)
 const top:Map<number,{point:Trial;rank:number}>=new Map()
 let count=0
 function distanceToPath(pt:Trial){
   let best=Infinity
   for(const p of base.path){
     const x=Math.max(0,Math.abs(pt.x-p.x)-pt.w/2)
     const z=Math.max(0,Math.abs(pt.z-p.z)-pt.d/2)
     best=Math.min(best,x*x+z*z)
   }
   return Math.min(.95,Math.sqrt(best))
 }
 for(const [width,depth] of (w===d?[[w,d]]:[[w,d],[d,w]])){
    for(let j=1;j*5+cm(depth)<=cm(R.d);j++){
     for(let i=1;i*5+cm(width)<=cm(R.w);i++){
       const p={x:.05*i+width/2,z:.05*j+depth/2,w:width,d:depth}
       if(concern(trialRect(p),context))continue
       count++
       const wall=Math.min(p.x-width/2,p.z-depth/2,R.w-p.x-width/2)
       const rank=distanceToPath(p)*1.3-wall*.32-(width!==w?.012:0)
       const key=Math.floor(p.x/.43)*100+Math.floor(p.z/.43)*2+Number(width===w)
       const prev=top.get(key)
       if(!prev||prev.rank<rank)top.set(key,{point:p,rank})
     }
    }
 }
 if(!count)return null
 let best:Suggestion|null=null,score=-Infinity
 for(const {point,rank} of [...top.values()].sort((a,b)=>b.rank-a.rank).slice(0,7)){
   const stats=measure(id,data,.025,trialRect(point))
   const value=stats.width+rank*.025
   if(value>score){score=value;best={trial:point,stats,count}}
 }
 return best
}
