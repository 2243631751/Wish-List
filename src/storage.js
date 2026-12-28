import {
  normalizeResources,
  normalizeWish,
  syncDuel,
  createDuel,
  createDecision,
  defaultReviewDate,
  todayIso,
  isIsoDate,
  DOOR_KINDS,
} from './decision.js';
import { createInitialState } from './sample-data.js';
import { DIVINATION_TERMS_VERSION, normalizeBirth } from './divination.js';

export const STORAGE_KEY = 'wish-list:v3';
export const LEGACY_V2_KEY = 'wish-list:v2';
export const LEGACY_V1_KEY = 'wish-list:v1';
const DAY_MS = 24 * 60 * 60 * 1000;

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

function validIso(value, fallback = null) {
  if (typeof value !== 'string') return fallback;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? new Date(time).toISOString() : fallback;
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
  const consentAt =
    Number.isFinite(new Date(raw.consentAt || '').getTime())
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
  const validCast = validIso(raw.castAt);
  return {
    ...base,
    birth: birth.value,
    castAt: birth.value.time ? validCast : validCast || new Date().toISOString(),
  };
}

function num(value, fallback = 0) {
  const n = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeDecision(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const wishId = String(raw.wishId || '').trim().slice(0, 64);
  const title = String(raw.title || '').trim().slice(0, 80);
  if (!wishId || !title) return null;
  const today = todayIso();
  const remainingRaw = raw.remaining || {};
  const givenUp = Array.isArray(raw.givenUp)
    ? raw.givenUp
        .filter((g) => g && g.id && g.title)
        .map((g) => ({
          id: String(g.id).slice(0, 64),
          title: String(g.title).trim().slice(0, 80),
          money: Math.max(0, num(g.money)),
          hours: Math.max(0, num(g.hours)),
          energy: Math.min(5, Math.max(1, Math.round(num(g.energy, 1)))),
        }))
        .slice(0, 100)
    : [];
  const bracketHistory = Array.isArray(raw.bracketHistory)
    ? raw.bracketHistory
        .filter((h) => h && h.winnerId)
        .map((h) => ({
          round: Math.max(0, Math.round(num(h.round))),
          championId: String(h.championId || ''),
          challengerId: String(h.challengerId || ''),
          winnerId: String(h.winnerId || ''),
          loserId: String(h.loserId || ''),
        }))
    : [];
  return {
    wishId,
    title,
    category: String(raw.category || 'experience'),
    money: Math.max(0, num(raw.money)),
    hours: Math.max(0, num(raw.hours)),
    energy: Math.min(5, Math.max(1, Math.round(num(raw.energy, 1)))),
    door: DOOR_KINDS.includes(raw.door) ? raw.door : 'easy',
    remaining: {
      money: num(remainingRaw.money),
      hours: num(remainingRaw.hours),
      energy: Math.round(num(remainingRaw.energy)),
    },
    reason: String(raw.reason || '').trim().slice(0, 240),
    killSignal: String(raw.killSignal || '').trim().slice(0, 200),
    probe: String(raw.probe || '').trim().slice(0, 120),
    mode: raw.mode === 'probe' ? 'probe' : 'commit',
    reviewDate: isIsoDate(raw.reviewDate) ? raw.reviewDate : defaultReviewDate(today),
    committedAt: validIso(raw.committedAt) || new Date().toISOString(),
    givenUp,
    bracketHistory,
    bracketPath: bracketHistory.length,
    archiveStatus: raw.archiveStatus === 'changed' ? 'changed' : raw.archiveStatus === 'reviewed' ? 'reviewed' : undefined,
    archivedAt: validIso(raw.archivedAt) || undefined,
  };
}

function migrateDecisionFromWish(raw, wishes, resources) {
  if (!raw || typeof raw !== 'object' || !raw.wishId) return null;
  const wish = wishes.find((w) => w.id === String(raw.wishId));
  if (!wish) return null;
  const committedAt = validIso(raw.lockedAt || raw.committedAt) || new Date().toISOString();
  return createDecision({
    wish,
    resources,
    reason: String(raw.reason || '').trim().slice(0, 240),
    killSignal: '',
    probe: '',
    mode: 'commit',
    reviewDate: defaultReviewDate(todayIso(), 30),
    committedAt,
    bracketHistory: [],
    givenUp: wishes.filter((w) => w.id !== wish.id && !w.deferred),
  });
}

function finalize(raw, options = {}) {
  const lang = raw.lang === 'en' ? 'en' : 'zh';
  const resources = normalizeResources(raw.resources);
  const wishes = (Array.isArray(raw.wishes) ? raw.wishes : []).map((w, i) => normalizeWish(w, i));
  const decision = normalizeDecision(raw.decision);
  const history = (Array.isArray(raw.decisionHistory) ? raw.decisionHistory : [])
    .map(normalizeDecision)
    .filter(Boolean)
    .slice(0, 30);
  const duel = syncDuel(raw.duel, wishes, resources);
  return {
    resources,
    wishes,
    duel,
    decision,
    decisionHistory: history,
    divination: normalizeDivination(raw.divination),
    lang,
    persisted: options.persisted !== false,
  };
}

function migrateLegacyV1(data, lang) {
  const resources = normalizeResources({
    budget: data.scenario?.budget ?? 8000,
    reserve: 0,
    hours: 40,
    energy: 5,
  });
  const wishes = (Array.isArray(data.wishes) ? data.wishes : []).map((w, i) =>
    normalizeWish(
      {
        ...w,
        id: w.id || `wish-${i + 1}`,
        money: w.money ?? w.price ?? 0,
        hours: w.hours ?? 4,
        energy: w.energy ?? 3,
        door: w.door || 'easy',
        probe: w.probe || '',
      },
      i,
    ),
  );
  const decision = migrateDecisionFromWish(data.decision, wishes, resources);
  return finalize(
    {
      resources,
      wishes,
      duel: createDuel(wishes.filter((w) => !w.deferred).map((w) => w.id)),
      decision,
      decisionHistory: [],
      divination: emptyDivination(),
      lang: data.lang === 'en' ? 'en' : lang,
    },
    { persisted: true },
  );
}

function migrateV2(data) {
  const src = data.resources || {};
  const resources = normalizeResources({
    budget: src.budget,
    reserve: 0,
    hours: src.hours,
    energy: Math.min(5, Math.max(1, Math.round(num(src.energy, 10) / 2))),
  });
  const wishes = (Array.isArray(data.wishes) ? data.wishes : []).map((w, i) =>
    normalizeWish(
      {
        ...w,
        id: w.id || `wish-${i + 1}`,
        door: w.door || 'easy',
        probe: w.probe || '',
      },
      i,
    ),
  );
  const decision = migrateDecisionFromWish(data.decision, wishes, resources);
  return finalize(
    {
      resources,
      wishes,
      duel: createDuel(wishes.filter((w) => !w.deferred && w.money <= Math.max(0, resources.budget - resources.reserve)).map((w) => w.id)),
      decision,
      decisionHistory: [],
      divination: data.divination,
      lang: data.lang === 'en' ? 'en' : 'zh',
    },
    { persisted: true },
  );
}

export function loadState() {
  const initialLang = detectInitialLang();
  const fallback = createInitialState(initialLang);
  try {
    if (typeof localStorage === 'undefined') return { ...fallback, persisted: false };

    const rawV3 = localStorage.getItem(STORAGE_KEY);
    if (rawV3) {
      const data = JSON.parse(rawV3);
      if (!data || data.version !== 3 || !Array.isArray(data.wishes)) {
        return { ...fallback, persisted: true };
      }
      return finalize(data, { persisted: true });
    }

    const rawV2 = localStorage.getItem(LEGACY_V2_KEY);
    if (rawV2) {
      const legacy = JSON.parse(rawV2);
      if (legacy && legacy.version === 2 && Array.isArray(legacy.wishes)) {
        return migrateV2(legacy);
      }
    }

    const rawV1 = localStorage.getItem(LEGACY_V1_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1);
      if (legacy && legacy.version === 1 && Array.isArray(legacy.wishes)) {
        return migrateLegacyV1(legacy, initialLang);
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
    const clean = finalize(state, { persisted: true });
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 3,
        resources: clean.resources,
        wishes: clean.wishes,
        duel: clean.duel,
        decision: clean.decision,
        decisionHistory: clean.decisionHistory,
        divination: clean.divination,
        lang: clean.lang,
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