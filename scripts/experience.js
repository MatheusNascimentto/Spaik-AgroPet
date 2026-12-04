import {initFaqCat} from './pet-scenes.js';

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');

function animateTitle(element, {text, secondLine, letters = false} = {}) {
  const lines = text?.split('\n');
  if (lines?.length > 1) {
    element.replaceChildren(...lines.flatMap((line, index) => index ? [document.createElement('br'), line] : [line]));
  } else if (secondLine) {
    const line = document.createElement('span');
    line.className = 'opening-line';
    line.textContent = secondLine;
    element.replaceChildren(text.slice(0, -secondLine.length), document.createElement('br'), line);
  } else if (text) element.textContent = text;
  if (text || !element.querySelector('.motion-word')) {
    element.setAttribute('aria-label', (text || element.innerText).replace(/\s+/g, ' ').trim());
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      for (const content of node.textContent.split(/(\s+)/)) {
        if (!content.trim()) {
          fragment.append(content);
          continue;
        }
        const word = document.createElement('span');
        word.className = 'motion-word';
        word.setAttribute('aria-hidden', 'true');
        if (letters) {
          for (const character of content) {
            const letter = document.createElement('span');
            letter.className = 'motion-letter';
            letter.textContent = character;
            word.append(letter);
          }
        } else word.textContent = content;
        fragment.append(word);
      }
      node.replaceWith(fragment);
    }
  }

  const soft = motionQuery.matches;
  const parts = element.querySelectorAll(letters ? '.motion-letter' : '.motion-word');
  const stagger = letters ? (soft ? 14 : 21) : (soft ? 40 : 75);
  const distance = soft ? '5px' : '.74em';
  parts.forEach((part, index) => {
    part.getAnimations().forEach((animation) => animation.cancel());
    part.animate([{opacity: 0, transform: 'translateY(' + distance + ')'}, {opacity: 1, transform: 'translateY(0)'}], {
      duration: soft ? 290 : 570,
      delay: Math.min(index * stagger, soft ? 260 : 480),
      easing: 'cubic-bezier(.16, 1, .3, 1)',
      fill: 'backwards',
    });
  });
}

export function initCarousel() {
  const opening = document.querySelector('.opening');
  if (!opening) return;
  const slides = [...opening.querySelectorAll('[data-slide]')];
  const dots = [...opening.querySelectorAll('[data-slide-select]')];
  const heading = opening.querySelector('#home-title');
  const copy = opening.querySelector('[data-slide-copy]');
  const action = opening.querySelector('[data-slide-action]');
  const announcement = opening.querySelector('[data-slide-status]');
  const dialog = opening.querySelector('dialog');
  const arrows = opening.querySelector('.opening-controls');
  const welcome = document.querySelector('[data-spike-welcome]');
  let index = -1;
  let timer;
  let visible = true;

  function schedule() {
    clearTimeout(timer);
    if (document.hidden || !visible || dialog.open || welcome?.open || opening.matches(':focus-within') || arrows.matches(':hover')) return;
    timer = setTimeout(() => { if (!welcome?.open) display(index + 1); }, 6500);
  }

  function display(requested, announce = false) {
    const next = (requested + slides.length) % slides.length;
    if (index !== next) {
      index = next;
      opening.dataset.activeSlide = index;
      slides.forEach((slide, position) => {
        slide.classList.toggle('is-active', position === index);
        slide.inert = position !== index;
        if (position === index) dots[position].setAttribute('aria-current', 'true');
        else dots[position].removeAttribute('aria-current');
      });
      const slide = slides[index].dataset;
      if (!welcome?.open) animateTitle(heading, {text: slide.title, secondLine: slide.titleSecond, letters: true});
      copy.textContent = slide.copy;
      action.href = slide.link;
      action.textContent = slide.action;
      if (announce) announcement.textContent = slide.title.replaceAll('\n', ' ');
    }
    schedule();
  }

  opening.querySelectorAll('[data-carousel-controls]').forEach((control) => { control.hidden = false; });
  opening.querySelectorAll('[data-slide-step]').forEach((button) => {
    button.addEventListener('click', () => display(index + Number(button.dataset.slideStep), true));
  });
  dots.forEach((button, position) => button.addEventListener('click', () => display(position, true)));
  opening.addEventListener('keydown', (event) => {
    if (dialog.open || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    display(index + (event.key === 'ArrowLeft' ? -1 : 1), true);
  });
  action.addEventListener('click', (event) => {
    if (index !== 1) return;
    event.preventDefault();
    dialog.showModal();
    schedule();
  });
  dialog.addEventListener('close', schedule);
  welcome?.addEventListener('spike-welcome-reveal', () => {
    const slide = slides[index].dataset;
    animateTitle(heading, {text: slide.title, secondLine: slide.titleSecond, letters: true});
  });
  welcome?.addEventListener('close', schedule);
  opening.addEventListener('focusin', schedule);
  opening.addEventListener('focusout', () => requestAnimationFrame(schedule));
  arrows.addEventListener('pointerenter', schedule);
  arrows.addEventListener('pointerleave', schedule);
  document.addEventListener('visibilitychange', schedule);
  motionQuery.addEventListener('change', schedule);

  document.querySelectorAll('[data-show-coupon]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      display(1, true);
      opening.scrollIntoView({behavior: motionQuery.matches ? 'instant' : 'smooth'});
      action.focus({preventScroll: true});
    });
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, {threshold: .12}).observe(opening);
  display(new URLSearchParams(window.location.search).has('cupons') ? 1 : 0);
}

export function initSectionMotion() {
  const headingObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .27) {
        headingObserver.unobserve(entry.target);
        animateTitle(entry.target);
      }
    }
  }, {rootMargin: '0px 0px -' + Math.round(innerHeight * .16) + 'px 0px', threshold: .27});
  document.querySelectorAll('main h1:not(#home-title), main h2:not(#offer-dialog-title)')
    .forEach((heading) => headingObserver.observe(heading));
}

export function initHomeStory() {
  const story = document.querySelector('[data-home-story]');
  if (!story) return;
  const options = story.querySelector('[data-story-views]');
  const buttons = [...options.querySelectorAll('[data-story-view]')];
  const photos = [...story.querySelectorAll('[data-story-photo]')];
  const caption = story.querySelector('[data-story-caption]');

  buttons.forEach((button) => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const selected = photos.find((photo) => photo.dataset.storyPhoto === button.dataset.storyView);
    buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    photos.forEach((photo) => { photo.hidden = photo !== selected; });
    caption.textContent = selected.dataset.caption;
    if (!motionQuery.matches) {
      selected.getAnimations().forEach((animation) => animation.cancel());
      selected.animate([{opacity:.42, transform:'scale(1.025)'}, {opacity:1, transform:'scale(1)'}], {duration:360, easing:'ease-out'});
    }
  }));
  options.hidden = false;
}

export function initCatalog() {
  const catalog = document.querySelector('[data-catalog]');
  if (!catalog) return;

  function openCategory() {
    const category = document.getElementById(location.hash.slice(1));
    if (category?.matches('details') && catalog.contains(category)) category.open = true;
  }

  openCategory();
  window.addEventListener('hashchange', openCategory);
}

export async function initDeliveryEntrance() {
  const scooter = document.querySelector('[data-delivery-scooter]');
  if (!scooter) return;
  const replay = document.querySelector('[data-delivery-replay]');
  scooter.classList.add('is-waiting');
  await scooter.decode().catch(() => {});

  let animation;
  function play(soft) {
    scooter.classList.remove('is-waiting');
    animation?.cancel();
    if (soft) {
      animation = scooter.animate([
        {clipPath: 'inset(0 0 0 100%)', opacity: .35},
        {clipPath: 'inset(0)', opacity: 1},
      ], {duration: 470, easing: 'ease-out'});
    } else {
      animation = scooter.animate([
        {transform: 'translateX(100vw) rotate(5deg)'},
        {transform: 'translateX(-2.5%) rotate(-1deg)', offset: .86},
        {transform: 'translateX(0) rotate(0)'},
      ], {duration: 1980, easing: 'cubic-bezier(.3,.64,.31,1)'});
    }
  }

  let inView = false;
  function start() {
    if (!inView || document.hidden) return;
    observer.disconnect();
    document.removeEventListener('visibilitychange', start);
    play(motionQuery.matches);
    replay.hidden = false;
  }
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .3;
    start();
  }, {threshold: .3});
  observer.observe(scooter);
  document.addEventListener('visibilitychange', start);
  replay.addEventListener('click', () => play(false));
}

export function initFaq() {
  const faq = document.querySelector('.faq');
  if (!faq) return;
  const filters = faq.querySelector('.faq-filters');
  const buttons = [...filters.querySelectorAll('button')];
  const items = [...faq.querySelectorAll('details')];
  const react = initFaqCat(faq);
  filters.hidden = false;

  items.forEach((item) => item.addEventListener('toggle', () => {
    if (item.open && !item.hidden) react(item.dataset.topic);
  }));

  buttons.forEach((button) => button.addEventListener('click', () => {
    const topic = button.dataset.faqFilter;
    faq.classList.toggle('is-filtered', topic !== 'todos');
    buttons.forEach((control) => control.setAttribute('aria-pressed', String(control === button)));
    items.forEach((item) => {
      item.hidden = topic !== 'todos' && item.dataset.topic !== topic;
      if (item.hidden) item.open = false;
    });
    const visible = items.filter((item) => !item.hidden);
    if (visible.some((item) => item.open)) react(topic);
    else visible[0].open = true;
  }));
}
