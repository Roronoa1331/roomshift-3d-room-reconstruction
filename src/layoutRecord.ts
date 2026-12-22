import type {Stored} from './project'
import {R, ids, keys, layout, woods, type Id, type Layout, type Wood} from './designs'

function object(value: unknown): Record<string,unknown> {
 if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid layout record')
 return value as Record<string,unknown>
}
function bounded(value: unknown, min: number, max: number): number {
 if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw Error('Invalid layout value')
 return value
}

export function parseLayout(value: unknown): Stored {
 const {id,name,stamp,edit}=object(value)
 if (!ids.includes(id as Id)) throw Error('Unknown design')
 const design=id as Id
 const {data,settings}=object(edit)
 const raw=object(data)
 const shapes=layout(design)
 const positions:Layout={}
 for (const key of keys) {
   if (!shapes[key]) continue
   const {x,z,a}=object(raw[key])
   positions[key]={x:bounded(x,0,R.w),z:bounded(z,0,R.l),a:bounded(a,-360,360)}
 }
 const {wall,wood,temp,power,decor,night}=object(settings)
 if (typeof wall !== 'string' || !/^#[0-9a-f]{6}$/i.test(wall) ||
     typeof wood !== 'string' || !Object.hasOwn(woods,wood) ||
     typeof decor !== 'boolean' || typeof night !== 'boolean') throw Error('Invalid finish')
 return {
   id:design,
   name:typeof name==='string' && name.trim()?name.trim().slice(0,46):'Imported design',
   stamp:typeof stamp==='number' && Number.isFinite(stamp)?stamp:Date.now(),
   edit:{data:positions,settings:{wall,wood:wood as Wood,temp:bounded(temp,2200,6500),power:bounded(power,5,175),decor,night}}
 }
}
