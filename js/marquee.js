// js/marquee.js
const ROLES = [
  'Waiters', 'Chefs', 'Bartenders', 'Stewards',
  'Event Supervisors', 'Coffee Attendants', 'Cashiers', 'Banquet Teams',
];

export function initMarquee() {
  const track = document.getElementById('stripTrack');
  if (!track) return;

  const group = ROLES.map((r) => `<span class="strip-item">${r}<span class="dot"></span></span>`).join('');
  // Duplicated once for a seamless CSS-driven loop (see .strip-track animation)
  track.innerHTML = group + group;
}
