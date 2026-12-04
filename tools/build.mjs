import {cp, mkdir, readFile, writeFile, unlink} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {routes} from './routes.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const get = (path) => readFile(new URL(path, root), 'utf8');
const config = JSON.parse(await get('site.config.json'));
const html = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const {name, domain, socialOrigin, phone, whatsapp, email, address, hours, links, media, featured, categories} = config;
const chat = (message) => 'https://wa.me/' + whatsapp + '?text=' +
  encodeURIComponent('Olá! Vim pelo site da Spaik AgroPet. ' + message);
const canonical = domain ? new URL('/', domain) : null;
const shareOrigin = canonical || (socialOrigin ? new URL('/', socialOrigin) : null);
const shareImage = shareOrigin ? new URL('/assets/brand/spaik-compartilhar.jpg', shareOrigin) : null;

if (canonical && canonical.protocol !== 'https:') {
  throw new Error('Configure o domínio com https:// no site.config.json.');
}

const schema = {
  '@context': 'https://schema.org',
  '@type': 'PetStore',
  name,
  ...(canonical ? {url: canonical.href, image: new URL(media.poster, canonical).href} : {}),
  telephone: '+' + whatsapp,
  email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: address.street,
    addressLocality: address.city,
    addressRegion: address.region,
    postalCode: address.postalCode,
    addressCountry: 'BR',
  },
  openingHoursSpecification: hours.filter(({opens}) => opens).map(({days, opens, closes}) => ({
    '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens, closes,
  })),
  sameAs: [links.instagram, links.facebook, links.linktree],
};

const mediaCredit = media.illustrative ? '<figcaption class="media-credit">Imagem ilustrativa</figcaption>' : '';
const mascot = '<div class="mascot-trail" data-mascot aria-hidden="true"><div class="mascot-track">' +
  '<div class="pawprints">' + '<i></i>'.repeat(9) + '</div>' +
  '<div class="mascot-dog">' +
  ['passando', 'passo-1', 'passo-2', 'sentado'].map((pose, index) =>
    '<img data-pose="' + index + '" src="/assets/spike/spike-' + pose + '.webp" alt="" width="340" height="300"' +
    (index ? ' hidden' : '') + '>').join('') +
  '</div></div></div>';

const templateData = {
  mascot,
  visitCredit: mediaCredit,
  phone: html(phone),
  telephone: 'tel:+' + html(whatsapp),
  email: html(email),
  whatsapp: html(chat('Gostaria de saber mais sobre os produtos de vocês.')),
  delivery: html(chat('Gostaria de consultar a entrega para o meu bairro.')),
  poster: html(media.poster),
  interior: html(media.interior),
  interiorAlt: media.illustrative ? '' : 'Interior da Spaik AgroPet, com prateleiras de produtos para pets.',
  address: html(address.street) + '<br>' + html(address.district + ' · ' + address.city + ' – ' + address.region) +
    '<br>CEP ' + html(address.postalCode),
  hours: hours.map(({label, text}) => '<div><dt>' + html(label) + '</dt><dd>' + html(text) + '</dd></div>').join(''),
  footerHours: hours.filter(({opens}) => opens).map(({label, text}) => html(label + ', ' + text)).join('<br>'),
  homeFeatured: featured.map(({id, name, image}) =>
    '<a class="home-tile" href="' + (id === 'aquarismo' ? '/aquarismo/' : '/produtos/#' + html(id)) + '">' +
    '<span class="tile-photo"><img src="' + html(image) + '" alt="" width="508" height="508" loading="lazy"></span>' +
    '<span class="tile-label">' + html(name) + '</span></a>').join('\n'),
  productIndex: '<nav class="product-index" aria-label="Ir para uma categoria">' +
    featured.map(({id, name}) => '<a href="#' + html(id) + '">' + html(name) + '</a>').join('') +
    '<a href="#mais-categorias">Mais categorias</a></nav>',
  featured: featured.map(({id, name, image, description, message}) =>
    '<article class="feature" id="' + html(id) + '">' +
    '<div class="feature-photo" data-photo-motion><img src="' + html(image) + '" alt="" width="508" height="508" loading="lazy"></div>' +
    '<div class="feature-copy"><h2>' + html(name) + '</h2><p>' + html(description) + '</p>' +
    '<a class="button button-orange" href="' + html(chat(message)) + '">Consultar ' + html(name.toLocaleLowerCase('pt-BR')) + '</a></div></article>').join('\n'),
  categories: categories.map(({name, message}) =>
    '<li><a href="' + html(chat(message)) + '">' + html(name) + '</a></li>').join('\n'),
};

for (const [key, href] of Object.entries(links)) templateData[key] = html(href);
const layout = await get('tools/layout.html');
const [aquariumTemplate, faqTemplate, guideTemplate] = await Promise.all([
  get('tools/aquarium.html'), get('tools/faq.html'), get('tools/spike-guide.html'),
]);
const fill = (template, values) => template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!Object.hasOwn(values, key)) throw new Error('Campo inexistente no HTML: ' + key);
  return values[key];
});

async function writeRoute(route) {
  const target = new URL('.' + route.path, output);
  const pageUrl = canonical ? new URL(route.path, canonical).href : null;
  const metadata = [
    pageUrl ? '<link rel="canonical" href="' + html(pageUrl) + '">' : '<meta name="robots" content="noindex, nofollow">',
    ...(shareImage ? [
      '<meta property="og:url" content="' + html(new URL(route.path, shareOrigin)) + '">',
      '<meta property="og:image" content="' + html(shareImage) + '">',
      '<meta property="og:image:type" content="image/jpeg">',
      '<meta property="og:image:width" content="1200">',
      '<meta property="og:image:height" content="630">',
      '<meta property="og:image:alt" content="Logo da Spaik AgroPet">',
    ] : []),
    ...(route.key === 'inicio' ? ['<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>'] : []),
  ].join('\n  ');
  const navigation = routes.map(({key, label, path}) =>
    '<a href="' + path + '"' + (key === route.key ? ' aria-current="page"' : '') + '>' + html(label) + '</a>').join('\n        ');
  const aquariumPage = route.key === 'aquarismo';
  const aquariumSeams = route.key === 'inicio' ? ['top', 'bottom'].map((edge) =>
    '<div class="aquarium-seam aquarium-seam-' + edge + '" aria-hidden="true">' + '<i></i>'.repeat(6) + '</div>').join('\n      ') : '';
  const content = fill(await get(route.source), {
    ...templateData,
    aquarium: fill(aquariumTemplate, {
      heading: aquariumPage ? 'h1' : 'h2',
      aquariumSeams,
      aquariumLink: aquariumPage ? '#aquarismo-na-loja' : '/aquarismo/#aquarismo-na-loja',
      aquariumLabel: aquariumPage ? 'Veja o aquarismo da loja' : 'Conheça nosso aquarismo',
    }),
    faq: fill(faqTemplate, templateData),
    guideStore: fill(guideTemplate, {trigger: 'scroll', from: 'left', stop: '.26', greeting: 'Vem ver a Spaik por dentro!'}),
    guideProducts: fill(guideTemplate, {trigger: 'scroll', from: 'right', stop: '.74', greeting: 'Olha o que você encontra aqui!'}),
    guideVisit: fill(guideTemplate, {trigger: 'visible', from: 'left', stop: '.36', greeting: 'Oi! Vem que eu te mostro a loja.'}),
  });
  const page = fill(layout, {...templateData, content, navigation, metadata, pageKey: route.key,
    title: html(route.title), description: html(route.description)});
  await mkdir(target, {recursive: true});
  await writeFile(new URL('index.html', target), page);
}

await mkdir(output, {recursive: true});
await Promise.all([
  ...['assets', 'styles', 'scripts', '404.html'].map((path) => cp(new URL(path, root), new URL(path, output), {recursive: true})),
  ...routes.map(writeRoute),
  writeFile(new URL('robots.txt', output), canonical ? 'User-agent: *\nAllow: /\nSitemap: ' + new URL('sitemap.xml', canonical) + '\n' : 'User-agent: *\nDisallow: /\n'),
  canonical
    ? writeFile(new URL('sitemap.xml', output), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      routes.map(({path}) => '<url><loc>' + html(new URL(path, canonical)) + '</loc></url>').join('') + '</urlset>\n')
    : unlink(new URL('sitemap.xml', output)).catch((error) => { if (error.code !== 'ENOENT') throw error; }),
]);
console.log('Site estático pronto em ' + fileURLToPath(output));
