import assert from 'node:assert/strict';
import {access, readFile} from 'node:fs/promises';
import {routes} from './routes.mjs';

const dist = new URL('../dist/', import.meta.url);
const config = JSON.parse(await readFile(new URL('../site.config.json', import.meta.url), 'utf8'));
const pages = new Map(await Promise.all(routes.map(async ({path}) => [
  path, await readFile(new URL('.' + path + 'index.html', dist), 'utf8'),
])));
const home = pages.get('/');
const products = pages.get('/produtos/');
const story = pages.get('/o-spike/');
const delivery = pages.get('/entrega/');
const visit = pages.get('/visite-a-loja/');
const aquarium = pages.get('/aquarismo/');
const contact = pages.get('/contato/');
const local = 'https://spaik.test';
const ids = (page) => [...page.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
const assets = new Set();

for (const route of routes) {
  const page = pages.get(route.path);
  assert(!page.includes('{{'), 'Campo de template sem valor em ' + route.path);
  assert.equal((page.match(/<h1\b/g) || []).length, 1, 'A página precisa de um h1 em ' + route.path);
  assert(page.includes('href="' + route.path + '" aria-current="page"'));
  assert.equal(ids(page).length, new Set(ids(page)).size);
  assert(page.includes('mailto:' + config.email) && page.includes('tel:+' + config.whatsapp));
  assert(!page.includes('Reduzir movimento'));
  for (const [, href] of page.matchAll(/href="([/#][^"]*)"/g)) {
    const {pathname, hash} = new URL(href, local + route.path);
    if (!pathname.endsWith('/')) continue;
    const target = pages.get(pathname);
    assert(target, 'Página ausente em ' + href);
    if (hash) assert(ids(target).includes(hash.slice(1)), 'Âncora ausente em ' + href);
  }
  for (const [, path] of page.matchAll(/(?:src|href|data-desktop|data-mobile)="\/((?:assets|styles|scripts)\/[^"]+)"/g)) assets.add(path);
}

const css = (await Promise.all(['site', 'experience'].map((name) => readFile(new URL('styles/' + name + '.css', dist), 'utf8')))).join('\n');
for (const [, path] of css.matchAll(/url\('\/([^']+)'\)/g)) assets.add(path);
await Promise.all([...assets].map((path) => access(new URL(path, dist))));

assert(home.includes('O cuidado que<br> o seu pet merece<br> está aqui.') && home.includes('id="duvidas"'));
assert(home.includes('fachada-ilustrada.webp') && home.includes('cupom-ilustrado.webp'));
assert(/<div class="offer-ticket">\s*<strong>10<span>%<\/span><\/strong>\s*<span class="offer-code">Primeira compra<\/span>/.test(home));
assert(!/SPAIK-DEMO|Cupom de exemplo/i.test(home));
assert([...pages.values()].every((page) => !page.match(/<header class="site-header"[\s\S]*?Cupons[\s\S]*?<\/header>/)));
assert(home.includes('id="spike-welcome-title">Oi, eu sou <em>o Spaik!</em>'));
assert(home.includes('Ele deu nome à Spaik.') && home.includes('data-story-view="mascote"'));
assert(!home.includes('Perguntas de exemplo') && !/<details name="spaik-duvidas"[^>]*\sopen\b/.test(home));
assert(!home.match(/<meta property="og:(?:title|description)"[^>]*Capão Bonito/));
const shareOrigin = config.domain || config.socialOrigin;
if (shareOrigin) {
  const shareImage = new URL('/assets/brand/spaik-compartilhar.jpg', shareOrigin);
  assert(home.includes('<meta property="og:image" content="' + shareImage + '">'));
  await access(new URL('.' + shareImage.pathname, dist));
}
assert.equal((home.match(/data-spike-guide="scroll"/g) || []).length, 2);
assert(home.includes('data-guide-from="left" data-guide-stop=".26"'));
assert(home.includes('data-guide-from="right" data-guide-stop=".74"'));
assert(home.includes('aquarium-seam-top') && home.includes('aquarium-seam-bottom'));
assert(!home.includes('home-delivery-title'));
assert.equal((home.match(/\sdata-slide\b(?=\s)/g) || []).length, 3);
assert(aquarium.includes('data-aquarium') && aquarium.includes('data-shark'));
assert(aquarium.includes('Tudo para montar e cuidar do seu aquário.') && aquarium.includes('Acessórios e equipamentos'));
assert(aquarium.indexOf('data-aquarium') < aquarium.indexOf('class="shell aquarium-shop" id="aquarismo-na-loja"'));
assert(contact.includes('Canais de atendimento'));
assert(story.includes('Fox Paulistinha') && story.includes('retrato.webp'));
const storyCopy = story.match(/<div class="story-copy">([\s\S]*?)<\/div>/)[1];
assert(storyCopy.includes('<h1>A história do Spaik</h1>') && storyCopy.includes('<p>O Spaik foi o Fox Paulistinha'));
assert.equal((storyCopy.match(/<p>/g) || []).length, 1);
assert(home.includes('href="/o-spike/">O Spaik</a>'));
assert([...pages.values()].every((page) => page.includes('class="footer-links"') && page.includes('class="footer-socials"')));
assert(visit.includes('google.com/maps/dir/'));
assert(visit.includes('class="visit-cover"') && !visit.includes('data-spike-guide'));
assert(delivery.includes('Consultar entrega') && delivery.includes('data-delivery-scooter') && delivery.includes('data-delivery-replay'));
const productContent = products.match(/<main\b[\s\S]*?<\/main>/)[0];
assert(productContent.includes('O que seu pet precisa hoje?'));
assert.equal((productContent.match(/<details name="catalogo"/g) || []).length, config.featured.length + config.categories.length);
assert(!/<details name="catalogo"[^>]*\sopen\b/.test(productContent));
assert(['acessorios', 'farmacia', 'higiene'].every((id) => productContent.includes('catalogo-' + id + '.webp')));
const ctas = [...productContent.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)].map((match) => new URL(match[1]));
assert.equal(ctas.length, config.featured.length + config.categories.length);
assert(ctas.every((cta) => cta.pathname === '/' + config.whatsapp && cta.searchParams.get('text')));
assert(ctas.some((cta) => cta.searchParams.get('text').includes('aquarismo')));
const schema = JSON.parse(home.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
assert.equal(schema['@type'], 'PetStore');
assert.equal(schema.address.postalCode, config.address.postalCode);
console.log(routes.length + ' páginas, abas, âncoras, mídia, WhatsApp, rota e dados estruturados verificados.');
