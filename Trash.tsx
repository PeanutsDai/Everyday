import {useState} from 'react'
import {RotateCcw,Trash2,ChevronRight,ChevronLeft} from 'lucide-react'
import {type Path, type Project, type Group, type Entry, type Task, target, purge, ttl, code, live} from './model'

const kinds=['项目','事件','子事件','节点']
const level=({e,g,t}:Path)=>t?3:g?2:e?1:0
function label({p,e,g,t}:Path){
 return t?t.title:g?code(e!,g)+' '+g.title:e?e.num+' '+e.title:p.title
}
function origin({p,e,g,t}:Path){
 return [e&&p.title,g&&e&&e.num+' '+e.title,t&&g&&code(e!,g)+' '+g.title].filter(Boolean).join(' / ')
}
function previewTask(t:Task,i:number){
 return <div key={i}><small>{t.day} {t.time} · {['待办','已完成','已取消'][t.state]}</small><b>{t.title}</b><p>{t.desc}</p></div>
}
function previewGroup(e:Entry,g:Group){
 return <div key={g.num}><b>{code(e,g)} {g.title}</b>{!!g.num&&<p>{g.desc}</p>}{g.tasks.filter(live).map(previewTask)}</div>
}
function previewEntry(e:Entry){
 return <div key={e.num}><b>{e.num} {e.title}</b><p>{e.desc}</p>{e.groups.filter(live).map(g=>previewGroup(e,g))}</div>
}
export function Trash({data,items,save}:{data:Project[],items:Path[],save:(next:Project[])=>void}){
 const [category,setCategory]=useState(-1)
 const [selected,open]=useState<Path>()
 const chosen=items.find(x=>target(x)=== (selected&&target(selected)))
 const filtered=items.filter(x=>category===-1||level(x)===category)
 function restore(x:Path){
   const {p,e,g,t}=x
   if((e&&p.deleted)||(g&&e?.deleted)||(t&&g?.deleted))return alert('请先还原已删除的上级项目、事件或子事件。')
   if(e&&p.mode===1)return alert('请先将所属项目从归档恢复至进行中。')
   if(!e)p.mode=0
   delete target(x).deleted
   open(undefined)
   save(data)
 }
 function remove(x:Path){
   if(!confirm('永久删除「'+label(x)+'」？包括其下全部内容和已单独移入垃圾桶的记录，无法撤销。'))return
   open(undefined)
   save(purge(data,x))
 }
 if(chosen){
   const {p,e,g,t}=chosen
   return <>
    <button className="back-list" onClick={()=>open(undefined)}><ChevronLeft/>返回垃圾桶</button>
    <section>
      <small>{kinds[level(chosen)]} · 只读</small>
      <h2>{label(chosen)}</h2>
      {e&&<p>原位置：{origin(chosen)}</p>}
      <p>将于 {new Date(target(chosen).deleted!+ttl).toLocaleDateString()} 永久删除，上级提前删除时一并清除。</p>
      <div className="flex wrap"><button className="outline" onClick={()=>restore(chosen)}><RotateCcw/>恢复</button>
      <button className="red" onClick={()=>remove(chosen)}><Trash2/>永久删除</button></div>
      <div className="preview">
       {t?previewTask(t,0):g?<><p>{g.desc}</p>{g.tasks.filter(live).map(previewTask)}</>:e?<><p>{e.desc}</p>{e.groups.filter(live).map(s=>previewGroup(e,s))}</>:<><p>{p.desc}</p>{p.entries.filter(live).map(previewEntry)}</>}
      </div>
    </section>
   </>
 }
 return <>
  <div className="flex wrap trash-tabs">{['全部',...kinds].map((k,i)=><button key={k} className={category===i-1?'on':''} onClick={()=>setCategory(i-1)}>{k}</button>)}</div>
  {filtered.length?<section className="project-list">{filtered.map((x,i)=>
    <button key={i} aria-label={label(x)} onClick={()=>open(x)}>
      <i style={{background:x.p.color}}/><strong><small>{kinds[level(x)]} · 剩余 {Math.max(0,Math.ceil((target(x).deleted!+ttl-Date.now())/86400000))} 天</small>
      {label(x)}{x.e&&<small>原位置：{origin(x)}</small>}</strong><ChevronRight/>
    </button>)}</section>:<section className="empty">暂无已删除内容</section>}
 </>
}
