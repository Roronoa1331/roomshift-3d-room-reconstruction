import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {preview} from 'vite'
import validator from 'gltf-validator'
import {launch} from './browser.mjs'

const server=await preview({preview:{host:'127.0.0.1',port:0,open:false},configFile:false})
let browser
const errors=[]
try {
 const base='http://127.0.0.1:'+server.httpServer.address().port+'/'
 browser=await launch(true)
 const desktop=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 desktop.setDefaultTimeout(25000)
 function monitor(page){
   page.on('pageerror',error=>errors.push(error.message))
   page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
   page.on('response',response=>{if(response.status()>=400)errors.push(response.url()+' '+response.status())})
   return page.route('**/*',route=>{
     const url=route.request().url()
     if(url.startsWith('http')&&!url.startsWith(base)){
       errors.push('Unexpected external request '+url)
       return route.abort()
     }
     return route.continue()
   })
 }
 await monitor(desktop)
 const button=(name)=>desktop.getByRole('button',{name,exact:true}).filter({visible:true}).first()
 await desktop.goto(base)
 const ready=()=>desktop.locator('.stage.is-ready').waitFor()
 await ready()
 if(process.env.ROOMSHIFT_SCREENSHOT){
   await mkdir('docs',{recursive:true})
   await desktop.screenshot({path:'docs/demo.jpg',quality:88})
 }
 await button('Layout ideas').click()
 await desktop.locator('.idea-option').first().waitFor()
 assert.equal(await desktop.locator('.idea-option').count(),7)
 await button('Apply Focus station').click()
 await desktop.getByText('Focus station',{exact:true}).first().waitFor()
 await button('Undo').click()
 await button('Redo').click()
 await button('Save layout').click()
 const exportFile=async (name)=>{
   const [file]=await Promise.all([desktop.waitForEvent('download'),button(name).click()])
   return readFile(await file.path())
 }
 const layout=JSON.parse(await exportFile('Export JSON'))
 assert.equal(layout.format,'roomshift-1')
 const model=await exportFile('Export GLB')
 assert.equal(model.subarray(0,4).toString(),'glTF')
 const report=await validator.validateBytes(new Uint8Array(model))
 assert.equal(report.issues.numErrors,0,JSON.stringify(report.issues.messages))
 await button('Close dialog').click()
 await button('Floor plan').click()
 await desktop.locator('.drawing').waitFor()
 await button('Tape measure').click()
 assert.match(await desktop.locator('.tape-result').innerText(),/cm/)
 assert.match((await exportFile('Download measured plan')).toString(),/<svg/)
 await button('Room scan').click()
 await desktop.locator('.scan-frame').waitFor()
 await button('Real room video').click()
 const walkthrough=desktop.getByRole('dialog',{name:'Original room walkthrough'}).locator('video')
 await walkthrough.evaluate(video=>new Promise((resolve,reject)=>{
   if(video.readyState>=1)return resolve()
   video.addEventListener('loadedmetadata',resolve,{once:true})
   video.addEventListener('error',reject,{once:true})
 }))
 assert(await walkthrough.evaluate(video=>video.duration>23&&video.duration<24))
 await button('Close dialog').click()
 await desktop.locator('video').evaluate(video=>{
   if(video.readyState>=1)return
   return new Promise((resolve,reject)=>{
     video.addEventListener('loadedmetadata',resolve,{once:true})
     video.addEventListener('error',reject,{once:true})
   })
 })
 await button('Depth').click()
 await desktop.locator('.scan-frame img.captured').evaluate(img=>img.decode())
 await button('Points').click()
 await ready()
 await button('Alignment').click()
 await desktop.getByRole('slider',{name:'Compare with captured view'}).waitFor()
 await button('Budget').click()
 await desktop.getByRole('heading',{name:'Make it yours.'}).first().waitFor()
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 await monitor(mobile)
 await mobile.goto(base+'?view=plan')
 await mobile.locator('.drawing').waitFor()
 assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 for(const img of await mobile.locator('img').all()){
   await img.evaluate(node=>node.decode())
 }
 const original=await browser.newPage({viewport:{width:1440,height:900}})
 original.setDefaultTimeout(25000)
 await monitor(original)
 const originalButton=(name)=>original.getByRole('button',{name,exact:true}).filter({visible:true}).first()
 await original.goto(base+'original/')
 await original.locator('.stage.is-ready').waitFor()
 await original.getByRole('heading',{name:/Your room/}).waitFor()
 if(process.env.ROOMSHIFT_SCREENSHOT){
   await original.screenshot({path:'docs/original-demo.jpg',quality:88})
 }
 await originalButton('Layout ideas').click()
 assert.equal(await original.locator('.idea-option').count(),7)
 await originalButton('Room scan').click()
 await original.locator('.scan-frame').waitFor()
 await original.waitForFunction(()=>document.querySelector('.scan-frame video')?.readyState>=1)
 assert.equal(await original.locator('.film-rail img').count(),17)
 await originalButton('Alignment').click()
 await original.locator('.stage.is-ready').waitFor()
 await originalButton('Floor plan').click()
 await original.locator('.drawing').waitFor()
 await originalButton('Overview').click()
 await originalButton('Play film').click()
 await original.waitForFunction(()=>document.querySelector('dialog video')?.readyState>=1)
 assert(await original.locator('dialog video').evaluate(video=>Math.abs(video.duration-35)<.1))
 assert.deepEqual(errors,[])
 console.log('Passed original and synthetic desktop studios, mobile plan, scan, film and SVG/JSON/GLB exports')
} finally {
 await browser?.close()
 await new Promise((resolve,reject)=>server.httpServer.close(error=>error?reject(error):resolve()))
}
