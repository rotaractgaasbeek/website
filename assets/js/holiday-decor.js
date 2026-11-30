// Remove the seasonal decorations when visiting an older build after New Year.
(() => {
  const page = document.documentElement;
  if (Date.now() >= Date.parse(page.dataset.holidayUntil)) {
    page.classList.remove('holiday-season');
  }
})();
