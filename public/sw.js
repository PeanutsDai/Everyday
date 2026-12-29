const version='everyday-1'
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(version)
 const html=await fetch('/',{cache:'reload'})
 const assets=Array.from((await html.clone().text()).matchAll(/"(\/assets\/[^"]+)"/g),m=>m[1])
 await c.addAll([...assets,'/192.png?v=3','/512.png?v=3','/manifest.webmanifest'])
 await c.put('/',html)
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('everyday-')&&name!==version)await caches.delete(name);await self.clients.claim()})())
self.onfetch=e=>{
 if(new URL(e.request.url).pathname.startsWith('/api/'))return
 if(e.request.method==='GET' && new URL(e.request.url).origin===location.origin)
 e.respondWith(caches.open(version).then(c=>c.match(e.request,{ignoreVary:true})).then(hit=>hit||fetch(e.request)))
}
