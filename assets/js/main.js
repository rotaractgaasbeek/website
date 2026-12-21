const body = document.body;
const navToggle = document.querySelector("[data-nav-toggle]");
const navLinks = document.querySelector("[data-nav-links]");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const isOpen = body.classList.toggle("nav-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Menu sluiten" : "Menu openen");
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      body.classList.remove("nav-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Menu openen");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && body.classList.contains("nav-open")) {
      body.classList.remove("nav-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Menu openen");
      navToggle.focus();
    }
  });
  navLinks.addEventListener("focusout", (event) => {
    if (!navLinks.contains(event.relatedTarget) && event.relatedTarget !== navToggle) {
      body.classList.remove("nav-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Menu openen");
    }
  });
}

const header = document.querySelector(".site-header");
if (header) {
  const syncHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });
}

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll("[data-reveal], .impact-photo, .event-card, .section-head").forEach(element => {
    if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element);
  });
}

const currentPage = window.location.pathname.split("/").pop() || "index.html";
const eventDetailPages = new Set(["rally.html", "openluchtcinema.html", "taxi-service.html", "kerstcorrida.html"]);
document.querySelectorAll(".nav__link").forEach((link) => {
  const href = link.getAttribute("href");
  if (href === currentPage || (href === "events.html" && eventDetailPages.has(currentPage))) {
    link.setAttribute("aria-current", href === currentPage ? "page" : "location");
  }
});

const calendarTitle = document.querySelector("[data-calendar-title]");
const calendarBoard = document.querySelector("[data-calendar-board]");
const calendarAgenda = document.querySelector("[data-calendar-agenda]");
const calendarPrev = document.querySelector("[data-calendar-prev]");
const calendarNext = document.querySelector("[data-calendar-next]");

const clubCalendar = window.RotaractCalendar;
const calendarToday = clubCalendar ? clubCalendar.brusselsDate().split("-").map(Number) : null;
let visibleCalendarDate = calendarToday ? new Date(calendarToday[0], calendarToday[1] - 1, 1) : null;

function renderCalendar() {
  if (!clubCalendar || !calendarTitle || !calendarBoard || !calendarAgenda) return;
  const rendered = clubCalendar.renderMonth(visibleCalendarDate.getFullYear(), visibleCalendarDate.getMonth());
  calendarTitle.textContent = rendered.title;
  calendarBoard.innerHTML = rendered.board;
  calendarAgenda.innerHTML = rendered.agenda;
}

if (clubCalendar && calendarPrev && calendarNext) {
  calendarPrev.addEventListener("click", () => {
    visibleCalendarDate = new Date(visibleCalendarDate.getFullYear(), visibleCalendarDate.getMonth() - 1, 1);
    renderCalendar();
  });

  calendarNext.addEventListener("click", () => {
    visibleCalendarDate = new Date(visibleCalendarDate.getFullYear(), visibleCalendarDate.getMonth() + 1, 1);
    renderCalendar();
  });

  renderCalendar();
}

const contactForm = document.querySelector("[data-contact-form]");

if (contactForm) {
  const topic = contactForm.querySelector("[data-contact-topic]");
  const subject = contactForm.querySelector("[data-contact-subject]");
  const message = contactForm.querySelector("[data-contact-message]");
  const status = contactForm.querySelector("[data-contact-status]");
  const button = contactForm.querySelector('button[type="submit"]');
  const isMembershipLink = new URLSearchParams(window.location.search).get("onderwerp") === "lid-worden";

  const applyContactDefaults = () => {
    if (isMembershipLink) {
      topic.value = "lid-worden";
      subject.value = "Lid worden";
      message.value = "Ik wil graag vrijblijvend kennismaken met de club.";
    }
  };

  applyContactDefaults();

  fetch(`${contactForm.action}?status=1`, { cache: "no-store" })
    .then((response) => response.ok ? response.json() : null)
    .then((result) => {
      if (!result?.available) {
        status.textContent = "Het online formulier is nog niet actief. Je kunt ons voorlopig mailen op info@rotaractgaasbeek.be.";
        status.classList.add("form-status--error");
        return;
      }
      button.disabled = false;
      status.textContent = "";
    })
    .catch(() => {
      status.textContent = "Het formulier is momenteel niet beschikbaar. Probeer later opnieuw of mail naar info@rotaractgaasbeek.be.";
      status.classList.add("form-status--error");
    });

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity() || button.disabled) return;

    button.disabled = true;
    button.textContent = "Bezig met versturen…";
    status.textContent = "";
    status.classList.remove("form-status--error");

    try {
      const payload = Object.fromEntries(new FormData(contactForm).entries());
      const response = await fetch(contactForm.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok || result.delivered !== true) throw new Error(result.message || "Versturen is niet gelukt.");

      contactForm.reset();
      applyContactDefaults();
      status.textContent = "Bedankt! Je bericht is naar de club verstuurd. We nemen zo snel mogelijk contact met je op.";
      button.textContent = "Nog een bericht sturen";
      try {
        window.rotaractTrackContactConversion?.();
      } catch {
        // Een meetfout mag een daadwerkelijk verstuurde contactmail niet als fout tonen.
      }
    } catch (error) {
      status.textContent = error.message || "Versturen is niet gelukt. Probeer later opnieuw.";
      status.classList.add("form-status--error");
      button.textContent = "Opnieuw proberen";
    } finally {
      button.disabled = false;
    }
  });
}

const interestForm = document.querySelector("[data-interest-form]");

if (interestForm) {
  const submitButton = interestForm.querySelector('button[type="submit"]');
  const formStatus = interestForm.querySelector("[data-interest-status]");

  interestForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!interestForm.reportValidity()) {
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Bezig met verzenden...";
    formStatus.textContent = "";
    formStatus.className = "form-status";

    const payload = Object.fromEntries(new FormData(interestForm).entries());

    fetch(interestForm.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.ok) {
          throw new Error(result.message || "Je interesse kon niet worden verzonden.");
        }

        interestForm.reset();
        formStatus.textContent = result.emailSent
          ? "Bedankt, je interesse is goed ontvangen. We sturen je ook een bevestiging per e-mail."
          : "Bedankt, je interesse is goed ontvangen. We nemen later contact met je op zodra de details bekend zijn.";
        submitButton.textContent = "Interesse ontvangen";
      })
      .catch((error) => {
        formStatus.textContent =
          error.message ||
          "Je interesse kon niet worden verzonden. Probeer later opnieuw.";
        formStatus.classList.add("form-status--error");
        submitButton.disabled = false;
        submitButton.textContent = "Opnieuw proberen";
      });
  });
}

const rallyForm = document.querySelector("[data-rally-form]");

if (rallyForm) {
  const participation = rallyForm.querySelector("[data-participation]");
  const carFields = [...rallyForm.querySelectorAll("[data-car-field]")];
  const submitButton = rallyForm.querySelector('button[type="submit"]');
  const formStatus = rallyForm.querySelector("[data-form-status]");

  const updateCarRequirements = () => {
    const isRally = !participation || participation.value !== "Enkel BBQ";

    carFields.forEach((field) => {
      field.required = isRally;
      field.disabled = !isRally;
    });
  };

  participation?.addEventListener("change", updateCarRequirements);
  updateCarRequirements();

  rallyForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!rallyForm.reportValidity()) {
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Bezig met verzenden...";
    formStatus.textContent = "";
    formStatus.className = "form-status";

    try {
      const payload = Object.fromEntries(new FormData(rallyForm).entries());
      const response = await fetch(rallyForm.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.ok) {
        throw new Error(result.message || "De aanvraag kon niet worden verzonden.");
      }

      window.location.href = "rally-bedankt.html";
    } catch (error) {
      formStatus.textContent =
        error.message ||
        "De aanvraag kon niet worden verzonden. Probeer later opnieuw.";
      formStatus.classList.add("form-status--error");
      submitButton.disabled = false;
      submitButton.textContent = "Opnieuw proberen";
    }
  });
}

const ticketPrices = {
  bbq: { bbqQuantity: 10000 },
  cinema: {
    ratatouilleAdultQuantity: 1600,
    ratatouilleChildQuantity: 1200,
    ratatouilleGiftQuantity: 1200,
    orientAdultQuantity: 1600,
    orientChildQuantity: 1200,
    orientGiftQuantity: 1200,
  },
};

document.querySelectorAll("[data-ticket-form]").forEach((ticketForm) => {
  const eventType = ticketForm.dataset.ticketEvent;
  const quantities = [...ticketForm.querySelectorAll("[data-ticket-quantity]")];
  const totalOutput = ticketForm.querySelector("[data-ticket-total]");
  const status = ticketForm.querySelector("[data-ticket-status]");
  const submitButton = ticketForm.querySelector('button[type="submit"]');

  const updateTicketTotal = () => {
    const total = quantities.reduce((sum, input) => {
      const quantity = Math.max(0, Number.parseInt(input.value, 10) || 0);
      return sum + quantity * (ticketPrices[eventType]?.[input.name] || 0);
    }, 0);

    totalOutput.textContent = new Intl.NumberFormat("nl-BE", {
      style: "currency",
      currency: "EUR",
    }).format(total / 100);
  };

  const resetSubmitButton = () => {
    submitButton.disabled = false;
    submitButton.textContent = "Ga naar betaalpagina";
  };

  quantities.forEach((input) => {
    input.addEventListener("input", () => {
      updateTicketTotal();
      resetSubmitButton();
    });
  });
  ticketForm
    .querySelectorAll('input[name="name"], input[name="email"], input[name="phone"]')
    .forEach((input) => input.addEventListener("input", resetSubmitButton));
  ticketForm
    .querySelectorAll('input[name="paymentMethod"]')
    .forEach((input) => input.addEventListener("change", resetSubmitButton));
  updateTicketTotal();

  ticketForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!ticketForm.reportValidity()) {
      return;
    }

    const payload = Object.fromEntries(new FormData(ticketForm).entries());
    payload.event = eventType;
    const totalQuantity = quantities.reduce(
      (sum, input) => sum + Math.max(0, Number.parseInt(input.value, 10) || 0),
      0,
    );

    if (totalQuantity < 1) {
      status.textContent = "Kies minstens één ticket.";
      status.className = "form-status form-status--error";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Betaalpagina openen...";
    status.textContent = "";
    status.className = "form-status";

    try {
      const response = await fetch(ticketForm.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.ok || !result.url) {
        throw new Error(result.message || "De betaling kon niet worden gestart.");
      }

      window.location.href = result.url;
    } catch (error) {
      status.textContent =
        error.message || "De betaling kon niet worden gestart. Probeer later opnieuw.";
      status.classList.add("form-status--error");
      submitButton.disabled = false;
      submitButton.textContent = "Opnieuw proberen";
    }
  });
});

if (new URLSearchParams(window.location.search).get("betaling") === "geannuleerd") {
  const ticketStatus = document.querySelector("[data-ticket-status]");
  if (ticketStatus) {
    ticketStatus.textContent =
      "De betaling werd geannuleerd. Er is niets aangerekend; je kunt opnieuw proberen.";
    ticketStatus.className = "form-status form-status--error";
  }
}
