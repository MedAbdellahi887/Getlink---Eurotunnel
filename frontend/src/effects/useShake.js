import { useEffect, useRef } from 'react';

/**
 * Détecteur de secousse.
 * - Téléphone et tablette : accéléromètre (devicemotion). Trois à-coups forts en moins de 0,8 s = une secousse.
 * - Ordinateur : la souris agitée de gauche à droite (4 changements de sens rapides en moins d'une seconde).
 * Chaque secousse émet l'événement global « msm:quake » (detail.strength entre 0 et 1), écouté par
 * la mise en page (tremblement de l'interface) et par les scènes 3D (caméra, poissons, vagues).
 */
export const QUAKE_EVENT = 'msm:quake';
const COOLDOWN = 1500; // ms entre deux secousses
const JOLT = 24; // variation d'accélération (m/s²) qui compte comme un à-coup
const JOLT_WINDOW = 800;
const MOUSE_WINDOW = 1000;
const MOUSE_TURNS = 4;
const MOUSE_MIN_SPAN = 30; // px parcourus entre deux demi-tours

export function quake(strength = 1) {
  window.dispatchEvent(new CustomEvent(QUAKE_EVENT, { detail: { strength: Math.max(0, Math.min(1, strength)) } }));
}

/** iOS 13+ exige une autorisation donnée lors d'un geste de l'utilisateur. */
export function motionNeedsPermission() {
  return typeof window !== 'undefined' && typeof window.DeviceMotionEvent?.requestPermission === 'function';
}

export async function requestMotionPermission() {
  if (!motionNeedsPermission()) return 'granted';
  try { return await window.DeviceMotionEvent.requestPermission(); } catch { return 'denied'; }
}

export function useShake(enabled) {
  const last = useRef(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const fire = (strength) => {
      const now = performance.now();
      if (now - last.current < COOLDOWN) return;
      last.current = now;
      quake(strength);
    };

    // Accéléromètre.
    let prev = null;
    const jolts = [];
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (!a || a.x == null) return;
      if (prev) {
        const d = Math.abs(a.x - prev.x) + Math.abs(a.y - prev.y) + Math.abs(a.z - prev.z);
        const now = performance.now();
        if (d > JOLT) {
          jolts.push({ t: now, d });
          while (jolts.length && now - jolts[0].t > JOLT_WINDOW) jolts.shift();
          if (jolts.length >= 3) {
            const peak = Math.max(...jolts.map((j) => j.d));
            jolts.length = 0;
            fire(Math.min(1, peak / 60));
          }
        }
      }
      prev = { x: a.x, y: a.y, z: a.z };
    };

    // Souris agitée (pointeur fin uniquement : pas de faux positifs au doigt).
    const fine = window.matchMedia?.('(pointer: fine)');
    let dir = 0, anchor = null;
    const turns = [];
    const onMove = (e) => {
      if (e.pointerType !== 'mouse' || !fine?.matches) return;
      if (anchor == null) { anchor = e.clientX; return; }
      const dx = e.clientX - anchor;
      if (Math.abs(dx) < MOUSE_MIN_SPAN) return;
      const d = Math.sign(dx);
      const now = performance.now();
      if (d !== dir) {
        turns.push(now);
        while (turns.length && now - turns[0] > MOUSE_WINDOW) turns.shift();
        if (turns.length >= MOUSE_TURNS) { turns.length = 0; fire(0.7); }
        dir = d;
      }
      anchor = e.clientX;
    };

    window.addEventListener('devicemotion', onMotion);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('devicemotion', onMotion);
      window.removeEventListener('pointermove', onMove);
    };
  }, [enabled]);
}
