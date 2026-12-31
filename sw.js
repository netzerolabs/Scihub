// Cache only the public application. Never store API responses, files or tokens here.
const prefix='scihub-ui-'+self.registration.scope+'-'
const version=prefix+'v2.1'
const assets=['./','index.html','app.js','marc.js','style.css','ui.css','ui.js','qr.js','books.svg','pdf.mjs','pdf.worker.mjs','epub.mjs']
const urls=assets.map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(urls))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!urls.includes(e.request.url))return
 e.respondWith((async()=>{
  const cache=await caches.open(version)
  try{
   const response=await fetch(e.request)
   if(response.ok)await cache.put(e.request,response.clone())
   return response
  }catch{return await cache.match(e.request)||Response.error()}
 })())
})
