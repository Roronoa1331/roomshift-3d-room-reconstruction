import {type Layout,type Id,looks,keys,area,fixed,size} from './designs'
import {type Stats} from './spatial'
import {type Fit} from './Trial'
import {cm} from './fit'
import {type TapeLine,distance} from './tapeGeometry'
import {saveFile} from './assets'
import {matching,ideas} from './arrangements'

/** Render a labelled, self-contained vector sheet that also works when opened offline. */
export function saveDrawing(svg:SVGSVGElement,id:Id,data:Layout,stats:Stats,fit:Fit,tape:TapeLine|null=null){
 const plan=svg.cloneNode(true) as SVGSVGElement
 for(const [key,val] of Object.entries({x:32,y:143,width:454,height:772}))plan.setAttribute(key,String(val))
 plan.querySelectorAll('[tabindex]').forEach(node=>node.removeAttribute('tabindex'))
 const paper=new XMLSerializer().serializeToString(plan)
 const ink='#f2eee3',muted='#b3b3ad',gold='#efc196',mint='#a3ddcd'
 const xml=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const mono='Consolas, Menlo, monospace'
 const text=(x:number,y:number,copy:string,n=14,color=ink,weight=400,anchor='start',ff='Arial, Helvetica, sans-serif')=>
   '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-family="'+ff+'" font-size="'+n+'" fill="'+color+'" font-weight="'+weight+'">'+xml(copy)+'</text>'
 const label=(x:number,y:number,copy:string,color=muted,anchor='start')=>text(x,y,copy,12,color,400,anchor,mono)
 const line=(x:number,y:number,x2=930)=>'<path d="M'+x+' '+y+' H'+x2+'" stroke="#484846" fill="none"/>'
 const trial=fit.test
 const title=looks[id].title,match=matching(id,data)
 const items=keys.filter(k=>data[k])
 let rows=''
 items.forEach((k,i)=>{
   const a=data[k]!,b=size(id,k),y=378+31*i
   rows+=text(521,y,b.name,14,ink,500)
   rows+=label(749,y,cm(b.w)+' × '+cm(b.d),ink,'end')
   rows+=label(864,y,cm(a.x)+' / '+cm(a.z),ink,'end')
   rows+=label(929,y,Math.round(((a.a%360)+360)%360)+'°',muted,'end')
 })
 const extra=tape?[
   text(521,748,tape.title+'  /  ≈ '+cm(distance(tape.a,tape.b))+' cm',18,gold,500),
   text(521,780,'A   '+tape.a.tag+'    X '+cm(tape.a.x)+' cm    Z '+cm(tape.a.z)+' cm',14,ink),
   text(521,809,'B   '+tape.b.tag+'    X '+cm(tape.b.x)+' cm    Z '+cm(tape.b.z)+' cm',14,ink),
   text(521,840,'Straight span, measured between two points in plan.',14,muted),
   text(521,864,'Coordinates start at the left and window walls.',14,muted),
   text(521,886,'Objects and doorways can interrupt the line.',14,muted)
 ]:trial?[
   text(521,748,'Trial footprint  /  '+cm(trial.w)+' × '+cm(trial.d)+' cm',18,fit.color,500),
   text(521,779,fit.message,15,fit.color),
   text(521,812,'Left offset '+cm(trial.x-trial.w/2)+' cm   ·   Window offset '+cm(trial.z-trial.d/2)+' cm',14),
   text(521,840,'Dashed amber marks show estimated access areas.',14,muted),
   text(521,864,'Height, door arcs and equipment clearances need',14,muted),
   text(521,886,'checking in the room. The box is a temporary study.',14,muted),
 ]:[
   text(521,748,'How to read this plan',19,ink,500),
   text(521,779,'Centres are measured from the left and window walls.',14,muted),
   text(521,805,'Positive angles turn counterclockwise on this sheet.',14,muted),
   text(521,831,'The path uses a 2.5 cm grid. Its circle marks the pinch',14,muted),
   text(521,852,'point. Coats, handles and door swings can narrow it.',14,muted),
   text(521,884,'Rugs are excluded from occupied floor area.',14,muted)
 ]
 const sheet=['<svg xmlns="http://www.w3.org/2000/svg" width="1960" height="2048" viewBox="0 0 980 1024" role="img" aria-label="Estimated room plan">',
  '<title>ROOMSHIFT / '+xml(title)+'</title>','<rect width="980" height="1024" fill="#191b1c"/>',
  label(50,53,'ROOMSHIFT    /    '+(tape?'DISTANCE STUDY':trial?'FOOTPRINT TRIAL':'FLOOR PLAN'),gold),
  text(50,102,title,36,ink,500),
  label(930,53,match?ideas[match].name.toUpperCase():'VIDEO-BASED STUDY',muted,'end'),label(930,92,'APPROXIMATE DIMENSIONS',gold,'end'),line(50,132),
  paper,
  label(521,182,'AREA'),label(660,182,'FREE FLOOR'),label(820,182,'ROUTE'),
  text(521,224,area.toFixed(1)+' m²',25,ink,500),
  text(660,224,trial&&fit.conflict?'—':fixed(stats.free)+' m²',25,ink,500),
  text(820,224,trial&&fit.conflict?'—':cm(stats.width)+' cm',25,stats.width>=.42?mint:gold,500),
  '<rect x="521" y="248" width="409" height="4" fill="#434443"/>',
  '<rect x="521" y="248" width="'+(4.09*stats.pct).toFixed(2)+'" height="4" fill="'+gold+'"/>',
  text(521,277,'Estimated floor occupied',14,muted),label(930,277,Math.round(stats.pct)+'%',ink,'end'),
  label(521,333,'ITEM'),label(749,333,'W × D  CM',muted,'end'),label(864,333,'X / Z  CM',muted,'end'),label(930,333,'TURN',muted,'end'),line(521,349),
  rows,line(521,703),...extra,line(50,931),text(50,969,'Estimated from one video. Measure in the room before ordering or moving large furniture.',15,ink),
  text(50,992,'The window recess is above floor level. The passage ends at the approximate filming limit.',13,muted),'</svg>'].join('\n')
 saveFile(sheet,'ROOMSHIFT-'+id+(tape?'-measured':trial?'-trial':'')+'-plan.svg','image/svg+xml;charset=utf-8')
}
