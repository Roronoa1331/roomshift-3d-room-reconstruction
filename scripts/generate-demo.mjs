import {execFileSync} from 'node:child_process'
import {mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'vite'
import {launch} from './browser.mjs'

execFileSync('ffmpeg',['-version'],{stdio:'ignore'})
const scratch=await mkdtemp(join(tmpdir(),'roomshift-fixture-'))
const server=await createServer({server:{port:0,host:'127.0.0.1',open:false}})
let browser
const output='public'
const save=(path,data)=>writeFile(join(output,path),typeof data==='string'?Buffer.from(data,'base64'):JSON.stringify(data)+'\n')
const frameId=n=>String(n).padStart(3,'0')
const ids=['original','reset','minimal','japandi','future','academia','student']
try {
 await mkdir(join(output,'gallery'),{recursive:true})
 await mkdir(join(output,'scan'),{recursive:true})
 await server.listen()
 const {port}=server.httpServer.address()
 browser=await launch(true)
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e))
 await page.goto('http://127.0.0.1:'+port+'/demo/render.html')
 await page.waitForFunction(()=>window.roomshiftDemo)
 const count=60
 const anchors=[],times=[],cameras=[],boxes=[]
 for(let frame=0;frame<count;frame++){
   const keyframe=frame%6===0
   const shot=await page.evaluate(([frame,count,keyframe])=>window.roomshiftDemo.scan(frame,count,keyframe),[frame,count,keyframe])
   await writeFile(join(scratch,frameId(frame)+'.jpg'),Buffer.from(shot.image,'base64'))
   times.push(shot.pose.time)
   cameras.push(shot.pose)
   boxes.push(shot.boxes)
   if(keyframe){
     await save('scan/f'+frameId(frame)+'.jpg',shot.image)
     await save('scan/d'+frameId(frame)+'.jpg',shot.depthImage)
     anchors.push({id:frame,time:shot.pose.time,title:'Synthetic view '+(anchors.length+1),note:'Rendered with a known virtual camera. Boxes are projections of the furniture bounds.',boxes:shot.boxes})
   }
 }
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','12','-i',join(scratch,'%03d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart','-metadata','title=ROOMSHIFT synthetic camera path',join(output,'scan/source.mp4')],{stdio:'inherit'})
 await save('scan/capture.json',{times,anchors,boxes})
 await save('scan/trajectory.json',{cameras})
 await save('scan/cameras.json',{cameras:cameras.filter((_,idx)=>idx%6===0)})
 await save('scan/points.json',await page.evaluate(()=>window.roomshiftDemo.points()))
 console.log('Generated synthetic scan, video and camera data')
 for(const id of ids){
   for(const variant of id==='original'?[false]:[false,true]){
     const prefix='gallery/'+id+'-'+(variant?'layout-':'')
     for(const view of ['wide','bed','work','pano']){
       const data=await page.evaluate(([id,view,variant])=>window.roomshiftDemo.gallery(id,view,variant),[id,view,variant])
       await save(prefix+view+'.webp',data)
       if(view==='wide')await save(prefix+'cover.webp',data)
     }
   }
   console.log('Generated previews for',id)
 }
} finally {
 await browser?.close()
 await server.close()
 await rm(scratch,{force:true,recursive:true})
}
