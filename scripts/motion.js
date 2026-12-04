function initScroll() {
  const bar = document.querySelector('.scroll-progress');
  const trail = document.querySelector('[data-mascot]');
  const track = trail?.querySelector('.mascot-track');
  const dog = trail?.querySelector('.mascot-dog');
  const poses = [...(dog?.querySelectorAll('img') || [])];
  const paws = [...(trail?.querySelectorAll('.pawprints i') || [])];
  const cycle = [0, 1, 0, 2];
  let reduced = false;
  let queued = false;
  let currentPose = 0;
  let direction = 1;
  let lastY = window.scrollY;
  let maxScroll = 0;
  let walkRange = 1;
  let distance = 0;

  function measure() {
    maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    walkRange = Math.max(1, Math.min(maxScroll, window.innerHeight * .62, reduced ? 290 : 480));
    if (track) {
      const width = track.clientWidth;
      distance = reduced
        ? Math.min(152, width * .27)
        : Math.max(0, width * .85 - dog.offsetLeft - dog.offsetWidth);
    }
    requestUpdate();
  }

  function draw() {
    queued = false;
    const y = Math.max(0, window.scrollY);
    bar.style.setProperty('--reading', maxScroll > 0 ? Math.min(1, y / maxScroll) : 0);
    if (!dog) return;

    if (!reduced && Math.abs(y - lastY) > 2) direction = y > lastY ? 1 : -1;
    lastY = y;
    const progress = Math.min(1, y / walkRange);
    const strideCount = Math.max(4, Math.round(distance / 24));
    const stride = progress * strideCount;
    const pose = progress < .97 ? cycle[Math.floor(stride) % cycle.length] : 3;
    const bob = progress > 0 && progress < .97 ? Math.abs(Math.sin(stride * Math.PI / 2)) * -5 : 0;

    dog.style.setProperty('--dog-x', (progress * distance).toFixed(1) + 'px');
    dog.style.setProperty('--dog-y', (reduced ? 0 : bob).toFixed(1) + 'px');
    dog.style.setProperty('--dog-facing', progress < .025 || progress >= .97 || reduced ? 1 : direction);
    if (pose !== currentPose) {
      poses[currentPose].hidden = true;
      poses[pose].hidden = false;
      currentPose = pose;
    }
    paws.forEach((paw, index) => {
      const reveal = progress * (reduced ? 4 : paws.length + 1) - index + .55;
      const resting = index < 3 ? .67 - index * .17 : .04;
      paw.style.setProperty('--paw-opacity', Math.max(resting, Math.min(.92, reveal)));
    });
  }

  function requestUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(draw);
  }

  window.addEventListener('scroll', requestUpdate, {passive: true});
  window.addEventListener('resize', measure, {passive: true});
  window.addEventListener('pageshow', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  return (value) => {
    reduced = value;
    measure();
  };
}

export function initMotion() {
  const updateScroll = initScroll();
  const {gsap, ScrollTrigger} = window;
  if (!gsap || !ScrollTrigger) return updateScroll;

  gsap.registerPlugin(ScrollTrigger);
  let context;
  return (reduced) => {
    updateScroll(reduced);
    context?.revert();
    if (reduced) return;

    context = gsap.context(() => {
      const panorama = document.querySelector('[data-panorama]');
      if (panorama) {
        gsap.to(panorama, {
          yPercent: 9, scale: 1.055, ease: 'none',
          scrollTrigger: {trigger: '.hero', start: 'top top+=110', end: 'bottom top', scrub: .32},
        });
      }
      for (const image of document.querySelectorAll('.home-tile img, [data-photo-motion] img')) {
        gsap.fromTo(image, {scale: 1.15, yPercent: 5}, {
          scale: 1, yPercent: 0, ease: 'none',
          scrollTrigger: {trigger: image.parentElement, start: 'top 100%', end: 'top 49%', scrub: .25},
        });
      }
    });
  };
}
