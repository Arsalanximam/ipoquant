
(()=>{
 'use strict';

 const items=[
  ['openCount','Open','open'],
  ['upcomingCount','Upcoming','upcoming'],
  ['closingCount','Closing Soon','closing'],
  ['closedCount','Closed','closed']
 ];

 let frame=0;

 function update(){

  frame=0;

  const toolbar=document.getElementById('iv7MarketToolbar');

  const titleArea=document.querySelector(
   '.current-gmp-title-area'
  );

  const filter=titleArea?.querySelector('.market-filter');

  const stats=document.getElementById('openCount')
   ?.closest('.stats');

  const header=Array.from(
   document.querySelectorAll('.section-title')
  ).find(el=>el.textContent.trim()==='IPO Market Overview');

  if(!toolbar||!titleArea||!filter||!stats)return;

  const sources=items.map(
   item=>document.getElementById(item[0])
  );

  if(sources.some(x=>!x))return;

  let heading=document.getElementById('iq808heading');

  if(!heading){
   heading=document.createElement('h2');
   heading.id='iq808heading';
   heading.textContent='IPO Market Overview';
   filter.before(heading);
  }

  let group=document.getElementById('iq808status');

  if(!group){
   group=document.createElement('div');
   group.id='iq808status';
   group.setAttribute('role','group');
   group.setAttribute('aria-label','IPO status filters');

   for(const [id,label,type] of items){

    const button=document.createElement('button');

    button.type='button';
    button.className='iq808item iq808-'+type;

    const dot=document.createElement('i');
    dot.setAttribute('aria-hidden','true');

    const text=document.createElement('span');
    text.textContent=label;

    const count=document.createElement('strong');

    button.append(dot,text,count);

    button.addEventListener('click',()=>{

     const original=document.getElementById(id)
      ?.closest('.stat');

     original?.click();

     schedule();
    });

    group.appendChild(button);
   }
  }

  const mobile=window.innerWidth<=900;

  if(mobile){

   const host=toolbar.closest('[data-q66-host]');

   if(host){
    if(group.parentElement!==host)
     host.appendChild(group);
   }else if(group.parentElement!==titleArea){
    titleArea.appendChild(group);
   }

  }else{

   const count=document.getElementById('iv7MarketCount');

   if(group.parentElement!==toolbar){

    if(count&&count.parentElement===toolbar)
     count.before(group);
    else
     toolbar.appendChild(group);
   }
  }

  sources.forEach((source,i)=>{

   const button=group.children[i];
   const number=button.querySelector('strong');
   const v=source.textContent.trim();

   if(number.textContent!==v)
    number.textContent=v;

   const active=source.closest('.stat')
    ?.getAttribute('aria-pressed')==='true';

   if(button.getAttribute('aria-pressed')!==String(active))
    button.setAttribute('aria-pressed',String(active));
  });

  if(group.isConnected&&heading.isConnected){

   stats.classList.add('iq808oldStats');

   if(header){
    header.classList.add('iq808oldTitle');

    const parent=header.closest('.section-head');

    if(parent)
     parent.classList.add('iq808oldHead');
   }

   document.documentElement.classList.add('iq808ready');
  }
 }

 function schedule(){
  if(!frame)frame=requestAnimationFrame(update);
 }

 new MutationObserver(schedule).observe(
  document.body,
  {
   childList:true,
   subtree:true,
   characterData:true,
   attributes:true,
   attributeFilter:['aria-pressed']
  }
 );

 window.addEventListener('resize',schedule);

 schedule();

})();
