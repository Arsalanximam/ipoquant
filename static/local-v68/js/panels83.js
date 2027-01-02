

window.panels83=(root,data)=>{

 const name=data.company
 const panels={}

 const add=(p,t,s)=>{
  const e=document.createElement(t)
  e.textContent=s
  p.append(e)
  return e
 }

 function link(p,t,url){
  const a=add(p,'a',t)
  a.href=url
  a.target='_blank'
  a.rel='noopener noreferrer'
  a.style.cssText=
   'color:#ffd078;display:block;margin:10px 0;font-size:13px'
 }

 for(const [id,label] of Object.entries({
  Financials:'Financial results',
  Valuation:'Valuation ratios',
  Research:'Business and use of funds',
  News:'Company news',

 })){

  const p=document.createElement('section')

  p.className='block iv7-tab-hidden'
  p.dataset.panel83=id

  p.style.cssText=
   'min-width:0;max-width:100%;overflow:auto;padding:14px;font-size:14px'

  root.querySelector('.analysis-hero').after(p)

  add(p,'h3',label)

  panels[id]=add(
   p,'div','Checking company report...'
  )
 }

 const {
  News,
  Research,

 }=panels


 const projectBox=window.newsPanel85(News,name)
 fetch(
  '/company83?q='+encodeURIComponent(name)
 )
 .then(r=>r.ok?r.json():Promise.reject())
 .catch(()=>({failed:true}))
 .then(d=>{

  if(!Research.isConnected)return
  window.projects85(projectBox,d)


  for(const p of [
   Research,
   panels.Financials,
   panels.Valuation
  ])p.textContent=''

  if(d.about)
   add(Research,'p',d.about)

  for(const [kind,rows] of d.tables||[]){

   const p=kind==='obj-table'
    ?Research
    :kind==='kpi-table'
     ?panels.Valuation
     :panels.Financials

   add(
    p,'h4',
    kind==='obj-table'
     ?'Use of funds'
     :kind==='kpi-table'
      ?'Key indicators'
      :'Restated figures (INR crore)'
   )

   const table=add(p,'table','')

   table.style.cssText=
    'width:100%;font-size:13px;text-align:left;border-collapse:collapse'

   rows.forEach((row,i)=>{

    const tr=table.insertRow()

    for(const v of row){

     const cell=add(tr,i?'td':'th',v)

     cell.style.cssText=
      'padding:8px;border-bottom:1px solid #334155;vertical-align:top'
    }
   })
  }

  for(const p of [
   Research,
   panels.Financials,
   panels.Valuation,

  ]){

   if(!p.childElementCount)
    add(
     p,'p',
     d.failed
      ?'Company report temporarily unavailable.'
      :'No matching report section found.'
    )

   if(d.url)
    link(
     p,
     'View InvestorGain report',
     d.url
    )
   else
    link(
     p,
     'Find company filings on SEBI',
     'https://www.sebi.gov.in/filings/public-issues.html'
    )
  }

  add(
   Research,
   'p',
   'See Risk Factors in the offer document for company-specific risks.'
  )
 })
}

