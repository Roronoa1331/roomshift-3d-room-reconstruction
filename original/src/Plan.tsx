import {useState,useRef,useMemo,type PointerEvent} from 'react'
import {ArrowDownToLine,ArrowUpRight,ArrowRight,Box,Check,CornerDownRight,DoorOpen,Download,Info,Move,RotateCcw,Route,SquareDashed,Ruler,MoveHorizontal,MousePointer2,Armchair,Footprints,X as Close,Focus,RotateCw} from 'lucide-react'
import {type Id,type Key,type Pose,type Layout,area,fixed,R,keys,size,looks,layout} from './designs'
import {original,check,measure,parts} from './spatial'
import {StylePicker,IconButton} from './common'
import {Selection,Tools,Switch} from './Studio'
import {type Project} from './project'
import './trial.css'
import {useTrial,TrialOverlay,TrialPanel} from './Trial'
import {saveDrawing} from './planExport'
import {useTape,TapeOverlay,TapePanel} from './Tape'
import {PlanShortcut} from './LayoutIdeas'
const M=120,X=R.w*M,Y=R.d*M,P=R.p*M,H=R.l*M
const pen='#cdc9be',muted='#939795',blue='#9adac9',gold='#ffca93'
const names:Record<Key,string>={bed:'BED',desk:'DESK',fridge:'FRIDGE',wardrobe:'WARDROBE',chair:'',shoes:'',bin:'',cabinet:'',scale:'',rug:''}
function Dim({x,y,len,text,vertical=false}:{x:number,y:number,len:number,text:string,vertical?:boolean}){
 return <g transform={'translate('+x+' '+y+') rotate('+(vertical?-90:0)+')'} stroke={muted} strokeWidth={.96} fill="none">
  <path d={'M0 -7V7M0 0H'+len+'M'+len+' -7V7M-4 4l8 -8M'+(len-4)+' 4l8 -8'}/>
  <rect x={len/2-38} y={-9} width="76" height="18" rx="4" stroke="none" fill="#191b1c"/>
  <text x={len/2} y={4} fontSize="12" textAnchor="middle" fontFamily="Plex,monospace" fill={pen} stroke="none">{text}</text>
 </g>
}
function Outline({id,k,pos,sel,fail}:{id:Id,k:Key,pos:Pose,sel:boolean,fail:boolean}){
 const dim=size(id,k),W=dim.w*M,D=dim.d*M,w=W*.5,d=D*.5
 const color=fail?'#ff7d72':sel?gold:k==='rug'?'#987d61':pen
 const chip=fail?'#632f30':sel?'#614831':k==='bed'?'#4e4b44':k==='rug'?'#3b332e':'#353636'
 return <g transform={'translate('+pos.x*M+' '+pos.z*M+')'} stroke={color} fill="none" strokeWidth={sel?1.9:1.25} strokeLinejoin="round" strokeLinecap="round">
  <g transform={'rotate('+(-pos.a)+')'}>
   <rect x={-w} y={-d} width={W} height={D} strokeDasharray={k==='chair'?'3 6':k==='rug'?'5 4':undefined} fill={k==='chair'?'transparent':chip} opacity={k==='chair'?.34:1} rx={k==='rug'?4:k==='chair'?13:1.7}/>
   {k==='bed'&& <>
     <path d={'M'+(-w+4)+' '+(d-58)+'h'+(W-8)+'M'+(-w+4)+' '+(d-72)+'h'+(W-8)} />
     <rect x={-w+23} y={d-50} width={W-46} height={37} rx={8} fill="#ffffff0b"/>
     <path opacity={.52} d={'M'+(-w+1)+' '+(-d+42)+'q32 5 '+(W-2)+' 0M'+(-w+1)+' '+(-d+46)+'q32 5 '+(W-2)+' 0'}/>
     <rect x={-w+1} y={d-8} width={W-2} height={7} fill={color}/>
   </>}
   {k==='wardrobe'&&<>
     <path d={'M0 '+(-d)+'V'+d+'M'+(-w)+' '+(d-6)+'H'+w+' M-4 '+(d-3)+'h-15M4 '+(d-3)+'h15'}/>
     <path opacity=".45" strokeWidth="1" strokeDasharray="3 4" d={'M'+(-w)+' '+d+'L0 '+(-d)+'L'+w+' '+d}/>
   </>}
   {k==='chair'&&<>
     {Array.from({length:5},(_,j)=><g key={j} transform={'rotate('+j*72+')'}><path d="M0 0V31" strokeWidth="2.4"/><circle cy="31" r="2.8" fill={color}/></g>)}
     <rect x={-w+11} y={-d+11} width={W-22} height={D-22} rx="12" fill={chip}/>
     <path d="M-29 -21Q0 -38 29 -21M-32 -8v23M32 -8v23" strokeWidth="4"/>
   </>}
   {k==='desk'&&<>
     <rect x={-w+10} y={-d+5} width={W-20} height={18} rx="1"/>
     <path d={'M'+(-w+28)+' '+(-d+27)+'h'+(W-56)+'M'+(-w+10)+' '+(d-7)+'h22V-3h-22zM24 '+(d-5)+'h24'} />
     {id==='original'&&<rect x={-36} y={d} width={89} height={.188*M} fill={chip}/>}
   </>}
   {k==='cabinet'&&<><path d={'M'+(-w)+' '+(d-5)+'H'+w}/><circle cx={10} cy={-11} r={10}/><circle cx={10} cy={-11} r={7}/></>}
   {k==='fridge'&&<path d={'M'+(-w)+' '+(d-7)+'H'+w+'M-16 '+(d-3)+'h16'}/>}
   {k==='shoes'&&[-1,0,1].map(n=><g key={n} transform={'translate('+n*W/3+' 0)'}><rect x={-6} y="-10" width="5.5" height="19" rx="2.6"/><rect x={2} y="-10" width="5.5" height="19" rx="2.6"/></g>)}
   {k==='bin'&&<circle r="11"/>}
   {k==='rug'&&<rect x={-w+5} y={-d+5} width={W-10} height={D-10} opacity=".38"/>}
   {sel&&[[w,d],[w,-d],[-w,d],[-w,-d]].map(([x,y])=><rect key={x+':'+y} x={x-2.5} y={y-2.5} width={5} height={5} fill={color} stroke="#282929" strokeWidth=".7"/>)}
  </g>
  {!!names[k]&&<text y={3.4} fill={color} stroke={chip} strokeWidth="4.6" paintOrder="stroke" fontFamily="Plex,monospace" fontSize={k==='wardrobe'?9.3:10} textAnchor="middle" letterSpacing=".5">{names[k]}</text>}
 </g>
}
type Pending={key:Key,dx:number,dz:number,candidate:Pose,fail:string|null}
export function Plan({p}:{p:Project}){
 const {id,data}=p
 const [route,paths]=useState(true),[dim,dims]=useState(true),[pending,preview]=useState<Pending|null>(null)
 const svg=useRef<SVGSVGElement>(null)
 const current=useMemo(()=>pending&&!pending.fail?{...data,[pending.key]:pending.candidate}:data,[data,pending])
 const planStats=useMemo(()=>pending&&!pending.fail?measure(id,current):p.stats,[id,current,p.stats,pending])
 const fit=useTrial(p)
 const tape=useTape(p)
 const stats=fit.test?fit.stats:planStats
 const beginTrial=()=>{preview(null);tape.done();paths(true);fit.search(28,22)}
 const beginTape=()=>{preview(null);fit.done();tape.open()}
 const interactive=!!fit.test||tape.on
 const mode=stats.width>=.42, obj=p.selected&&data[p.selected]
 function onPlan(e:PointerEvent){
   const pt=svg.current!.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY
   const cursor=pt.matrixTransform(svg.current!.getScreenCTM()!.inverse())
   return [cursor.x/M,cursor.y/M]
 }
 function trialStart(e:PointerEvent){
   if(!fit.test)return
   e.preventDefault()
   const [x,z]=onPlan(e)
   const inBox=(e.target as Element).closest('.trial-footprint')
   fit.grab.current=inBox?{x:fit.test.x-x,z:fit.test.z-z}:{x:0,z:0}
   svg.current?.setPointerCapture(e.pointerId)
   if(!inBox)fit.place(x,z)
 }
 function start(e:PointerEvent,k:Key){
   if(interactive)return
   e.preventDefault();e.stopPropagation()
   const [x,z]=onPlan(e);const t=data[k]!
   svg.current?.setPointerCapture(e.pointerId)
   p.choose(k)
   preview({key:k,dx:t.x-x,dz:t.z-z,candidate:t,fail:null})
 }
 function tapeStart(e:PointerEvent){
   const [x,z]=onPlan(e)
   svg.current?.setPointerCapture(e.pointerId)
   tape.start(e,x,z)
 }
 function drag(e:PointerEvent){
   if(tape.on){const [x,z]=onPlan(e);tape.drag(e,x,z);return}
   if(fit.test&&fit.grab.current){const [x,z]=onPlan(e);fit.place(x+fit.grab.current.x,z+fit.grab.current.z);return}
   if(!pending)return
   const [x,z]=onPlan(e)
   const candidate={x:Math.round((x+pending.dx)*100)/100,z:Math.round((z+pending.dz)*100)/100,a:pending.candidate.a}
   const fail=check(id,data,pending.key,candidate)
   preview({...pending,candidate,fail})
 }
 function finish(){
   if(tape.on){tape.finish();return}
   fit.grab.current=null
   if(!pending)return
   if(pending.fail)p.notify('Move cancelled · '+pending.fail)
   else if(pending.candidate!==data[pending.key])p.moveTo(pending.key,pending.candidate)
   preview(null)
 }
 const path=stats.path.map(q=>(q.x*M).toFixed(2)+','+(q.z*M).toFixed(2)).join(' ')
 function exportPlan(){
   saveDrawing(svg.current!,id,data,stats,fit,tape.on?tape.line:null)
 }
 return <article className={'plan-main'+(interactive?' trial-mode':'')+(tape.on?' tape-mode':'')}>
   <div className="plan-field">
    <div className="plan-top">
      <StylePicker p={p} compact/>
      <div className="plan-switches">
       <IconButton title="Walking route" active={route} toggle onClick={()=>paths(!route)}><Route/></IconButton>
       <IconButton title="Show measurements" active={dim} toggle onClick={()=>dims(!dim)}><Ruler/></IconButton>
       <IconButton title="Tape measure" active={tape.on} toggle onClick={tape.on?tape.done:beginTape}><MoveHorizontal/></IconButton>
       <IconButton title="Test a footprint" active={!!fit.test} toggle onClick={fit.test?fit.done:beginTrial}><SquareDashed/></IconButton>
       <IconButton title="Download plan as SVG" onClick={exportPlan} disabled={!!fit.test&&!fit.valid}><Download/></IconButton>
      </div>
    </div>
    <div className="paper">
      <svg ref={svg} viewBox="-59 -129 454 772" className="drawing" role="img" aria-label="Interactive estimated floor plan" onPointerMove={drag} onPointerUp={finish} onPointerCancel={()=>{preview(null);fit.grab.current=null;tape.grabbing.current=null}} onPointerDown={fit.test?trialStart:tape.on?tapeStart:()=>p.choose(null)}>
       <defs>
        <pattern id="graph" width={M/4} height={M/4} patternUnits="userSpaceOnUse">
         <path d={'M0 '+M/4+'V0H'+M/4} stroke="#ffffff12" strokeWidth={.8} fill="none"/>
        </pattern>
       </defs>
       <rect x="-59" y="-129" width="454" height="772" fill="#191b1c"/>
       <path d={'M0 0H'+X+'V'+H+'H'+P+'V'+Y+'H0Z'} fill="#242729"/>
       <path d={'M0 0H'+X+'V'+H+'H'+P+'V'+Y+'H0Z'} fill="url(#graph)"/>
       <g stroke="#dedbd3" fill="none" strokeLinejoin="miter">
        <path strokeWidth="7" d={'M'+R.winL*M+' 0H0V'+Y+'H'+P+'V'+R.door*M+'M'+P+' '+(R.door+R.doorW)*M+'V'+H+'M'+X+' '+H+'V0H'+R.winR*M}/>
        <path strokeWidth="4.5" d={'M'+R.winL*M+' 0V'+-R.recess*M+'M'+R.winR*M+' 0V'+-R.recess*M}/>
        <g strokeWidth="1.4" opacity=".88">
         <path d={'M'+R.winL*M+' 0H'+R.winR*M+'M'+R.winL*M+' -73H'+R.winR*M+'M'+R.winL*M+' -78H'+R.winR*M+'M167 -73V-78'}/>
         <path strokeWidth="3" d="M182 12h97" strokeDasharray="2 3" stroke="#827663"/>
         <path strokeWidth="7" d="M116 8h109" strokeDasharray="3 2"/>
         <path strokeWidth="4" d="M332 181v83M6 178v173" stroke="#9a8e7f"/>
         <path strokeWidth="2" d={'M'+P+' '+R.door*M+'v'+R.doorW*M} strokeDasharray="6 4"/>
         <path strokeDasharray="4 5" d={'M'+P+' '+H+'H'+X}/>
        </g>
       </g>
       {dim&&<g>
         <Dim x={0} y={-109} len={X} text="2.80 m"/>
         <Dim x={-32} y={Y} len={Y} vertical text="3.34 m"/>
         <Dim x={X+33} y={H} len={H} vertical text="4.85 m*"/>
         <Dim x={P} y={H+43} len={X-P} text="1.10 m"/>
       </g>}
       <g fill={muted} textAnchor="middle" fontFamily="Plex,monospace" fontSize="11">
         <text x={X/2} y="-35">WINDOW SILL</text>
         <text x={P-21} y={R.door*M+46} textAnchor="end">SIDE DOOR</text>
         <text x={(P+X)/2} y={H+19}>ENTRY ↑</text>
         <text textAnchor="start" x="0" y={H-45} fontSize="12" fill={pen}>0</text>
         <text textAnchor="middle" x={M} y={H-45} fontSize="12" fill={pen}>1 m</text>
         <path d={'M0 '+(H-35)+'h'+M} stroke={pen} strokeWidth="3"/>
         <path d={'M0 '+(H-35)+'h'+M/2} stroke="#5d6161" strokeWidth="3"/>
         <text x="0" y={H-9} textAnchor="start" fontSize="10">ESTIMATED · 1:1 AXES</text>
         <text x="0" y={H+8} textAnchor="start" fontSize="10">* TO SCAN LIMIT</text>
       </g>
       {([...keys].sort((a,b)=>a==='rug'?-1:b==='rug'?1:a===p.selected?1:b===p.selected?-1:0)).filter(k=>data[k]).map(k=>{
          const pose=pending?.key===k?pending.candidate:data[k]!
          return <g className="footprint" data-key={k} key={k} aria-label={size(id,k).name} role="button" tabIndex={interactive?-1:0}
           onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();p.choose(k)}}} onPointerDown={e=>start(e,k)}>
             <Outline id={id} k={k} pos={pose} sel={k===p.selected} fail={pending?.key===k&&!!pending.fail}/>
          </g>
       })}
       {route&&<g pointerEvents="none" opacity={tape.on?.28:1} fill="none" strokeLinejoin="round">
         <polyline points={path} stroke={mode?blue:gold} opacity=".09" strokeWidth={Math.max(3,stats.width*M*.79)}/>
         <polyline points={path} stroke={mode?blue:gold} strokeWidth="2.1" strokeLinecap="round" strokeDasharray="5 7"/>
         {stats.path.length>0&&[stats.path.at(-1)!,stats.path[0]].map((q,i)=><g key={i}><circle cx={q.x*M} cy={q.z*M} r={6} fill="#202725" stroke={mode?blue:gold} strokeWidth="1.7"/><circle cx={q.x*M} cy={q.z*M} r={2.4} fill={mode?blue:gold}/></g>)}
         {stats.bottleneck&&<circle cx={stats.bottleneck.x*M} cy={stats.bottleneck.z*M} r={stats.width*M/2} stroke={mode?blue:gold} opacity=".72" strokeDasharray="2 4"/>}
       </g>}
       {fit.test&&<TrialOverlay fit={fit} M={M}/>}
       {tape.on&&<TapeOverlay t={tape} M={M}/>}
      </svg>
    </div>
    <div className={'plan-hint '+(pending?.fail?'invalid':'')}>{tape.on?<span style={{color:gold}}>Drag A or B · Estimated {Math.round(tape.value*100)} cm</span>:fit.test?<span style={{color:fit.color}}>{fit.message}</span>:pending?.fail?<><Close size={15}/>Overlaps {pending.fail.toLowerCase()}</>:<><Move size={14}/>Drag furniture to test a layout</>}</div>
   </div>
   {tape.on?<TapePanel t={tape} save={exportPlan}/>:fit.test?<TrialPanel fit={fit} p={p} save={exportPlan}/>:<div className="plan-side">
    <div className="plan-scroll">
     <div className="eyebrow">Space analysis</div>
     <h1>Floor plan</h1>
     <p className="plan-note">Approximate dimensions in metres. The open edge marks where filming began.</p>
     <PlanShortcut p={p}/>
     <div className="plan-stats">
       <div><small>Floor area</small><b>≈ {area.toFixed(1)} <i>m²</i></b></div>
       <div><small>Free floor</small><b>{fixed(stats.free)} <i>m²</i></b></div>
       <div><small>Occupied</small><b>{stats.pct.toFixed(0)}<i>%</i></b></div>
     </div>
     <div className="utilization"><i style={{width:stats.pct+'%'}}/></div>
     <small className="note">Footprint estimate includes chair clearance and the tray when open. Rugs are excluded.</small>
     <div className="plan-detail">
      <div className="row"><label><Route size={16}/>Path to the window</label><Switch label="Show route" on={route} change={()=>paths(!route)}/></div>
      <div className={'route-score '+(mode?'':'warn')}><strong>≈ {Math.round(stats.width*100)} cm</strong><span>{stats.width>=original.width?'+':''}{Math.round((stats.width-original.width)*100)} cm vs original</span></div>
      <small className="note">Widest modelled route from entry to sill. The dotted ring shows its narrowest point. Door swing, coats and bedding can reduce actual clearance.</small>
      <div className="plan-quick">
       <button className="full-link" onClick={p.park}><Armchair size={17}/>Find chair parking</button>
       <button className="full-link" onClick={beginTrial}><SquareDashed size={17}/>Will it fit?</button>
      </div>
      <button className="tape-shortcut" onClick={beginTape}><MoveHorizontal size={16}/>Measure a gap<ArrowUpRight size={14}/></button>
      {obj&&<Selection p={p} plan/>}
      {!obj&&!pending?.fail&&<div className="row healthy"><Check size={16}/>No overlapping furniture footprints</div>}
      <details><summary>How this is calculated</summary><p>A 2.5 cm grid searches for a connected path where a circle of maximum diameter fits. Rectangles approximate furniture and include the radiator and curtain as obstacles. The parking tool scores 28 positions near the desk, using a faster 5 cm grid.</p><p>The route is an estimate for comparing layouts. Confirm the door swing, service access and appliance spacing on site.</p></details>
     </div>
     <button className="secondary" onClick={()=>p.go('studio')}>Open in 3D <ArrowUpRight size={16}/></button>
    </div>
    <Tools p={p} plan/>
   </div>}
 </article>
}
