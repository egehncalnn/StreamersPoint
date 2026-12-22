const {spawn}=require('node:child_process')
const url='http://127.0.0.1:3000/'
async function openWhenReady(){
 for(let i=0;i<40;i++){
  try {
   const response=await fetch(url,{signal:AbortSignal.timeout(4000)})
   if(response.ok && (await response.text()).includes('StreamersPoint')){
    spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true})
    return
   }
  }catch{}
  await new Promise(resolve=>setTimeout(resolve,750))
 }
 console.error('Tarayicidan acin: '+url)
}
openWhenReady()
