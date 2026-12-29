import {initialize,request,Conflict,type Snapshot} from './storage'
import {useState,useEffect,useRef, type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import {Check,CalendarDays,ChevronLeft,ChevronRight,Printer,Plus,Layers,ListChecks,X,Archive,Trash2,Pencil,Clock3,CalendarClock,RotateCcw} from 'lucide-react'
import './style.css'

type Item={title:string,desc:string}
type Task=Item & {day:string,time:string,state:number}
type Entry=Item & {num:number,tasks:Task[]}
export type Project=Item & {color:string,mode:number,deleted?:number,entries:Entry[]}
type Editor={p?:Project,e?:Entry,t?:Task,kind:number}
const pad=(n:number)=>String(n).padStart(2,'0')
const iso=(d:Date)=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
function shift(day:string,n:number){
 const d=new Date(day+'T12:00')
 d.setDate(d.getDate()+n)
 return iso(d)
}
const ttl=30*86400000
const colors=['#ae3020','#27665d','#955918','#78507c','#365a80','#88602e']
const statuses=['待办','已完成','已取消'],modes=['进行中','已归档','垃圾桶']
const moment=(t:Task)=>t.day+'T'+(t.time||'00:00')
function demo(day:string):Project[]{
 return ['产品设计','阅读计划','生活与运动'].map((title,i)=>({title,desc:['整理新版首页的交互与视觉方案','每天留一点时间阅读','保持运动，规律生活'][i],color:colors[i],mode:0,entries:
 ['首页改版','设计评审','每周阅读','户外运动'].slice(i?i+1:0,i?i+2:2).map((name,j)=>{
 const k=i?i+1:j
 return {title:name,num:j+1,desc:'',tasks:[{day,title:['梳理首页信息层级','团队设计评审','阅读《小王子》第三章','傍晚慢跑'][k],desc:['整理用户反馈，标注优先展示的内容','准备交互原型和讨论清单','摘录喜欢的句子','沿河轻松跑 3 公里'][k],time:['09:30','14:00','','18:30'][k],state:k===0?1:0}]}
 })}))
}
function DescriptionField({initial=''}:{initial?:string}){
 const limit=2000
 const [count,setCount]=useState(initial.replace(/\r\n?/g,'\n').length)
 return <>
   <label>描述<textarea name="desc" rows={4} maxLength={limit} defaultValue={initial}
     aria-describedby="desc-count" onChange={ev=>setCount(ev.currentTarget.value.length)}/></label>
   <small id="desc-count" className={count>=limit?'red':''}>{count}/{limit}</small>
 </>
}
function Description({value}:{value:string}){
 const [open,set]=useState(false)
 return value?<button className={open?'full':'clip'} onClick={()=>set(!open)}>{value}</button>:null
}
function App({initial,notice}:{initial:Snapshot,notice:string}){
 const [data,set]=useState(initial.projects),[today,now]=useState(()=>iso(new Date())),[day,date]=useState(today)
 const [view,go]=useState(0),[mode,filter]=useState(0),[index,select]=useState(-1)
 const [edit,show]=useState<Editor>(),[choice,choose]=useState(0),[event,pick]=useState(0)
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
     alert(error instanceof Conflict?'其他窗口已更新数据，本次修改未保存。将重新加载最新记录。':'无法确认写入，请检查本机服务并重新核对记录。')
     location.reload()
   }finally{
     busy.current=false
     setSaving(false)
   }
 }
 const active=data.filter(p=>!p.mode),list=data.filter(p=>p.mode===mode)
 const pos=Math.min(index,Math.max(0,list.length-1)),current=list[pos]
 const rows=active.flatMap(p=>p.entries.flatMap(e=>e.tasks.map(t=>({p,e,t}))))
 const isOverdue=(t:Task)=>day===today && t.day<today && t.state===0
 const daily=rows.filter(({t})=>t.day===day || isOverdue(t))
   .sort((a,b)=>a.e.num-b.e.num || moment(a.t).localeCompare(moment(b.t)))
 const done=daily.filter(r=>r.t.state===1).length
 const d=new Date(day+'T12:00'),month=day.slice(0,7),first=month+'-01'
 const start=shift(first,-((new Date(first+'T12:00').getDay()+6)%7))
 function move(n:number){if(view===2){d.setDate(1);d.setMonth(d.getMonth()+n);date(iso(d))}else date(shift(day,n))}
 function project(p?:Project){go(1);filter(0);select(Math.max(0,active.indexOf(p!)))}
 function add(p= view===1&&!mode?current:active.find(q=>q.entries.length)||active[0]){
 if(!p)return show({kind:0})
 choose(active.indexOf(p));pick(0)
 show({kind:p.entries.length?2:1,p})
 }
 function change(p:Project,m:number){
 if(m===3){if(confirm('永久删除「'+p.title+'」及所有内容？此操作无法撤销。')){save(data.filter(x=>x!==p));select(-1)}return}
 if(m===2&&!confirm('移入垃圾桶？30 天后将永久删除。'))return
 p.mode=m;p.deleted=m===2?Date.now():undefined
 save();select(-1)
 }
 const {kind,p,e,t}=edit||{}
 const locked=!!(p?.mode||t?.state)
 function submit(ev:FormEvent<HTMLFormElement>){
 ev.preventDefault()
 const form=new FormData(ev.currentTarget),get=(k:string)=>String(form.get(k)||'')
 const item={title:get('title').trim(),desc:get('desc')}
 if(kind===3&&t&&e){
 const n=Number(get('amount')),hours=get('unit')==='h',from=moment(t)
 for(const x of e.tasks){
 if(x.state||moment(x)<from||hours&&!x.time)continue
 if(hours){
 const total=Number(x.time.slice(0,2))+n
 x.day=shift(x.day,Math.floor(total/24));x.time=pad(total%24)+x.time.slice(2)
 }else x.day=shift(x.day,n)
 }
 }else if(!item.title)return alert('请输入标题')
 else if(kind===0){
 const color=get('color')
 if(data.some(q=>q!==p&&q.color===color))return alert('此颜色已被使用，请选择其他颜色')
 if(p)Object.assign(p,item,{color})
 else{const q={...item,color,mode:0,entries:[]};data.push(q);go(1);filter(0);select(active.length)}
 }else if(kind===1&&p){
 if(e)Object.assign(e,item)
 else if(p.entries.length<9999)p.entries.push({...item,num:p.entries.length+1,tasks:[]})
 else return alert('事件编号已达上限')
 project(p)
 }else if(kind===2){
 const parent=e||active[choice]?.entries[event]
 if(!parent)return
 const fields={...item,day:get('day'),time:get('time')}
 if(t)Object.assign(t,fields)
 else parent.tasks.push({...fields,state:0})
 if(view===0)date(fields.day)
 }
 save()
 }
 function toggle(t:Task,s:number){t.state=s;save()}
 function row(p:Project,e:Entry,t:Task,compact=false){
 return <div key={e.num+'-'+e.tasks.indexOf(t)} className={'row s'+t.state+(compact?' compact '+(t.day===today?'red':t.day<today?'past':''):'')}>
 {!compact&&<button className="badge" onClick={()=>show({kind:1,p,e})}>{e.num}</button>}
 <button disabled={!!p.mode} aria-label={t.state?'恢复待办':'标记完成'} className="circle" onClick={()=>toggle(t,t.state?0:1)}>{t.state===1?<Check size={14}/>:t.state===2?<X size={14}/>:null}</button>
 {compact&&<time>{t.day} {t.time}</time>}
 <button className="body" onClick={()=>show({kind:2,p,e,t})}><strong>{t.title}</strong>
 {!compact&&isOverdue(t)&&<small className="overdue">原定 {t.day} · 逾期 {(Date.parse(today)-Date.parse(t.day))/86400000} 天</small>}
 {!compact&&t.desc&&<small>{t.desc}</small>}</button>
 {!compact&&t.time&&<time><Clock3/>{t.time}</time>}
 {compact&&!p.mode&&!t.state&&<button title="延期" onClick={()=>show({kind:3,p,e,t})}><CalendarClock/></button>}
 </div>
 }
 function arrows(label:React.ReactNode,fn:(n:number)=>void){
 return <div className="flex arrows"><button aria-label="上一个" onClick={()=>fn(-1)}><ChevronLeft/></button>{label}<button aria-label="下一个" onClick={()=>fn(1)}><ChevronRight/></button></div>
 }
 const tabs=['每日待办','我的项目','月历']
 const empty=<section className="empty"><img src="./192.png?v=3" width="88" height="88" alt=""/><h2>从第一个项目开始</h2><p>创建项目，添加事件，再为事件安排每日节点。</p><div className="flex"><button className="primary" onClick={()=>show({kind:0})}><Plus/>新建项目</button>{!data.length&&<button className="outline" onClick={()=>save(demo(day))}>载入示例项目</button>}</div></section>
 return <>
 <header><nav><b><img src="./192.png?v=3" width="38" height="38" alt=""/>Everyday</b><div className="tabs">{[ListChecks,Layers,CalendarDays].map((Icon,i)=><button key={i} className={view===i?'on':''} onClick={()=>{go(i);filter(0);select(-1)}}><Icon/>{tabs[i]}</button>)}</div>
 <button className="primary" onClick={()=>view===1?show({kind:0}):add()}><Plus/>新建{view===1||!active.length?'项目':active.some(q=>q.entries.length)?'节点':'事件'}</button></nav></header>
 <main inert={saving}>
 {notice&&<p role="status">{notice}</p>}
 {offline&&<p role="alert">无法连接 SQLite，请重新启动 Everyday 后刷新。</p>
 }
 <div className="flex spread"><h1>{tabs[view]}</h1>{!view&&<button className="outline print" onClick={()=>window.print()}><Printer/>打印</button>}</div>
 {view!==1?<div className="toolbar flex">
 {arrows(<label>{Number(month.slice(0,4))}年{d.getMonth()+1}月{!view&&d.getDate()+'日 周'+'日一二三四五六'[d.getDay()]}<input aria-label="日期" type="date" value={day} onClick={ev=>ev.currentTarget.showPicker?.()} onChange={ev=>ev.target.value&&date(ev.target.value)}/></label>,move)}
 <button className="outline" onClick={()=>date(today)}>今天</button>
 {!view&&<span className="progress">已完成 <b>{done} / {daily.length}</b><progress value={done} max={daily.length||1}/></span>}
 </div>:<div className="toolbar flex">{modes.map((m,i)=><button key={m} className={mode===i?'on':''} onClick={()=>{filter(i);select(-1)}}>{m} {data.filter(x=>x.mode===i).length}</button>)}</div>}
 {view===0&&(!active.length?empty:!daily.length?<section className="empty"><CalendarDays size={36}/><h2>这一天还没有安排</h2><button className="primary" onClick={()=>add()}>添加安排</button></section>:active.map((p,i)=>{
 const items=daily.filter(r=>r.p===p)
 return items.length?<section key={i} style={{'--color':p.color} as React.CSSProperties}><div className="head flex"><button onClick={()=>project(p)}><i/>{p.title}</button><span>{items.length}</span><button title="新增节点" onClick={()=>add(p)}><Plus/></button></div>{items.map(r=>row(p,r.e,r.t))}</section>:null
 }))}
 {view===1&&(!list.length?mode?<section className="empty">暂无项目</section>:empty:
 index===-1?<section className="project-list" aria-label={modes[mode]+'项目列表'}>
 {list.map((item,i)=><button key={i} onClick={()=>select(i)}>
   <i style={{background:item.color}}/><strong>{item.title}</strong><ChevronRight/>
 </button>)}
 </section>:<article style={{'--color':current.color} as React.CSSProperties}>
 <button className="back-list" onClick={()=>select(-1)}><ChevronLeft/>返回项目列表</button>
 <section key={data.indexOf(current)}><div className="flex spread wrap">{arrows(<strong style={{color:current.color}}>{current.title}</strong>,n=>select((pos+n+list.length)%list.length))}
 <div className="flex actions">{pos+1} / {list.length}
 {!mode?<><button title="编辑项目" onClick={()=>show({kind:0,p:current})}><Pencil/></button><button title="归档" onClick={()=>change(current,1)}><Archive/></button></>:<button onClick={()=>change(current,0)}><RotateCcw/>恢复</button>}
 <button title="删除项目" onClick={()=>change(current,mode===2?3:2)}><Trash2/></button></div></div>
 <Description value={current.desc}/>
 {mode===2&&<p>将在 {iso(new Date(current.deleted!+ttl))} 永久删除</p>}
 {!mode&&<button className="outline new" onClick={()=>show({kind:1,p:current})}><Plus/>新增事件</button>}</section>
 {current.entries.map(en=><section key={data.indexOf(current)+'-'+en.num}><div className="flex spread"><button className="event" onClick={()=>show({kind:1,p:current,e:en})}><span className="badge">{en.num}</span>{en.title}</button>{!mode&&<button onClick={()=>show({kind:2,p:current,e:en})}><Plus/>新增节点</button>}</div><Description value={en.desc}/>
 {[...en.tasks].sort((a,b)=>moment(b).localeCompare(moment(a))).map(x=>row(current,en,x,true))}</section>)}</article>)}
 {view===2&&<section className="grid">{Array.from('一二三四五六日').map(s=><b key={s}>{s}</b>)}{Array.from({length:42},(_,i)=>{
 const v=shift(start,i)
 return <button key={v} className={v===today?'today':v.startsWith(month)?'':'muted'} onClick={()=>{date(v);go(0)}}><strong>{Number(v.slice(-2))}</strong><div>{active.map((q,j)=>q.entries.filter(en=>en.tasks.some(x=>x.day===v)).map(en=><span key={j+'-'+en.num} title={q.title+' · '+en.title} style={{background:q.color,color:'#'+(0xffffff^parseInt(q.color.slice(1),16)).toString(16).padStart(6,'0')}}>{en.num}</span>))}</div></button>
 })}</section>}
 <p className="storage">{saving?"正在保存…":offline?"本机服务未连接":"本机存储 · SQLite"}</p>
 </main>
 {edit&&kind!==undefined&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>show(undefined)}>
 <form inert={saving} onSubmit={submit}>
 <div className="flex spread"><h2>{kind===3?'延期安排':(locked?'查看':[p,e,t][kind]?'编辑':'新建')+['项目','事件','节点'][kind]} {kind===1&&'#'+(e?.num??p!.entries.length+1)}</h2><button type="button" aria-label="关闭" onClick={()=>show(undefined)}><X/></button></div>
 {kind===3?<><p>从「{t?.title}」开始，顺延该事件中同一时间及之后的待办。按小时延期时，未设时间的节点保持不变。</p><div className="flex"><input type="number" name="amount" min="1" max="9999" defaultValue="1" required/><select name="unit"><option value="d">天</option><option value="h">小时</option></select></div></>:<>
 {kind===2&&!e&&<div className="flex"><label>项目<select value={choice} onChange={ev=>{choose(+ev.target.value);pick(0)}}>{active.map((q,i)=><option key={i} value={i} disabled={!q.entries.length}>{q.title}</option>)}</select></label><label>事件<select value={event} onChange={ev=>pick(+ev.target.value)}>{active[choice].entries.map((en,i)=><option key={i} value={i}>#{en.num} {en.title}</option>)}</select></label></div>}
 {kind===2&&e&&<p>{p?.title} / #{e.num} {e.title} · {statuses[t?.state||0]}</p>}
 <fieldset disabled={locked}>
 <label>标题<input name="title" autoFocus required maxLength={50} defaultValue={[p,e,t][kind]?.title}/></label>
 {kind===0&&<label>项目颜色<input name="color" type="color" defaultValue={p?.color||colors.find(c=>!data.some(q=>q.color===c))||'#'+Math.floor(Math.random()*16777216).toString(16).padStart(6,'0')}/></label>}
 {kind===2&&<div className="flex"><label>日期<input type="date" name="day" required defaultValue={t?.day||day}/></label><label>时间（可选）<input type="time" name="time" defaultValue={t?.time}/></label></div>}
 <DescriptionField initial={[p,e,t][kind]?.desc}/>
 </fieldset></>}
 <footer className="flex">{t&&!p?.mode&&kind===2&&(t.state?<button type="button" onClick={()=>toggle(t,0)}>恢复待办</button>:<><button type="button" onClick={()=>toggle(t,2)}>取消节点</button><button type="button" onClick={()=>toggle(t,1)}>标记完成</button></>)}
 {!locked&&<button className="primary">{kind===3?'确认延期':'保存'}</button>}</footer>
 </form></dialog>}
 </>
}
const root=createRoot(document.getElementById('root')!)
initialize().then(({current,notice})=>root.render(<App initial={current} notice={notice}/>))
.catch(()=>root.render(<main><section><h2>无法加载本机数据</h2><p>请启动 Everyday 后重试。如果正在迁移旧版数据，请保留浏览器中的站点数据。</p><button className="primary" onClick={()=>location.reload()}>重新连接</button></section></main>))
if(import.meta.env.MODE!=='mac'&&import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
