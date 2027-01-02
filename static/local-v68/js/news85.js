

(()=>{

function el(p,t,s,cls=''){
 const x=document.createElement(t)
 x.className=cls
 x.textContent=s
 p.append(x)
 return x
}

function link(p,label,url){
 const a=el(p,'a',label)
 a.href=url
 a.target='_blank'
 a.rel='noopener noreferrer'
 return a
}

window.projects85=(box,d)=>{

 if(!box?.isConnected)return

 const table=(d.tables||[])
  .find(x=>x[0]==='obj-table')

 const rows=(table?.[1]||[])
  .slice(1)
  .filter(r=>/project|expansion|manufactur|facility|capital expenditure|machinery|research|development|equipment|plant|capacity|technology|infrastructure/i.test(r[1]||''))

 box.replaceChildren()

 if(!rows.length){

  el(
   box,'p',
   'No matching project details found in the available IPO report.',
   'n85-muted'
  )

  return
 }

 for(const r of rows.slice(0,6)){

  const item=el(box,'div','','n85-item')

  el(item,'div',r[1])

  if(r[2]&&table[1][0][2])
   el(
    item,'small',
    table[1][0][2]+' - '+r[2]
   )
 }

 el(
  box,'small',
  'Proposed use of IPO funds. Project completion is unconfirmed.'
 )

 if(d.url)
  link(box,'View IPO report',d.url)
}

window.newsPanel85=(root,name)=>{

 root.replaceChildren()
 root.classList.add('n85')

 const clean=name.replace(
  /\s+(?:IPO|(?:NSE|BSE) SME)$/i,''
 )

 const bar=el(root,'div','','n85-bar')

 const status=el(
  bar,'span',
  'Recent coverage - last 90 days',
  'n85-muted'
 )

 const refresh=el(bar,'button','Refresh')

 refresh.type='button'

 const grid=el(root,'div','','n85-grid')

 function card(title,cls){

  const c=el(grid,'section','','n85-card '+cls)

  el(c,'h4',title)

  return el(c,'div','')
 }

 const good=card(
  'Positive developments','n85-green'
 )

 const risk=card(
  'Risks and legal developments','n85-red'
 )

 const projects=card(
  'Planned projects','n85-gold'
 )

 const other=card(
  'Other news and case updates','n85-blue'
 )

 projects.textContent='Checking IPO objectives...'

 const boxes=[good,risk,other]

 const searches=[
  'expansion new project contract',
  'court case litigation SEBI investigation',
  'company IPO news'
 ]

 const bottom=el(root,'div','','n85-note')

 el(
  bottom,'small',
  'Headlines are grouped automatically. A reported allegation does not establish wrongdoing. Coverage may be incomplete.'
 )

 let loaded=false

 async function load(){

  if(refresh.disabled)return

  loaded=true
  refresh.disabled=true
  refresh.textContent='Checking...'

  try{

   const r=await fetch(
    '/news85?q='+encodeURIComponent(name),
    {
     cache:'no-store',
     signal:AbortSignal.timeout(12000)
    }
   )

   if(!r.ok)throw Error('News service')

   const d=await r.json()

   if(!root.isConnected)return

   if(!d.ok)throw Error('News feeds')

   const rows=Array.isArray(d.rows)?d.rows:[]

   status.textContent=
    rows.length+' matching headlines | '+
    d.ok+' of 3 feeds available'

   boxes.forEach((box,i)=>{

    box.replaceChildren()

    const articles=rows.filter(
     x=>x.kind===i
    ).slice(0,6)

    if(!articles.length)
     el(
      box,'p',
      'No matching headlines in the available feeds.',
      'n85-muted'
     )

    for(const a of articles){

     const item=el(
      box,'div','','n85-item'
     )

     link(item,a.title,a.link)

     el(
      item,'small',
      a.source+' | '+
      new Date(a.time).toLocaleDateString(
       'en-IN',{
        day:'numeric',
        month:'short',
        year:'numeric',
        timeZone:'Asia/Kolkata'
       }
      )
     )
    }

    link(
     box,
     'Search more coverage',
     'https://news.google.com/search?q='+
     encodeURIComponent(
      '"'+clean+'" '+searches[i]
     )+
     '&hl=en-IN&gl=IN&ceid=IN:en'
    )
   })

  }catch{

   status.textContent='Live feeds unavailable. Use the searches below.'

   boxes.forEach((box,i)=>{

    if(box.querySelector('a'))return

    box.replaceChildren()

    link(
     box,
     'Search relevant headlines',
     'https://news.google.com/search?q='+
     encodeURIComponent(
      '"'+clean+'" '+searches[i]
     )+
     '&hl=en-IN&gl=IN&ceid=IN:en'
    )
   })

  }finally{

   refresh.disabled=false
   refresh.textContent='Refresh'
  }
 }

 refresh.addEventListener('click',load)

 const section=root.parentElement

 const observer=new MutationObserver(()=>{

  if(!loaded&&
     !section.classList.contains('iv7-tab-hidden')){

   observer.disconnect()
   load()
  }
 })

 observer.observe(section,{
  attributes:true,
  attributeFilter:['class']
 })

 if(!section.classList.contains('iv7-tab-hidden')){
  observer.disconnect()
  load()
 }

 return projects
}

})()

