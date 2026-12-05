// pwa.js
// Dieses Modul verwaltet die PWA-Funktionalitäten.

import { $ } from './dom.js';

let deferredPrompt = null;
let pressFeedbackBound = false;

const PRESS_SELECTOR = [
  'button',
  '.btn',
  '.tab',
  '.ziel-select-btn-round',
  '.gegner-ziel-chip',
  '.charakter-chip',
  '.icon-picker-btn',
  '.angriffsmodus-label',
  '.angriffsmodus-track'
].join(', ');

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function tapHaptic() {
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate?.(12);
  } catch {
    /* iOS und manche Desktop-Browser unterstützen vibrate nicht. */
  }
}

function clearPressed(el) {
  el?.classList.remove('is-pressed');
}

/** Drück-Zustand + kurzes Haptic; auf iOS braucht :active einen Touch-Listener. */
export function initPressFeedback() {
  if (pressFeedbackBound) return;
  pressFeedbackBound = true;
  document.addEventListener('touchstart', () => {}, { passive: true });

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = e.target.closest?.(PRESS_SELECTOR);
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    el.classList.add('is-pressed');
    tapHaptic();
  }, { passive: true });

  const endPress = (e) => {
    const el = e.target?.closest?.(PRESS_SELECTOR);
    clearPressed(el);
    document.querySelectorAll('.is-pressed').forEach(clearPressed);
  };
  document.addEventListener('pointerup', endPress, { passive: true });
  document.addEventListener('pointercancel', endPress, { passive: true });
  document.addEventListener('lostpointercapture', endPress, { passive: true });
}

/**
 * Initialisiert die PWA-Funktionalitäten.
 */
export function initPWA() {
    initPressFeedback();
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        $('#installBtn').hidden = false;
    });

    $('#installBtn').addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        $('#installBtn').hidden = true;
    });

    if ('serviceWorker' in navigator) {
        const isLocalDev =
            location.hostname === 'localhost' ||
            location.hostname === '127.0.0.1' ||
            location.hostname === '[::1]';
        if (isLocalDev) {
            navigator.serviceWorker.getRegistrations().then((regs) => {
                regs.forEach((reg) => reg.unregister());
            });
            // eslint-disable-next-line no-console
            console.info('[MERS] Service Worker auf localhost deaktiviert — bei Bedarf einmal hart neu laden (Cache leeren).');
        } else {
            navigator.serviceWorker.register('sw.js', { scope: './' }).then((reg) => {
                reg.update().catch(() => {});
            }).catch(() => {});
            let reloaded = false;
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                if (reloaded) return;
                reloaded = true;
                window.location.reload();
            });
        }
    }
}
