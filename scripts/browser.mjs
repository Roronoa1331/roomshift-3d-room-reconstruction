import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'

export async function launch(software=false){
 const bundled=chromium.executablePath()
 const windows=process.platform==='win32'
 const fallbacks=windows?[
   'C:/Program Files/Google/Chrome/Application/chrome.exe',
   'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
 ]:['/usr/bin/google-chrome','/usr/bin/chromium']
 const executablePath=process.env.ROOMSHIFT_BROWSER||
   (!existsSync(bundled)?fallbacks.find(existsSync):undefined)
 return chromium.launch({
   headless:true,
   executablePath,
   args:['--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader',
     ...(software?['--use-angle=swiftshader']:[])],
 })
}
