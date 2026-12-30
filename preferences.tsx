import {useState} from 'react'
import {Languages,Sun,Moon,Monitor} from 'lucide-react'

type Settings={language:'zh'|'en',theme:'system'|'light'|'dark'}
const key='everyday.preferences'
const native=import.meta.env.MODE==='mac'
function load():Settings{
  let saved:Partial<Settings>={}
  try{saved=(native?(window as any).everydaySettings:JSON.parse(localStorage.getItem(key)||'{}'))||{}}catch{}
  return {language:saved.language==='en'?'en':'zh',theme:saved.theme==='dark'||saved.theme==='light'?saved.theme:'system'}
}
let settings=load()
export const L=(zh:string,en:string)=>settings.language==='en'?en:zh
export const locale=()=>L('zh-CN','en-US')
export function displayDate(d:Date,monthly=false){
  return d.toLocaleDateString(locale(),monthly?{year:'numeric',month:'long'}:{year:'numeric',month:'short',day:'numeric',weekday:'short'})
}
const media=matchMedia('(prefers-color-scheme: dark)')
function apply(){
 const dark=settings.theme==='system'?media.matches:settings.theme==='dark'
 document.documentElement.dataset.theme=dark?'dark':'light'
 document.documentElement.lang=locale()
 document.title=L('Everyday · 每日计划','Everyday · Daily planner')
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#202020':'#ffffff')
}
apply()
media.addEventListener('change',apply)

export function usePreferences(){
 const [prefs,setPrefs]=useState(settings)
 function update(change:Partial<Settings>){
   settings={...settings,...change}
   apply()
   setPrefs(settings)
   if(native)(window as any).webkit.messageHandlers.preferences.postMessage(settings)
   else try{localStorage.setItem(key,JSON.stringify(settings))}catch{alert(L('无法保存偏好设置。','Unable to save preferences.'))}
 }
 const Icon={system:Monitor,light:Sun,dark:Moon}[prefs.theme]
 const themeName={system:L('跟随系统','System'),light:L('浅色','Light'),dark:L('深色','Dark')}[prefs.theme]
 return <div className="preferences">
   <label title={L('语言','Language')}><Languages/><span>{L('中文','EN')}</span>
     <select aria-label={L('语言','Language')} value={prefs.language} onChange={ev=>update({language:ev.target.value as Settings['language']})}>
       <option value="zh">简体中文</option><option value="en">English</option>
     </select>
   </label>
   <label title={themeName}><Icon/>
     <select aria-label={L('外观','Appearance')} value={prefs.theme} onChange={ev=>update({theme:ev.target.value as Settings['theme']})}>
       <option value="system">{L('跟随系统','System')}</option><option value="light">{L('浅色','Light')}</option><option value="dark">{L('深色','Dark')}</option>
     </select>
   </label>
 </div>
}
