/** The standalone build stores its media in-page. The regular build serves the same files locally. */
declare global{ interface Window{__ROOMSHIFT__?:Record<string,string>} }
const cache=new Map<string,string>()
export function asset(key:string){
 if(cache.has(key))return cache.get(key)!
 if(!window.__ROOMSHIFT__?.[key])return (import.meta.env.DEV?import.meta.env.BASE_URL:'./')+key
 const encoded=window.__ROOMSHIFT__[key]
 const split=encoded.indexOf(',')
 const bytes=encoded.slice(split+1)
 let arr:Uint8Array<ArrayBuffer>
 const fast=Uint8Array as typeof Uint8Array & {fromBase64?:(data:string)=>Uint8Array<ArrayBuffer>}
 if(fast.fromBase64)arr=fast.fromBase64(bytes)
 else{
   const str=atob(bytes);arr=new Uint8Array(str.length)
   for(let i=0;i<str.length;i++)arr[i]=str.charCodeAt(i)
 }
 const href=URL.createObjectURL(new Blob([arr],{type:encoded.slice(0,split)}))
 cache.set(key,href)
 delete window.__ROOMSHIFT__[key]
 return href
}
export function json<T>(key:string):Promise<T>{return fetch(asset(key)).then(p=>{if(!p.ok)throw Error('Missing local asset '+key);return p.json()})}
export function download(href:string,name:string){
 const a=document.createElement('a');a.download=name;a.href=href;document.body.append(a);a.click();a.remove()
}
export function saveFile(data:BlobPart,name:string,type:string){
 const href=URL.createObjectURL(new Blob([data],{type}));download(href,name);setTimeout(()=>URL.revokeObjectURL(href),6000)
}
export const cover=(id:string,view='cover')=>asset('gallery/'+id+'-'+(id!=='original'&&view==='cover'?'layout-cover':view)+'.webp')
export const still=(id:number,prefix='f')=>asset('scan/'+prefix+String(id).padStart(3,'0')+'.jpg')

/** Standalone builds may be produced before the film or second lighting pass. */
export const filmReady=!!window.__ROOMSHIFT__&&'film.mp4' in window.__ROOMSHIFT__
export const lightReady=!window.__ROOMSHIFT__?import.meta.env.VITE_ALT_LIGHTS==='1':['original','reset','minimal','japandi','future','academia','student'].every(id=>['wide','bed','work','pano'].every(view=>'gallery/'+id+'-'+view+'-alt.webp' in window.__ROOMSHIFT__!))
