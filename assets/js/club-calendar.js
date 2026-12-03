(function (root, factory) {
  const calendar = factory();
  if (typeof module === "object" && module.exports) module.exports = calendar;
  else root.RotaractCalendar = calendar;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const months = ["Januari", "Februari", "Maart", "April", "Mei", "Juni", "Juli", "Augustus", "September", "Oktober", "November", "December"];
  const kerstcorridaStart = "2026-12-18T18:00:00+01:00";
  const kerstcorrida = {
    title: "Kerstcorrida in Lennik",
    date: kerstcorridaStart.slice(0, 10),
    startDate: kerstcorridaStart,
    description: "Vanaf 18 uur vind je Rotaract op de kerstmarkt in Sint-Kwintens-Lennik. Met onze Brusselse wafels en warme chocolademelk steunen we Sint-Franciscus. De kerstmarkt is gratis toegankelijk.",
    pastDescription: "Onze stand op de kerstmarkt in Sint-Kwintens-Lennik was ten voordele van Sint-Franciscus. Vrijwilligers bakten er Brusselse wafels tijdens de Kerstcorrida.",
    time: "Vanaf 18 uur",
    location: "Andreas Masiusplein, 1750 Lennik",
    href: "events.html#kerstcorrida",
  };
  // Only published dates and locations. Undated plans are never generated as events.
  const events = [
    { title: "Kidsday", date: "2026-05-25", description: "Een toffe feestdag met kinderen die opgroeien in kwetsbare omstandigheden.", time: "Overdag", location: "Wordt meegedeeld aan deelnemers" },
    { title: "Openluchtcinema", date: "2026-08-16", description: "Een filmavond in de Dekenijtuin in Lennik, ten voordele van VZW De Poel.", time: "Films om 19u en 22u", location: "Dekenijtuin in Lennik", href: "openluchtcinema.html" },
    { title: "RAC GP", date: "2026-09-06", description: "Oldtimer- en GT-rally voor het internaatsfonds met Sint-Jozefscollege Aalst. Bekijk de terugblik en foto's.", time: "Vanaf 8u", location: "Start bij Brouwerij Lindemans, BBQ aan het Gravenhof in Beersel", href: "rally.html" },
    { title: "Taxi Service voor Rotary Royal", date: "2026-11-20", description: "Terugblik op de taxidienst van Rotaract voor Rotary Royal in Krekelhof Gooik.", time: "Event om 19u", location: "Krekelhof Gooik", href: "taxi-service.html" },
    kerstcorrida,
  ];

  function brusselsDate(now = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    const part = type => parts.find(item => item.type === type).value;
    return `${part("year")}-${part("month")}-${part("day")}`;
  }

  function thirdFriday(year, month) {
    return 15 + (5 - new Date(Date.UTC(year, month, 15)).getUTCDay() + 7) % 7;
  }

  function status(date, now = new Date()) {
    const today = brusselsDate(now);
    return date < today ? "Afgelopen event" : date === today ? "Vandaag" : "Opkomend event";
  }

  function monthItems(year, month, now = new Date()) {
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
    const meeting = { title: "Maandelijkse bijeenkomst", date: `${prefix}-${thirdFriday(year, month)}`, description: "Clubwerking, projectupdates en nieuwe plannen. Elke derde vrijdag van de maand.", time: "20u", location: "Locatie wordt meegedeeld" };
    return [...events.filter(item => item.date.startsWith(prefix)), meeting]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(item => {
        const label = status(item.date, now);
        const description = label === "Afgelopen event" && item.pastDescription ? item.pastDescription : item.description;
        return { ...item, label, description };
      });
  }

  const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

  function renderMonth(year, month, now = new Date()) {
    const items = monthItems(year, month, now);
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
    const firstDay = new Date(Date.UTC(year, month, 1));
    const offset = (firstDay.getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const previousDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
    let board = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"].map(day => `<span class="weekday">${day}</span>`).join("");
    for (let i = offset; i > 0; i--) board += `<span class="is-muted">${previousDays - i + 1}</span>`;
    for (let day = 1; day <= days; day++) {
      const date = `${prefix}-${String(day).padStart(2, "0")}`;
      const index = items.findIndex(item => item.date === date);
      const eventClass = date === kerstcorrida.date ? "is-event is-kerstcorrida" : "is-event";
      board += index < 0 ? `<span>${day}</span>` : `<a class="${eventClass}" href="#agenda-${date}-${index}" aria-label="${escape(items.filter(item => item.date === date).map(item => item.title).join(' en '))} op ${day} ${months[month].toLowerCase()} ${year}">${day}</a>`;
    }
    for (let day = 1; day <= (7 - (offset + days) % 7) % 7; day++) board += `<span class="is-muted">${day}</span>`;
    const agenda = items.map((item, index) => `<article class="agenda-item${item.href === kerstcorrida.href ? ' agenda-item--kerstcorrida' : ''}" id="agenda-${item.date}-${index}" tabindex="-1">
      <div class="agenda-item__date"><time datetime="${item.startDate || item.date}">${Number(item.date.slice(8))}<small>${months[month].slice(0, 3).toLowerCase()}</small></time></div>
      <div><span class="tag${item.label === 'Afgelopen event' ? ' tag--muted' : ''}">${item.label}</span>
        <h3>${item.href ? `<a href="${item.href}">${escape(item.title)}</a>` : escape(item.title)}</h3>
        <p>${escape(item.description)}</p>
        <dl class="agenda-meta"><div><dt>Uur</dt><dd>${escape(item.time)}</dd></div><div><dt>Plaats</dt><dd>${escape(item.location)}</dd></div></dl>
      </div></article>`).join("\n");
    return { title: `${months[month]} ${year}`, board, agenda };
  }

  return { events, kerstcorrida, brusselsDate, thirdFriday, status, monthItems, renderMonth };
});
