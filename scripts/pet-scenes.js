const clamp = (value, floor, ceiling) => Math.min(ceiling, Math.max(floor, value));
const lerp = (from, to, progress) => from + (to - from) * progress;
const walkingPose = (distance, stride) => 1 + Math.floor(distance / stride * 4) % 4;

function makePosePlayer(actor) {
  const images = [...actor.querySelectorAll('img')];
  let active = images.findIndex((image) => !image.hidden);

  return {
    ready: Promise.all(images.map((image) => image.decode().catch(() => {}))),
    show(position) {
      if (active === position || !images[position].naturalWidth) return;
      images[active].hidden = true;
      images[position].hidden = false;
      active = position;
    },
  };
}

function onVisible(element, callback, threshold = .3) {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < threshold) return;
    observer.disconnect();
    callback();
  }, {threshold});
  observer.observe(element);
  return observer;
}

export function initFaqCat(faq) {
  const stage = faq.querySelector('[data-cat-scene]');
  const actor = stage.querySelector('.faq-cat-actor');
  const note = stage.querySelector('.faq-cat-note');
  const replay = faq.querySelector('[data-cat-replay]');
  const poses = makePosePlayer(actor);
  const captions = {
    todos: 'Pode perguntar!',
    entrega: 'A Spaik vai até você.',
    aquarismo: 'Bora falar de peixes?',
    loja: 'Vamos achar o que você precisa.',
    cupons: 'De olho nas ofertas!',
  };
  let frame = 0;
  let sequence = 0;
  let inView = false;
  let entered = false;
  let walking = false;
  stage.classList.add('is-waiting');
  replay.hidden = false;

  function stop() {
    cancelAnimationFrame(frame);
    actor.style.removeProperty('transform');
    for (const element of [actor, note]) {
      element.getAnimations().forEach((animation) => animation.cancel());
    }
  }

  function showNote(delay = 0) {
    note.animate([{opacity: 0, transform: 'translateY(5px) scale(.9)'}, {opacity: 1, transform: 'translateY(0) scale(1)'}],
      {duration: 300, delay, easing: 'ease-out', fill: 'backwards'});
  }

  async function enter() {
    entered = true;
    walking = true;
    const run = ++sequence;
    stop();
    await poses.ready;
    if (run !== sequence) return;
    const distance = Math.ceil(actor.getBoundingClientRect().right + 16);
    const duration = clamp(1400 + distance * 2.6, 1750, 2850);
    const stride = clamp(Math.min(actor.clientWidth, actor.clientHeight) * .52, 46, 97);
    const bob = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1.4 : 2.7;
    const slowDownAt = .82;
    const walkingTime = duration * .83;
    poses.show(1);
    actor.style.transform = 'translate3d(' + -distance + 'px,0,0)';
    stage.classList.remove('is-waiting');
    showNote(duration * .91);
    const began = performance.now();

    function step(now) {
      const elapsed = now - began;
      if (elapsed >= duration) {
        poses.show(0);
        actor.style.removeProperty('transform');
        walking = false;
        return;
      }

      if (elapsed < walkingTime) {
        const progress = elapsed / walkingTime;
        const easeTail = Math.max(0, (progress - slowDownAt) / (1 - slowDownAt));
        const taper = (1 - slowDownAt) * .5;
        const traveled = distance * (progress - taper * easeTail ** 2) / (1 - taper);
        const lift = -bob * Math.sin(traveled / stride * Math.PI * 2) ** 2 * (1 - easeTail);
        poses.show(walkingPose(traveled, stride));
        actor.style.transform = 'translate3d(' + (traveled - distance) + 'px,' + lift + 'px,0)';
      } else {
        const settle = (elapsed - walkingTime) / (duration - walkingTime);
        const squat = Math.sin(settle * Math.PI) * 3;
        poses.show(settle < .73 ? 5 : 0);
        actor.style.transform = 'translate3d(0,' + squat + 'px,0) scaleY(' + (1 - squat * .012) + ')';
      }
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }

  function react(topic) {
    if (!Object.hasOwn(captions, topic)) return;
    note.textContent = captions[topic];
    if (!entered || walking) return;

    stop();
    poses.show(0);
    actor.animate([{transform: 'rotate(0)'}, {transform: 'translateY(-8px) rotate(-5deg)', offset: .4},
      {transform: 'translateY(1px) rotate(2deg)', offset: .75}, {transform: 'rotate(0)'}],
    {duration: 450, easing: 'cubic-bezier(.2,.8,.25,1)'});
    showNote(80);
  }

  function enterWhenVisible() {
    if (!inView || (scrollY < 18 && location.hash !== '#duvidas')) return;
    observer.disconnect();
    window.removeEventListener('scroll', enterWhenVisible);
    if (!entered) enter();
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .24;
    enterWhenVisible();
  }, {threshold: .24, rootMargin: '0px 0px -' + Math.round(innerHeight * .1) + 'px 0px'});
  observer.observe(stage);
  window.addEventListener('scroll', enterWhenVisible, {passive: true});
  replay.addEventListener('click', () => {
    note.textContent = captions.todos;
    enter();
  });
  return react;
}

export function initSpikeGuides() {
  const guides = [...document.querySelectorAll('[data-spike-guide]')].map((stage) => {
    const dog = stage.querySelector('.spike-guide-walker');
    const bubble = stage.querySelector('.spike-guide-bubble');
    const poses = makePosePlayer(dog);
    stage.classList.add('is-ready');
    return {
      stage, dog, bubble, poses, current: 0,
      onScroll: stage.dataset.spikeGuide === 'scroll',
      fromRight: stage.dataset.guideFrom === 'right',
      stopAt: Number(stage.dataset.guideStop),
    };
  });
  if (!guides.length) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pending = false;
  let lastFrame = 0;

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(draw);
  }

  function draw(now) {
    pending = false;
    const seconds = lastFrame ? Math.min((now - lastFrame) / 1000, .036) : .016;
    lastFrame = now;
    const viewHeight = innerHeight;
    const startLine = viewHeight * .9;
    const scrollLength = Math.max(210, viewHeight * .41);
    let unfinished = false;

    for (const guide of guides) {
      const {stage, dog, bubble, poses, onScroll, fromRight, stopAt} = guide;
      const rect = stage.getBoundingClientRect();
      const onscreen = rect.bottom > 0 && rect.top < viewHeight;
      const intended = scrollY > 12 || location.hash === '#loja' || location.hash === '#produtos-da-loja';
      const target = onScroll
        ? (intended ? clamp((startLine - rect.top) / scrollLength, 0, 1) : 0)
        : (onscreen ? 1 : guide.current);

      if (!target) guide.current = 0;
      else if (onscreen) {
        const duration = clamp(.64 + rect.width * .0006, .78, 1.35);
        guide.current = Math.min(Math.max(target, guide.current), guide.current + seconds / duration);
        if (guide.current < target) unfinished = true;
      }

      const progress = guide.current;
      const walk = clamp(progress / .84, 0, 1);
      const width = dog.offsetWidth;
      const bleed = Math.min(28, rect.width * .065);
      const start = fromRight ? rect.width - width + bleed : -bleed;
      const stop = rect.width * stopAt - width / 2;
      const x = lerp(start, stop, walk);
      const traveled = Math.abs(x - start);
      const stride = clamp(width * .61, 46, 84);
      const bob = (reduced.matches ? 1.15 : 2.7) * Math.sin(traveled / stride * Math.PI * 2) ** 2;
      const y = -lerp(36, 0, walk) - (walk < 1 ? bob : 0);
      const appearance = clamp(progress * 12, 0, 1);
      const speaks = clamp((progress - .84) / .15, 0, 1);
      dog.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      dog.style.opacity = appearance;
      poses.show(walk < 1 ? walkingPose(traveled, stride) : 0);
      bubble.style.transform = 'translate3d(' + x + 'px,' + (y + (1 - speaks) * 5) + 'px,0)';
      bubble.style.opacity = speaks;
    }

    if (unfinished) schedule();
    else lastFrame = 0;
  }

  for (const {poses} of guides) poses.ready.then(schedule);
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  schedule();
}

export function initContactBird() {
  const section = document.querySelector('[data-bird-scene]');
  if (!section) return;
  const actor = section.querySelector('.contact-bird');
  const button = section.querySelector('[data-bird-replay]');
  const poses = makePosePlayer(actor);
  let frame = 0;
  let sequence = 0;
  actor.classList.add('is-waiting');
  button.hidden = false;

  async function fly() {
    const run = ++sequence;
    cancelAnimationFrame(frame);
    actor.getAnimations().forEach((animation) => animation.cancel());
    await poses.ready;
    if (run !== sequence) return;

    poses.show(0);
    actor.classList.remove('is-waiting');
    const width = section.querySelector('.visit-grid').clientWidth;
    const travel = width + actor.clientWidth * .12;
    const duration = 3200;
    const flight = actor.animate([
      {opacity: 0, transform: 'translate(' + -travel + 'px,58px) scale(.84) rotate(-9deg)', offset: 0},
      {opacity: 1, transform: 'translate(' + -travel * .76 + 'px,' + (width < 540 ? '54px' : '88px') + ') scale(.92) rotate(3deg)', offset: .23},
      {transform: 'translate(' + -travel * .46 + 'px,32px) scale(.95) rotate(-9deg)', offset: .48},
      {transform: 'translate(' + -travel * .15 + 'px,-14px) scale(.99) rotate(-5deg)', offset: .72},
      {transform: 'translate(-7px,-6px) rotate(2deg)', offset: .91},
      {transform: 'translate(0,1px) rotate(.7deg)', offset: .97},
      {opacity: 1, transform: 'translate(0,0) rotate(0)', offset: 1},
    ], {duration, easing: 'cubic-bezier(.23,.47,.58,1)', fill: 'forwards'});

    function flap() {
      const time = flight.currentTime ?? 0;
      const rhythm = time < 1360 ? 480 : 570;
      const phase = time < 1360 ? time % rhythm : (time - 1360) % rhythm;
      poses.show(time >= duration * .89 ? 2 : phase >= rhythm * .48 && phase < rhythm * .86 ? 1 : 0);
      if (flight.playState !== 'finished') frame = requestAnimationFrame(flap);
    }

    frame = requestAnimationFrame(flap);
  }

  const observer = onVisible(section, fly, .24);
  button.addEventListener('click', () => {
    observer.disconnect();
    fly();
  });
}

export function initFooterPlay() {
  const footer = document.querySelector('[data-footer-play]');
  if (!footer) return;
  const yard = footer.querySelector('.footer-yard');
  const dogs = [...yard.querySelectorAll('.footer-dog')];
  const shadows = [...yard.querySelectorAll('.footer-dog-shadow')];
  const dogPoses = dogs.map(makePosePlayer);
  const ball = yard.querySelector('.footer-ball');
  const ballShadow = yard.querySelector('.footer-ball-shadow');
  const button = footer.querySelector('[data-yard-replay]');
  const cycle = 3.6;
  const half = cycle / 2;
  const wrap = (time) => ((time % cycle) + cycle) % cycle;
  let geometry;
  let frame = 0;
  let sequence = 0;
  let elapsed = 0;
  button.hidden = false;

  function measure() {
    const height = yard.clientHeight;
    const center = yard.clientWidth / 2;
    const ballRadius = ball.offsetWidth / 2;
    const stride = Math.min(23, center * .11);
    const jumpHeight = Math.min(height * .17, 58);
    const ground = height * .83;
    const [spike, friend] = dogs;
    const angle = Math.PI * .05;
    const noseX = friend.clientWidth * (.15 - .5);
    const noseY = friend.clientHeight * (.24 - .96) * 1.065;
    const contacts = [
      {
        x: spike.offsetLeft + spike.clientWidth * .98 + stride + ballRadius * .78,
        y: ground - spike.clientHeight * .632 - jumpHeight - spike.clientWidth * .09,
      },
      {
        x: friend.offsetLeft + friend.clientWidth * .5 - stride + noseX * Math.cos(angle) - noseY * Math.sin(angle) - ballRadius * .78,
        y: ground - friend.clientHeight * .04 - jumpHeight + noseX * Math.sin(angle) + noseY * Math.cos(angle),
      },
    ];
    geometry = {height, center, ballRadius, stride, jumpHeight, contacts,
      low: ground - ballRadius * .9, shadowRadius: ballShadow.offsetWidth / 2};
  }

  function moveDog(time, index) {
    const impact = .35 + index * half;
    const relative = wrap(time - impact + .8) - .8;
    const progress = clamp((relative + .27) / .54, 0, 1);
    const arc = 4 * progress * (1 - progress);
    const anticipation = relative > -.43 && relative < -.27 ? Math.sin((relative + .43) / .16 * Math.PI) : 0;
    const landing = relative > .27 && relative < .41 ? Math.sin((relative - .27) / .14 * Math.PI) : 0;
    const dir = index ? -1 : 1;
    const x = dir * geometry.stride * arc;
    const y = -geometry.jumpHeight * arc;
    const tilt = dir * (-9 * arc + 4 * anticipation + 4 * landing);
    const stretch = 1 + .065 * arc - .13 * anticipation - .095 * landing;
    dogs[index].style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + tilt + 'deg) scaleY(' + stretch + ')';
    shadows[index].style.transform = 'translateX(' + x + 'px) scale(' + (1 - .46 * arc) + ')';
    shadows[index].style.opacity = 1 - .62 * arc;

    if (index === 0) dogPoses[index].show(arc > .38 ? 2 : anticipation > .2 || landing > .25 ? 1 : 0);
    else dogPoses[index].show(relative >= -.22 && relative < .16 ? 1 : relative >= .16 && relative < .36 ? 2 : 0);
  }

  function render(time) {
    moveDog(time, 0);
    moveDog(time, 1);
    const {contacts: [left, right], center, low, height, ballRadius, shadowRadius} = geometry;
    const phase = wrap(time - .35);
    const forward = phase < half;
    const from = forward ? left : right;
    const to = forward ? right : left;
    const beat = phase % half;
    const bounceAt = .83;
    const fall = beat < bounceAt;
    const progress = fall ? beat / bounceAt : (beat - bounceAt) / (half - bounceAt);
    const arc = 4 * progress * (1 - progress) * Math.min(height * (fall ? .17 : .15), 52);
    const x = fall ? lerp(from.x, center, progress) : lerp(center, to.x, progress);
    const y = (fall ? lerp(from.y, low, progress) : lerp(low, to.y, progress)) - arc;
    const squash = Math.max(0, 1 - Math.abs(beat - bounceAt) / .045);
    ball.style.transform = 'translate3d(' + (x - ballRadius) + 'px,' + (y - ballRadius) + 'px,0) scale(' + (1 + squash * .2) + ',' + (1 - squash * .24) + ')';
    ballShadow.style.transform = 'translateX(' + (x - shadowRadius) + 'px)';
    ballShadow.style.opacity = .22 + .68 * Math.max(0, 1 - (low - y) / (height * .55));
  }

  async function play() {
    const run = ++sequence;
    cancelAnimationFrame(frame);
    await Promise.all(dogPoses.map((poses) => poses.ready));
    if (run !== sequence) return;
    measure();
    const began = performance.now();

    function tick(now) {
      elapsed = Math.min((now - began) / 1000, 2 * cycle);
      render(elapsed);
      if (elapsed < 2 * cycle) frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(() => {
    measure();
    render(elapsed);
  }).observe(yard);

  const observer = onVisible(yard, play, .36);
  button.addEventListener('click', () => {
    observer.disconnect();
    play();
  });
}
