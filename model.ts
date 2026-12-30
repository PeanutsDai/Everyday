export type Item={title:string,desc:string,deleted?:number}
export type Task=Item & {id?:string,day:string,time:string,state:number}
export type Group=Item & {num:number,tasks:Task[]}
export type Entry=Item & {num:number,groups:Group[],nextGroup:number}
export type Project=Item & {color:string,mode:number,entries:Entry[],nextEntry:number}
export type Path={p:Project,e?:Entry,g?:Group,t?:Task}
export const ttl=30*86400000
export const live=(x:Item)=>!x.deleted
export const code=(e:Entry,g:Group)=>e.num+'.'+g.num
export const zero=(e:Item,tasks:Task[]=[]):Group=>({num:0,title:e.title,desc:e.desc,tasks})

// Only migrate legacy entries. An existing empty groups array means 0 was removed.
export function normalize(projects:Project[],clock=Date.now()){
 let changed=false
 function clean<T extends Item>(items:T[]){
   return items.filter(x=>{
     if(x.deleted && x.deleted+ttl<=clock){changed=true;return false}
     return true
   })
 }
 for(const p of projects){
   p.nextEntry??=p.entries.reduce((n,e)=>Math.max(n,e.num+1),1)
   p.entries=clean(p.entries)
   for(const e of p.entries){
     const old=e as Entry & {tasks?:Task[]}
     if(!e.groups && Array.isArray(old.tasks)){
       e.groups=[zero(e,old.tasks)]
       delete old.tasks
       changed=true
     }
     e.nextGroup??=e.groups.reduce((n,g)=>Math.max(n,g.num+1),1)
     e.groups=clean(e.groups)
     for(const g of e.groups){
       g.tasks=clean(g.tasks)
       if(!g.num){g.title=e.title;g.desc=e.desc}
     }
   }
 }
 return changed
}

export function trashItems(projects:Project[]){
 const items:Path[]=[]
 for(const p of projects){
   if(p.deleted)items.push({p})
   for(const e of p.entries){
     if(e.deleted)items.push({p,e})
     for(const g of e.groups){
       if(g.deleted)items.push({p,e,g})
       for(const t of g.tasks)if(t.deleted)items.push({p,e,g,t})
     }
   }
 }
 return items.sort((a,b)=>target(b).deleted!-target(a).deleted!)
}
export const target=({p,e,g,t}:Path)=>t??g??e??p
export function purge(projects:Project[],{p,e,g,t}:Path){
 if(t)g!.tasks=g!.tasks.filter(x=>x!==t)
 else if(g)e!.groups=e!.groups.filter(x=>x!==g)
 else if(e)p.entries=p.entries.filter(x=>x!==e)
 else return projects.filter(x=>x!==p)
 return projects
}
