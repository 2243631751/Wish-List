import { normalizeScenario, normalizeWish } from './scoring.js';
import { createInitialState } from './sample-data.js';

const STORAGE_KEY = 'wish-list:v1';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeDecision(raw, wishes) {
  if (!raw || typeof raw !== 'object' || !raw.wishId) return null;
  if (!wishes.some((w) => w.id === raw.wishId)) return null;
  return {
    wishId: String(raw.wishId),
    title: String(raw.title || ''),
    score: Number(raw.score) || 0,
    lockedAt: raw.lockedAt || new Date().toISOString(),
  };
}

export function loadState() {
  const fallback = createInitialState();
  try {
    if (typeof localStorage === 'undefined') return { ...fallback, persisted: false };
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...fallback, persisted: true };
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !Array.isArray(data.wishes)) {
      return { ...fallback, persisted: true };
    }
    const wishes = data.wishes.map((w) => normalizeWish(w));
    return {
      scenario: normalizeScenario(data.scenario),
      wishes,
      decision: normalizeDecision(data.decision, wishes),
      persisted: true,
    };
  } catch {
    return { ...fallback, persisted: false };
  }
}

export function saveState(state) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        scenario: state.scenario,
        wishes: state.wishes,
        decision: state.decision || null,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function resetSampleState() {
  return clone(createInitialState());
}
