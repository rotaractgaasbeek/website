// Keep the Christmas event current between two static deployments.
(() => {
  const calendar = window.RotaractCalendar;
  if (!calendar) return;

  function clearScheduledStatus() {
    const canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) return;
    const standId = `${canonical.href}#rotaract-stand`;
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      if (!script.textContent.includes(standId)) continue;
      let data;
      try { data = JSON.parse(script.textContent); } catch { continue; }
      if (!Array.isArray(data?.['@graph'])) continue;
      const stand = data['@graph'].find(item => item?.['@id'] === standId && item['@type'] === 'Event');
      if (stand?.eventStatus !== 'https://schema.org/EventScheduled') continue;
      delete stand.eventStatus;
      script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    }
  }

  const now = new Date();
  const status = calendar.status(calendar.kerstcorrida.date, now);
  const archived = status === 'Afgelopen event';
  for (const element of document.querySelectorAll('[data-event-upcoming]')) element.hidden = archived;
  for (const element of document.querySelectorAll('[data-event-archived]')) element.hidden = !archived;
  for (const badge of document.querySelectorAll('[data-event-status]')) {
    badge.textContent = status;
    badge.classList.toggle('tag--muted', archived);
  }
  if (archived) clearScheduledStatus();

  const card = document.querySelector('[data-kerstcorrida-card]');
  if (card) {
    const upcoming = document.querySelector('[data-upcoming-events]');
    const past = document.querySelector('[data-past-events]');
    if (archived && upcoming?.contains(card)) past?.prepend(card);

    const empty = document.querySelector('[data-no-upcoming]');
    if (empty && upcoming) empty.hidden = Boolean(upcoming.querySelector('.event-card'));
  }

  if (calendar.brusselsDate(now) > '2026-12-31') {
    const feature = document.querySelector('[data-holiday-feature]');
    if (feature) feature.hidden = true;
  }
})();
