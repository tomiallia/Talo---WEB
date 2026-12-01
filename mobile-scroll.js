const touchScroll=matchMedia('(hover:none) and (pointer:coarse)');
const simpleMotion=matchMedia('(prefers-reduced-motion:reduce)');
if(touchScroll.matches&&!simpleMotion.matches){
  const services=[...document.querySelectorAll('.service')];
  const projects=[...document.querySelectorAll('.project-art')];
  for(const target of document.querySelectorAll('#servicios h2,#proyectos h2,.section-lead,.contact')){
    if('IntersectionObserver' in window){
      const reveal=new IntersectionObserver(([entry])=>{
        if(entry.isIntersecting){target.classList.add('reveal-now');reveal.disconnect()}
      },{threshold:.15});
      reveal.observe(target);
    }
  }
  let active=null,raf=0;
  const clamp=value=>Math.max(0,Math.min(1,value));
  function update(){
    raf=0;
    const height=innerHeight;
    const focus=height*.53;
    let closest=null,distance=height*.29;
    for(const card of services){
      const rect=card.getBoundingClientRect();
      const d=Math.abs(rect.top+rect.height/2-focus);
      if(d<distance&&rect.bottom>0&&rect.top<height){distance=d;closest=card}
    }
    if(active!==closest){
      active?.dispatchEvent(new Event('talo-scroll-off'));
      closest?.dispatchEvent(new Event('talo-scroll-on'));
      active=closest;
    }
    for(const art of projects){
      const r=art.getBoundingClientRect();
      if(r.bottom<0||r.top>height)continue;
      const progress=clamp((height*.81-r.top)/(height*.59));
      art.style.setProperty('--chroma-y',(15+progress*70)+'%');
      art.style.setProperty('--chroma-x',(29+progress*42)+'%');
      art.style.setProperty('--scroll-color',String(Math.sin(progress*Math.PI)*.95));
    }
  }
  function queue(){if(!raf)raf=requestAnimationFrame(update)}
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue,{passive:true});
  queue();
}

