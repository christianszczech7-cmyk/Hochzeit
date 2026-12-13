(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.querySelector('.nav');
  const navList = nav.querySelector('.nav__list');
  const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
  const panels = [...document.querySelectorAll('.panel')];

  /* Namen erst "schreiben", wenn die Schrift geladen ist */
  const ready = () => root.classList.add('is-ready');
  if (document.fonts) document.fonts.ready.then(ready);
  setTimeout(ready, 2500);

  /* ---------- Abschnitte auf- und zuklappen ---------- */
  const toggleButton = (panel) => panel.querySelector('.panel__head button');

  const setOpen = (panel, open) => {
    panel.classList.toggle('is-open', open);
    toggleButton(panel).setAttribute('aria-expanded', String(open));
  };

  const scrollToElement = (element) => {
    const top = element.getBoundingClientRect().top + window.scrollY - nav.offsetHeight - 8;
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const openTarget = (id) => {
    const target = document.getElementById(id);
    if (!target) return false;
    const panel = target.closest('.panel');
    const wasClosed = panel && !panel.classList.contains('is-open');
    if (panel) setOpen(panel, true);
    scrollToElement(target);
    /* Beim Aufklappen wächst die Seite noch, deshalb danach nachjustieren */
    if (wasClosed) setTimeout(() => scrollToElement(target), 600);
    updateCurrent();
    return true;
  };

  panels.forEach((panel) => {
    toggleButton(panel).addEventListener('click', () => {
      setOpen(panel, !panel.classList.contains('is-open'));
    });
    /* nach dem Aufklappen stimmen die Positionen erst jetzt */
    panel.addEventListener('transitionend', (event) => {
      if (event.propertyName === 'grid-template-rows') updateCurrent();
    });
    const close = panel.querySelector('.panel__close');
    if (close) {
      close.addEventListener('click', () => {
        setOpen(panel, false);
        toggleButton(panel).focus({ preventScroll: true });
        scrollToElement(panel);
      });
    }
  });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    if (openTarget(link.getAttribute('href').slice(1))) {
      event.preventDefault();
    }
  });

  /* ---------- Aktuellen Abschnitt in der Leiste markieren ---------- */
  let currentId = '';

  function updateCurrent() {
    const line = window.innerHeight * 0.4;
    let current = '';
    panels.forEach((panel) => {
      if (panel.getBoundingClientRect().top <= line) current = panel.id;
    });
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom && window.scrollY > 0) current = panels[panels.length - 1].id;
    navLinks.forEach((link) => {
      if (link.getAttribute('href') === '#' + current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    if (current !== currentId) {
      currentId = current;
      revealInNav(navLinks.find((link) => link.getAttribute('href') === '#' + current));
    }
  }

  /* Auf sehr schmalen Handys ist die Leiste seitlich verschiebbar */
  function revealInNav(link) {
    if (!link || navList.scrollWidth <= navList.clientWidth) return;
    const linkBox = link.getBoundingClientRect();
    const listBox = navList.getBoundingClientRect();
    const offset = linkBox.left + linkBox.width / 2 - (listBox.left + listBox.width / 2);
    navList.scrollBy({ left: offset, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateCurrent();
      ticking = false;
    });
  }, { passive: true });

  if (window.location.hash.length > 1) openTarget(window.location.hash.slice(1));
  updateCurrent();

  /* ---------- Blumen und Schlussbild erscheinen beim Hinscrollen ---------- */
  const finale = document.getElementById('finale');
  const reveals = [...document.querySelectorAll('[data-reveal]')];

  if ('IntersectionObserver' in window) {
    const appear = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        appear.unobserve(entry.target);
      });
    }, { threshold: 0.25 });
    reveals.forEach((element) => appear.observe(element));

    /* Start, sobald der Gruß ganz unten zu sehen ist ... */
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) finale.classList.add('is-in');
    }, { threshold: 0.6 }).observe(finale.querySelector('.footer__script'));

    /* ... und beim nächsten Besuch wieder von vorn */
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) finale.classList.remove('is-in');
    }).observe(finale);
  } else {
    [...reveals, finale].forEach((element) => element.classList.add('is-in'));
  }

  /* ---------- Anmeldung ---------- */
  const form = document.getElementById('rsvp-form');
  const persons = document.getElementById('persons');
  const addButton = document.getElementById('add-person');
  const template = document.getElementById('person-template');
  const personsTitle = document.getElementById('step-persons-title');
  const rideStep = document.getElementById('step-ride');
  const thanks = document.getElementById('rsvp-thanks');
  const thanksTitle = document.getElementById('rsvp-thanks-title');
  const status = document.getElementById('rsvp-status');
  const MAX_PERSONS = 8;

  const renumber = () => {
    const rows = [...persons.querySelectorAll('[data-person]')];
    rows.forEach((row, index) => {
      row.querySelector('legend').textContent = index === 0 ? 'Deine Angaben' : 'Person ' + (index + 1);
      const remove = row.querySelector('.person__remove');
      if (remove) remove.hidden = index === 0;
    });
    addButton.disabled = rows.length >= MAX_PERSONS;
  };

  addButton.addEventListener('click', () => {
    const row = template.content.firstElementChild.cloneNode(true);
    persons.appendChild(row);
    renumber();
    row.querySelector('input').focus();
  });

  persons.addEventListener('click', (event) => {
    const remove = event.target.closest('.person__remove');
    if (!remove) return;
    remove.closest('[data-person]').remove();
    renumber();
    addButton.focus();
  });

  /* Bei Absage entfällt der Fahrdienst, damit er nicht als Pflichtfeld blockiert */
  const applyAnswer = () => {
    const declined = form.elements.zusage.value === 'nein';
    form.classList.toggle('is-declined', declined);
    rideStep.disabled = declined;
    personsTitle.textContent = declined ? 'Wer kann nicht kommen?' : 'Wer kommt?';
  };

  form.addEventListener('change', (event) => {
    thanks.hidden = true;
    if (event.target.name === 'zusage') applyAnswer();
  });

  /* Der Browser darf Eingaben nach dem Neuladen wiederherstellen */
  applyAnswer();

  /* ---------- Blüten nach dem Absenden ---------- */
  const BLOSSOMS = ['rosa', 'blau', 'flieder', 'knospe'].map((name) => 'img/bluete-' + name + '.png');

  const scatterPetals = (amount) => {
    if (reduceMotion) return;
    document.querySelectorAll('.petals').forEach((old) => old.remove());
    const layer = document.createElement('div');
    layer.className = 'petals';
    layer.setAttribute('aria-hidden', 'true');
    const between = (min, max) => min + Math.random() * (max - min);
    for (let i = 0; i < amount; i += 1) {
      const petal = document.createElement('img');
      petal.className = 'petal';
      petal.alt = '';
      petal.src = BLOSSOMS[i % BLOSSOMS.length];
      petal.style.setProperty('--x', between(0, 94).toFixed(1) + '%');
      petal.style.setProperty('--size', between(14, 30).toFixed(1) + 'px');
      petal.style.setProperty('--delay', between(0, 1.4).toFixed(2) + 's');
      petal.style.setProperty('--duration', between(2.6, 4.2).toFixed(2) + 's');
      petal.style.setProperty('--drift', between(-70, 70).toFixed(0) + 'px');
      petal.style.setProperty('--turn', between(-320, 320).toFixed(0) + 'deg');
      layer.appendChild(petal);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 6000);
  };

  /* Die Antworten landen in einer Google-Tabelle (Apps Script) */
  const RSVP_URL = 'https://script.google.com/macros/s/AKfycbwYoO3GUG93FGp4bf6FWQz4tKGM7swlHEKelPCYPP6YtGwnN3SkDKyplFPu9aaY9IVfIQ/exec';
  const errorBox = document.getElementById('rsvp-error');
  const submitButton = form.querySelector('button[type="submit"]');
  const ERRORS = {
    wort: 'Das Einladungswort stimmt leider nicht. Bitte schaut noch einmal auf eure Karte.',
    ungueltig: 'Da fehlt noch etwas. Bitte prüft eure Angaben und versucht es noch einmal.',
    technisch: 'Das hat gerade nicht geklappt. Bitte versucht es gleich noch einmal oder meldet euch bei uns.'
  };

  const showError = (text) => {
    errorBox.textContent = text;
    errorBox.hidden = false;
    status.textContent = text;
  };

  const collect = () => ({
    wort: form.elements.wort.value,
    website: form.elements.website.value,
    zusage: form.elements.zusage.value,
    fahrdienst: form.elements.fahrdienst.value,
    personen: [...persons.querySelectorAll('[data-person]')].map((row) => ({
      name: row.querySelector('[name="person_name[]"]').value,
      diaet: row.querySelector('[name="person_diet[]"]').value
    })),
    sonstiges: form.elements.sonstiges.value,
    kontakt: form.elements.kontakt.value,
    nachricht: form.elements.nachricht.value
  });

  /* Antwort lesen, wenn der Browser es erlaubt; sonst einmal blind senden (Doppelte ersetzen sich) */
  const send = async (payload) => {
    const body = JSON.stringify(payload);
    try {
      const response = await fetch(RSVP_URL, { method: 'POST', body });
      return await response.json();
    } catch (problem) {
      await fetch(RSVP_URL, { method: 'POST', body, mode: 'no-cors' });
      return { ok: true };
    }
  };

  const showThanks = (declined) => {
    thanksTitle.textContent = declined ? 'Schade, danke für eure Nachricht' : 'Wie schön, wir freuen uns!';
    thanks.hidden = false;
    /* Animation bei jedem Absenden neu starten */
    thanks.classList.remove('is-blooming');
    void thanks.offsetWidth;
    thanks.classList.add('is-blooming');
    status.textContent = thanksTitle.textContent + ' Eure Antwort ist bei uns angekommen.';
    if (!declined) scatterPetals(28);
    thanks.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.hidden = true;
    const declined = form.elements.zusage.value === 'nein';
    submitButton.disabled = true;
    try {
      const result = await send(collect());
      if (result && result.ok) showThanks(declined);
      else showError(ERRORS[result && result.fehler] || ERRORS.technisch);
    } catch (problem) {
      showError(ERRORS.technisch);
    } finally {
      submitButton.disabled = false;
    }
  });

  renumber();
})();
