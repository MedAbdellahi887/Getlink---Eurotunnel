import { useEffect } from 'react';
import { sfx, unlock } from '../audio/sound';

const CLICKABLE = 'button, a[href], [role="button"], .opt, input[type="checkbox"]';
const SURFACE = '.card, .cat-card, .fx-glow';

/**
 * Effets d'interface globaux, posés une seule fois par délégation d'événements :
 * déverrouillage audio, sons de clic / survol, onde sur les boutons, halo et inclinaison des cartes.
 */
export function useInteractionFX() {
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)');

    const onDown = (e) => {
      unlock();
      const el = e.target.closest?.('.btn, .opt, .seg button, .nav a');
      if (!el || el.disabled || reduced?.matches) return;
      const r = el.getBoundingClientRect();
      const span = document.createElement('span');
      span.className = 'ripple';
      const size = Math.max(r.width, r.height) * 2;
      span.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      el.appendChild(span);
      span.addEventListener('animationend', () => span.remove());
    };
    const onClick = (e) => {
      const el = e.target.closest?.(CLICKABLE);
      if (!el || el.disabled || el.closest('.scene3d-host')) return;
      if (el.matches('input[type="checkbox"]')) sfx.toggle(el.checked);
      else if (!el.closest('[data-silent]')) sfx.click();
    };
    const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') unlock(); };

    let lastEl = null;
    const onOver = (e) => {
      if (!fine?.matches) return;
      const el = e.target.closest?.(CLICKABLE);
      if (el && el !== lastEl && !el.disabled) sfx.hover();
      lastEl = el;
    };

    // Halo qui suit le pointeur + inclinaison 3D légère sur les cartes (rAF pour rester fluide).
    let raf = 0, pending = null;
    const onMove = (e) => {
      if (!fine?.matches) return;
      pending = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const ev = pending;
        const card = ev.target.closest?.(SURFACE);
        if (!card) return;
        const r = card.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
        if (card.classList.contains('tilt') && !reduced?.matches) {
          card.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
          card.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
        }
      });
    };
    const onOut = (e) => {
      const card = e.target.closest?.('.tilt');
      if (card && !card.contains(e.relatedTarget)) { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); }
    };

    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
      cancelAnimationFrame(raf);
    };
  }, []);
}
