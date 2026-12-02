// Calendrier des événements. Source alignée sur backend/server/data/journey.json
// (embarquée ici pour fonctionner sans API).
export const TOTAL_SEC = 2100; // 35 minutes
export const DEMO_SEC = 80;

export const EVENTS = [
  { id: 'disturbance', order: 1, atSec: 300, demoAtSec: 10, icon: '〰️' },
  { id: 'tunnel', order: 2, atSec: 600, demoAtSec: 24, icon: '🚇' },
  { id: 'uk', order: 3, atSec: 1200, demoAtSec: 38, icon: '🇬🇧' },
  { id: 'france-return', order: 4, atSec: 1600, demoAtSec: 52, icon: '🇫🇷' },
  { id: 'family-break', order: 5, atSec: 1800, demoAtSec: 64, icon: '👨‍👩‍👧' },
];

// Étapes supplémentaires de la démonstration (accès à un quiz puis à un documentaire).
export const DEMO_STEPS = [
  { atSec: 71, to: '/quiz', closeFamily: true },
  { atSec: 77, to: '/discover' },
];
