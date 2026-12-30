import {L} from './preferences'
import {normalize,type Project} from './model'

export type Snapshot={revision:number,projects:Project[]}
export class Conflict extends Error {}

export async function request(snapshot?:Snapshot):Promise<Snapshot>{
  const current=await exchange(snapshot)
  if(normalize(current.projects))return exchange(current)
  return current
}

async function exchange(snapshot?:Snapshot):Promise<Snapshot>{
  if(import.meta.env.MODE==='mac'){
    const bridge=(window as any).webkit.messageHandlers.workspace
    const result=await bridge.postMessage(snapshot||null)
    if(result.conflict)throw new Conflict()
    return result as Snapshot
  }
  const response=await fetch('/api/projects',{
    cache:'no-store',
    ...(snapshot && {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)})
  })
  if(response.status===409)throw new Conflict()
  if(!response.ok)throw new Error('SQLite 请求失败')
  return response.json()
}

export async function initialize(){
  let current=await request()
  let notice=''
  if(import.meta.env.MODE==='mac')return {current,notice}
  const key='everyday.v1'
  let raw:string|null
  try{raw=localStorage.getItem(key)}
  catch{return {current,notice:L('无法检查浏览器中的旧版数据，请检查站点存储权限。','Cannot check previous data. Check browser storage permissions.')}}
  if(raw){
    const projects=JSON.parse(raw)
    if(!Array.isArray(projects))throw new Error('旧数据格式异常')
    if(projects.length){
      if(current.revision===0){
        current=await request({revision:0,projects})
        notice=L('旧版数据已迁移到本机 SQLite。','Previous data migrated to local SQLite.')
      }else if(JSON.stringify(projects)!==JSON.stringify(current.projects)){
        return {current,notice:L('此浏览器另有旧版数据，未覆盖 SQLite。请先保留浏览器数据，联系开发者合并。','This browser has separate records. SQLite remains unchanged. Keep your browser data and contact the developer to merge it.')}
      }
    }
    // Only retire the legacy key after the server acknowledges the transaction.
    if(localStorage.getItem(key)===raw)localStorage.removeItem(key)
  }
  return {current,notice}
}
