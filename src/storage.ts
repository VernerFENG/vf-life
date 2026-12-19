// Each deployment uses its own browser-local namespace. Nothing is sent to a server.
const base = new URL('./', document.baseURI).pathname
const namespace = 'vf-life-share:'+base+':'
const defaults: Record<string,Record<string, unknown>> = {
 '/api/list':{rev:0,items:[]},
 '/api/schedule':{rev:0,tasks:[],weeks:{},days:{}},
}
function read(path:string) {
 const raw = localStorage.getItem(namespace+path)
 return raw===null ? structuredClone(defaults[path]) : JSON.parse(raw)
}
const reply = (data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}})
export async function localRequest(path:string, options:RequestInit={}):Promise<Response> {
 if(!(path in defaults)) return reply({},404)
 try {
  const before=read(path)
  if(options.method==='POST'){
   if(typeof options.body!=='string')return reply({},400)
   const content=JSON.parse(options.body)
   if(before.rev!==content.rev)return reply(before,409)
   const rev=before.rev+1
   const after={...content,rev}
   localStorage.setItem(namespace+path,JSON.stringify(after))
   return reply({rev})
  }
  return reply(before)
 }catch {return reply({error:'storage-unavailable'},507)}
}
export function downloadBackup(){
 const backup={format:'vf-life-share-1',exportedAt:new Date().toISOString(),wishes:read('/api/list'),schedule:read('/api/schedule')}
 const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='vf-life-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
