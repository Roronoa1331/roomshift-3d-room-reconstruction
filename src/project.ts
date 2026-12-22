import { useState,useEffect,useRef,useMemo,useCallback } from 'react'
import {type Id,type Settings,type Layout,type Pose,type Key,ids,keys,looks,layout,defaults,size,deg,clamp} from './designs'
import {check,findParking,measure,problems} from './spatial'
import type {Engine,View} from './engine'
import type {Shell} from './world'
import {download} from './assets'
import {parseLayout} from './layoutRecord'
import {arranged,ideaKeys,type Idea,matching,signatures,sameLayout} from './arrangements'
export type Page='home'|'scan'|'studio'|'plan'|'budget'
export type Edit={settings:Settings,data:Layout,base?:Idea}
type Snap={id:Id,edit:Edit}
export type Stored=Snap&{stamp:number,name:string}
export type Tab='layouts'|'finish'|'objects'|'insights'
const initial=(id:Id,key?:Idea):Edit=>({data:arranged(id,key),settings:defaults(id),base:key??signatures[id]})
export function mapIds<T>(fn:(id:Id)=>T){return Object.fromEntries(ids.map(id=>[id,fn(id)])) as Record<Id,T>}
export function read<T>(k:string,fallback:T):T{try{return JSON.parse(localStorage.getItem('roomshift.public.v1.'+k)||'null')??fallback}catch{return fallback}}
export function write(k:string,v:unknown){try{localStorage.setItem('roomshift.public.v1.'+k,JSON.stringify(v));return true}catch{return false}}
function readStoredLayouts():Stored[]{
 const data=read<unknown>('designs',[])
 if(!Array.isArray(data))return []
 return data.slice(0,40).flatMap(item=>{
   try{return [parseLayout(item)]}catch{return []}
 })
}
export function useProject(){
 const args=useRef(new URLSearchParams(location.search)).current
 const deepIdeas=args.get('view')==='ideas'
 const [styles]=useState(()=>mapIds(id=>initial(id,ideaKeys.includes(args.get('layout') as Idea)&&
   id===(args.get('style')||'japandi')?args.get('layout') as Idea:undefined)))
 const [page,setPage]=useState<Page>(deepIdeas?'studio':['home','scan','studio','plan','budget'].includes(args.get('view')||'')?args.get('view') as Page:'home')
 const [id,setId]=useState<Id>(ids.includes(args.get('style') as Id)?args.get('style') as Id:'japandi')
 const [edit,setEdit]=useState<Edit>(styles[id])
 const {data,settings}=edit
 const [tab,setTab]=useState<Tab>(deepIdeas?'layouts':'finish')
 const [replay,play]=useState(0)
 const activeIdea=useMemo(()=>matching(id,data),[id,data])
 const start=useMemo(()=>arranged(id,edit.base??activeIdea??signatures[id]),[id,edit.base,activeIdea])
 const [selected,select]=useState<Key|null>(null)
 const [sourceKey,setSourceKey]=useState<Key|null>(null)
 const [modal,open]=useState<'real-room'|'saved'|'help'|'gallery'|'pano-view'|null>(()=>page==='scan'&&args.get('sample')==='real'?'real-room':null)
 const [toast,setToast]=useState('')
 const timer=useRef<number>(0)
 const notify=useCallback((v:string)=>{
   clearTimeout(timer.current);setToast(v)
   if(v)timer.current=window.setTimeout(()=>setToast(''),2800)
 },[])
 const [saved,setSaved]=useState<Stored[]>(()=>readStoredLayouts())
 const [prevs,push]=useState<Snap[]>([]),[nexts,forward]=useState<Snap[]>([])
 const lastEdit=useRef(0)
 const [view,setView]=useState<View>('orbit'),[revision,rev]=useState(0)
 const [walls,setWalls]=useState<Shell>('cut'),[ceiling,roof]=useState(false)
 const [ortho,flat]=useState(false),[measurements,dims]=useState(false)
 const [wire,lines]=useState(false),[explode,pieces]=useState(false)
 const [move,drag]=useState(false),[split,setSplit]=useState<number|null>(null)
 const [panel,setPanel]=useState(deepIdeas||!matchMedia('(max-width: 850px)').matches)
 const [loaded,ready]=useState(false)
 const control=useRef<Engine|null>(null)
 const stats=useMemo(()=>measure(id,data),[id,data])
 const snap=()=>({id,edit})
 const modify=(v:Edit,continuous=false)=>{
   const now=performance.now()
   if(!continuous||!lastEdit.current||now-lastEdit.current>550)push(h=>[...h.slice(-49),snap()])
   lastEdit.current=continuous?now:0
   styles[id]=v;setEdit(v);forward([])
 }
 const tune=(delta:Partial<Settings>,continuous=false)=>modify({...edit,settings:{...settings,...delta}},continuous)
 const moveTo=(key:Key,p:Pose)=>{
   const fault=check(id,data,key,p)
   if(fault){notify('Blocked by '+fault.toLowerCase());return false}
   if(!data[key])return false
   modify({settings,base:edit.base??activeIdea??signatures[id],data:{...data,[key]:p}});return true
 }
 const rotate=(angle:number,k=selected)=>{
   if(!k||!data[k])return
   const p=data[k]!
   const a=((p.a+angle)%360+360)%360
   if(!check(id,data,k,{...p,a})){moveTo(k,{...p,a});return}
   // Try shifting a pivot just clear of a nearby wall, with a strict travel cap.
   for(let step=1;step<=9;step++)for(let i=0;i<12;i++){
      const test={x:p.x+.022*step*Math.cos(i*Math.PI/6),z:p.z+.022*step*Math.sin(i*Math.PI/6),a}
      if(!check(id,data,k,test)){moveTo(k,test);notify('Shifted slightly to clear an edge');return}
   }
   notify('No space to turn here. Move it away from the edge first.')
 }
 const park=()=>{
    const p=findParking(id,data)
    if(!p){notify('No collision-free parking space near this desk');return}
    moveTo('chair',p);select('chair');notify('Chair parked near the desk')
 }
 const setDesign=(key:Id)=>{
   if(key===id)return
   if(selected&&!styles[key].data[selected])select(null)
   setId(key);setEdit(styles[key]);push([]);forward([]);lastEdit.current=0
   if(key==='original')setSplit(null)
 }
 const undo=(redo=false)=>{
    const list=redo?nexts:prevs,restore=list.at(-1);if(!restore)return
    ;(redo?push:forward)(h=>[...h,snap()]);(redo?forward:push)(list.slice(0,-1))
    if(restore.id!==id){setId(restore.id);select(null);setSplit(null)}
    setEdit(restore.edit);styles[restore.id]=restore.edit
    lastEdit.current=0
 }
 const camera=(target:View)=>{
   setView(target);rev(i=>i+1)
   if(target==='orbit'||target==='plan'){
     roof(false);setWalls('cut');flat(target==='plan');pieces(false)
   }else if(target!=='focus'){
     roof(true);setWalls('full');flat(false);pieces(false)
   }else {roof(false);flat(false);setWalls('cut');pieces(false)}
   if(target==='walk'){select(null);drag(false);dims(false);setPanel(false)}
 }
 const choose=(k:Key|null,show=false)=>{
   select(k)
   if(k){setTab('objects');if(show)setPanel(true)}
   else if(view==='focus')camera('orbit')
 }
 const compare=(yes:boolean)=>{
   if(yes){
     if(id==='original')setDesign('japandi')
     select(null);pieces(false);drag(false);lines(false);dims(false);setSplit(.5)
     if(view==='walk'||view==='plan')camera('orbit')
     setPanel(false)
   }else setSplit(null)
 }
 const go=(p:Page)=>{
    if(page!==p){
      if(p==='studio'||p==='home'){
        camera('orbit');setSplit(null);lines(false);drag(false);dims(false)
        setPanel(p==='studio'&&!matchMedia('(max-width:850px)').matches);setTab('finish')
      }
      select(null);open(null);setSplit(null);setPage(p);setSourceKey(null)
      if((page==='home'||page==='studio')!==(p==='home'||p==='studio'))ready(false)
      window.scrollTo(0,0)
    }
 }
 const openIdeas=()=>{
    go('studio');setTab('layouts');setPanel(true);select(null);setSplit(null)
    if(view!=='plan'||page!=='studio')camera('orbit')
    pieces(false);drag(false);lines(false);dims(false)
 }
 const applyIdea=(key:Idea)=>{
    const target=id==='original'?'reset':id
    const proposed=arranged(target,key)
    if(problems(target,proposed).length){notify('This arrangement has a conflict');return}
    select(null);drag(false);pieces(false);lines(false);setSplit(null)
    if(page==='studio'&&view!=='orbit'&&view!=='plan')camera('orbit')
    if(target===id){
       if(sameLayout(proposed,data)){play(n=>n+1);return}
       modify({settings,data:proposed,base:key})
    }else{
       const next={settings:styles[target].settings,data:proposed,base:key}
       push(h=>[...h.slice(-49),snap()]);forward([]);lastEdit.current=0
       styles[target]=next;setId(target);setEdit(next)
    }
 }
 const replayLayout=()=>{
    if(id==='original')return
    setSplit(null);pieces(false);select(null);drag(false);lines(false)
    if(view!=='plan'&&view!=='orbit')camera('orbit')
    play(n=>n+1)
 }
 const showSource=(key:Key)=>{go('scan');setSourceKey(key)}
 const inspectPiece=(key:Key,style:Id)=>{
    setDesign(style);go('studio');choose(key,true);camera('focus')
 }
 const save=(name:string)=>{
   const item={...snap(),stamp:Date.now(),name:name.trim().slice(0,46)||looks[id].short+' '+(saved.length+1)}
   const next=[item,...saved].slice(0,40)
   if(!write('designs',next)){notify('Browser storage is unavailable');return}
   setSaved(next);notify('Saved on this device')
 }
 const restore=(record:Stored)=>{
   if(problems(record.id,record.edit.data).length){notify('This saved layout has a conflict');return}
   if(id!==record.id){setDesign(record.id);setEdit(record.edit);styles[record.id]=record.edit}
   else modify(record.edit)
   if(page!=='studio'&&page!=='plan')go('studio')
   camera('orbit');setSplit(null);select(null);open(null);notify('Opened '+record.name)
 }
 const erase=(stamp:number)=>{
   const items=saved.filter(s=>s.stamp!==stamp)
   if(write('designs',items)){setSaved(items);notify('Saved layout removed')}
 }
 const reset=()=>{
    modify(initial(id));choose(null);drag(false);camera('orbit');setSplit(null);lines(false);dims(false);notify('Restored '+looks[id].short)
 }
 const screenshot=()=>{
    const img=control.current?.snapshot()
    if(img)download(img,'ROOMSHIFT-'+id+'.png')
 }
 useEffect(()=>{
   function press(e:KeyboardEvent){
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return
    if(e.key==='Escape'){
      if(modal)open(null)
      else if(page==='studio'&&view==='walk')camera('orbit')
      else if(split!=null)setSplit(null)
      else if(selected)choose(null)
      else if(panel)setPanel(false)
      return
    }
    if(modal||page==='scan'||page==='budget')return
    if(page==='studio'||page==='plan'){
       if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey);return}
       if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&selected){rotate(e.shiftKey?-15:15);return}
       if(selected&&data[selected]&&view!=='walk'&&e.key.startsWith('Arrow')&&!(e.target instanceof HTMLButtonElement)){
          e.preventDefault();const p=data[selected]!,d=e.shiftKey?.1:.02
          moveTo(selected,{...p,x:p.x+(e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0),z:p.z+(e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0)})
       }
    }
   }
   window.addEventListener('keydown',press)
   return ()=>window.removeEventListener('keydown',press)
 })
 const stage={id,data,settings,mode:page==='studio'?'studio' as const:'home' as const,
   view,revision,replay,selected,ortho,walls,ceiling,wire,move,split,measure:measurements,explode,paused:!!modal,
   onIssue:notify,onMove:moveTo,onSelect:choose,onLoad:ready}
 return {stage,control,openIdeas,applyIdea,activeIdea,start,replayLayout,loaded,ready,page,id,settings,data,stats,go,moveTo,rotate,park,choose,selected,modify,tune,undo,canUndo:prevs.length>0,canRedo:nexts.length>0,
   setDesign,reset,camera,save,restore,erase,saved,notify,toast,open,modal,tab,setTab,view,walls,setWalls,ceiling,roof,ortho,flat,wire,lines,explode,pieces,move,drag,panel,setPanel,
   compare,split,setSplit,measurements,dims,screenshot,showSource,sourceKey,inspectPiece}
}
export type Project=ReturnType<typeof useProject>
