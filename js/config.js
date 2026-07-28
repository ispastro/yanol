// js/config.js
// Single place to point the frontend at the backend. Nothing else in /js
// should hardcode a URL — import CONFIG instead.

export const CONFIG = {
  // Development: backend runs on port 3000 (npm run dev in yalon-backend).
  // Production: swap to your deployed backend origin, e.g. "https://api.yalonstaffing.com"
  API_BASE_URL: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : 'https://yalon.onrender.com', // live backend

  ENDPOINTS: {
    // POST multipart/form-data — employee application + file uploads in one request
    employeeApplications: '/api/employee-applications',
    // POST application/json — customer staffing request
    customerRequests:     '/api/customer-requests',
  },
};
