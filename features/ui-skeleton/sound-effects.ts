import type { Screen } from './state';

export type SoundEffect = { url: string; offset?: number; duration?: number; channel?: string };

export const soundEffects = {
  'key-turn': { url: '/assets/entrance/key-turn.wav' },
  'heavy-wood-door': { url: '/assets/entrance/heavy-wood-door.wav' },
  'drawer-open': { url: '/assets/evidence-room/drawer-open.wav' },
  'drawer-history-open': { url: '/assets/evidence-room/drawer-history-open.wav' },
  'drawer-close': { url: '/assets/evidence-room/drawer-close.wav' },
  'book-page-turn': { url: '/assets/evidence-room/book-page-turn.wav' },
  // Offsets are measured from the supplied recordings in seconds.
  'portal-open': { url: '/assets/effects/hall-door.m4a', offset: 0.58, duration: 1.27, channel: 'portal' },
  'portal-close': { url: '/assets/effects/hall-door.m4a', offset: 5.55, duration: 0.77, channel: 'portal' },
  gavel: { url: '/assets/effects/gavel.mp3', offset: 0.88, duration: 0.46 },
  footsteps: { url: '/assets/effects/footsteps.ogg', offset: 6.34, duration: 1.39 },
  'court-button': { url: '/assets/effects/court-button.wav', offset: 0.13, duration: 0.32 },
  objection: { url: '/assets/effects/objection.mp3', offset: 0.08, duration: 0.58 },
} as const satisfies Record<string, SoundEffect>;

export type SoundCue = keyof typeof soundEffects;

const hallDestinations: ReadonlySet<Screen> = new Set(['stance', 'court', 'investigation', 'evidence-room', 'verdict']);

export function soundForSceneChange(from: Screen, to: Screen): SoundCue | undefined {
  if (from === 'hub' && hallDestinations.has(to)) return 'portal-open';
  if (to === 'hub' && (hallDestinations.has(from) || from === 'deepening')) return 'portal-close';
  if (from === 'stance' && to === 'court') return 'gavel';
  if (from === 'court' && to === 'verdict') return 'book-page-turn';
}
