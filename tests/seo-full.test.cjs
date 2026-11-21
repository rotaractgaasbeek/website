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
    assert.match(html, /<html lang="nl-BE">/);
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
  for (const filename of indexable) {
    const items = graph(read(filename));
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
      if (Object.keys(value).length === 1 && value['@id']) assert.ok(ids.has(value['@id']), `${filename}: ${value['@id']}`);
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
    build({ outDir: temporary, now: new Date('2026-11-19T12:00:00Z') });
    for (const file of [...publicFiles, 'robots.txt', 'sitemap.xml', 'site.webmanifest']) assert.ok(fs.existsSync(path.join(temporary, file)), file);
    for (const file of ['api', 'apps-script', 'tests', 'scripts', 'README.md', '.env', '.git', 'vercel.json', 'package.json']) assert.ok(!fs.existsSync(path.join(temporary, file)), file);
    assert.ok(fs.existsSync(path.join(temporary, 'flyer/rotaract-rally-flyer-a4.pdf')));
    assert.ok(!fs.existsSync(path.join(temporary, 'flyer/build-flyer.cjs')));
    const html = fs.readFileSync(path.join(temporary, 'kalender.html'), 'utf8');
    assert.match(html, /November 2026/);
    assert.match(html, /<time datetime="2026-11-20">/);
    assert.match(html, /Taxi Service voor Rotary Royal/);
  } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
});

test('future builds archive Rotary Royal without duplicating cards or reopening registration', () => {
  const now = new Date('2026-11-22T12:00:00Z');
  const html = enhance(read('events.html'), 'events.html', now);
  const upcoming = html.slice(html.indexOf('Binnenkort op de planning.'), html.indexOf('event-section--past'));
  const past = html.slice(html.indexOf('event-section--past'));
  assert.doesNotMatch(upcoming, /href="taxi-service.html"/);
  assert.match(past, /href="taxi-service.html"/);
  assert.equal((html.match(/href="taxi-service.html"/g) || []).length, 1);
  const taxi = enhance(read('taxi-service.html'), 'taxi-service.html', now);
  assert.match(taxi, /Afgelopen · 20 november 2026/);
  assert.doesNotMatch(taxi, /Je reservatie blijft geldig/);
  assert.match(taxi, /Online reservaties gesloten/);
});

test('event labels also expire between deployments in the Belgian timezone', () => {
  function visit(now) {
    const label = { textContent: 'Opkomend event', classList: { add() {} } };
    const description = { innerHTML: 'Vervoer van en naar Rotary Royal in Krekelhof Gooik. <strong>Online reservaties gesloten.</strong>' };
    const card = { querySelector: selector => selector === '.tag' ? label : description };
    const empty = { hidden: true }, introduction = { textContent: 'Je reservatie blijft geldig.' }, eyebrow = {};
    let archived = 0;
    const elements = {
      '[data-upcoming-events]': { contains: value => value === card },
      '[data-past-events]': { prepend: () => { archived++; } },
      '[data-royal-card]': card, '[data-no-upcoming]': empty,
      '.page-hero--taxi': {}, '.page-hero--taxi .eyebrow': eyebrow,
      '.taxi-signup .form-intro': introduction,
    };
    class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } }
    vm.runInNewContext(read('assets/js/event-dates.js'), { Date: Clock, Intl, document: { querySelector: selector => elements[selector] || null } });
    return { label, description, empty, introduction, eyebrow, archived };
  }
  assert.equal(visit('2026-11-19T12:00:00Z').archived, 0);
  const afterRoyal = visit('2026-11-20T23:30:00Z');
  assert.equal(afterRoyal.archived, 1);
  assert.equal(afterRoyal.label.textContent, 'Afgelopen event');
  assert.equal(afterRoyal.empty.hidden, false);
  assert.match(afterRoyal.description.innerHTML, /<strong>Online reservaties gesloten\.<\/strong>/);
  assert.equal(visit('2026-11-21T23:30:00Z').eyebrow.textContent, 'Afgelopen · 20 november 2026');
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
