import {L,locale,displayDate,usePreferences} from './preferences'
import {initialize,request,Conflict,type Snapshot} from './storage'
import {useState,useEffect,useLayoutEffect,useRef, type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import {Check,CalendarDays,ChevronLeft,ChevronRight,Printer,Plus,Layers,ListChecks,X,Archive,Trash2,Pencil,Clock3,CalendarClock,RotateCcw} from 'lucide-react'
import './style.css'

import {Trash} from './Trash'
import {type Task,type Group,type Entry,type Project,type Item,live,zero,code,trashItems} from './model'
import {ChevronDown,CornerUpLeft,SquareCheckBig} from 'lucide-react'
type Editor={p?:Project,e?:Entry,g?:Group,t?:Task,kind:number}
const pad=(n:number)=>String(n).padStart(2,'0')
const iso=(d:Date)=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
function shift(day:string,n:number){
 const d=new Date(day+'T12:00')
 d.setDate(d.getDate()+n)
 return iso(d)
}

const colors=['#ae3020','#27665d','#955918','#78507c','#365a80','#88602e']

const moment=(t:Task)=>t.day+'T'+(t.time||'00:00')
function labelColor(color:string){
 const [r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4)
 return .2126*r+.7152*g+.0722*b>.179?"#000":"#fff"
}
function overdueText(day:string,today:string){
 const n=(Date.parse(today)-Date.parse(day))/86400000
 return L(`原定 ${day} · 逾期 ${n} 天`,`Due ${day} · ${n} ${n===1?'day':'days'} overdue`)
}
function demo(day:string):Project[]{
 return [L('产品设计','Product design'),L('阅读计划','Reading list'),L('生活与运动','Health & fitness')].map((title,i)=>({title,desc:[L('整理新版首页的交互与视觉方案','Plan the layout and interactions for the new home page'),L('每天留一点时间阅读','Make time to read each day'),L('保持运动，规律生活','Stay active and build a routine')][i],color:colors[i],mode:0,nextEntry:i?2:3,entries:
 [L('首页改版','Home page'),L('设计评审','Design review'),L('每周阅读','Weekly reading'),L('户外运动','Outdoor activities')].slice(i?i+1:0,i?i+2:2).map((name,j)=>{
 const k=i?i+1:j
 return {title:name,num:j+1,desc:'',nextGroup:1,groups:[zero({title:name,desc:''},[{day,title:[L('梳理首页信息层级','Review the home page hierarchy'),L('团队设计评审','Team design review'),L('阅读《小王子》第三章','Read chapter three of The Little Prince'),L('傍晚慢跑','Evening jog')][k],desc:[L('整理用户反馈，标注优先展示的内容','Review feedback and prioritize the main content'),L('准备交互原型和讨论清单','Prepare the prototype and agenda'),L('摘录喜欢的句子','Note favorite passages'),L('沿河轻松跑 3 公里','An easy 3 km run along the river')][k],time:['09:30','14:00','','18:30'][k],state:k===0?1:0}])]}
 })}))
}
function DescriptionField({initial=''}:{initial?:string}){
 const limit=2000
 const [count,setCount]=useState(initial.replace(/\r\n?/g,'\n').length)
 return <>
   <label>{L('描述','Description')}<textarea name="desc" rows={4} maxLength={limit} defaultValue={initial}
     aria-describedby="desc-count" onChange={ev=>setCount(ev.currentTarget.value.length)}/></label>
   <small id="desc-count" className={count>=limit?'red':''}>{count}/{limit}</small>
 </>
}
function Description({value}:{value:string}){
 const [open,set]=useState(false)
 return value?<button className={open?'full':'clip'} onClick={()=>set(!open)}>{value}</button>:null
}
function App({initial,notice}:{initial:Snapshot,notice:string}){
 const controls=usePreferences()
 const statuses=[L('待办','To do'),L('已完成','Completed'),L('已取消','Canceled')],modes=[L('进行中','Active'),L('已归档','Archived'),L('垃圾桶','Trash')]
 const [data,set]=useState(initial.projects),[today,now]=useState(()=>iso(new Date())),[day,date]=useState(today)
 const [weekly,setWeekly]=useState(false)
 const [view,go]=useState(0),[mode,filter]=useState(0),[index,select]=useState(-1)
 const [edit,show]=useState<Editor>(),[choice,choose]=useState(0),[event,pick]=useState(0)
 const [folded,fold]=useState<Set<string>>(new Set())
 function disclosure(id:string,name:string){
   const closed=folded.has(id)
   return <button aria-expanded={!closed} aria-label={(closed?L('展开','Expand '):L('折叠','Collapse '))+name} onClick={()=>{
     const copy=new Set(folded)
     if(closed)copy.delete(id);else copy.add(id)
     fold(copy)
   }}>{closed?<ChevronRight/>:<ChevronDown/>}</button>
 }
 const latest=useRef(initial.revision)
 const busy=useRef(false)
 const [saving,setSaving]=useState(false)
 const [offline,setOffline]=useState(false)
 useEffect(()=>{
   async function sync(){
     now(iso(new Date()))
     if(busy.current || edit)return
     try{
       const snapshot=await request()
       if(busy.current)return
       setOffline(false)
       if(snapshot.revision>latest.current){
         latest.current=snapshot.revision
         set(snapshot.projects)
       }
     }catch{setOffline(true)}
   }
   const id=setInterval(sync,15000)
   window.addEventListener('focus',sync)
   return ()=>{clearInterval(id);window.removeEventListener('focus',sync)}
 },[edit])
 async function save(next=data){
   if(busy.current)return
   busy.current=true
   setSaving(true)
   try{
     const snapshot=await request({revision:latest.current,projects:next})
     latest.current=snapshot.revision
     set(snapshot.projects)
     setOffline(false)
     show(undefined)
   }catch(error){
     alert(error instanceof Conflict?L('其他窗口已更新数据，本次修改未保存。将重新加载最新记录。','Changes were made in another window. Your edit was not saved. Reloading the latest data.'):L('无法确认写入，请检查本机服务并重新核对记录。','Could not confirm the save. Check the local service and verify your data.'))
     location.reload()
   }finally{
     busy.current=false
     setSaving(false)
   }
 }
 const active=data.filter(p=>!p.mode),list=data.filter(p=>p.mode===mode)
 const pos=Math.min(index,Math.max(0,list.length-1)),current=list[pos]
 const trash=trashItems(data)
 const entries=(p:Project)=>p.entries.filter(live)
 const groups=active.flatMap(p=>entries(p).flatMap(e=>e.groups.filter(live).map(g=>({p,e,g}))))
 const rows=groups.flatMap(({p,e,g})=>g.tasks.filter(live).map(t=>({p,e,g,t})))
 const isOverdue=(t:Task)=>day===today && t.day<today && t.state===0
 const daily=rows.filter(({t})=>t.day===day || isOverdue(t))
   .sort((a,b)=>a.e.num-b.e.num || a.g.num-b.g.num || moment(a.t).localeCompare(moment(b.t)))
 const dailyIndex=new Map(daily.map(({t},i)=>[t,i]))
 const done=daily.filter(r=>r.t.state===1).length
 const d=new Date(day+'T12:00'),month=day.slice(0,7),first=month+'-01'
 const week=view===2&&weekly
 const anchor=week?day:first
 const start=shift(anchor,-((new Date(anchor+'T12:00').getDay()+6)%7))
 const weekdays=L('一 二 三 四 五 六 日','Mon Tue Wed Thu Fri Sat Sun').split(' ')
 const period=week?new Intl.DateTimeFormat(locale(),{year:'numeric',month:'short',day:'numeric'})
   .formatRange(new Date(start+'T12:00'),new Date(shift(start,6)+'T12:00')):displayDate(d,view===2)
 const calendar=new Map<string,typeof groups>()
 if(view===2){
   const end=shift(start,week?6:41)
   for(const item of groups){
     const days=new Set(item.g.tasks.filter(live).map(t=>t.day))
     for(const key of days){
       if(key<start||key>end)continue
       if(!calendar.has(key))calendar.set(key,[])
       calendar.get(key)!.push(item)
     }
   }
 }
 function move(n:number){
   if(week)date(shift(day,7*n))
   else if(view===2){d.setDate(1);d.setMonth(d.getMonth()+n);date(iso(d))}
   else date(shift(day,n))
 }
 function project(p?:Project){go(1);filter(0);select(Math.max(0,active.indexOf(p!)))}
 const jumpTo=useRef<string|null>(null)
 type ReturnPoint={day:string,y:number,offset:number,ids:string[]}
 const [origin,remember]=useState<ReturnPoint>()
 const returning=useRef<ReturnPoint|undefined>(undefined)
 function rememberDaily(button:HTMLElement){
   const elements=Array.from(document.querySelectorAll<HTMLElement>('[data-daily]'))
   const row=button.closest<HTMLElement>('[data-daily]')
   const idx=row?elements.indexOf(row):-1
   const ids:string[]=[]
   if(idx>=0){
     // Store nearby anchors in order of distance, preferring the next task.
     for(let i=0;i<elements.length;i++){
       for(const n of i?[idx+i,idx-i]:[idx]){
         if(elements[n]){
           const task=daily[Number(elements[n].dataset.daily)].t
           task.id??=crypto.getRandomValues(new Uint32Array(4)).join('-')
           ids.push(task.id)
         }
       }
     }
   }
   remember({day,y:window.scrollY,offset:row?.getBoundingClientRect().top??0,ids})
 }
 function backToDaily(){
   if(!origin||edit||busy.current)return
   returning.current=origin
   date(origin.day)
   remember(undefined)
   go(0);filter(0);select(-1)
 }
 useEffect(()=>{
   if(!origin||view!==1||edit)return
   function key(event:KeyboardEvent){
     if(event.metaKey&&!event.altKey&&!event.shiftKey&&!event.ctrlKey&&
       (event.key==='['||event.code==='BracketLeft')){
       event.preventDefault()
       if(!event.repeat)backToDaily()
     }
   }
   window.addEventListener('keydown',key)
   return ()=>window.removeEventListener('keydown',key)
 },[origin,view,edit])
 useLayoutEffect(()=>{
   const point=returning.current
   if(view!==0||!point)return
   returning.current=undefined
   const anchors=new Map(Array.from(document.querySelectorAll<HTMLElement>('[data-task]'),el=>[el.dataset.task,el]))
   const id=point.ids.find(key=>anchors.has(key))
   const row=id&&anchors.get(id)
   if(!row){window.scrollTo(0,point.y);return}
   const offset=Math.min(Math.max(0,point.offset),Math.max(0,innerHeight-90))
   window.scrollBy(0,row.getBoundingClientRect().top-offset)
   row.querySelector<HTMLButtonElement>('.subject')?.focus({preventScroll:true})
   if(id===point.ids[0]&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
     row.animate([{backgroundColor:'var(--flash)'},{backgroundColor:'var(--flash)',offset:.35},{backgroundColor:'transparent'}],1500)
 },[view])
 function openSubject(p:Project,e:Entry,g:Group,button:HTMLElement){
   rememberDaily(button)
   const id=p.color+'-'+e.num
   const sid=id+'.'+g.num
   const expanded=new Set(folded)
   expanded.delete(id)
   expanded.delete(sid)
   fold(expanded)
   jumpTo.current=e.groups.some(s=>live(s)&&s.num!==0)?sid:id
   project(p)
 }
 useLayoutEffect(()=>{
   if(view!==1 || !jumpTo.current)return
   const heading=document.getElementById('event-'+jumpTo.current)
   jumpTo.current=null
   if(!heading)return
   heading.focus({preventScroll:true})
   heading.scrollIntoView({block:'center',inline:'nearest'})
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     heading.animate([{backgroundColor:'var(--flash)'},{backgroundColor:'transparent'}],1200)
   }
 },[view])
 function add(p= view===1&&!mode?current:active.find(q=>entries(q).length)||active[0]){
 if(!p)return show({kind:0})
 choose(active.indexOf(p));pick(0)
 show({kind:entries(p).length?2:1,p})
 }
 function change(p:Project,m:number){
 if(m===2&&!confirm(L('移入垃圾桶？30 天后将永久删除。','Move to Trash? This project will be permanently deleted after 30 days.')))return
 p.mode=m;p.deleted=m===2?Date.now():undefined
 save();select(-1)
 }
 function discard(item:Item,name:string){
   if(!confirm(L('将'+name+'「'+item.title+'」及其下的内容移入垃圾桶？30 天内可恢复。',`Move ${name} “${item.title}” and its contents to Trash? Restore within 30 days.`)))return
   item.deleted=Date.now()
   save()
 }
 const {kind,p,e,g,t}=edit||{}
 const locked=!!(p?.mode||t?.state)
 const editing=[p,e,t,undefined,g][kind??0]
 const parent=e||(active[choice]&&entries(active[choice])[event])
 function destination(en:Entry,num:number){
   const existing=en.groups.find(s=>s.num===num)
   if(existing&&!existing.deleted)return existing
   if(num!==0)return
   if(existing&&!confirm(L('垃圾桶中已有 '+en.num+'.0「'+en.title+'」。继续将永久删除旧的 '+en.num+'.0 和其中全部节点（含单独删除的节点），再新建 '+en.num+'.0。此操作无法撤销，是否继续？',`Replace ${en.num}.0 “${en.title}”? This permanently deletes the previous group in Trash and all its tasks, including separately deleted tasks. This cannot be undone.`)))return
   const fresh=zero(en)
   en.groups=[fresh,...en.groups.filter(x=>x.num!==0)]
   return fresh
 }
 function submit(ev:FormEvent<HTMLFormElement>){
 ev.preventDefault()
 const form=new FormData(ev.currentTarget),get=(k:string)=>String(form.get(k)||'')
 const item={title:get('title').trim(),desc:get('desc')}
 if(kind===3&&t&&g){
 const n=Number(get('amount')),hours=get('unit')==='h',from=moment(t)
 for(const x of g.tasks.filter(live)){
 if(x.state||moment(x)<from||hours&&!x.time)continue
 if(hours){
 const total=Number(x.time.slice(0,2))+n
 x.day=shift(x.day,Math.floor(total/24));x.time=pad(total%24)+x.time.slice(2)
 }else x.day=shift(x.day,n)
 }
 }else if(!item.title)return alert(L('请输入标题','Enter a title.'))
 else if(kind===0){
 const color=get('color')
 if(data.some(q=>q!==p&&q.color===color))return alert(L('此颜色已被使用，请选择其他颜色','This color is already in use. Choose another.'))
 if(p)Object.assign(p,item,{color})
 else{const q={...item,color,mode:0,nextEntry:1,entries:[]};data.push(q);go(1);filter(0);select(active.length)}
 }else if(kind===1&&p){
 if(e){
   Object.assign(e,item)
   const def=e.groups.find(x=>!x.num)
   if(def)Object.assign(def,item)
 }else if(p.nextEntry<=9999)p.entries.push({...item,num:p.nextEntry++,nextGroup:1,groups:[]})
 else return alert(L('事件编号已达上限','Event number limit reached.'))
 project(p)
 }else if(kind===4&&e){
   if(g)Object.assign(g,item)
   else e.groups.push({...item,num:e.nextGroup++,tasks:[]})
 }else if(kind===2&&parent){
 const dest=destination(parent,Number(get('group')))
 if(!dest)return
 const fields={...item,day:get('day'),time:get('time')}
 if(t&&g){
   if(dest!==g){
     g.tasks=g.tasks.filter(x=>x!==t)
     dest.tasks.push(t)
   }
   Object.assign(t,fields)
 }else dest.tasks.push({...fields,state:0})
 if(view===0)date(fields.day)
 }
 save()
 }
 function toggle(t:Task,s:number){t.state=s;save()}
 function row(p:Project,e:Entry,g:Group,t:Task,compact=false){
 return <div data-daily={compact?undefined:dailyIndex.get(t)} data-task={compact?undefined:t.id} key={code(e,g)+'-'+g.tasks.indexOf(t)} className={'row s'+t.state+(compact?' compact '+(t.day===today?'red':t.day<today?'past':''):'')}>
 {!compact&&<button className="badge subject" title={L('在我的项目中查看 ','Show in Projects: ')+code(e,g)+' '+g.title} onClick={ev=>openSubject(p,e,g,ev.currentTarget)}><b>{code(e,g)}</b><span>{Array.from(g.title).slice(0,50).join('')}</span></button>}
 <button disabled={!!p.mode} aria-label={t.state?L('恢复待办','Reopen'):L('标记完成','Mark complete')} className="circle" onClick={()=>toggle(t,t.state?0:1)}>{t.state===1?<Check size={14}/>:t.state===2?<X size={14}/>:null}</button>
 {compact&&<time>{t.day} {t.time}</time>}
 <div role="button" tabIndex={0} className="body" onKeyDown={ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();ev.currentTarget.click()}}} onClick={()=>show({kind:2,p,e,g,t})}><strong>{t.title}</strong>
 {!compact&&isOverdue(t)&&<small className="overdue">{overdueText(t.day,today)}</small>}
 {!compact&&t.desc&&<small>{t.desc}</small>}</div>
 {!compact&&t.time&&<time><Clock3/>{t.time}</time>}
 {compact&&!p.mode&&!t.state&&<button title={L('延期','Postpone')} onClick={()=>show({kind:3,p,e,g,t})}><CalendarClock/></button>}
 {compact&&!p.mode&&<button title={L('删除节点','Delete task')} onClick={()=>discard(t,L('节点','Task'))}><Trash2/></button>}
 </div>
 }
 function arrows(label:React.ReactNode,fn:(n:number)=>void){
 return <div className="flex arrows"><button aria-label={L('上一个','Previous')} onClick={()=>fn(-1)}><ChevronLeft/></button>{label}<button aria-label={L('下一个','Next')} onClick={()=>fn(1)}><ChevronRight/></button></div>
 }
 const tabs=[L('每日待办','Daily'),L('我的项目','Projects'),L('日历','Calendar')]
 const empty=<section className="empty"><Layers/><h2>{L('从第一个项目开始','Start your first project')}</h2><p>{L('创建项目，添加事件，再为事件安排每日节点。','Create a project, add events and schedule your tasks.')}</p><div className="flex"><button className="primary" onClick={()=>show({kind:0})}><Plus/>{L('新建项目','New project')}</button>{!data.length&&<button className="outline" onClick={()=>save(demo(day))}>{L('载入示例项目','Load sample projects')}</button>}</div></section>
 return <>
 <header><nav><b><SquareCheckBig className="brand-icon"/>Everyday</b><div className="tabs">{[ListChecks,Layers,CalendarDays].map((Icon,i)=><button key={i} className={view===i?'on':''} onClick={()=>{if(i===0&&origin)return backToDaily();if(i===2)remember(undefined);go(i);filter(0);select(-1)}}><Icon/>{tabs[i]}</button>)}</div>
 {controls}<button className="primary" onClick={()=>view===1?show({kind:0}):add()}><Plus/>{L("新建","New ")}{view===1||!active.length?L('项目','Project'):active.some(q=>entries(q).length)?L('节点','Task'):L('事件','Event')}</button></nav></header>
 <main data-view={view} inert={saving}>
 {notice&&<p role="status">{notice}</p>}
 {offline&&<p role="alert">{L('无法连接 SQLite，请重新启动 Everyday 后刷新。','Cannot connect to SQLite. Restart Everyday and refresh.')}</p>
 }
 <div className="flex spread page-title"><h1>{tabs[view]}</h1>
 {view===2&&<div className="calendar-toggle" role="group" aria-label={L('日历视图','Calendar view')}>
   <button aria-pressed={!weekly} onClick={()=>setWeekly(false)}>{L('月','Month')}</button>
   <button aria-pressed={weekly} onClick={()=>setWeekly(true)}>{L('周','Week')}</button>
 </div>}{!view&&<button className="outline print" onClick={()=>window.print()}><Printer/>{L('打印','Print')}</button>}</div>
 {view!==1?<div className="toolbar flex">
 {arrows(<label>{period}<input aria-label={L('日期','Date')} type="date" value={day} onClick={ev=>ev.currentTarget.showPicker?.()} onChange={ev=>ev.target.value&&date(ev.target.value)}/></label>,move)}
 <button className="outline" onClick={()=>date(today)}>{L('今天','Today')}</button>
 {!view&&<span className="progress">{L('已完成 ','Done ')}<b>{done} / {daily.length}</b><progress value={done} max={daily.length||1}/></span>}
 </div>:<div className="toolbar flex">{modes.map((m,i)=><button key={m} className={mode===i?'on':''} onClick={()=>{filter(i);select(-1)}}>{m} {i===2?trash.length:data.filter(x=>x.mode===i).length}</button>)}</div>}
 {view===0&&(!active.length?empty:!daily.length?<section className="empty"><CalendarDays size={36}/><h2>{L('这一天还没有安排','Nothing scheduled for this day')}</h2><button className="primary" onClick={()=>add()}>{L('添加安排','Add a plan')}</button></section>:active.map((p,i)=>{
 const items=daily.filter(r=>r.p===p)
 return items.length?<section className="daily-card" key={i} style={{'--color':p.color} as React.CSSProperties}><div className="head flex"><button onClick={ev=>{rememberDaily(ev.currentTarget);project(p)}}><i/>{p.title}</button><span>{items.length}</span><button title={L('新增节点','Add task')} onClick={()=>add(p)}><Plus/></button></div>{items.map(r=>row(p,r.e,r.g,r.t))}</section>:null
 }))}
 {view===1&&(mode===2?<Trash data={data} items={trash} save={save}/>:!list.length?mode?<section className="empty">{L('暂无项目','No projects')}</section>:empty:
 index===-1?<section className="project-list" aria-label={modes[mode]+L('项目列表',' projects')}>
 {list.map((item,i)=><button key={i} onClick={()=>select(i)}>
   <i style={{background:item.color}}/><strong>{item.title}</strong><ChevronRight/>
 </button>)}
 </section>:<article style={{'--color':current.color} as React.CSSProperties}>
 <button className="back-list" onClick={()=>select(-1)}><ChevronLeft/>{L('返回项目列表','Back to projects')}</button>
 <section key={data.indexOf(current)}><div className="flex spread wrap">{arrows(<strong style={{"--color":current.color} as React.CSSProperties}>{current.title}</strong>,n=>select((pos+n+list.length)%list.length))}
 <div className="flex actions">{pos+1} / {list.length}
 {!mode?<><button title={L('编辑项目','Edit project')} onClick={()=>show({kind:0,p:current})}><Pencil/></button><button title={L('归档','Archive')} onClick={()=>change(current,1)}><Archive/></button></>:<button onClick={()=>change(current,0)}><RotateCcw/>{L('恢复','Restore')}</button>}
 <button title={L('删除项目','Delete project')} onClick={()=>change(current,2)}><Trash2/></button></div></div>
 <Description value={current.desc}/>
 {!mode&&<button className="outline new" onClick={()=>show({kind:1,p:current})}><Plus/>{L('新增事件','Add event')}</button>}</section>
 {entries(current).map(en=>{
   const id=current.color+'-'+en.num
   const subs=en.groups.filter(live)
   const nested=subs.some(s=>s.num!==0)
   return <section className="entry" key={id}>
     <div className="flex wrap event-top">
       {disclosure(id,L('事件 ','Event ')+en.num)}
       <button id={'event-'+id} className="event" onClick={()=>show({kind:1,p:current,e:en})}><span className="badge">{en.num}</span>{en.title}</button>
       {!mode&&<div className="flex tools">
        <button onClick={()=>show({kind:4,p:current,e:en})}><Plus/>{L('新增子事件','Add sub-event')}</button>
        <button onClick={()=>show({kind:2,p:current,e:en})}><Plus/>{L('新增节点','Add task')}</button>
        <button title={L('删除事件','Delete event')} onClick={()=>discard(en,L('事件','Event'))}><Trash2/></button>
       </div>}
     </div>
     {!folded.has(id)&&<>
     <Description value={en.desc}/>
     {subs.map(s=>{
       const sid=id+'.'+s.num
       const num=code(en,s)
       const tasks=s.tasks.filter(live).sort((a,b)=>moment(b).localeCompare(moment(a)))
       return <div key={sid} className={nested?'sub':'direct'}>
        {<div className="flex wrap group-head">
          {disclosure(sid,L('子事件 ','Sub-event ')+num)}
          {nested?<button id={'event-'+sid} className="event" onClick={()=>show(s.num?{kind:4,p:current,e:en,g:s}:{kind:1,p:current,e:en})}><span className="badge">{num}</span>{s.title}</button>:<small>{tasks.length} {L('个节点',tasks.length===1?'task':'tasks')}</small>}
          {!mode&&<div className="flex tools">
           {nested&&<button title={L('在 '+num+' 新增节点','Add task to '+num)} onClick={()=>show({kind:2,p:current,e:en,g:s})}><Plus/>{L('节点','Task')}</button>}
           <button title={L('删除子事件 ','Delete sub-event ')+num} onClick={()=>discard(s,L('子事件 ','Sub-event ')+num)}><Trash2/></button>
          </div>}
        </div>}
        {!folded.has(sid)&&<>
          {!!s.num&&<Description value={s.desc}/>}
          {tasks.map(x=>row(current,en,s,x,true))}
        </>}
       </div>
     })}
     </>}
   </section>
 })}</article>)}
 {week&&<section className="week-list">
   {weekdays.map((weekday,i)=>{
     const v=shift(start,i)
     const items=calendar.get(v)??[]
     return <button key={v} className="week-day" data-day={v} aria-current={v===today?'date':undefined} onClick={()=>{date(v);go(0)}}>
       <time dateTime={v}><span>{L('周','')}{weekday}</span><strong>{v.slice(5).replace('-','/')}</strong></time>
       <span className="week-items">
         {items.length?items.map(({p,e,g})=>
           <span key={p.color+code(e,g)} className="week-item" title={p.title+' · '+g.title}>
             <b style={{background:p.color,color:labelColor(p.color)}}>{code(e,g)}</b>
             <span>{g.title}</span>
           </span>
         ):<span className="week-empty">{L('暂无安排','No events')}</span>}
       </span>
       <ChevronRight/>
     </button>
   })}
 </section>}
 {view===2&&!weekly&&<section className="grid">{weekdays.map(s=><b key={s}>{s}</b>)}{Array.from({length:42},(_,i)=>{
 const v=shift(start,i)
 return <button key={v} className={v===today?'today':v.startsWith(month)?'':'muted'} onClick={()=>{date(v);go(0)}}><strong>{Number(v.slice(-2))}</strong><div>{calendar.get(v)?.map(({p,e,g})=><span key={p.color+code(e,g)} title={p.title+' · '+g.title} style={{background:p.color,color:labelColor(p.color)}}>{code(e,g)}</span>)}</div></button>
 })}</section>}
 {view===1&&origin&&<button className="primary back-daily" title={L('返回 '+origin.day+' 的待办（⌘ [）','Back to '+origin.day+' (⌘ [)')} aria-keyshortcuts="Meta+[" onClick={backToDaily}><CornerUpLeft/>{L('返回每日待办','Back to daily list')}</button>}
 <p className="storage">{saving?L('正在保存…','Saving…'):offline?L('本机服务未连接','Local service unavailable'):L('本机存储 · SQLite · v1.3.0','Stored locally · SQLite · v1.3.0')}</p>
 </main>
 {edit&&kind!==undefined&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>show(undefined)}>
 <form inert={saving} onSubmit={submit}>
 <div className="flex spread"><h2>{kind===3?L('延期安排','Postpone tasks'):(locked?L('查看','View '):editing?L('编辑','Edit '):L('新建','New '))+[L('项目','Project'),L('事件','Event'),L('节点','Task'),'',L('子事件','Sub-event')][kind]} {kind===1&&'#'+(e?.num??p!.nextEntry)}{kind===4&&e&&" #"+e.num+"."+(g?.num??e.nextGroup)}</h2><button type="button" aria-label={L('关闭','Close')} onClick={()=>show(undefined)}><X/></button></div>
 {kind===3?<><p>{L(`从「${t?.title}」开始，仅顺延子事件 ${e&&g&&code(e,g)} 中同一时间及之后的待办。按小时延期时，未设时间的节点保持不变。`,`Postpone “${t?.title}” and pending tasks at or after its time in ${e&&g&&code(e,g)}. Hourly shifts skip tasks without a time.`)}</p><div className="flex"><input type="number" name="amount" min="1" max="9999" defaultValue="1" required/><select name="unit"><option value="d">{L('天','Days')}</option><option value="h">{L('小时','Hours')}</option></select></div></>:<>
 {kind===2&&!e&&<div className="flex"><label>{L('项目','Project')}<select value={choice} onChange={ev=>{choose(+ev.target.value);pick(0)}}>{active.map((q,i)=><option key={i} value={i} disabled={!entries(q).length}>{q.title}</option>)}</select></label><label>{L('事件','Event')}<select value={event} onChange={ev=>pick(+ev.target.value)}>{entries(active[choice]).map((en,i)=><option key={i} value={i}>#{en.num} {en.title}</option>)}</select></label></div>}
 {kind===2&&e&&<p>{p?.title} / #{e.num} {e.title} · {statuses[t?.state||0]}</p>}
 <fieldset disabled={locked}>
 {kind===2&&parent&&<label>{L('所属子事件','Sub-event')}<select key={choice+'-'+event} name="group" defaultValue={g?.num??0}>
 <option value="0">{parent.num}.0 {parent.title}{L("（默认）"," (default)")}</option>
 {parent.groups.filter(s=>live(s)&&s.num>0).map(s=><option key={s.num} value={s.num}>{code(parent,s)} {s.title}</option>)}
 </select></label>}
 <label>{L('标题','Title')}<input name="title" autoFocus required maxLength={50} defaultValue={editing?.title}/></label>
 {kind===0&&<label>{L('项目颜色','Project color')}<input name="color" type="color" defaultValue={p?.color||colors.find(c=>!data.some(q=>q.color===c))||'#'+Math.floor(Math.random()*16777216).toString(16).padStart(6,'0')}/></label>}
 {kind===2&&<div className="flex"><label>{L('日期','Date')}<input type="date" name="day" required defaultValue={t?.day||day}/></label><label>{L('时间（可选）','Time (optional)')}<input type="time" name="time" defaultValue={t?.time}/></label></div>}
 <DescriptionField initial={editing?.desc}/>
 </fieldset></>}
 <footer className="flex wrap">{kind===2&&t&&!p?.mode&&<button className="red" type="button" title={L('删除节点','Delete task')} onClick={()=>discard(t,L('节点','Task'))}><Trash2/></button>}{t&&!p?.mode&&kind===2&&(t.state?<button type="button" onClick={()=>toggle(t,0)}>{L('恢复待办','Reopen')}</button>:<><button type="button" onClick={()=>toggle(t,2)}>{L('取消节点','Cancel task')}</button><button type="button" onClick={()=>toggle(t,1)}>{L('标记完成','Mark complete')}</button></>)}
 {!locked&&<button className="primary">{kind===3?L('确认延期','Postpone'):L('保存','Save')}</button>}</footer>
 </form></dialog>}
 </>
}
const root=createRoot(document.getElementById('root')!)
initialize().then(({current,notice})=>root.render(<App initial={current} notice={notice}/>))
.catch(()=>root.render(<main><section><h2>{L('无法加载本机数据','Unable to load local data')}</h2><p>{L('请启动 Everyday 后重试。如果正在迁移旧版数据，请保留浏览器中的站点数据。','Start Everyday and retry. Keep your browser data until migration is complete.')}</p><button className="primary" onClick={()=>location.reload()}>{L('重新连接','Reconnect')}</button></section></main>))
if(import.meta.env.MODE!=='mac'&&import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
