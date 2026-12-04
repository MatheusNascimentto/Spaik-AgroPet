import {initMotion} from './motion.js';
import {initAquarium} from './aquarium.js';
import {initCarousel, initCatalog, initDeliveryEntrance, initFaq, initHomeStory, initSectionMotion} from './experience.js';
import {initContactBird, initFooterPlay, initSpikeGuides} from './pet-scenes.js';
import {initWelcome} from './welcome.js';

const mobileLayout = matchMedia('(max-width: 62rem)');
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const menu = document.querySelector('.menu-toggle');
const menuLabel = menu.querySelector('.menu-toggle-label');
const nav = document.querySelector('#site-nav');

function setMenu(open) {
  const expanded = mobileLayout.matches && open;
  nav.hidden = mobileLayout.matches && !expanded;
  menu.setAttribute('aria-expanded', String(expanded));
  menuLabel.textContent = expanded ? 'Fechar' : 'Menu';
}

function resetMenu() {
  const focusWasInMenu = nav.contains(document.activeElement);
  menu.hidden = !mobileLayout.matches;
  setMenu(false);
  if (mobileLayout.matches && focusWasInMenu) menu.focus();
}

menu.addEventListener('click', () => setMenu(nav.hidden));
nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.querySelector('.site-header').addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || menu.getAttribute('aria-expanded') !== 'true') return;
  setMenu(false);
  menu.focus();
});
mobileLayout.addEventListener('change', resetMenu);
resetMenu();

const updateMotion = initMotion();
const aquarium = document.querySelector('[data-aquarium]');
if (aquarium) initAquarium(aquarium, systemMotion);
const coverFish = document.querySelector('[data-cover-fish]');
if (coverFish) initAquarium(coverFish.parentElement, systemMotion, {ambient: true});
initWelcome(systemMotion);
initCarousel();
initHomeStory();
initCatalog();
initDeliveryEntrance();
initFaq();
initContactBird();
initFooterPlay();
initSpikeGuides();
initSectionMotion();

function syncPreferences() {
  updateMotion(systemMotion.matches);
}

systemMotion.addEventListener('change', syncPreferences);
syncPreferences();
