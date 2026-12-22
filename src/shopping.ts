import type {Id} from './designs'
export type Item={name:string,query:string,cost:number,essential:boolean,check?:string}
function e(name:string,query:string,cost:number,check?:string):Item{return {name,query,cost,essential:true,check}}
function o(name:string,query:string,cost:number,check?:string):Item{return {name,query,cost,essential:false,check}}
const ties=e('Reusable cable ties','魔术贴 数据线 理线带',9)
const bins=o('Two under-bed organizers','床底收纳箱 带盖 低矮 20cm 两个',78,'Check for an open base, a side opening and space to pull out each 84 × 45 × 20 cm box. If closed, skip.')
const rack=e('Narrow three-tier shoe rack','宿舍 窄款 三层鞋架 50cm',45,'Check that 49 × 26 cm fits beyond the door swing.')
const film=(q:string,n:number)=>o('Removable furniture finish',q,n,'Only with permission and a successful removal test. The wall color is a virtual study and is excluded.')
const fabrics=(q:string,n:number)=>o('Cover set, cushion & throw',q,n,'Check mattress, duvet and headboard dimensions. Includes a removable fabric panel.')
const curtain=(q:string,n:number)=>o('Single curtain panel',q,n,'Measure the rail, drop and full fabric width. Keep clear of the heater.')
const seat=(q:string,n:number)=>o('Stretch chair cover',q,n,'Confirm the width across the shoulder wings and head-rest openings.')
const rug=(q:string,n:number)=>o('Low-pile bedside runner',q,n,'Keep edges clear of the chair. Test the floor grip before use.')
export const shopping:Record<Id,Item[]>={
 original:[],reset:[],
 minimal:[ties,e('Two hutch bins & writing mat','桌面 收纳盒 带盖 奶白 两个',48),e('Dimmable task strip','磁吸 书桌 台灯 无频闪 中性光',69),rack,bins,
   fabrics('纯色 米白 单人 床品套件 床旗 抱枕',189),curtain('米白 遮光 窗帘 单片 2.5米',109),
   seat('电竞椅套 米白 弹力',75),rug('浅灰 平织 床边毯 60x120',79),film('哑光 浅橡木 免胶 家具保护膜',119),
   o('Linen relief & tray','极简 米色 肌理画 轻质 桌面托盘',88),o('Frosted bedside light','小夜灯 玻璃 磨砂 充电',65),o('Mini plant & pot','迷你盆栽 桌面 陶盆',26)],
 japandi:[ties,e('Woven hutch basket & mat','藤编 收纳筐 桌面 托盘',49),e('Paper-shade lamp & desk lantern','日式 纸灯 小台灯 LED 暖光 两个',148),e('Under-shelf task light','书桌 夹灯 三色调光 护眼灯',69),rack,bins,
   fabrics('日式 纯棉 橄榄绿 单人床品 抱枕 针织毯',239),curtain('亚麻色 遮光 免打孔 单片 窗帘',135),
   seat('电竞椅 椅套 亚麻色 鼠尾草绿',79),rug('黄麻 风 平织 床边毯 60x150',99),film('可移除 木纹 橡木 贴膜 藤编贴',130),
   o('Hanging landscape & dowels','山水画 棉麻 挂布 免打孔 挂轴',89),o('Sill plant & ceramic vase','小盆景 陶瓷花盆 陶瓷花瓶 枝条',85)],
 future:[ties,e('Low stand for laptop','便携 笔记本 支架 低款 铝合金',79,'Check the space beneath the hutch shelf before ordering.'),e('Neutral task bar','显示器 挂灯 非对称 调光',139),e('Cable channel, bins & tray','桌下 理线槽 免打孔 桌面收纳托盘',55),rack,bins,
   fabrics('藏蓝 灰色 单人床品套件 科技风 靠垫',179),curtain('深蓝灰 遮光 单片 窗帘 2.5米',119),
   seat('电竞椅套 黑蓝 银灰 弹力',79),o('Flat desk mat','防滑 电脑椅 地垫 60x120',79),film('哑光 石墨灰 家具 保护膜 可移除',145),
   o('Diffused LED strips & clips','低压 USB 灯带 带扩散槽 调光 免打孔',165,'Allow for the bed rail and desk. Verify permitted devices and power limits.'),
   o('Geometric light panel set','六边形 拼接 灯板 桌面 背板',229,'Use a removable support or the existing hanging points only.'),o('Small desktop speaker','迷你 桌面音箱 有线',59),o('Compact bedside lamp','充电 台灯 线性 触摸小夜灯',75)],
 academia:[ties,e('Green banker-style LED lamp','复古 绿罩 银行家 LED 台灯',168),e('Bookends, desk mat & file box','黄铜色 书立 文件收纳盒',58),rack,bins,
   fabrics('深绿 酒红 天鹅绒 床品 四件套 单人 床旗',329),curtain('墨绿色 丝绒 遮光 窗帘 单片',175),
   seat('电竞椅套 棕色 仿皮 弹力',129),rug('复古 波斯 红色 走廊地毯 60x150',159),film('深胡桃木 免胶 家具 装饰膜 可移除',169),
   o('Three lightweight prints & frames','复古 风景 装饰画 金色 轻框 三联',179,'Use a single removable backing on the existing hanging points, subject to load limits.'),
   o('Pleated bedside lamp','复古 褶皱 黄铜色 小台灯 LED',129),o('Desk clock & still-life accents','复古 黄铜色 小闹钟 花瓶 仿真枝条 装饰书',98)],
 student:[ties,e('Clip-on study light','宿舍 台灯 夹子 USB 三色调光',39),e('Desk file & small tray','宿舍 文件架 桌面 收纳盘',16),{...rack,cost:29},
   {...bins,cost:49},o('Rust accent throw','砖红色 单人 小毛毯',39),rug('床边地垫 便宜 平织 60x120',35)]
}
export const total=(id:Id,essentialOnly=false)=>shopping[id].reduce((s,t)=>s+(essentialOnly&&!t.essential?0:t.cost),0)
export function links(query:string){
 return {Taobao:'https://s.taobao.com/search?q='+encodeURIComponent(query),JD:'https://search.jd.com/Search?keyword='+encodeURIComponent(query)+'&enc=utf-8'}
}
export function bestWithin(id:Id,budget:number,rows=shopping[id]){
 // 0/1 knapsack in fen. At most 15 lines. Essentials always outrank optional items.
 const limit=Math.max(0,Math.round(100*budget))
 let highest=-1,cheapest=Infinity,keep=0
 const costs=rows.map(t=>Math.max(0,Math.round(t.cost*100)))
 function visit(k:number,spent:number,value:number,bits:number){
    if(spent>limit)return
    if(k===rows.length){
      if(value>highest||value===highest&&spent<cheapest){
        highest=value;cheapest=spent;keep=bits
      }
      return
    }
    visit(k+1,spent+costs[k],value+(rows[k].essential?10000:100)+20-k,bits|(1<<k))
    visit(k+1,spent,value,bits)
 }
 visit(0,0,0,0)
 return rows.map((_,k)=>k).filter(k=>keep&(1<<k))
}
