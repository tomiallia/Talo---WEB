// Pulse envelope and easing adapted from React Bits PulseHeart.
const OUT=.4;
const back=(k,c)=>{const u=k-1;return 1+(c+1)*u**3+c*u**2};
const swellOf=(t,c)=>t<=0?0:t<OUT?1-(1-t/OUT)**3:1-back((t-OUT)/(1-OUT),c);
const format=new Intl.NumberFormat('es-AR');
const button=document.querySelector('[data-like]');
if(button){
  const path='/api/likes/'+button.dataset.like;
  const heart=button.querySelector('.heart');
  const count=button.querySelector('.like-total');
  const message=document.querySelector('.vote-status');
  const motion=matchMedia('(prefers-reduced-motion:reduce)');
  let confirmed=null,busy=false;
  function display(snapshot){
    if(confirmed&&snapshot.revision<confirmed.revision)return;
    const previous=confirmed;
    confirmed=snapshot;
    button.setAttribute('aria-pressed',String(snapshot.liked));
    button.setAttribute('aria-label',snapshot.liked?'Quitar me gusta':'Me gusta');
    count.textContent=format.format(snapshot.total);
    if(previous&&!motion.matches&&previous.liked!==snapshot.liked){
      const frames=Array.from({length:21},(_,i)=>{
        const t=i/20,scale=t<.23?1-.7*t/.23:.3+.7*swellOf((t-.23)/.77,1.7);
        return {transform:'scale('+scale+')'};
      });
      frames.push({transform:'scale(1)'});
      heart.getAnimations().forEach(a=>a.cancel());
      heart.animate(frames,{duration:560});
    }
    if(previous&&previous.total!==snapshot.total&&!motion.matches){
      count.animate([{transform:'translateY('+(snapshot.total>previous.total?'36%':'-36%')+')',opacity:.25},{transform:'translateY(0)',opacity:1}],{duration:350,easing:'ease-out'});
    }
  }
  async function fetchState(options){
    const response=await fetch(path,options);
    if(!response.ok)throw Error('Error de conexión');
    return response.json();
  }
  async function start(){
    try{
      const snapshot=await fetchState();
      display(snapshot);
      button.disabled=false;
      message.textContent='';
      if(snapshot.refreshMs){
        async function refresh(){
          if(!document.hidden&&!busy){
            try{display(await fetchState())}catch{}
          }
          setTimeout(refresh,snapshot.refreshMs);
        }
        setTimeout(refresh,snapshot.refreshMs);
        return;
      }
      const events=new EventSource(path+'/events');
      events.onmessage=event=>{display(JSON.parse(event.data));if(!busy)message.textContent=''};
    }catch{
      message.textContent='Contador sin conexión.';
      setTimeout(start,4000);
    }
  }
  button.addEventListener('click',async()=>{
    if(busy||!confirmed)return;
    busy=true;button.disabled=true;message.textContent='';
    try{
      display(await fetchState({method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({liked:!confirmed.liked})}));
    }catch{
      message.textContent='No se pudo guardar. Volvé a intentar.';
    }finally{busy=false;button.disabled=false}
  });
  start();
}

