import {useState} from 'react'
import {ArrowUpRight,ArrowRight,Check,ChevronDown,Play,Map as MapIcon,LockKeyhole,Unlock,Route,LayoutGrid,ChevronLeft,ChevronRight} from 'lucide-react'
import {keys,size,looks,type Id,type Key,type Layout} from './designs'
import {original,type Stats} from './spatial'
import {ideas,signatures,ranked,change,moved,baseline,type Idea,type Preference,type Lock} from './arrangements'
import type {Project} from './project'
import './ideas.css'

/** The diagram, the model and the clearance search use the same poses. */
export function Thumb({id,data,stats}:{id:Id,data:Layout,stats:Stats}){
 const line=stats.path.map(p=>[p.x*100,p.z*100].join(',')).join(' ')
 return <svg viewBox="-14 -22 308 519" aria-hidden="true" className="idea-thumb">
   <path d="M0 0H280V485H170V334H0Z" fill="#272827"/>
   <path d="M0 0H280V485M170 485V447M170 377V334H0Z" fill="none" stroke="#bdb8ad" strokeWidth="7"/>
   <path d="M67 0H212" stroke="#403f3d" strokeWidth="13"/><path d="M67 -6H212" stroke="#cfeaf7" strokeWidth="5"/>
   {(['rug',...keys.filter(k=>k!=='rug')] as Key[]).map(k=>{
     const pose=data[k]
     if(!pose)return null
     const dim=size(id,k),w=dim.w*100,d=dim.d*100
     const fill=k==='bed'?'#e5c29e':k==='desk'?'#e1d2bd':k==='rug'?'#47423e':k==='wardrobe'?'#968372':k==='chair'?'#bdb8ac':'#807e76'
     return <g key={k} transform={'translate('+pose.x*100+' '+pose.z*100+') rotate('+(-pose.a)+')'}>
       <rect x={-w/2} y={-d/2} width={w} height={d} rx={k==='chair'?20:3} fill={fill} stroke="#252627" strokeWidth={3}/>
       {k==='bed'&&<><path d="M-47 54H47M-47 44H47" stroke="#a0876b" strokeWidth="4"/><rect x="-34" y="63" width="68" height="32" rx="8" fill="#fff3dd"/></>}
       {k==='desk'&&<path d="M-46 -14H46M-25 9H25" stroke="#696052" strokeWidth="10"/>}
       {k==='wardrobe'&&<path d="M0 -30V30M-46 19H46" stroke="#524a40" strokeWidth="4"/>}
     </g>
   })}
   <polyline points={line} stroke="#97d8c4" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity=".96"/>
   {stats.path.length>0&&<circle cx={stats.path[stats.path.length-1].x*100} cy={stats.path[stats.path.length-1].z*100} r="10" fill="#97d8c4"/>}
 </svg>
}
const priorities=[['style','Style pick'],['room','Widest path'],['easy','Fewest moves']] as const
const fromWidth=Math.round(original.width*100)
const titleFor=(p:Project)=>p.id==='original'?'Original room':p.activeIdea?ideas[p.activeIdea].name:'Custom layout'
function totalChange(p:Project){
 const delta=Math.round(p.stats.width*100)-fromWidth
 return (delta>0?'+':'')+delta+' cm'
}
function Steps({p,idea}:{p:Project,idea:Idea|null}){
 const list=moved(p.data)
 return <div className="move-note">
   {idea&&<p>{ideas[idea].move}</p>}
   {list.map(k=>{
      const d=change(baseline[k],p.data[k])
      return <div className="move-delta" key={k}><span>{size(p.id,k).name}</span><span>{[d.cm>=15?'≈ '+d.cm+' cm':'',d.turn?Math.abs(d.turn)+'° turn':''].filter(Boolean).join(' · ')}</span></div>
   })}
   <small>Centre shifts from the filmed layout. Check measurements and dorm rules before moving heavy furniture. {idea&&ideas[idea].check}</small>
 </div>
}
export function LayoutIdeas({p}:{p:Project}){
 const [sort,prefer]=useState<Preference>('style')
 const [locks,hold]=useState<Lock[]>([])
 const [open,toggle]=useState(false)
 const id=p.id==='original'?'reset':p.id
 const options=ranked(id,sort,locks)
 const pin=(k:Lock)=>hold(locks.includes(k)?locks.filter(a=>a!==k):[...locks,k])
 const selected=p.activeIdea
 const source=p.id==='original'
 const current=selected&&ideas[selected]
 const activate=(key:Idea)=>{
    p.applyIdea(key)
    toggle(false)
 }
 const choose=(k:Preference)=>{
    prefer(k)
    const choice=ranked(id,k,locks)[0]
    if(choice)activate(choice.key)
 }
 const cm=Math.round(p.stats.width*100)
 const present=options.some(item=>item.key===selected)
 return <div className="layout-ideas">
   <div className="idea-summary" aria-live="polite">
     <div className="line-one">
       <b>{titleFor(p)}</b>
       {!source&&<button className="replay-layout" onClick={p.replayLayout} title="Replay from the original positions"><Play size={12} fill="currentColor"/> Replay</button>}
     </div>
     <p>{source?'Choose a plan below to rearrange your current furniture in the zero-cost design. The original stays available for comparison.':current?current.why:'Your furniture edits are live. Try any arrangement below, or save this one to your library.'}</p>
     <div className="idea-metrics">
       <span><Route size={15}/>Path to window</span>
       <strong>{!source&&<>{fromWidth}<ArrowRight size={13}/></>}≈ {cm} cm</strong>
     </div>
     {!source&&<button onClick={()=>toggle(!open)} aria-expanded={open} className="rearrange-how">How to move the furniture <ChevronDown size={15}/></button>}
     {open&&!source&&<Steps p={p} idea={selected}/>}
   </div>
   <div className="ideas-rule"/>
   <div className="ideas-head"><span>Choose a layout</span><small>{options.length} options</small></div>
   <div className="priority-tabs">{priorities.map(([key,name])=>
      <button key={key} onClick={()=>choose(key)} aria-pressed={sort===key}>{name}</button>
   )}</div>
   <div className="fixed-filter">
      <span>Keep in place</span>
      {(['wardrobe','desk'] as const).map(k=>{
        const active=locks.includes(k),Icon=active?LockKeyhole:Unlock
        return <button key={k} aria-pressed={active} aria-label={'Keep '+k+' in place'} onClick={()=>pin(k)}><Icon size={12}/>{k==='wardrobe'?'Wardrobe':'Desk'}</button>
      })}
   </div>
   {locks.length>0&&!present&&<div className="lock-hint">Only matching options are shown. Choose one to apply.</div>}
   <div className="idea-list">
     {options.map(({key,data,stats,cm},i)=>
       <button key={key} className="idea-option" aria-label={'Apply '+ideas[key].name} title={ideas[key].why} aria-pressed={key===selected} onClick={()=>activate(key)}>
         <Thumb id={id} data={data} stats={stats}/>
         <span className="idea-card-copy">
           <b>{ideas[key].name}</b>
           <small>{ideas[key].tag}</small>
           <span>≈ {cm} cm {signatures[id]===key&&<em>Style pick</em>}</span>
         </span>
         {key===selected?<Check size={16}/>:<ChevronRight size={15}/>}
       </button>)}
   </div>
   <button className="open-layout-plan" onClick={()=>p.go('plan')}><MapIcon size={16}/>Inspect floor plan<ArrowUpRight size={14}/></button>
   <small className="ideas-foot">Estimated on a 2.5 cm grid with the chair parked. The green line marks a path to the window. Actual clearance depends on bedding, door swings and fittings. Replay shows the proposed positions. Verify the moving sequence in the room.</small>
 </div>
}
export function PlanShortcut({p}:{p:Project}){
 return <button className="idea-shortcut" onClick={p.openIdeas}><LayoutGrid size={18}/><span>Layout ideas<small>{titleFor(p)}</small></span><ArrowUpRight size={17}/></button>
}
export function IdeaCaption({p}:{p:Project}){
 if(!p.panel||p.tab!=='layouts'||p.split!=null||p.view==='walk')return null
 return <div className="idea-caption">
   <div className="eyebrow">{looks[p.id].short} · {p.view==='plan'?'Plan':'Live 3D'}</div>
   <strong>{titleFor(p)}</strong>
   {p.id!=='original'&&<span><Route size={15}/>{totalChange(p)} on the estimated path</span>}
 </div>
}
