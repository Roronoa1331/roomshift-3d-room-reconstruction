import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ids, keys, layout, defaults, area, R} from '../src/designs'
import {check, measure, problems, findParking} from '../src/spatial'
import {arranged, ideaKeys} from '../src/arrangements'
import {suggest, concern, trialRect, constraints, cm} from '../src/fit'
import {portrait} from '../src/framing'
import {gap, distance, boundaries, snapPoint} from '../src/tapeGeometry'
import {parseLayout} from '../src/layoutRecord'
import {references, linkedPiece} from '../src/references'

for(const id of ids){
 for(const data of [layout(id),arranged(id)]){
   const stats=measure(id,data)
   assert.deepEqual(problems(id,data),[],id)
   assert(stats.path.length>0&&stats.width>.2,id)
   assert(Math.abs(stats.free+stats.used-area)<1e-6)
   assert(check(id,data,'bed',data.desk!))
   assert(check(id,data,'chair',{x:.5,z:R.d+.2,a:90}))
   const parking=findParking(id,data)
   if(parking)assert.equal(check(id,data,'chair',parking),null)
   const proposal=suggest(id,data,.28,.22,stats)
   assert(proposal&&!concern(trialRect(proposal.trial),constraints(id,data)),id)
   assert(Math.abs(proposal.stats.free-stats.free+.28*.22)<1e-6)
   assert(!suggest(id,data,R.w,R.d,stats))
   assert(concern(trialRect({...data.bed!,w:.17,d:.12}),constraints(id,data))?.hard)
   const restored=parseLayout({id,edit:{data,settings:defaults(id)}})
   assert.deepEqual(restored.edit.data,data)
   for(const key of keys){
     if(!data[key])continue
     for(const aspect of [.48,.83,1,1.32,1.78,2.6]){
       const camera=portrait(id,key,data,aspect)
       assert(camera.fov>=40&&camera.fov<=80)
       assert(camera.pos.distanceTo(camera.aim)>.75&&camera.pos.y>0)
       assert(Number.isFinite(camera.visible))
     }
   }
   const edges=boundaries(id,data)
   const read=(name:'entry'|'sill')=>{const v=gap(id,data,name);return cm(distance(v.a,v.b))}
   assert.equal(read('entry'),cm(R.w-R.p))
   assert.equal(read('sill'),cm(R.recess))
   assert.equal(snapPoint({x:.79,z:.009},edges).z,0)
   assert.equal(snapPoint({x:.20,z:R.d+.06},edges).z,R.d)
 }
}
assert(ideaKeys.length>5)
assert.throws(()=>parseLayout({id:'missing'}),/Unknown design/)
assert.throws(()=>parseLayout({id:'original',edit:{data:{},settings:defaults('original')}}))
const capture=JSON.parse(readFileSync('public/scan/capture.json','utf8'))
const trajectory=JSON.parse(readFileSync('public/scan/trajectory.json','utf8'))
assert.equal(capture.times.length,trajectory.cameras.length)
for(const [key,ref] of Object.entries(references)){
 const anchor=capture.anchors.find((frame:{id:number})=>frame.id===ref.frame)
 assert(anchor.boxes.some((box:[string])=>box[0]===ref.label))
 assert.equal(linkedPiece(ref.label,ref.frame,0),key)
}
console.log('Passed layout, collision, route, footprint, camera, tape, save and synthetic fixture checks')
