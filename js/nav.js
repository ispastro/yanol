// js/nav.js
export function initNav() {
  const menuBtn = document.querySelector('.menu-btn');
  const navlinks = document.querySelector('.navlinks');
  if (!menuBtn || !navlinks) return;

  menuBtn.addEventListener('click', () => {
    navlinks.classList.toggle('is-open');
  });

  // Close the mobile menu after choosing a link
  navlinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => navlinks.classList.remove('is-open'));
  });
}
