// Static HTML is committed for ordinary hosting and generated again for each Vercel build.
// API functions stay in /api; only public website files are copied to /public.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const calendar = require('../assets/js/club-calendar');
const root = path.resolve(__dirname, '..');
const origin = 'https://www.rotaractgaasbeek.be';
const organizationId = `${origin}/#organization`;
const websiteId = `${origin}/#website`;
const publicFiles = ['index.html', 'events.html', 'impact.html', 'over-ons.html', 'kalender.html', 'contact.html', 'rally.html', 'openluchtcinema.html', 'taxi-service.html', 'kerstcorrida.html', 'transparantie.html', 'privacy.html', 'rally-bedankt.html', 'ticket-bedankt.html'];
const holidayEnd = '2027-01-01T00:00:00+01:00';
const holidayStyles = '<link rel="stylesheet" href="assets/css/holiday-decor.css">';
const holidayBrandStyles = '<link rel="stylesheet" href="assets/css/holiday-brand.css">';
const holidayContentStyles = '<link rel="stylesheet" href="assets/css/holiday-content.css">';
const holidayScript = '<script defer src="assets/js/holiday-decor.js"></script>';
const localAsset = /\b(href|src)="(assets\/(?:css\/[\w.-]+\.css|js\/[\w.-]+\.js))(?:\?v=[a-f0-9]{12})?"/g;

const organization = {
  '@type': 'NGO', '@id': organizationId,
  name: 'Rotaract Gaasbeek Pajottenland', legalName: 'Rotaract Club Gaasbeek Pajottenland VZW',
  alternateName: ['Rotaract Gaasbeek-Pajottenland', 'Rotaract Gaasbeek', 'Rotaract Pajottenland'],
  url: `${origin}/`, email: 'info@rotaractgaasbeek.be', taxID: '1029.342.026',
  sameAs: ['https://rac-gaasbeek-pajottenland.rotary2140.org/nl/'],
  description: 'Rotaract Gaasbeek Pajottenland is een serviceclub voor jonge volwassenen vanaf 18 jaar in Vlaams-Brabant, België. De leden organiseren onder meer een oldtimerrally en een openluchtcinema voor lokale goede doelen.',
  logo: { '@type': 'ImageObject', url: `${origin}/assets/images/rotaract-icon-512.png`, width: 512, height: 512 },
  areaServed: ['Gaasbeek', 'Pajottenland', 'Vlaams-Brabant'],
  memberOf: { '@type': 'Organization', name: 'Rotary International', url: 'https://www.rotary.org/' },
  contactPoint: { '@type': 'ContactPoint', contactType: 'algemene vragen en lidmaatschap', url: `${origin}/contact.html#contactformulier`, email: 'info@rotaractgaasbeek.be', availableLanguage: 'nl-BE' },
};
const website = { '@type': 'WebSite', '@id': websiteId, url: `${origin}/`, name: organization.name, alternateName: 'Rotaract Gaasbeek-Pajottenland', publisher: { '@id': organizationId }, inLanguage: 'nl-BE' };
const plainText = text => text.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

function graphFor(html, filename, now = new Date()) {
  const url = `${origin}/${filename === 'index.html' ? '' : filename}`;
  const name = plainText(html.match(/<title>(.*?)<\/title>/s)[1]);
  const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
  const type = filename === 'over-ons.html' ? 'AboutPage' : filename === 'contact.html' ? 'ContactPage' : ['events.html', 'kalender.html', 'impact.html'].includes(filename) ? 'CollectionPage' : 'WebPage';
  const page = { '@type': type, '@id': `${url}#webpage`, url, name, description, isPartOf: { '@id': websiteId }, about: { '@id': organizationId }, publisher: { '@id': organizationId }, inLanguage: 'nl-BE' };
  if (filename === 'index.html' || filename === 'over-ons.html') page.mainEntity = { '@id': organizationId };
  if (filename === 'index.html') page.headline = plainText(html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)[1]);
  const citation = html.match(/<a\b(?=[^>]*\bdata-(?:press|club)-source\b)[^>]*\bhref="(https:\/\/[^"]+)"/);
  if (citation) page.citation = citation[1];
  const image = html.match(/<meta property="og:image" content="([^"]+)"/);
  if (image) page.primaryImageOfPage = { '@type': 'ImageObject', url: image[1] };
  const graph = [organization, website, page];
  if (filename !== 'index.html') {
    const eventPage = ['rally.html', 'openluchtcinema.html', 'taxi-service.html', 'kerstcorrida.html'].includes(filename);
    const entries = [{ name: 'Home', item: `${origin}/` }];
    if (eventPage) entries.push({ name: 'Events', item: `${origin}/events.html` });
    const labels = { 'rally.html': 'RAC GP 2026', 'openluchtcinema.html': 'Openluchtcinema 2026', 'taxi-service.html': 'Taxi Service', 'kerstcorrida.html': 'Kerstcorrida', 'over-ons.html': 'Over ons', 'impact.html': 'Onze impact', 'contact.html': 'Contact', 'kalender.html': 'Kalender', 'events.html': 'Events', 'transparantie.html': 'Transparantie', 'privacy.html': 'Privacy' };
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
  const standId = `${origin}/${calendar.kerstcorrida.href}#rotaract-stand`;
  const seasonalListing = filename === 'kalender.html' && now.getTime() < Date.parse(holidayEnd);
  if ((seasonalListing || filename === 'events.html') && html.includes(`href="${calendar.kerstcorrida.href}"`)) {
    page.mentions = { '@id': standId };
  }
  if (filename === 'kerstcorrida.html') {
    const stand = {
      '@type': 'Event',
      '@id': standId,
      url,
      name: 'Rotaract-stand op de kerstmarkt van de Kerstcorrida in Lennik 2026',
      startDate: calendar.kerstcorrida.startDate,
      description: 'Kerststand van Rotaract Gaasbeek-Pajottenland op het Andreas Masiusplein in Sint-Kwintens-Lennik, met zelfgemaakte Brusselse wafels, chocolademelk, jenever en nageltje klop ten voordele van Sint-Franciscus.',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      image: `${origin}/assets/images/photos/kerstcorrida-2026/affiche.jpg`,
      location: {
        '@type': 'Place',
        name: 'Andreas Masiusplein',
        address: { '@type': 'PostalAddress', streetAddress: 'Andreas Masiusplein', postalCode: '1750', addressLocality: 'Lennik', addressRegion: 'Vlaams-Brabant', addressCountry: 'BE' },
      },
      organizer: { '@id': organizationId },
      mainEntityOfPage: { '@id': page['@id'] },
    };
    if (calendar.brusselsDate(now) <= calendar.kerstcorrida.date) stand.eventStatus = 'https://schema.org/EventScheduled';
    graph.push(stand);
    page.mainEntity = { '@id': standId };
    // Google interprets an ID-only superEvent as a second, incomplete event.
    page.relatedLink = 'https://www.lennik.be/activiteiten/detail/544/kerstcorrida';
  }
  if (filename === 'taxi-service.html') {
    const service = { '@type': 'Service', '@id': `${url}#service`, name: 'Taxi Service voor Rotary Royal', serviceType: 'Vervoer door vrijwilligers voor Rotary Royal op 20 november 2026', url, description: 'Terugblik op het vervoer dat vrijwilligers van Rotaract Gaasbeek Pajottenland verzorgden voor Rotary Royal in Krekelhof Gooik op 20 november 2026. De volledige winst van de taxidienst gaat naar Scholen Sint-Franciscus.', provider: { '@id': organizationId }, areaServed: { '@type': 'Place', name: 'Krekelhof Gooik', address: { '@type': 'PostalAddress', streetAddress: 'Drie Egyptenbaan 11', postalCode: '1755', addressLocality: 'Gooik', addressCountry: 'BE' } } };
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

function setEventCopyForStatus(html, status) {
  const archived = status === 'Afgelopen event';
  return html.replace(/(<span\b[^>]*\bdata-event-status\b[^>]*>)[^<]*(<\/span>)/, (_, opening, closing) => {
    const badge = opening.replace(/class="([^"]*)"/, (_, classNames) => {
      const classes = classNames.split(/\s+/).filter(name => name && name !== 'tag--muted');
      if (archived) classes.push('tag--muted');
      return `class="${classes.join(' ')}"`;
    });
    return `${badge}${status}${closing}`;
  }).replace(/<[a-z][\w-]*\b[^>]*\bdata-event-(upcoming|archived)\b[^>]*>/gi, (tag, state) => {
    const visible = archived === (state === 'archived');
    const clean = tag.replace(/\s+hidden(?=[\s>])/, '');
    return visible ? clean : `${clean.slice(0, -1)} hidden>`;
  });
}

function renderKerstcorridaCard(html, now) {
  const card = html.match(/\n?[ \t]*<!-- kerstcorrida:card -->[\s\S]*?<!-- \/kerstcorrida:card -->/);
  if (!card) return html;
  const status = calendar.status(calendar.kerstcorrida.date, now);
  const marker = status === 'Afgelopen event' ? '<!-- past-events -->' : '<!-- upcoming-events -->';
  if (!html.includes(marker)) return html;
  // The source is already a recap. Keep dated previews and rebuilds consistent in either direction.
  const updated = setEventCopyForStatus(card[0], status);
  const rendered = html.replace(card[0], '').replace(marker, () => marker + updated);
  const upcoming = rendered.slice(rendered.indexOf('data-upcoming-events'), rendered.indexOf('data-past-events'));
  const hasUpcoming = /class="(?:[^"\n]*\s)?event-card[\s"]/.test(upcoming);
  return rendered.replace(/data-no-upcoming(?: hidden)?(?=>)/, hasUpcoming ? 'data-no-upcoming hidden' : 'data-no-upcoming');
}

function addHolidayDecor(html, now) {
  // The committed HTML and freshly built output can both act as build input.
  const clean = html
    .replace(/<span class="holiday-wordmark">(<img\b[^>]+>)<\/span>/g, '$1')
    .replace(/(<html\b[^>]*?) class="holiday-season" data-holiday-until="[^"]+"/, '$1')
    .replace(`\n    ${holidayStyles}`, '')
    .replace(`\n    ${holidayBrandStyles}`, '')
    .replace(`\n    ${holidayContentStyles}`, '')
    .replace(`\n    ${holidayScript}`, '');
  if (now.getTime() >= Date.parse(holidayEnd)) return clean;

  const styles = [holidayStyles];
  if (clean.includes('class="brand__logo"')) styles.push(holidayBrandStyles);
  if (/\b(?:taxi-recap__photos|join-invite)\b/.test(clean)) styles.push(holidayContentStyles);
  return clean
    .replace(/<img class="(?:brand__logo|footer-logo)"[^>]*>/g, img => `<span class="holiday-wordmark">${img}</span>`)
    .replace(/<html\b[^>]*>/, tag => `${tag.slice(0, -1)} class="holiday-season" data-holiday-until="${holidayEnd}">`)
    .replace('<link rel="stylesheet" href="assets/css/styles.css">', base => `${base}\n    ${styles.join('\n    ')}\n    ${holidayScript}`);
}

function enhance(html, filename, now = new Date()) {
  // Normalize URLs before matching seasonal tags if the input was already built.
  html = addHolidayDecor(html.replace(localAsset, '$1="$2"'), now);
  if (filename === 'kalender.html') {
    const [year, month] = calendar.brusselsDate(now).split('-').map(Number);
    const rendered = calendar.renderMonth(year, month - 1, now);
    for (const key of ['title', 'board', 'agenda']) html = html.replace(new RegExp(`(<!-- calendar:${key} -->)[\\s\\S]*?(<!-- /calendar:${key} -->)`), (_, start, end) => `${start}${rendered[key]}${end}`);
  }
  if (filename === 'events.html') {
    html = renderKerstcorridaCard(html, now);
  }
  if (['kalender.html', 'kerstcorrida.html'].includes(filename)) {
    html = setEventCopyForStatus(html, calendar.status(calendar.kerstcorrida.date, now));
  }
  if (/name="robots" content="noindex/.test(html)) return html;
  const json = JSON.stringify(graphFor(html, filename, now), null, 2).replace(/</g, '\\u003c');
  html = html.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  return html.replace('</head>', `  <script type="application/ld+json">\n${json}\n    </script>\n  </head>`);
}

function build({ write = false, outDir = path.join(root, 'public'), now = new Date() } = {}) {
  if (!write) {
    if (path.resolve(outDir) === root || root.startsWith(path.resolve(outDir) + path.sep)) throw new Error('Build output must not contain the source directory.');
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });
  }
  // A new stylesheet or script must bypass old browser caches on the first visit.
  const versions = new Map();
  function versionAsset(_, attribute, asset) {
    if (!versions.has(asset)) {
      const contents = fs.readFileSync(path.join(root, asset));
      versions.set(asset, createHash('sha256').update(contents).digest('hex').slice(0, 12));
    }
    return attribute + '="' + asset + '?v=' + versions.get(asset) + '"';
  }
  for (const file of publicFiles) {
    const html = enhance(fs.readFileSync(path.join(root, file), 'utf8'), file, now);
    fs.writeFileSync(path.join(write ? root : outDir, file), write ? html : html.replace(localAsset, versionAsset));
  }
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
