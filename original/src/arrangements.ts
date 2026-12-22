import {layout,keys,type Key,type Pose,type Layout,type Id,size} from './designs'
import {measure,original,type Stats,coords,hit,bodies,type Rect} from './spatial'

/** The GLB and the film retain their authored poses. These alternatives use
 * the same item roots and metric coordinate system as the live floor plan. */
export const ideaKeys=['cross','tea','split','command','library','reverse','film'] as const
export type Idea=typeof ideaKeys[number]
export const signatures:Record<Id,Idea>={original:'film',reset:'cross',japandi:'tea',minimal:'split',future:'command',academia:'library',student:'reverse'}
const pose=(x:number,z:number,a=0):Pose=>({x,z,a})
const wardLeft=pose(.32,.54,90),wardRight=pose(2.461,.805,-90)
const workLeft=pose(.315,.591,90),workRight=pose(2.49,.814,-90)
const bedCross=pose(1.077,2.81,-90),bedRight=pose(2.269,1.46,180)
const alignments: Record<Exclude<Idea,'film'>,Layout>={
 cross:{
  bed:bedCross,wardrobe:wardLeft,desk:workRight,chair:pose(1.857,.68,90),
  fridge:pose(.311,1.395,90),cabinet:pose(.348,1.99,90),bin:pose(2.625,1.554),
  rug:pose(1.457,1.88,90)
 },
 tea:{
  bed:bedCross,wardrobe:wardRight,desk:workLeft,chair:pose(.933,.58,-90),
  fridge:pose(.31,1.477,90),cabinet:pose(.352,2.015,90),bin:pose(2.61,1.53),
  rug:pose(1.464,1.772,90)
 },
 split:{
  bed:pose(.525,2.263),wardrobe:wardRight,desk:workLeft,chair:pose(.933,.58,-90),
  fridge:pose(2.474,1.805,-90),cabinet:pose(1.371,3.087,90),bin:pose(2.621,2.338),
  rug:pose(1.407,1.88)
 },
 command:{
  bed:bedRight,wardrobe:wardLeft,desk:pose(.593,3.018,180),chair:pose(.705,2.37,0),
  fridge:pose(.31,1.516,90),cabinet:pose(1.502,.796),bin:pose(1.382,3.113),
  rug:pose(1.393,1.913)
 },
 library:{
  bed:bedRight,wardrobe:pose(.622,3.013,180),desk:workLeft,chair:pose(.933,.58,-90),
  fridge:pose(.31,1.891,90),cabinet:pose(.348,1.41,90),bin:pose(1.342,3.121),
  rug:pose(1.328,1.844)
 },
 reverse:{
  bed:pose(.52,2.26,180),wardrobe:wardLeft,desk:workRight,chair:pose(1.855,.574,90),
  fridge:pose(2.469,2.36,-90),cabinet:pose(1.264,1.816),bin:pose(2.623,1.65),
  rug:pose(1.417,2.598)
 }
}
export function arranged(id:Id,k:Idea=signatures[id]):Layout{
 const data=layout(id)
 if(id==='original'||k==='film')return data
 for(const key of keys){
    const next=alignments[k][key]
    if(data[key]&&next)data[key]={...next}
 }
 if(id==='future'){
    const desk=data.desk!
    data.rug={...coords(desk,desk.a,0,.688),a:desk.a+90}
    if(k==='command')data.rug=pose(.682,2.345,90)
    if(k==='library'||k==='split'||k==='tea')data.rug=k==='library'?pose(.979,.841):pose(1.219,.627,90)
 }
 if(k==='reverse'&&id!=='future'&&data.rug)data.rug=size(id,'rug').d>1.2?pose(1.792,2.975,90):pose(1.397,2.738)
 return data
}

export const ideas:Record<Idea,{name:string,tag:string,why:string,move:string,check:string}>={
 cross:{name:'Open centre',tag:'Space to move',
   why:'The bed runs across the short partition. Grouping the fridge and bedside unit on the left opens the middle and keeps the two tall pieces in place.',
   move:'Clear the loose items first. Move the fridge to the left, turn the bed a quarter turn and put the drawers beside the pillow. Dock the chair on the right.',
   check:'Check the gap at the foot of the bed, the hanging coats and the new outlet distance.'},
 tea:{name:'Window retreat',tag:'A calmer entrance',
   why:'A low bed frames the entrance. Put the desk on the left for side light and the wardrobe on the right so the view from the pillow ends at the window.',
   move:'Switch the desk and wardrobe between the two window corners. Turn the bed across the partition, facing the light. Keep the lamp by the pillow and tuck the fridge beside the desk.',
   check:'Check that the wardrobe is movable, the curtain clears its doors and the fridge has enough ventilation.'},
 split:{name:'Clear sightline',tag:'Balanced corners',
   why:'The desk and bed run down one side. The taller wardrobe and fridge line the other, leaving a direct view through the middle to the sill.',
   move:'Leave the bed along the left wall. Swap the desk and wardrobe, move the fridge closer to the wardrobe and turn the drawers to face the aisle.',
   check:'Check the wardrobe fittings, TV clearance, curtain travel and power on the left wall.'},
 command:{name:'Focus station',tag:'Dedicated workspace',
   why:'A desk facing the partition keeps the screen away from the window. The bed moves to the opposite wall, leaving the chair its own end of the room.',
   move:'Keep the wardrobe in place. Move the fridge to the left, place the desk against the partition and turn the chair toward it. Put the bed on the right with the pillow toward the window.',
   check:'Confirm the screen is secure and clears the foot of the bed. Check cable reach, the switch behind the desk and curtain travel.'},
 library:{name:'Reading room',tag:'A study by the window',
   why:'The writing desk and low book cabinet form a pair by the left wall. Move the tall wardrobe to the partition to give the window more light.',
   move:'Move the wardrobe to the partition. Put the desk under the AC and line up the drawers and fridge beside it. Move the bed to the right with the pillow by the window.',
   check:'Confirm the wardrobe can move and open, the AC outlet is clear and the TV is secure above the foot end.'},
 reverse:{name:'Quiet pillow',tag:'Less heavy lifting',
   why:'Keep the wardrobe and the desk where they are. Reverse the bed so your pillow is farther from the entry, with the drawers close by and more standing room at the foot.',
   move:'Turn the bed end for end, or change the bedding direction if the frame allows. Bring the drawers alongside the pillow, shift the fridge down the right wall and park the chair by the window.',
   check:'Check the AC airflow at pillow height and allow for the fridge door, curtain and keyboard tray.'},
 film:{name:'Film layout',tag:'Light touch',
   why:'Keep the large furniture in its familiar zones, as in the rendered style study. Close the tray and square up the chair.',
   move:'Leave the wardrobe and bed in place, organize the small pieces, clear the top of the fridge and align the chair.',
   check:'Check the wardrobe swing and the route with the tray and chair in use.'}
}
export const change=(a?:Pose,b?:Pose)=>{
 if(!a||!b)return {cm:0,turn:0}
 return {cm:Math.round(Math.hypot(a.x-b.x,a.z-b.z)*100),turn:Math.round(((b.a-a.a+540)%360)-180)}
}
export function sameLayout(a:Layout,b:Layout){
 return keys.every(k=>a[k]===b[k]||!!a[k]&&!!b[k]&&Math.hypot(a[k]!.x-b[k]!.x,a[k]!.z-b[k]!.z)<.0001&&Math.abs((a[k]!.a-b[k]!.a)%360)<.001)
}
export function matching(id:Id,data:Layout){
 if(id==='original')return null
 return ideaKeys.find(k=>sameLayout(arranged(id,k),data))??null
}
export const baseline=layout('original')
export const bigPieces=['bed','desk','wardrobe','fridge','cabinet'] as const
export type Lock=typeof bigPieces[number]
export function moved(data:Layout){
 return bigPieces.filter(key=>{const {cm,turn}=change(baseline[key],data[key]);return cm>=15||Math.abs(turn)>=45})
}
// Clearance checks for *parked* furniture. These are approximate working
// envelopes, not a certification of hinge direction or real appliance safety.
export function clearances(id:Id,data:Layout){
 const solids=bodies(id,data).filter(r=>r.id!=='rug'&&r.id!=='scale')
 const issues:string[]=[]
 for(const [key,w,d] of [['wardrobe',1.02,.51],['fridge',.45,.44],['cabinet',.40,.255],['desk',.735,.18]] as const){
   const piece=data[key]!
   const area:Rect={...coords(piece,piece.a,0,(size(id,key).d+d)*.5),w,d,a:piece.a,tag:key}
   for(const s of solids)if(s.id!==key&&!(key==='desk'&&s.id==='chair')&&hit(area,s))issues.push(key+' access / '+s.id)
 }
 return issues
}
export type Choice={key:Idea,data:Layout,stats:Stats,moves:Lock[],cm:number}
const cache=new Map<Id,Choice[]>()
export function choices(id:Id){
 const design=id==='original'?'reset':id
 if(!cache.has(design)){
   const list=ideaKeys.map(key=>{
    const data=arranged(design,key),stats=measure(design,data)
    return {key,data,stats,moves:moved(data),cm:Math.round(stats.width*100)}
   })
   cache.set(design,list)
 }
 return cache.get(design)!
}
export type Preference='style'|'room'|'easy'
export function ranked(id:Id,preference:Preference,locks:Lock[]){
 const fav=signatures[id==='original'?'reset':id]
 const eligible=choices(id).filter(o=>!o.stats.issues.length&&o.stats.width>original.width&&locks.every(k=>change(baseline[k],o.data[k]).cm===0&&change(baseline[k],o.data[k]).turn===0))
 return eligible.sort((a,b)=>{
   if(preference==='room')return b.stats.width-a.stats.width||a.moves.length-b.moves.length
   if(preference==='easy')return a.moves.length-b.moves.length||b.cm-a.cm
   return Number(b.key===fav)-Number(a.key===fav)||Number(a.key==='film')-Number(b.key==='film')||b.cm-a.cm||a.moves.length-b.moves.length
 })
}
