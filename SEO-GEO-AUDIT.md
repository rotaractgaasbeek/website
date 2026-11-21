# SEO- en GEO-audit — Rotaract Gaasbeek Pajottenland

Uitgevoerd op 19 november 2026. De bestaande website en repository zijn de primaire inhoudsbron. De officiële Rotary-informatie is geraadpleegd voor de uitleg over Rotary en Rotaract. Dit verslag beschrijft de lokale wijzigingen; het bevestigt geen productiepublicatie.

## Project en URL's

Het project gebruikt statische HTML, CSS en JavaScript met Node.js-functies onder `api/`, gehost via Vercel. Er is geen SPA of client-side router. De belangrijkste teksten en metadata staan rechtstreeks in HTML. Een build zonder externe afhankelijkheden ververst de kalender en JSON-LD en kopieert uitsluitend publieke bestanden naar `public/`.

| Bestaande canonieke URL | Inhoud | Indexering |
| --- | --- | --- |
| `/` | Club, regio, werking en kennismaken | Indexeerbaar |
| `/events.html` | Komende en afgelopen acties | Indexeerbaar |
| `/impact.html` | Maatschappelijke projecten en goede doelen | Indexeerbaar |
| `/over-ons.html` | Rotaract, werking en team | Indexeerbaar |
| `/kalender.html` | Clubavonden en evenementen | Indexeerbaar |
| `/contact.html` | Kennismaking, lid worden en contact | Indexeerbaar |
| `/rally.html` | Terugblik RAC GP van 6 september 2026 | Indexeerbaar |
| `/openluchtcinema.html` | Terugblik cinema Lennik van 16 augustus 2026 | Indexeerbaar |
| `/taxi-service.html` | Taxi Service Rotary Royal, 20 november 2026, reservaties gesloten | Indexeerbaar |
| `/transparantie.html` | Vereniging en fondsenwerving | Indexeerbaar |
| `/privacy.html` | Privacy en cookies | Indexeerbaar |
| `/rally-bedankt.html` | Bestaande bevestigingspagina | Noindex |
| `/ticket-bedankt.html` | Bestaande bestelbevestiging | Noindex |

`/index.html` verwijst permanent naar `/`. De configuratie stuurt het domein zonder www naar de canonieke www-versie, met behoud van pad en query. Alle andere bestaande pagina-URL's blijven behouden. De bestaande PDF-, PNG- en SVG-flyerdownloads blijven beschikbaar en krijgen een noindex-header; hun bouwscript wordt niet gepubliceerd. De zes primaire menu-items en hun volgorde zijn identiek gebleven. Ook het bestaande afwijkende menu op de rallybevestiging is behouden. Er zijn geen nieuwe HTML-pagina's of menu-items gemaakt.

## Bevindingen en uitgevoerde correcties

| Onderdeel | Auditbevinding | Uitgevoerde verbetering |
| --- | --- | --- |
| Rendering | Statische HTML is al goed crawlbaar; de kalender toonde zonder JavaScript september terwijl de agenda mei vermeldde | Kalender en agenda worden samen vooraf gerenderd. Browser en build delen dezelfde gegevens en berekeningen |
| Metadata | Titels en canonicals bestonden grotendeels; sommige teksten waren algemeen en event-OG gebruikte een niet-standaardtype | Unieke, inhoudelijke titels en beschrijvingen; consistente Open Graph- en X/Twitter-metadata; standaardtype `website` |
| Taal | HTML gebruikte `nl`, andere metadata `nl-BE` | Consequent `lang="nl-BE"`, `og:locale="nl_BE"` en `inLanguage: nl-BE` |
| Entiteiten | Organisatiegegevens waren alleen op home volledig, andere pagina's hadden losse of onvolledige verwijzingen | Eén consistente NGO-, WebSite- en WebPage-graaf per indexeerbare pagina met vaste entiteits-ID's |
| Evenementenschema | Cinema gebruikte het niet-bestaande `EventCompleted` en oude ticketprijzen met `SoldOut`; rally had een onnauwkeurige startlocatie | Alleen echte Event-gegevens met historische datums, correcte startlocatie, organisator en bestaande sponsors. Oude aanbiedingen verwijderd. Geen verzonnen eindtijden of status |
| Taxi-schema | Taxi Service had geen schema | `Service` met de club als dienstverlener; Rotary Royal wordt niet onterecht als door onze club georganiseerd evenement voorgesteld |
| FAQ | Zichtbare lidmaatschapsvragen hadden geen schema | FAQPage voor precies de drie bestaande zichtbare vragen op Contact. Geen nieuwe FAQ-pagina. Dit geeft geen aanspraak op Google FAQ-rich-results |
| Broodkruimels | Ontbraken | BreadcrumbList op de tien indexeerbare binnenpagina's; eventdetails verwijzen via Events |
| Lokale inhoud | Regio en werking waren aanwezig; de relatie met Rotary en projectvoorbeelden konden duidelijker | Natuurlijke aanvullingen in bestaande home-, over-ons- en contactsecties over jonge volwassenen, vrijwilligerswerk, Vlaams-Brabant, Rotary en bestaande projecten |
| Interne links | Home-links liepen onnodig via `/index.html`; kalenderknoppen voor eventdagen deden niets | Home-links gebruiken `/`. Kalenderdagen verwijzen naar de bijbehorende agenda-items. Beschrijvende links naar bestaande projecten toegevoegd |
| Afbeeldingen | Teamfoto's samen bijna 20 MB; veel beelden hadden geen afmetingen of lazy loading | Responsieve WebP-varianten, kleine transparante logo's, srcset/sizes, expliciete afmetingen, async decoding en lazy loading onder de eerste schermweergave. Hero krijgt hoge prioriteit. Originele afbeeldings-URL's blijven bestaan |
| Sociale beelden | Zware foto's en soms een generiek logo; afmetingen en X-alttekst ontbraken | Bestaande foto's in compacte JPEG-varianten, met werkelijke afmetingen, type en alttekst |
| Toegankelijkheid | Menu had geen controls-relatie of Escape-afhandeling; geen ondersteuning voor minder beweging | Menu met aria-controls, juiste actieve status, Escape en focusgedrag; focusmarkeringen; minder beweging op systeemvoorkeur; mobiel menu ook bruikbaar zonder JavaScript |
| Headingstructuur | Eventtitels stonden op hetzelfde niveau als hun sectietitel | H3 onder de bestaande H2-secties, met behoud van de bestaande lettergrootte en vormgeving. Precies één H1 per pagina |
| Robots en sitemap | Algemene crawltoegang en sitemap waren aanwezig | 11 canonieke indexeerbare URL's; werkelijke wijzigingsdatum; API en technische meetroutes uitgesloten. Geen blokkade van legitieme zoek- of AI-crawlers voor publieke inhoud |
| Technische bestanden | Zonder afzonderlijke outputmap kon de statische publicatie ook bron- en installatiedocumenten bevatten | Productie-output bevat uitsluitend websitebestanden en assets. API en bevestigingspagina's krijgen aanvullende noindex- en cacheheaders. Bestaande beveiligingsheaders blijven behouden |

## Feitelijke betrouwbaarheid en GEO

De organisatienaam blijft de naam uit de bestaande website: **Rotaract Gaasbeek Pajottenland**; de variant met koppelteken staat als alternateName in het schema. De juridische naam blijft **Rotaract Club Gaasbeek Pajottenland VZW**. E-mail, ondernemingsnummer, regio en projectnamen komen uit de bestaande inhoud.

Er zijn geen sociale accounts in de codebase opgegeven. Daarom is geen `sameAs` verzonnen. Een ondernemingsnummer is geen bewijs van btw-registratie: het onbevestigde `vatID` is verwijderd, `taxID` blijft behouden. De exacte oprichtingsdag en extra plaatsen uit het oude schema waren niet zichtbaar onderbouwd; de nieuwe graaf beperkt zich tot de gepubliceerde feiten.

De bestaande projectinhoud noemt VZW De Poel, het internaatsfonds met Sint-Jozefscollege Aalst en Rock voor Specials. Er zijn geen bedragen, aantallen deelnemers, getuigenissen of bijkomende partners toegevoegd.

`llms.txt` is overwogen en niet toegevoegd: crawlbare HTML, consistente entiteiten en feitelijke inhoud hebben hier voorrang. Het bestand is geen vereiste voor Google's AI-zoekfuncties en levert daar volgens Google geen rankingvoordeel op. De bestaande toegang tot publieke inhoud blijft behouden; privacy, contactverwerking en toestemmingen worden niet verruimd.

## Evenementen actueel houden

- RAC GP en openluchtcinema staan expliciet als afgelopen evenementen beschreven. Gesloten inschrijvingen en ticketverkoop blijven gesloten, ook in de bestaande API's.
- Rotary Royal staat op 19 november nog gepland voor 20 november; de reservaties zijn al gesloten. De vaste datum voorkomt verwarring met een nieuwe editie.
- Vanaf 21 november verhuist de kaart bij een nieuwe build naar de afgelopen acties. De taxiservice vermeldt vanaf 22 november dat deze editie is afgelopen, rekening houdend met de ritten op zaterdagochtend 21 november.
- Een kleine browseraanvulling voert diezelfde overgang ook uit tussen publicaties. Voor crawlers zonder JavaScript wordt datumafhankelijke HTML vernieuwd bij iedere build. Een statische publicatie ververst zichzelf niet dagelijks: publiceer opnieuw na een evenement om ook de oorspronkelijke HTML bij te werken.
- De maandkalender gebruikt in build en browser Europe/Brussels, inclusief zomer- en wintertijd. Alleen de bekende evenementen en de al gepubliceerde derde-vrijdagbijeenkomst worden gegenereerd.

## Gemeten afbeeldingsomvang

Onderstaande vergelijking telt de bestanden in de `src`-attributen van alle afbeeldingen per pagina, inclusief beelden die nu pas later laden. Het zijn bestandsgroottes, geen gemeten netwerkoverdracht, Lighthouse-score of Core Web Vitals. `srcset`, schermgrootte, pixeldichtheid, lazy loading en caching bepalen de werkelijke overdracht.

| Pagina | Voorheen | Nu | Afname |
| --- | ---: | ---: | ---: |
| Home | 3.87 MB | 1.95 MB | 49.5% |
| Over ons | 20.32 MB | 2.28 MB | 88.8% |
| Contact | 0.92 MB | 0.54 MB | 41.8% |
| Onze impact | 3.35 MB | 2.28 MB | 32.0% |
| Events | 2.50 MB | 1.51 MB | 39.5% |
| Openluchtcinema | 1.67 MB | 0.80 MB | 51.9% |

De 18 teamafbeeldingen afzonderlijk gingen van 19,677,824 naar 1,969,492 bytes, ongeveer 90% minder. Mobiele browsers kunnen de kleinere varianten kiezen. Er zijn geen externe fonts of nieuwe runtime-afhankelijkheden toegevoegd.

## Validatie en grenzen

Gecontroleerd met Node.js v24.22.1: de bestaande contact-, donatie-, Google Ads- en taxitests, plus nieuwe controles voor alle metadata, entiteiten, schema-verwijzingen, zichtbare FAQ-antwoorden, navigatie, beeldattributen, publicatie-output en datumovergangen. Alle 59 tests slagen. De productiebuild slaagt; de structurele audit telt 13 pagina’s en 710 interne verwijzingen. De structurele audit controleert interne bestanden, srcsets, anchors, dubbele ID's, headingvolgorde en JSON-LD.

De externe bestemmingen Rotary, De Poel, Lindemans, Home Masters en Martens Exclusive waren bij controle via webretrieval bereikbaar. Dit vervangt geen volledige netwerk- of redirectmeting.

De lokale previewserver mag in deze omgeving geen luisterpoort openen. Een lokale bestands-URL wordt door het browserbeleid geblokkeerd. Een visuele browservergelijking, echte mobiele interactiecontrole en Lighthouse/axe-meting konden daarom niet worden uitgevoerd. De bestaande vormgeving is in de bron behouden; er is geen screenshotvergelijking als bewijs beschikbaar.

De Vercel-koppeling geeft 403 voor het projectteam. Productiepublicatie, actuele domeinredirects, live responseheaders, platform-firewalltoegang voor bots en eventuele Vercel-previewblokkades zijn daardoor niet bevestigd. Google Search Console, Bing Webmaster Tools en echte bezoekersmetingen zijn niet beschikbaar in deze sessie. Er worden geen veldmetingen voor LCP, INP of CLS geclaimd.

## Onderhoud en publicatiecontrole

```sh
npm test
npm run build
python3 scripts/audit-seo.py
```

Na een inhoudswijziging kan `node scripts/build.cjs --write` ook de statische bronpagina's verversen. `npm run build` schrijft de nieuwe productieversie naar `public/`. Gegenereerde output wordt niet ingecheckt; de geoptimaliseerde assets wel. Gebruik voor lokaal previewen `npm run preview` in een omgeving die een lokale luisterpoort toestaat.

Na publicatie: controleer de belangrijke pagina's en bestaande formulieren op desktop en mobiel, valideer event- en organisatiedata met Google Rich Results Test/Schema.org Validator, meet PageSpeed Insights en controleer de Core Web Vitals met echte bezoekers. Dien de sitemap in bij Google Search Console en Bing Webmaster Tools, inspecteer de canonieke URL's en bevestig dat bevestigingspagina's niet geïndexeerd worden. Vraag uitsluitend geverifieerde officiële sociale URL's op voordat sameAs wordt toegevoegd.

## Primaire documentatie

- [Rotary International: Rotaract-clubs](https://www.rotary.org/get-involved/our-clubs/rotaract-clubs)
- [Google: event structured data](https://developers.google.com/search/docs/appearance/structured-data/event)
- [Schema.org: EventStatusType](https://schema.org/EventStatusType)
- [Google: optimalisatie voor generatieve AI-zoekfuncties](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Vercel: projectconfiguratie](https://vercel.com/docs/project-configuration/vercel-json)
