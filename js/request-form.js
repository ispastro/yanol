// js/request-form.js
// Multi-step form logic for request.html (customer staffing request).
// Handles: step navigation, sidebar state, validation, staff breakdown
// table generation, conditional fields, and final submission via api.js.

import { submitRequest } from './api.js';

// ── Human-readable labels for each position enum value ──────────────────────
const POSITION_LABELS = {
  waiter_waitress:    'Waiters & Waitresses',
  chef:               'Chefs',
  cook:               'Cooks',
  kitchen_assistant:  'Kitchen Assistants',
  bartender:          'Bartenders',
  steward:            'Stewards',
  cashier:            'Cashiers',
  barista:            'Baristas',
  cleaner:            'Cleaners',
  event_support_staff:'Event Support Staff',
  supervisor:         'Supervisors',
  other:              'Other',
};

// ── DOM refs ─────────────────────────────────────────────────────────────────
const form        = document.getElementById('requestForm');
const shell       = document.getElementById('requestShell');
const successEl   = document.getElementById('requestSuccess');
const statusEl    = document.getElementById('requestStatus');
const submitBtn   = document.getElementById('requestSubmitBtn');
const stepEls     = Array.from(document.querySelectorAll('#requestForm .form-step'));
const navItems    = Array.from(document.querySelectorAll('#stepNav li'));
const breakdownBody = document.getElementById('breakdownBody');

let currentStep = 0;

// ── NAV: initialise button wiring ────────────────────────────────────────────
function initNavButtons() {
  document.querySelectorAll('#requestForm .btn-next[data-next]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = parseInt(btn.dataset.next, 10);
      if (validateStep(currentStep)) goToStep(next);
    });
  });

  document.querySelectorAll('#requestForm .btn-back[data-prev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      goToStep(parseInt(btn.dataset.prev, 10));
    });
  });

  // Sidebar clicks
  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      const target = parseInt(item.dataset.step, 10);
      // Only allow jumping to already-visited steps
      if (target <= currentStep) goToStep(target);
    });
  });
}

// ── STEP NAVIGATION ──────────────────────────────────────────────────────────
function goToStep(index) {
  stepEls[currentStep].classList.remove('is-active');
  navItems[currentStep].classList.remove('active');
  navItems[currentStep].classList.add('done');

  currentStep = index;
  stepEls[currentStep].classList.add('is-active');
  navItems[currentStep].classList.add('active');
  navItems[currentStep].classList.remove('done');

  // If navigating to the breakdown step, rebuild the table first
  if (currentStep === 3) buildBreakdownTable();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── VALIDATION ───────────────────────────────────────────────────────────────
function validateStep(step) {
  let ok = true;

  if (step === 0) {
    ok = requireField('company_name',   'err_company_name')   && ok;
    ok = requireField('contact_person', 'err_contact_person') && ok;
    ok = requireField('phone_number',   'err_phone_number')   && ok;
    ok = requireEmail('email',          'err_email')          && ok;
  }

  if (step === 1) {
    ok = requireChecks('service_types',        'err_service_types')        && ok;
    ok = requireChecks('positions_requested',  'err_positions_requested')  && ok;
  }

  if (step === 5) {
    ok = requireAllTerms() && ok;
  }

  return ok;
}

function requireField(id, errId) {
  const el  = document.getElementById(id);
  const err = document.getElementById(errId);
  if (!el.value.trim()) {
    el.classList.add('error');
    err.classList.add('visible');
    return false;
  }
  el.classList.remove('error');
  err.classList.remove('visible');
  return true;
}

function requireEmail(id, errId) {
  const el  = document.getElementById(id);
  const err = document.getElementById(errId);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim());
  if (!valid) {
    el.classList.add('error');
    err.classList.add('visible');
    return false;
  }
  el.classList.remove('error');
  err.classList.remove('visible');
  return true;
}

function requireChecks(name, errId) {
  const checked = document.querySelectorAll(`input[name="${name}"]:checked`);
  const err     = document.getElementById(errId);
  if (!checked.length) {
    err.classList.add('visible');
    return false;
  }
  err.classList.remove('visible');
  return true;
}

function requireAllTerms() {
  const boxes = [
    'confirmed_accurate_info',
    'understood_non_binding',
    'agreed_advance_payment',
    'agreed_balance_payment',
    'agreed_terms_conditions',
  ];
  const allChecked = boxes.every((id) => document.getElementById(id).checked);
  const err = document.getElementById('err_terms');
  if (!allChecked) {
    err.classList.add('visible');
    return false;
  }
  err.classList.remove('visible');
  return true;
}

// Clear error state on input
function initLiveValidation() {
  form.querySelectorAll('input, select, textarea').forEach((el) => {
    el.addEventListener('input', () => {
      el.classList.remove('error');
      const errEl = document.getElementById(`err_${el.name || el.id}`);
      if (errEl) errEl.classList.remove('visible');
    });
  });
}

// ── STAFF BREAKDOWN TABLE ────────────────────────────────────────────────────
function buildBreakdownTable() {
  const checked = Array.from(
    document.querySelectorAll('input[name="positions_requested"]:checked')
  ).map((cb) => cb.value);

  breakdownBody.innerHTML = '';

  if (!checked.length) {
    breakdownBody.innerHTML = `<tr><td colspan="2" style="color:var(--ink-soft); font-style:italic; font-size:15px; padding:16px 10px;">No positions selected — go back to Section 2.</td></tr>`;
    return;
  }

  checked.forEach((pos) => {
    const label = POSITION_LABELS[pos] || pos;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="role-name">${label}</td>
      <td style="text-align:center;">
        <input
          class="fp-field qty-input"
          type="number"
          name="breakdown_${pos}"
          min="0"
          value="1"
          aria-label="Number of ${label}"
          style="width:72px;"
        >
      </td>`;
    breakdownBody.appendChild(tr);
  });
}

// ── CONDITIONAL FIELDS ───────────────────────────────────────────────────────
function initConditionals() {
  // Show "Specify other position" when 'other' is checked
  const otherPositionCb = document.querySelector('input[name="positions_requested"][value="other"]');
  const otherPositionWrap = document.getElementById('other_position_wrap');
  if (otherPositionCb && otherPositionWrap) {
    otherPositionCb.addEventListener('change', () => {
      otherPositionWrap.style.display = otherPositionCb.checked ? '' : 'none';
    });
  }

  // Show "Specify payment method" when 'other' is selected
  const paymentSelect = document.getElementById('preferred_payment_method');
  const otherPaymentWrap = document.getElementById('other_payment_wrap');
  if (paymentSelect && otherPaymentWrap) {
    paymentSelect.addEventListener('change', () => {
      otherPaymentWrap.style.display = paymentSelect.value === 'other' ? '' : 'none';
    });
  }
}

// ── PAYLOAD BUILDER ──────────────────────────────────────────────────────────
function buildPayload() {
  const fd = new FormData(form);

  // Arrays: service_types, positions_requested
  const serviceTypes        = Array.from(document.querySelectorAll('input[name="service_types"]:checked')).map((cb) => cb.value);
  const positionsRequested  = Array.from(document.querySelectorAll('input[name="positions_requested"]:checked')).map((cb) => cb.value);

  // Staff breakdown — collect qty_ inputs into an object
  const staffBreakdown = {};
  positionsRequested.forEach((pos) => {
    const input = document.querySelector(`input[name="breakdown_${pos}"]`);
    if (input) staffBreakdown[pos] = parseInt(input.value, 10) || 0;
  });

  // Boolean term checkboxes
  const booleans = [
    'confirmed_accurate_info',
    'understood_non_binding',
    'agreed_advance_payment',
    'agreed_balance_payment',
    'agreed_terms_conditions',
  ];

  const payload = {
    // Section 1
    company_name:    fd.get('company_name')?.trim()    || null,
    contact_person:  fd.get('contact_person')?.trim()  || null,
    job_title:       fd.get('job_title')?.trim()       || null,
    phone_number:    fd.get('phone_number')?.trim()    || null,
    whatsapp_number: fd.get('whatsapp_number')?.trim() || null,
    email:           fd.get('email')?.trim()           || null,
    company_address: fd.get('company_address')?.trim() || null,
    city:            fd.get('city')?.trim()            || null,

    // Section 2
    service_types:         serviceTypes,
    positions_requested:   positionsRequested,
    other_position_note:   fd.get('other_position_note')?.trim() || null,

    // Section 3
    event_name:            fd.get('event_name')?.trim()   || null,
    event_date:            fd.get('event_date')            || null,
    start_time:            fd.get('start_time')            || null,
    end_time:              fd.get('end_time')              || null,
    event_venue:           fd.get('event_venue')?.trim()   || null,
    number_of_guests:      parseInt(fd.get('number_of_guests'), 10)    || null,
    total_staff_required:  parseInt(fd.get('total_staff_required'), 10) || null,

    // Section 4
    staff_breakdown: staffBreakdown,

    // Section 5
    requirements_description: fd.get('requirements_description')?.trim() || null,
    special_instructions:     fd.get('special_instructions')?.trim()     || null,
    additional_comments:      fd.get('additional_comments')?.trim()      || null,

    // Section 6
    preferred_payment_method: fd.get('preferred_payment_method') || null,
    other_payment_note:       fd.get('other_payment_note')?.trim() || null,
  };

  // Boolean checkboxes
  booleans.forEach((key) => {
    payload[key] = document.getElementById(key)?.checked ?? false;
  });

  return payload;
}

// ── SUBMIT ───────────────────────────────────────────────────────────────────
function initSubmit() {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateStep(5)) return;

    setStatus('Submitting your request…', 'pending');
    submitBtn.disabled = true;

    try {
      await submitRequest(buildPayload());
      shell.style.display = 'none';
      successEl.classList.add('visible');
    } catch (err) {
      setStatus(
        'Backend not connected yet — please call or email us directly for now.',
        'error'
      );
    } finally {
      submitBtn.disabled = false;
    }
  });
}

function setStatus(text, kind) {
  statusEl.textContent = text;
  statusEl.className   = `form-status-bar ${kind}`;
}

// ── NAV MODULE (re-init for standalone pages) ────────────────────────────────
function initNav() {
  const menuBtn  = document.querySelector('.menu-btn');
  const navlinks = document.querySelector('.navlinks');
  if (!menuBtn || !navlinks) return;
  menuBtn.addEventListener('click', () => navlinks.classList.toggle('is-open'));
  navlinks.querySelectorAll('a').forEach((a) =>
    a.addEventListener('click', () => navlinks.classList.remove('is-open'))
  );
}

// ── BOOT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (!form) return;
  initNav();
  initNavButtons();
  initLiveValidation();
  initConditionals();
  initSubmit();
});
