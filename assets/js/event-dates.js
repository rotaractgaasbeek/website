// The HTML is also refreshed during builds. This keeps an already published
// static version current for visitors when an event passes between deployments.
(() => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = type => parts.find(item => item.type === type).value;
  const today = `${part('year')}-${part('month')}-${part('day')}`;
  if (today > '2026-11-20') {
    const upcoming = document.querySelector('[data-upcoming-events]');
    const past = document.querySelector('[data-past-events]');
    const card = document.querySelector('[data-royal-card]');
    if (upcoming && past && card && upcoming.contains(card)) {
      const label = card.querySelector('.tag');
      label.textContent = 'Afgelopen event';
      label.classList.add('tag--muted');
      const description = card.querySelector('p');
      description.innerHTML = description.innerHTML.replace('Vervoer van en naar Rotary Royal in Krekelhof Gooik.', 'Op 20 november 2026 hielpen we met vervoer van en naar Rotary Royal in Krekelhof Gooik.');
      past.prepend(card);
    }
    const empty = document.querySelector('[data-no-upcoming]');
    if (empty) empty.hidden = false;
  }
  if (today > '2026-11-21' && document.querySelector('.page-hero--taxi')) {
    document.querySelector('.page-hero--taxi .eyebrow').textContent = 'Afgelopen · 20 november 2026';
    const introduction = document.querySelector('.taxi-signup .form-intro');
    if (introduction) introduction.textContent = 'De online reservaties voor Rotary Royal zijn gesloten. De Taxi Service van 20 november 2026 is afgelopen.';
  }
})();
