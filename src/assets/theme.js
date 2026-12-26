// Theme toggle (Seiji light / Kon dark). The first-paint theme is set by the inline script in <head>
// (see src/templates/layout.js); this module wires up the button and remembers the choice.

const KEY = 'npt-theme'; // shared by every tool on the domain
const root = document.documentElement;
// List pages have two switches (header, and the sticky action row on phones); only one is visible.
const buttons = document.querySelectorAll('.theme-toggle');

/** @param {string} theme */
function label(theme) {
  const text = theme === 'kon' ? 'Switch to light theme' : 'Switch to dark theme';
  for (const b of buttons) {
    b.setAttribute('aria-label', text);
    b.setAttribute('title', text);
  }
}

label(root.dataset.theme ?? 'seiji');

for (const b of buttons) {
  b.addEventListener('click', () => {
    const next = root.dataset.theme === 'kon' ? 'seiji' : 'kon';
    root.dataset.theme = next;
    label(next);
    try {
      localStorage.setItem(KEY, next);
    }
    catch { /* storage unavailable */ }
  });
}
