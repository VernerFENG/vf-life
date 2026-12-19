import test from 'node:test'
import assert from 'node:assert/strict'
const storage = new Map()
globalThis.document={baseURI:'https://example.github.io/vf-life/'}
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
const {localRequest}=await import('../src/storage.ts')
test('starts blank and persists each store independently', async()=>{
 assert.deepEqual(await (await localRequest('/api/list')).json(),{rev:0,items:[]})
 assert.deepEqual(await (await localRequest('/api/schedule')).json(),{rev:0,tasks:[],weeks:{},days:{}})
 const items=[{id:'demo',title:'阅读一本书',done:'',year:'2027',note:'',cat:'成长',trash:0}]
 const write=await localRequest('/api/list',{method:'POST',body:JSON.stringify({rev:0,items})})
 assert.equal(write.status,200)
 assert.deepEqual(await (await localRequest('/api/list')).json(),{rev:1,items})
 assert.equal((await localRequest('/api/list',{method:'POST',body:'{"rev":0,"items":[]}'})).status,409)
 const schedule={rev:0,tasks:[{id:'test',title:'阅读',date:'2027-01-02',time:'',done:false,wish:'demo',note:''}],weeks:{},days:{'2027-01-02':{meals:['鸡蛋','','',''],workout:'',result:'',wins:'',growth:'',next:''}}}
 assert.equal((await localRequest('/api/schedule',{method:'POST',body:JSON.stringify(schedule)})).status,200)
 assert.deepEqual((await (await localRequest('/api/schedule')).json()).days,schedule.days)
 assert.deepEqual((await (await localRequest('/api/list')).json()).items,items)
 assert.equal(storage.size,2)
})
test('unavailable storage does not claim save success',async()=>{
 globalThis.localStorage.setItem=()=>{throw Error('full')}
 assert.equal((await localRequest('/api/list',{method:'POST',body:'{"rev":1,"items":[]}'})).status,507)
})
