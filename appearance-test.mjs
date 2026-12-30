import {chromium} from 'playwright'
import {start} from './server.mjs'
import {once} from 'node:events'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'everyday-layout-'))
const server=start(dir,0)
await once(server,'listening')
const url='http://localhost:'+server.address().port
const browser=await chromium.launch({channel:'chrome'})
console.log(dir)
try{
const p=await browser.newPage({viewport:{width:1080,height:800},colorScheme:'light'})
p.setDefaultTimeout(4500)
p.on('pageerror',console.error)
const set=(key,v)=>p.locator('.preferences select').nth(key).selectOption(v)
const click=name=>p.getByRole('button',{name,exact:true}).first().click()
const shot=name=>p.screenshot({path:join(dir,name+'.png')})
const pdf=async name=>{
 const b=await p.pdf({format:'A4',preferCSSPageSize:true,path:join(dir,name+'.pdf')})
 const pages=b.toString('latin1').match(/\/Type\s*\/Page\b/g).length
 console.log(name,pages)
 return pages
}
await p.clock.setFixedTime(new Date(2027,3,18,12))
await p.goto(url)
await click('载入示例项目')
await p.locator('.subject').first().waitFor()
await shot('day')
await set(0,'en')
await set(1,'dark')
await p.reload()
await click('Projects')
assert.equal(await p.locator('html').getAttribute('data-theme'),'dark')
await click('产品设计')
await shot('dark')
await click('Add task')
assert.equal(await p.locator('dialog h2').innerText(),'New Task')
await click('Close')
await click('Calendar')
await shot('month')
await click('Week')
assert.equal(await p.locator('.week-day').count(),7)
await shot('week-dark')
await click('Month')
await set(1,'system')
await p.emulateMedia({colorScheme:'dark'})
await p.waitForSelector('html[data-theme=dark]')
await p.emulateMedia({colorScheme:'light'})
await p.waitForSelector('html[data-theme=light]')
await p.setViewportSize({width:375,height:800})
for(const tab of ['Daily','Calendar','Projects']){
 await click(tab)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}
await click('Daily')
await shot('mobile')
const api=url+'/api/projects'
const get=()=>p.request.get(api).then(r=>r.json())
const put=async snapshot=>{
 assert.equal((await p.request.put(api,{headers:{Origin:url},data:snapshot})).status(),200)
 await p.reload()
 await p.locator('.row').first().waitFor()
}
const examples=[
 ['整理用户反馈','把近一周的访谈笔记按主题归类，标出反复出现的问题。'],
 ['梳理首页信息层级','对照用户最常用的三个操作，确认哪些信息需要优先展示。'],
 ['准备交互原型','补齐空白、加载和出错三种状态，检查手机上的文字换行。'],
 ['团队设计评审','与研发同事确认实现范围，记录需要补充的交互说明。'],
 ['阅读《小王子》第三章','记录小王子对飞机的提问，回顾他与飞行员相遇时的对话。'],
 ['摘录喜欢的句子','挑选两段印象深刻的文字，写下自己的理解。'],
 ['准备读书会提纲','整理关于友谊和责任的讨论问题。'],
 ['午间散步','沿河边步道走一圈，留出十分钟休息。'],
 ['傍晚慢跑','沿河轻松跑三公里，结束后做拉伸。'],
 ['整理运动记录','记下本周的跑步距离与感受，安排下一次训练。']
]
const snapshot=await get()
let n=0
for(const project of snapshot.projects)for(const e of project.entries){
 const g=e.groups[0]
 g.tasks=Array.from({length:n<4?2:3},(_,i)=>({...g.tasks[0],title:examples[n][0],desc:examples[n][1],time:['09:00','09:30','10:00','14:00','','','','12:30','18:30','20:00'][n++]}))
}
assert.equal(n,10)
await put(snapshot)
await click('Calendar')
await click('Week')
assert.equal(await p.locator('.week-item').count(),4)
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await set(0,'zh')
await shot('week-mobile')
await p.setViewportSize({width:1060,height:760})
await shot('week')
await click('每日待办')
await set(1,'dark')
await set(0,'zh')
assert.equal(await pdf('ten'),1)
await set(0,'en')
assert.equal(await pdf('english'),1)
const long=await get()
long.projects[0].entries[0].groups[0].tasks[0].desc='长'.repeat(1992)+'FINALEND'
await put(long)
await pdf('long')
}finally{await browser.close();server.close()}
