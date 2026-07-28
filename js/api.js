// js/api.js
// All network calls to the backend live here. UI code never calls fetch()
// directly — it calls these functions, so the request/response shape only
// has to be updated in one place when the backend contract changes.

import { CONFIG } from './config.js';

// ---------- JSON request helper ----------
async function request(path, options = {}) {
  const res = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.message || message;
    } catch (_) { /* response wasn't JSON — keep default message */ }
    throw new Error(message);
  }

  return res.status === 204 ? null : res.json();
}

// ---------- Multipart/form-data helper (file uploads) ----------
// Does NOT set Content-Type — the browser must set it with the boundary.
async function upload(path, formData) {
  const res = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    let message = `Upload failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.message || message;
    } catch (_) { /* non-JSON error body */ }
    throw new Error(message);
  }

  return res.status === 204 ? null : res.json();
}

// ============================================================
// PUBLIC API FUNCTIONS
// ============================================================

/**
 * Submit a full customer staffing request.
 * POST /api/customer-requests  — application/json
 *
 * Payload matches the customerRequestSchema on the backend:
 * {
 *   company_name*, contact_person*, job_title,
 *   phone_number*, whatsapp_number, email*,
 *   company_address, city,
 *   service_types*,           string[]  e.g. ["hospitality_staffing"]
 *   positions_requested*,     string[]  e.g. ["waiter_waitress","chef"]
 *   other_position_note,
 *   event_name, event_date, start_time, end_time,
 *   event_venue, number_of_guests, total_staff_required,
 *   staff_breakdown,          object    e.g. { waiter_waitress: 4, chef: 2 }
 *   requirements_description, special_instructions, additional_comments,
 *   preferred_payment_method, other_payment_note,
 *   confirmed_accurate_info*, understood_non_binding*,
 *   agreed_advance_payment*,  agreed_balance_payment*,
 *   agreed_terms_conditions*,
 * }
 */
export function submitRequest(payload) {
  return request(CONFIG.ENDPOINTS.customerRequests, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Submit a casual employee application.
 * POST /api/employee-applications  — multipart/form-data
 *
 * The backend (employeeApplications.route.ts) uses multer to handle file
 * uploads and parses all text fields from the same multipart request.
 * Array fields (available_days, skills) are sent as JSON strings and
 * parsed by the parseMultipartFields middleware on the backend.
 * Boolean fields (has_hospitality_experience, medically_fit_to_work,
 * certified_information_accurate) are sent as "true"/"false" strings.
 *
 * @param {object} fields  — the JSON payload (non-file fields)
 * @param {object} files   — { passport_photo?: File, cv_resume?: File,
 *                             national_id_passport?: File,
 *                             educational_certificate?: File,
 *                             experience_certificate?: File }
 */
export function submitApplication(fields, files) {
  const fd = new FormData();

  // Append every text/boolean/number field
  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined) continue;

    // Arrays are serialised to JSON string — the backend's parseMultipartFields
    // middleware will JSON.parse them back.
    if (Array.isArray(value)) {
      fd.append(key, JSON.stringify(value));
    } else {
      fd.append(key, String(value));
    }
  }

  // Append file fields (only if a file was actually selected)
  const FILE_FIELDS = [
    'passport_photo',
    'cv_resume',
    'national_id_passport',
    'educational_certificate',
    'experience_certificate',
  ];
  for (const fieldName of FILE_FIELDS) {
    const file = files[fieldName];
    if (file instanceof File) {
      fd.append(fieldName, file, file.name);
    }
  }

  return upload(CONFIG.ENDPOINTS.employeeApplications, fd);
}
