import {type Point,type Pose,type Layout,type Id,type Key,keys,deg,area,labels,layout,size,R} from './designs'
export interface Rect extends Pose{w:number;d:number;id?:Key; tag:string}
const rect=(x:number,z:number,w:number,d:number,tag:string):Rect=>({x,z,w,d,a:0,tag})
export const obstacles=[
 rect(.5*R.p,(R.l+R.d)*.5,R.p,R.l-R.d,'Passage wall'),
 rect(1.416,.082,.98,.164,'Radiator'),
 rect(1.99,.104,.642,.208,'Curtain'),
 rect(R.p+.09,R.door+R.doorW*.5,.18,R.doorW,'Side door')
]
export const coords=(p:Point,a:number,x:number,z:number)=>({x:p.x+x*Math.cos(deg(a))+z*Math.sin(deg(a)),z:p.z-x*Math.sin(deg(a))+z*Math.cos(deg(a))})
export function corners(r:Rect){
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>coords(r,r.a,x*r.w*.5,z*r.d*.5))
}
export function parts(id:Id,key:Key,p:Pose){
 const {w,d,name}=size(id,key)
 const ret:Rect[]=[{...p,w,d,id:key,tag:name}]
 if(key==='desk'&&id==='original')ret.push({...coords(p,p.a,.071,d*.5+.094),w:.742,d:.188,a:p.a,tag:'Keyboard tray',id:key})
 return ret
}
export function bodies(id:Id,data:Layout,omit?:Key){
 return keys.flatMap(k=>data[k]&&k!==omit?parts(id,k,data[k]!):[])
}
export function hit(one:Rect,two:Rect,gap=0){
 const dX=two.x-one.x,dZ=two.z-one.z
 for(const a of [one.a,one.a+90,two.a,two.a+90]){
   const len=(r:Rect)=>(Math.abs(Math.cos(deg(a-r.a)))*r.w+Math.abs(Math.sin(deg(a-r.a)))*r.d)/2
   if(Math.abs(dX*Math.cos(deg(a))-dZ*Math.sin(deg(a)))>=len(one)+len(two)+gap-.00001)return false
 }
 return true
}
export function check(id:Id,data:Layout,key:Key,p:Pose):string|null{
 if(![p.a,p.x,p.z].every(Number.isFinite))return 'Invalid position'
 const cur=parts(id,key,p), blockers=bodies(id,data,key)
 for(const x of cur){
   if(corners(x).some(c=>c.x<.005||c.z<.005||c.x>R.w-.005||c.z>R.l-.005))return 'Room boundary'
   for(const ob of obstacles)if(hit(x,ob))return ob.tag
   for(const ob of blockers)if(ob.id!=='rug'&&key!=='rug'&&hit(x,ob,.004))return ob.tag
   // TV, fixed panel, tall units below AC and hooks. Door swing is unknown.
   if(labels[key].h>1.29&&hit(x,rect(R.w-.065,1.89,.13,.78,'TV')))return 'Wall TV'
   if(labels[key].h>1.38&&hit(x,rect(R.w-.065,3.185,.13,.57,'Hooks')))return 'Wall hooks'
   if(labels[key].h>1.72&&hit(x,rect(R.w-.04,3.86,.08,.39,'Panel')))return 'Service panel'
 }
 return null
}
export function problems(id:Id,layout:Layout){
 return keys.filter(k=>layout[k]).map(k=>({key:k,issue:check(id,layout,k,layout[k]!)})).filter(x=>x.issue)
}
export function walkable(id:Id,data:Layout,p:Point,r=.14){
 if(p.x<r||p.x>R.w-r||p.z<r||p.z>R.l-r)return false
 for(const b of [...obstacles,...bodies(id,data)]){
   if(b.id==='rug'||b.id==='scale')continue
   if(distance(p.x,p.z,prep(b))<r)return false
 }
 return true
}
function prep(r:Rect){return {...r,c:Math.cos(deg(r.a)),s:Math.sin(deg(r.a))}}
function distance(x:number,z:number,r:ReturnType<typeof prep>){
 const u=x-r.x,v=z-r.z
 const dx=Math.max(0,Math.abs(u*r.c-v*r.s)-r.w/2),dz=Math.max(0,Math.abs(u*r.s+v*r.c)-r.d/2)
 return Math.sqrt(dx*dx+dz*dz)
}
export type Stats={free:number,used:number,pct:number,width:number,path:Point[],bottleneck:Point|null,length:number,issues:ReturnType<typeof problems>}
export function measure(id:Id,data:Layout,grid=.025,trial?:Rect):Stats{
 const objects=bodies(id,data).filter(b=>b.id!=='rug')
 if(trial)objects.push(trial)
 const fill=objects.reduce((n,p)=>n+p.w*p.d,0)
 const blocks=[...objects, ...obstacles.filter(o=>o.tag!=='Side door')].map(prep)
 const W=Math.round(R.w/grid),D=Math.round(R.l/grid),n=W*D
 const coord=(i:number):Point=>({x:(i%W+.5)*grid,z:(Math.floor(i/W)+.5)*grid})
 const clr=new Float32Array(n)
 for(let i=0;i<n;i++){
   const {x,z}=coord(i)
   let c=Math.min(x,z,R.w-x)
   for(const b of blocks){if(c<=0)break;c=Math.min(c,distance(x,z,b))}
   clr[i]=c
 }
 const queue=new Int32Array(n),parent=new Int32Array(n)
 function route(radius:number){
   let first=0,next=0
   parent.fill(-2)
   for(let i=n-W;i<n;i++)if(clr[i]>=radius){queue[next++]=i;parent[i]=-1}
   while(first<next){
     const i=queue[first++],p=coord(i)
     if(p.z<=.535&&p.x>=.76&&p.x<=1.56)return i
     for(const j of [i-W,i-1,i+1,i+W,i-W-1,i-W+1,i+W-1,i+W+1]){
       if(j<0||j>=n||parent[j]!==-2||clr[j]<radius||Math.abs(j%W-i%W)>1)continue
       if(Math.abs(j-i)>1&&Math.abs(j-i)!==W){
        if(clr[Math.floor(j/W)*W+i%W]<radius||clr[Math.floor(i/W)*W+j%W]<radius)continue
       }
       parent[j]=i;queue[next++]=j
     }
   }
   return -1
 }
 let lo=0,hi=.61
 for(let i=0;i<9;i++){const mid=(lo+hi)/2; if(route(mid)===-1)hi=mid;else lo=mid}
 let cursor=route(Math.max(.007,lo-.002)),narrow=9,path:Point[]=[],bottleneck:Point|null=null,length=0
 while(cursor>=0){
   const pos=coord(cursor),prev=path.at(-1)
   if(prev)length+=Math.hypot(pos.x-prev.x,pos.z-prev.z)
   if(clr[cursor]<narrow){bottleneck=pos;narrow=clr[cursor]}
   path.push(pos);cursor=parent[cursor]
 }
 path=path.reverse().filter((_,i,a)=>!i||i%4===0||i===a.length-1)
 return {free:area-fill,used:fill,pct:fill/area*100,width:path.length?lo*2:0,path,bottleneck,length,issues:problems(id,data)}
}
/** Searches valid nearby configurations. The fitness term balances parking clearance and distance to the desk. */
export function findParking(id:Id,data:Layout){
 if(!data.desk||!data.chair)return null
 const d=data.desk
 let top=-Infinity,winner:Pose|undefined
 for(const x of [0,-.1,.1,-.2,.2,-.29,.29])for(const z of [.635,.705,.81,.945]){
    const p={...coords(d,d.a,x,z+(id==='original'?.19:0)),a:(d.a+180)%360}
    if(check(id,data,'chair',p))continue
    const score=measure(id,{...data,chair:p},.05).width-.14*Math.abs(x)-.16*(z-.635)
    if(score>top){winner=p;top=score}
 }
 return winner??null
}
export const original=measure('original',layout('original'))

/** Compare real changes to the current footprints, without mutating the current layout. */
export function reviewLayout(id:Id,data:Layout,now:Stats,base=layout(id)){
 const at=now.bottleneck
 let near:string[]=[]
 if(at){
    const blocks=[...bodies(id,data).filter(b=>b.id!=='rug'),...obstacles.filter(o=>o.tag!=='Side door')]
    const around=blocks.map(b=>({name:b.tag,value:distance(at.x,at.z,prep(b))}))
    around.push({name:'left wall',value:at.x},{name:'right wall',value:R.w-at.x},{name:'window wall',value:at.z})
    near=around.sort((a,b)=>a.value-b.value).filter((v,i,a)=>v.value<=a[0].value+.045).slice(0,2).map(v=>v.name.toLowerCase())
 }
 type Action={key:Key,pose:Pose,cm:number,shift:number,degrees:number,title:string}
 const trials:Action[]=[]
 const test=(key:Key,pose:Pose|undefined|null,title:string)=>{
    const prev=data[key]
    if(!prev||!pose||key==='rug')return
    const shift=Math.round(Math.hypot(pose.x-prev.x,pose.z-prev.z)*100)
    const degrees=Math.abs(Math.round(((pose.a-prev.a+540)%360)-180))
    if(!shift&&!degrees||check(id,data,key,pose))return
    const cm=Math.round(measure(id,{...data,[key]:pose}).width*100)
    if(cm>=Math.round(now.width*100)+3)trials.push({key,pose,cm,shift,degrees,title})
 }
 test('chair',findParking(id,data),'Try chair parking')
 for(const k of keys)test(k,base[k],'Restore '+size(id,k).name.toLowerCase())
 trials.sort((a,b)=>b.cm-a.cm||a.shift-b.shift)
 return {near,action:trials[0] as Action|undefined}
}
