(()=>{
"use strict";

const $=s=>document.querySelector(s);

const reduce=matchMedia(
 "(prefers-reduced-motion: reduce)"
);

const running=new Set();

function play(el,frames,ms=570,delay=0){

 if(!el||reduce.matches)return;

 const a=el.animate(frames,{
   duration:ms,
   delay,
   fill:"backwards",
   easing:"cubic-bezier(.2,.8,.2,1)"
 });

 running.add(a);

 a.onfinish=a.oncancel=()=>running.delete(a);
}

function wave(selector,x,y,step){

 Array.from(document.querySelectorAll(selector))
 .filter(e=>e.getClientRects().length)
 .slice(0,10)
 .forEach((el,i)=>{

   play(el,[
    {
      opacity:0,
      translate:x+"px "+y+"px"
    },
    {
      opacity:1,
      translate:"0 0"
    }
   ],720,i*step);

 });
}

function rows(){
 wave("#recentTable tr",-52,0,75);
}

function detail(){

 wave(
  "#resultBox .facts52,"+
  "#resultBox .detail-grid>.block,"+
  "#resultBox [data-panel83]",
  0,42,110
 );

 wave(
  '.facts52 h3+div[style*="grid"]>div',
  0,16,80
 );
}

function replay(){

 for(const a of running)a.cancel();

 wave(
  "#iq280Bar,#iq808heading",
  0,26,100
 );

 wave(
  "#iq808status .iq808item",
  0,34,120
 );

 play($("#iq280Form"),[
  {boxShadow:"0 0 0 transparent"},
  {boxShadow:"0 0 26px #ffbf4788"},
  {boxShadow:"0 0 0 transparent"}
 ],1050);

 play($("#iq280Identity > :first-child"),[
  {
    rotate:"-160deg",
    scale:".45"
  },
  {
    rotate:"0deg",
    scale:"1"
  }
 ],900);

 rows();

 detail();

 wave(".iv71-tile",0,22,50);
}


reduce.addEventListener('change',()=>{
 if(reduce.matches)
  for(const a of running)a.cancel()
})
/* Interactive transitions */

document.addEventListener("click",e=>{

 const b=e.target.closest(
  "button,.iq808item,[data-q68-ask],.iv71-tile"
 );

 if(!b)return;

 play(b,[
  {scale:"1"},
  {scale:".91"},
  {scale:"1.04"},
  {scale:"1"}
 ],380);

 if(b.closest(".market-filter,#iq808status")){
  requestAnimationFrame(rows);
 }

 if(b.closest(".iv7-navigation")){
  requestAnimationFrame(detail);
 }

 if(b.id==="backToDashboard"){
  requestAnimationFrame(replay);
 }

},true);

/* Company opening animation */

const result=$("#resultBox");

if(result){

 new MutationObserver(ms=>{

  if(ms.some(m=>
   Array.from(m.addedNodes).some(n=>
    n.matches?.(".facts52")||
    n.querySelector?.(".facts52")
   )
  )){
   requestAnimationFrame(detail);
  }

 }).observe(result,{
  childList:true,
  subtree:true
 });
}

/* Heatmap scroll reveal */

if("IntersectionObserver" in window){

 const observer=new IntersectionObserver(entries=>{

  entries.forEach(entry=>{

   if(entry.isIntersecting){

    wave(".iv71-tile",0,25,55);

    observer.unobserve(entry.target);
   }

  });

 },{threshold:0.15});

 const watchHeatmap=()=>{

  const tile=$(".iv71-tile");

  if(tile){
   observer.observe(tile.parentElement);
   return true;
  }

  return false;
 };

 let attempts=0;

 const timer=setInterval(()=>{

  attempts++;

  if(watchHeatmap()||attempts>=20){
   clearInterval(timer);
  }

 },500);
}

/* Initial entrance */

window.addEventListener("load",()=>{

 setTimeout(replay,350);

},{once:true});

console.log("IPO Quant V82.1 Motion loaded");

})();

;(()=>{
 const off=matchMedia(
  '(prefers-reduced-motion: reduce)'
 )

 const fx=new Set()

 function clean(){
  for(const e of fx)e.remove()
  fx.clear()
 }

 off.addEventListener('change',clean)
 addEventListener('scroll',clean,true)
 addEventListener('resize',clean)

 function draw(r,style,frames,ms){

  if(off.matches||!r.width)return

  const el=document.createElement('div')

  el.setAttribute('aria-hidden','true')

  el.style.cssText=
   'position:fixed;pointer-events:none;'+
   'z-index:2147483646;'+
   'left:'+r.left+'px;'+
   'top:'+r.top+'px;'+
   'width:'+r.width+'px;'+
   'height:'+r.height+'px;'+style

  document.body.append(el)

  fx.add(el)

  const a=el.animate(frames,{
   duration:ms,
   easing:'cubic-bezier(.2,.65,.25,1)'
  })

  a.onfinish=a.oncancel=()=>{
   el.remove()
   fx.delete(el)
  }
 }

 /* GOLDEN LIGHT SWEEP */

 function sweep(){

  const bar=document.querySelector('#iq280Bar')

  if(!bar)return

  draw(
   bar.getBoundingClientRect(),

   'border-radius:18px;'+
   'background:linear-gradient(110deg,'+
   'transparent 39%,'+
   '#ffca6230 48%,'+
   '#fff2b766 50%,'+
   'transparent 59%) no-repeat;'+
   'background-size:300% 100%',

   [
    {backgroundPosition:'100% 0'},
    {backgroundPosition:'0% 0'}
   ],

   1350
  )
 }

 addEventListener('load',()=>{
  setTimeout(sweep,650)
 })

 /* CLICK AND TAP RIPPLE */

 document.addEventListener('click',e=>{

  const b=e.target.closest(
   'button,.iq808item,.iv71-tile,[data-q68-ask]'
  )

  if(!b||off.matches)return

  

  const r=b.getBoundingClientRect()

  const x=e.detail
   ?e.clientX-r.left:r.width/2

  const y=e.detail
   ?e.clientY-r.top:r.height/2

  draw(
   r,

   'border-radius:10px;background:#ffcc61',

   [
    {
     clipPath:'circle(0px at '+x+'px '+y+'px)',
     opacity:.58
    },
    {
     clipPath:'circle(145% at '+x+'px '+y+'px)',
     opacity:0
    }
   ],

   620
  )

  /* SLIDING GOLDEN TAB INDICATOR */

  const nav=b.closest(
   '.market-filter,.iv7-navigation,'+
   '#iq280Tools,#iq808status'
  )

  if(!nav||!r.width)return

  const old=nav.querySelector(
   '.active,.iv7-active,'+
   '[aria-selected=true],[aria-pressed=true]'
  )||nav.querySelector('button')

  if(!old)return

  const p=old.getBoundingClientRect()

  draw(
   {
    left:r.left,
    top:r.bottom-4,
    width:r.width,
    height:3
   },

   'background:#ffd178;'+
   'box-shadow:0 0 12px #ffb530;'+
   'border-radius:9px;'+
   'transform-origin:left',

   [
    {
     transform:
      'translate('+
      (p.left-r.left)+'px,'+
      (p.bottom-r.bottom)+'px) '+
      'scaleX('+p.width/r.width+')'
    },
    {
     transform:'none',
     offset:.65,
     opacity:1
    },
    {
     opacity:0
    }
   ],

   800
  )

 },true)

 console.log('V82.2 Enhanced Motion Active')

})()
