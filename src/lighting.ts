import {defaults,type Id} from './designs'
import {cover,lightReady} from './assets'

/** Cycles captures. Every comparison uses the selected design's time on both sides. */
export type LightPreview={night:boolean,setNight:(night:boolean)=>void}
export function viewUrl(id:Id,view:string,night:boolean,film=false){
 if(!film&&id!=='original')return cover(id,'layout-'+view)
 return cover(id,view+(!lightReady||defaults(id).night===night?'':'-alt'))
}
