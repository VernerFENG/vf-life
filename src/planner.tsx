import {localRequest} from './storage'
import {useState,useRef,useEffect,type ReactNode} from 'react'
import {ChevronLeft,ChevronRight,Check,Plus,CalendarDays,PencilLine,BookOpen,Utensils,Dumbbell,X,ChevronDown,Trash2,CheckCheck,Star,CalendarRange,NotebookPen} from 'lucide-react'
import {today,md,monday,moveMonth,cells,shift,weekdays,dow} from './days'
type Task={id:string,title:string,note:string,date:string,time:string,done:boolean,wish:string}
type Diary={meals:string[],workout:string,result:string,wins:string,growth:string,next:string}
type Week={focus:string,review:string}
type State={rev:number,tasks:Task[],days:Record<string,Diary>,weeks:Record<string,Week>}
type Props={space:number,go:(n:number)=>void,wishes:{id:string,title:string}[],link:string,unlink:()=>void,dock:ReactNode}
const fresh=():Diary=>({meals:['','','',''],workout:'',result:'',wins:'',growth:'',next:''})
const blank={focus:'',review:''}
const sections=['饮食记录','训练计划','成功日记']
const icons=[Utensils,Dumbbell,BookOpen]
const mealNames=['早餐','午餐','晚餐','加餐与饮水']
const prompts=['今日成就','成长积累','明日期待']
const keys=['wins','growth','next'] as const
const key=(x:Diary,i:number)=>i===0?x.meals.some(v=>v.trim()):i===1?!!(x.workout.trim()||x.result.trim()):!!(x.wins.trim()||x.growth.trim()||x.next.trim())
const isFilled=(x:Diary)=>sections.some((_,i)=>key(x,i))
function freshTask(date:string):Task{return {id:'',title:'',note:'',date,time:'',done:false,wish:''}}
export default function Planner({space,go,wishes,link,unlink,dock}:Props){
 const [s,set]=useState<State>({rev:-1,tasks:[],weeks:{},days:{}})
 const [date,D]=useState(today),[task,T]=useState(()=>freshTask(today())),[modal,M]=useState(''),[day,H]=useState(fresh),[week,W]=useState(blank)
 const [idx,I]=useState(0),[busy,B]=useState(false),[err,E]=useState(''),[toast,say]=useState(''),[ready,R]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null),lock=useRef(false),timer=useRef<any>(null),opening=useRef(false)
 const start=monday(date),days=Array.from({length:7},(_,i)=>shift(start,i)),todayKey=today()
 const weekData=s.weeks[start]||blank,diary=s.days[date]||fresh(),weekTasks=s.tasks.filter(x=>days.includes(x.date)),count=weekTasks.filter(t=>t.done).length
 const lines=task.title.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 const title=['','','每周计划','每日记录'][space]||'日历'
 const fetchPlan=async()=>{
  try{const res=await localRequest('/api/schedule',{cache:'no-store'});if(!res.ok)throw 0
   const p=await res.json() as State
   if(!lock.current&&!dialog.current?.open){set(old=>old.rev<=p.rev?p:old);E('');R(true)}
  }catch{E('读取失败，请检查浏览器是否允许保存数据后重试。')}
 }
 useEffect(()=>{fetchPlan();function refresh(){if(!document.hidden&&!dialog.current?.open)fetchPlan()}
 document.addEventListener('visibilitychange',refresh);window.addEventListener('online',refresh)
 return()=>{document.removeEventListener('visibilitychange',refresh);window.removeEventListener('online',refresh);clearTimeout(timer.current);document.body.style.overflow=''}},[])
 useEffect(()=>{if(modal){if(!dialog.current?.open)dialog.current?.showModal();document.body.style.overflow='hidden'}else{dialog.current?.close();document.body.style.overflow=''}},[modal])
 useEffect(()=>{if(ready&&link&&!opening.current){opening.current=true;const x=wishes.find(w=>w.id===link);T({...freshTask(date),title:x?.title||'',wish:link});M('task');unlink()}},[ready,link])
 function open(m:string){M(m);E('');say('')}
 function close(){if(!busy){M('');E('')}}
 function notify(msg:string){clearTimeout(timer.current);say(msg);timer.current=setTimeout(()=>say(''),2200)}
 async function save(state:State,msg:string,after?:()=>void){
  if(lock.current||s.rev<0)return
  lock.current=true;B(true);E('')
  try{
   const r=await localRequest('/api/schedule',{method:'POST',headers:{'Content-Type':'application/json','x-wishes':'1'},body:JSON.stringify(state)})
   if(r.status===409){E('另一页面有更新。请先复制正在编辑的文字，关闭后刷新再试。');return}
   if(!r.ok)throw Error([400,413].includes(r.status)?'记录过长，请缩短内容。':'保存失败，请重试。')
   const result=await r.json() as {rev:number}
   if(!result.rev)throw 0
   set({...state,rev:result.rev});M('');notify(msg);after?.()
  }catch(e){E(e instanceof Error&&e.message.startsWith('记录')?e.message:'保存未确认，请先保留内容并检查浏览器存储权限。')}
  finally{B(false);lock.current=false}
 }
 const disabled=busy||!ready
 function jump(n:number,d:string){D(d);go(n);window.scrollTo(0,0)}
 function move(n:number){D(space===1?moveMonth(date,n):shift(date,space===2?n*7:n))}
 function add(d:string){T(freshTask(d));open('task')}
 function log(i:number){I(i);H({...diary,meals:[...diary.meals]});open('day')}
 function saveTask(){
  if(!task.date||!lines.length||lines.some(x=>x.length>250))return E('请填写日期和计划，每项最多 250 字。')
  const tasks=task.id?s.tasks.map(t=>t.id===task.id?{...task,title:task.title.trim()}:t):[...s.tasks,...lines.map(title=>({...task,id:crypto.randomUUID(),title}))]
  save({...s,tasks},'计划已保存',()=>{D(task.date);window.scrollTo(0,0)})
 }
 function saveDay(){
  const days={...s.days}
  if(isFilled(day))days[date]=day
  else delete days[date]
  save({...s,days},'已保存'+sections[idx])
 }
 const year=date.slice(0,4)
 const caption=space===1?year+' 年 '+Number(date.slice(5,7))+' 月':space===2?md(start)+' – '+md(days[6]):md(date)+' · '+weekdays[dow(date)]
 function tasksAt(d:string){return s.tasks.filter(x=>x.date===d).sort((a,b)=>(a.time||'00:00').localeCompare(b.time||'00:00'))}
 function renderTask(t:Task){
 const wish=wishes.find(w=>w.id===t.wish)
 return <div className="task" key={t.id}>
 <button className="toggle" aria-label={(t.done?'取消完成':'完成')+t.title} disabled={busy} onClick={()=>save({...s,tasks:s.tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x)},t.done?'已取消完成':'计划已完成')}><span className={'circle '+(t.done?'checked':'')}>{t.done&&<Check size={16}/>}</span></button>
 <button className="taskTitle" onClick={()=>{T(t);open('task')}}><span className={t.done?'strike':''}>{t.time&&<em>{t.time}</em>}{t.title}</span>{wish&&<small>关联愿望 · {wish.title}</small>}{t.note&&<small>{t.note}</small>}</button></div>
 }
 function agenda(d:string){
 const a=tasksAt(d),log=s.days[d]||fresh()
 return <section key={d} className={'agenda '+(todayKey===d?'current':'')}>
 <div className="between"><button className="dayLink" onClick={()=>jump(3,d)}>{weekdays[dow(d)]} <span>{md(d)}</span>{d===todayKey&&<em>今天</em>}</button>
 <button disabled={disabled} aria-label={d+' 添加计划'} className="plus" onClick={()=>add(d)}><Plus size={19}/>{space===1?'添加计划':''}</button></div>
 {a.map(renderTask)}
 {isFilled(log)&&<button className="logSummary" onClick={()=>jump(3,d)}>{sections.map((section,i)=>key(log,i)?<span key={i}>{section}</span>:null)}<ChevronRight size={16}/></button>}
 {log.workout&&<button className="workoutSummary" onClick={()=>jump(3,d)}><Dumbbell size={16}/>{log.workout}</button>}
 {space===1&&<button className="dailyLink" onClick={()=>jump(3,d)}><NotebookPen size={17}/>查看或填写当日记录<ChevronRight size={16}/></button>}
 </section>
 }
 return <>
 <header><h1><img src="./vf.svg" alt=""/>{title}</h1><button className="primary planAdd" disabled={disabled} onClick={()=>add(date)}><Plus size={18}/>添加计划</button></header>
 <div className="range">
 <div>{space!==1&&<small>{space===2&&days[0].slice(0,4)!==days[6].slice(0,4)?start.slice(0,4)+' – '+days[6].slice(0,4):year} 年</small>}<h2>{caption}</h2></div>
 <div className="arrows"><button aria-label="上一页" onClick={()=>move(-1)}><ChevronLeft size={20}/></button><button onClick={()=>D(today())}>{space===2?'本周':'今天'}</button><button aria-label="下一页" onClick={()=>move(1)}><ChevronRight size={20}/></button></div></div>
 {!modal&&err&&<div className="warning">{err}<button onClick={fetchPlan}>刷新</button></div>}
 {!ready&&!err&&<p>正在读取记录…</p>}
 {ready&&space===1&&<>
 <section className="calendar"><div className="month">{weekdays.map(w=><small key={w}>{w.slice(1)}</small>)}
 {cells(date).map(d=><button key={d} aria-label={d} aria-pressed={d===date} className={(d===todayKey?'today ':'')+(date.slice(0,7)!==d.slice(0,7)?'dim':'')} onClick={()=>D(d)}><span>{Number(d.slice(8))}</span><b>{tasksAt(d).length>0&&<i/>}{s.days[d]&&<i className="gold"/>}</b></button>)}</div>
 <div className="legend"><i/>计划<i className="gold"/>每日记录<button onClick={()=>jump(2,date)}>查看这一周 <ChevronRight size={15}/></button></div></section>
 {agenda(date)}
 </>}
 {ready&&space===2&&<>
 <section className="focus"><div className="between"><b>本周重点</b><button aria-label="编辑本周重点和复盘" onClick={()=>{W(weekData);open('week')}}><PencilLine size={18}/>编辑</button></div>
 <button className="focusText" onClick={()=>{W(weekData);open('week')}}>{weekData.focus||'写下这一周最想完成的事…'}</button>
 <div className="weekCount">完成 {count} / {weekTasks.length} 项计划</div><div className="track"><i style={{width:(weekTasks.length?count/weekTasks.length*100:0)+'%'}}/></div></section>
 <div className="weekGrid">{days.map(agenda)}
 <section className="agenda"><button className="review" onClick={()=>{W(weekData);open('week')}}><b>周复盘</b><span>{weekData.review||'记录收获和下周的调整…'}</span></button></section></div>
 </>}
 {ready&&space===3&&<>
 <div className="strip">{days.map((d,i)=><button key={d} aria-pressed={date===d} onClick={()=>D(d)}><small>{weekdays[i].slice(1)}</small>{Number(d.slice(8))}</button>)}</div>
 {tasksAt(date).length>0&&<section className="agenda"><b>当日计划</b>{tasksAt(date).map(renderTask)}</section>}
 <div className="dayGrid">{sections.map((section,i)=>{
 const Icon=icons[i], populated=key(diary,i)
 const rows=i===0?diary.meals.map((m,j)=>[mealNames[j],m]):i===1?[['训练安排',diary.workout],['实际完成',diary.result]]:keys.map((k,j)=>[prompts[j],diary[k]])
 return <section className="agenda record" key={section}><button onClick={()=>log(i)}><span className={'ico c'+[0,2,3][i]}><Icon size={21}/></span><b>{section}</b>{populated?<PencilLine size={18}/>:<Plus size={20}/>}</button>
 <button className="recordText" onClick={()=>log(i)}>{populated?rows.filter(r=>r[1].trim()).map(([k,v])=><span key={k}><small>{k}</small>{v}</span>):['记录三餐、加餐和饮水','安排动作、组数、次数和重量','写下今日成就、成长积累与明日期待'][i]}</button></section>})}</div>
 </>}
 {dock}
 {toast&&<div className="toast" role="status">{toast}</div>}
 <dialog ref={dialog} onCancel={e=>{e.preventDefault();close()}}>
 <div className="panel"><div className="head"><h2>{modal==='week'?'本周重点与复盘':modal==='day'?sections[idx]:modal==='delete'?'删除这项计划？':task.id?'编辑计划':'添加计划'}</h2><button aria-label="关闭" onClick={close}><X size={21}/></button></div>
 {modal==='task'&&<>
 <label>{task.id?'计划':'计划 · 每行一项'}<textarea rows={2} maxLength={task.id?250:15000} placeholder="例如，整理样机测试记录" value={task.title} onChange={e=>T({...task,title:task.id?e.target.value.replace(/\n/g,' '):e.target.value})}/></label>
 <div className="fields"><label>日期<input type="date" required min="1000-01-01" max="9999-12-31" value={task.date} onChange={e=>T({...task,date:e.target.value})}/></label><label>时间（选填）<input type="time" value={task.time} onChange={e=>T({...task,time:e.target.value})}/></label></div>
 <label>关联人生愿望<select value={task.wish} onChange={e=>T({...task,wish:e.target.value})}><option value="">不关联</option>{wishes.map(w=><option key={w.id} value={w.id}>{w.id.startsWith('life-')?w.id.slice(5)+' · ':''}{w.title}</option>)}</select><ChevronDown size={17}/></label>
 <label>备注<textarea rows={2} maxLength={2000} placeholder="选填" value={task.note} onChange={e=>T({...task,note:e.target.value})}/></label>
 <div className="buttons">{task.id&&<button className="red" onClick={()=>open('delete')}><Trash2 size={18}/>删除</button>}<button disabled={disabled||!lines.length||!task.date} className="primary" onClick={saveTask}>{busy?'保存中…':lines.length>1?'保存 '+lines.length+' 项':'保存计划'}</button></div></>}
 {modal==='delete'&&<><p>{task.title}</p><div className="buttons"><button onClick={()=>M('task')}>取消</button><button disabled={busy} className="danger" onClick={()=>save({...s,tasks:s.tasks.filter(x=>x.id!==task.id)},'已删除计划')}>确认删除</button></div></>}
 {modal==='week'&&<><p>{caption}</p>
 <label>本周重点<textarea rows={4} maxLength={1500} value={week.focus} placeholder="这周想优先做好哪几件事？" onChange={e=>W({...week,focus:e.target.value})}/></label>
 <label>周复盘<textarea rows={4} maxLength={2000} value={week.review} placeholder="哪些事值得继续？下周想调整什么？" onChange={e=>W({...week,review:e.target.value})}/></label>
 <div className="buttons"><button className="primary" disabled={disabled} onClick={()=>save({...s,weeks:{...s.weeks,[start]:week}},'已保存本周记录')}>保存</button></div></>}
 {modal==='day'&&<><p>{date} · {weekdays[dow(date)]}</p>
 {idx===0&&mealNames.map((m,i)=><label key={m}>{m}<textarea rows={2} maxLength={2500} placeholder={['例如，鸡蛋 2 个，牛奶 250 ml','食物和份量','食物和份量','水果、零食、饮水量等'][i]} value={day.meals[i]} onChange={e=>{const meals=day.meals.slice();meals[i]=e.target.value;H({...day,meals})}}/></label>)}
 {idx===1&&<><label>训练安排<textarea maxLength={2500} rows={5} placeholder={'例如，胸部训练\n上斜哑铃卧推 · 4 组 × 8 次 · 每手 20 kg'} value={day.workout} onChange={e=>H({...day,workout:e.target.value})}/></label>
 <label>实际完成与感受<textarea maxLength={2500} rows={4} placeholder="实际重量、次数、状态和下次调整" value={day.result} onChange={e=>H({...day,result:e.target.value})}/></label></>}
 {idx===2&&keys.map((k,i)=><label key={k}>{prompts[i]}<textarea rows={i?3:4} maxLength={4000} value={day[k]} placeholder={['今天有哪些事让我为自己感到开心？','今天学到了什么？','明天想为自己做一件什么事？'][i]} onChange={e=>H({...day,[k]:e.target.value})}/></label>)}
 <div className="buttons"><button className="primary" disabled={disabled} onClick={saveDay}>{busy?'保存中…':'保存'+sections[idx]}</button></div></>}
 {err&&<p className="red">{err}</p>}
 </div></dialog></>
}
