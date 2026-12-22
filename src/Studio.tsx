import {useState,useRef,useEffect,useMemo,type ReactNode} from 'react'
import {Box,ChevronDown,ChevronUp,Check,ChevronLeft,ChevronRight,ChevronsLeftRight,PanelRightOpen,PanelRightClose,Undo2,Redo2,Sun,Moon,ArrowRight,ArrowUpRight,RotateCw,RotateCcw,Footprints,Orbit,SquareSplitHorizontal,Focus,Move,GalleryVerticalEnd,Lightbulb,LampDesk,Palette as Colors,Armchair,Boxes,Cuboid,Camera,Ruler,ScanLine,Rotate3D,RefreshCcw,Download,Eye,EyeOff,Maximize,Home,MousePointer2,SquareDashed,Frame,Layers,Save,X,Plus,Minus,Expand,PanelTop,Layers3,SlidersHorizontal,Map as MapIcon,ArrowUp,ArrowDown,ArrowLeft,Compass,PackageOpen,ShoppingBag,BedDouble,SunMedium,Keyboard,Grid2X2,ListChecks,Info,Link2} from 'lucide-react'
import {type Id,type Key, type Wood, ids,keys,layout,looks,woods,size,clamp,price,fixed,area} from './designs'
import {original,measure,reviewLayout} from './spatial'
import {type Project,type Tab} from './project'
import {total} from './shopping'
import {IconButton,Palette,StylePicker} from './common'
import {cover,still} from './assets'
import {references} from './references'
import {LayoutIdeas,IdeaCaption} from './LayoutIdeas'
import {arranged,ideas,signatures} from './arrangements'
export function Switch({on,change,label}:{on:boolean,change:()=>void,label:string}){
 return <button role="switch" aria-checked={on} aria-label={label} className={'toggle '+(on?'on':'')} onClick={change}><i/></button>
}
export function Range({min,max,step=1,v,change,label}:{min:number,max:number,step?:number,v:number,change:(v:number)=>void,label:string}){
 return <input aria-label={label} className="range" type="range" min={min} max={max} step={step} value={v} onChange={e=>change(+e.target.value)} style={{backgroundSize:(v-min)*100/(max-min)+'% 100%'}}/>
}
export function Tools({p,plan=false}:{p:Project,plan?:boolean}){
 return <div className="edit-actions">
    <IconButton title="Undo" disabled={!p.canUndo} onClick={()=>p.undo()}><Undo2/></IconButton>
    <IconButton title="Redo" disabled={!p.canRedo} onClick={()=>p.undo(true)}><Redo2/></IconButton>
    <IconButton title="Reset changes" onClick={p.reset}><RefreshCcw/></IconButton>
    {!plan&&<IconButton title="Save view as PNG" disabled={!p.loaded} onClick={p.screenshot}><Camera/></IconButton>}
    <button className="save-layout" onClick={()=>p.open('saved')}><Save size={16}/>Save layout</button>
 </div>
}
function LiveAdvice({p}:{p:Project}){
 const {near,action}=useMemo(()=>reviewLayout(p.id,p.data,p.stats,p.start),[p.id,p.data,p.stats,p.start])
 const cm=Math.round(p.stats.width*100)
 const directions=action&&[action.shift?action.shift+' cm shift':'',action.degrees?action.degrees+'° turn':''].filter(Boolean).join(' and ')
 return <div className="live-advice">
    <div className="eyebrow"><ScanLine size={14}/>Current layout</div>
    <div className="score-readout">≈ {cm} cm {action&&<span>→ {action.cm} cm</span>}</div>
    <p>{cm===0?'The sampled path to the window is blocked.':near.length>1?'The route narrows between the '+near[0]+' and the '+near[1]+'.':'The narrowest sampled point is by the '+(near[0]||'entry')+'.'}</p>
    {action?<><p>Test the {size(p.id,action.key).name.toLowerCase()} with a {directions}. {action.key==='chair'?'Check the curtain, casters and tray in person.':'Check access before moving it.'}</p>
     <button className="plain-link" onClick={()=>{if(p.moveTo(action.key,action.pose)){p.notify('Test applied · Undo to return');p.camera('orbit')}}}>{action.title}<ArrowRight size={15}/></button>
    </>:<button className="plain-link" onClick={()=>p.go('plan')}>Inspect the path <ArrowUpRight size={15}/></button>}
    <small className="note">Estimates compare parking the chair and returning one moved piece at a time to its preset position.</small>
 </div>
}
export function Insights({p,condensed=false}:{p:Project,condensed?:boolean}){
 const base=looks[p.id],chosen=p.activeIdea&&p.activeIdea!=='film'?ideas[p.activeIdea]:undefined
 const info=chosen?{...base,summary:chosen.name+' · '+base.short,why:chosen.why+' '+base.summary,move:chosen.move,hint:chosen.check+' '+base.hint}:base,stats=p.stats,change=stats.free-original.free,less=stats.width-original.width
 const [more,show]=useState(!condensed)
 return <section className="insights">
   <div className="eyebrow">Layout analysis</div>
   <h3>{info.summary}</h3>
   <p>{info.why}</p>
   {p.id!=='original'&&<div className="comparison-figures">
    <div><strong>{change>=0?'+':''}{fixed(change)} m²</strong><small>Free floor</small></div>
    <div><strong>{less>=0?'+':''}{Math.round(less*100)} cm</strong><small>Route width</small></div>
   </div>}
   {p.id!=='original'&&<small className="note">Change from the original model. Based on estimated footprints and a 2.5 cm grid.</small>}
   {!condensed&&<LiveAdvice p={p}/>}
   {condensed&&<button className="plain-link" onClick={()=>show(!more)}>{more?'Hide the checklist':'View the checklist'}{more?<ChevronUp size={15}/>:<ChevronDown size={15}/>}</button>}
   {more&&<><div className="recommend"><b>Clear</b><p>{info.remove}</p></div>
    <div className="recommend"><b>Reposition</b><p>{info.move}</p></div>
    <div className="recommend"><b>Source</b><p>{info.buy}</p></div>
    <div className="advice">{info.hint}</div></>}
   <button className="full-link" onClick={()=>p.go('budget')}><ShoppingBag size={17}/>Shopping plan <span>{price(total(p.id))}</span><ArrowRight size={15}/></button>
 </section>
}
const walls=['#f2efe5','#dfd2bb','#c7ae93','#a2ad99','#7f8c93','#364943','#383b4c']
export function Finishes({p}:{p:Project}){
 const s=p.settings
 return <div className="finish">
   <div className="palette-header"><label>Wall color</label><span>{s.wall.toUpperCase()}</span></div>
   <div className="chips">
    {walls.map(c=><button aria-label={'Wall '+c} key={c} className={c===s.wall?'active':''} style={{background:c}} title={c} onClick={()=>p.tune({wall:c})}/>)}
    <label className="custom-color" title="Custom wall color"><Plus size={18}/><input type="color" aria-label="Custom wall color" value={s.wall} onChange={e=>p.tune({wall:e.target.value},true)}/></label>
   </div>
   <div className="palette-header"><label>Furniture finish</label><span>{s.wood==='design'?'As designed':s.wood}</span></div>
   <div className="wood-options">
    {(Object.keys(woods) as Wood[]).map(k=><button aria-pressed={s.wood===k} key={k} className={s.wood===k?'current':''} onClick={()=>p.tune({wood:k})} title={k}>
      <i style={{backgroundColor:woods[k]||looks[p.id].timber}}></i><span>{k==='design'?'Default':k}</span>
    </button>)}
   </div>
   <div className="divider"/>
   <div className="light-title"><label>Lighting</label><div className="segment">
     <button className={!s.night?'active':''} onClick={()=>p.tune({night:false})}><Sun size={14}/>Day</button><button className={s.night?'active':''} onClick={()=>p.tune({night:true})}><Moon size={14}/>Night</button>
   </div></div>
   <div className="palette-header smaller"><label>Temperature</label><span>{s.temp} K</span></div>
   <div className="temperature"><Range label="Light temperature" min={2200} max={6500} step={50} v={s.temp} change={temp=>p.tune({temp},true)}/></div>
   <div className="palette-header smaller"><label>Intensity</label><span>{s.power}%</span></div>
   <Range label="Light intensity" min={5} max={175} v={s.power} change={power=>p.tune({power},true)}/>
   <div className="divider"/>
   <div className="palette-header"><label>Decorations</label><Switch label="Decorations" on={s.decor} change={()=>p.tune({decor:!s.decor})}/></div>
   <button className="gallery-link" onClick={()=>p.open('gallery')}><img src={cover(p.id,p.id==='original'||p.activeIdea==='film'?'wide':'layout-wide')} alt=""/><span>Rendered views<small>{p.id==='original'?'Original room':p.activeIdea==='film'?'Baseline layout':ideas[signatures[p.id]].name+' · style pick'}</small></span><Expand size={16}/></button>
   <small className="note">Colors and Kelvin values are previews. Use removable samples to preview finishes in a real room.</small>
 </div>
}
export function Selection({p,plan=false}:{p:Project,plan?:boolean}){
 const k=p.selected
 if(!k||!p.data[k])return null
 const pos=p.data[k]!,dim=size(p.id,k)
 const note:Partial<Record<Key,string>>={bed:'The pillow is shown at the striped end of the plan. Check the wall fixtures, curtains and bedding clearance.',desk:'Keep the tray clear and route power to this location without crossing the walking path.',bin:'Keep it clear of the chair wheels and the fridge door.',cabinet:'Leave space in front of the drawers. Check the lamp lead and the nearby bed edge.'}
 function nudge(x:number,z:number){p.moveTo(k!,{...pos,x:pos.x+x*.025,z:pos.z+z*.025})}
 const source=references[k]
 return <div className="selection">
    <div className="row"><h3>{dim.name}</h3><IconButton title="Deselect" onClick={()=>p.choose(null)}><X/></IconButton></div>
    <div className="object-size">≈ {[dim.w,dim.d,dim.h].map(n=>n.toFixed(2)).join(' × ')} m</div>
    <p>{p.id==='original'?dim.desc:note[k]||dim.desc}</p>
    <div className="tool-row">
     <button onClick={()=>p.rotate(-15)} aria-label="Rotate left 15 degrees"><RotateCcw size={16}/>15°</button>
     <button onClick={()=>p.rotate(15)} aria-label="Rotate right 15 degrees"><RotateCw size={16}/>15°</button>
     <button onClick={()=>p.rotate(90)} aria-label="Rotate 90 degrees"><RotateCw size={16}/>90°</button>
     {!plan&&<IconButton title="Focus camera" onClick={()=>p.camera('focus')}><Focus/></IconButton>}
    </div>
    <div className="tool-row nudge">
      <span>Nudge 2.5 cm</span>
      {[[0,-1,'window',ArrowUp],[-1,0,'left',ArrowLeft],[1,0,'right',ArrowRight],[0,1,'entry',ArrowDown]].map(([x,z,label,Component])=>{
        const Icon=Component as typeof ArrowUp
        return <IconButton key={String(label)} title={'Nudge toward '+label} onClick={()=>nudge(+x,+z)}><Icon/></IconButton>
      })}
    </div>
    <div className="object-meta"><span>X {fixed(pos.x)} m</span><span>Z {fixed(pos.z)} m</span><span>{Math.round((pos.a+360)%360)}°</span></div>
    <button className="plain-link" onClick={()=>p.moveTo(k,p.start[k]!)}>Return to starting position <RefreshCcw size={13}/></button>
    {source&&<button className="source-card" onClick={()=>p.showSource(k)} aria-label="Show synthetic scan reference">
     <img src={still(source.frame)} alt=""/>
     <span>View in the sample scan<small>F{String(source.frame).padStart(3,'0')} · {source.label}</small></span>
     <ArrowUpRight size={15}/>
    </button>}
 </div>
}
export function Objects({p}:{p:Project}){
 return <div className="objects">
    <Selection p={p}/>
    <div className="row"><label>Drag to move</label><Switch label="Drag to move" on={p.move} change={()=>p.drag(!p.move)}/></div>
    <small className="note">Select and drag a piece, or use the arrow keys to nudge it. The floor plan checks for overlaps.</small>
    <button className="full-link" onClick={p.park}><Armchair size={17}/>Find a chair position <ArrowUpRight size={15}/></button>
    <div className="object-list">
     {keys.filter(k=>p.data[k]).map(k=><button key={k} className={k===p.selected?'active':''} onClick={()=>p.choose(k)}>
       <span>{size(p.id,k).name}</span><small>{fixed(size(p.id,k).w)} × {fixed(size(p.id,k).d)}</small><ChevronRight size={14}/>
     </button>)}
    </div>
 </div>
}
function Drawer({p}:{p:Project}){
 const scroll=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(scroll.current)scroll.current.scrollTop=0},[p.tab,p.selected,p.id])
 return <aside className="sidebar surface">
   <div className="side-head">
    <div className="row"><h2>Design studio</h2><IconButton title="Hide studio controls" onClick={()=>p.setPanel(false)}><X/></IconButton></div>
    <StylePicker p={p}/>
    <div className="tabs four-tabs">
     {([['layouts','Layouts'],['finish','Finishes'],['objects','Furniture'],['insights','Insights']] as [Tab,string][]).map(([k,n])=><button key={k} className={p.tab===k?'active':''} onClick={()=>k==='layouts'?p.openIdeas():p.setTab(k)}>{n}</button>)}
    </div>
   </div>
   <div className="side-scroll" ref={scroll}>
    {p.tab==='layouts'?<LayoutIdeas p={p}/>:p.tab==='finish'?<Finishes p={p}/>:p.tab==='objects'?<Objects p={p}/>:<Insights p={p}/>}
   </div>
   <Tools p={p}/>
 </aside>
}
function Pad({p}:{p:Project}){
 return <div className="walk-pad">
 {[[0,1,'Walk forward',ArrowUp],[-1,0,'Walk left',ArrowLeft],[0,-1,'Walk back',ArrowDown],[1,0,'Walk right',ArrowRight]].map(([x,z,label,C],i)=>{
    const Icon=C as typeof ArrowUp
    return <button key={i} aria-label={String(label)} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);if(p.control.current){p.control.current.walkInput=[+x,+z];p.control.current.step(.02*+x,.02*+z)}}} onLostPointerCapture={()=>{if(p.control.current)p.control.current.walkInput=[0,0]}}><Icon size={19}/></button>
 })}
 </div>
}
export function CompareBar({p}:{p:Project}){
 const x=p.split??.5
 function slide(e:React.PointerEvent<HTMLDivElement>){
    const box=e.currentTarget.parentElement!.getBoundingClientRect()
    p.setSplit(clamp((e.clientX-box.left)/box.width,.025,.975))
 }
 return <>
  <div className="split-label before">Before <span>Original</span></div>
  <div className="split-label after">After <span>{looks[p.id].short}</span></div>
  <div style={{left:x*100+'%'}} className="splitter" tabIndex={0} role="slider" aria-valuemin={2} aria-valuemax={98} aria-valuenow={Math.round(x*100)} aria-label="Compare rooms"
     onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);slide(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))slide(e)}}
     onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.stopPropagation();e.preventDefault();p.setSplit(clamp(x+(e.key==='ArrowLeft'?-.04:.04),.025,.975))}}}>
   <div><ChevronsLeftRight size={23}/></div>
  </div>
 </>
}
export function Studio({p}:{p:Project}){
 const {view,split}=p, walk=view==='walk',isCompare=split!=null
 const wall=()=>p.setWalls(p.walls==='cut'?'off':p.walls==='off'?'full':'cut')
 const panel=(tab:Tab)=>{p.setTab(tab);p.setPanel(true)}
 const mode=(next:typeof view)=>{p.camera(next);if(matchMedia('(max-width:850px)').matches)p.setPanel(false)}
 const [more,expand]=useState(false)
 return <>
   <div className="studio-tools">
    {!walk&&<div className="views surface">
      <button title="Orbit the room" aria-label="Orbit" className={view==='orbit'?'active':''} onClick={()=>mode('orbit')}><Orbit size={16}/><span>Orbit</span></button>
      <button title="In the room" aria-label="Interior camera" className={view==='room'?'active':''} onClick={()=>mode('room')}><Home size={16}/><span>Interior</span></button>
      <button title="First person" aria-label="Walk" className={walk?'active':''} disabled={isCompare} onClick={()=>mode('walk')}><Footprints size={17}/><span>Walk</span></button>
      <button title="Overhead camera" aria-label="Top view" className={view==='plan'?'active':''} onClick={()=>mode('plan')}><Grid2X2 size={15}/><span>Top</span></button>
    </div>}
    {walk?<button className="secondary surface" onClick={()=>mode('orbit')}><ArrowLeft size={17}/>Leave walk</button>:<button className={'compare-btn surface '+(isCompare?'selected':'')} aria-label={isCompare?'End comparison':'Compare'} aria-pressed={isCompare} onClick={()=>p.compare(!isCompare)}><SquareSplitHorizontal size={17}/><span>{isCompare?'End comparison':'Compare'}</span></button>}
    <div className="spacer"/>
    {!p.panel&&!walk&&<>
      <div className="wide-picker"><StylePicker p={p} compact/></div>
      <button className="open-drawer primary" aria-label="Customize" onClick={()=>panel(p.selected&&!isCompare?'objects':'finish')}><SlidersHorizontal size={16}/><span>Customize</span></button>
    </>}
   </div>
   {isCompare&&<CompareBar p={p}/>}
   {!walk&&<div className="side-tools surface">
    <IconButton title={'Walls · '+(p.walls==='cut'?'cutaway':p.walls==='off'?'hidden':'shown')} active={p.walls!=='off'} onClick={wall}>{p.walls==='off'?<EyeOff/>:p.walls==='full'?<Box/>:<Cuboid/>}</IconButton>
    <IconButton title="Ceiling" active={p.ceiling} toggle onClick={()=>p.roof(!p.ceiling)}><PanelTop/></IconButton>
    <IconButton title="Orthographic projection" active={p.ortho} toggle onClick={()=>{if(p.view==='plan'){p.camera('orbit');p.flat(false)}else p.flat(!p.ortho)}}><Frame/></IconButton>
    <IconButton title="Estimated dimensions" active={p.measurements} toggle onClick={()=>p.dims(!p.measurements)}><Ruler/></IconButton>
    <IconButton title="Wireframe" active={p.wire} toggle onClick={()=>p.lines(!p.wire)}><Boxes/></IconButton>
    {!isCompare&&<IconButton title="Exploded view" active={p.explode} toggle onClick={()=>{p.camera('orbit');p.pieces(!p.explode);p.choose(null)}}><PackageOpen/></IconButton>}
    <i/>
    <IconButton title="Zoom in" onClick={()=>p.control.current?.zoomBy(.85)}><Plus/></IconButton>
    <IconButton title="Zoom out" onClick={()=>p.control.current?.zoomBy(1/.85)}><Minus/></IconButton>
    <IconButton title="Recenter view" onClick={()=>p.camera(p.view)}><Focus/></IconButton>
   </div>}
   <div className="bottom-tools">
    {walk?<><Pad p={p}/><div className="walking"><span>Drag to look</span> · WASD or arrow keys to move</div></>:
     <>
       <div className="under-bar surface">
        <IconButton title={p.settings.night?'Switch to daylight':'Switch to night'} onClick={()=>p.tune({night:!p.settings.night})}>{p.settings.night?<Sun/>:<Moon/>}</IconButton>
        <i/>
        <IconButton title="Bed camera" active={p.view==='bed'} onClick={()=>mode('bed')}><BedDouble/></IconButton>
        <IconButton title="Workstation camera" active={p.view==='desk'} onClick={()=>mode('desk')}><LampDesk/></IconButton>
        <IconButton title="Rendered views" onClick={()=>p.open('gallery')}><Expand/></IconButton>
        {!isCompare&&<IconButton title="Move furniture" active={p.move} toggle onClick={()=>{p.drag(!p.move);p.setTab('objects')}}><Move/></IconButton>}
        <IconButton title="Layout ideas" active={p.panel&&p.tab==='layouts'} onClick={p.openIdeas}><Grid2X2/></IconButton>
        <IconButton title="Design insights" active={p.panel&&p.tab==='insights'} onClick={()=>panel('insights')}><Lightbulb/></IconButton>
       </div>
       {!p.panel&&<div className="mini-picker"><StylePicker p={p} compact/></div>}
     </>}
   </div>
   {!walk&&p.selected&&!isCompare&&!p.panel&&<button className="selected-bit surface" onClick={()=>panel('objects')}>{size(p.id,p.selected).name} <ArrowUpRight size={15}/></button>}
   <IdeaCaption p={p}/>
   {p.panel&&<Drawer p={p}/>}
 </>
}
