const motion=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover:hover) and (pointer:fine)');
if(!motion.matches&&fine.matches){
  const hero=document.querySelector('.hero');
  let x=.8,y=1,targetX=x,targetY=y,frame=0;
  function animateDepth(){
    x+=(targetX-x)*.17;
    y+=(targetY-y)*.17;
    hero.style.setProperty('--dx',x+'px');
    hero.style.setProperty('--dy',y+'px');
    frame=Math.abs(targetX-x)+Math.abs(targetY-y)>.008?requestAnimationFrame(animateDepth):0;
  }
  function setDepth(dx,dy){
    targetX=dx;targetY=dy;
    if(!frame)frame=requestAnimationFrame(animateDepth);
  }
  hero.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    const r=hero.getBoundingClientRect();
    setDepth(((e.clientX-r.left)/r.width-.5)*3,1.5-(e.clientY-r.top)/r.height*1.8);
  },{passive:true});
  hero.addEventListener('pointerleave',()=>setDepth(.8,1));
  for(const card of document.querySelectorAll('.project')){
    const art=card.querySelector('.project-art');
    card.addEventListener('pointermove',e=>{
      const r=art.getBoundingClientRect();
      art.style.setProperty('--chroma-x',e.clientX-r.left+'px');
      art.style.setProperty('--chroma-y',e.clientY-r.top+'px');
    },{passive:true});
  }
}
