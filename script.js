/* ---------------------------------------------------------------
   CONTACT FORM ENDPOINT
   While this is empty the form runs in DEMO MODE: it thanks the
   visitor but sends NOTHING. Set it before the site goes live.
   --------------------------------------------------------------- */
const FORM_ENDPOINT = ""; // TODO: paste Formspree endpoint, e.g. https://formspree.io/f/xxxxxxx

(() => {
  const EMAIL = 'hello@thesocialoffice.ca';

  /* Scroll reveals. The .js class hides content, so it is only set once it can be shown again. */
  const animated = document.querySelectorAll('[data-reveal], [data-plate]');
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Anything already scrolled past (an anchor jump, for example) is shown too.
        if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
          entry.target.classList.add('is-visible');
          reveal.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    animated.forEach((element) => reveal.observe(element));
  } else {
    animated.forEach((element) => element.classList.add('is-visible'));
  }
  document.documentElement.classList.add('js');

  /* Header sticks, with its logo, once the hero is out of view */
  const header = document.querySelector('[data-header]');
  const hero = document.querySelector('[data-hero]');
  const updateHeader = () => {
    header.classList.toggle('is-stuck', hero.getBoundingClientRect().bottom <= 0);
  };
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader);
  updateHeader();

  /* Mobile menu. A modal dialog keeps focus inside and closes with Escape. */
  const menu = document.getElementById('menu');
  document.querySelector('[data-menu-open]').addEventListener('click', () => menu.showModal());
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a, [data-menu-close]')) menu.close();
  });
  window.matchMedia('(min-width: 43.75rem)').addEventListener('change', (query) => {
    if (query.matches && menu.open) menu.close();
  });

  /* Instagram's script only loads once the contact section is about 400px away */
  if ('IntersectionObserver' in window) {
    const nearby = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      nearby.disconnect();
      const embed = document.createElement('script');
      embed.src = 'https://www.instagram.com/embed.js';
      embed.async = true;
      document.body.append(embed);
    }, { rootMargin: '400px 0px' });
    nearby.observe(document.getElementById('contact'));
  }

  /* Inquiry form: check the fields, send them, then thank the visitor */
  const form = document.querySelector('[data-form]');
  const done = document.querySelector('[data-form-done]');
  const failure = form.querySelector('[data-form-error]');
  const button = form.querySelector('[type="submit"]');
  const buttonText = button.textContent;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const required = [...form.querySelectorAll('[required]')];
  form.noValidate = true;

  const problem = (field) => {
    const value = field.value.trim();
    if (field.id === 'name' && !value) return 'Please add your name.';
    if (field.id === 'email' && !value) return 'Please add your email so we can reply.';
    if (field.id === 'email' && field.validity.typeMismatch) return 'Please check this email. It should look like name@brand.com.';
    if (field.id === 'message' && !value) return 'Please tell us a little about your project.';
    return '';
  };

  const check = (field) => {
    const message = problem(field);
    document.getElementById(`${field.id}-error`).textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return !message;
  };

  required.forEach((field) => {
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid')) check(field);
    });
  });

  const fade = (element, opacity) => element.animate({ opacity }, { duration: calm.matches ? 0 : 400, easing: 'ease' }).finished;

  const send = async () => {
    if (!FORM_ENDPOINT) {
      console.warn('Demo mode: FORM_ENDPOINT is empty in script.js, so this inquiry was not sent.');
      return;
    }
    const response = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(form),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`Form endpoint answered ${response.status}`);
  };

  const showFailure = () => {
    const link = document.createElement('a');
    link.href = `mailto:${EMAIL}`;
    link.textContent = EMAIL;
    failure.replaceChildren('Something went wrong. Please email ', link, '.');
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.getAttribute('aria-disabled') === 'true') return;

    const invalid = required.filter((field) => !check(field));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    // aria-disabled, not disabled, so keyboard focus stays on the button.
    failure.replaceChildren();
    button.setAttribute('aria-disabled', 'true');
    button.textContent = 'Sending…';

    try {
      await send();
    } catch (error) {
      console.error(error);
      button.removeAttribute('aria-disabled');
      button.textContent = buttonText;
      showFailure();
      return;
    }

    await fade(form, [1, 0]);
    form.hidden = true;
    done.firstElementChild.hidden = false;
    done.focus();
    fade(done, [0, 1]);
  });
})();
