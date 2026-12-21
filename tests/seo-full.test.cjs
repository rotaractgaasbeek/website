const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const vm = require('node:vm');
const { build, enhance, publicFiles } = require('../scripts/build.cjs');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const origin = 'https://www.rotaractgaasbeek.be';
const standPage = 'kerstcorrida.html';
const standUrl = origin + '/' + standPage;
const standId = standUrl + '#rotaract-stand';
const indexable = publicFiles.filter(file => !file.endsWith('-bedankt.html'));
const graph = html => JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1])['@graph'];
const meta = (html, field) => html.match(new RegExp(`<meta (?:name|property)="${field}" content="([^"]+)"`))?.[1];

test('all indexable pages have unique metadata, one H1 and consistent social cards', () => {
  const titles = new Set(), descriptions = new Set();
  for (const filename of indexable) {
    const html = read(filename), url = `${origin}/${filename === 'index.html' ? '' : filename}`;
    const title = html.match(/<title>(.*?)<\/title>/)[1], description = meta(html, 'description');
    assert.match(html, /<html\b[^>]*\blang="nl-BE"/);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, filename);
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`), filename);
    assert.ok(description.length >= 80 && description.length <= 180, filename);
    assert.ok(!titles.has(title) && !descriptions.has(description), filename);
    titles.add(title); descriptions.add(description);
    assert.equal(meta(html, 'og:title'), title);
    assert.equal(meta(html, 'twitter:title'), title);
    assert.equal(meta(html, 'og:url'), url);
    assert.equal(meta(html, 'og:locale'), 'nl_BE');
    assert.equal(meta(html, 'og:type'), 'website');
    assert.equal(meta(html, 'twitter:card'), 'summary_large_image');
    for (const field of ['og:image:width', 'og:image:height', 'twitter:image:alt']) assert.ok(meta(html, field), `${filename}: ${field}`);
    for (const field of ['og:image', 'twitter:image']) assert.ok(fs.existsSync(path.join(root, new URL(meta(html, field)).pathname)), `${filename}: ${field}`);
  }
});

test('every graph resolves its entities and defines the same organization', () => {
  const siteIds = new Set(indexable.flatMap(filename => graph(read(filename)).map(item => item['@id'])));
  for (const filename of indexable) {
    const html = read(filename);
    const items = graph(html);
    assert.equal(items.filter(item => item['@type'] === 'NGO').length, 1);
    const organization = items.find(item => item['@type'] === 'NGO');
    assert.equal(organization['@id'], `${origin}/#organization`);
    assert.equal(organization.legalName, 'Rotaract Club Gaasbeek Pajottenland VZW');
    assert.ok(organization.areaServed.includes('Vlaams-Brabant'));
    assert.equal(organization.email, 'info@rotaractgaasbeek.be');
    assert.deepEqual(organization.sameAs, ['https://rac-gaasbeek-pajottenland.rotary2140.org/nl/'], 'only the verified Rotaract club profile');
    assert.equal(organization.vatID, undefined, 'company number does not prove VAT registration');
    const ids = new Set(items.map(item => item['@id']));
    assert.equal(ids.size, items.length);
    function check(value) {
      if (!value || typeof value !== 'object') return;
      if (Object.keys(value).length === 1 && value['@id']) {
        const target = new URL(value['@id']);
        const resolved = target.origin === origin ? siteIds.has(target.href) : html.includes(`href="${target.href}"`);
        assert.ok(resolved, `${filename}: ${value['@id']}`);
      }
      Object.values(value).forEach(check);
    }
    items.forEach(check);
    const page = items.find(item => item['@id'].endsWith('#webpage'));
    assert.equal(page.inLanguage, 'nl-BE');
    if (filename !== 'index.html') {
      const crumbs = items.find(item => item['@type'] === 'BreadcrumbList').itemListElement;
      assert.equal(crumbs[0].item, `${origin}/`);
      assert.equal(crumbs.at(-1).item, page.url);
      assert.deepEqual(crumbs.map(item => item.position), crumbs.map((_, i) => i + 1));
    }
  }
});

test('past events have real dates and no invalid status or misleading ticket offers', () => {
  for (const filename of ['rally.html', 'openluchtcinema.html']) {
    const event = graph(read(filename)).find(item => item['@type'] === 'Event');
    assert.ok(event.startDate < '2026-11-19');
    assert.equal(event.organizer['@id'], `${origin}/#organization`);
    assert.equal(event.offers, undefined);
    assert.equal(event.eventStatus, undefined);
    assert.ok(event.location.address.addressLocality);
    assert.match(read(filename), /afgelopen|Afgelopen|Terugblik/);
  }
  const taxi = graph(read('taxi-service.html'));
  assert.ok(taxi.some(item => item['@type'] === 'Service'));
  assert.ok(!taxi.some(item => item['@type'] === 'Event'), 'do not identify the club as Rotary Royal organizer');
});

test('the homepage always opens with the single original group photo', () => {
  for (const date of ['2026-12-21', '2027-01-02']) {
    const html = enhance(read('index.html'), 'index.html', new Date(date + 'T12:00:00Z'));
    const opening = html.split('<main')[1].split('</section>')[0];
    assert.equal((opening.match(/<img\b/g) || []).length, 1);
    assert.match(opening, /<img [^>]+home-hero-2026-1600\.webp"[^>]+fetchpriority="high"/);
    assert.doesNotMatch(opening, /<button|data-slide/);
    assert.doesNotMatch(html, /club-slides\.js/);
  }
});

test('the club name is the homepage headline in the source and in every seasonal build', () => {
  const source = read('index.html');
  for (const html of [source, ...['2026-12-21', '2027-01-02'].map(day => enhance(source, 'index.html', new Date(day + 'T12:00:00Z')))]) {
    const heading = html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)[1].replace(/<[^>]*>/g, '').trim();
    const items = graph(html);
    const page = items.find(item => item['@type'] === 'WebPage');
    const club = items.find(item => item['@id'] === page.mainEntity['@id']);
    assert.equal(heading, 'Rotaract Gaasbeek Pajottenland');
    assert.equal(heading, club.name);
    assert.equal(page.headline, heading);
    assert.equal(club.contactPoint.url, origin + '/contact.html#contactformulier');
    assert.ok(page.description.includes(club.name));
  }
});

test('local club descriptions and the district reference agree with the visible pages', () => {
  for (const filename of ['index.html', 'over-ons.html', 'contact.html']) {
    const html = read(filename);
    const page = graph(html).find(item => item['@id'].endsWith('#webpage'));
    for (const field of ['description', 'og:description', 'twitter:description']) {
      assert.equal(meta(html, field), page.description, filename);
    }
    if (filename === 'over-ons.html') {
      assert.equal(page.citation, 'https://rotaractbelux.org/nl/organisation/');
      assert.ok(html.includes(`href="${page.citation}"`));
    }
  }
});

test('the Aalst cheque links to the visible HLN source on the impact and rally pages', () => {
  assert.ok(read('index.html').includes('href="impact.html#internaat-aalst"'));
  const article = 'https://www.hln.be/aalst/kerstcadeau-voor-internaat-in-aalst-rotaract-brengt-cheque-van-2-000-euro-mee~ac94a46f/';
  for (const [file, id] of [['impact.html', 'internaat-aalst'], ['rally.html', 'goede-doel']]) {
    const html = enhance(read(file), file);
    const section = html.split(`id="${id}"`)[1]?.split('</section>')[0];
    assert.ok(section?.includes(`href="${article}"`), file);
    assert.match(section.replaceAll('&nbsp;', ' '), /€\s2\.000/);
    const page = graph(html).find(item => item['@id'].endsWith('#webpage'));
    assert.equal(page.citation, article);
  }
});

test('the same credited cheque photo stays on home and impact after the holidays', () => {
  const photos = ['index.html', 'impact.html'].map(file => {
    const html = enhance(read(file), file, new Date('2027-01-10T12:00:00Z'));
    const section = html.split(file === 'index.html' ? 'id="cheque-aalst"' : 'id="internaat-aalst"')[1]?.split('</section>')[0];
    assert.ok(section, file);
    assert.doesNotMatch(section, /in de pers/i);
    assert.match(section, /<figcaption>Foto © RLA/);
    assert.match(section, /<img [^>]*alt="[^"]*cheque[^"]*Aalst"/);
    return section.match(/<img [^>]*src="([^"]+)"/)[1];
  });
  assert.equal(photos[0], photos[1]);
  const headers = JSON.parse(read('vercel.json')).headers[0].headers;
  const policy = headers.find(item => item.key === 'Content-Security-Policy').value;
  assert.ok(policy.match(/img-src ([^;]+)/)[1].split(' ').includes(photos[0]));
});

test('FAQ answers exactly match the visible membership questions', () => {
  const html = read('contact.html');
  const faq = graph(html).find(item => item['@type'] === 'FAQPage');
  const visible = html.match(/<dl class="club-facts">([\s\S]*?)<\/dl>/)[1];
  const plain = text => text.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const questions = [...visible.matchAll(/<dt>(.*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)];
  assert.equal(faq.mainEntity.length, 3);
  faq.mainEntity.forEach((item, i) => {
    assert.equal(item.name, plain(questions[i][1]));
    assert.equal(item.acceptedAnswer.text, plain(questions[i][2]));
  });
});

test('sitemap contains exactly the canonical pages; transaction pages stay noindex', () => {
  const sitemap = read('sitemap.xml');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls.sort(), indexable.map(file => `${origin}/${file === 'index.html' ? '' : file}`).sort());
  for (const filename of publicFiles.filter(file => file.endsWith('-bedankt.html'))) assert.match(read(filename), /name="robots" content="noindex/);
  assert.match(read('robots.txt'), /User-agent: \*\nAllow: \//);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/www\.rotaractgaasbeek\.be\/sitemap\.xml/);
});

test('the original navigation labels, targets and order are preserved on every page', () => {
  const expected = [['events.html','Events'], ['impact.html','Onze impact'], ['over-ons.html','Over ons'], ['kalender.html','Kalender'], ['transparantie.html','Transparantie'], ['contact.html','Contact']];
  for (const filename of publicFiles) {
    const html = read(filename);
    const links = [...html.matchAll(/<a class="nav__link[^"]*" href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(match => [match[1], match[2]]);
    const confirmationNavigation = [['events.html','Events'], ['impact.html','Onze impact'], ['transparantie.html','Transparantie'], ['rally.html','Rally']];
    assert.deepEqual(links, filename === 'rally-bedankt.html' ? confirmationNavigation : expected, filename);
    assert.match(html, /<header class="site-header[^"]*">/, filename);
    assert.match(html, /<script defer src="assets\/js\/main\.js">/, filename);
    assert.match(html, /aria-controls="site-menu"/);
    assert.match(html, /class="nav__links" id="site-menu"/);
    assert.match(html, /<noscript><link rel="stylesheet" href="assets\/css\/no-js\.css">/);
  }
});

test('all pages with a footer retain the same club links and cookie settings area', () => {
  const footer = name => read(name).match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
  const home = footer('index.html');
  assert.match(home, /href="\/#club-in-beeld"/);
  assert.match(home, /class="footer-links"/);
  assert.match(home, /href="#main"/);
  for (const name of publicFiles.filter(name => name !== 'ticket-bedankt.html')) {
    assert.equal(footer(name), home, name);
  }
});

test('photo albums link to real images even without the viewer script', () => {
  for (const file of ['index.html', 'kerstcorrida.html', 'impact.html']) {
    const html = read(file);
    const photos = [...html.matchAll(/<a data-photo href="([^"]+)"><img\b/g)].map(match => match[1]);
    assert.ok(photos.length > 1, file);
    assert.equal(new Set(photos).size, photos.length, file);
    for (const photo of photos) assert.ok(fs.existsSync(path.join(root, photo)), photo);
    assert.match(html, /<dialog [^>]+data-rally-lightbox>/);
    assert.match(html, /src="assets\/js\/rally-gallery.js"/);
  }
});

test('images have descriptions, dimensions and suitable loading priorities', () => {
  for (const filename of publicFiles) {
    const images = [...read(filename).matchAll(/<img\b[^>]*>/g)].map(match => match[0]);
    for (const [index, image] of images.entries()) {
      for (const attribute of ['alt="[^"]*"', 'width="\\d+"', 'height="\\d+"', 'decoding="async"']) assert.match(image, new RegExp(attribute), filename);
      if (index > 1) assert.match(image, /loading="lazy"/, filename);
    }
    if (filename !== 'privacy.html') {
      const hero = images.find(image => image.includes('fetchpriority="high"'));
      assert.ok(hero, filename);
      assert.doesNotMatch(hero, /loading="lazy"/);
    }
  }
});

test('production output contains public files and excludes source and private setup', () => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'rotaract-build-'));
  try {
    build({ outDir: temporary, now: new Date('2026-12-01T12:00:00Z') });
    for (const file of [...publicFiles, 'robots.txt', 'sitemap.xml', 'site.webmanifest']) assert.ok(fs.existsSync(path.join(temporary, file)), file);
    for (const file of ['api', 'apps-script', 'tests', 'scripts', 'README.md', '.env', '.git', 'vercel.json', 'package.json']) assert.ok(!fs.existsSync(path.join(temporary, file)), file);
    assert.ok(fs.existsSync(path.join(temporary, 'flyer/rotaract-rally-flyer-a4.pdf')));
    assert.ok(!fs.existsSync(path.join(temporary, 'flyer/build-flyer.cjs')));
    for (const filename of publicFiles) {
      const page = fs.readFileSync(path.join(temporary, filename), 'utf8');
      const urls = [...page.matchAll(/(?:href|src)="(assets\/(?:css|js)\/[^"]+)"/g)].map(match => match[1]);
      for (const asset of ['css/styles.css', 'css/club.css', 'js/main.js']) {
        assert.ok(urls.some(url => url.startsWith('assets/' + asset + '?v=')), filename + ': ' + asset);
      }
      for (const url of urls) {
        const [asset] = url.split('?');
        const contents = fs.readFileSync(path.join(temporary, asset));
        const version = createHash('sha256').update(contents).digest('hex').slice(0, 12);
        assert.equal(url, asset + '?v=' + version, filename + ': ' + url);
      }
      // Reusing a production page as input must still remove expired decorations.
      const after = new Date('2027-01-02T12:00:00Z');
      assert.equal(enhance(page, filename, after), enhance(read(filename), filename, after), filename);
    }
    const html = fs.readFileSync(path.join(temporary, 'kalender.html'), 'utf8');
    assert.match(html, /December 2026/);
    assert.match(html, /<time datetime="2026-12-18T18:00:00\+01:00">/);
    assert.match(html, /href="kerstcorrida\.html"/);
  } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
});

test('the stand is the main event on its canonical page, distinct from the municipal event', () => {
  const html = enhance(read(standPage), standPage, new Date('2026-12-03T12:00:00Z'));
  const items = graph(html);
  const page = items.find(item => item['@id'] === standUrl + '#webpage');
  const events = items.filter(item => item['@type'] === 'Event');
  assert.equal(events.length, 1);
  const [stand] = events;
  assert.match(stand.name, /Rotaract-stand/i);
  assert.match(stand.name, /Kerstcorrida.*Lennik/i);
  assert.equal(stand['@id'], standId);
  assert.equal(stand.url, standUrl);
  assert.equal(page.mainEntity['@id'], standId);
  assert.equal(stand.mainEntityOfPage['@id'], page['@id']);
  const crumbs = items.find(item => item['@type'] === 'BreadcrumbList').itemListElement;
  assert.deepEqual(crumbs.map(item => item.item), [origin + '/', origin + '/events.html', standUrl]);
  assert.equal(stand.startDate, '2026-12-18T18:00:00+01:00');
  assert.equal(stand.location.name, 'Andreas Masiusplein');
  assert.equal(stand.organizer['@id'], `${origin}/#organization`);
  assert.equal(stand.superEvent, undefined);
  assert.equal(page.relatedLink, 'https://www.lennik.be/activiteiten/detail/544/kerstcorrida');
  assert.ok(html.includes(`href="${page.relatedLink}"`));
  assert.ok(fs.existsSync(path.join(root, new URL(stand.image).pathname)));
  assert.match(stand.description, /Sint-Franciscus/);
  assert.equal(stand.eventStatus, 'https://schema.org/EventScheduled');
});

test('visitors and crawlers can reach both editions from the events overview', () => {
  const december = new Date('2026-12-03T12:00:00Z');
  for (const filename of ['events.html', 'kalender.html']) {
    const html = enhance(read(filename), filename, december);
    assert.match(html, /<a\b[^>]*\bhref="kerstcorrida\.html"/, filename);
    assert.doesNotMatch(html, /href="events\.html#kerstcorrida"/, filename);
    if (filename === 'events.html') assert.match(html, /<a\b[^>]*\bhref="kerstcorrida\.html#terugblik-2025"/, filename);
  }
  const detail = enhance(read(standPage), standPage, december).split('<body')[1];
  assert.match(detail, /id="rotaract-stand"/);
  assert.match(detail, /<time\b[^>]*datetime="2026-12-18[^"]*"/);
  assert.match(detail, /Andreas Masiusplein/);
  const recap = detail.match(/<section\b[^>]*id="terugblik-2025"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(recap);
  assert.match(recap, /<h2\b[^>]*>[^<]*2025[^<]*<\/h2>/i);
  assert.match(recap, /<time\b[^>]*datetime="2025-12-19"/);
  assert.match(recap, /<img\b[^>]*\bsrc="[^"]*winterbar-group[^"]*"/);
  assert.match(recap, /<figcaption>[^<]*2025/);
});

test('the calendar refers to the stand without duplicating its event graph', () => {
  const filename = 'kalender.html';
  const source = read(filename);
  for (const day of ['2026-12-03', '2026-12-20']) {
    const items = graph(enhance(source, filename, new Date(day + 'T12:00:00Z')));
    assert.equal(items.find(item => item['@id'].endsWith('#webpage')).mentions['@id'], standId);
    assert.ok(!items.some(item => item['@type'] === 'Event'), filename);
  }
  const winter = graph(enhance(source, filename, new Date('2027-01-01T12:00:00Z')));
  assert.equal(winter.find(item => item['@id'].endsWith('#webpage')).mentions, undefined);
});

test('the club stays the main subject of the home and about pages throughout seasonal campaigns', () => {
  for (const filename of ['index.html', 'over-ons.html']) {
    const source = read(filename);
    for (const day of ['2026-12-12', '2026-12-20', '2027-01-02']) {
      const html = enhance(source, filename, new Date(day + 'T12:00:00Z'));
      const page = graph(html).find(item => item['@id'].endsWith('#webpage'));
      assert.equal(page.mainEntity['@id'], `${origin}/#organization`);
      assert.match(page.name, /\bRotaract\b/);
      assert.doesNotMatch(page.name + page.description, /kerstcorrida/i);
    }
  }
});

test('builds archive the Kerstcorrida at Belgian midnight without duplicating it or hiding other future cards', () => {
  const source = read('events.html');
  const before = enhance(source, 'events.html', new Date('2026-12-18T22:30:00Z'));
  const cutoff = new Date('2026-12-18T23:30:00Z');
  const after = enhance(source, 'events.html', cutoff);
  const upcoming = html => html.slice(html.indexOf('data-upcoming-events'), html.indexOf('data-past-events'));
  const past = html => html.slice(html.indexOf('data-past-events'));
  assert.match(upcoming(before), /id="kerstcorrida"/);
  assert.match(upcoming(before), /data-event-status>Vandaag<\/span>/);
  assert.doesNotMatch(upcoming(after), /id="kerstcorrida"/);
  assert.match(upcoming(after), /data-no-upcoming>/);
  assert.match(past(after), /id="kerstcorrida"/);
  assert.match(past(after), /data-event-status>Afgelopen event<\/span>/);
  assert.equal((after.match(/id="kerstcorrida"/g) || []).length, 1);
  assert.ok(!graph(after).some(item => item['@type'] === 'Event'));
  assert.equal(enhance(after, 'events.html', cutoff), after);
  const anotherCard = source.replace('<!-- upcoming-events -->', '<!-- upcoming-events --><article class="event-card">Een nieuw evenement</article>');
  assert.match(upcoming(enhance(anotherCard, 'events.html', cutoff)), /Een nieuw evenement/);
  assert.match(upcoming(enhance(anotherCard, 'events.html', cutoff)), /data-no-upcoming hidden>/);
});

test('the plain event overview already shows the eight past activities with dates or season and no false invitation', () => {
  const source = read('events.html');
  const upcoming = source.slice(source.indexOf('data-upcoming-events'), source.indexOf('data-past-events'));
  const past = source.slice(source.indexOf('data-past-events'), source.indexOf('</main>'));
  assert.doesNotMatch(upcoming, /class="event-card/);
  assert.match(upcoming, /data-no-upcoming>/);
  assert.match(past, /id="kerstcorrida"/);
  assert.match(past, /data-event-upcoming hidden/);
  assert.match(past, /data-event-archived>/);
  assert.equal((past.match(/>Afgelopen event<\/span>/g) || []).length, 8);
  const dates = Array.from(past.matchAll(/<time datetime="([^"]+)"/g), match => match[1]);
  assert.equal(dates.length, 6);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.equal((past.match(/>Najaar 2025<\/span>/g) || []).length, 2);
});

test('the event overview and the dedicated archive retain separate metadata through the new year', () => {
  for (const [instant, archived] of [
    ['2026-12-03T12:00:00Z', false],
    ['2026-12-18T22:59:59Z', false],
    ['2026-12-18T23:00:00Z', true],
    ['2026-12-31T23:00:00Z', true],
  ]) {
    const now = new Date(instant);
    const overview = enhance(read('events.html'), 'events.html', now);
    const page = graph(overview).find(item => item['@type'] === 'CollectionPage');
    assert.match(meta(overview, 'og:title'), /Evenementen.*Pajottenland/i);
    assert.equal(page.name, meta(overview, 'twitter:title'));
    assert.equal(page.description, meta(overview, 'description'));
    assert.equal(page.primaryImageOfPage.url, meta(overview, 'og:image'));
    assert.equal(page.mentions['@id'], standId);
    assert.match(overview, /id="kerstcorrida"/);
    const detail = enhance(read(standPage), standPage, now);
    assert.match(meta(detail, 'og:title'), /Kerstcorrida/i);
    assert.match(meta(detail, 'description'), /kerstmarkt/i);
    assert.match(detail, /id="terugblik-2025"/);
    const stand = graph(detail).find(item => item['@id'] === standId);
    assert.equal(stand.eventStatus, archived ? undefined : 'https://schema.org/EventScheduled');
    assert.equal(stand.offers, undefined);
    const recapLead = detail.match(/(<p\b[^>]*\bdata-event-archived\b[^>]*>)[^<]*afgelopen/i);
    assert.ok(recapLead, 'explicit recap for the 2026 edition');
    assert.equal(recapLead[1].includes('hidden'), !archived);
    const statefulTags = [...detail.matchAll(/<[^<>]+\bdata-event-(upcoming|archived)\b[^>]*>/g)];
    for (const [tag, state] of statefulTags) assert.equal(tag.includes('hidden'), archived === (state === 'upcoming'), tag);
  }
});

test('Rotary Royal already appears as a recap regardless of the Kerstcorrida cutoff', () => {
  const now = new Date('2026-11-30T12:00:00Z');
  const html = enhance(read('events.html'), 'events.html', now);
  const upcoming = html.slice(html.indexOf('data-upcoming-events'), html.indexOf('data-past-events'));
  const past = html.slice(html.indexOf('data-past-events'));
  assert.doesNotMatch(upcoming, /href="taxi-service\.html/);
  assert.match(past, /href="taxi-service\.html"/);
  const taxi = enhance(read('taxi-service.html'), 'taxi-service.html', now);
  assert.match(taxi, /De taxidienst voor Rotary Royal 2026 is afgelopen\./);
  assert.doesNotMatch(taxi, /Je reservatie blijft geldig/);
  assert.match(graph(taxi).find(item => item['@type'] === 'Service').description, /Terugblik op het vervoer/);
});

test('seasonal decoration covers every page and expires at midnight in Belgium', () => {
  const before = new Date('2026-12-31T22:59:59Z');
  const after = new Date('2026-12-31T23:00:00Z');
  for (const filename of publicFiles) {
    const decorated = enhance(read(filename), filename, before);
    assert.match(decorated, /<html\b[^>]*class="holiday-season"/, filename);
    assert.equal(decorated.match(/assets\/css\/holiday-decor\.css/g)?.length, 1, filename);
    assert.doesNotMatch(decorated, /holiday-canopy/, filename);
    assert.equal((decorated.match(/assets\/css\/holiday-content\.css/g) || []).length, ['index.html', 'over-ons.html', 'taxi-service.html'].includes(filename) ? 1 : 0, filename);
    assert.equal(decorated.match(/assets\/js\/holiday-decor\.js/g)?.length, 1, filename);
    const expired = enhance(decorated, filename, after);
    assert.doesNotMatch(expired, /holiday-(season|canopy|wordmark|decor\.(css|js)|content\.css|brand\.css)/, filename);
  }

  const removed = [];
  const page = { dataset: { holidayUntil: '2027-01-01T00:00:00+01:00' }, classList: { remove: token => removed.push(token) } };
  const source = read('assets/js/holiday-decor.js');
  vm.runInNewContext(source, { Date: { now: () => before.getTime(), parse: Date.parse }, document: { documentElement: page } });
  assert.deepEqual(removed, []);
  vm.runInNewContext(source, { Date: { now: () => after.getTime(), parse: Date.parse }, document: { documentElement: page } });
  assert.deepEqual(removed, ['holiday-season']);
});

test('the published calendar, overview and detail roll over in the browser between deployments', () => {
  const otherEvent = { '@type': 'Event', '@id': origin + '/events.html#other', eventStatus: 'https://schema.org/EventScheduled' };
  function visit(filename, now, hasNextEvent = false) {
    const published = enhance(read(filename), filename, new Date('2026-12-03T12:00:00Z'));
    assert.match(published, /<script\b[^>]*src="assets\/js\/club-calendar\.js"/);
    assert.match(published, /<script\b[^>]*src="assets\/js\/event-dates\.js"/);
    const original = [...graph(published), otherEvent];
    const schema = { textContent: JSON.stringify({ '@context': 'https://schema.org', '@graph': original }) };
    const label = { textContent: 'Opkomend event', classList: { add() {}, toggle() {} } };
    const beforeCopy = { hidden: false }, afterCopy = { hidden: true };
    const empty = { hidden: true };
    const eventElements = { '[data-event-status]': label, '[data-event-upcoming]': beforeCopy, '[data-event-archived]': afterCopy };
    const card = {
      id: 'kerstcorrida',
      querySelector: selector => eventElements[selector] || null,
      querySelectorAll: selector => eventElements[selector] ? [eventElements[selector]] : [],
    };
    const nextCard = {};
    const cards = hasNextEvent ? [card, nextCard] : [card];
    const archived = [];
    const overviewElements = {
      '[data-upcoming-events]': { contains: value => cards.includes(value), querySelector: () => cards[0] || null, querySelectorAll: () => cards },
      '[data-past-events]': { prepend: value => { archived.push(value); cards.splice(cards.indexOf(value), 1); } },
      '[data-kerstcorrida-card]': card, '[data-no-upcoming]': empty,
    };
    const elements = {
      'link[rel="canonical"]': { href: meta(published, 'og:url') },
      'script[type="application/ld+json"]': schema,
      '[data-event-upcoming]': beforeCopy, '[data-event-archived]': afterCopy,
      ...(published.includes('data-event-status') ? { '[data-event-status]': label } : {}),
      ...(filename === 'events.html' ? overviewElements : {}),
    };
    const document = { querySelector: selector => elements[selector] || null, querySelectorAll: selector => selector.split(',').map(item => elements[item.trim()]).filter(Boolean) };
    class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } }
    const browser = { Date: Clock, Intl, document };
    browser.window = browser;
    const context = vm.createContext(browser);
    vm.runInContext(read('assets/js/club-calendar.js'), context);
    vm.runInContext(read('assets/js/event-dates.js'), context);
    return { original, label, beforeCopy, afterCopy, empty, archived, entities: JSON.parse(schema.textContent)['@graph'] };
  }
  for (const filename of ['kalender.html', 'events.html', standPage]) {
    const earlier = visit(filename, '2026-11-30T12:00:00Z');
    assert.equal(earlier.archived.length, 0);
    assert.equal(earlier.afterCopy.hidden, true);
    const during = visit(filename, '2026-12-18T22:59:59Z');
    if (filename === 'events.html') assert.equal(during.label.textContent, 'Vandaag');
    assert.deepEqual(during.entities, during.original);
    const after = visit(filename, '2026-12-18T23:00:00Z');
    assert.equal(after.beforeCopy.hidden, true);
    assert.equal(after.afterCopy.hidden, false);
    const expected = after.original.map(item => {
      const preserved = { ...item };
      if (item['@id'] === standId) delete preserved.eventStatus;
      return preserved;
    });
    assert.deepEqual(after.entities, expected);
    if (filename === 'events.html') {
      assert.equal(after.label.textContent, 'Afgelopen event');
      assert.equal(after.archived.length, 1);
      assert.equal(after.empty.hidden, false);
    }
  }
  assert.equal(visit('events.html', '2026-12-18T23:00:00Z', true).empty.hidden, true);
});

test('the home activities link to the events overview without a seasonal promotion', () => {
  const homepage = read('index.html');
  for (const instant of ['2026-12-20T12:00:00Z', '2026-12-31T23:00:00Z']) {
    const html = enhance(homepage, 'index.html', new Date(instant));
    assert.doesNotMatch(html, /data-holiday-feature|kerstcorrida/i);
    assert.match(html, /href="events\.html">Bekijk onze events<\/a>/);
  }
});

test('deployment configuration preserves public URLs and protects technical responses', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.equal(config.outputDirectory, 'public');
  assert.equal(config.buildCommand, 'node scripts/build.cjs');
  assert.equal(config.redirects.find(item => item.source === '/index.html').destination, origin + '/');
  const host = config.redirects.find(item => item.has?.some(condition => condition.type === 'host'));
  assert.equal(host.has[0].value, 'rotaractgaasbeek.be');
  assert.equal(host.destination, origin + '/:path*');
  assert.ok(config.headers.find(item => item.source === '/api/(.*)').headers.some(item => item.key === 'X-Robots-Tag' && item.value.includes('noindex')));
  assert.ok(config.headers[0].headers.some(item => item.key === 'Content-Security-Policy'));
});
