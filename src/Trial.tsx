import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowDownToLine, RotateCw, Check, TriangleAlert, Scan, Move, X} from 'lucide-react'
import {R,clamp,fixed,type Point} from './designs'
import {measure} from './spatial'
import {type Trial,suggest,trialRect,constraints,concern,cm} from './fit'
import type {Project} from './project'
import {IconButton} from './common'

const presets=[['Basket',28,22],['Hamper',35,40],['Cart',43,27]] as const
function inside(p:Trial):Trial{
 const within=(v:number,lo:number,hi:number)=>clamp(Math.round(v*100)/100,lo,hi)
 return {...p,x:within(p.x,p.w/2+.01,R.w-.01-p.w/2),z:within(p.z,p.d/2+.01,R.l-.01-p.d/2)}
}
export function useTrial(p:Project){
 const [test,set]=useState<Trial|null>(null)
 const [count,scored]=useState<number|null>(null)
 const [w,setW]=useState('28'),[d,setD]=useState('22')
 const valid=[w,d].every(s=>s!==''&&Number.isInteger(Number(s))&&+s>=10&&+s<=250)
 const grab=useRef<Point|null>(null)
 const surrounding=useMemo(()=>constraints(p.id,p.data),[p.id,p.data])
 const fault=test&&concern(trialRect(test),surrounding)
 const conflict=fault?.hard||false
 const stats=useMemo(()=>test&&!conflict?measure(p.id,p.data,.025,trialRect(test)):p.stats,[test,conflict,p.stats])
 const delta=cm(stats.width)-cm(p.stats.width)
 const warning=!!fault||delta<0||!stats.width
 const color=conflict?'#ff8379':warning?'#ffcd96':'#99e0ce'
 const message=conflict?'Overlaps '+fault!.message.toLowerCase():fault?'Keep clear · '+fault.message:!stats.width?'No route to the window':delta<0?'Narrows the route by '+(-delta)+' cm':'No overlap · route preserved'
 const setTrial=(v:Trial|null,c:number|null=null)=>{
   if(v){setW(String(cm(v.w)));setD(String(cm(v.d)))}
   set(v);scored(c)
 }
 const search=(width=+w,depth=+d)=>{
    if(![width,depth].every(n=>Number.isInteger(n)&&n>=10&&n<=250))return
    const result=suggest(p.id,p.data,width*.01,depth*.01,p.stats)
    p.choose(null)
    if(result)setTrial(result.trial,result.count)
    else setTrial(inside({x:1.803,z:1.963,w:width/100,d:depth/100}),0)
 }
 const place=(x:number,z:number)=>{if(test){set(inside({...test,x,z}));scored(null)}}
 const done=()=>{grab.current=null;setTrial(null)}
 const edit=(key:'w'|'d',value:string)=>{
    if(!test)return
    const next=[key==='w'?+value:+w,key==='d'?+value:+d]
    if(next.every(n=>Number.isInteger(n)&&n>=10&&n<=250)){
      setTrial(inside({...test,w:next[0]/100,d:next[1]/100}))
    }else if(key==='w')setW(value)
    else setD(value)
 }
 const turn=()=>{if(test&&valid)setTrial(inside({...test,w:test.d,d:test.w}))}
 useEffect(()=>{scored(null);grab.current=null},[p.id,p.data])
 useEffect(()=>{
   if(!test||p.modal)return
   const key=(e:KeyboardEvent)=>{
     if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.ctrlKey||e.metaKey)return
     if(e.key==='Escape'){e.stopPropagation();done();return}
     if(e.key.toLowerCase()==='r'){turn();return}
     if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key))return
     e.preventDefault()
     const step=e.shiftKey?.1:.01
     place(test.x+step*(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0),test.z+step*(e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0))
   }
   window.addEventListener('keydown',key,true)
   return ()=>window.removeEventListener('keydown',key,true)
 })
 return {test,w,d,valid,scored:count,conflict,warning,message,stats,color,edit,turn,search,place,done,grab,delta,working:surrounding.working}
}
export type Fit=ReturnType<typeof useTrial>
export function TrialOverlay({fit,M}:{fit:Fit,M:number}){
 const t=fit.test!
 const w=t.w*M,d=t.d*M
 const color=fit.color
 return <g className="trial-layer">
   <defs><pattern id="trial-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v7" stroke={color} strokeWidth="2" opacity=".28"/></pattern></defs>
   <g pointerEvents="none" opacity=".48">
    {fit.working.map(b=><g key={b.tag} transform={'translate('+b.x*M+' '+b.z*M+') rotate('+(-b.a)+')'}>
       <rect x={-b.w*M/2} y={-b.d*M/2} width={b.w*M} height={b.d*M} rx={3} fill="#fed2a411" stroke="#e8b586" strokeWidth=".85" strokeDasharray="3 4"/>
    </g>)}
   </g>
   <g className="trial-footprint" role="button" aria-label="Trial footprint" tabIndex={0} transform={'translate('+t.x*M+' '+t.z*M+')'}>
     <rect x={-w/2} y={-d/2} width={w} height={d} rx={2} stroke={color} strokeWidth={1.8} fill="#15201fed"/>
     <rect x={-w/2} y={-d/2} width={w} height={d} fill="url(#trial-hatch)"/>
     <g stroke={color} strokeLinecap="round" strokeWidth="1.55" fill="none" transform={'scale('+Math.min(1,w/18,d/18)+')'}>
       <path d="M-7 0H7M0 -7V7M-5 -2L-7 0L-5 2M5 -2L7 0L5 2M-2 -5L0 -7L2 -5M-2 5L0 7L2 5"/>
     </g>
     <rect x={-22} y={-22} width={44} height={44} fill="transparent"/>
   </g>
 </g>
}
export function TrialPanel({fit,p,save}:{fit:Fit,p:Project,save:()=>void}){
 const t=fit.test!
 return <div className="plan-side trial-panel">
  <div className="plan-scroll">
   <div className="row"><span className="eyebrow">Placement study</span><IconButton title="End footprint trial" onClick={fit.done}><X/></IconButton></div>
   <h1>Will it fit?</h1>
   <p className="plan-note">Try a low piece of storage. Drag the striped box or tap the plan to place it.</p>
   <div className="trial-presets">{presets.map(([name,w,d])=><button key={name} aria-pressed={Math.min(w,d)===Math.min(+fit.w,+fit.d)&&Math.max(w,d)===Math.max(+fit.w,+fit.d)} onClick={()=>fit.search(w,d)}>{name}</button>)}</div>
   <div className="trial-inputs">
   {(['w','d'] as const).map((key,i)=><label key={key}>{i?'Depth':'Width'}<span><input aria-label={(i?'Depth':'Width')+' in centimetres'} type="number" step="1" min="10" max="250" inputMode="numeric" value={fit[key]} onChange={e=>fit.edit(key,e.target.value)} onKeyDown={e=>{if(e.key==='Enter')fit.search()}}/>cm</span></label>)}
   <IconButton title="Rotate trial" onClick={fit.turn} disabled={!fit.valid}><RotateCw/></IconButton>
   </div>
   {!fit.valid&&<p className="note fit-error">Enter whole centimetres between 10 and 250. The plan keeps your last valid size.</p>}
   <button className="full-link" disabled={!fit.valid} onClick={()=>fit.search()}><Scan size={17}/>Find a spot</button>
   <div className="trial-reading" aria-live="polite">
     <div className="trial-result" style={{color:fit.color}}>{fit.warning?<TriangleAlert size={16}/>:<Check size={16}/>}<b>{fit.message}</b></div>
     <div className="row"><span>Path width</span><strong>{cm(p.stats.width)} cm &nbsp;→&nbsp; {fit.conflict?'—':cm(fit.stats.width)+' cm'}</strong></div>
     <div className="row"><span>Free floor</span><strong>{fixed(p.stats.free)} &nbsp;→&nbsp; {fit.conflict?'—':fixed(fit.stats.free)+' m²'}</strong></div>
     <div className="row"><span>From left wall</span><strong>{cm(t.x-t.w/2)} cm</strong></div>
     <div className="row"><span>From window wall</span><strong>{cm(t.z-t.d/2)} cm</strong></div>
   </div>
   <p className="note">{fit.scored===0?'No clear position found on a 5 cm grid. Try a smaller footprint.':fit.scored!==null?fit.scored.toLocaleString('en-US')+' candidate positions on a 5 cm grid. The search tests both orientations and favors preserving the route.':'Distances run to the nearest edge of the test box. The dashed amber areas reserve space for everyday access.'}</p>
   <details><summary>What the test allows for</summary><p>Clear positions avoid furniture, the entry, coats and the radiator approach. The search sets aside 46 cm at the wardrobe and fridge doors and 8 cm around the fridge body as working estimates. It checks the route again for shortlisted spots.</p><p>These are planning assumptions. Check doors, required appliance clearances, height, outlets and actual dimensions in the room before buying. Rugs can lie under the box.</p></details>
   <button className="secondary" onClick={save} disabled={!fit.valid}><ArrowDownToLine size={15}/>Download trial plan</button>
   <p className="note">This temporary box only appears in the plan. Your saved layout and budget stay unchanged.</p>
  </div>
  <div className="edit-actions trial-footer"><span><Move size={15}/> {cm(t.w)} × {cm(t.d)} cm</span><button className="primary" onClick={fit.done}>Done</button></div>
 </div>
}
