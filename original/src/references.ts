/** Human-reviewed links from video labels to modeled assemblies. */
import type {Key} from './designs'
export type Reference={frame:number,label:string}
export const references:Partial<Record<Key,Reference>>={
 bed:{frame:225,label:'Bed'},cabinet:{frame:225,label:'Side cabinet'},wardrobe:{frame:344,label:'Wardrobe'},
 chair:{frame:360,label:'Chair'},desk:{frame:465,label:'Monitor'},fridge:{frame:524,label:'Fridge'},
 bin:{frame:524,label:'Bin'},shoes:{frame:70,label:'Footwear'},scale:{frame:524,label:'Floor pad?'}
}
const groups:Record<string,Key>={
 'Wardrobe':'wardrobe','Suitcase':'wardrobe','Bed':'bed','Pillow':'bed','Bedding':'bed','Side cabinet':'cabinet','Flask':'cabinet',
 'Chair':'chair','Desk':'desk','Hutch':'desk','Monitor':'desk','Mouse':'desk','Keyboard':'desk','Instrument':'desk','Tray':'desk',
 'Laptop':'desk','Headset':'desk','Cup':'desk','Pouch':'desk','Fridge':'fridge','Magnets':'fridge','Footwear':'shoes','Bin':'bin','Floor pad?':'scale'
}
export function linkedPiece(label:string,frame:number,x:number):Key|undefined{
  if(label==='Bottle'){
    if(frame===489||frame===524&&x>700)return 'fridge'
    // The green floor bottle has a separate location. Do not attribute it to the refrigerator.
    return undefined
  }
  return groups[label]
}
