import {useState,useEffect,useRef,type MouseEvent, type ReactNode, type CSSProperties} from 'react'
import {Play,ChevronDown,ChevronLeft,ChevronRight,ArrowUpRight,Check,Move3D,Scan,Sun,Moon,Info,Menu,X,BookOpen,FolderHeart,HelpCircle,CircleHelp,ArrowRight,Expand,RefreshCcw} from 'lucide-react'
import {total} from './shopping'
import {cover,asset,filmReady} from './assets'
import type {Page,Project} from './project'
import {looks,ids,type Id,price} from './designs'
export function Mark(){return <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true" strokeWidth="2.45" strokeLinecap="round" strokeLinejoin="round">
 <path d="M4 29V11L20 2l16 9v18L20 38 4 29ZM4 11l16 9 16-9M20 20v18" stroke="currentColor"/>
 <path d="M12 33.5V15.7L28 6.6m0 18.5L20 29.5" stroke="currentColor"/>
 </svg>}
export function IconButton({children,title,onClick,active=false,className='',disabled=false,toggle=false}:{children:ReactNode,title:string,onClick:()=>void,active?:boolean,className?:string,disabled?:boolean,toggle?:boolean}){
 return <button type="button" className={'icon-btn '+className+(active?' is-active':'')} disabled={disabled} aria-label={title} title={title} aria-pressed={toggle?active:undefined} onClick={onClick}>{children}</button>
}
export function Header({p}:{p:Project}){
 const [menu,toggle]=useState(false)
 const options:[Page,string][]=[['home','Overview'],['scan','Room scan'],['studio','3D Studio'],['plan','Floor plan'],['budget','Budget']]
 const go=(k:Page)=>{toggle(false);p.go(k)}
 return <header className="header">
   <button className="brand" aria-label="ROOMSHIFT home" onClick={()=>go('home')}><Mark/><span>ROOMSHIFT</span></button>
   <nav className={menu?'open':''} aria-label="Main">
    {options.map(([k,name])=><button key={k} className={k===p.page?'active':''} aria-current={k===p.page?'page':undefined} onClick={()=>go(k)}>{name}</button>)}
    <div className="nav-mobile"><button onClick={()=>{toggle(false);p.open('saved')}}>Saved layouts</button><button onClick={()=>{toggle(false);p.open('help')}}>About the model</button></div>
   </nav>
   <div className="header-actions">
    {p.page!=='home'&&<IconButton className="desktop-only" title="About & controls" onClick={()=>p.open('help')}><CircleHelp/></IconButton>}
    {p.page==='home'||p.page==='scan'?!filmReady?<a className="film-btn" style={{display:'inline-flex',alignItems:'center'}} href="./ROOMSHIFT-Guide.pdf" target="_blank" rel="noreferrer"><BookOpen size={15}/>Guide</a>:<button className="film-btn" onClick={()=>p.open('film')}><Play size={13} fill="currentColor"/>Play film</button>:<button className="film-btn" onClick={()=>p.open('saved')}><FolderHeart size={16}/><span>Saved{p.saved.length>0?' ('+p.saved.length+')':''}</span></button>}
    <IconButton className="menu-icon" title={menu?'Close menu':'Open menu'} onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</IconButton>
   </div>
   {menu&&<button aria-label="Dismiss menu" className="menu-mask" onClick={()=>toggle(false)}/>}
 </header>
}
export function Palette({id}:{id:Id}){
 return <div className="palette" aria-label="Design palette">{looks[id].palette.map(h=><i key={h} style={{background:h}} title={h}/>)}</div>
}
export function StylePicker({p,compact=false}:{p:Project,compact?:boolean}){
 const [open,pop]=useState(false)
 const root=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const out=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))pop(false)}
  const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')pop(false)}
  document.addEventListener('pointerdown',out);document.addEventListener('keydown',esc)
  return ()=>{document.removeEventListener('pointerdown',out);document.removeEventListener('keydown',esc)}
 },[])
 return <div className={'picker '+(compact?'compact':'')} ref={root}>
  <button className="picked" onClick={()=>pop(!open)} aria-expanded={open} aria-label="Select design">
   <img alt="" src={cover(p.id)}/><span>{compact?looks[p.id].short:looks[p.id].title}</span><ChevronDown size={16}/>
  </button>
  {open&&<div className="picker-menu surface">
   {ids.filter(id=>p.split==null||id!=='original').map(id=><button key={id} className={p.id===id?'current':''} onClick={()=>{p.setDesign(id);pop(false)}}><img src={cover(id)} alt=""/><span>{looks[id].short}</span>{p.id===id?<Check size={16}/>:<small>{id==='original'?'':price(total(id))}</small>}</button>)}
  </div>}
 </div>
}
export function Strip({p,compact=false}:{p:Project,compact?:boolean}){
 const list=useRef<HTMLDivElement>(null)
 const cycle=(step:number)=>p.setDesign(ids[(ids.indexOf(p.id)+step+ids.length)%ids.length])
 useEffect(()=>{
  const el=list.current?.querySelector<HTMLElement>('[aria-pressed=true]')
  const sc=list.current
  if(sc&&el&&sc.scrollWidth>sc.clientWidth)sc.scrollTo({left:el.offsetLeft-sc.offsetLeft+el.offsetWidth/2-sc.clientWidth/2,behavior:'smooth'})
 },[p.id])
 return <div className={'strip '+(compact?'small':'')}>
   {!compact&&<div className="strip-head"><div><span className="eyebrow">Choose a style</span><span className="line"/><span className="index">{String(ids.indexOf(p.id)+1).padStart(2,'0')} <i>/</i> 07</span></div>
   <div className="strip-step"><IconButton title="Previous design" onClick={()=>cycle(-1)}><ChevronLeft/></IconButton><IconButton title="Next design" onClick={()=>cycle(1)}><ChevronRight/></IconButton></div></div>}
   <div className="styles" ref={list} aria-label="Design options">
   {ids.map(id=><button key={id} className={'style-card '+(p.id===id?'current':'')} aria-pressed={id===p.id} onClick={()=>p.setDesign(id)} title={looks[id].title}>
     <img alt="" draggable={false} src={cover(id)}/>
     <span>{looks[id].short}</span>
     {id===p.id&&<i><Check size={12} strokeWidth={2.6}/></i>}
   </button>)}
   </div>
 </div>
}
export function Home({p}:{p:Project}){
 return <>
  <section className="intro">
    <div className="eyebrow intro-tag"><span className="signal"><i></i><i></i><i></i><i></i><i></i></span>AI interior studio</div>
    <h1>Your room.<br/><em>Reimagined.</em></h1>
    <p>Six styles, six furniture layouts. Try them in your room and see how much space you gain.</p>
    <div className="intro-actions">
      <button className="primary" onClick={p.openIdeas}>Layout ideas <ArrowUpRight size={18}/></button>
      <button className="scan-cta" onClick={()=>p.go('studio')}><Move3D size={19}/>Enter studio</button>
    </div>
  </section>
  <div className="orbit-nudge"><Move3D size={17}/> Drag to orbit</div>
  <div className="scene-actions">
   <IconButton title={p.settings.night?'Switch to daylight':'Switch to night'} onClick={()=>p.tune({night:!p.settings.night})}>{p.settings.night?<Sun/>:<Moon/>}</IconButton>
   <IconButton title="Reset camera" onClick={()=>p.camera('orbit')}><RefreshCcw/></IconButton>
   <IconButton title="Open 360° tour" onClick={()=>p.open('pano-view')}><span className="silent360">360°</span></IconButton>
   <IconButton title="View renders" onClick={()=>p.open('gallery')}><Expand/></IconButton>
  </div>
  <div className="space-meta"><strong>{looks[p.id].title}</strong><i></i><button onClick={()=>p.open('help')}>≈ 11 m² <Info size={13}/></button></div>
 </>
}
