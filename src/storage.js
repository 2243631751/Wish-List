import { normalizeResources, normalizeWish } from './ledger.js';
import { createInitialState } from './sample-data.js';
import { DIVINATION_TERMS_VERSION, normalizeBirth } from './divination.js';

const STORAGE_KEY = 'wish-list:v2';
const LEGACY_KEY = 'wish-list:v1';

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
    reason: String(raw.reason || '').trim().slice(0, 160),
    lockedAt: raw.lockedAt || new Date().toISOString(),
  };
}

function normalizeCompare(rawCompare, wishes, useDefault = true) {
  const valid = new Set(wishes.map((w) => w.id));
  if (!Array.isArray(rawCompare)) {
    return useDefault ? wishes.slice(0, 2).map((w) => w.id) : [];
  }
  const list = [];
  for (const id of rawCompare) {
    const value = String(id || '');
    if (valid.has(value) && !list.includes(value)) list.push(value);
    if (list.length === 2) break;
  }
  return list;
}

export function emptyDivination() {
  return {
    enabled: false,
    consentVersion: null,
    consentAt: null,
    birth: null,
    castAt: null,
  };
}

function normalizeDivination(raw) {
  if (!raw || typeof raw !== 'object' || raw.enabled !== true) return emptyDivination();
  if (raw.consentVersion !== DIVINATION_TERMS_VERSION) return emptyDivination();
  const consentAt = Number.isFinite(new Date(raw.consentAt || '').getTime())
    ? new Date(raw.consentAt).toISOString()
    : new Date().toISOString();
  const base = {
    enabled: true,
    consentVersion: DIVINATION_TERMS_VERSION,
    consentAt,
    birth: null,
    castAt: null,
  };
  const birth = normalizeBirth(raw.birth);
  if (!birth.ok) return base;
  const castAt =
    raw.castAt && Number.isFinite(new Date(raw.castAt).getTime())
      ? new Date(raw.castAt).toISOString()
      : new Date().toISOString();
  return {
    ...base,
    birth: birth.value,
    castAt: birth.value.time ? raw.castAt && Number.isFinite(new Date(raw.castAt).getTime()) ? castAt : null : castAt,
  };
}

function migrateLegacy(data, lang) {
  const wishes = (Array.isArray(data.wishes) ? data.wishes : []).map((w) =>
    normalizeWish({
      ...w,
      money: w.money ?? w.price,
      hours: w.hours ?? 4,
      energy: w.energy ?? 3,
      need: w.need ?? '',
    }),
  );
  return {
    resources: normalizeResources({
      budget: data.scenario?.budget,
      hours: 40,
      energy: 10,
    }),
    wishes,
    compare: wishes.slice(0, 2).map((w) => w.id),
    decision: normalizeDecision(data.decision, wishes),
    divination: emptyDivination(),
    lang: data.lang === 'en' ? 'en' : lang,
  };
}

export function loadState() {
  const initialLang = detectInitialLang();
  const fallback = createInitialState(initialLang);
  try {
    if (typeof localStorage === 'undefined') return { ...fallback, persisted: false };

    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const data = JSON.parse(rawV2);
      if (!data || data.version !== 2 || !Array.isArray(data.wishes)) {
        return { ...fallback, persisted: true };
      }
      const wishes = data.wishes.map((w) => normalizeWish(w));
      return {
        resources: normalizeResources(data.resources),
        wishes,
        compare: normalizeCompare(data.compare, wishes, true),
        decision: normalizeDecision(data.decision, wishes),
        divination: normalizeDivination(data.divination),
        lang: data.lang === 'en' ? 'en' : 'zh',
        persisted: true,
      };
    }

    const rawV1 = localStorage.getItem(LEGACY_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1);
      if (legacy && legacy.version === 1 && Array.isArray(legacy.wishes)) {
        return {
          ...migrateLegacy(legacy, initialLang),
          persisted: true,
        };
      }
    }

    return { ...fallback, persisted: true };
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
        version: 2,
        resources: normalizeResources(state.resources),
        wishes: state.wishes,
        compare: Array.isArray(state.compare) ? state.compare.slice(0, 2) : [],
        decision: state.decision || null,
        divination: normalizeDivination(state.divination),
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