const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { build, enhance, publicFiles } = require('../scripts/build.cjs');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const origin = 'https://www.rotaractgaasbeek.be';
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
    assert.equal(organization.sameAs, undefined, 'do not invent social accounts');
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
  for (const filename of publicFiles.filter(file => file !== 'ticket-bedankt.html')) {
    const html = read(filename);
    const links = [...html.matchAll(/<a class="nav__link[^"]*" href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(match => [match[1], match[2]]);
    const confirmationNavigation = [['events.html','Events'], ['impact.html','Onze impact'], ['transparantie.html','Transparantie'], ['rally.html','Rally']];
    assert.deepEqual(links, filename === 'rally-bedankt.html' ? confirmationNavigation : expected, filename);
    assert.match(html, /aria-controls="site-menu"/);
    assert.match(html, /class="nav__links" id="site-menu"/);
    assert.match(html, /<noscript><link rel="stylesheet" href="assets\/css\/no-js\.css">/);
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
    const html = fs.readFileSync(path.join(temporary, 'kalender.html'), 'utf8');
    assert.match(html, /December 2026/);
    assert.match(html, /<time datetime="2026-12-18T18:00:00\+01:00">/);
    assert.match(html, /href="events\.html#kerstcorrida"/);
  } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
});

test('the Kerstcorrida stand has a crawlable date, venue and canonical anchor', () => {
  const html = enhance(read('events.html'), 'events.html', new Date('2026-11-30T12:00:00Z'));
  const stand = graph(html).find(item => item['@type'] === 'Event');
  assert.match(stand.name, /Rotaract-stand.*kerstmarkt.*Kerstcorrida.*Lennik.*2026/);
  assert.equal(stand.url, `${origin}/events.html#kerstcorrida`);
  assert.equal(stand.startDate, '2026-12-18T18:00:00+01:00');
  assert.equal(stand.location.name, 'Andreas Masiusplein');
  assert.equal(stand.organizer['@id'], `${origin}/#organization`);
  assert.equal(stand.superEvent['@id'], 'https://www.lennik.be/activiteiten/detail/544/kerstcorrida');
  assert.ok(html.includes(`href="${stand.superEvent['@id']}"`));
  assert.ok(fs.existsSync(path.join(root, new URL(stand.image).pathname)));
  assert.match(stand.description, /Sint-Franciscus/);
  assert.equal(stand.eventStatus, 'https://schema.org/EventScheduled');
  for (const filename of ['index.html', 'kalender.html']) {
    const source = read(filename);
    for (const day of ['2026-12-03', '2026-12-20']) {
      const items = graph(enhance(source, filename, new Date(day + 'T12:00:00Z')));
      assert.equal(items.find(item => item['@id'].endsWith('#webpage')).mentions['@id'], stand['@id']);
      assert.ok(!items.some(item => item['@type'] === 'Event'), 'Only the Events page describes the stand in full');
    }
    const winter = graph(enhance(source, filename, new Date('2027-01-01T12:00:00Z')));
    assert.equal(winter.find(item => item['@id'].endsWith('#webpage')).mentions, undefined);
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
  assert.equal(graph(after).find(item => item['@type'] === 'Event').eventStatus, undefined);
  assert.equal(enhance(after, 'events.html', cutoff), after);
  const anotherCard = source.replace('<p data-no-upcoming hidden>', '<article class="event-card">Een nieuw evenement</article><p data-no-upcoming hidden>');
  assert.match(upcoming(enhance(anotherCard, 'events.html', cutoff)), /data-no-upcoming hidden>/);
});

test('seasonal search and share metadata revert to the overview while preserving the event archive', () => {
  const source = read('events.html');
  const december = enhance(source, 'events.html', new Date('2026-12-03T12:00:00Z'));
  const january = enhance(december, 'events.html', new Date('2026-12-31T23:00:00Z'));
  assert.match(meta(december, 'og:title'), /Kerstcorrida en kerstmarkt in Lennik 2026/);
  assert.match(meta(december, 'description'), /18 december 2026/);
  assert.doesNotMatch(january, /data-after-season/);
  assert.match(meta(january, 'og:title'), /Evenementen in het Pajottenland/);
  const page = graph(january).find(item => item['@type'] === 'CollectionPage');
  assert.equal(page.name, meta(january, 'twitter:title'));
  assert.equal(page.description, meta(january, 'description'));
  assert.equal(page.primaryImageOfPage.url, meta(january, 'og:image'));
  assert.match(january, /id="kerstcorrida"/);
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

test('the published Kerstcorrida card rolls over in the browser between deployments', () => {
  const before = graph(enhance(read('events.html'), 'events.html', new Date('2026-12-03T12:00:00Z')));
  const otherEvent = { '@type': 'Event', '@id': origin + '/events.html#other', eventStatus: 'https://schema.org/EventScheduled' };
  const standId = origin + '/events.html#kerstcorrida';
  function visit(now, hasNextEvent = false) {
    const schema = { textContent: JSON.stringify({ '@context': 'https://schema.org', '@graph': [...before, otherEvent] }) };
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
    const elements = {
      'link[rel="canonical"]': { href: origin + '/events.html' },
      'script[type="application/ld+json"]': schema,
      '[data-upcoming-events]': { contains: value => cards.includes(value), querySelector: () => cards[0] || null, querySelectorAll: () => cards },
      '[data-past-events]': { prepend: value => { archived.push(value); cards.splice(cards.indexOf(value), 1); } },
      '[data-kerstcorrida-card]': card, '[data-no-upcoming]': empty, ...eventElements,
    };
    const document = { querySelector: selector => elements[selector] || null, querySelectorAll: selector => selector.split(',').map(item => elements[item.trim()]).filter(Boolean) };
    class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } }
    const browser = { Date: Clock, Intl, document };
    browser.window = browser;
    const context = vm.createContext(browser);
    vm.runInContext(read('assets/js/club-calendar.js'), context);
    vm.runInContext(read('assets/js/event-dates.js'), context);
    return { label, beforeCopy, afterCopy, empty, archived, entities: JSON.parse(schema.textContent)['@graph'] };
  }
  assert.equal(visit('2026-11-30T12:00:00Z').archived.length, 0);
  const during = visit('2026-12-18T22:59:59Z');
  assert.equal(during.label.textContent, 'Vandaag');
  assert.deepEqual(during.entities, [...before, otherEvent]);
  const after = visit('2026-12-18T23:30:00Z');
  assert.equal(after.archived.length, 1);
  assert.equal(after.label.textContent, 'Afgelopen event');
  assert.equal(after.beforeCopy.hidden, true);
  assert.equal(after.afterCopy.hidden, false);
  assert.equal(after.empty.hidden, false);
  const expected = [...before, otherEvent].map(item => {
    const preserved = { ...item };
    if (item['@id'] === standId) delete preserved.eventStatus;
    return preserved;
  });
  assert.deepEqual(after.entities, expected);
  assert.equal(visit('2026-12-18T23:30:00Z', true).empty.hidden, true);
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
