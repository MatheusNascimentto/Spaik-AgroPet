export function initAquarium(aquarium, reduction, {ambient = false} = {}) {
  const canvas = aquarium.querySelector('canvas');
  const context = canvas.getContext('2d');
  const call = aquarium.querySelector('[data-call-fish]');
  const sharkButton = aquarium.querySelector('[data-shark]');
  const hint = aquarium.querySelector('[data-fish-hint]');
  const fullscreen = aquarium.querySelector('[data-full-aquarium]');
  const deep = aquarium.querySelector('.aquarium-shop') !== null;
  if (!context) return;
  if (!ambient) aquarium.querySelector('[data-fish-controls]').hidden = false;

  const palettes = [
    ['#ffcc82', '#ec7823', '#8a3d20', '#ff9d4c'],
    ['#d6f4eb', '#94d3d7', '#2d6f87', '#b9fff1'],
    ['#fce1a2', '#f0a52a', '#a3622a', '#ffbd50'],
    ['#a8edfc', '#5483ae', '#253f70', '#93edfe'],
  ];
  const fish = Array.from({length: ambient ? 5 : 11}, (_, index) => {
    const right = index % 2 === 0;
    return {
      x: ambient ? .54 + index * .075 : .17 + (index * .159 % .68),
      y: ambient ? .28 + (index * .157 % .48) : .35 + (index * .133 % .52),
      vx: (right ? 1 : -1) * (.022 + index % 3 * .008),
      vy: 0,
      right,
      size: (ambient ? .65 : 1) - index % 5 * .072,
      phase: index * 2.03,
      palette: palettes[index % palettes.length],
    };
  });
  const bubbles = [];
  let target = null;
  let ring = null;
  let pointerStart = null;
  let width = 1;
  let height = 1;
  let frame = null;
  let last = null;
  let time = 0;
  let visible = !('IntersectionObserver' in window);
  let shark = null;
  let sharkRequested = false;

  function drawFish(animal) {
    const {x, y, size, palette: [light, middle, dark, fin], phase, vx, vy, right} = animal;
    const scale = Math.min(width < 620 ? width * .2 : width * .105, 128) * size;
    const facing = right ? 1 : -1;
    const angle = Math.max(-.35, Math.min(.35, Math.atan2(vy, Math.abs(vx) + .05)));
    const flap = Math.sin(time * 9 + phase) * .083;

    context.save();
    context.translate(x * width, y * height);
    context.rotate(angle * facing);
    context.scale(scale * facing, scale);

    context.beginPath();
    context.moveTo(-.25, .015);
    context.quadraticCurveTo(-.41, -.035, -.58 + flap, -.205);
    context.quadraticCurveTo(-.64 + flap, -.04, -.59 + flap, .2);
    context.quadraticCurveTo(-.43, .11, -.25, .045);
    context.fillStyle = fin;
    context.globalAlpha = .86;
    context.fill();
    context.globalAlpha = 1;

    context.beginPath();
    context.moveTo(-.2, -.12);
    context.quadraticCurveTo(-.09, -.36, .17, -.21 - flap * .28);
    context.lineTo(.21, -.12);
    context.quadraticCurveTo(.06, -.07, -.2, -.12);
    context.fillStyle = fin;
    context.fill();

    const body = context.createLinearGradient(-.01, -.22, .08, .22);
    body.addColorStop(0, dark);
    body.addColorStop(.51, middle);
    body.addColorStop(.79, light);
    body.addColorStop(1, middle);
    context.beginPath();
    context.moveTo(-.31, .018);
    context.bezierCurveTo(-.18, -.255, .29, -.245, .429, -.039);
    context.quadraticCurveTo(.48, .025, .38, .098);
    context.bezierCurveTo(.2, .246, -.19, .191, -.31, .04);
    context.closePath();
    context.fillStyle = body;
    context.fill();

    context.beginPath();
    context.moveTo(-.2, .018);
    context.quadraticCurveTo(.07, -.011, .268, .041);
    context.strokeStyle = light + 'a8';
    context.lineWidth = .012;
    context.stroke();

    context.beginPath();
    context.moveTo(.115, .053);
    context.quadraticCurveTo(.065, .2, -.055, .213);
    context.quadraticCurveTo(-.03, .1, .115, .053);
    context.fillStyle = fin + 'a8';
    context.fill();

    context.beginPath();
    context.arc(.31, -.051, .045, 0, Math.PI * 2);
    context.fillStyle = '#fff3df';
    context.fill();
    context.beginPath();
    context.arc(.323, -.051, .029, 0, Math.PI * 2);
    context.fillStyle = '#182b35';
    context.fill();
    context.beginPath();
    context.arc(.333, -.064, .01, 0, Math.PI * 2);
    context.fillStyle = '#fff';
    context.fill();
    context.restore();
  }

  function drawShark() {
    const scale = Math.min(width * (width < 620 ? .39 : .235), 268);
    context.save();
    context.translate(shark.x * width, shark.y * height);
    context.scale(scale, scale);

    const body = context.createLinearGradient(0, -.16, 0, .19);
    body.addColorStop(0, '#273f56');
    body.addColorStop(.56, '#638798');
    body.addColorStop(1, '#b8d4d6');
    const tail = Math.sin(time * 5.3) * .07;
    context.beginPath();
    context.moveTo(-.39, -.005);
    context.bezierCurveTo(-.47, -.04, -.52 + tail, -.20, -.69 + tail, -.27);
    context.quadraticCurveTo(-.66 + tail, -.03, -.59 + tail, .002);
    context.quadraticCurveTo(-.62 + tail, .09, -.69 + tail, .22);
    context.quadraticCurveTo(-.52, .15, -.38, .049);
    context.fillStyle = '#557386';
    context.fill();

    context.beginPath();
    context.moveTo(-.22, -.106);
    context.quadraticCurveTo(-.124, -.2, -.092, -.34);
    context.quadraticCurveTo(.03, -.28, .091, -.135);
    context.closePath();
    context.fillStyle = '#415d70';
    context.fill();

    context.beginPath();
    context.moveTo(-.49, .028);
    context.bezierCurveTo(-.27, -.17, .13, -.202, .37, -.123);
    context.bezierCurveTo(.49, -.08, .593, -.021, .54, .019);
    context.bezierCurveTo(.45, .101, .17, .16, -.1, .10);
    context.quadraticCurveTo(-.35, .077, -.49, .028);
    context.fillStyle = body;
    context.fill();

    context.beginPath();
    context.moveTo(.13, .049);
    context.quadraticCurveTo(.04, .228, -.19, .28);
    context.quadraticCurveTo(-.159, .155, .033, .063);
    context.closePath();
    context.fillStyle = '#547787';
    context.fill();
    context.beginPath();
    context.ellipse(.377, -.047, .029, .024, 0, 0, Math.PI * 2);
    context.fillStyle = '#162d3b';
    context.fill();
    context.beginPath();
    context.moveTo(.466, .051);
    context.quadraticCurveTo(.405, .097, .327, .067);
    context.strokeStyle = '#375464';
    context.lineWidth = .009;
    context.stroke();
    for (let i = 0; i < 3; i++) {
      const x = .241 + i * .018;
      context.beginPath();
      context.moveTo(x, -.007);
      context.quadraticCurveTo(x - .016, .018, x, .045);
      context.stroke();
    }
    context.restore();
  }

  function setShark(on) {
    sharkRequested = on;
    if (on && !shark) shark = {x: -.09, y: .59, age: 0};
    if (on && shark.x > 1.04) shark.x = -.23;
    if (on) shark.age = 0;
    sharkButton.setAttribute('aria-pressed', String(on));
    hint.textContent = on
      ? 'Guie os peixes com o mouse ou o toque para longe do tubarão.'
      : 'Toque na água ou passe o mouse para guiar os peixes.';
    request();
  }

  function advanceShark(seconds) {
    shark.age += seconds;
    if (sharkRequested && shark.age > 15) setShark(false);
    shark.x += seconds * (sharkRequested ? .086 : .174);
    shark.y = .59 + Math.sin(shark.age * .72) * .125;
    if (shark.x > 1.28 && sharkRequested) shark.x = -.23;
    else if (shark.x > 1.28) shark = null;
  }

  function advance(animal, school, seconds) {
    const drift = Math.cos(time * .7 + animal.phase);
    let vx = (Math.sign(animal.vx) || 1) * (.043 + .019 * drift);
    let vy = deep
      ? Math.sin(time * .62 + animal.phase) * .082
      : Math.sin(time * 1.27 + animal.phase) * .026;
    if (animal.x < .08) vx = Math.abs(vx);
    if (animal.x > .92) vx = -Math.abs(vx);
    if (animal.y < .29) vy = Math.abs(vy) + .014;
    if (animal.y > (deep ? .91 : .86)) vy = -Math.abs(vy) - .014;
    if (target && target.until > time) {
      const aimX = target.x + Math.cos(animal.phase) * .12;
      const aimY = target.y + Math.sin(animal.phase) * .105;
      vx = Math.max(-.19, Math.min(.19, (aimX - animal.x) * target.pull));
      vy = Math.max(-.15, Math.min(.15, (aimY - animal.y) * target.pull));
    }
    if (shark) {
      const dx = animal.x - (shark.x + .063);
      const dy = animal.y - shark.y;
      const gap = Math.hypot(dx, dy * 1.12);
      if (gap > 0 && gap < .22) {
        const escape = .41 * (1 - gap / .22);
        vx += dx / gap * escape;
        vy += dy / gap * escape;
      }
    }
    const spacing = width < 620 ? .13 : .087;
    for (const neighbor of school) {
      if (neighbor === animal) continue;
      const dx = animal.x - neighbor.x;
      const dy = animal.y - neighbor.y;
      const gap = Math.hypot(dx, dy * 1.35);
      if (gap > 0 && gap < spacing) {
        const push = .084 * (1 - gap / spacing);
        vx += dx / gap * push;
        vy += dy / gap * push;
      }
    }
    const blend = 1 - Math.exp(-seconds * 3.6);
    animal.vx += (vx - animal.vx) * blend;
    animal.vy += (vy - animal.vy) * blend;
    animal.x = Math.max(.035, Math.min(.965, animal.x + animal.vx * seconds));
    animal.y = Math.max(.16, Math.min(deep ? .95 : .91, animal.y + animal.vy * seconds));
    if (Math.abs(animal.vx) > .014) animal.right = animal.vx > 0;
  }

  function drawEffects(seconds) {
    if (ring) {
      ring.life += seconds;
      if (ring.life > 1.05) ring = null;
      else {
        const progress = ring.life / 1.05;
        context.beginPath();
        context.arc(ring.x * width, ring.y * height, 9 + progress * 49, 0, Math.PI * 2);
        context.strokeStyle = 'rgba(192,244,255,' + (1 - progress) * .8 + ')';
        context.lineWidth = 1.6;
        context.stroke();
      }
    }
    for (let index = bubbles.length - 1; index >= 0; index--) {
      const bubble = bubbles[index];
      bubble.life += seconds;
      if (bubble.life > 1.7 || bubble.y < -.03) {
        bubbles.splice(index, 1);
        continue;
      }
      bubble.x += Math.sin(bubble.life * 6 + index) * .012 * seconds;
      bubble.y -= bubble.speed * seconds;
      context.beginPath();
      context.arc(bubble.x * width, bubble.y * height, bubble.size + bubble.life * 2, 0, Math.PI * 2);
      context.strokeStyle = 'rgba(210,251,255,' + (1 - bubble.life / 1.7) * .9 + ')';
      context.lineWidth = 1.45;
      context.stroke();
    }
  }

  function request() {
    const active = !ambient || aquarium.classList.contains('is-active');
    if (frame === null && visible && active && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function draw(seconds) {
    context.clearRect(0, 0, width, height);
    if (shark && seconds > 0) advanceShark(seconds);
    if (shark) drawShark();
    const school = fish.slice(0, width < 620 ? 8 : 11);
    for (const animal of school) {
      if (seconds > 0) advance(animal, school, seconds);
      drawFish(animal);
    }
    drawEffects(seconds);
  }

  function tick(now) {
    frame = null;
    const raw = last === null ? 0 : Math.min((now - last) / 1000, .039);
    last = now;
    const interactive = shark || (target && target.until > time);
    const seconds = raw * (reduction.matches && !interactive ? .38 : 1);
    time += seconds;
    draw(seconds);
    request();
  }

  function measure() {
    const bounds = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2);
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (visible) draw(0);
    request();
  }

  function focusWater(x, y) {
    target = {x, y, until: time + 3.2, pull: .70};
    ring = {x, y, life: 0};
    for (let index = 0; index < 8; index++) {
      bubbles.push({x: x + (index - 3.5) * .012, y: y + (index % 3) * .022,
        speed: .076 + index % 3 * .036, size: 3 + index % 4, life: 0});
    }
  }

  function point(event) {
    const bounds = canvas.getBoundingClientRect();
    return [(event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height];
  }

  function bindInteraction() {
    canvas.addEventListener('pointerdown', (event) => { pointerStart = [event.clientX, event.clientY]; });
    canvas.addEventListener('pointercancel', () => { pointerStart = null; });
    canvas.addEventListener('pointerup', (event) => {
      if (pointerStart && Math.hypot(event.clientX - pointerStart[0], event.clientY - pointerStart[1]) < 17) {
        focusWater(...point(event));
      }
      pointerStart = null;
    });
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || (reduction.matches && !sharkRequested) || (target?.pull === .70 && target.until > time)) return;
      const [x, y] = point(event);
      target = {x, y, until: time + .75, pull: .28};
    });
    call.addEventListener('click', () => focusWater(width < 620 ? .52 : .68, .61));
    sharkButton.addEventListener('click', () => setShark(!sharkRequested));

    let windowExpanded = false;
    let previousScroll = 0;
    const background = [...document.querySelectorAll('body > .site-header, body > .site-footer, body > .skip-link, main > section, main > #loja, main > .spike-welcome')]
      .filter((element) => element !== aquarium);
    function expandInWindow(expand) {
      if (expand) previousScroll = window.scrollY;
      windowExpanded = expand;
      aquarium.classList.toggle('aquarium-expanded', expand);
      document.body.classList.toggle('aquarium-open', expand);
      for (const element of background) element.inert = expand;
      if (expand) {
        aquarium.setAttribute('role', 'dialog');
        aquarium.setAttribute('aria-modal', 'true');
      } else {
        aquarium.removeAttribute('role');
        aquarium.removeAttribute('aria-modal');
        window.scrollTo(0, previousScroll);
      }
      const label = expand ? 'Sair da tela cheia' : 'Tela cheia';
      fullscreen.setAttribute('aria-label', label);
      fullscreen.title = label;
      fullscreen.focus({preventScroll: true});
      measure();
    }

    fullscreen.addEventListener('click', () => expandInWindow(!windowExpanded));
    aquarium.addEventListener('keydown', (event) => {
      if (windowExpanded && event.key === 'Escape') expandInWindow(false);
    });
  }

  if (ambient) {
    new MutationObserver(() => {
      last = null;
      request();
    }).observe(aquarium, {attributeFilter: ['class']});
  } else bindInteraction();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = null;
      if (visible) {
        draw(0);
        request();
      }
    }).observe(aquarium);
  }
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(canvas);
  else window.addEventListener('resize', measure);
  document.addEventListener('visibilitychange', () => {
    last = null;
    request();
  });
  measure();
}
