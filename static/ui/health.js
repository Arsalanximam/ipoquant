
(()=>{
 const el=document.getElementById('feed85')

 let h

 function show(){

  const ms=Date.parse(h?.lastRun)

  const bad=[
   'ig','nse','next','quotes'
  ].filter(k=>h?.feeds?.[k]?.delayed!==false)

  const rows=Array.from(
   window.rows75?.values()||[],
   x=>x.item
  ).filter(i=>
   ['open','closing_soon'].includes(
    getCurrentIPOStatus(i)
   )
  )

  const n=rows.filter(i=>
   Date.now()-i.categoryTime813<900000&&
   i.categories813?.length===3&&
   i.categories813.every(Number.isFinite)
  ).length

  const late=Date.now()-ms>720000

  el.style.color=
   !ms||late||bad.length||n<rows.length
   ?'#ffc167':'#8ec9bf'

  el.textContent=!ms
   ?'Feed status unavailable'
   :(late
     ?'Scheduler delayed'
     :bad.length
      ?'Delayed '+bad.join(', ')
      :'Feeds checked'
    )+' / '+

   new Date(ms).toLocaleTimeString(
    'en-IN',{
     timeZone:'Asia/Kolkata',
     hour:'2-digit',
     minute:'2-digit'
    }
   )+' IST'+

   (rows.length
    ?' / Full categories '+n+'/'+rows.length
    :'')
 }

 async function check(){

  if(document.hidden)return

  try{

   const r=await fetch('/health78',{
    cache:'no-store',
    signal:AbortSignal.timeout(8000)
   })

   h=r.ok?await r.json():null

  }catch{
   h=null
  }

  show()
 }

 new MutationObserver(show).observe(
  document.getElementById('recentTable'),
  {childList:true}
 )

 document.addEventListener(
  'visibilitychange',check
 )

 setInterval(check,300000)

 check()

})()
