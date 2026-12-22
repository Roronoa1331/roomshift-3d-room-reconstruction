import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {useLayoutEffect,useRef,type MutableRefObject,useEffect,Component,type ReactNode} from 'react'
import {Engine,type StageState} from './engine'
import {size,R,type Key} from './designs'
import {cover} from './assets'
const qualityLimit=new URLSearchParams(location.search).has('highres')?2.5:matchMedia('(pointer:coarse)').matches?1.45:1.75
type Ref=MutableRefObject<Engine|null>
function Driver({stage,control}:{stage:StageState,control:Ref}){
 const gl=useThree(s=>s.gl)
 const latest=useRef(stage);latest.current=stage
 useLayoutEffect(()=>{
   const instance=new Engine(gl,latest.current);control.current=instance
   instance.labels=Array.from(instance.canvas.closest('.stage')?.querySelectorAll<HTMLElement>('.dimension')||[])
   return ()=>{instance.dispose();control.current=null}
 },[gl,control])
 useLayoutEffect(()=>{
   const engine=control.current
   if(!engine)return
   engine.update(stage)
   const root=engine.canvas.closest('.stage')
   engine.labels=Array.from(root?.querySelectorAll<HTMLElement>('.dimension')||[])
   engine.pins=Array.from(root?.querySelectorAll<HTMLElement>('[data-pin]')||[])
 },[stage])
 useFrame(()=>control.current?.frame(performance.now()/1000),1)
 return null
}
class Boundary extends Component<{children:ReactNode,error:ReactNode},{error:boolean}>{
 state={error:false}
 static getDerivedStateFromError(){return {error:true}}
 render(){return this.state.error?this.props.error:this.props.children}
}
export function Stage({stage,control,loaded}:{stage:StageState,control:Ref,loaded:boolean}){
 const item=stage.selected&&stage.data[stage.selected]
 const dim=stage.selected&&size(stage.id,stage.selected)
 const fallback=<div className="no-webgl"><img src={cover(stage.id,'wide')} alt="Rendered room"/><span>Enable WebGL 2 for live controls. Plans and shopping still work.</span></div>
 return <div className={'stage '+(loaded?'is-ready':'')} data-testid="stage">
    <Boundary error={fallback}>
    <Canvas gl={{antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false,stencil:false}} dpr={[1.28,qualityLimit]} fallback={fallback}>
      <Driver stage={stage} control={control}/>
    </Canvas>
    </Boundary>
    {!loaded&&<div className="loading"><div className="spin"/>Building scene</div>}
    {stage.explode&&!stage.measure&&<div className="item-pins">
       {(['bed','desk','chair','fridge','wardrobe','cabinet'] as Key[]).map(k=><button key={k} data-pin={k} hidden aria-label={'Inspect '+size(stage.id,k).name} aria-pressed={stage.selected===k} onClick={()=>stage.onSelect(stage.selected===k?null:k)}>
        <b/><i/><span>{({bed:'Bed',desk:'Desk',chair:'Chair',cabinet:'Bedside',wardrobe:'Wardrobe',fridge:'Fridge'} as Partial<Record<Key,string>>)[k]}</span>
       </button>)}
    </div>}
    {stage.measure&&<div className="measure-layer">
       {item&&dim?<span className="dimension" data-p={[item.x,dim.h+.1,item.z].join(',')}>≈ {dim.w.toFixed(2)} × {dim.d.toFixed(2)} × {dim.h.toFixed(2)} m</span>:
       <><span className="dimension" data-p={[R.w/2,R.h+.09,0].join(',')} data-a={[0,R.h+.09,0].join(',')} data-b={[R.w,R.h+.09,0].join(',')}>≈ {R.w.toFixed(2)} m</span>
       <span className="dimension" data-p={[-.06,R.h/2,0].join(',')} data-a="-.06,0,0" data-b={[-.06,R.h,0].join(',')}>≈ {R.h.toFixed(2)} m</span>
       <span className="dimension" data-p={[-.095,.037,R.d/2].join(',')} data-a="-.095,.037,0" data-b={[-.095,.037,R.d].join(',')}>≈ {R.d.toFixed(2)} m</span>
       <span className="dimension" data-p="2.25,.02,4.94" data-a="1.7,.02,4.94" data-b="2.8,.02,4.94">≈ 1.10 m</span>
       {[0,1,2,3].map(i=><i key={i} className="dim-path"/>)}</>}
       <small>Estimated dimensions · metres</small>
    </div>}
 </div>
}
