// js/config.js
// Single place to point the frontend at the backend. Nothing else in /js
// should hardcode a URL — import CONFIG instead.

export const CONFIG = {
  // Swap this for your deployed API origin (e.g. "https://api.yalonstaffing.com")
  // when the backend is ready. Left relative so it also works if the backend
  // ends up served from the same origin as this frontend.
  API_BASE_URL: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:8000/api'
    : '/api',

  ENDPOINTS: {
    inquiries: '/inquiries', // POST — see README.md for the expected payload/response
  },
};
