// js/contact-form.js
import { submitInquiry } from './api.js';

export function initContactForm() {
  const form = document.getElementById('inquiryForm');
  if (!form) return;

  const statusEl = document.getElementById('formStatus');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(form).entries());
    setStatus('Sending…', 'pending');
    submitBtn.disabled = true;

    try {
      await submitInquiry(data);
      setStatus("Request received — we'll confirm your roster within one business day.", 'success');
      form.reset();
    } catch (err) {
      // Expected until the backend endpoint exists — fails gracefully to
      // the direct contact details instead of a dead-end error.
      setStatus('Backend not connected yet — please call or email us directly for now.', 'error');
    } finally {
      submitBtn.disabled = false;
    }
  });

  function setStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.className = `form-status ${kind}`;
  }
}
