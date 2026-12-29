import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'

const root = fileURLToPath(new URL('.', import.meta.url))
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.png':'image/png','.webmanifest':'application/manifest+json'}

function valid(projects) {
  const item = x => typeof x?.title === 'string' && typeof x.desc === 'string'
  return Array.isArray(projects) && projects.every(p =>
    item(p) && /^#[0-9a-f]{6}$/i.test(p.color) && [0,1,2].includes(p.mode) &&
    (p.mode !== 2 || Number.isFinite(p.deleted)) &&
    Array.isArray(p.entries) && p.entries.every((e,i) =>
      item(e) && e.num === i+1 && Array.isArray(e.tasks) && e.tasks.every(t =>
        item(t) && typeof t.day === 'string' && typeof t.time === 'string' && [0,1,2].includes(t.state))))
}

export function start(directory=resolve(root,'data'),port=4173) {
  mkdirSync(directory,{recursive:true,mode:0o700})
  const db = new DatabaseSync(resolve(directory,'everyday.sqlite'))
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS workspace (
      id INTEGER PRIMARY KEY CHECK(id=1),
      revision INTEGER NOT NULL,
      projects TEXT NOT NULL CHECK(json_valid(projects))
    ) STRICT;
    INSERT OR IGNORE INTO workspace VALUES(1,0,'[]');`)
  const select=db.prepare('SELECT revision,projects FROM workspace WHERE id=1')
  const update=db.prepare('UPDATE workspace SET projects=?,revision=revision+1 WHERE id=1 AND revision=?')
  function read(){
    const row=select.get()
    const projects=JSON.parse(row.projects)
    const kept=projects.filter(p=>p.mode!==2 || Date.now()-p.deleted<30*86400000)
    if(kept.length!==projects.length){
      update.run(JSON.stringify(kept),row.revision)
      return read()
    }
    return {revision:row.revision,projects}
  }
  const server=createServer(async(req,res)=>{
    const send=(status,body='',type='text/plain')=>{
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Frame-Options':'DENY',
        'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"})
      res.end(body)
    }
    try {
      const host='localhost:'+server.address().port
      if(req.headers.host!==host || (req.headers.origin && req.headers.origin!=='http://'+host))return send(403)
      const path=req.url.split('?')[0]
      if(path==='/api/projects'){
        if(req.method==='PUT'){
          if(req.headers['content-type']!=='application/json'||req.headers.origin!=='http://'+host)return send(403)
          let raw=''
          req.setEncoding('utf8')
          for await(const chunk of req){
            raw+=chunk
            if(raw.length>32*1024*1024)return send(413)
          }
          const {revision,projects}=JSON.parse(raw)
          if(!Number.isSafeInteger(revision)||!valid(projects))return send(400)
          if(!update.run(JSON.stringify(projects),revision).changes)return send(409)
        }else if(req.method!=='GET')return send(405)
        return send(200,JSON.stringify(read()),'application/json')
      }
      if(req.method!=='GET'||!/^\/(?:assets\/[\w.-]+\.(?:css|js)|sw\.js|manifest\.webmanifest|192\.png|512\.png|index\.html)?$/.test(path))return send(404)
      const file=path==='/'?'index.html':path.slice(1)
      send(200,readFileSync(resolve(root,'dist',file)),types[extname(file)])
    } catch(err){
      send(err.code==='ENOENT'?404:err instanceof SyntaxError?400:500)
    }
  })
  server.on('close',()=>db.close())
  return server.listen(port,'localhost')
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  process.umask(0o077)
  start().on('listening',()=>{
    const url='http://localhost:4173/?sqlite=1'
    console.log('Everyday SQLite · '+url)
    if(process.argv.includes('--open'))execFile('open',[url])
  })
}
