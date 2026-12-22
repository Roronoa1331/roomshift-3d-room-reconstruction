import * as T from 'three'
import { layout, looks, R, size, deg, type Id, type Key } from '../src/designs'

/** A fictional room built from simple furniture and original geometric details. */
export function makeRoom(id: Id) {
 const room = new T.Scene()
 const look = looks[id]
 room.name = look.title
 room.userData = { units: 'metres', source: 'Procedural synthetic sample', preset: id }

 function assembly(name: string, layer: string) {
   const group = new T.Group()
   group.name = name
   group.userData.layer = layer
   room.add(group)
   return group
 }
 function paint(name: string, color: string, roughness = .82) {
   const mat = new T.MeshStandardMaterial({color, roughness})
   mat.name = name
   return mat
 }
 function box(parent: T.Group, mat: T.MeshStandardMaterial, x: number, y: number, z: number, w: number, h: number, d: number) {
   const mesh = new T.Mesh(new T.BoxGeometry(w,h,d), mat)
   mesh.name = mat.name
   mesh.position.set(x,y,z)
   parent.add(mesh)
 }
 const plaster = paint('wall: plaster', look.wall)
 const wood = paint('wood: oak', look.timber)
 const trim = paint('Painted trim', '#e5dac5')
 const frame = paint('Powder-coated metal', '#2f373b')
 const cloth = paint('Woven textile', look.palette[3])
 const white = paint('Linen', '#e6ddc9')
 const teal = paint('Matte ceramic', '#5d8c88')
 const rust = paint('Clay', '#bf7957')
 const dark = paint('Dark upholstery', '#454357')
 const screen = paint('Monitor', '#25353e', .37)
 const glass = paint('glass: diffuse window', '#e5f2fd', .25)
 const {w,d,h,p,l,winL,winR,sill,top,recess,door,doorW,doorH} = R
 const floor = assembly('Ash plank floor','floor')
 const planks = Array.from({length:5}, (_,i) =>
   paint('Timber floor', new T.Color('#b89870').offsetHSL(.008*i,0,.025*(i-2)).getStyle()))
 for(let i=0;i<16;i++) {
   const x=(i+.5)*w/16
   const end=i*w/16>=p-.001?l:d
   let start=0
   for(let j=0;start<end-.005;j++) {
     const length=Math.min(end-start, j===0?.48+(i%4)*.24:1.22)
     box(floor,planks[(i*7+j*3)%5],x,-.045,start+length/2,w/16-.004,.09,length-.003)
     start+=length
   }
 }
 for(const [layer,x,z,breadth,length] of [
   ['west',-.05,d/2,.1,d],['east',w+.05,l/2,.1,l],['return',p/2,d+.05,p,.1],
 ] as const) {
   const wall = assembly(layer,layer)
   box(wall,plaster,x,h/2,z,breadth,h,length)
   box(wall,trim,x,.055,z,breadth+.035,.11,length+.015)
 }
 const hall = assembly('Passage and door','passage')
 for(const [start,end] of [[d,door],[door+doorW,l]]) {
   box(hall,plaster,p-.05,h/2,(start+end)/2,.1,h,end-start)
 }
 box(hall,plaster,p-.05,(h+doorH)/2,door+doorW/2,.1,h-doorH,doorW)
 box(hall,wood,p-.04,doorH/2,door+doorW/2,.08,doorH-.026,doorW-.024)
 box(hall,frame,p+.025,1.02,door+.11,.038,.04,.115)
 const north = assembly('Window wall','north')
 const gap=winR-winL
 const mid=(winR+winL)/2
 box(north,plaster,winL/2,h/2,-.05,winL,h,.1)
 box(north,plaster,(w+winR)/2,h/2,-.05,w-winR,h,.1)
 box(north,plaster,mid,sill/2,-.05,gap,sill,.1)
 box(north,plaster,mid,(top+h)/2,-.05,gap,h-top,.1)
 box(north,trim,mid,sill,-recess/2,gap+.13,.07,recess+.13)
 box(north,trim,mid,top,-recess/2,gap,.08,recess)
 for(const x of [winL,winR])box(north,trim,x,(sill+top)/2,-recess/2,.07,top-sill,recess)
 box(north,glass,mid,(sill+top)/2,-recess,gap,top-sill,.04)
 box(north,frame,mid,(sill+top)/2,-recess+.025,.048,top-sill,.06)
 box(north,frame,mid,1.37,-recess+.025,gap,.045,.065)
 for(let i=0;i<12;i++)box(north,trim,mid-.44+.08*i,.33,.098,.066,.43,.14)
 box(assembly('Ceiling','ceiling'),white,w/2,h+.05,d/2,w,.10,d)
 const prints = assembly('Geometric wall tiles','west')
 prints.userData.decor=true
 for(let i=0;i<15;i++) {
   const mat=[teal,rust,frame,wood,white][(i*7+Math.floor(i/5))%5]
   box(prints,mat,.022,1.68+(i%3)*.17,1.26+Math.floor(i/3)*.24,.044,.118,.173)
 }
 const panels = assembly('Pinboard','east')
 panels.userData.decor=true
 box(panels,wood,w-.022,1.73,2.3,.046,.61,1.17)
 for(let i=0;i<11;i++)box(panels,[white,rust,teal][i%3],w-.05,1.59+(i%3)*.12,1.83+i*.088,.013,.07,.048+(i%3)*.02)

 for(const [key,pose] of Object.entries(layout(id)) as [Key,NonNullable<ReturnType<typeof layout>[Key]>][]) {
   const {w,d,h,name}=size(id,key)
   const item=assembly(name,'item')
   item.userData.entity=key
   item.position.set(pose.x,0,pose.z)
   item.rotation.y=deg(pose.a)
   const add=(mat: T.MeshStandardMaterial,x: number,y: number,z: number,a: number,b: number,c: number)=>box(item,mat,x,y,z,a,b,c)
   if(key==='bed') {
     add(wood,0,.21,0,w,.24,d)
     add(white,0,.38,0,w-.035,.17,d-.03)
     add(cloth,0,.476,-.17,w-.055,.035,d*.78)
     add(white,0,.51,d*.34,w*.72,.09,.28)
     add(wood,0,(h+.01)/2,d*.48,w,h-.01,.055)
     add(rust,0,.497,-d*.36,w-.06,.016,.20)
   } else if(key==='desk') {
     for(const x of [-1,1])for(const z of [-1,1])add(frame,x*(w/2-.055),.36,z*(d/2-.055),.037,.72,.038)
     add(wood,0,.736,0,w,.052,d)
     add(screen,0,.99,-.13,.56,.32,.041)
     add(frame,0,.84,-.13,.055,.125,.06)
     add(frame,0,.777,.12,.33,.022,.12)
     add(teal,w*.39,.81,-.10,.10,.10,.10)
     if(id==='original')add(wood,.071,.664,d/2+.094,.742,.043,.188)
   } else if(key==='chair') {
     add(dark,0,.50,0,.46,.09,.45)
     add(cloth,0,.845,-.202,.44,.60,.08)
     add(frame,0,.25,0,.10,.44,.10)
     add(frame,0,.09,0,w,.052,.082)
     add(frame,0,.09,0,.082,.052,d)
   } else if(key==='wardrobe'||key==='cabinet'||key==='fridge') {
     add(key==='fridge'?white:wood,0,h/2,0,w,h,d-.04)
     const count=key==='wardrobe'?2:3
     for(let i=0;i<count;i++) {
       const tall=key==='wardrobe'
       const x=tall?((i+.5)/count-.5)*w:0
       const y=tall?h/2:(i+.5)*h/count
       add(key==='fridge'?trim:wood,x,y,d/2-.012,tall?w/count-.012:w-.035,tall?h-.065:h/count-.018,.024)
       add(frame,tall?x+.10:0,y,d/2+.01,tall?.025:.11,tall?.16:.022,.029)
     }
   } else if(key==='rug') {
     add(cloth,0,h/2,0,w,h,d)
     for(let i=1;i<9;i++)add(white,0,h+.001,(i/9-.5)*d,w-.025,.002,.005)
   } else {
     add(key==='bin'?teal:dark,0,h/2,0,w,h,d)
   }
 }
 return room
}
