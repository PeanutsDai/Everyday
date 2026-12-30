import {L,locale} from './preferences'
import {useState} from 'react'
import {RotateCcw,Trash2,ChevronRight,ChevronLeft} from 'lucide-react'
import {type Path, type Project, type Group, type Entry, type Task, target, purge, ttl, code, live} from './model'


function remaining(timestamp:number){
 const n=Math.max(0,Math.ceil((timestamp+ttl-Date.now())/86400000))
 return L(`剩余 ${n} 天`,`${n} ${n===1?'day':'days'} left`)
}
const level=({e,g,t}:Path)=>t?3:g?2:e?1:0
function label({p,e,g,t}:Path){
 return t?t.title:g?code(e!,g)+' '+g.title:e?e.num+' '+e.title:p.title
}
function origin({p,e,g,t}:Path){
 return [e&&p.title,g&&e&&e.num+' '+e.title,t&&g&&code(e!,g)+' '+g.title].filter(Boolean).join(' / ')
}
function previewTask(t:Task,i:number){
 return <div key={i}><small>{t.day} {t.time} · {[L('待办','To do'),L('已完成','Completed'),L('已取消','Canceled')][t.state]}</small><b>{t.title}</b><p>{t.desc}</p></div>
}
function previewGroup(e:Entry,g:Group){
 return <div key={g.num}><b>{code(e,g)} {g.title}</b>{!!g.num&&<p>{g.desc}</p>}{g.tasks.filter(live).map(previewTask)}</div>
}
function previewEntry(e:Entry){
 return <div key={e.num}><b>{e.num} {e.title}</b><p>{e.desc}</p>{e.groups.filter(live).map(g=>previewGroup(e,g))}</div>
}
export function Trash({data,items,save}:{data:Project[],items:Path[],save:(next:Project[])=>void}){
 const kinds=[L('项目','Project'),L('事件','Event'),L('子事件','Sub-event'),L('节点','Task')]
 const [category,setCategory]=useState(-1)
 const [selected,open]=useState<Path>()
 const chosen=items.find(x=>target(x)=== (selected&&target(selected)))
 const filtered=items.filter(x=>category===-1||level(x)===category)
 function restore(x:Path){
   const {p,e,g,t}=x
   if((e&&p.deleted)||(g&&e?.deleted)||(t&&g?.deleted))return alert(L('请先还原已删除的上级项目、事件或子事件。','Restore the parent project, event or sub-event first.'))
   if(e&&p.mode===1)return alert(L('请先将所属项目从归档恢复至进行中。','Restore the archived project first.'))
   if(!e)p.mode=0
   delete target(x).deleted
   open(undefined)
   save(data)
 }
 function remove(x:Path){
   if(!confirm(L('永久删除「'+label(x)+'」？包括其下全部内容和已单独移入垃圾桶的记录，无法撤销。',`Permanently delete “${label(x)}” and its contents, including items separately moved to Trash? This cannot be undone.`)))return
   open(undefined)
   save(purge(data,x))
 }
 if(chosen){
   const {p,e,g,t}=chosen
   return <>
    <button className="back-list" onClick={()=>open(undefined)}><ChevronLeft/>{L('返回垃圾桶','Back to Trash')}</button>
    <section>
      <small>{kinds[level(chosen)]} · {L("只读","Read only")}</small>
      <h2>{label(chosen)}</h2>
      {e&&<p>{L("原位置：","From: ")}{origin(chosen)}</p>}
      <p>{L("将于 ","Deleted on ")}{new Date(target(chosen).deleted!+ttl).toLocaleDateString(locale())}{L(" 永久删除，上级提前删除时一并清除。",", or earlier if the parent is permanently deleted.")}</p>
      <div className="flex wrap"><button className="outline" onClick={()=>restore(chosen)}><RotateCcw/>{L('恢复','Restore')}</button>
      <button className="red" onClick={()=>remove(chosen)}><Trash2/>{L('永久删除','Delete permanently')}</button></div>
      <div className="preview">
       {t?previewTask(t,0):g?<><p>{g.desc}</p>{g.tasks.filter(live).map(previewTask)}</>:e?<><p>{e.desc}</p>{e.groups.filter(live).map(s=>previewGroup(e,s))}</>:<><p>{p.desc}</p>{p.entries.filter(live).map(previewEntry)}</>}
      </div>
    </section>
   </>
 }
 return <>
  <div className="flex wrap trash-tabs">{[L('全部','All'),...kinds].map((k,i)=><button key={k} className={category===i-1?'on':''} onClick={()=>setCategory(i-1)}>{k}</button>)}</div>
  {filtered.length?<section className="project-list">{filtered.map((x,i)=>
    <button key={i} aria-label={label(x)} onClick={()=>open(x)}>
      <i style={{background:x.p.color}}/><strong><small>{kinds[level(x)]} · {remaining(target(x).deleted!)}</small>
      {label(x)}{x.e&&<small>{L("原位置：","From: ")}{origin(x)}</small>}</strong><ChevronRight/>
    </button>)}</section>:<section className="empty">{L('暂无已删除内容','Trash is empty')}</section>}
 </>
}
