# Yalon — Frontend

Static, dependency-free frontend for Yalon Professional Staffing Solutions.
Plain HTML/CSS/JS (ES modules, no build step, no framework) — open
`index.html` directly in a browser, or serve the folder with any static
file server / your backend.

## Structure

```
yalon-website/
├── index.html            # page shell — markup only, no inline CSS/JS
├── css/
│   ├── variables.css      # design tokens (colors, fonts) — edit brand here
│   ├── base.css            # resets, typography, buttons, section shell
│   ├── header.css          # nav bar
│   ├── hero.css            # hero + duty-roster visual + role marquee
│   ├── sections.css        # services, events, why-choose, vision/mission, values
│   ├── contact.css         # contact CTA, inquiry form, footer
│   └── responsive.css      # all @media rules, loaded last
└── js/
    ├── config.js            # ← API_BASE_URL lives here, change this on deploy
    ├── api.js               # fetch wrapper — the only file that calls the backend
    ├── nav.js               # mobile menu toggle
    ├── marquee.js           # builds the scrolling role strip
    ├── contact-form.js       # wires the inquiry form to api.js
    └── main.js               # entry point, imports + initializes the above
```

Each CSS/JS file owns one section or concern, so a future change (e.g. new
service list, different form fields, swapping the marquee content) touches
one file instead of a single monolithic page.

## Connecting the backend

The only thing that needs to change when the backend is ready is
`js/config.js` → `API_BASE_URL`.

The inquiry form (`#inquiryForm`) currently `POST`s to:

```
POST {API_BASE_URL}/inquiries
Content-Type: application/json

{
  "name": "string, required",
  "organization": "string, optional",
  "phone": "string, required",
  "email": "string, optional",
  "event_date": "YYYY-MM-DD, optional",
  "event_type": "corporate | conference | government | diplomatic | ngo | wedding | private | vip | outdoor",
  "headcount": "string, free text, optional",
  "message": "string, optional"
}
```

Expected success response: `200/201` with a JSON body (any shape — the
frontend only checks `res.ok`). Expected failure response: non-2xx status,
optionally with `{ "message": "..." }` to surface a specific error.

Until the backend exists, submitting the form shows a graceful fallback
message pointing people to the phone/email on the page instead of a dead
error — see `js/contact-form.js`.

## Notes

- Fonts load from Google Fonts via `<link>` in `index.html` — swap to
  self-hosted files there if you want zero third-party requests.
- No build tooling required. If the project grows, this structure maps
  cleanly onto a bundler (Vite, esbuild) later without a rewrite.
