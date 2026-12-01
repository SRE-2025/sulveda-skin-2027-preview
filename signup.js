(() => {
  'use strict';
  const form = document.getElementById('launch-signup');
  if (!form) return;
  const email = document.getElementById('signup-email');
  const interest = document.getElementById('signup-interest');
  const consent = document.getElementById('signup-consent');
  const company = document.getElementById('signup-company');
  const status = document.getElementById('signup-status');
  const button = form.querySelector('[type="submit"]');
  const interests = new Set(['all', 'gel', 'cream', 'patch', 'salve']);
  const requested = new URLSearchParams(window.location.search).get('interest');
  if (interests.has(requested)) interest.value = requested;
  // The native POST remains available when JavaScript or fetch is unavailable.
  if (typeof window.fetch !== 'function') return;
  let pending = false;
  const message = (text, state) => {
    status.textContent = text;
    status.dataset.state = state;
  };
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;
    const payload = {
      email: email.value.trim(),
      interest: interest.value,
      consent: consent.checked,
      company: company.value
    };
    if (!interests.has(payload.interest) || !payload.consent) {
      message('Please choose a product interest and agree before submitting.', 'error');
      return;
    }
    pending = true;
    form.setAttribute('aria-busy', 'true');
    button.disabled = true;
    button.textContent = 'Saving your interest…';
    const fields = [email, interest, consent];
    fields.forEach(field => { field.disabled = true; });
    message('Saving your request…', 'pending');
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    let timer;
    try {
      const deadline = new Promise((_resolve, reject) => {
        timer = setTimeout(() => {
          controller?.abort();
          reject(new Error('timeout'));
        }, 15000);
      });
      const request = window.fetch(form.action, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify(payload),
        ...(controller ? {signal: controller.signal} : {})
      }).then(async response => {
        let result;
        try { result = await response.json(); } catch { /* An unexpected response is not a saved receipt. */ }
        if (!response.ok || result?.saved !== true) {
          const error = new Error('unconfirmed');
          error.status = response.status;
          throw error;
        }
      });
      await Promise.race([request, deadline]);
      form.reset();
      interest.value = payload.interest;
      message('Your interest has been saved.', 'saved');
    } catch (error) {
      if (error.status === 400 || error.status === 422) message('Please check your email, product interest and consent, then try again.', 'error');
      else if (error.status === 429) message('Please wait a moment before trying again.', 'error');
      else message('We couldn’t confirm your request was saved. Please try again.', 'error');
    } finally {
      clearTimeout(timer);
      fields.forEach(field => { field.disabled = false; });
      button.disabled = false;
      button.textContent = 'Get launch updates';
      form.removeAttribute('aria-busy');
      pending = false;
    }
  });
})();
