import type {Key} from './designs'
// Labels in the synthetic fixture correspond to the model assembly IDs.
export const references:Partial<Record<Key,{frame:number,label:string}>>={
 bed:{frame:12,label:'Bed'},cabinet:{frame:12,label:'Side cabinet'},wardrobe:{frame:12,label:'Wardrobe'},
 chair:{frame:12,label:'Chair'},desk:{frame:12,label:'Desk'},fridge:{frame:12,label:'Fridge'},bin:{frame:12,label:'Bin'}
}
export function linkedPiece(label:string,_frame:number,_x:number):Key|undefined{
 return (Object.keys(references) as Key[]).find(key=>references[key]?.label===label)
}
