import {useState,useRef,useEffect,useMemo,type ReactNode,type CSSProperties} from 'react'
import {ArrowUpRight,ArrowRight,ChevronRight,ChevronLeft,Play,Pause,RefreshCcw,Box,Orbit,Focus,Layers,Clapperboard,ScanLine,Volume2,VolumeX,Eye,EyeOff,ScanEye,Frame,GripVertical,Info,SkipBack,RotateCcw,Camera} from 'lucide-react'
import type {Engine,StageState} from './engine'
import type {Project} from './project'
import {type SurveyCam} from './world'
import {Stage} from './Stage'
import {IconButton} from './common'
import {layout,defaults,clamp,looks,ids,type Id,size} from './designs'
import {arranged} from './arrangements'
import {references,linkedPiece} from './references'
import {json,asset,still} from './assets'

type BoxRow=[string,number,number,number,number]
type Anchor={id:number,time:number,title:string,note:string,boxes:BoxRow[]}
type Clip={times:number[],anchors:Anchor[],boxes:BoxRow[][]}
type Hit={label:string,box:[number,number,number,number],model:string,modelLabel:string,score:number}
type Survey={clip:Clip,hits:Record<string,Hit[]>,poses:Record<number,SurveyCam>}
const phases=[
 {key:'clip',name:'Footage',icon:Clapperboard},
 {key:'objects',name:'Objects',icon:ScanLine},
 {key:'depth',name:'Depth',icon:Layers},
 {key:'cloud',name:'Points',icon:Orbit},
 {key:'build',name:'Model',icon:Box},
 {key:'match',name:'Alignment',icon:ScanEye}
] as const
type Mode=typeof phases[number]['key']
const clock=(t:number)=>'0:'+Math.floor(t).toString().padStart(2,'0')+'.'+Math.floor((t%1)*10)
const nr=(n:number)=>String(n).padStart(3,'0')
function closest<T>(list:T[],v:(r:T)=>number,t:number){return list.reduce((a,b)=>Math.abs(v(b)-t)<Math.abs(v(a)-t)?b:a)}
const noop=()=>{}
function Boxes({rows,onOpen,mark=-1,hover}:{rows:BoxRow[],onOpen?:(i:number)=>void,mark?:number,hover?:(i:number)=>void}){
 const taken:number[][]=[]
 return <svg className="tracking" viewBox="0 0 1280 720" aria-hidden="true">
   {rows.map(([label,x0,y0,x1,y1],i)=>{
      const x=clamp(x0,3,1277),y=clamp(y0,3,717),a=clamp(x1,3,1277),b=clamp(y1,3,717)
      const l=Math.min(21,(a-x)*.16,(b-y)*.16),width=22+label.length*12.5
      const left=clamp(x,3,1277-width)
      let top=clamp(y<39?y+4:y-35,4,680)
      for(let j=0;j<7&&taken.some(([tx,ty,w])=>left<tx+w+4&&left+width>tx-4&&Math.abs(top-ty)<36);j++)top=clamp(top>530?top-38:top+38,3,680)
      taken.push([left,top,width])
      return <g key={i} className={(onOpen?'linked-box ':'')+(mark===i?'lit':'')} onClick={onOpen?()=>onOpen(i):undefined} onPointerEnter={hover?()=>hover(i):undefined} onPointerLeave={hover?()=>hover(-1):undefined}>
       <rect x={x} y={y} width={Math.max(0,a-x)} height={Math.max(0,b-y)} fill="#ffdfa1" fillOpacity=".024" stroke="#ffe4be" strokeWidth="1.55" strokeOpacity=".66"/>
       <path d={['M',x,y+l,'V',y,'H',x+l,'M',a-l,y,'H',a,'V',y+l,'M',a,b-l,'V',b,'H',a-l,'M',x+l,b,'H',x,'V',b-l].join(' ')} stroke="#ffdb9f" strokeWidth="4" fill="none"/>
       <rect x={left} y={top} width={width} height="32" rx="4" fill="#ffdbab"/>
       <text fill="#231d18" x={left+10} y={top+23} fontSize="21" fontFamily="Plex,monospace">{label}</text>
      </g>
   })}
 </svg>
}
export function Reveal({value,change,children,title,left,right}:{value:number,change:(p:number)=>void,children?:ReactNode,title:string,left:string,right:string}){
 return <>
   {children&&<div className="reveal-img" style={{clipPath:'inset(0 '+100*(1-value)+'% 0 0)'}}>{children}</div>}
   <div className="reveal-tick" style={{left:100*value+'%'}}><i><GripVertical size={18}/></i></div>
   <div className="reveal-caps"><span style={{opacity:value<.13?0:1}}>{left}</span><span style={{opacity:value>.86?0:1}}>{right}</span></div>
   <input aria-label={title} className="reveal-range" type="range" min={0} max={1000} step={1} value={Math.round(value*1000)} onChange={e=>change(+e.target.value/1000)}/>
 </>
}
function Evidence({p,study}:{p:Project,study:Survey}){
 const {clip,hits,poses}=study
 const {anchors,times}=clip
 const source=p.sourceKey?references[p.sourceKey]:undefined
 const firstFrame=source?.frame??110
 const [mode,setMode]=useState<Mode>(source?'objects':'clip')
 const [at,frame]=useState(firstFrame),[run,play]=useState(false)
 const [index,choose]=useState(()=>anchors.findIndex(item=>item.id===firstFrame)),[tags,track]=useState(true)
 const [notes,manual]=useState(!!source),[highlight,setHighlight]=useState(-1)
 const [matchId,compare]=useState<Id>('original'),[replay,follow]=useState(false)
 const [amount,sweep]=useState(.5),[demo,tour]=useState(false),[guided,progress]=useState(0)
 const [loaded,ready]=useState(false),[count,reset]=useState(0)
 const player=useRef<HTMLVideoElement>(null),control=useRef<Engine|null>(null),thumbs=useRef<HTMLDivElement>(null)
 const plate=useRef<HTMLCanvasElement>(null)
 const duration=times.at(-1)!+.033
 const anchor=anchors[index]
 const isObject=mode==='objects',isClip=mode==='clip',isDepth=mode==='depth',isMatch=mode==='match',isBuild=mode==='build',isCloud=mode==='cloud'
 const matching=isMatch&&replay
 const selected=isClip||matching?at:anchor.id
 const pose=poses[selected]??poses[anchor.id]
 const [first,last]=useMemo(()=>{
   let a=anchor.id,b=a
   while(poses[a-1]&&poses[a-1].component===poses[anchor.id]?.component)a--
   while(poses[b+1]&&poses[b+1].component===poses[anchor.id]?.component)b++
   return [a,b]
 },[anchor.id,poses])
 const phase=phases.findIndex(r=>r.key===mode)
 const scan3=isCloud||isBuild||isMatch
 const reviewed=hits[anchor.id]||[]
 const annotations:BoxRow[]=anchor.id===524?[...anchor.boxes,['Floor pad?',922,582,1068,689]]:anchor.boxes
 const list=notes?annotations.map(([label,x])=>({label,x,score:0,model:''})):reviewed.map(h=>({...h,x:h.box[0]}))
 const marked=highlight!==-1?highlight:notes&&source?.frame===anchor.id?annotations.findIndex(r=>r[0]===source.label):-1
 const boxes:BoxRow[]=isObject?notes?annotations:reviewed.map(h=>[h.label+' '+Math.round(100*h.score)+'%',...h.box]):tags&&isClip?clip.boxes[at]||[]:[]
 const target=(i:number)=>linkedPiece(list[i].label,anchor.id,list[i].x)
 const design=source?p.id:'original'
 const labelTo=(i:number)=>{
    const k=target(i)
    if(k&&layout(design)[k])return design
    return 'original'
 }
 const preset=isMatch?matchId:'original'
 const model=useMemo(()=>({id:preset,settings:defaults(preset),data:arranged(preset)}),[preset])
 const stage:StageState={...p.stage,...model,mode:'scan',view:'orbit',revision:count,selected:null,split:null,ortho:false,
    walls:isMatch?'full':'cut',ceiling:isMatch,wire:false,measure:false,move:false,explode:false,scan:isCloud?'cloud':isMatch?'match':'build',pose:isMatch?pose:undefined,
    onSelect:noop,onMove:noop,onLoad:ready,progress:amount}
 const pause=()=>{tour(false);player.current?.pause()}
 const setFrame=(i:number)=>{
   const idx=clamp(i,0,times.length-1),video=player.current
   frame(idx);choose(anchors.indexOf(closest(anchors,f=>f.id,idx)))
   if(video)video.currentTime=times[idx]+.002
 }
 const start=(m:Mode,j=index,fraction?:number)=>{
   if(m!=='clip'||replay)player.current?.pause()
   follow(false)
   if(m==='match'&&!poses[anchors[j].id])j=anchors.indexOf(closest(anchors.filter(a=>poses[a.id]),f=>f.id,anchors[j].id))
   // The guided timeline calls start from an earlier render. Reset only
   // when leaving the shared 3D stage so a loaded model stays playable.
   if(!['cloud','build','match'].includes(m))ready(false)
   if(m==='depth'||m==='build'||m==='match')sweep(fraction??(m==='depth'?.35:m==='build'?.67:.5))
   if(m==='clip')setFrame(anchors[j].id)
   choose(j);setMode(m);setHighlight(-1)
 }
 const switchTo=(m:Mode,j=index)=>{pause();start(m,j)}
 const nudge=(d:number)=>{
   let i=index
   do{i=(i+d+anchors.length)%anchors.length}while(isMatch&&!poses[anchors[i].id])
   switchTo(isCloud||isBuild?'clip':mode,i)
 }
 const openOriginal=()=>{p.setDesign(matchId);p.go('studio')}
 const openTag=(i:number)=>{
    pause()
    const key=target(i)
    if(key)p.inspectPiece(key,labelTo(i))
    else if(poses[anchor.id])switchTo('match')
    else switchTo('clip')
 }
 const seekTrack=(n:number,playNow=false)=>{
   const v=player.current
   if(!v)return
   tour(false)
   if(!playNow)v.pause()
   const frameNo=clamp(n,first,last)
   follow(true);frame(frameNo)
   v.currentTime=times[frameNo]+.001
   if(playNow)v.play().catch(()=>p.notify('Tap play again to follow the tracked view.'))
 }
 const toggleTrack=()=>{
   if(run){player.current?.pause();return}
   seekTrack(!replay||at>=last?first:at,true)
 }
 const toggle=()=>{tour(false);const v=player.current;if(!v)return;if(v.paused)v.play().catch(()=>p.notify('Use the play control to start the recording.'));else v.pause()}
 const guide=()=>{
   if(demo){pause();return}
   compare('original');start('clip',2);track(true);progress(0);manual(false);tour(true)
   player.current?.play().catch(()=>{})
 }
 useEffect(()=>{
   if(!run||!isClip)return
   let raf=0,prev=-1
   const sync=()=>{
     const v=player.current
     if(!v)return
     const i=closest(times,(_,)=>_,v.currentTime)
     const idx=times.indexOf(i)
     if(idx!==prev){frame(idx);choose(anchors.indexOf(closest(anchors,f=>f.id,idx)));prev=idx}
     raf=requestAnimationFrame(sync)
   }
   sync();return ()=>cancelAnimationFrame(raf)
 },[run,times,anchors,isClip])
 // Use presentation timestamps from the source, including its irregular frame intervals.
 // Never step across gaps in the two reconstructed camera tracks.
 useEffect(()=>{
    const v=player.current,c=plate.current
    if(!matching||!v||!c)return
    const paint=c.getContext('2d',{alpha:false})
    let ticket=0,raf=0,prev=-1
    const copy=(t:number)=>{
      if(v.readyState<2||v.seeking)return
      const idx=times.indexOf(closest(times,n=>n,t))
      if(idx===prev)return
      if(idx>last){v.pause();v.currentTime=times[last]+.001;return}
      if(idx<first||!poses[idx])return
      paint?.drawImage(v,0,0,c.width,c.height)
      frame(idx);prev=idx
      if(idx===last&&!v.paused)v.pause()
    }
    const onDecoded:VideoFrameRequestCallback=(_,meta)=>{
       copy(meta.mediaTime)
       ticket=v.requestVideoFrameCallback(onDecoded)
    }
    const seek=()=>{prev=-1;copy(v.currentTime)}
    if(typeof v.requestVideoFrameCallback==='function')ticket=v.requestVideoFrameCallback(onDecoded)
    else{
       const tick=()=>{copy(v.currentTime);raf=requestAnimationFrame(tick)}
       tick()
    }
    v.addEventListener('seeked',seek)
    seek()
    return ()=>{v.removeEventListener('seeked',seek);if(ticket)v.cancelVideoFrameCallback(ticket);if(raf)cancelAnimationFrame(raf)}
 },[matching,first,last,poses,times])
 useEffect(()=>{
   if(!demo||p.modal){if(p.modal&&demo)pause();return}
   let startTime=performance.now(),last='',tick=0
   const draw=()=>{
     const t=(performance.now()-startTime)/1000
     progress(Math.min(t/16,1))
     const step=(m:Mode,j:number)=>{
       if(last!==m+j){start(m,j);last=m+j}
     }
     const smooth=(x:number)=>.5-.5*Math.cos(Math.PI*clamp(x,0,1))
     if(t<2.9){}
     else if(t<5.3)step('objects',t<3.7?5:t<4.5?10:8)
     else if(t<7.6){step('depth',8);sweep(1-smooth((t-5.3)/1.94))}
     else if(t<10.5)step('cloud',7)
     else if(t<13.2){step('build',7);sweep(smooth((t-10.92)/1.95))}
     else{step('match',7);sweep(.5-.44*Math.cos(Math.PI*clamp((t-13.2)/1.76,0,1.5)))}
     if(t<16)tick=requestAnimationFrame(draw)
     else{tour(false);sweep(.5)}
   }
   tick=requestAnimationFrame(draw);return ()=>cancelAnimationFrame(tick)
 },[demo,p.modal])
 useEffect(()=>{
   const rail=thumbs.current,el=rail?.querySelector<HTMLElement>('.current')
   if(rail&&el)rail.scrollTo({left:el.offsetLeft-rail.offsetLeft+(el.offsetWidth-rail.clientWidth)/2,behavior:'smooth'})
 },[index])
 useEffect(()=>{if(p.modal)player.current?.pause()},[p.modal])
 const change=(x:number)=>{tour(false);sweep(x)}
 const story={
  clip:['The original take','709 frames · 23.76 s','Play the full walk from the passage to the window. The boxes follow hand-labelled objects using optical flow. They disappear where tracking breaks.'],
  objects:notes?['Room notes','Manual annotations','Choose an item below or tap its box. Furniture opens in Studio. Fixed details open the aligned view when a pose is available.']:['What the AI found','24 detections · 12 stills','YOLOX and DETR ran locally on 17 stills. Scores are model outputs after review. Choose an item to see the corresponding assembly or camera view.'],
  depth:['Near and far','Depth Anything V2','Drag across the image to see relative depth. Light areas are nearer. Colors are normalized separately for each frame and carry no metric scale.'],
  cloud:['The camera path','1,990 points · 60 poses','Drag to orbit the 3D features matched across views. Gold outlines mark camera positions. The grey box estimates the main room. Smooth surfaces leave gaps.'],
  build:['From lines to life','Procedural 3D model','Drag the divider to reveal surfaces. The model follows measured image landmarks and the sparse cloud. Materials and hidden faces are interpreted. The reveal is illustrative.'],
  match:[matchId==='original'?'Check the fit':'Same angle, new room','Footage and model','Choose a design and drag the divider. Play follows the estimated camera until the next tracking gap. Edges can drift due to lens distortion and simplified geometry.']
 }[mode]
 const stamp=times[selected]
 return <section className="scan-main">
   <div className="scan-title"><h1>Room scan</h1><button className={'secondary run-scan '+(demo?'running':'')} onClick={guide} style={{'--played':guided*100+'%'} as CSSProperties}>{demo?<Pause size={16}/>:<Play size={14} fill="currentColor"/>}{demo?'Stop sequence':'Play sequence'}</button></div>
   <div className="scan-grid">
   <div className="scan-media">
     <div className="scan-tabs">{phases.map(({key,name,icon:Icon})=><button key={key} aria-pressed={mode===key} onClick={()=>switchTo(key)}><Icon size={17}/><span>{name}</span></button>)}</div>
     <div className={'scan-frame '+mode}>
      <video ref={player} className={isClip?'':'invisible'} muted playsInline poster={still(110)} src={asset('scan/source.mp4')} preload="auto" onLoadedMetadata={()=>setFrame(firstFrame)} onPlay={()=>play(true)} onPause={()=>play(false)} onEnded={()=>frame(times.length-1)} onClick={toggle} aria-label="Original video"/>
      {scan3&&<Stage stage={stage} control={control} loaded={loaded}/>}
      {isObject&&<img key={anchor.id} src={still(anchor.id)} alt={anchor.title} className="captured scan-in"/>}
      {isDepth&&<img key={anchor.id} src={still(anchor.id,'d')} alt={'Relative depth for '+anchor.title} className="captured"/>}
      {(isClip||isObject)&&boxes.length>0&&<Boxes rows={boxes} mark={isObject?marked:-1} onOpen={isObject?openTag:undefined} hover={isObject?setHighlight:undefined}/>}
      {demo&&(isClip||isObject)&&<div className="sweep-scan"/>}
      {isObject&&!notes&&reviewed.length===0&&<div className="empty-hits">No reviewed detections in this frame</div>}
      {isCloud&&<div className="orbit-tip"><Orbit size={16}/>Drag to orbit</div>}
      {(isBuild||isDepth||isMatch)&&<Reveal title={isBuild?'Reveal materials':isDepth?'Reveal depth':'Compare with captured view'} value={amount} change={change} left={isBuild?'Textured':'Footage'} right={isBuild?'Wireframe':isDepth?'Relative depth':matchId==='original'?'3D model':looks[matchId].short}>
       {matching?<canvas ref={plate} width={1280} height={720} aria-label="Synchronized source frame"/>:!isBuild&&<img alt={anchor.title} src={still(anchor.id)}/>}
      </Reveal>}
     </div>
     {isClip?<div className="play-row">
       <IconButton title={run?'Pause footage':'Play footage'} onClick={toggle}>{run?<Pause/>:<Play fill="currentColor"/>}</IconButton>
       <IconButton title="From beginning" className="return-start" onClick={()=>{tour(false);setFrame(0)}}><SkipBack/></IconButton>
       <span>{clock(stamp)}</span>
       <input type="range" aria-label="Scrub footage" min={0} max={times.length-1} step="1" value={at} onChange={e=>{pause();setFrame(+e.target.value)}}/>
       <span>{clock(duration)}</span>
       <IconButton title="Tracked labels" toggle active={tags} onClick={()=>track(!tags)}>{tags?<Eye/>:<EyeOff/>}</IconButton>
     </div>:isMatch?<div className="play-row pose-play">
       <IconButton title={run?'Pause tracked view':'Play tracked view'} disabled={!loaded||last<=first} onClick={toggleTrack}>{run?<Pause/>:<Play fill="currentColor"/>}</IconButton>
       <span>F{nr(selected)}</span>
       <input aria-label="Scrub tracked camera" type="range" min={first} max={last} value={selected} onChange={e=>seekTrack(+e.target.value)}/>
       <span>{clock(times[selected])}</span>
       <span className="camera-key">{pose?.fit} · {pose?.verticalFovDeg.toFixed(1)}° VFOV</span>
       <IconButton title="Return to keyframe" onClick={()=>switchTo('match',index)}><RotateCcw/></IconButton>
     </div>:isObject?<div className="play-row evidence-switch">
       <div className="segment">
         <button className={!notes?'active':''} aria-pressed={!notes} onClick={()=>{pause();manual(false);setHighlight(-1)}}>AI detections</button>
         <button className={notes?'active':''} aria-pressed={notes} onClick={()=>{pause();manual(true);setHighlight(-1)}}>Room notes</button>
       </div>
       <span className="camera-key">F{nr(anchor.id)} · {clock(anchor.time)}</span>
     </div>:<div className="play-row">
       {isDepth?<><span>Far</span><div className="depth-scale"/><span>Near</span></>:isBuild?<><IconButton title="Orbit from start" onClick={()=>reset(x=>x+1)}><RefreshCcw/></IconButton><span>Illustrative reveal</span><button onClick={()=>change(amount<.5?1:0)}>{amount<.5?'All materials':'All lines'} <ArrowRight size={15}/></button></>:isCloud?<><IconButton title="Reset point cloud" onClick={()=>reset(x=>x+1)}><RefreshCcw/></IconButton><span>Sparse features</span><span className="camera-key"><Camera size={15}/>Camera poses</span></>:<><span>F{nr(anchor.id)} · {clock(anchor.time)}</span><span className="camera-key">{isMatch?pose?.fit+' · '+pose?.verticalFovDeg.toFixed(1)+'° VFOV':reviewed.length+' reviewed'}</span></>}
     </div>}
     <div className="capture-controls"><div className="eyebrow">Keyframes <span>{nr(index+1).slice(1)} / 17</span></div><div><IconButton title="Previous frame" onClick={()=>nudge(-1)}><ChevronLeft/></IconButton><IconButton title="Next frame" onClick={()=>nudge(1)}><ChevronRight/></IconButton></div></div>
     <div className="film-rail" ref={thumbs}>{anchors.map((a,i)=><button key={a.id} className={i===index?'current':''} title={a.title+(isMatch&&!poses[a.id]?' · No reliable pose':'')} disabled={isMatch&&!poses[a.id]} onClick={()=>switchTo(isBuild||isCloud?'clip':mode,i)}><img src={still(a.id,isDepth?'d':'f')} alt={a.title}/><span>{clock(a.time)}</span>{isObject&&(notes||hits[a.id]?.length>0)&&<b>{notes?a.boxes.length+Number(a.id===524):hits[a.id].length}</b>}</button>)}</div>
    </div>
    <aside className="scan-copy">
      <div className="eyebrow"><span>0{phase+1} / 06</span> {story[1]}</div>
      <h2>{story[0]}</h2>
      <p>{story[2]}</p>
      {isMatch&&<div className="align-choices">
        <label htmlFor="matchVariant">Design at this angle</label>
        <select id="matchVariant" value={matchId} onChange={e=>{pause();compare(e.target.value as Id)}}>
          {ids.map(id=><option key={id} value={id}>{looks[id].title}</option>)}
        </select>
        <small>Preset view · continuous track F{nr(first)}–{nr(last)}</small>
      </div>}
      {isCloud||isBuild?<div className="frame-note"><h3>{isCloud?'Track coverage':'Estimated shell'}</h3><p>{isCloud?'496 of 709 frames have usable pose estimates, including 436 tracked from the sparse solution. Fast turns and bare walls account for most of the gaps.':'About 2.80 × 3.34 m, plus a 1.10 m wide approach. The window recess sits above floor level. The entrance behind the camera remains open.'}</p></div>:<div className="frame-note">
        <div className="eyebrow"><span>F{nr(anchor.id)}</span> {matching?'Reference keyframe':isClip&&anchor.id!==at?'Nearest keyframe':'Observation'}</div>
        <h3>{anchor.title}</h3><p>{anchor.note}</p>
        {isObject&&<ul className="observed-list">{list.map(({label,model,score},i)=>{
          const k=target(i),which=labelTo(i)
          const name=k?size(which,k).name:poses[anchor.id]?'Alignment':'Footage'
          const tip=k?'Show '+name+' in '+looks[which].short:'View '+label+' in '+name
          return <li key={i}><button onClick={()=>openTag(i)} title={tip} aria-label={label+' · '+tip} className={marked===i?'highlight':''}
             onPointerEnter={()=>setHighlight(i)} onPointerLeave={()=>setHighlight(-1)} onFocus={()=>setHighlight(i)} onBlur={()=>setHighlight(-1)}>
            <span>{label}</span><small>{notes?name:model.toUpperCase()+' · '+Math.round(score*100)+'%'}</small>
            {k?<ArrowUpRight size={14}/>:<ScanEye size={14}/>}
          </button></li>
        })}</ul>}
      </div>}
      <div className="scan-actions">
       <button className="primary" onClick={()=>phase===5?openOriginal():switchTo(phases[phase+1].key)}>{phase===5?matchId==='original'?'Explore original':'Explore '+looks[matchId].short:'Next · '+phases[phase+1].name}{phase===5?<ArrowUpRight size={17}/>:<ArrowRight size={17}/>}</button>
       <button onClick={()=>p.open('help')}><Info size={15}/>How it was built</button>
      </div>
    </aside>
   </div>
 </section>
}
export function Scan({p}:{p:Project}){
 const [study,set]=useState<Survey>(),[err,error]=useState(false)
 useEffect(()=>{
   Promise.all([json<Clip>('scan/capture.json'),json<{boxes:Record<string,Hit[]>}>('scan/reviewed.json'),json<{cameras:SurveyCam[]}>('scan/trajectory.json')]).then(([clip,v,t])=>set({clip,hits:v.boxes,poses:Object.fromEntries(t.cameras.map(q=>[q.frame,q]))})).catch(()=>error(true))
 },[])
 return study?<Evidence p={p} study={study}/>:<div className="loading">{err?'Could not open the scan files. Please check your local package.':'Reading measurements'}</div>
}
