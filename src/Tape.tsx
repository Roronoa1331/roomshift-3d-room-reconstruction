import {useEffect,useMemo,useRef,useState,type PointerEvent} from 'react'
import {ArrowDownToLine,MoveHorizontal,ArrowDown,ArrowUp,ArrowLeft,ArrowRight,X,ChevronRight} from 'lucide-react'
import {type Project} from './project'
import {IconButton} from './common'
import {Switch} from './Studio'
import {type Point,clamp} from './designs'
import {cm} from './fit'
import {type TapePreset,type TapeLine,gapNames,gap,distance,boundaries,snapPoint} from './tapeGeometry'
type Pin='a'|'b'
const directions=[[0,-1,'up',ArrowUp],[-1,0,'left',ArrowLeft],[1,0,'right',ArrowRight],[0,1,'down',ArrowDown]] as const
export function useTape(p:Project){
 const [on,toggle]=useState(false),[snap,magnet]=useState(true)
 const [preset,pick]=useState<TapePreset>('aisle')
 const [manual,custom]=useState<TapeLine|null>(null)
 const [pin,select]=useState<Pin>('a')
 const edges=useMemo(()=>boundaries(p.id,p.data),[p.id,p.data])
 const line=useMemo(()=>manual??gap(p.id,p.data,preset),[p.id,p.data,preset,manual])
 const grabbing=useRef<{key:Pin,free:boolean}|null>(null)
 const value=distance(line.a,line.b)
 const reset=(next:TapePreset)=>{custom(null);pick(next);select('a')}
 const open=()=>{p.choose(null);reset('aisle');toggle(true)}
 const done=()=>{grabbing.current=null;toggle(false);custom(null)}
 const place=(key:Pin,q:Point,stick=snap)=>custom({...line,[key]:snapPoint(q,edges,stick?.075:0),title:'Custom span'})
 const nudge=(x:number,z:number,step=.01)=>place(pin,{x:line[pin].x+x*step,z:line[pin].z+z*step},false)
 const start=(e:PointerEvent,x:number,z:number)=>{
   e.preventDefault();e.stopPropagation()
   const end=(e.target as Element).closest('[data-end]')?.getAttribute('data-end') as Pin|null
   const k=end||pin
   grabbing.current={key:k,free:!end}
   select(k)
   if(!end)place(k,{x,z},snap&&!e.altKey)
 }
 const drag=(e:PointerEvent,x:number,z:number)=>{
   const now=grabbing.current
   if(now)place(now.key,{x,z},snap&&!e.altKey)
 }
 const finish=()=>{
    if(grabbing.current?.free)select(grabbing.current.key==='a'?'b':'a')
    grabbing.current=null
 }
 useEffect(()=>{custom(null);grabbing.current=null},[p.id,p.data])
 useEffect(()=>{
   if(!on||p.modal)return
   const key=(e:KeyboardEvent)=>{
     if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.ctrlKey||e.metaKey)return
     if(e.key==='Escape'){e.stopPropagation();done();return}
     if(e.key==='a'||e.key==='b'){select(e.key);return}
     if(!e.key.startsWith('Arrow'))return
     e.preventDefault()
     nudge(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0,e.shiftKey?.10:.01)
   }
   window.addEventListener('keydown',key,true)
   return ()=>window.removeEventListener('keydown',key,true)
 })
 return {on,open,done,snap,magnet,line,manual,pin,select,preset,reset,start,drag,finish,nudge,grabbing,value}
}
export type Tape=ReturnType<typeof useTape>
export function TapeOverlay({t,M}:{t:Tape,M:number}){
 const {a,b}=t.line
 const color='#ffcf98'
 const x=clamp(M*(a.x+b.x)*.5,4,334),y=clamp(M*(a.z+b.z)*.5-(Math.abs(a.x-b.x)<.17?41:25),-90,610)
 const vertical=Math.abs(a.z-b.z)>.44&&Math.abs(a.x-b.x)<.22
 const cx=vertical?clamp(x+(x>250?-52:52),0,334):x,cy=vertical?M*(a.z+b.z)*.5:y
 const close=distance(a,b)<.3
 return <g className="tape" fontFamily="Plex,monospace" textAnchor="middle">
   <path d={'M'+a.x*M+' '+a.z*M+'H'+b.x*M+'V'+b.z*M} stroke="#ffdcaf" opacity=".65" strokeDasharray="3 4" fill="none" strokeWidth="1.5" />
   <line x1={a.x*M} y1={a.z*M} x2={b.x*M} y2={b.z*M} stroke="#271c0f" strokeWidth={5}/>
   <line x1={a.x*M} y1={a.z*M} x2={b.x*M} y2={b.z*M} stroke={color} strokeWidth={2.5}/>
   <g transform={'translate('+cx+' '+cy+')'} pointerEvents="none">
    <rect x={-38} y={-13} width={76} height={26} rx={7} fill="#241e19" stroke={color} strokeWidth="1.15"/>
    <text y={4.7} fill={color} fontSize={13}>{cm(t.value)} cm</text>
   </g>
   {([t.pin==='a'?'b':'a',t.pin] as Pin[]).map(k=>{
     const p=t.line[k],active=t.pin===k
     return <g data-end={k} key={k} transform={'translate('+p.x*M+' '+p.z*M+')'}>
       <circle r={close?13:22} fill="transparent"/>
       <circle r={close?7:12} fill={active?color:'#231e1a'} stroke="#1a1511" strokeWidth="4"/>
       <circle r={close?7:12} fill="none" stroke={color} strokeWidth="1.6"/>
       <text y={close?3.6:4.8} fill={active?'#241d16':color} fontWeight="600" fontSize={close?10:14}>{k.toUpperCase()}</text>
     </g>
   })}
 </g>
}
export function TapePanel({t,save}:{t:Tape,save:()=>void}){
 const {a,b,title}=t.line
 return <div className="plan-side trial-panel tape-panel">
 <div className="plan-scroll">
  <div className="row"><div className="eyebrow">Plan tools</div><IconButton title="Close tape" onClick={t.done}><X/></IconButton></div>
  <h1>Measure a gap</h1>
  <p className="plan-note">Drag A or B, or tap two points. Distances are estimates in the model. Check them with a real tape.</p>
  <div className="trial-reading">
   <div className="eyebrow">{title}</div>
   <strong className="tape-result" aria-live="polite">≈ {cm(t.value)} cm</strong>
   <div className="row"><span>Across the room</span><strong>{cm(Math.abs(a.x-b.x))} cm</strong></div>
   <div className="row"><span>Along the room</span><strong>{cm(Math.abs(a.z-b.z))} cm</strong></div>
  </div>
  <div className="row"><label>Snap to edges</label><Switch on={t.snap} change={()=>t.magnet(!t.snap)} label="Snap to edges"/></div>
  <div className="pin-select">{(['a','b'] as Pin[]).map(k=><button key={k} aria-label={'Adjust '+k.toUpperCase()} aria-pressed={t.pin===k} onClick={()=>t.select(k)}>
    <b>{k.toUpperCase()}</b><span>{t.line[k].tag}</span>
  </button>)}</div>
  <div className="tool-row nudge"><span>Nudge 1 cm</span>{directions.map(([x,z,name,Icon])=><IconButton key={name} title={'Move point '+name} onClick={()=>t.nudge(x,z)}><Icon/></IconButton>)}</div>
  <div className="tape-samples">
   {(Object.keys(gapNames) as TapePreset[]).map(k=><button key={k} aria-pressed={!t.manual&&t.preset===k} onClick={()=>t.reset(k)}>{gapNames[k]}<ChevronRight size={15}/></button>)}
  </div>
  <p className="note">A straight line can cross other objects. The furniture shortcuts find the shortest gap between their estimated footprints. The passage shortcut measures wall to wall, before shoes or door swing.</p>
  <button className="secondary" onClick={save}><ArrowDownToLine size={16}/>Download measured plan</button>
 </div>
 <div className="edit-actions trial-footer"><span><MoveHorizontal size={16}/>{cm(t.value)} cm</span><button className="primary" onClick={t.done}>Done</button></div>
 </div>
}
