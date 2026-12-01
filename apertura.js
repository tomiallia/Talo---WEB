const openingTimes = [0, 455, 890, 1270, 1760, 1950];

// The reveal fronts cross the full thickness of the brushwork. The artwork
// supplies the silhouette, so a narrow guide cannot cut a notch into an edge.
const tCrossbar = new Path2D('M0 0H887V237H290Q254 187 195 187Q164 189 148 239H0Z');
function signatureFront(ctx, index, progress) {
  if (index === 0) {
    const across = Math.min(1, progress / .58);
    const down = Math.max(0, (progress - .49) / .51);
    const x = 27 + 485 * across;
    ctx.save();
    ctx.clip(tCrossbar);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x - 37, 0);
    ctx.bezierCurveTo(x + 16, 70, x + 22, 157, x - 34, 268);
    ctx.lineTo(0, 268);
    ctx.fill();
    ctx.restore();
    if (down > 0) {
      const y = 159 + 311 * down;
      ctx.beginPath();
      ctx.moveTo(123, 136);
      ctx.lineTo(282, 136);
      ctx.lineTo(282, y - 14);
      ctx.quadraticCurveTo(189, y + 28, 123, y - 3);
      ctx.fill();
    }
    return;
  }
  if (index === 3) {
    ctx.save();
    // Shear the sweep to follow the slant of the O and keep its counter open.
    ctx.transform(1, 0, -.14, 1, 665, 224);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 395, -Math.PI / 2, -Math.PI / 2 + progress * 2 * Math.PI);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (index === 4) {
    ctx.beginPath();
    ctx.ellipse(774, 83, 108 * progress, 125 * progress, -.15, 0, 2 * Math.PI);
    ctx.fill();
    return;
  }
  const left = index === 1 ? 195 : 371;
  const right = index === 1 ? 455 : 614;
  const y = (index === 1 ? 92 : 40) + (index === 1 ? 366 : 422) * progress;
  ctx.save();
  if (index === 2) {
    // Finish the stem before sweeping into the raised end of the foot.
    const foot = 493 + 127 * Math.max(0, (progress - .69) / .31);
    ctx.beginPath();
    ctx.moveTo(left, 0);
    ctx.lineTo(right, 0);
    ctx.lineTo(right, 214);
    ctx.lineTo(foot, 245);
    ctx.lineTo(foot, 453);
    ctx.lineTo(left, 453);
    ctx.clip();
  }
  ctx.beginPath();
  ctx.moveTo(left, 0);
  ctx.lineTo(right, 0);
  ctx.lineTo(right, y - 30);
  ctx.bezierCurveTo(right - 51, y + 15, left + 63, y + 16, left, y - 3);
  ctx.fill();
  ctx.restore();
}

function playTaloOpening(intro) {
  const isOpening = intro.classList.contains('intro');
  const mount = intro.querySelector('.scene-logo');
  const official = mount.querySelector('img');
  const canvas = document.createElement('canvas');
  const mask = document.createElement('canvas');
  const layer = document.createElement('canvas');
  const contexts = [canvas, mask, layer].map(surface => surface.getContext('2d'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || contexts.some(context => !context)) {
    intro.classList.remove('signature-pending');
    return;
  }
  const [view, trace, ink] = contexts;
  const steps = Array.from({length: 4}, (_, index) => {
    const image = new Image();
    image.src = 'assets/apertura-' + (index + 1) + '.webp';
    return image;
  });
  steps.push(official);
  const ash = intro.querySelector('.intro-flight');
  if (ash) {
    const spark = new Image();
    spark.alt = '';
    spark.src = 'assets/apertura-destello.webp';
    ash.replaceChildren(spark);
  }
  let stopped = false;
  let frame;
  let departed = false;
  let impacted = false;
  let flight;

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    if (isOpening) intro.hidden = true;
    flight?.cancel();
    mount.replaceChildren(official);
    mount.style.removeProperty('opacity');
    intro.classList.remove('signature-pending', 'depart', 'impact');
    intro.style.removeProperty('--impact-clock');
    removeEventListener('keydown', skip);
    motion.removeEventListener('change', onMotionChange);
  }
  function skip(event) {
    if (event.key === 'Escape' || event.key === 'Tab') stop();
  }
  function onMotionChange(event) {
    if (event.matches) stop();
  }

  function drawStep(index, advance) {
    view.globalCompositeOperation = 'source-over';
    view.clearRect(0, 0, canvas.width, canvas.height);
    if (index > 0) view.drawImage(steps[index - 1], 0, 0, canvas.width, canvas.height);
    trace.setTransform(1, 0, 0, 1, 0, 0);
    trace.clearRect(0, 0, mask.width, mask.height);
    trace.setTransform(mask.width / 887, 0, 0, mask.height / 443.5, 0, 0);
    signatureFront(trace, index, advance);
    ink.globalCompositeOperation = 'source-over';
    ink.clearRect(0, 0, layer.width, layer.height);
    ink.drawImage(steps[index], 0, 0, layer.width, layer.height);
    ink.globalCompositeOperation = 'destination-in';
    ink.drawImage(mask, 0, 0);
    view.globalCompositeOperation = 'destination-out';
    view.drawImage(mask, 0, 0);
    view.globalCompositeOperation = 'lighter';
    view.drawImage(layer, 0, 0);
    view.globalCompositeOperation = 'source-over';
  }

  function sendSpark() {
    const rect = mount.getBoundingClientRect();
    const scene = intro.getBoundingClientRect();
    const width = rect.width * 255 / 1774;
    const height = rect.height * 275 / 887;
    const left = rect.left - scene.left + rect.width * 1421 / 1774;
    const top = rect.top - scene.top + rect.height * 30 / 887;
    ash.style.left = left + 'px';
    ash.style.top = top + 'px';
    ash.style.width = width + 'px';
    ash.style.height = height + 'px';
    const travelX = scene.width / 2 - left - width / 2;
    const travelY = -top - height * .18;
    mount.replaceChildren(canvas);
    view.clearRect(0, 0, canvas.width, canvas.height);
    view.drawImage(steps[3], 0, 0, canvas.width, canvas.height);
    intro.classList.add('depart');
    flight = ash.animate([
      { transform: 'translate(0, 0)', offset: 0 },
      { transform: 'translate(' + travelX * .22 + 'px,' + travelY * .47 + 'px) scale(.9)', offset: .42 },
      { transform: 'translate(' + travelX + 'px,' + travelY + 'px) scale(.58)', offset: 1 }
    ], {duration: 850, easing: 'cubic-bezier(.42,.08,.24,1)', fill: 'both'});
    flight.pause();
  }

  addEventListener('keydown', skip);
  motion.addEventListener('change', onMotionChange);
  Promise.all([...steps, ...(ash ? ash.children : [])].map(image => image.decode())).then(() => {
    if (stopped) return;
    if (isOpening) intro.hidden = false;
    intro.classList.remove('signature-pending');
    canvas.className = 'signature-drawing';
    const width = Math.min(1774, Math.max(800, Math.round(mount.getBoundingClientRect().width * devicePixelRatio)));
    for (const surface of [canvas, mask, layer]) {
      surface.width = width;
      surface.height = Math.round(width / 2);
    }
    mount.replaceChildren(canvas);
    let start;
    function tick(now) {
      start ??= now;
      const time = now - start;
      if (!isOpening && time >= openingTimes.at(-1)) {
        stop();
        return;
      }
      if (time < 1950) {
        const index = openingTimes.findLastIndex(at => at <= time);
        drawStep(index, (time - openingTimes[index]) / (openingTimes[index + 1] - openingTimes[index]));
      } else if (time < 2600) {
        if (canvas.parentElement === mount) mount.replaceChildren(official);
      } else if (!departed) {
        departed = true;
        sendSpark();
      }
      if (departed) {
        const rise = time - 2600;
        flight.currentTime = Math.min(850, rise);
        const fade = Math.max(0, Math.min(1, (rise - 320) / 500));
        mount.style.opacity = 1 - fade * fade;
      }
      if (time >= 3450 && !impacted) {
        impacted = true;
        intro.classList.add('impact');
      }
      if (impacted) {
        intro.style.setProperty('--impact-clock', -(time - 3450) + 'ms');
      }
      if (time >= 4000) stop();
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }).catch(stop);
}
