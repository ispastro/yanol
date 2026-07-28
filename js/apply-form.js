// js/apply-form.js
// Multi-step form logic for apply.html (casual employee application).
// Handles: step navigation, sidebar state, validation, conditional fields,
// drag-and-drop file upload zones, and two-phase submission:
//   Phase 1 → POST JSON to /applications  (gets back an application id)
//   Phase 2 → POST each file to /documents (linked via application_id)

import { submitApplication } from './api.js';

// ── Document types that map to form input names ──────────────────────────────
const DOCUMENT_INPUTS = [
  { inputName: 'passport_photo',        docType: 'passport_photo',        required: true  },
  { inputName: 'cv_resume',             docType: 'cv_resume',             required: true  },
  { inputName: 'national_id_passport',  docType: 'national_id_passport',  required: false },
  { inputName: 'educational_certificate', docType: 'educational_certificate', required: false },
  { inputName: 'experience_certificate',  docType: 'experience_certificate',  required: false },
];

// ── DOM refs ─────────────────────────────────────────────────────────────────
const form      = document.getElementById('applyForm');
const shell     = document.getElementById('applyShell');
const successEl = document.getElementById('applySuccess');
const statusEl  = document.getElementById('applyStatus');
const submitBtn = document.getElementById('applySubmitBtn');
const stepEls   = Array.from(document.querySelectorAll('#applyForm .form-step'));
const navItems  = Array.from(document.querySelectorAll('#applyStepNav li'));

let currentStep = 0;

// ── STEP NAVIGATION ──────────────────────────────────────────────────────────
function initNavButtons() {
  document.querySelectorAll('#applyForm .btn-next[data-next]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = parseInt(btn.dataset.next, 10);
      if (validateStep(currentStep)) goToStep(next);
    });
  });

  document.querySelectorAll('#applyForm .btn-back[data-prev]').forEach((btn) => {
    btn.addEventListener('click', () => goToStep(parseInt(btn.dataset.prev, 10)));
  });

  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      const target = parseInt(item.dataset.step, 10);
      if (target <= currentStep) goToStep(target);
    });
  });
}

function goToStep(index) {
  stepEls[currentStep].classList.remove('is-active');
  navItems[currentStep].classList.remove('active');
  navItems[currentStep].classList.add('done');

  currentStep = index;
  stepEls[currentStep].classList.add('is-active');
  navItems[currentStep].classList.add('active');
  navItems[currentStep].classList.remove('done');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── VALIDATION ───────────────────────────────────────────────────────────────
function validateStep(step) {
  let ok = true;

  if (step === 0) {
    ok = requireField('full_name',     'err_full_name')     && ok;
    ok = requireField('date_of_birth', 'err_date_of_birth') && ok;
    ok = requireField('phone_number',  'err_phone_number')  && ok;
    ok = requireEmail('email',         'err_email')         && ok;
  }

  if (step === 1) {
    ok = requireField('emergency_contact_name',  'err_emergency_contact_name')  && ok;
    ok = requireField('emergency_contact_phone', 'err_emergency_contact_phone') && ok;
  }

  if (step === 2) {
    ok = requireSelect('position_applied', 'err_position_applied') && ok;
  }

  if (step === 4) {
    ok = requireChecks('available_days', 'err_available_days') && ok;
  }

  if (step === 5) {
    ok = requireMedical() && ok;
    ok = requireDeclaration() && ok;
  }

  if (step === 6) {
    ok = requireRequiredDocs() && ok;
  }

  return ok;
}

function requireField(id, errId) {
  const el  = document.getElementById(id);
  const err = document.getElementById(errId);
  if (!el || !el.value.trim()) {
    if (el) el.classList.add('error');
    if (err) err.classList.add('visible');
    return false;
  }
  el.classList.remove('error');
  if (err) err.classList.remove('visible');
  return true;
}

function requireEmail(id, errId) {
  const el  = document.getElementById(id);
  const err = document.getElementById(errId);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el?.value.trim() || '');
  if (!valid) {
    el?.classList.add('error');
    if (err) err.classList.add('visible');
    return false;
  }
  el?.classList.remove('error');
  if (err) err.classList.remove('visible');
  return true;
}

function requireSelect(id, errId) {
  const el  = document.getElementById(id);
  const err = document.getElementById(errId);
  if (!el || !el.value) {
    if (err) err.classList.add('visible');
    return false;
  }
  if (err) err.classList.remove('visible');
  return true;
}

function requireChecks(name, errId) {
  const checked = document.querySelectorAll(`input[name="${name}"]:checked`);
  const err     = document.getElementById(errId);
  if (!checked.length) {
    if (err) err.classList.add('visible');
    return false;
  }
  if (err) err.classList.remove('visible');
  return true;
}

function requireMedical() {
  const fitNo  = document.getElementById('fit_no');
  const expEl  = document.getElementById('medical_explanation');
  const err    = document.getElementById('err_medical_explanation');
  if (fitNo?.checked && !expEl?.value.trim()) {
    expEl?.classList.add('error');
    if (err) err.classList.add('visible');
    return false;
  }
  expEl?.classList.remove('error');
  if (err) err.classList.remove('visible');
  return true;
}

function requireDeclaration() {
  const cb  = document.getElementById('certified_information_accurate');
  const err = document.getElementById('err_declaration');
  if (!cb?.checked) {
    if (err) err.classList.add('visible');
    return false;
  }
  if (err) err.classList.remove('visible');
  return true;
}

function requireRequiredDocs() {
  // Check that required document inputs have a file selected
  let ok = true;
  DOCUMENT_INPUTS.filter((d) => d.required).forEach((d) => {
    const input  = document.getElementById(`file_${d.inputName}`);
    const status = document.getElementById(`status_${d.inputName}`);
    if (!input?.files?.length) {
      if (status) {
        status.textContent = 'This document is required.';
        status.className   = 'doc-upload-status error';
        status.style.color = 'var(--red)';
      }
      ok = false;
    }
  });
  return ok;
}

// Clear error state on input
function initLiveValidation() {
  form.querySelectorAll('input, select, textarea').forEach((el) => {
    el.addEventListener('input', () => {
      el.classList.remove('error');
      const errEl = document.getElementById(`err_${el.name || el.id}`);
      if (errEl) errEl.classList.remove('visible');
    });
    el.addEventListener('change', () => {
      el.classList.remove('error');
    });
  });
}

// ── CONDITIONAL FIELDS ───────────────────────────────────────────────────────
function initConditionals() {
  // "Other" position text input
  const positionSelect      = document.getElementById('position_applied');
  const otherPositionWrap   = document.getElementById('apply_other_position_wrap');
  positionSelect?.addEventListener('change', () => {
    if (otherPositionWrap) {
      otherPositionWrap.style.display = positionSelect.value === 'other' ? '' : 'none';
    }
  });

  // Work experience fields
  const expYes         = document.getElementById('exp_yes');
  const expNo          = document.getElementById('exp_no');
  const experienceFields = document.getElementById('experience_fields');
  [expYes, expNo].forEach((radio) => {
    radio?.addEventListener('change', () => {
      if (experienceFields) {
        experienceFields.style.display = expYes?.checked ? '' : 'none';
      }
    });
  });

  // Medical explanation
  const fitYes              = document.getElementById('fit_yes');
  const fitNo               = document.getElementById('fit_no');
  const medicalExplanation  = document.getElementById('medical_explanation_wrap');
  [fitYes, fitNo].forEach((radio) => {
    radio?.addEventListener('change', () => {
      if (medicalExplanation) {
        medicalExplanation.style.display = fitNo?.checked ? '' : 'none';
      }
    });
  });
}

// ── FILE UPLOAD ZONES ─────────────────────────────────────────────────────────
// Wires drag-over visual feedback and filename display for each upload zone.
function initUploadZones() {
  DOCUMENT_INPUTS.forEach(({ inputName }) => {
    const zone   = document.getElementById(`zone_${inputName}`);
    const input  = document.getElementById(`file_${inputName}`);
    const status = document.getElementById(`status_${inputName}`);
    if (!zone || !input) return;

    // Drag-and-drop visual
    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (e.dataTransfer.files.length) {
        // Transfer dropped files to the real input
        const dt = new DataTransfer();
        dt.items.add(e.dataTransfer.files[0]);
        input.files = dt.files;
        showFileName(input, status);
      }
    });

    // Regular file picker
    input.addEventListener('change', () => showFileName(input, status));
  });
}

function showFileName(input, statusEl) {
  if (!statusEl) return;
  if (input.files?.length) {
    const name = input.files[0].name;
    statusEl.textContent = name;
    statusEl.className   = 'doc-upload-status uploaded';
    statusEl.style.color = '';
  } else {
    statusEl.textContent = '';
    statusEl.className   = 'doc-upload-status';
  }
}

// ── PAYLOAD BUILDER ──────────────────────────────────────────────────────────
function buildPayload() {
  const fd = new FormData(form);

  const availableDays = Array.from(
    document.querySelectorAll('input[name="available_days"]:checked')
  ).map((cb) => cb.value);

  const skills = Array.from(
    document.querySelectorAll('input[name="skills"]:checked')
  ).map((cb) => cb.value);

  const hasExp  = document.getElementById('exp_yes')?.checked ?? false;
  const isFit   = document.getElementById('fit_yes')?.checked ?? true;

  return {
    // Section 1 — Personal
    full_name:            fd.get('full_name')?.trim()            || null,
    gender:               fd.get('gender')                       || null,
    date_of_birth:        fd.get('date_of_birth')                || null,
    nationality:          fd.get('nationality')?.trim()          || null,
    phone_number:         fd.get('phone_number')?.trim()         || null,
    whatsapp_number:      fd.get('whatsapp_number')?.trim()      || null,
    email:                fd.get('email')?.trim()                || null,
    residential_address:  fd.get('residential_address')?.trim()  || null,
    city:                 fd.get('city')?.trim()                 || null,

    // Section 2 — Emergency contact
    emergency_contact_name:         fd.get('emergency_contact_name')?.trim()         || null,
    emergency_contact_relationship: fd.get('emergency_contact_relationship')?.trim() || null,
    emergency_contact_phone:        fd.get('emergency_contact_phone')?.trim()        || null,

    // Section 3 — Position & Education
    position_applied:          fd.get('position_applied')               || null,
    other_position_note:       fd.get('other_position_note')?.trim()    || null,
    highest_education_level:   fd.get('highest_education_level')        || null,
    school_or_college:         fd.get('school_or_college')?.trim()      || null,
    qualification:             fd.get('qualification')?.trim()          || null,

    // Section 4 — Work experience
    has_hospitality_experience: hasExp,
    previous_company:  hasExp ? (fd.get('previous_company')?.trim()  || null) : null,
    previous_position: hasExp ? (fd.get('previous_position')?.trim() || null) : null,
    years_of_experience: hasExp
      ? (parseFloat(fd.get('years_of_experience')) || null)
      : null,

    // Section 5 — Availability & skills
    available_days:   availableDays,
    preferred_shift:  fd.get('preferred_shift') || null,
    skills,
    other_skill_note: fd.get('other_skill_note')?.trim() || null,

    // Section 6 — Medical & declaration
    medically_fit_to_work: isFit,
    medical_explanation:   isFit ? null : (fd.get('medical_explanation')?.trim() || null),
    certified_information_accurate: document.getElementById('certified_information_accurate')?.checked ?? false,
    applicant_signature_name: fd.get('applicant_signature_name')?.trim() || null,
    declaration_date:         fd.get('declaration_date')                 || null,
  };
}

// ── SUBMIT: one multipart/form-data request (fields + files together) ────────
async function handleSubmit(e) {
  e.preventDefault();
  if (!validateStep(6)) return;

  setStatus('Submitting your application…', 'pending');
  submitBtn.disabled = true;

  try {
    // Collect all file inputs into a plain object
    const files = {};
    DOCUMENT_INPUTS.forEach(({ inputName }) => {
      const input = document.getElementById(`file_${inputName}`);
      if (input?.files?.length) {
        files[inputName] = input.files[0];
      }
    });

    // Submit fields + files in one multipart request
    await submitApplication(buildPayload(), files);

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
}

function setStatus(text, kind) {
  statusEl.textContent = text;
  statusEl.className   = `form-status-bar ${kind}`;
}

// ── NAV MODULE ───────────────────────────────────────────────────────────────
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
  initUploadZones();
  form.addEventListener('submit', handleSubmit);
});
