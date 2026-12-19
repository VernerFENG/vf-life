import {localRequest,downloadBackup} from './storage'
import {useEffect,useState,useRef} from 'react'
import Planner from "./planner"
import {Users,Leaf,CalendarRange,Search,Ellipsis,Trash2,Settings2,Check,Plus,X,CalendarDays,Sun,BriefcaseBusiness,Dumbbell,BookOpen,Heart,Camera,Map,Wallet,Star,Download,RotateCcw,ChevronDown,ListChecks,ChevronRight,Pin,CheckCheck,SlidersHorizontal,CheckSquare,Plane,Square,CloudAlert,SquareCheckBig} from 'lucide-react'

type Item={id:string,title:string,note:string,year:string,cat:string,done:string,trash:number}
type Plan={rev:number,items:Item[]}
const icons:Record<string,typeof Sun>={'身体与健康':Dumbbell,'事业与专业能力':BriefcaseBusiness,'财富与经济自由':Wallet,'英语与认知':BookOpen,'旅行与世界探索':Plane,'兴趣与艺术':Camera,'爱情与亲密关系':Heart,'家庭与友谊':Users,'生活品质与浪漫':Sun,'内心与精神自由':Leaf,'其他':Star}
const legacy:Record<string,typeof Sun>={'生活':Sun,'事业':BriefcaseBusiness,'运动':Dumbbell,'成长':BookOpen,'关系':Heart,'创作':Camera,'旅行':Plane,'财富':Wallet,'其他':Star}
const startYear=new Date().getFullYear()
const cats=Object.keys(icons), defaultYears=[...Array.from({length:5},(_,i)=>String(startYear+i)),'待定']
const date=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())
const empty={id:'',title:'',note:'',year:String(startYear),cat:'生活品质与浪漫',done:'',trash:0}
const uid=()=>crypto.randomUUID()
function lines(s:string){return s.split(/\r?\n/).map(x=>x.replace(/^\s*(?:[-*•]\s*|\d{1,3}[.、)]\s+)?(?:\[[ xX]\]\s*)?/,'').trim()).filter(Boolean)}
export default function Home(){
 const [space,go]=useState(0),[link,connect]=useState(''),[byTopic,groupBy]=useState(false)
 function switchTo(n:number){clear();say('');go(n);connect('');window.scrollTo(0,0)}
 const [data,set]=useState<Plan>({rev:-1,items:[]}),[offline,fail]=useState(false),[busy,saving]=useState(false)
 const [modal,show]=useState(''),[draft,edit]=useState<Item>(empty),[query,search]=useState(''),[find,finding]=useState(false)
 const [tab,T]=useState('全部'),[year,Y]=useState(''),[cat,C]=useState(''),[selection,S]=useState<string[]|null>(null)
 const [toast,say]=useState(''),[undo,U]=useState<string[]>([]),[bin,B]=useState(false),[err,E]=useState('')
 const [fold,F]=useState<string[]>([]),[syncError,mark]=useState(false)
 const ref=useRef<HTMLDialogElement>(null),lock=useRef(false),timer=useRef<any>(null)
 const years=Array.from(new Set([...defaultYears,...data.items.map(x=>x.year)])).sort((a,b)=>a.localeCompare(b))
 const all=data.items.filter(x=>!x.trash),done=all.filter(x=>x.done).length
 const list=data.items.filter(x=>!!x.trash===bin&&(!year||x.year===year)&&(!cat||x.cat===cat)&&(tab==='全部'||!!x.done===(tab==='已完成'))&&(/^#?\d{1,2}$/.test(query.trim())?x.id==='life-'+query.trim().replace('#','').padStart(2,'0')||x.title.includes(query.trim()):(x.title+x.note+x.cat+x.year).toLowerCase().includes(query.trim().toLowerCase())))
 const keyOf=(x:Item)=>byTopic?x.cat:x.year
 const groups=Array.from(new Set(list.map(keyOf))).sort((a,b)=>byTopic?cats.indexOf(a)-cats.indexOf(b):a.localeCompare(b))
 const picked=lines(draft.title),multi=selection!==null
 function notify(s:string,ids:string[]=[]){clearTimeout(timer.current);say(s);U(ids);timer.current=setTimeout(()=>say(''),5500)}
 async function load(){
  try{const r=await localRequest('/api/list',{cache:'no-store'});if(!r.ok)throw 0;const p=await r.json() as Plan;if(!lock.current&&!ref.current?.open)set(old=>old.rev<p.rev?p:old);fail(false)}
  catch{fail(true)}
 }
 useEffect(()=>{load();function refresh(){if(!document.hidden&&!ref.current?.open&&!lock.current)load()}document.addEventListener('visibilitychange',refresh);window.addEventListener('online',refresh);return()=>{document.removeEventListener('visibilitychange',refresh);window.removeEventListener('online',refresh)}},[])
 useEffect(()=>{if(modal){if(!ref.current?.open)ref.current?.showModal();document.body.style.overflow='hidden'}else{ref.current?.close();document.body.style.overflow=''}},[modal])
 function open(s:string){E('');show(s);say('')}
 function close(){if(!lock.current){show('');E('')}}
 function clear(trash=false){B(trash);T('全部');C('');Y('');search('');finding(false);S(null);F([])}
 async function save(items:Item[],msg:string,undo:string[]=[],after?:()=>void){
  if(lock.current||data.rev<0)return
  lock.current=true;saving(true);E('')
  try{
   const r=await localRequest('/api/list',{method:'POST',headers:{'Content-Type':'application/json','x-wishes':'1'},body:JSON.stringify({items,rev:data.rev})})
   if(r.status===409){set(await r.json());S(null);show('');mark(true);return}
   if(!r.ok)throw Error([400,413].includes(r.status)?'内容过长，请减少条目或缩短文字。':'保存失败，请检查浏览器是否允许保存数据后重试。')
   const p=await r.json() as {rev:number};if(!p.rev)throw Error()
   set({items,rev:p.rev});fail(false);S(null);show('');after?.();notify(msg,undo)
  }catch(e){const m=(e instanceof Error&&e.message.startsWith('内容'))?e.message:'保存未确认，请检查浏览器是否允许保存数据后重试。';if(modal)E(m);else notify(m)}
  finally{lock.current=false;saving(false)}
 }
 function change(ids:string[],what:Partial<Item>,msg:string){if(ids.length)save(data.items.map(x=>ids.includes(x.id)?{...x,...what}:x),msg,what.trash?ids:[])}
 function remove(ids:string[]){change(ids,{trash:Date.now()},'已移入回收站 · '+ids.length+' 项')}
 function restore(ids:string[]){change(ids,{trash:0},'已恢复 '+ids.length+' 项')}
 function tap(x:Item){
  if(selection)S(selection.includes(x.id)?selection.filter(k=>k!==x.id):[...selection,x.id])
  else{edit(x);open('edit')}
 }
 function submit(){
  if(modal==='add'){
   if(!picked.length)return
   if(picked.some(t=>t.length>250))return E('每个愿望最多 250 字，请换行拆分。')
   const add=picked.map(title=>({...draft,title,id:uid()}))
   save([...add,...data.items],'已添加 '+add.length+' 个愿望',[],()=>{clear();if(draft.year!==String(startYear))Y(draft.year);window.scrollTo(0,0)})
  }else save(data.items.map(x=>x.id===draft.id?{...draft,title:draft.title.trim()}:x),'已保存修改',[],()=>{if(draft.year!==year&&year)Y('');if(cat&&draft.cat!==cat)C('');F([])})
 }
 function download(){
  const url=URL.createObjectURL(new Blob([all.map(x=>'['+(x.done?'x':' ')+'] '+x.title+'  ·  '+x.year+'  ·  '+x.cat+'  '+x.done+'\n'+x.note).join('\n\n')],{type:'text/plain;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download='人生清单-'+date()+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);close()
 }
 function add(){edit({...empty,cat:cat||'生活品质与浪漫',year:year||String(startYear)});open('add')}
 const disabled=busy||data.rev<0
 const dock=!multi&&!bin&&<div className="dock"><div>{['人生清单','日历','每周计划','每日记录'].map((title,i)=>{const Icon=[ListChecks,CalendarDays,CalendarRange,BookOpen][i];return <button key={title} aria-pressed={space===i} onClick={()=>switchTo(i)}><Icon size={21}/>{title}</button>})}{space===0&&<button aria-label="添加愿望" className="quickAdd" disabled={disabled} onClick={add}><Plus/></button>}</div></div>
 if(space!==0)return <main><Planner space={space} go={go} wishes={all} link={link} unlink={()=>connect('')} dock={dock}/></main>
 return <main>
 <header>{bin?<button className="back" onClick={()=>clear()}><X/> 回收站</button>:<h1><img src="./vf.svg" alt=""/>人生清单</h1>}
 <div className="tools">{multi?<button className="accent" onClick={()=>S(null)}>取消多选</button>:<>
 <button aria-label="搜索" onClick={()=>{finding(!find);search('')}}>{find?<X/>:<Search/>}</button>
 {!bin&&<button aria-label="更多" onClick={()=>open('more')}><Ellipsis/></button>}
 {!bin&&<button className="primary wide" disabled={disabled} onClick={add}><Plus/>添加愿望</button>}</>}</div></header>
 {find&&<div className="search"><Search/><input type="search" autoFocus placeholder="搜索愿望或备注" value={query} onChange={e=>{search(e.target.value);S(null)}}/></div>}
 {!bin&&!find&&<section className="hero"><div className="art"/><div className="stats"><div className="signature">VF · LIFE</div><h2>我的五年计划</h2><span><CalendarDays size={16}/>{startYear} — {startYear+4}</span>
 <div className="progress"><b>{done}</b> / {all.length} 已完成</div><div className="track"><i style={{width:(all.length?done/all.length*100:0)+'%'}}/></div></div></section>}
 {offline&&<div className="warning">暂时无法连接，请检查浏览器的存储权限。<button onClick={load}>重试</button></div>}
 {syncError&&<div className="warning">其他页面有更新，已载入最新版。请重新操作。<button onClick={()=>mark(false)}>知道了</button></div>}
 <nav>{multi?<><b>已选 {selection.length} 项</b><button className="accent" onClick={()=>{S(selection.length===list.length?[]:list.map(x=>x.id));F([])}}>{selection.length===list.length?'取消全选':'全选'}</button></>:<>
 <div className="tabs">{['全部','待完成','已完成'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{T(t);F([])}}>{t}</button>)}</div>
 <div className="ops"><button className={year||cat?'accent':''} aria-label="筛选" onClick={()=>open('filter')}><SlidersHorizontal size={18}/><span>筛选</span></button>
 <button disabled={disabled||!list.length} onClick={()=>S([])}><ListChecks size={19}/>多选</button></div></>}</nav>
 {(cat||year)&&<div className="chips">{year&&<button onClick={()=>{Y('');S(null)}}>{year}<X size={14}/></button>}{cat&&<button onClick={()=>{C('');S(null)}}>{cat}<X size={14}/></button>}</div>}
 {!list.length&&<div className="blank"><img src="./vf.svg" alt=""/>{data.rev<0?(offline?'暂时无法读取清单':'正在读取清单…'):query||year||cat?'没有匹配的愿望':bin?'回收站是空的':tab==='已完成'?'完成的愿望会出现在这里':tab==='待完成'?'暂时没有待完成的愿望':'写下第一个愿望吧'}{(query||year||cat)&&<button onClick={()=>clear(bin)}>清除筛选</button>}</div>}
 {groups.map(y=><section key={y} className="year">
 <button className="group" aria-expanded={!fold.includes(y)} onClick={()=>F(fold.includes(y)?fold.filter(a=>a!==y):[...fold,y])}>{byTopic?y:y==='待定'?'时间待定':y+' 年'}<small>{list.filter(x=>keyOf(x)===y).length}</small><ChevronDown size={17}/></button>
 {!fold.includes(y)&&<div className="grid">{list.filter(x=>keyOf(x)===y).map(x=>{
 const Icon=icons[x.cat]||legacy[x.cat]||Star,selected=selection?.includes(x.id)
 return <article className={selected?'selected':''} key={x.id}>
 <button className="entry" onClick={()=>tap(x)}><span className={'ico c'+cats.indexOf(x.cat)}><Icon size={22}/></span>
 <span className="details"><strong className={x.done?'strike':''}>{x.title}</strong><small>{x.id.startsWith('life-')?x.id.slice(5)+' · ':''}{byTopic?(x.year==='待定'?'时间待定':x.year+' 年'):x.cat}{x.done?' · '+x.done+' 完成':''}</small></span></button>
 <button disabled={disabled} className="action" aria-label={multi?'选择 '+x.title:bin?'恢复 '+x.title:(x.done?'取消完成 ':'完成 ')+x.title} onClick={()=>multi?tap(x):bin?restore([x.id]):change([x.id],{done:x.done?'':date()},x.done?'已移回待完成':'愿望已完成')}>
 {multi?(selected?<SquareCheckBig className="accent"/>:<Square/>):bin?<RotateCcw size={21}/>:<span className={'circle '+(x.done?'checked':'')}>{x.done&&<Check size={16} strokeWidth={3}/>}</span>}</button></article>
 })}</div>}</section>)}
 {multi?<footer className="bar"><button onClick={()=>S(null)}>取消</button>{bin?<><button disabled={!selection.length||busy} className="red" onClick={()=>open('purge')}>彻底删除</button><button className="primary" disabled={!selection.length||busy} onClick={()=>restore(selection)}>恢复 ({selection.length})</button></>:<>
 <button disabled={!selection.length||busy} onClick={()=>change(selection,{done:tab==='已完成'?'':date()},'已更新状态')}>{tab==='已完成'?'移回待完成':'标为完成'}</button>
 <button className="danger" disabled={!selection.length||busy} onClick={()=>remove(selection)}><Trash2 size={17}/>删除 ({selection.length})</button></>}</footer>:dock}
 {toast&&<div role="status" className="toast">{toast}{!!undo.length&&<button onClick={()=>restore(undo)}>撤销</button>}</div>}
 <dialog ref={ref} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
 <div className="panel"><div className="head"><h2>{({more:'更多',edit:bin?'已删除的愿望':'编辑愿望',add:'添加愿望',filter:'筛选愿望',purge:'彻底删除？'} as any)[modal]}</h2><button aria-label="关闭" onClick={close}><X size={21}/></button></div>
 {modal==='more'&&<><button className="line" onClick={()=>{clear(true);close();window.scrollTo(0,0)}}><Trash2/>回收站 <small>{data.items.length-all.length}</small><ChevronRight/></button><button className="line" onClick={download}><Download/>导出文本清单<ChevronRight/></button><button className="line" onClick={()=>{try{downloadBackup();close()}catch{E("无法读取备份，请检查浏览器存储权限。")}}}><Download/>导出全部记录 (JSON)<ChevronRight/></button><p>数据仅保存在此浏览器，清理网站数据可能会导致记录丢失。</p></>}
 {modal==='filter'&&<><h3>分组方式</h3><div className="choices"><button aria-pressed={!byTopic} onClick={()=>groupBy(false)}>按年份</button><button aria-pressed={byTopic} onClick={()=>groupBy(true)}>按主题</button></div><h3>年份</h3><div className="choices">{['',...years].map(y=><button key={y} aria-pressed={year===y} onClick={()=>Y(y)}>{y||'全部'}</button>)}</div>
 <h3>分类</h3><div className="choices">{['',...cats].map(c=><button key={c} aria-pressed={cat===c} onClick={()=>C(c)}>{c||'全部'}</button>)}</div>
 <div className="buttons"><button onClick={()=>{Y('');C('');groupBy(false)}}>重置</button><button className="primary" onClick={()=>{F([]);close()}}>查看 {list.length} 项</button></div></>}
 {modal==='purge'&&selection&&<><p>选中的 {selection.length} 个愿望及备注将无法恢复。</p><div className="buttons"><button onClick={close}>取消</button><button className="danger" disabled={busy} onClick={()=>save(data.items.filter(x=>!selection.includes(x.id)),'已彻底删除')}>确认删除</button></div></>}
 {(modal==='add'||modal==='edit')&&<><label>{modal==='add'?'愿望 · 每行一个，可一次粘贴多条':'愿望'}
 <textarea key={modal} readOnly={bin} rows={modal==='add'?4:2} maxLength={modal==='edit'?250:50000} placeholder={'例如，去海边看日出\n学会一首吉他曲'} value={draft.title} onChange={e=>edit({...draft,title:modal==='add'?e.target.value:e.target.value.replace(/\n/g,' ')})}/></label>
 <div className="fields"><label>年份<select disabled={bin} value={draft.year} onChange={e=>edit({...draft,year:e.target.value})}>{years.map(y=><option key={y}>{y}</option>)}</select><ChevronDown size={17}/></label>
 <label>分类<select disabled={bin} value={draft.cat} onChange={e=>edit({...draft,cat:e.target.value})}>{(cats.includes(draft.cat)?cats:[...cats,draft.cat]).map(y=><option key={y}>{y}</option>)}</select><ChevronDown size={17}/></label></div>
 <label>{modal==='add'&&picked.length>1?'共同备注':'备注'}<textarea readOnly={bin} maxLength={4000} rows={3} value={draft.note} placeholder="写下想法或完成后的回忆…" onChange={e=>edit({...draft,note:e.target.value})}/></label>
 {modal==='edit'&&!bin&&<button className="planLink" disabled={busy||!draft.title.trim()} onClick={()=>{const next=()=>{switchTo(2);connect(draft.id)};if(JSON.stringify(draft)!==JSON.stringify(all.find(x=>x.id===draft.id)))save(data.items.map(x=>x.id===draft.id?draft:x),'已保存',[],next);else{close();next()}}}><CalendarRange size={19}/>保存并安排到周计划</button>}
 {modal==='edit'&&!bin&&<button className="state" onClick={()=>edit({...draft,done:draft.done?'':date()})}><span className={'circle '+(draft.done?'checked':'')}>{draft.done&&<Check size={16}/>}</span>{draft.done?'已完成 · '+draft.done:'标为完成'}</button>}
 <div className="buttons">{bin?<button className="primary" disabled={busy} onClick={()=>restore([draft.id])}>恢复愿望</button>:<>
 {modal==='edit'&&<button className="red" disabled={busy} onClick={()=>remove([draft.id])}><Trash2 size={18}/>删除</button>}
 <button className="primary" disabled={!draft.title.trim()||busy||(modal==='add'&&!picked.length)} onClick={submit}>{busy?'保存中…':modal==='add'?(picked.length>1?'添加 '+picked.length+' 项':'添加愿望'):'保存修改'}</button></>}</div></>}
 {err&&<p role="alert" className="red">{err}</p>}</div></dialog>
 </main>
}
