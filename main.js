const reduce = matchMedia('(prefers-reduced-motion: reduce)');

document.addEventListener('dragstart', event => event.preventDefault());

// La apertura se reproduce una vez por sesi�n. El cierre arranca al llegar al pie.
function iniciarFirmas() {
  const intro = document.querySelector('.intro');
  if (intro && !location.hash) {
    const clave = 'talo-intro-v2';
    let vista = false;
    try {
      vista = sessionStorage.getItem(clave) === '1';
      sessionStorage.setItem(clave, '1');
    } catch {
      // La intro sigue disponible si el navegador bloquea sessionStorage.
    }
    if (!vista) playTaloOpening(intro);
  }

  const pie = document.querySelector('.closing');
  if (!pie || !('IntersectionObserver' in window)) return;
  pie.classList.add('signature-pending');
  const observador = new IntersectionObserver(([entrada]) => {
    if (!entrada.isIntersecting) return;
    observador.disconnect();
    playTaloOpening(pie);
  }, { threshold: .22 });
  observador.observe(pie.querySelector('.scene-logo'));
}

function animarSeccionesAlBajar() {
  if (!('IntersectionObserver' in window)) return;

  const observador = new IntersectionObserver(entradas => {
    for (const entrada of entradas) {
      if (!entrada.isIntersecting) continue;
      observador.unobserve(entrada.target);
      entrada.target.classList.add('reveal-now');
    }
  }, { threshold: .14 });

  const secciones = document.querySelectorAll('#servicios h2, .service, #proyectos h2, .project, .contact');
  secciones.forEach((seccion, indice) => {
    seccion.style.setProperty('--reveal-delay', (indice % 3) * .065 + 's');
    if (seccion.getBoundingClientRect().top > innerHeight * .87) {
      observador.observe(seccion);
    }
  });
}

// El destello de cada bot�n recorre su borde en cinco segundos.
function animarBorde(boton) {
  const svg = 'http://www.w3.org/2000/svg';
  const pista = document.createElementNS(svg, 'svg');
  const borde = document.createElementNS(svg, 'rect');
  const destello = document.createElementNS(svg, 'circle');

  pista.classList.add('star-track');
  pista.setAttribute('aria-hidden', 'true');
  borde.setAttribute('pathLength', '100');
  borde.setAttribute('rx', '12');
  destello.setAttribute('r', '1.7');
  destello.classList.add('star-spark');
  pista.append(borde, destello);
  boton.append(pista);

  function ajustarAlTama�o() {
    const ancho = boton.clientWidth;
    const alto = boton.clientHeight;
    if (!ancho || !alto) return;

    pista.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    const medidas = { x: .5, y: .5, width: ancho - 1, height: alto - 1, rx: 13 };
    for (const [atributo, valor] of Object.entries(medidas)) {
      borde.setAttribute(atributo, valor);
    }

    const perimetro = borde.getTotalLength();
    const recorrido = Array.from({ length: 101 }, (_, indice) => {
      const avance = ((indice + 25) % 100) / 100;
      const { x, y } = borde.getPointAtLength(avance * perimetro);
      return { transform: `translate(${x}px, ${y}px)` };
    });
    for (const animacion of destello.getAnimations()) animacion.cancel();
    destello.animate(recorrido, { duration: 5000, iterations: Infinity });
  }

  ajustarAlTama�o();
  if ('ResizeObserver' in window) new ResizeObserver(ajustarAlTama�o).observe(boton);
}

if (!reduce.matches) {
  iniciarFirmas();
  animarSeccionesAlBajar();
  document.querySelectorAll('.star-button').forEach(animarBorde);
}
