import { writable } from 'svelte/store';

const STORAGE_KEY = 'monster-wash-settings';

const clampVolume = (value, fallback) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback;

function persist(next) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // A full or blocked store must not break a setting change.
  }
  return next;
}

// One corrupt or blocked read must never stop the app from booting.
function readStored() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : null;
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

function createSettings() {
  const stored = readStored();
  const age = Number(stored?.ageLevel);

  const { subscribe, set, update } = writable({
    soundEnabled: stored?.soundEnabled !== false,
    soundVolume: clampVolume(stored?.soundVolume, 0.8),
    musicVolume: clampVolume(stored?.musicVolume, 0.2),
    sfxVolume: clampVolume(stored?.sfxVolume, 0.8),
    ageLevel: Number.isFinite(age) ? Math.min(5, Math.max(2, Math.round(age))) : 3,
    firstVisit: stored?.firstVisit !== false,
    quizMode: stored?.quizMode === 'listen' || stored?.quizMode === 'read' ? stored.quizMode : null
  });

  return {
    subscribe,
    toggleSound: () => update(s => {
      const soundEnabled = !s.soundEnabled;
      return persist({
        ...s,
        soundEnabled,
        soundVolume: soundEnabled && s.soundVolume <= 0 ? 0.8 : s.soundVolume
      });
    }),
    setSoundVolume: (value) => update(s => {
      const soundVolume = clampVolume(Number(value), s.soundVolume);
      return persist({ ...s, soundVolume, soundEnabled: soundVolume > 0 });
    }),
    // Volumes are 0..1. Moving either slider above zero also lifts the master
    // mute, so a parent who silenced the app can bring sound back from here.
    setMusicVolume: (value) => update(s => {
      const musicVolume = clampVolume(Number(value), s.musicVolume);
      const next = { ...s, musicVolume };
      next.soundEnabled = musicVolume > 0 || next.sfxVolume > 0;
      if (next.soundEnabled && next.soundVolume <= 0) next.soundVolume = 0.8;
      return persist(next);
    }),
    setSfxVolume: (value) => update(s => {
      const sfxVolume = clampVolume(Number(value), s.sfxVolume);
      const next = { ...s, sfxVolume };
      next.soundEnabled = next.musicVolume > 0 || sfxVolume > 0;
      if (next.soundEnabled && next.soundVolume <= 0) next.soundVolume = 0.8;
      return persist(next);
    }),
    setAge: (level) => update(s => persist({ ...s, ageLevel: level })),
    setQuizMode: (mode) => update(s => persist({
      ...s,
      quizMode: mode === 'listen' || mode === 'read' ? mode : null
    })),
    markVisited: () => update(s => persist({ ...s, firstVisit: false }))
  };
}

export const settings = createSettings();
