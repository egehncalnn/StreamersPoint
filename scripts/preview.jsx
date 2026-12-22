import {createRoot} from 'react-dom/client'
import {useState,useEffect} from 'react'
import '@fontsource-variable/inter'
import '@fontsource-variable/geist'
import '../src/app/style.css'
import '../src/app/studio.css'
import '../src/app/network.css'
import '../src/app/polish.css'
import '../src/app/kick-plus.css'
import '../src/app/edition.css'
import '../src/app/demo/lab.css'
import {Film} from '../src/app/film'
import {BrandDemo,CreatorDemo} from '../src/app/demo/demo'
import {AudienceChoice,useAudience} from '../src/app/audience'
import {Language} from '../src/app/language'
function Preview(){
 const [tr,set]=useState(navigator.language.startsWith('tr'))
 const [brand,choose]=useAudience()
 useEffect(()=>{
 function sync(){
 const hash=location.hash
 if(hash==='#creator'||hash==='#brand'||hash==='#explore'){
 if(hash!=='#explore')choose(hash==='#brand')
 requestAnimationFrame(()=>document.getElementById('explore').scrollIntoView())
 }
 }
 sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)
 },[])
 const View=brand?BrandDemo:CreatorDemo
 return <Language lang={tr?'tr':'en'}><div className="front">
 <div className="wrap" style={{position:'relative',zIndex:9,height:75,display:'flex',alignItems:'center',justifyContent:'space-between',color:'white'}}>
 <b>StreamersPoint</b><span>Demo　<button style={{color:'white'}} onClick={()=>set(!tr)}>{tr?'EN':'TR'}</button></span></div>
 <Film signed={false} tr={tr}/>
 <div id="explore" style={{paddingTop:24,minHeight:'100vh'}}>
 <nav className="wrap demoRole">{[false,true].map(v=><button key={String(v)} className={v===brand?'btn primary':'btn'} onClick={()=>choose(v)}>{v?(tr?'Marka':'Brand'):(tr?'Yayıncı':'Creator')}</button>)}</nav>
 <p className="wrap" style={{paddingBlock:14}}>{tr?'Örnek verilerle deneyin. Hesap açılmaz ve ödeme yapılmaz.':'Try sample data. No accounts or real transactions.'}　<a className="link" href="https://github.com/egehncalnn/StreamersPoint">GitHub ↗</a></p>
 <View tr={tr} signed={false}/></div></div></Language>
}
createRoot(document.getElementById('root')).render(<AudienceChoice><Preview/></AudienceChoice>)
