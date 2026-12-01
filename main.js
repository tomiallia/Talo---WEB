const reduce=matchMedia('(prefers-reduced-motion: reduce)');
document.addEventListener('dragstart',event=>event.preventDefault());
const intro=document.querySelector('.intro');
let seen=false;
if(intro&&!reduce.matches&&!location.hash){
  try{seen=sessionStorage.getItem('talo-intro-v2')==='1';sessionStorage.setItem('talo-intro-v2','1')}catch{}
  if(!seen){
    playTaloOpening(intro);
  }
}
const closing=document.querySelector('.closing');
if(closing&&!reduce.matches&&'IntersectionObserver' in window){
 closing.classList.add('signature-pending');
 const observer=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return;
  observer.disconnect();
  playTaloOpening(closing);
 },{threshold:.22});
 observer.observe(closing.querySelector('.scene-logo'));
}

if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce.matches) {
  document.querySelector('.services')?.addEventListener('pointermove', (event) => {
    const card = event.target.closest('.service');
    if (!card || event.pointerType === 'touch') return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--pixel-x', (event.clientX - bounds.left) + 'px');
    card.style.setProperty('--pixel-y', (event.clientY - bounds.top) + 'px');
  }, {passive: true});
}



if(!reduce.matches){
  if('IntersectionObserver' in window){
    const reveal=new IntersectionObserver((entries)=>{
      for(const {target,isIntersecting} of entries){
        if(!isIntersecting)continue;
        reveal.unobserve(target);
        target.classList.add('reveal-now');
      }
    },{threshold:.14});
    document.querySelectorAll('#servicios h2,.service,#proyectos h2,.project,.contact').forEach((item,i)=>{
      item.style.setProperty('--reveal-delay',(i%3)*.065+'s');
      if(item.getBoundingClientRect().top>innerHeight*.87)reveal.observe(item);
    });
  }
  for(const bouton of document.querySelectorAll('.star-button')){
    const ns='http://www.w3.org/2000/svg';
    const track=document.createElementNS(ns,'svg');
    track.classList.add('star-track');
    track.setAttribute('aria-hidden','true');
    const rect=document.createElementNS(ns,'rect');
    rect.setAttribute('pathLength','100');
    rect.setAttribute('rx','12');
    const spark=document.createElementNS(ns,'circle');
    spark.setAttribute('r','1.7');
    spark.classList.add('star-spark');
    track.append(rect,spark);
    bouton.append(track);
    const sizeTrack=()=>{
      const w=bouton.clientWidth,h=bouton.clientHeight;
      if(!w||!h)return;
      track.setAttribute('viewBox','0 0 '+w+' '+h);
      for(const [key,value] of Object.entries({x:.5,y:.5,width:w-1,height:h-1,rx:13}))rect.setAttribute(key,value);
      const length=rect.getTotalLength();
      const points=Array.from({length:101},(_,i)=>rect.getPointAtLength(length*((i+25)%100)/100));
      spark.getAnimations().forEach(animation=>animation.cancel());
      spark.animate(points.map(({x,y})=>({transform:'translate('+x+'px,'+y+'px)'})),{duration:5000,iterations:Infinity});
    };
    sizeTrack();
    if('ResizeObserver' in window){
      const observer=new ResizeObserver(sizeTrack);
      observer.observe(bouton);
    }
  }
}



