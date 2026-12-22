import {useState,useEffect,useRef,type FormEvent} from 'react'
import {X,ChevronLeft,ChevronRight,Download,Check,Box,Save,ScanLine,ArrowUpRight,ArrowRight,Upload,FileDown,Trash2,ShieldCheck,Undo2,FolderHeart,Info,Columns2,Sun,Moon,Film} from 'lucide-react'
import {type Project} from './project'
import {IconButton,Mark} from './common'
import {Panorama} from './Panorama'
import {viewUrl,type LightPreview} from './lighting'
import './panorama.css'
import {Reveal} from './Scan'
import {cover,asset,download,lightReady} from './assets'
import {looks,ids} from './designs'
import {ideas,signatures} from './arrangements'
import {record,backup,readFile,exportGLB} from './transfer'

function Saved({p}:{p:Project}){
 const [name,rename]=useState(''),[busy,wait]=useState(false),[discard,confirm]=useState(0),[error,fail]=useState('')
 const input=useRef<HTMLInputElement>(null)
 const save=(e:FormEvent)=>{e.preventDefault();p.save(name);rename('')}
 const current=record(p,name)
 const model=async()=>{
   wait(true);fail('')
   try{await exportGLB(current)}catch(e){console.error(e);fail('Export failed. Try saving the layout as JSON.')}finally{wait(false)}
 }
 const upload=async(f:File|undefined)=>{
   if(!f)return
   fail('')
   try{
     const data=await readFile(f)
     p.restore(data)
   }catch{fail('Could not open this layout. Choose an exported ROOMSHIFT JSON file.')}
   if(input.current)input.current.value=''
 }
 return <section className="saved-menu dlg-inner">
   <div className="eyebrow"><FolderHeart size={16}/>Local library</div>
   <h2>Saved layouts</h2>
   <form onSubmit={save}>
    <input type="text" maxLength={46} onChange={e=>rename(e.target.value)} value={name} aria-label="Layout name" placeholder={looks[p.id].short+' '+(p.saved.length+1)}/>
    <button className="primary" type="submit"><Save size={16}/>Save</button>
   </form>
   <p>Save this version of {looks[p.id].short} in this browser. Export a JSON copy to take it to another device.</p>
   <div className="move-files">
    <button onClick={()=>backup(current)}><FileDown size={16}/>Export JSON</button>
    <button onClick={()=>input.current?.click()}><Upload size={15}/>Open JSON</button>
    <input ref={input} type="file" hidden accept=".json,application/json" onChange={e=>upload(e.currentTarget.files?.[0])}/>
    <button onClick={model} disabled={busy}><Box size={16}/>{busy?'Encoding…':'Export GLB'}</button>
   </div>
   {error&&<p className="failed" role="alert">{error}</p>}
   <div className="stored" aria-live="polite">
     {!p.saved.length?<div className="empty"><Mark/><strong>Your first layout will appear here.</strong></div>:p.saved.map(s=>
       <article key={s.stamp} className="stored-row">
        {s.stamp===discard?<><span>Remove “{s.name}”?</span><button onClick={()=>confirm(0)}>Cancel</button><button className="danger" onClick={()=>{p.erase(s.stamp);confirm(0)}}>Remove</button></>:
        <><button className="restore-item" title={'Open '+s.name} onClick={()=>p.restore(s)}>
          <img src={cover(s.id)} alt=""/><div><strong>{s.name}</strong>
          <small>{looks[s.id].short} · {new Date(s.stamp).toLocaleDateString()}</small></div>
        </button>
        <IconButton title={'Download '+s.name} onClick={()=>backup(s)}><Download/></IconButton>
        <IconButton title={'Delete '+s.name} onClick={()=>confirm(s.stamp)}><Trash2/></IconButton></>}
       </article>
     )}
   </div>
   <small>Up to 40 recent saves. The GLB contains the full shell, current furniture positions and finishes. Lighting varies by viewer.</small>
 </section>
}
function Guide({p}:{p:Project}){
 return <article className="about-model dlg-inner">
  <div className="eyebrow"><ScanLine size={17}/>Field notes</div>
  <h2>A model from one video</h2>
  <p>Furniture and architecture were rebuilt from the actual room. Every dimension is an estimate. Check the room in person before ordering fitted items.</p>
  <h3>What’s visible</h3>
  <p>The side door leads off a narrow passage. The bed faces the workstation and fridge. The air conditioner sits above the wardrobe end. The sill, hanging clothes, guard rail, radiator, curtain, TV and ceiling light anchor the room.</p>
  <h3>What’s inferred</h3>
  <p>The fitted shell assumes perpendicular walls and an internal width of about 2.80 m. Familiar sizes such as a single bed, hanger and desk provide scale. The back of the entry, concealed corners, small items and hidden surfaces remain uncertain. The approach ends where coverage stops.</p>
  <p>The source shows artificial light and a dark window. Daylight, exterior silhouettes, shadows, material samples and replacement lighting are visual studies. Wall colors are previews for removable treatments or approved changes.</p>
  <h3>How the scan works</h3>
  <p>709 frames were decoded locally. Depth Anything V2 estimated relative depth on 17 stills. YOLOX and DETR provided reviewed detections. Curated labels use optical flow between frames. Two sparse reconstructions were aligned with 519 landmark observations across 29 frames. The room was then modeled procedurally from the fit and the visible details.</p>
  <h3>How to explore</h3>
  <dl>
   <dt>Layouts</dt><dd>Choose a style, then open Layouts. Each card moves the actual pieces. Filter for a fixed wardrobe or desk, compare with the original, then save or undo. The gallery and 360° tour are rendered presets. Custom edits appear in the studio.</dd>
   <dt>Orbit</dt><dd>Drag to turn. Shift-drag or right-drag to pan. Scroll to zoom. Use two fingers to pan and pinch.</dd>
   <dt>Move</dt><dd>Select a piece, then drag it again or use the nudge buttons. Press R to rotate 15° or Shift + R for the other direction.</dd>
   <dt>Walk</dt><dd>Drag to look. Use WASD, arrow keys or the on-screen pad to move. Press Escape to exit.</dd>
   <dt>Compare</dt><dd>Slide the handle. Drag on either side to change both cameras together.</dd>
   <dt>Match</dt><dd>In Room scan, open Alignment. Choose a preset and play a tracked span beside the actual video. Playback pauses at tracking gaps.</dd>
   <dt>Fit</dt><dd>In Floor plan, open Will it fit? to test a temporary storage footprint. Drag it, or search for a position. Download the trial as an SVG.</dd>
   <dt>Save</dt><dd>Use Ctrl or ⌘ + Z to undo. Save a version to the local library or export a JSON backup.</dd>
  </dl>
  <p className="private-note"><ShieldCheck size={19}/>This public edition includes an approved edit of the original footage with personal details covered and microphone audio removed. The film keeps its synthesized score.</p>
  <button className="secondary" onClick={()=>{p.open(null);p.go('scan')}}>See the evidence <ArrowRight size={16}/></button>
 </article>
}
const views=[['wide','Room'],['bed','Bedside'],['work','Workstation']]
function Gallery({p,night,setNight}:{p:Project}&LightPreview){
 const [i,shot]=useState(0),[compare,show]=useState(false),[at,slide]=useState(.46)
 const cycle=(n:number)=>shot(j=>(j+n+3)%3)
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{if(e.target instanceof HTMLInputElement)return;if(e.key==='ArrowLeft')cycle(-1);if(e.key==='ArrowRight')cycle(1)}
  addEventListener('keydown',key);return ()=>removeEventListener('keydown',key)
 },[])
 const film=p.activeIdea==='film'
 const [image,label]=views[i],url=viewUrl(p.id,image,night,film)
 return <div className="renderbook">
    <div className="gal-top">
      <div><h2>{looks[p.id].title}</h2><span>{p.id==='original'?'Original room':film?'Film layout':ideas[signatures[p.id]].name+' · style pick'}{lightReady?' · '+(night?'Night':'Daylight')+' study':''}</span></div>
      <div className="gal-tools">
       {lightReady&&<button className="secondary photo-time" onClick={()=>setNight(!night)} title={night?'Show day render':'Show night render'} aria-label={night?'Show day render':'Show night render'}>{night?<Moon size={16}/>:<Sun size={16}/>}<span>{night?'Night':'Day'}</span></button>}
       <button className="secondary pano-open" onClick={()=>p.open("pano-view")}>360°</button>
       {p.id!=='original'&&<button className={'secondary '+(compare?'on':'')} aria-pressed={compare} onClick={()=>show(!compare)}><Columns2 size={16}/>Compare</button>}
       <IconButton title="Download render" onClick={()=>download(url,'ROOMSHIFT-'+p.id+'-'+image+(lightReady?(night?'-night':'-day'):'')+'.webp')}><Download/></IconButton>
      </div>
    </div>
    <div className="gal-mid">
      <IconButton title="Previous view" onClick={()=>cycle(-1)}><ChevronLeft/></IconButton>
      <figure>
       <img src={url} alt={looks[p.id].title+' · '+label} draggable="false"/>
       {compare&&p.id!=='original'&&<Reveal value={at} change={slide} left="Original" right={looks[p.id].short} title="Compare rendered views"><img src={viewUrl('original',image,night)} alt={lightReady?'Original room · '+(night?'night':'day'):'Original room'} draggable="false"/></Reveal>}
      </figure>
      <IconButton title="Next view" onClick={()=>cycle(1)}><ChevronRight/></IconButton>
    </div>
    <div className="gal-views">
     {views.map(([key,name],j)=><button key={key} className={j===i?'on':''} onClick={()=>shot(j)}><img src={viewUrl(p.id,key,night,film)} alt=""/>{name}</button>)}
    </div>
 </div>
}
function FilmPlayer(){
 const [err,error]=useState(false)
 return err?<div className="film-error">The film could not play in this browser. <a href={asset('film.mp4')} download="ROOMSHIFT.mp4">Save the MP4</a></div>:<video src={asset('film.mp4')} aria-label="ROOMSHIFT transformation film" controls playsInline autoPlay onError={()=>error(true)}/>
}
export function Modal({p}:{p:Project}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [light,setNight]=useState<boolean|null>(null)
 useEffect(()=>{
  const el=dialog.current!,origin=document.activeElement,prev=document.body.style.overflow
  document.body.style.overflow='hidden'
  el.showModal()
  return ()=>{el.close();document.body.style.overflow=prev;if(origin instanceof HTMLElement)origin.focus({preventScroll:true})}
 },[])
 return <dialog ref={dialog} className={'room-modal '+p.modal} aria-label={p.modal==='saved'?'Saved layouts':p.modal==='help'?'About and controls':p.modal==='film'?'Film':p.modal==='pano-view'?'360° room':'Rendered views'} onCancel={()=>p.open(null)} onClick={e=>{if(e.target===dialog.current)p.open(null)}}>
  <div className="dlg-wrap">
    <IconButton title="Close dialog" className="close-dlg" onClick={()=>p.open(null)}><X/></IconButton>
    {p.modal==='pano-view'?<Panorama p={p} light={light} setNight={setNight}/>:p.modal==='gallery'?<Gallery p={p} night={light??p.settings.night} setNight={setNight}/>:p.modal==='saved'?<Saved p={p}/>:p.modal==='help'?<Guide p={p}/>:<FilmPlayer/>}
    {p.toast&&<div role="status" className="dlg-toast">{p.toast}</div>}
  </div>
 </dialog>
}
