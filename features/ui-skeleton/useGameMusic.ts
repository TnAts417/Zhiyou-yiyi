import { useEffect, useRef, useState } from 'react';
import { mountGameMusic } from './game-music';

type MusicPreferences = { volume: number; muted: boolean };
const defaultPreferences: MusicPreferences = { volume: 0.35, muted: false };
const storageKey = 'zhiyou-bgm-preferences';

function readPreferences(): MusicPreferences {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (stored && Number.isFinite(stored.volume) && typeof stored.muted === 'boolean') {
      return { volume: Math.max(0, Math.min(1, stored.volume)), muted: stored.muted };
    }
  } catch { /* Music controls still work if storage is unavailable. */ }
  return defaultPreferences;
}

function applyPreferences(audio: HTMLAudioElement, preferences: MusicPreferences) {
  audio.volume = preferences.volume;
  audio.muted = preferences.muted;
}

export function useGameMusic() {
  const player = useRef<HTMLAudioElement>(null);
  const music = useRef<ReturnType<typeof mountGameMusic> | null>(null);
  const preferencesRef = useRef(defaultPreferences);
  const [preferences, setPreferences] = useState(defaultPreferences);

  useEffect(() => {
    const audio = player.current;
    if (!audio) return;
    const stored = readPreferences();
    preferencesRef.current = stored;
    setPreferences(stored);
    applyPreferences(audio, stored);
    const playback = mountGameMusic(audio, window);
    music.current = playback;
    return () => {
      music.current = null;
      playback.dispose();
    };
  }, []);

  function updatePreferences(next: MusicPreferences) {
    preferencesRef.current = next;
    setPreferences(next);
    if (player.current) applyPreferences(player.current, next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { /* Keep the preference for the current visit. */ }
  }

  function toggleMusic() {
    const next = { ...preferencesRef.current, muted: !preferencesRef.current.muted };
    updatePreferences(next);
    if (!next.muted) music.current?.unlockAudio();
  }

  function setMusicVolume(volume: number) {
    updatePreferences({ ...preferencesRef.current, volume });
  }

  return { player, preferences, toggleMusic, setMusicVolume };
}
