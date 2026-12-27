import assert from 'node:assert/strict'
import worker from './cloud79.mjs'

const good=[{companyName:'Sample Limited',status:'active'}]
let s,now=Date.now()
Date.now=()=>now

const env={
 MARKET78:{
  get:async()=>structuredClone(s),
  put:async(k,v)=>s=JSON.parse(v)
 }
}

console.warn=()=>{}

const tests=[
 ['Active IPO discovery',good,200,1,false],
 ['Invalid HTML','<html>',200,1,true],
 ['Invalid JSON structure',{},200,1,true],
 ['Invalid company rows',[{}],200,1,true],
 ['NSE server failure',[],503,1,true],
 ['Network timeout',null,0,1,true],
 ['Valid empty NSE feed',[],200,0,false],
 ['Automatic feed recovery',good,200,1,false]
]

for(const [name,raw,status,count,delayed] of tests){
 now+=300000

 global.fetch=async url=>{
  if(!url.includes('ipo-current-issue'))
   return new Response('',{status:503})
  if(!status)throw Error('timeout')
  return new Response(
   typeof raw==='string'?raw:JSON.stringify(raw),
   {status}
  )
 }

 await worker.scheduled({},env,{})

 const h=await (await worker.fetch(
  new Request('https://example.org/health78'),env,{}
 )).json()

 assert.equal(h.feeds.nse.count,count,name)
 assert.equal(h.feeds.nse.delayed,delayed,name)
 assert.equal(h.feeds.next.delayed,true,name)

 console.log('PASS:',name)
}

console.log('SUCCESS: All 8 regression tests passed.')
