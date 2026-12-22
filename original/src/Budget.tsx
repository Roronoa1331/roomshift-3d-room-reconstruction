import {useState,useMemo,useEffect} from 'react'
import {ArrowUpRight,ShoppingBag,SlidersHorizontal,ArrowRight,Check,CircleHelp,ExternalLink,Download,RotateCcw,Wallet,WalletCards,ChevronUp,ChevronDown,ListFilter,Sliders,CheckCheck,Eye,Lightbulb,ArrowLeft} from 'lucide-react'
import {mapIds,read,write,type Project} from './project'
import {ids,looks,price,clamp,type Id} from './designs'
import {StylePicker,IconButton} from './common'
import {Range} from './Studio'
import {cover,saveFile} from './assets'
import {shopping,total,links,bestWithin} from './shopping'
import {Pencil,Undo2,X} from 'lucide-react'
function yen(s:string){return Number(s.replace(/[^0-9]/g,''))||0}
function safe(line:string){return '"'+line.replaceAll('"','""')+'"'}
export function Budget({p}:{p:Project}){
 const {id}=p,info=looks[id]
 const [quotes,replace]=useState(()=>read('quotes',mapIds(()=>({} as Record<number,number>))))
 const [editing,edit]=useState<number|null>(null)
 const [field,enter]=useState('')
 const hasPrice=(key:Id,k:number)=>Number.isFinite(quotes[key]?.[k])
 const withQuotes=(key:Id)=>shopping[key].map((t,k)=>hasPrice(key,k)?{...t,cost:quotes[key][k]}:t)
 const rows=withQuotes(id)
 const aggregate=(key:Id,essential=false)=>withQuotes(key).reduce((s,t)=>s+(essential&&!t.essential?0:Math.round(t.cost*100)),0)/100
 const quoted=rows.some((_,k)=>hasPrice(id,k))
 function quote(k:number,value:number|null){
   const next={...quotes,[id]:{...quotes[id]}}
   if(value==null)delete next[id][k]
   else next[id][k]=Math.round(value*100)/100
   replace(next);edit(null)
   if(!write('quotes',next))p.notify('Price saved for this session only')
 }
 const [budget,setLimit]=useState<number>(()=>read('limit',1200))
 const [chosen,set]=useState(()=>read('basket',mapIds(id=>shopping[id].map((_,k)=>k))))
 const [category,filter]=useState<'all'|'essential'|'optional'>('all')
 const basket=chosen[id]||[],sum=rows.reduce((s,t,k)=>s+(basket.includes(k)?Math.round(t.cost*100):0),0)/100
 const gap=budget-sum,num=rows.filter((_,i)=>basket.includes(i)).length
 const picks=(v:number[])=>{const updated={...chosen,[id]:v};set(updated);write('basket',updated)}
 const limit=(n:number)=>{n=clamp(n,0,50000);setLimit(n);write('limit',n)}
 const toggle=(k:number)=>picks(basket.includes(k)?basket.filter(i=>i!==k):[...basket,k])
 useEffect(()=>{filter('all');edit(null)},[id])
 const essentials=rows.map((v,i)=>v.essential?i:-1).filter(i=>i>=0)
 function download(){
   const csv=[['Roomshift layout','Item','Chinese search','Priority','Planned CNY','Original allowance CNY','Price source','Taobao search','JD search','Check before buying'],...rows.flatMap((t,i)=>basket.includes(i)?[[info.title,t.name,t.query,t.essential?'Essential':'Optional',String(t.cost),String(shopping[id][i].cost),hasPrice(id,i)?'User entry':'Allowance',links(t.query).Taobao,links(t.query).JD,t.check||'']]:[]),[info.title,'Total estimate','','',String(sum),'','','','','Planning allowances and user entries only. No seller or price verified.']]
   saveFile('\uFEFF'+csv.map(row=>row.map(safe).join(',')).join('\r\n'),'ROOMSHIFT-'+id+'-shopping.csv','text/csv;charset=utf-8')
 }
 return <article className="budget-main">
  <section className="budget-head">
   <div><div className="eyebrow">Shopping planner</div><h1>Make it yours.</h1></div><StylePicker p={p} compact/>
  </section>
  <div className="budget-grid">
    <aside className="money-panel surface">
      <div className="buy-img"><img alt={info.title} src={cover(id,'wide')}/><button onClick={()=>p.open('gallery')}>View renders <ArrowUpRight size={15}/></button></div>
      <div className="buy-inner">
       <div className="row"><span>Selected estimate</span><span className="index">CNY</span></div>
       <div className="row checkout"><strong>{price(sum)}</strong><span className={gap<0?'over':''}>{price(Math.abs(gap))} {gap<0?'over':'left'}</span></div>
       <div className={'utilization '+(gap<0?'over':'')}><i style={{width:(sum===0?0:Math.min(sum/Math.max(budget,1),1)*100)+'%'}}/></div>
       <div className="row budget-field"><label htmlFor="limit">Your budget</label><div><i>¥</i><input id="limit" type="number" min="0" max="50000" inputMode="numeric" value={budget===0?'':budget} placeholder="0" onChange={e=>limit(yen(e.target.value))}/></div></div>
       <Range min={0} max={Math.max(2500,budget)} step={10} v={budget} label="Budget limit" change={limit}/>
       {!!rows.length&&<button className="fit" onClick={()=>{picks(bestWithin(id,budget,rows));p.notify('Prioritized essentials within '+price(budget))}}><SlidersHorizontal size={16}/>Fit my budget</button>}
       <div className="money-line"><span>Essentials</span><b>{price(aggregate(id,true))}</b></div>
       <div className="money-line"><span>All purchases</span><b>{price(aggregate(id))}</b></div>
       {quoted&&<div className="money-line my-quotes"><span>Original allowance</span><b>{price(total(id))}</b></div>}
       <button className="primary" onClick={download}><Download size={15}/>Download list {num>0&&'('+num+')'}</button>
       <small className="note">These are allowances. Select a price to enter your own quote. Delivery, installation and wall treatments are excluded. Retail links open search results.</small>
      </div>
    </aside>
    <section className="shop-list">
     {rows.length>0?<>
       <div className="list-title"><h2>{info.title}</h2><button className="plain-link" onClick={()=>picks(rows.map((_,k)=>k))}><RotateCcw size={13}/>Select all</button></div>
       <p>{info.buy}</p>
       <div className="shop-nav">
         <div className="segment">
           <button onClick={()=>filter('all')} className={category==='all'?'active':''}>All {rows.length}</button>
           <button onClick={()=>filter('essential')} className={category==='essential'?'active':''}>Essential</button>
           <button onClick={()=>filter('optional')} className={category==='optional'?'active':''}>Optional</button>
         </div>
         <button className="plain-link" onClick={()=>picks(essentials)}>Pick essentials</button>
       </div>
       <div className="shop-lines">
       {rows.map((t,k)=>{
        if(category!=='all'&&t.essential!==(category==='essential'))return null
        const yes=basket.includes(k),url=links(t.query)
        return <div className={'purchase '+(yes?'checked':'')} key={t.name}>
          <button className="purchase-check" role="checkbox" aria-checked={yes} onClick={()=>toggle(k)}>
            <i>{yes&&<Check size={13}/>}</i>
            <span>{t.name}<small><span>{t.essential?'Essential':'Optional'}</span> <b lang="zh-Hans">{t.query}</b></small></span>
          </button>
          <button type="button" className={'shop-cost '+(hasPrice(id,k)?'quoted':'')} onClick={()=>{enter(String(t.cost));edit(editing===k?null:k)}} aria-expanded={editing===k} aria-label={'Edit price for '+t.name} title={'Enter a quote for '+t.name}>{price(t.cost)} <Pencil size={12}/></button>
          <div className="shop-links">
            <a title={t.query} target="_blank" rel="noopener noreferrer" href={url.Taobao}>Taobao <ArrowUpRight size={13}/></a>
            <a title={t.query} target="_blank" rel="noopener noreferrer" href={url.JD}>JD <ArrowUpRight size={13}/></a>
          </div>
          {t.check&&<div className="item-check">{t.check}</div>}
          {editing===k&&<form className="price-edit" onSubmit={e=>{e.preventDefault();if(field.trim()&&Number.isFinite(+field)&&+field>=0&&+field<=50000)quote(k,+field)}}>
            <label><span>Your quote · CNY<small>Allowance {price(shopping[id][k].cost)}</small></span>
            <input autoFocus aria-label="Your price" required type="number" inputMode="decimal" value={field} min="0" step=".01" max="50000" onFocus={e=>e.currentTarget.select()} onChange={e=>enter(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')edit(null)}}/></label>
            <button type="submit"><Check size={15}/>Apply</button>
            {hasPrice(id,k)&&<button type="button" onClick={()=>quote(k,null)}><Undo2 size={14}/>Restore</button>}
            <IconButton title="Cancel price edit" onClick={()=>edit(null)}><X/></IconButton>
          </form>}
        </div>
       })}
       </div>
       <div className="budget-foot"><span>{num} of {rows.length} selected</span><span>{price(sum)}</span></div>
      </>:<div className="free-plan">
        <h2>{id==='original'?'Start with what you own.':'A reset for ¥0.'}</h2>
        <p>{info.summary}</p>
        {['Clear surfaces','Reposition','Before spending'].map((name,k)=><div className="action-step" key={name}><span>0{k+1}</span><div><h3>{name}</h3><p>{[info.remove,info.move,info.buy][k]}</p></div></div>)}
        <button className="primary" onClick={()=>{p.setDesign('reset');p.go('studio')}}>Explore the zero-cost layout <ArrowUpRight size={16}/></button>
      </div>}
      <div className="cost-comparison">
        <div className="row"><h3>Compare full budgets</h3><span className="index">CNY</span></div>
        {ids.slice(1).map(i=><button key={i} className={i===id?'active':''} onClick={()=>{p.setDesign(i);window.scrollTo({top:0,behavior:'smooth'})}}><span>{looks[i].short}</span><i><b style={{width:aggregate(i)/Math.max(1,...ids.map(key=>aggregate(key)))*100+'%'}}/></i><em>{price(aggregate(i))}</em></button>)}
      </div>
     </section>
   </div>
 </article>
}
