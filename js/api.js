// js/api.js
// All network calls to the backend live here. UI code never calls fetch()
// directly — it calls these functions, so the request/response shape only
// has to be updated in one place when the backend contract changes.

import { CONFIG } from './config.js';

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

/**
 * Submit a staffing inquiry.
 * Expected payload: { name, organization, phone, email, event_date,
 *                      event_type, headcount, message }
 * See README.md for the full backend contract.
 */
export function submitInquiry(payload) {
  return request(CONFIG.ENDPOINTS.inquiries, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
