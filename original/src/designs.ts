/** Shared by the offline geometry builder, local site, film and model audit. Units are metres. */
export const ids = ['original','reset','minimal','japandi','future','academia','student'] as const
export type Id=typeof ids[number]
export const R={w:2.8,d:3.34,h:2.70,p:1.7,l:4.85,winL:.64,winR:2.15,sill:.57,top:2.18,recess:.65,door:3.77,doorW:.70,doorH:2.01}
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
  bed:{w:1,d:2.1,h:.85,name:'Single bed',desc:'Pillow at the passage end. Leave the foot clear of the wardrobe and allow for bedding spill.'},
  wardrobe:{w:1.04,d:.61,h:2.18,name:'Tall wardrobe',desc:'Hinges face the aisle. Keep the AC outlet and service access clear. Confirm whether this cabinet is fixed before shifting it.'},
  chair:{w:.63,d:.63,h:1.2,name:'Swivel chair',desc:'Park the wheels toward the desk between sessions. The plan reserves a square around the five-star base.'},
  desk:{w:1.12,d:.58,h:1.6,name:'Desk & hutch',desc:'Keep the monitor facing across the room, with the window at your side. Check the curtain, TV and pull-out tray before moving.'},
  fridge:{w:.46,d:.49,h:1.13,name:'Mini fridge',desc:'Preserve door swing, outlet reach and the ventilation space in the appliance manual. Keep loose items off the top.'},
  cabinet:{w:.44,d:.64,h:.48,name:'Bedside unit',desc:'Keep everyday items here so the desktop stays clear. The handle and back face are approximations.'},
  bin:{w:.25,d:.25,h:.31,name:'Waste bin',desc:'Tuck into the gap between the desk and refrigerator, within reach of the chair.'},
  shoes:{w:.65,d:.29,h:.21,name:'Footwear',desc:'Arrange pairs along the passage wall. Avoid the side door and keep the panel accessible.'},
  scale:{w:.28,d:.27,h:.025,name:'Floor pad',desc:'A dark rectangle appears by the cable. It may be a scale. Its use is uncertain.'},
  rug:{w:.62,d:1.47,h:.012,name:'Bedside rug',desc:'A thin removable textile. Keep edges off the doorway and away from moving casters.'},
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
 original:{title:'Original room',short:'Original',tag:'Video reconstruction',palette:['#dedbd1','#c69b68','#747989','#272932','#bd3233'],wall:'#e6e2d9',timber:'#cda26f',temp:4600,power:97,
 summary:'A sleep wall opposite a compact workstation, joined by one shared aisle.',
 why:'At 12.06 s, the seat sits out near the window and the tray is open. Loose bedding reaches into the aisle. At 2.37 s, shoes and a cable share the entry strip. The bedding, crowded desk and hanging clothes leave little visible sill.',
 remove:'Start with the loose cable and items on top of the fridge. Give both a home before buying storage.',
 move:'Retract the tray and park the chair square to the desk. Fold dry clothes into the wardrobe and clear the sill around the tree.',
 buy:'Try the zero-cost layout for three days first. Measure the bed base, aisle and door clearances before ordering anything.',
 hint:'The side door is visible. The end of the entrance and the wall behind the camera are unknown.'},
 reset:{title:'Zero-cost reset',short:'Zero-cost',tag:'Use what you own',palette:['#e2dfd6','#cca270','#9da5b7','#353c44','#b6373e'],wall:'#e6e2d9',timber:'#cda26f',temp:4600,power:97,
 summary:'Get the shared aisle back with the furniture already here.',
 why:'The keyboard tray can give space back instantly. Turning the chair and docking it to the right leaves the wardrobe approach open. The tree stays on the sill and the flag stays above the bed.',
 remove:'Clear the empty packaging, loose bottles and cups. Put the dark floor pad and other small items inside the bedside unit if they fit.',
 move:'Pair the shoes against the wall. Route the loose lead behind the fridge without trapping it. Stow dry coats in the wardrobe and fold the blue duvet onto the bed.',
 buy:'Nothing. Reuse the current bedding, cabinet, hooks, chair, desk, curtain and decorations.',
 hint:'Stow the travel case off the AC side if it fits in the wardrobe. The proposed storage position is hidden, so check it first.'},
 minimal:{title:'Modern Minimalist',short:'Minimalist',tag:'Room to breathe',palette:['#f0ede4','#d9c8ab','#a6a59a','#696b62','#333631'],wall:'#f0ede3',timber:'#dbbd95',temp:3800,power:93,
 summary:'A pale, quiet sleep wall and one uninterrupted working surface.',
 why:'The cupboard and hutch are the two largest visual masses. Light, removable facing and a simple curtain pull them together. Keeping the central lane visible does more here than adding another cabinet.',
 remove:'Store the flag and garland flat. Put spare chargers and the dark floor pad in the existing cabinet. Keep the top of the fridge clear.',
 move:'Rotate the bedside unit to face the aisle. Dock the seat to the forward part of the desk and pull the curtain away from the hutch.',
 buy:'Start with closed hutch bins, a task strip and a pale cover. Add the framed relief and the low rug only if they fit.',
 hint:'The light finish is a removable treatment or a color study. The original floor, radiator and wall screen stay.'},
 japandi:{title:'Cozy Japandi',short:'Japandi',tag:'Light, wood & linen',palette:['#f3e8d5','#d3b389','#a0734b','#808563','#3c4236'],wall:'#e8dcc5',timber:'#c18e5c',temp:3050,power:97,
 summary:'Amber paper light, textured linen and an open view to the window.',
 why:'The hanging laundry obscures the deepest part of the room. Clearing the rail after drying and using a single small plant lets the sill read as an extension of the room. Low light at the pillow creates a separate evening zone.',
 remove:'Pack the garland, flag and seasonal tree together. Take dry clothing off the window rail. Move bottles off the fridge.',
 move:'Pull the curtain to the desk side. Park the chair squarely, set the reading lamp toward the headboard and contain the duvet inside the bed edge.',
 buy:'Prioritize a shaded LED lamp, washable olive cover and woven desk basket. Add the removable art and mat next.',
 hint:'Use the existing hanging points for the textile print if permitted. Keep the curtain, lamp and greenery clear of the heater.'},
 future:{title:'AI Developer Workspace',short:'Developer',tag:'Focus after dark',palette:['#202b3a','#3b4a5e','#8b9fbb','#55e6f6','#9882fa'],wall:'#344155',timber:'#41495a',temp:4500,power:93,
 summary:'Keep the music keyboard, lift the laptop and separate task light from color.',
 why:'At 15.56 s, the laptop is hidden behind the monitor. A low riser, cable channel and retractable tray reduce daily setup. Cool light stays behind the screen. The main task light can stay neutral.',
 remove:'Put loose leads and stationery into a single tray. Store the wall textile while the removable light panel is in use.',
 move:'Square the monitor to the chair, raise the laptop to one side and keep the keyboard drawer free to close. Keep the small bin away from the caster arc.',
 buy:'Start with a riser, neutral task bar and cable clips. Diffused color lighting, a cover and graphic panels are optional.',
 hint:'The digital artwork is illustrative. Use the existing TV only if its inputs support your device. Check dorm power and mounting rules.'},
 academia:{title:'Luxury Dark Academia',short:'Academia',tag:'A private study',palette:['#253531','#543d31','#80563d','#8a3837','#d2af6d'],wall:'#33443e',timber:'#795039',temp:2850,power:106,
 summary:'A deep green study with a brass reading pool and a burgundy runner.',
 why:'A darker backdrop softens the contrast of the black wall screen and the hutch. Local lighting over the desk and bedside keeps the small room usable without relying on the ceiling fixture alone.',
 remove:'Pack the holiday ornaments and large flag away. Move rarely used accessories into closed storage and preserve a clear desktop.',
 move:'Put books upright at the side of the hutch, away from the music keyboard. Dock the chair and align the runner along the bed, away from the passage.',
 buy:'Start with a banker-style LED lamp, bookends and a washable throw. Brass-tone frames, curtain and runner complete the study.',
 hint:'Treat the dark wall and walnut as previews. Use permitted removable backing and covers. Avoid permanent stain or paint.'},
 student:{title:'Student Makeover',short:'Student',tag:'Spend where it counts',palette:['#eae5d6','#c79a64','#9099a4','#b95636','#26383a'],wall:'#e6e2d9',timber:'#cda26f',temp:3950,power:97,
 summary:'Keep the flag, blue bedding and red chair. Solve the everyday snags first.',
 why:'The unassigned items are small. A clip light, file box, cable ties and narrow rack do the most work without replacing the electronics or cabinet. A rust-colored accent repeats the red in the existing chair.',
 remove:'Clear the fridge top and the loose lead. Stow the floor pad and out-of-season clothes using the space already available.',
 move:'Fold the bedding and pair the shoes vertically. Center the chair at the desk, close the tray after work and keep one daily coat on the existing hooks.',
 buy:'Buy ties and a desk file first. Add the light and shoe rack when the budget allows. The textile extras can wait.',
 hint:'Skip storage bags if the bed has a closed base. The original curtain, flag, chair and most textiles remain.'}
}
export function defaults(id:Id):Settings{
 const {wall,temp,power}=looks[id]
 return {wall,temp,power,night:id==='future'||id==='original'||id==='reset'||id==='academia',decor:true,wood:'design'}
}
const pose=(x:number,z:number,a=0):Pose=>({x,z,a})
export function layout(id:Id):Layout{
 const fit:Layout={
   wardrobe:pose(.32,.54,90),bed:pose(.52,2.261),desk:pose(2.489,.828,-90),chair:pose(1.85,.815,90),
   fridge:pose(2.5,2.13,-90),cabinet:pose(1.28,2.988,180),bin:pose(2.597,1.631),
   shoes:pose(2.65,4.095,-90)
 }
 switch(id){
  case 'original':return {...fit,desk:pose(2.49,.814,-90),chair:pose(1.573,.758,22),fridge:pose(2.519,2.1,-90),
    cabinet:pose(1.27,2.989,180),bin:pose(2.452,1.657),scale:pose(2.608,2.735,-4),shoes:pose(2.606,4.13,-90)}
  case 'reset':return {...fit,fridge:pose(2.511,2.1,-90),cabinet:pose(1.26,2.989,180),shoes:pose(2.645,4.175,-90),chair:pose(1.862,.807,90)}
  case 'minimal':return {...fit,desk:pose(2.49,.779,-90),chair:pose(1.853,.639,90),cabinet:pose(1.351,3.09,90),fridge:pose(2.501,2.155,-90),rug:pose(1.396,1.927)}
  case 'japandi':return {...fit,chair:pose(1.858,.73,90),fridge:pose(2.5,2.163,-90),cabinet:pose(1.264,2.99,180),rug:pose(1.395,1.833)}
  case 'future':return {...fit,desk:pose(2.494,.863,-90),chair:pose(1.83,.93,90),cabinet:pose(1.354,3.09,90),bin:pose(2.592,1.662),fridge:pose(2.5,2.215,-90),rug:pose(1.781,1.054,0)}
  case 'academia':return {...fit,chair:pose(1.85,.722,90),cabinet:pose(1.259,2.982,180),rug:pose(1.399,1.826),shoes:pose(2.65,4.21,-90),fridge:pose(2.51,2.057,-90)}
  case 'student':return {...fit,chair:pose(1.861,.865,90),fridge:pose(2.51,2.1,-90),rug:pose(1.357,1.976)}
 }
}
export const price=(n:number)=>'¥'+n.toLocaleString('en-US')
export const deg=(a:number)=>a*Math.PI/180
export const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
export const fixed=(n:number)=>n.toFixed(2)
