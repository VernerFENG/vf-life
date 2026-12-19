export const weekdays=['周一','周二','周三','周四','周五','周六','周日']
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())
export const dayOf=(s:string)=>new Date(s+'T12:00:00Z')
export function shift(s:string,delta:number){
 const d=dayOf(s);d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10)
}
export const dow=(s:string)=>(dayOf(s).getUTCDay()+6)%7
export const monday=(s:string)=>shift(s,-dow(s))
export const md=(s:string)=>Number(s.slice(5,7))+'月'+Number(s.slice(8))+'日'
export const monthStart=(s:string)=>s.slice(0,8)+'01'
export function moveMonth(s:string,n:number){
 const d=dayOf(monthStart(s));d.setUTCMonth(d.getUTCMonth()+n)
 const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()
 d.setUTCDate(Math.min(last,Number(s.slice(8))))
 return d.toISOString().slice(0,10)
}
export function cells(s:string){
 const start=monthStart(s), first=monday(start),end=shift(moveMonth(start,1),-1)
 const count=Math.ceil((dow(start)+Number(end.slice(8)))/7)*7
 return Array.from({length:count},(_,i)=>shift(first,i))
}
