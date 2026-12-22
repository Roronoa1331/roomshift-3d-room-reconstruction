type Easing='linear'|'sine'|'quartic'

/** Animate existing studio transitions using the browser frame clock. */
export function tween(seconds:number,easing:Easing,update:(progress:number)=>void,complete?:()=>void){
 const started=performance.now()
 let active=true
 let frame=requestAnimationFrame(step)
 function step(now:number){
   const t=Math.max(0,Math.min(1,(now-started)/(seconds*1000)))
   const progress=easing==='sine'?(1-Math.cos(Math.PI*t))/2:
     easing==='quartic'?(t<.5?8*t**4:1-(-2*t+2)**4/2):t
   update(progress)
   if(t<1)frame=requestAnimationFrame(step)
   else {active=false;complete?.()}
 }
 return {isActive:()=>active,kill:()=>{active=false;cancelAnimationFrame(frame)}}
}
