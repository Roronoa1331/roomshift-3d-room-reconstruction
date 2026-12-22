/** Shared by the offline geometry builder, local viewer and model tests. Units are metres. */
export const ids = ['original','reset','minimal','japandi','future','academia','student'] as const
export type Id=typeof ids[number]
export const R={w:3.4,d:3.85,h:2.8,p:1.9125,l:5.6,winL:.79,winR:2.64,sill:.7,top:2.34,recess:.38,door:4.36,doorW:.78,doorH:2.05}
export const area=R.w*R.d+(R.w-R.p)*(R.l-R.d)
export const keys=['bed','wardrobe','chair','desk','fridge','cabinet','bin','shoes','scale','rug'] as const
export type Key=typeof keys[number]
export type Point={x:number,z:number}
export type Pose=Point & {a:number}
export type Layout=Partial<Record<Key,Pose>>
export type Dimensions={w:number,d:number,h:number,name:string,desc:string}
export type Wood='design'|'ash'|'oak'|'walnut'|'graphite'
export const woods:Record<Wood,string>={design:'',ash:'#e5d8bf',oak:'#c99864',walnut:'#714630',graphite:'#3c4143'}
export type Settings={wall:string,wood:Wood,temp:number,power:number,decor:boolean,night:boolean}
export const labels:Record<Key,Dimensions>={
  bed:{w:1,d:2.1,h:.85,name:'Single bed',desc:'Example furniture footprint. Dimensions are in metres.'},
  wardrobe:{w:1.04,d:.61,h:2.18,name:'Tall wardrobe',desc:'Example furniture footprint. Dimensions are in metres.'},
  chair:{w:.63,d:.63,h:1.2,name:'Swivel chair',desc:'Example furniture footprint. Dimensions are in metres.'},
  desk:{w:1.12,d:.58,h:1.6,name:'Desk & hutch',desc:'Example furniture footprint. Dimensions are in metres.'},
  fridge:{w:.46,d:.49,h:1.13,name:'Mini fridge',desc:'Example furniture footprint. Dimensions are in metres.'},
  cabinet:{w:.44,d:.64,h:.48,name:'Bedside unit',desc:'Example furniture footprint. Dimensions are in metres.'},
  bin:{w:.25,d:.25,h:.31,name:'Waste bin',desc:'Example furniture footprint. Dimensions are in metres.'},
  shoes:{w:.65,d:.29,h:.21,name:'Footwear',desc:'Example furniture footprint. Dimensions are in metres.'},
  scale:{w:.28,d:.27,h:.025,name:'Floor pad',desc:'Example furniture footprint. Dimensions are in metres.'},
  rug:{w:.62,d:1.47,h:.012,name:'Bedside rug',desc:'Example furniture footprint. Dimensions are in metres.'},
}
export function size(id:Id,k:Key):Dimensions{
 const base=labels[k]
 if(k==='shoes'&&id!=='original')return {...base,w:id==='reset'?.57:.49,d:.26,h:id==='reset'?.12:.47,name:id==='reset'?'Paired shoes':'Shoe rack'}
 if(k==='rug'){
   if(id==='future')return {...base,w:.58,d:1.19,name:'Desk mat'}
   if(id==='minimal'||id==='student')return {...base,w:.56,d:1.15}
 }
 return base
}
export type Look={title:string,short:string,tag:string,palette:string[],wall:string,timber:string,temp:number,power:number,summary:string,why:string,remove:string,move:string,buy:string,hint:string}
export const looks:Record<Id,Look>={
 original:{title:'Sample room',short:'Sample',tag:'Synthetic sample',palette:['#dedbd1','#c69b68','#747989','#272932','#bd3233'],wall:'#e6e2d9',timber:'#cda26f',temp:4600,power:97,
 summary:'A compact fictional room with a projecting entrance and a desk by the window.',
 why:'Synthetic sample.',remove:'Group loose items before moving furniture.',move:'Use the layout preview to compare furniture positions.',buy:'Measure the room before selecting furniture.',hint:'This preset describes a synthetic room.'},
 reset:{title:'Zero-cost reset',short:'Zero-cost',tag:'Use what you own',palette:['#e2dfd6','#cca270','#9da5b7','#353c44','#b6373e'],wall:'#e6e2d9',timber:'#cda26f',temp:4600,power:97,
 summary:'Rearrange the existing furniture to open the centre.',
 why:'Use what you own.',remove:'Group loose items before moving furniture.',move:'Use the layout preview to compare furniture positions.',buy:'Measure the room before selecting furniture.',hint:'This preset describes a synthetic room.'},
 minimal:{title:'Modern Minimalist',short:'Minimalist',tag:'Room to breathe',palette:['#f0ede4','#d9c8ab','#a6a59a','#696b62','#333631'],wall:'#f0ede3',timber:'#dbbd95',temp:3800,power:93,
 summary:'Place the bed and desk along the same wall to open a sightline.',
 why:'Room to breathe.',remove:'Group loose items before moving furniture.',move:'Use the layout preview to compare furniture positions.',buy:'Measure the room before selecting furniture.',hint:'This preset describes a synthetic room.'},
 japandi:{title:'Cozy Japandi',short:'Japandi',tag:'Light, wood & linen',palette:['#f3e8d5','#d3b389','#a0734b','#808563','#3c4236'],wall:'#e8dcc5',timber:'#c18e5c',temp:3050,power:97,
 summary:'Turn the bed toward the window and place the desk to one side.',
 why:'Light, wood & linen.',remove:'Group loose items before moving furniture.',move:'Use the layout preview to compare furniture positions.',buy:'Measure the room before selecting furniture.',hint:'This preset describes a synthetic room.'},
 future:{title:'AI Developer Workspace',short:'Developer',tag:'Focus after dark',palette:['#202b3a','#3b4a5e','#8b9fbb','#55e6f6','#9882fa'],wall:'#344155',timber:'#41495a',temp:4500,power:93,
 summary:'Put the desk on the partition to separate working and sleeping areas.',
 why:'Evening workspace.',remove:'Group loose items before moving furniture.',move:'Use the layout preview to compare furniture positions.',buy:'Measure the room before selecting furniture.',hint:'This preset describes a synthetic room.'},
 academia:{title:'Luxury Dark Academia',short:'Academia',tag:'A private study',palette:['#253531','#543d31','#80563d','#8a3837','#d2af6d'],wall:'#33443e',timber:'#795039',temp:2850,power:106,
 summary:'Combine darker finishes with a reading area near the window.',
 why:'A private study.',remove:'Group loose items before moving furniture.',move:'Use the layout preview to compare furniture positions.',buy:'Measure the room before selecting furniture.',hint:'This preset describes a synthetic room.'},
 student:{title:'Student Makeover',short:'Student',tag:'Spend where it counts',palette:['#eae5d6','#c79a64','#9099a4','#b95636','#26383a'],wall:'#e6e2d9',timber:'#cda26f',temp:3950,power:97,
 summary:'Reverse the bed and put the cabinet within reach of the pillow.',
 why:'Everyday essentials.',remove:'Group loose items before moving furniture.',move:'Use the layout preview to compare furniture positions.',buy:'Measure the room before selecting furniture.',hint:'This preset describes a synthetic room.'}
}
export function defaults(id:Id):Settings{
 const {wall,temp,power}=looks[id]
 return {wall,temp,power,night:id==='future'||id==='original'||id==='reset'||id==='academia',decor:true,wood:'design'}
}
const pose=(x:number,z:number,a=0):Pose=>({x,z,a})
export function layout(id:Id):Layout{
 const fit:Layout={
   wardrobe:pose(0.387,0.621,90),bed:pose(0.629,2.6),desk:pose(3.01,0.952,-90),chair:pose(2.24,0.937,90),
   fridge:pose(3.02,2.45,-90),cabinet:pose(1.55,3.44,180),bin:pose(3.14,1.88),
   shoes:pose(3.21,4.71,-90)
 }
 switch(id){
  case 'original':return {...fit,desk:pose(3.01,0.936,-90),chair:pose(1.9,0.872,22),fridge:pose(3.05,2.42,-90),
    cabinet:pose(1.54,3.44,180),bin:pose(2.97,1.91),scale:pose(3.16,3.15,-4),shoes:pose(3.15,4.75,-90)}
  case 'reset':return {...fit,fridge:pose(3.04,2.42,-90),cabinet:pose(1.52,3.44,180),shoes:pose(3.2,4.8,-90),chair:pose(2.25,0.928,90)}
  case 'minimal':return {...fit,desk:pose(3.01,0.896,-90),chair:pose(2.24,0.735,90),cabinet:pose(1.63,3.55,90),fridge:pose(3.03,2.48,-90),rug:pose(1.69,2.22)}
  case 'japandi':return {...fit,chair:pose(2.25,0.839,90),fridge:pose(3.02,2.49,-90),cabinet:pose(1.53,3.44,180),rug:pose(1.69,2.11)}
  case 'future':return {...fit,desk:pose(3.02,0.992,-90),chair:pose(2.21,1.07,90),cabinet:pose(1.64,3.55,90),bin:pose(3.14,1.91),fridge:pose(3.02,2.55,-90),rug:pose(2.16,1.21,0)}
  case 'academia':return {...fit,chair:pose(2.24,0.83,90),cabinet:pose(1.52,3.43,180),rug:pose(1.69,2.1),shoes:pose(3.21,4.84,-90),fridge:pose(3.04,2.37,-90)}
  case 'student':return {...fit,chair:pose(2.25,0.995,90),fridge:pose(3.04,2.42,-90),rug:pose(1.64,2.27)}
 }
}
export const price=(n:number)=>'¥'+n.toLocaleString('en-US')
export const deg=(a:number)=>a*Math.PI/180
export const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
export const fixed=(n:number)=>n.toFixed(2)
