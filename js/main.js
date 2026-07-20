// js/main.js
import { initNav } from './nav.js';
import { initMarquee } from './marquee.js';
import { initContactForm } from './contact-form.js';

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initMarquee();
  initContactForm();
});
document.getElementById('year').textContent = new Date().getFullYear();