export function initWelcome(motion) {
  const welcome = document.querySelector('[data-spike-welcome]');
  if (!welcome) return;

  const replay = document.querySelector('.spike-welcome-replay');
  const skip = welcome.querySelector('.spike-welcome-skip');
  const copy = welcome.querySelector('.spike-welcome-copy');
  const mascot = welcome.querySelector('.spike-welcome-portrait img');
  const wave = welcome.querySelector('.spike-welcome-wave');
  let timer;
  let closing = false;
  let revision = 0;

  async function reveal() {
    if (closing || !welcome.open) return;
    closing = true;
    clearTimeout(timer);
    welcome.dispatchEvent(new Event('spike-welcome-reveal'));

    // A slit opens in the middle while both sides of the artwork stay in place.
    const curtain = welcome.animate([
      {clipPath: 'polygon(0 0,50% 0,50% 100%,50% 100%,50% 0,100% 0,100% 100%,0 100%)'},
      {clipPath: 'polygon(0 0,0 0,0 100%,100% 100%,100% 0,100% 0,100% 100%,0 100%)'},
    ], {duration: motion.matches ? 440 : 690, easing: 'cubic-bezier(.65,0,.24,1)', fill: 'forwards'});
    await curtain.finished.catch(() => {});
    welcome.close();
    welcome.getAnimations({subtree: true}).forEach((animation) => animation.cancel());
  }

  async function start() {
    if (welcome.open) return;
    const run = ++revision;
    closing = false;
    welcome.showModal();
    await Promise.race([mascot.decode().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 650))]);
    if (closing || !welcome.open || run !== revision) return;

    const soft = motion.matches;
    copy.animate([
      {opacity: 0, transform: `translateY(${soft ? 6 : 24}px)`},
      {opacity: 1, transform: 'translateY(0)'},
    ], {duration: 560, delay: 120, easing: 'cubic-bezier(.18,.74,.25,1)', fill: 'backwards'});
    mascot.animate([
      {opacity: 0, transform: soft ? 'translateY(6px)' : 'translateY(24px) rotate(-6deg) scale(.91)'},
      {opacity: 1, transform: soft ? 'translateY(0)' : 'translateY(-4px) rotate(2deg)', offset: .66},
      {opacity: 1, transform: 'translateY(0) rotate(0) scale(1)'},
    ], {duration: 670, easing: 'ease-out', fill: 'backwards'});
    wave.animate([
      {opacity: 0, scale: .65}, {opacity: 1, scale: 1, offset: .44}, {opacity: 0, scale: 1.18},
    ], {duration: 730, delay: 590, iterations: 2, fill: 'both', easing: 'ease-out'});
    timer = setTimeout(reveal, soft ? 2250 : 2600);
  }

  skip.addEventListener('click', reveal);
  welcome.addEventListener('cancel', (event) => {
    event.preventDefault();
    reveal();
  });
  replay.addEventListener('click', start);
  replay.hidden = false;

  const page = new URL(window.location.href);
  if (page.hash || page.searchParams.has('cupons')) return;
  try {
    const key = 'spaik-welcome-seen';
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    // The welcome still works when browser storage is unavailable.
  }
  start();
}
