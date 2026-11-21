// Static HTML is committed for ordinary hosting and generated again for each Vercel build.
// API functions stay in /api; only public website files are copied to /public.
const fs = require('node:fs');
const path = require('node:path');
const calendar = require('../assets/js/club-calendar');
const root = path.resolve(__dirname, '..');
const origin = 'https://www.rotaractgaasbeek.be';
const organizationId = `${origin}/#organization`;
const websiteId = `${origin}/#website`;
const publicFiles = ['index.html', 'events.html', 'impact.html', 'over-ons.html', 'kalender.html', 'contact.html', 'rally.html', 'openluchtcinema.html', 'taxi-service.html', 'transparantie.html', 'privacy.html', 'rally-bedankt.html', 'ticket-bedankt.html'];

const organization = {
  '@type': 'NGO', '@id': organizationId,
  name: 'Rotaract Gaasbeek Pajottenland', legalName: 'Rotaract Club Gaasbeek Pajottenland VZW',
  alternateName: ['Rotaract Gaasbeek-Pajottenland', 'Rotaract Gaasbeek', 'Rotaract Pajottenland'],
  url: `${origin}/`, email: 'info@rotaractgaasbeek.be', taxID: '1029.342.026',
  description: 'Serviceclub voor jonge volwassenen in Gaasbeek en het Pajottenland, in Vlaams-Brabant. We combineren vrijwilligerswerk, vriendschap en persoonlijke groei met maatschappelijke projecten en evenementen.',
  logo: { '@type': 'ImageObject', url: `${origin}/assets/images/rotaract-icon-512.png`, width: 512, height: 512 },
  areaServed: ['Gaasbeek', 'Pajottenland', 'Vlaams-Brabant'],
  memberOf: { '@type': 'Organization', name: 'Rotary International', url: 'https://www.rotary.org/' },
  contactPoint: { '@type': 'ContactPoint', contactType: 'algemene vragen en lidmaatschap', email: 'info@rotaractgaasbeek.be', availableLanguage: 'nl-BE' },
};
const website = { '@type': 'WebSite', '@id': websiteId, url: `${origin}/`, name: organization.name, alternateName: 'Rotaract Gaasbeek-Pajottenland', publisher: { '@id': organizationId }, inLanguage: 'nl-BE' };
const plainText = text => text.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

function graphFor(html, filename) {
  const url = `${origin}/${filename === 'index.html' ? '' : filename}`;
  const name = plainText(html.match(/<title>(.*?)<\/title>/s)[1]);
  const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
  const type = filename === 'over-ons.html' ? 'AboutPage' : filename === 'contact.html' ? 'ContactPage' : ['events.html', 'kalender.html', 'impact.html'].includes(filename) ? 'CollectionPage' : 'WebPage';
  const page = { '@type': type, '@id': `${url}#webpage`, url, name, description, isPartOf: { '@id': websiteId }, about: { '@id': organizationId }, publisher: { '@id': organizationId }, inLanguage: 'nl-BE' };
  const image = html.match(/<meta property="og:image" content="([^"]+)"/);
  if (image) page.primaryImageOfPage = { '@type': 'ImageObject', url: image[1] };
  const graph = [organization, website, page];
  if (filename !== 'index.html') {
    const eventPage = ['rally.html', 'openluchtcinema.html', 'taxi-service.html'].includes(filename);
    const entries = [{ name: 'Home', item: `${origin}/` }];
    if (eventPage) entries.push({ name: 'Events', item: `${origin}/events.html` });
    const labels = { 'rally.html': 'RAC GP 2026', 'openluchtcinema.html': 'Openluchtcinema 2026', 'taxi-service.html': 'Taxi Service', 'over-ons.html': 'Over ons', 'impact.html': 'Onze impact', 'contact.html': 'Contact', 'kalender.html': 'Kalender', 'events.html': 'Events', 'transparantie.html': 'Transparantie', 'privacy.html': 'Privacy' };
    entries.push({ name: labels[filename], item: url });
    graph.push({ '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`, itemListElement: entries.map((entry, i) => ({ '@type': 'ListItem', position: i + 1, ...entry })) });
    page.breadcrumb = { '@id': `${url}#breadcrumb` };
  }
  if (filename === 'rally.html' || filename === 'openluchtcinema.html') {
    const rally = filename === 'rally.html';
    const event = {
      '@type': 'Event', '@id': `${url}#event`, url, name: rally ? 'RAC GP 2026' : 'Openluchtcinema Lennik 2026',
      startDate: rally ? '2026-09-06' : '2026-08-16T19:00:00+02:00',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      description: rally ? 'Terugblik op de oldtimer- en GT-rally van Rotaract Gaasbeek Pajottenland voor het internaatsfonds met Sint-Jozefscollege Aalst, met start bij Brouwerij Lindemans en barbecue aan het Gravenhof.' : 'Terugblik op de filmavond met Ratatouille en Murder on the Orient Express in de Dekenijtuin in Lennik, ten voordele van VZW De Poel. De ticketverkoop is afgesloten.',
      image: image[1], organizer: { '@id': organizationId },
      location: { '@type': 'Place', name: rally ? 'Brouwerij Lindemans' : 'Dekenijtuin', address: { '@type': 'PostalAddress', addressLocality: rally ? 'Vlezenbeek' : 'Lennik', addressRegion: 'Vlaams-Brabant', addressCountry: 'BE' } },
      mainEntityOfPage: { '@id': page['@id'] },
    };
    // Past dates describe the archive. EventCompleted is not a Schema.org status;
    // closed ticket sales are not current offers or evidence of a sold-out event.
    if (rally) event.sponsor = [
      { '@type': 'Organization', name: 'Lindemans', url: 'https://lindemans.be/' },
      { '@type': 'Organization', name: 'Home Masters', url: 'https://my-homemasters.be' },
      { '@type': 'Organization', name: 'Martens Exclusive', url: 'https://martens-exclusive.be/' },
    ];
    graph.push(event);
    page.mainEntity = { '@id': event['@id'] };
  }
  if (filename === 'taxi-service.html') {
    const service = { '@type': 'Service', '@id': `${url}#service`, name: 'Taxi Service voor Rotary Royal', serviceType: 'Vervoer door vrijwilligers voor Rotary Royal op 20 november 2026', url, description: 'Vervoer van en naar Krekelhof Gooik door Rotaract Gaasbeek Pajottenland. Online reservaties gesloten.', provider: { '@id': organizationId }, areaServed: { '@type': 'Place', name: 'Krekelhof Gooik', address: { '@type': 'PostalAddress', streetAddress: 'Drie Egyptenbaan 11', postalCode: '1755', addressLocality: 'Gooik', addressCountry: 'BE' } } };
    graph.push(service);
    page.mainEntity = { '@id': service['@id'] };
    page.temporalCoverage = '2026-11-20/2026-11-21';
  }
  if (filename === 'contact.html') {
    const faq = html.match(/<dl class="club-facts">([\s\S]*?)<\/dl>/)[1];
    graph.push({ '@type': 'FAQPage', '@id': `${url}#lid-worden-vragen`, isPartOf: { '@id': page['@id'] }, inLanguage: 'nl-BE', mainEntity: [...faq.matchAll(/<dt>(.*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map(match => ({ '@type': 'Question', name: plainText(match[1]), acceptedAnswer: { '@type': 'Answer', text: plainText(match[2]) } })) });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

function enhance(html, filename, now = new Date()) {
  if (filename === 'kalender.html') {
    const [year, month] = calendar.brusselsDate(now).split('-').map(Number);
    const rendered = calendar.renderMonth(year, month - 1, now);
    for (const key of ['title', 'board', 'agenda']) html = html.replace(new RegExp(`(<!-- calendar:${key} -->)[\\s\\S]*?(<!-- /calendar:${key} -->)`), (_, start, end) => `${start}${rendered[key]}${end}`);
  }
  if (filename === 'events.html' && calendar.brusselsDate(now) > '2026-11-20') {
    const card = html.match(/<!-- rotary-royal:card -->([\s\S]*?)<!-- \/rotary-royal:card -->/);
    if (card) {
      const archived = card[1].replace(/Opkomend event/g, 'Afgelopen event').replace('class="tag"', 'class="tag tag--muted"').replace('Vervoer van en naar Rotary Royal in Krekelhof Gooik.', 'Op 20 november 2026 hielpen we met vervoer van en naar Rotary Royal in Krekelhof Gooik.');
      html = html.replace(card[0], '').replace('data-no-upcoming hidden', 'data-no-upcoming').replace('<!-- past-events -->', `<!-- past-events -->${archived}`);
    }
  }
  if (filename === 'taxi-service.html' && calendar.brusselsDate(now) > '2026-11-21') {
    html = html.replace('Taxi Service · 20 november 2026', 'Afgelopen · 20 november 2026').replace('Je reservatie blijft geldig.', 'Deze editie is afgelopen.').replace('Heb je al een taxi geboekt?', 'De Taxi Service vond plaats op 20 november 2026.');
  }
  if (/name="robots" content="noindex/.test(html)) return html;
  const json = JSON.stringify(graphFor(html, filename), null, 2).replace(/</g, '\\u003c');
  html = html.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  return html.replace('</head>', `  <script type="application/ld+json">\n${json}\n    </script>\n  </head>`);
}

function build({ write = false, outDir = path.join(root, 'public'), now = new Date() } = {}) {
  if (!write) {
    if (path.resolve(outDir) === root || root.startsWith(path.resolve(outDir) + path.sep)) throw new Error('Build output must not contain the source directory.');
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });
  }
  for (const file of publicFiles) fs.writeFileSync(path.join(write ? root : outDir, file), enhance(fs.readFileSync(path.join(root, file), 'utf8'), file, now));
  if (!write) {
    for (const file of ['robots.txt', 'sitemap.xml', 'favicon.svg', 'favicon.ico', 'site.webmanifest']) fs.copyFileSync(path.join(root, file), path.join(outDir, file));
    fs.cpSync(path.join(root, 'assets'), path.join(outDir, 'assets'), { recursive: true, filter: source => !path.basename(source).startsWith('.') });
    // Preserve existing public flyer downloads, without publishing their source script.
    const flyers = path.join(root, 'flyer');
    if (fs.existsSync(flyers)) {
      fs.mkdirSync(path.join(outDir, 'flyer'), { recursive: true });
      for (const file of fs.readdirSync(flyers).filter(file => /\.(?:pdf|png|svg)$/i.test(file))) fs.copyFileSync(path.join(flyers, file), path.join(outDir, 'flyer', file));
    }
  }
}

module.exports = { build, enhance, graphFor, publicFiles };
if (require.main === module) {
  build({ write: process.argv.includes('--write') });
  console.log(process.argv.includes('--write') ? 'Statische SEO-gegevens en kalender bijgewerkt.' : 'Publieke website gebouwd in public/.');
}
