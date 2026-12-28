import { normalizeScenario, normalizeWish } from './scoring.js';
import { createInitialState } from './sample-data.js';

const STORAGE_KEY = 'wish-list:v1';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function detectInitialLang() {
  try {
    if (typeof navigator !== 'undefined' && navigator.language) {
      return String(navigator.language).toLowerCase().startsWith('zh') ? 'zh' : 'en';
    }
  } catch {
    /* ignore */
  }
  return 'zh';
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
  const fallback = createInitialState(detectInitialLang());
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
      lang: data.lang === 'en' ? 'en' : 'zh',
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
        lang: state.lang === 'en' ? 'en' : 'zh',
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function resetSampleState(lang = 'zh') {
  return clone(createInitialState(lang));
}