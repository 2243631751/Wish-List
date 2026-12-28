import { applyI18n, t as legacyT } from './i18n.js';
import { categoryList, categoryCopy, displayWishTitle, displayWishProbe, displayFrozenTitle } from './copy.js';
import {
  DOOR_KINDS,
  normalizeResources,
  normalizeWish,
  analyzePool,
  spendable,
  wishFits,
  overDetail,
  remainingAfter,
  wishCostPerHour,
  dominatedBy,
  savingsBetween,
  fitsAlong,
  pairInsight,
  createDuel,
  syncDuel,
  feasibleIdsFor,
  duelProgress,
  duelNext,
  applyDuelChoice,
  todayIso,
  defaultReviewDate,
  reviewStatus,
  validateContractInput,
  createDecision,
  archiveDecision,
} from './decision.js';
import { createDefaultWishDraft } from './sample-data.js';
import { loadState, saveState, resetSampleState, emptyDivination } from './storage.js';
import { renderContractPoster, buildContractText, downloadCanvas, contractFileName } from './poster.js';
import { fmtMoney, fmtDate } from './format.js';
import { translateV3, applyV3I18n } from './v3-i18n.js';
import {
  computeReading,
  normalizeBirth,
  todayBeijingIso,
  DIVINATION_TERMS_VERSION,
  TRIGRAMS,
  ELEMENT_KEYS,
  ELEMENTS_ZH,
  ELEMENTS_EN,
  STEMS,
  STEMS_EN,
  BRANCHES,
  BRANCHES_EN,
  ANIMALS_ZH,
  ANIMALS_EN,
} from './divination.js';

/* -------------------------------------------------------------------------- */
/* State + DOM                                                                 */
/* -------------------------------------------------------------------------- */

let state = loadState();
const ui = {
  editingWishId: null,
  wishErrorKey: null,
  contractDraft: null,
  contractErrorKey: null,
  coinSide: null,
  termsExisting: false,
  birthErrorKey: null,
  confirmResolve: null,
  storageWarned: false,
};

const $ = (id) => document.getElementById(id);
const els = {
  resBudget: $('resBudget'),
  resReserve: $('resReserve'),
  resHours: $('resHours'),
  resEnergy: $('resEnergy'),
  poolSpendable: $('poolSpendable'),
  poolDemand: $('poolDemand'),
  poolGap: $('poolGap'),
  poolEnergyNote: $('poolEnergyNote'),
  heroCandidates: $('heroCandidates'),
  heroFeasible: $('heroFeasible'),
  heroDuels: $('heroDuels'),
  heroChampion: $('heroChampion'),
  stageRail: $('stageRail'),
  duel: $('duel'),
  contract: $('contract'),
  duelProgress: $('duelProgress'),
  duelBody: $('duelBody'),
  restartDuelBtn: $('restartDuelBtn'),
  contractBody: $('contractBody'),
  wishGrid: $('wishGrid'),
  wishCount: $('wishCount'),
  wishDialog: $('wishDialog'),
  wishForm: $('wishForm'),
  wishDialogTitle: $('wishDialogTitle'),
  wishTitle: $('wishTitle'),
  wishCategory: $('wishCategory'),
  wishMoney: $('wishMoney'),
  wishHours: $('wishHours'),
  wishEnergy: $('wishEnergy'),
  wishDoor: $('wishDoor'),
  wishProbe: $('wishProbe'),
  wishError: $('wishError'),
  wishSubmitBtn: $('wishSubmitBtn'),
  contractDialog: $('contractDialog'),
  contractForm: $('contractForm'),
  contractDialogBody: $('contractDialogBody'),
  contractError: $('contractError'),
  coinDialog: $('coinDialog'),
  coinBody: $('coinBody'),
  certDialog: $('certDialog'),
  certCanvas: $('certCanvas'),
  copyDialog: $('copyDialog'),
  copyText: $('copyText'),
  confirmDialog: $('confirmDialog'),
  confirmTitle: $('confirmTitle'),
  confirmBody: $('confirmBody'),
  confirmOkBtn: $('confirmOkBtn'),
  toastStack: $('toastStack'),
  // oracle (legacy markup keeps its original ids)
  oracleMount: $('oracleMount'),
  termsDialog: $('divinationTermsDialog'),
  consentCheck: $('divinationConsentCheck'),
  agreeBtn: $('divinationAgreeBtn'),
  termsDeclineBtn: $('divinationTermsDeclineBtn'),
  birthDialog: $('divinationBirthDialog'),
  birthForm: $('divinationBirthForm'),
  birthDate: $('divinationBirthDate'),
  birthTime: $('divinationBirthTime'),
  birthError: $('divinationBirthError'),
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function lang() {
  return state.lang === 'en' ? 'en' : 'zh';
}

function tr(key, vars) {
  return translateV3(lang(), key, vars);
}

function legacy(key, vars) {
  return legacyT(lang(), key, vars);
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clampInt(value, min, max) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function fmtNum(value) {
  const n = Number(value) || 0;
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

function wishTitle(wish) {
  return displayWishTitle(wish, lang());
}

function wishProbe(wish) {
  return displayWishProbe(wish, lang());
}

function getWish(id) {
  return state.wishes.find((w) => w.id === id) || null;
}

function fmtDateOnly(isoDate, lg = lang()) {
  if (!isoDate) return '—';
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return fmtDate(d.toISOString(), 'long', lg);
}

function moneyText(value, lg = lang()) {
  return `¥${fmtMoney(value, lg)}`;
}

function hoursText(value) {
  return `${fmtNum(value)} ${tr('duel.unitHours')}`;
}

function energyText(value) {
  return `${fmtNum(value)} ${tr('duel.unitEnergy')}`;
}

function remainingText(rem) {
  return `${moneyText(rem.money)} · ${hoursText(rem.hours)} · ${energyText(rem.energy)}`;
}

function signedMoney(value) {
  const n = Math.round(Number(value) || 0);
  if (n === 0) return '¥0';
  return `${n > 0 ? '+' : '−'}¥${fmtMoney(Math.abs(n))}`;
}

function signedNumber(value, unit) {
  const n = Math.round(Number(value) * 10) / 10 || 0;
  if (n === 0) return `0 ${unit}`;
  return `${n > 0 ? '+' : '−'}${fmtNum(Math.abs(n))} ${unit}`;
}

function deltaTone(value) {
  if (value > 0) return 'is-more';
  if (value < 0) return 'is-less';
  return 'is-same';
}

function overDetailText(over) {
  const parts = [];
  if (over.money > 0) parts.push(tr('duel.detailMoney', { value: moneyText(over.money) }));
  if (over.hours > 0) parts.push(tr('duel.detailHours', { value: hoursText(over.hours) }));
  if (over.energy > 0) parts.push(tr('duel.detailEnergy', { value: energyText(over.energy) }));
  return parts.join(' · ');
}

function compactOverDetail(over) {
  const parts = [];
  if (over.money > 0) parts.push(moneyText(over.money));
  if (over.hours > 0) parts.push(hoursText(over.hours));
  if (over.energy > 0) parts.push(energyText(over.energy));
  return parts.join(' · ');
}

function costCells(wish) {
  const rate = wishCostPerHour(wish);
  return `<div class="cost-row">
    <span class="cost-chip"><small>${tr('card.money')}</small><strong>${moneyText(wish.money)}</strong></span>
    <span class="cost-chip"><small>${tr('card.time')}</small><strong>${hoursText(wish.hours)}</strong></span>
    <span class="cost-chip"><small>${tr('card.energy')}</small><strong>${energyText(wish.energy)}</strong></span>
    <span class="cost-chip is-rate"><small>${tr('card.rate')}</small><strong>${
      rate === null ? tr('duel.perHourNA') : tr('duel.perHour', { value: moneyText(rate) })
    }</strong></span>
  </div>`;
}

function doorLabel(door) {
  return tr(`duel.door.${DOOR_KINDS.includes(door) ? door : 'easy'}`);
}

function namesList(wishes) {
  if (!wishes || !wishes.length) return tr('duel.nothingElse');
  return wishes.map((w) => wishTitle(w)).join(lang() === 'en' ? ', ' : '、');
}

function persist() {
  const ok = saveState(state);
  if (!ok && !ui.storageWarned) {
    ui.storageWarned = true;
    toast(tr('toast.storage'));
  }
  return ok;
}

function toast(message) {
  if (!els.toastStack) return;
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  els.toastStack.appendChild(node);
  while (els.toastStack.children.length > 3) els.toastStack.firstElementChild.remove();
  setTimeout(() => {
    node.classList.add('is-leaving');
    setTimeout(() => node.remove(), 240);
  }, 2400);
}

function scrollToEl(el) {
  if (!el) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

/* -------------------------------------------------------------------------- */
/* Main render                                                                 */
/* -------------------------------------------------------------------------- */

function updateLangButtons() {
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    const active = btn.dataset.lang === lang();
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function syncResourceInputs() {
  const map = [
    [els.resBudget, state.resources.budget],
    [els.resReserve, state.resources.reserve],
    [els.resHours, state.resources.hours],
    [els.resEnergy, state.resources.energy],
  ];
  for (const [input, value] of map) {
    if (!input) continue;
    if (document.activeElement !== input) input.value = String(value);
  }
  if (els.resReserve) els.resReserve.max = String(state.resources.budget);
}

function renderHero(pool) {
  const progress = duelProgress(state.duel);
  const champWish = progress.complete && progress.champion ? getWish(progress.champion) : null;
  const championTitle = state.decision
    ? displayFrozenTitle(state.decision.wishId, state.decision.title, lang())
    : champWish
      ? wishTitle(champWish)
      : tr('hero.metricNone');
  els.heroCandidates.textContent = String(pool.activeCount);
  els.heroFeasible.textContent = String(pool.feasibleIds.length);
  const done = Array.isArray(state.duel.history) ? state.duel.history.length : 0;
  els.heroDuels.textContent = String(progress.complete ? 0 : Math.max(0, progress.total - done));
  els.heroChampion.textContent = championTitle;
}

function renderPool(pool) {
  syncResourceInputs();
  const sp = pool.pool;
  els.poolSpendable.innerHTML = `<span class="spendable-label">${tr('pool.spendable')}</span>
    <div class="spendable-values">
      <strong>${moneyText(sp.money)}</strong>
      <span>${hoursText(sp.hours)}</span>
      <span>${energyText(sp.energy)}</span>
    </div>`;
  const overFlags = {
    money: pool.totals.money > sp.money,
    hours: pool.totals.hours > sp.hours,
    energy: pool.totals.energy > sp.energy,
  };
  els.poolDemand.innerHTML = `<span class="demand-label">${tr('pool.demand')}</span>
    <div class="demand-values">
      <span class="${overFlags.money ? 'is-over' : ''}">${moneyText(pool.totals.money)}</span>
      <span class="${overFlags.hours ? 'is-over' : ''}">${hoursText(pool.totals.hours)}</span>
      <span class="${overFlags.energy ? 'is-over' : ''}">${energyText(pool.totals.energy)}</span>
    </div>`;
  if (pool.fitsAll) {
    els.poolGap.className = 'pool-gap is-ok';
    els.poolGap.textContent = tr('pool.fitAll');
  } else {
    els.poolGap.className = 'pool-gap is-over';
    els.poolGap.textContent = tr('pool.gap', {
      money: moneyText(pool.gaps.money),
      hours: hoursText(pool.gaps.hours),
      energy: energyText(pool.gaps.energy),
    });
  }
  const e = state.resources.energy;
  els.poolEnergyNote.textContent = tr(e <= 2 ? 'pool.energyLow' : e <= 4 ? 'pool.energyMid' : 'pool.energyHigh');
}

function renderStage(pool) {
  const progress = duelProgress(state.duel);
  const champ = progress.complete && progress.champion && getWish(progress.champion);
  const states = {
    constraints: 'done',
    cut: pool.activeCount === 0 ? 'active' : 'done',
    duel:
      pool.activeCount === 0
        ? 'pending'
        : pool.feasibleIds.length === 0
          ? 'active'
          : progress.complete
            ? 'done'
            : 'active',
    commit: state.decision ? 'done' : champ ? 'active' : 'pending',
  };
  els.stageRail.querySelectorAll('[data-stage]').forEach((li) => {
    const s = states[li.dataset.stage] || 'pending';
    li.dataset.state = s;
    const small = li.querySelector('[data-stage-status]');
    if (small) small.textContent = tr(`stage.${s}`);
  });
}

function renderCutStrip(pool) {
  if (!pool.infeasible.length) return '';
  const items = pool.infeasible
    .map((w) => {
      const over = overDetail(w, state.resources);
      return `<li><span class="cut-wish">${esc(wishTitle(w))}</span><em>${esc(
        tr('duel.over', { detail: overDetailText(over) }),
      )}</em></li>`;
    })
    .join('');
  return `<div class="cut-strip">
    <div class="cut-head"><strong>${tr('duel.cutTitle')}</strong><span>${tr('duel.cutHint')}</span></div>
    <ul>${items}</ul>
  </div>`;
}

function renderDuelOption(side, wish, roleKey) {
  const fits = wishFits(wish, state.resources);
  const rem = remainingAfter(wish, state.resources);
  const dom = dominatedBy(wish, state.wishes)[0];
  let domHtml = '';
  if (dom) {
    const save = savingsBetween(dom, wish);
    domHtml = `<p class="duel-dominated">${esc(
      tr('duel.dominatedBy', {
        title: wishTitle(dom),
        money: moneyText(save.money),
        hours: hoursText(save.hours),
        energy: energyText(save.energy),
      }),
    )}</p>`;
  }
  const probe = wishProbe(wish);
  return `<article class="duel-option is-${side.toLowerCase()}" data-side="${side}">
    <div class="duel-option-top">
      <span class="duel-letter">${side}</span>
      <span class="duel-role">${tr(roleKey)}</span>
    </div>
    <h3 class="duel-option-title">${esc(wishTitle(wish))}</h3>
    <div class="duel-option-tags">
      <span class="tag tag-cat">${esc(categoryCopy(lang(), wish.category).label)}</span>
      <span class="tag tag-door door-${wish.door}">${esc(doorLabel(wish.door))}</span>
      <span class="tag ${fits ? 'tag-fit' : 'tag-over'}">${
        fits ? tr('duel.fits') : esc(tr('duel.over', { detail: overDetailText(overDetail(wish, state.resources)) }))
      }</span>
    </div>
    ${costCells(wish)}
    <div class="duel-option-remain"><small>${tr('card.remaining')}</small><strong>${remainingText(rem)}</strong></div>
    ${probe ? `<p class="duel-probe">${esc(tr('wish.cardProbe', { text: probe }))}</p>` : ''}
    ${domHtml}
  </article>`;
}

function renderDuel() {
  const pool = analyzePool(state.wishes, state.resources);
  const progress = duelProgress(state.duel);
  const next = duelNext(state.duel);
  const active = state.wishes.filter((w) => !w.deferred);

  els.duelProgress.textContent =
    progress.total > 0
      ? tr('duel.progress', {
          round: progress.complete ? progress.total : progress.round,
          total: progress.total,
        })
      : '—';
  els.restartDuelBtn.hidden = Boolean(state.decision) || !(state.duel.history || []).length;

  let body = '';
  if (active.length === 0) {
    body = `<div class="duel-empty">
      <p>${state.wishes.length ? tr('duel.emptyAllParked') : tr('duel.emptyNoWishes')}</p>
      <div class="empty-actions">
        <button type="button" class="btn btn-cinnabar" data-action="wish-new">${tr('nav.add')}</button>
        ${state.wishes.length ? `<a class="btn btn-ghost" href="#candidates">${tr('nav.stack')} ↓</a>` : `<button type="button" class="btn btn-ghost" data-action="reset-sample">${tr('pool.reset')}</button>`}
      </div>
    </div>`;
  } else if (pool.feasibleIds.length === 0) {
    body = `<div class="duel-empty is-warn">
      <p>${tr('duel.noneFeasible')}</p>
      <div class="empty-actions">
        <button type="button" class="btn btn-cinnabar" data-action="wish-new">${tr('nav.add')}</button>
      </div>
    </div>${renderCutStrip(pool)}`;
  } else if (next.complete) {
    const champion = next.championId ? getWish(next.championId) : null;
    if (!champion) {
      state.duel = createDuel(pool.feasibleIds);
      renderDuel();
      return;
    }
    const single = progress.total === 0;
    const others = active.filter((w) => w.id !== champion.id);
    const rem = remainingAfter(champion, state.resources);
    const lead = single
      ? tr('duel.singleFeasible', { title: wishTitle(champion) })
      : tr('duel.championTitle', { title: wishTitle(champion) });
    const actionHtml = state.decision
      ? `<a class="btn btn-ghost btn-big" href="#contract">${tr('nav.contract')} ↓</a>`
      : `<button type="button" class="btn btn-cinnabar btn-big" data-action="open-contract" data-mode="${
          champion.door === 'locked' ? 'commit' : 'probe'
        }">${tr('duel.goContract')}</button>`;
    body = `<div class="champion-card">
      <div class="champion-top"><span class="champion-seal">${tr('contract.championBadge')}</span><span class="champion-lead">${esc(lead)}</span></div>
      <h3 class="champion-title">${esc(wishTitle(champion))}</h3>
      <div class="champion-tags">
        <span class="tag tag-cat">${esc(categoryCopy(lang(), champion.category).label)}</span>
        <span class="tag tag-door door-${champion.door}">${esc(doorLabel(champion.door))}</span>
      </div>
      ${costCells(champion)}
      <div class="champion-rows">
        <div><small>${tr('contract.remainingLabel')}</small><strong>${remainingText(rem)}</strong></div>
        <div><small>${tr('contract.givenUpLabel')}</small><span>${esc(
          others.length ? others.map((w) => wishTitle(w)).join(lang() === 'en' ? ', ' : '、') : tr('duel.noGivenUp'),
        )}</span></div>
      </div>
      ${champion.probe || wishProbe(champion) ? `<p class="champion-probe">${esc(tr('wish.cardProbe', { text: wishProbe(champion) }))}</p>` : ''}
      <div class="champion-actions">${actionHtml}</div>
    </div>${renderCutStrip(pool)}`;
  } else {
    const a = getWish(next.championId);
    const b = getWish(next.challengerId);
    if (!a || !b) {
      state.duel = createDuel(pool.feasibleIds);
      renderDuel();
      return;
    }
    const insight = pairInsight(a, b, state.wishes, state.resources);
    const deltaChips = [
      {
        text: tr('duel.deltaMoney', { value: signedMoney(insight.delta.money) }),
        tone: deltaTone(insight.delta.money),
      },
      {
        text: tr('duel.deltaHours', { value: signedNumber(insight.delta.hours, tr('duel.unitHours')) }),
        tone: deltaTone(insight.delta.hours),
      },
      {
        text: tr('duel.deltaEnergy', { value: signedNumber(insight.delta.energy, tr('duel.unitEnergy')) }),
        tone: deltaTone(insight.delta.energy),
      },
    ];
    if (insight.rateDelta !== null) {
      deltaChips.push({
        text:
          insight.rateDelta === 0
            ? tr('duel.sameRate')
            : tr('duel.deltaPerHour', { value: signedMoney(insight.rateDelta) }),
        tone: deltaTone(insight.rateDelta),
      });
    }
    const needLine = insight.sameCategory
      ? tr('duel.sameNeed', { category: categoryCopy(lang(), a.category).label })
      : tr('duel.diffNeed', {
          a: categoryCopy(lang(), a.category).label,
          b: categoryCopy(lang(), b.category).label,
        });
    const bothLine = insight.bothFitTogether
      ? tr('duel.bothFit', {
          money: moneyText(insight.remainingAfterBoth.money),
          hours: hoursText(insight.remainingAfterBoth.hours),
          energy: energyText(insight.remainingAfterBoth.energy),
        })
      : tr('duel.bothDontFit', {
          detail: compactOverDetail({
            money: Math.max(0, -insight.remainingAfterBoth.money),
            hours: Math.max(0, -insight.remainingAfterBoth.hours),
            energy: Math.max(0, -insight.remainingAfterBoth.energy),
          }),
        });
    const afterA = tr('duel.afterA', {
      money: moneyText(remainingAfter(a, state.resources).money),
      hours: hoursText(remainingAfter(a, state.resources).hours),
      energy: energyText(remainingAfter(a, state.resources).energy),
      list: namesList(insight.fitsAlongA),
    });
    const afterB = tr('duel.afterB', {
      money: moneyText(remainingAfter(b, state.resources).money),
      hours: hoursText(remainingAfter(b, state.resources).hours),
      energy: energyText(remainingAfter(b, state.resources).energy),
      list: namesList(insight.fitsAlongB),
    });

    body = `<div class="duel-pair">
      ${renderDuelOption('A', a, 'duel.king')}
      <div class="duel-vs" aria-hidden="true"><span>${tr('duel.vs')}</span></div>
      ${renderDuelOption('B', b, 'duel.challenger')}
    </div>
    <div class="duel-readout">
      <div class="delta-block">
        <small class="delta-kicker">${tr('duel.deltaKicker')}</small>
        <div class="delta-chips">${deltaChips
          .map((chip) => `<span class="delta-chip ${chip.tone}">${esc(chip.text)}</span>`)
          .join('')}</div>
      </div>
      <p class="duel-need">${esc(needLine)}</p>
      <p class="duel-both">${esc(bothLine)}</p>
      <div class="duel-after">
        <p><span class="after-tag is-a">A</span>${esc(afterA)}</p>
        <p><span class="after-tag is-b">B</span>${esc(afterB)}</p>
      </div>
    </div>
    <div class="duel-actions">
      <button type="button" class="btn btn-choose is-a" data-action="duel-pick" data-wish-id="${esc(a.id)}">${tr('duel.chooseA')}</button>
      <button type="button" class="btn btn-coin" data-action="coin-open">${tr('duel.coin')}</button>
      <button type="button" class="btn btn-choose is-b" data-action="duel-pick" data-wish-id="${esc(b.id)}">${tr('duel.chooseB')}</button>
    </div>
    ${renderCutStrip(pool)}`;
  }
  els.duelBody.innerHTML = body;
}

function renderWishes(pool) {
  els.wishCount.textContent = tr('stack.count', { n: state.wishes.length, active: pool.activeCount });
  if (!state.wishes.length) {
    els.wishGrid.innerHTML = `<div class="wish-empty">
      <p>${tr('duel.emptyNoWishes')}</p>
      <div class="empty-actions">
        <button type="button" class="btn btn-cinnabar" data-action="wish-new">${tr('nav.add')}</button>
        <button type="button" class="btn btn-ghost" data-action="reset-sample">${tr('pool.reset')}</button>
      </div>
    </div>`;
    return;
  }
  const progress = duelProgress(state.duel);
  const championId = progress.complete && progress.champion ? progress.champion : null;
  els.wishGrid.innerHTML = state.wishes
    .map((wish, index) => {
      const fits = wishFits(wish, state.resources);
      const over = overDetail(wish, state.resources);
      const rate = wishCostPerHour(wish);
      const dom = dominatedBy(wish, state.wishes)[0];
      const save = dom ? savingsBetween(dom, wish) : null;
      const probe = wishProbe(wish);
      const isChampion = !wish.deferred && wish.id === championId;
      const isParked = wish.deferred;
      const statusHtml = fits
        ? `<span class="status-pill is-fit">${tr('wish.cardFits')}</span>`
        : `<span class="status-pill is-over">${esc(tr('wish.cardOver', { detail: overDetailText(over) }))}</span>`;
      return `<article class="wish-card${isParked ? ' is-parked' : ''}${!fits && !isParked ? ' is-over' : ''}${
        isChampion ? ' is-champion' : ''
      }" data-id="${esc(wish.id)}">
        <header class="wish-card-head">
          <span class="wish-index">${String(index + 1).padStart(2, '0')}</span>
          <span class="tag tag-cat">${esc(categoryCopy(lang(), wish.category).label)}</span>
          ${isChampion ? `<span class="tag tag-champion">${tr('contract.championBadge')}</span>` : ''}
          ${isParked ? `<span class="tag tag-parked">${tr('wish.parkedBadge')}</span>` : ''}
          ${statusHtml}
        </header>
        <h3 class="wish-title">${esc(wishTitle(wish))}</h3>
        <div class="wish-costs">
          <span><small>${tr('card.money')}</small><strong>${moneyText(wish.money)}</strong></span>
          <span><small>${tr('card.time')}</small><strong>${hoursText(wish.hours)}</strong></span>
          <span><small>${tr('card.energy')}</small><strong>${energyText(wish.energy)}</strong></span>
        </div>
        <p class="wish-rate">${
          rate === null ? tr('wish.cardPerHourNA') : tr('wish.cardPerHour', { value: moneyText(rate) })
        }</p>
        <p class="wish-door"><span class="tag tag-door door-${wish.door}">${esc(doorLabel(wish.door))}</span></p>
        ${probe ? `<p class="wish-probe">${esc(tr('wish.cardProbe', { text: probe }))}</p>` : ''}
        ${
          dom
            ? `<p class="wish-dominated">${esc(
                tr('duel.dominatedBy', {
                  title: wishTitle(dom),
                  money: moneyText(save.money),
                  hours: hoursText(save.hours),
                  energy: energyText(save.energy),
                }),
              )}</p>`
            : ''
        }
        <footer class="wish-actions">
          <button type="button" class="btn btn-text-small" data-action="wish-park" data-wish-id="${esc(wish.id)}">${
            isParked ? tr('wish.unpark') : tr('wish.park')
          }</button>
          <button type="button" class="btn btn-text-small" data-action="wish-edit" data-wish-id="${esc(wish.id)}">${tr('wish.edit')}</button>
          <button type="button" class="btn btn-text-small is-danger" data-action="wish-delete" data-wish-id="${esc(wish.id)}">${tr('wish.delete')}</button>
        </footer>
      </article>`;
    })
    .join('');
}

function renderHistory() {
  const history = state.decisionHistory || [];
  if (!history.length) {
    return state.decision
      ? `<section class="history-block"><h3>${tr('contract.historyTitle')}</h3><p class="history-empty">${tr('contract.historyEmpty')}</p></section>`
      : '';
  }
  const rows = history
    .map((d) => {
      const date = fmtDateOnly((d.archivedAt || d.committedAt || '').slice(0, 10), lang());
      return `<li class="history-item">
        <div class="history-main">
          <strong>${esc(d.title)}</strong>
          <span>${esc(
            tr('contract.historyEntry', {
              mode: d.mode === 'probe' ? tr('contract.modeProbe') : tr('contract.modeCommit'),
              date,
            }),
          )}</span>
        </div>
        <span class="history-cost">${esc(
          `${moneyText(d.money)} · ${hoursText(d.hours)} · ${energyText(d.energy)}`,
        )}</span>
      </li>`;
    })
    .join('');
  return `<section class="history-block">
    <h3>${tr('contract.historyTitle')} <span class="history-count">${history.length}</span></h3>
    <ol class="history-list">${rows}</ol>
  </section>`;
}

function renderSignedContract(d) {
  const lg = lang();
  const cat = categoryCopy(lg, d.category).label;
  const status = reviewStatus(d);
  let reviewText;
  let reviewClass = '';
  if (status.daysLeft === null) {
    reviewText = tr('contract.reviewLabel');
  } else if (status.daysLeft > 0) {
    reviewText = `${tr('contract.reviewOn', { date: fmtDateOnly(d.reviewDate, lg), days: status.daysLeft })} · ${tr('contract.reviewOk')}`;
  } else if (status.daysLeft === 0) {
    reviewText = `${tr('contract.reviewToday')} · ${tr('contract.reviewDue')}`;
    reviewClass = ' is-due';
  } else {
    reviewText = `${tr('contract.reviewOverdue', { n: status.overdueDays })} · ${tr('contract.reviewDue')}`;
    reviewClass = ' is-due';
  }
  const given = d.givenUp && d.givenUp.length
    ? d.givenUp.map((g) => displayFrozenTitle(g.id, g.title, lg)).join(lg === 'en' ? ', ' : '、')
    : tr('duel.noGivenUp');
  const modeBadge = d.mode === 'probe' ? tr('contract.modeProbeBadge') : tr('contract.modeCommitBadge');
  return `<article class="contract-sheet${reviewClass}">
    <div class="contract-sheet-top">
      <span class="seal-badge">${tr('contract.seal')}</span>
      <span class="mode-badge">${modeBadge}</span>
      <span class="signed-date">${esc(tr('contract.signedAt', { date: fmtDate(d.committedAt, 'long', lg) }))}</span>
    </div>
    <h3 class="contract-sheet-title">${esc(displayFrozenTitle(d.wishId, d.title, lg))}</h3>
    <p class="contract-sheet-meta"><span class="tag tag-cat">${esc(cat)}</span><span class="tag tag-door door-${d.door}">${esc(doorLabel(d.door))}</span></p>
    ${costCells(d)}
    <div class="contract-facts">
      <div><small>${tr('contract.remainingLabel')}</small><strong>${remainingText(d.remaining)}</strong></div>
      <div><small>${tr('contract.givenUpLabel')}</small><span>${esc(given)}</span></div>
    </div>
    <div class="contract-notes">
      ${d.mode === 'probe' || d.probe ? `<div class="contract-note"><small>${tr('contract.probeLabel')}</small><p>${esc(d.probe || tr('contract.noProbe'))}</p></div>` : ''}
      <div class="contract-note"><small>${tr('contract.killLabel')}</small><p>${esc(d.killSignal || tr('contract.noKill'))}</p></div>
      ${d.reason ? `<div class="contract-note"><small>${tr('contract.reasonLabel')}</small><p>${esc(d.reason)}</p></div>` : ''}
    </div>
    <div class="review-banner${reviewClass}">
      <div><small>${tr('contract.reviewLabel')}</small><strong>${fmtDateOnly(d.reviewDate, lg)}</strong></div>
      <span>${esc(reviewText)}</span>
    </div>
    <div class="contract-actions">
      <button type="button" class="btn btn-cinnabar" data-action="contract-poster">${tr('contract.actionsPoster')}</button>
      <button type="button" class="btn btn-ghost" data-action="contract-copy">${tr('contract.actionsCopy')}</button>
      <button type="button" class="btn btn-ghost" data-action="contract-change">${tr('contract.actionsChange')}</button>
      <button type="button" class="btn btn-ghost-danger" data-action="contract-review">${tr('contract.actionsReview')}</button>
    </div>
    <p class="contract-bracket">${esc(tr('contract.bracketPath', { n: d.bracketPath ?? (d.bracketHistory || []).length }))}</p>
  </article>${renderHistory()}`;
}

function renderContractPreview() {
  const progress = duelProgress(state.duel);
  const champ = progress.complete && progress.champion ? getWish(progress.champion) : null;
  if (!champ) return `<div class="contract-empty"><p>${tr('contract.noChampion')}</p></div>${renderHistory()}`;
  const activeOthers = state.wishes.filter((w) => !w.deferred && w.id !== champ.id);
  const rem = remainingAfter(champ, state.resources);
  const probe = wishProbe(champ);
  const primary =
    champ.door === 'locked'
      ? `<button type="button" class="btn btn-cinnabar btn-big" data-action="open-contract" data-mode="commit">${tr('contract.lockedSign')}</button>`
      : `<button type="button" class="btn btn-cinnabar btn-big" data-action="open-contract" data-mode="probe">${tr('contract.probeBtn')}</button>
         <button type="button" class="btn btn-ghost btn-big" data-action="open-contract" data-mode="commit">${tr('contract.signBtn')}</button>`;
  return `<article class="contract-preview">
    <div class="preview-top">
      <span class="champion-seal">${tr('contract.championBadge')}</span>
      <span class="preview-kicker">${tr('contract.kicker')}</span>
    </div>
    <h3 class="preview-title">${esc(wishTitle(champ))}</h3>
    <p class="contract-sheet-meta"><span class="tag tag-cat">${esc(categoryCopy(lang(), champ.category).label)}</span><span class="tag tag-door door-${champ.door}">${esc(doorLabel(champ.door))}</span></p>
    ${costCells(champ)}
    <div class="contract-facts">
      <div><small>${tr('contract.remainingLabel')}</small><strong>${remainingText(rem)}</strong></div>
      <div><small>${tr('contract.givenUpLabel')}</small><span>${esc(
        activeOthers.length ? namesList(activeOthers) : tr('duel.noGivenUp'),
      )}</span></div>
    </div>
    <p class="door-protocol is-${champ.door}">${esc(tr(`contract.doorProtocol.${champ.door}`))}</p>
    ${probe ? `<p class="preview-probe">${esc(tr('contract.minimalProbe', { probe }))}</p>` : ''}
    <div class="contract-cta">${primary}</div>
  </article>${renderHistory()}`;
}

function renderContract() {
  els.contractBody.innerHTML = state.decision ? renderSignedContract(state.decision) : renderContractPreview();
}

function renderAll() {
  state.duel = syncDuel(state.duel, state.wishes, state.resources);
  const pool = analyzePool(state.wishes, state.resources);
  renderHero(pool);
  renderPool(pool);
  renderStage(pool);
  renderDuel();
  renderContract();
  renderWishes(pool);
  renderDivination();
}

function paint({ staticCopy = false } = {}) {
  if (staticCopy) {
    applyI18n(lang());
    applyV3I18n(lang());
  }
  updateLangButtons();
  renderAll();
}

/* -------------------------------------------------------------------------- */
/* Wish dialog + stack actions                                                 */
/* -------------------------------------------------------------------------- */

const DOOR_KEYS = { easy: 'wish.doorEasy', trial: 'wish.doorTrial', locked: 'wish.doorLocked' };

function populateWishSelects(category, door, energy) {
  const cats = categoryList(lang());
  els.wishCategory.innerHTML = cats
    .map((c) => `<option value="${c.key}">${esc(c.label)} — ${esc(c.hint)}</option>`)
    .join('');
  if (cats.some((c) => c.key === category)) els.wishCategory.value = category;
  els.wishEnergy.innerHTML = [1, 2, 3, 4, 5]
    .map((n) => `<option value="${n}">${n} ${esc(tr('pool.energyUnit'))}</option>`)
    .join('');
  els.wishEnergy.value = String(clampInt(energy, 1, 5));
  els.wishDoor.innerHTML = DOOR_KINDS.map(
    (d) => `<option value="${d}">${esc(tr(DOOR_KEYS[d]))}</option>`,
  ).join('');
  els.wishDoor.value = DOOR_KINDS.includes(door) ? door : 'easy';
}

function setWishError(key) {
  ui.wishErrorKey = key;
  els.wishError.textContent = tr(key);
  els.wishError.hidden = false;
}

function clearWishError() {
  ui.wishErrorKey = null;
  els.wishError.hidden = true;
  els.wishError.textContent = '';
}

function openWishDialog(wishId = null) {
  const editing = wishId ? getWish(wishId) : null;
  ui.editingWishId = editing ? editing.id : null;
  const draft = editing
    ? {
        title: wishTitle(editing),
        category: editing.category,
        money: editing.money,
        hours: editing.hours,
        energy: editing.energy,
        door: editing.door,
        probe: wishProbe(editing),
      }
    : createDefaultWishDraft();
  populateWishSelects(draft.category, draft.door, draft.energy);
  els.wishTitle.value = draft.title;
  els.wishMoney.value = String(draft.money);
  els.wishHours.value = String(draft.hours);
  els.wishProbe.value = draft.probe || '';
  els.wishDialogTitle.textContent = tr(editing ? 'wish.editTitle' : 'wish.newTitle');
  els.wishSubmitBtn.textContent = tr(editing ? 'wish.save' : 'wish.submit');
  clearWishError();
  if (!els.wishDialog.open) els.wishDialog.showModal();
  setTimeout(() => els.wishTitle.focus(), 30);
}

function refreshWishDialogLang() {
  const editing = ui.editingWishId ? getWish(ui.editingWishId) : null;
  els.wishDialogTitle.textContent = tr(editing ? 'wish.editTitle' : 'wish.newTitle');
  els.wishSubmitBtn.textContent = tr(editing ? 'wish.save' : 'wish.submit');
  populateWishSelects(els.wishCategory.value, els.wishDoor.value, els.wishEnergy.value);
  if (ui.wishErrorKey && !els.wishError.hidden) els.wishError.textContent = tr(ui.wishErrorKey);
}

function submitWishForm(event) {
  event.preventDefault();
  const title = els.wishTitle.value.trim();
  const moneyRaw = els.wishMoney.value.trim();
  const hoursRaw = els.wishHours.value.trim();
  const money = Number(moneyRaw);
  const hours = Number(hoursRaw);
  const energy = Number(els.wishEnergy.value);
  const door = DOOR_KINDS.includes(els.wishDoor.value) ? els.wishDoor.value : 'easy';
  const category = els.wishCategory.value || 'experience';
  const probe = els.wishProbe.value.trim();

  if (!title) {
    setWishError('wish.errorTitle');
    els.wishTitle.focus();
    return;
  }
  if (moneyRaw === '' || !Number.isFinite(money) || money < 0) {
    setWishError('wish.errorMoney');
    els.wishMoney.focus();
    return;
  }
  if (hoursRaw === '' || !Number.isFinite(hours) || hours < 0) {
    setWishError('wish.errorHours');
    els.wishHours.focus();
    return;
  }
  if (!Number.isFinite(energy) || energy < 1 || energy > 5) {
    setWishError('wish.errorEnergy');
    els.wishEnergy.focus();
    return;
  }

  if (ui.editingWishId) {
    const index = state.wishes.findIndex((w) => w.id === ui.editingWishId);
    if (index < 0) {
      els.wishDialog.close();
      return;
    }
    const existing = state.wishes[index];
    const shownTitle = wishTitle(existing);
    const titleChanged = title !== shownTitle;
    const nextTitle = existing.sample && !titleChanged ? existing.title : title;
    const nextSample = Boolean(existing.sample && !titleChanged);
    state.wishes[index] = normalizeWish(
      {
        ...existing,
        title: nextTitle,
        category,
        money,
        hours,
        energy,
        door,
        probe,
        sample: nextSample,
      },
      index,
    );
    state.duel = syncDuel(state.duel, state.wishes, state.resources);
    persist();
    els.wishDialog.close();
    paint();
    toast(tr('toast.wishSaved'));
  } else {
    const id = `wish-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const wish = normalizeWish(
      { id, title, category, money, hours, energy, door, probe, deferred: false, sample: false },
      state.wishes.length,
    );
    state.wishes.push(wish);
    state.duel = syncDuel(state.duel, state.wishes, state.resources);
    persist();
    els.wishDialog.close();
    paint();
    toast(tr('toast.wishAdded'));
  }
}

function togglePark(id) {
  const index = state.wishes.findIndex((w) => w.id === id);
  if (index < 0) return;
  const wasParked = state.wishes[index].deferred;
  state.wishes[index] = { ...state.wishes[index], deferred: !wasParked };
  state.duel = syncDuel(state.duel, state.wishes, state.resources);
  persist();
  paint();
  toast(tr(wasParked ? 'toast.unparked' : 'toast.parked'));
}

async function deleteWish(id) {
  const wish = getWish(id);
  if (!wish) return;
  const ok = await askConfirm({
    title: tr('wish.confirmDeleteTitle'),
    body: tr('wish.confirmDeleteBody', { title: wishTitle(wish) }),
    okLabel: tr('wish.confirmDeleteOk'),
  });
  if (!ok) return;
  state.wishes = state.wishes.filter((w) => w.id !== id);
  state.duel = syncDuel(state.duel, state.wishes, state.resources);
  persist();
  paint();
  toast(tr('toast.wishDeleted'));
}

function restartDuel() {
  if (state.decision) return;
  state.duel = createDuel(feasibleIdsFor(state.wishes, state.resources));
  persist();
  paint();
  toast(tr('toast.duelRestart'));
}

async function confirmReset() {
  const ok = await askConfirm({
    title: tr('pool.confirmResetTitle'),
    body: tr('pool.confirmResetBody'),
    okLabel: tr('pool.confirmResetOk'),
  });
  if (!ok) return;
  state = resetSampleState(lang());
  state.decisionHistory = [];
  persist();
  paint();
  toast(tr('toast.resetSample'));
}

async function confirmClear() {
  const ok = await askConfirm({
    title: tr('pool.confirmClearTitle'),
    body: tr('pool.confirmClearBody'),
    okLabel: tr('pool.confirmClearOk'),
  });
  if (!ok) return;
  state.wishes = [];
  state.duel = createDuel([]);
  state.decision = null;
  state.decisionHistory = [];
  persist();
  paint();
  toast(tr('toast.cleared'));
}

/* -------------------------------------------------------------------------- */
/* Duel + coin                                                                 */
/* -------------------------------------------------------------------------- */

function pickDuel(wishId) {
  if (state.decision) return;
  const before = duelProgress(state.duel);
  const nextDuel = applyDuelChoice(state.duel, wishId, new Date().toISOString());
  if (nextDuel === state.duel) return;
  state.duel = nextDuel;
  persist();
  paint();
  toast(tr('toast.choiceSaved'));
  const after = duelProgress(state.duel);
  if (!before.complete && after.complete) setTimeout(() => scrollToEl(els.contract), 180);
}

function currentPair() {
  const next = duelNext(state.duel);
  if (next.complete) return null;
  const a = getWish(next.championId);
  const b = getWish(next.challengerId);
  if (!a || !b) return null;
  return { A: a, B: b };
}

function openCoin() {
  if (!currentPair()) return;
  ui.coinSide = null;
  renderCoinDialog();
  if (!els.coinDialog.open) els.coinDialog.showModal();
}

function renderCoinDialog() {
  const pair = currentPair();
  if (!pair) {
    els.coinBody.innerHTML = `<p class="coin-lede">${tr('coin.lede')}</p>`;
    return;
  }
  const side = ui.coinSide;
  if (!side) {
    els.coinBody.innerHTML = `<p class="coin-lede">${tr('coin.lede')}</p>
      <div class="coin-pair-preview">
        <span><b>A</b>${esc(wishTitle(pair.A))}</span>
        <span><b>B</b>${esc(wishTitle(pair.B))}</span>
      </div>
      <div class="coin-actions">
        <button type="button" class="btn btn-cinnabar btn-big" data-action="coin-flip">${tr('coin.flip')}</button>
      </div>`;
    return;
  }
  const winner = side === 'A' ? pair.A : pair.B;
  els.coinBody.innerHTML = `<div class="coin-result is-${side.toLowerCase()}">
      <span class="coin-token" aria-hidden="true">${side}</span>
      <p class="coin-result-line">${esc(tr(side === 'A' ? 'coin.resultA' : 'coin.resultB', { title: wishTitle(winner) }))}</p>
      <p class="coin-lede">${esc(tr('coin.instantRelief'))}</p>
    </div>
    <div class="coin-actions">
      <button type="button" class="btn btn-cinnabar btn-big" data-action="coin-take" data-side="${side}">${tr(side === 'A' ? 'coin.takeA' : 'coin.takeB')}</button>
      <button type="button" class="btn btn-ghost" data-action="coin-flip">${tr('coin.again')}</button>
      <button type="button" class="btn btn-text" data-close="coinDialog">${tr('coin.close')}</button>
    </div>`;
}

function flipCoin() {
  ui.coinSide = Math.random() < 0.5 ? 'A' : 'B';
  renderCoinDialog();
}

function takeCoin(side) {
  const pair = currentPair();
  if (!pair) return;
  const wish = side === 'A' ? pair.A : pair.B;
  els.coinDialog.close();
  pickDuel(wish.id);
}

/* -------------------------------------------------------------------------- */
/* Contract dialog + signed contract actions                                  */
/* -------------------------------------------------------------------------- */

function setContractError(key) {
  ui.contractErrorKey = key;
  els.contractError.textContent = tr(key);
  els.contractError.hidden = false;
}

function clearContractError() {
  ui.contractErrorKey = null;
  els.contractError.hidden = true;
  els.contractError.textContent = '';
}

function currentChampion() {
  const progress = duelProgress(state.duel);
  if (!progress.complete || !progress.champion) return null;
  return getWish(progress.champion);
}

function renderContractDialogFields(draft) {
  const champ = currentChampion();
  if (!champ) {
    els.contractDialogBody.innerHTML = '';
    return;
  }
  const rem = remainingAfter(champ, state.resources);
  const mode = draft.mode === 'probe' ? 'probe' : 'commit';
  els.contractDialogBody.innerHTML = `<div class="contract-dialog-summary">
      <div class="summary-head"><span class="tag tag-cat">${esc(categoryCopy(lang(), champ.category).label)}</span><span class="tag tag-door door-${champ.door}">${esc(doorLabel(champ.door))}</span></div>
      <h3>${esc(wishTitle(champ))}</h3>
      ${costCells(champ)}
      <p class="summary-remain">${tr('contract.remainingLabel')}：${remainingText(rem)}</p>
      <p class="door-protocol is-${champ.door}">${esc(tr(`contract.doorProtocol.${champ.door}`))}</p>
    </div>
    <fieldset class="field field-reset">
      <legend class="field-label">${tr('contract.modeLabel')}</legend>
      <div class="mode-grid">
        <label class="mode-option${mode === 'probe' ? ' is-selected' : ''}">
          <input type="radio" name="contractMode" value="probe"${mode === 'probe' ? ' checked' : ''}>
          <span><strong>${tr('contract.modeProbe')}</strong><small>${tr('contract.modeProbeHint')}</small></span>
        </label>
        <label class="mode-option${mode === 'commit' ? ' is-selected' : ''}">
          <input type="radio" name="contractMode" value="commit"${mode === 'commit' ? ' checked' : ''}>
          <span><strong>${tr('contract.modeCommit')}</strong><small>${tr('contract.modeCommitHint')}</small></span>
        </label>
      </div>
    </fieldset>
    <div class="field" id="contractProbeField"${mode === 'probe' ? '' : ' hidden'}>
      <label class="field-label" for="contractProbeInput">${tr('contract.probeLabel')}</label>
      <input id="contractProbeInput" class="text-input" type="text" maxlength="120" autocomplete="off" value="${esc(draft.probe)}" placeholder="${esc(tr('contract.probePh'))}">
    </div>
    <div class="field">
      <label class="field-label" for="contractKillInput">${tr('contract.killLabel')}</label>
      <textarea id="contractKillInput" class="text-input text-area" rows="2" maxlength="200" placeholder="${esc(tr('contract.killPh'))}">${esc(draft.killSignal)}</textarea>
    </div>
    <div class="field">
      <label class="field-label" for="contractReasonInput">${tr('contract.reasonLabel')}</label>
      <textarea id="contractReasonInput" class="text-input text-area" rows="2" maxlength="240" placeholder="${esc(tr('contract.reasonPh'))}">${esc(draft.reason)}</textarea>
    </div>
    <div class="field">
      <label class="field-label" for="contractReviewInput">${tr('contract.reviewLabel')}</label>
      <input id="contractReviewInput" class="text-input" type="date" min="${todayIso()}" value="${esc(draft.reviewDate)}">
      <p class="field-hint">${tr('contract.reviewHint')}</p>
    </div>`;
}

function openContractDialog(mode = null) {
  if (state.decision) return;
  const champ = currentChampion();
  if (!champ) return;
  const initialMode =
    mode === 'probe' || mode === 'commit' ? mode : champ.door === 'locked' ? 'commit' : 'probe';
  ui.contractDraft = {
    mode: initialMode,
    probe: wishProbe(champ),
    reason: '',
    killSignal: '',
    reviewDate: defaultReviewDate(todayIso(), 30),
  };
  clearContractError();
  renderContractDialogFields(ui.contractDraft);
  if (!els.contractDialog.open) els.contractDialog.showModal();
  setTimeout(() => {
    const focusEl =
      initialMode === 'probe' ? document.getElementById('contractProbeInput') : document.getElementById('contractReasonInput');
    focusEl?.focus();
  }, 30);
}

function captureContractDraft() {
  const checked = els.contractDialogBody.querySelector('input[name="contractMode"]:checked');
  const value = (id, fallback) => {
    const node = document.getElementById(id);
    return node ? node.value : fallback;
  };
  return {
    mode: checked ? checked.value : ui.contractDraft?.mode || 'commit',
    probe: value('contractProbeInput', ui.contractDraft?.probe || ''),
    killSignal: value('contractKillInput', ui.contractDraft?.killSignal || ''),
    reason: value('contractReasonInput', ui.contractDraft?.reason || ''),
    reviewDate: value('contractReviewInput', ui.contractDraft?.reviewDate || ''),
  };
}

function submitContractForm(event) {
  event.preventDefault();
  if (state.decision) return;
  const champ = currentChampion();
  if (!champ) return;
  const draft = captureContractDraft();
  ui.contractDraft = draft;
  const today = todayIso();
  const validation = validateContractInput(draft, today);
  if (!validation.ok) {
    setContractError(validation.error === 'probe' ? 'contract.errorProbe' : 'contract.errorReview');
    return;
  }
  const localizedWish = { ...champ, title: wishTitle(champ), probe: wishProbe(champ) };
  const givenUp = state.wishes
    .filter((w) => !w.deferred && w.id !== champ.id)
    .map((w) => ({ ...w, title: wishTitle(w) }));
  state.decision = createDecision({
    wish: localizedWish,
    resources: state.resources,
    reason: validation.value.reason,
    killSignal: validation.value.killSignal,
    probe: validation.value.probe,
    mode: validation.value.mode,
    reviewDate: validation.value.reviewDate,
    committedAt: new Date().toISOString(),
    bracketHistory: state.duel.history || [],
    givenUp,
    today,
  });
  persist();
  els.contractDialog.close();
  paint();
  toast(tr('toast.contractSigned'));
  setTimeout(() => scrollToEl(els.contract), 180);
}

function archiveCurrent(status) {
  if (!state.decision) return;
  const archived = archiveDecision(state.decision, status, new Date().toISOString());
  state.decisionHistory = [archived, ...(state.decisionHistory || [])].slice(0, 30);
  state.decision = null;
}

async function changeMind() {
  if (!state.decision) return;
  const ok = await askConfirm({
    title: tr('contract.confirmChangeTitle'),
    body: tr('contract.confirmChangeBody'),
    okLabel: tr('contract.confirmChangeOk'),
  });
  if (!ok) return;
  archiveCurrent('changed');
  state.duel = createDuel(feasibleIdsFor(state.wishes, state.resources));
  persist();
  paint();
  toast(tr('toast.contractChanged'));
  setTimeout(() => scrollToEl(els.duel), 160);
}

async function completeReview() {
  if (!state.decision) return;
  const ok = await askConfirm({
    title: tr('contract.confirmReviewTitle'),
    body: tr('contract.confirmReviewBody'),
    okLabel: tr('contract.confirmReviewOk'),
  });
  if (!ok) return;
  archiveCurrent('reviewed');
  state.duel = createDuel(feasibleIdsFor(state.wishes, state.resources));
  persist();
  paint();
  toast(tr('toast.reviewDone'));
  setTimeout(() => scrollToEl(els.duel), 160);
}

async function copyContract() {
  if (!state.decision) return;
  const text = buildContractText(state.decision, lang());
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      toast(tr('toast.contractCopied'));
      return;
    }
  } catch {
    /* fall through to manual copy */
  }
  els.copyText.value = text;
  if (!els.copyDialog.open) els.copyDialog.showModal();
  setTimeout(() => {
    els.copyText.focus();
    els.copyText.select();
  }, 30);
}

function openCert() {
  if (!state.decision) {
    toast(tr('cert.empty'));
    return;
  }
  renderContractPoster(state.decision, lang(), els.certCanvas);
  if (!els.certDialog.open) els.certDialog.showModal();
}

function downloadContractPoster() {
  if (!state.decision) return;
  renderContractPoster(state.decision, lang(), els.certCanvas);
  downloadCanvas(els.certCanvas, contractFileName(state.decision));
}

/* -------------------------------------------------------------------------- */
/* Confirm dialog                                                              */
/* -------------------------------------------------------------------------- */

function askConfirm({ title, body, okLabel }) {
  return new Promise((resolve) => {
    ui.confirmResolve = resolve;
    els.confirmTitle.textContent = title;
    els.confirmBody.textContent = body;
    els.confirmOkBtn.textContent = okLabel;
    els.confirmDialog.returnValue = '';
    if (!els.confirmDialog.open) els.confirmDialog.showModal();
  });
}

/* -------------------------------------------------------------------------- */
/* Language                                                                    */
/* -------------------------------------------------------------------------- */

function setLanguage(next) {
  if (next !== 'zh' && next !== 'en') return;
  if (state.lang === next) return;
  let draft = null;
  if (els.contractDialog.open) draft = captureContractDraft();
  state.lang = next;
  persist();
  els.toastStack.innerHTML = '';
  if (draft) ui.contractDraft = draft;
  paint({ staticCopy: true });
  if (els.wishDialog.open) refreshWishDialogLang();
  if (els.contractDialog.open) {
    renderContractDialogFields(ui.contractDraft || captureContractDraft());
    if (ui.contractErrorKey && !els.contractError.hidden) els.contractError.textContent = tr(ui.contractErrorKey);
  }
  if (els.coinDialog.open) renderCoinDialog();
  if (els.certDialog.open && state.decision) renderContractPoster(state.decision, lang(), els.certCanvas);
  if (els.termsDialog.open) syncTermsDialog();
  if (els.birthDialog.open && ui.birthErrorKey && !els.birthError.hidden) {
    els.birthError.textContent = legacy(ui.birthErrorKey);
  }
  if (els.copyDialog.open && state.decision) els.copyText.value = buildContractText(state.decision, lang());
  toast(tr(next === 'en' ? 'toast.langEn' : 'toast.langZh'));
}

/* -------------------------------------------------------------------------- */
/* Optional oracle: consent-gated Four Pillars + Mei Hua hexagram             */
/* (ported from v2.1, kept isolated from the decision ledger)                */
/* -------------------------------------------------------------------------- */

const LUNAR_MONTH_ORD_EN = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
const TRIGRAM_BY_NAME = Object.fromEntries(Object.values(TRIGRAMS).map((t) => [t.nameZh, t]));
const BIRTH_ERROR_KEYS = {
  required: 'div.birthErrorRequired',
  invalid: 'div.birthErrorInvalid',
  range: 'div.birthErrorRange',
  future: 'div.birthErrorFuture',
  time: 'div.birthErrorTime',
};

function elementLabel(index) {
  return lang() === 'zh' ? ELEMENTS_ZH[index] : ELEMENTS_EN[index];
}

function hourLabel(branchIndex) {
  return legacy('div.hourName', {
    branch: lang() === 'zh' ? BRANCHES[branchIndex] : BRANCHES_EN[branchIndex],
  });
}

function trigramCaption(nameZh, withNature = false) {
  const t = TRIGRAM_BY_NAME[nameZh];
  if (!t) return nameZh;
  if (lang() === 'zh') return withNature ? `${t.nameZh}（${t.natureZh}）` : `${t.nameZh} ${t.symbol}`;
  return withNature ? `${t.nameEn} (${t.natureEn})` : `${t.nameEn} ${t.symbol}`;
}

function trigramRoleLabel(nameZh) {
  const t = TRIGRAM_BY_NAME[nameZh];
  if (!t) return nameZh;
  return lang() === 'zh' ? `${t.nameZh} ${t.symbol}` : `${t.nameEn} ${t.symbol}`;
}

function oracleWheel() {
  const glyphs = Object.values(TRIGRAMS)
    .map((t, idx) => `<span class="oracle-glyph" style="--i:${idx}">${t.symbol}</span>`)
    .join('');
  return `<div class="oracle-wheel" aria-hidden="true">
    <span class="oracle-ring"></span>
    <span class="oracle-orbit"></span>
    ${glyphs}
    <span class="oracle-center">☯</span>
  </div>`;
}

function renderOracleLocked() {
  return `<article class="oracle-card oracle-lock" data-oracle-state="locked">
    <div class="oracle-lock-copy">
      <span class="oracle-badge is-off">${esc(legacy('div.lockedBadge'))}</span>
      <h3>${esc(legacy('div.lockedTitle'))}</h3>
      <p class="oracle-body">${esc(legacy('div.lockedBody'))}</p>
      <ul class="oracle-points">
        <li>${esc(legacy('div.lockedPoint1'))}</li>
        <li>${esc(legacy('div.lockedPoint2'))}</li>
        <li>${esc(legacy('div.lockedPoint3'))}</li>
      </ul>
      <div class="oracle-actions">
        <button type="button" class="btn btn-cinnabar" data-action="oracle-open-terms">${esc(legacy('div.openTerms'))}</button>
      </div>
    </div>
    <div class="oracle-art">${oracleWheel()}</div>
  </article>`;
}

function renderOracleReady() {
  const consentAt = fmtDate(state.divination.consentAt, 'long', lang());
  return `<article class="oracle-card oracle-ready" data-oracle-state="ready">
    <div class="oracle-lock-copy">
      <span class="oracle-badge is-on">${esc(legacy('div.enabledBadge'))}</span>
      <h3>${esc(legacy('div.enabledTitle'))}</h3>
      <p class="oracle-body">${esc(legacy('div.enabledBody'))}</p>
      <p class="oracle-consent">${esc(legacy('div.consentRecorded', { date: consentAt }))}</p>
      <div class="oracle-actions">
        <button type="button" class="btn btn-cinnabar" data-action="oracle-fill-birth">${esc(legacy('div.fillBirth'))}</button>
        <button type="button" class="btn btn-ghost" data-action="oracle-open-terms">${esc(legacy('div.viewTerms'))}</button>
        <button type="button" class="btn btn-ghost-danger" data-action="oracle-off">${esc(legacy('div.turnOff'))}</button>
      </div>
    </div>
    <div class="oracle-art oracle-art-sm">${oracleWheel()}</div>
  </article>`;
}

function renderHexLines(binary, movingLine = null) {
  let html = '';
  for (let pos = 6; pos >= 1; pos -= 1) {
    const yang = binary[pos - 1] === '1';
    const moving = movingLine === pos;
    html += `<span class="hex-line ${yang ? 'is-yang' : 'is-yin'}${moving ? ' is-moving' : ''}"><b></b>${
      yang ? '' : '<b></b>'
    }</span>`;
  }
  return html;
}

function renderHexPanel(labelKey, hex, movingLine = null) {
  const isZh = lang() === 'zh';
  const name = isZh ? hex.fullNameZh : hex.nameEn;
  const numberLine = isZh ? `第 ${hex.number} 卦` : `Hexagram ${hex.number}`;
  const judgment = isZh ? hex.judgmentZh : hex.judgmentEn;
  const trigramLine = legacy('div.trigramSummary', {
    upper: trigramCaption(hex.upperZh, true),
    lower: trigramCaption(hex.lowerZh, true),
  });
  return `<article class="hex-panel${movingLine ? ' is-primary' : ''}">
    <div class="hex-panel-head">
      <span class="hex-panel-label">${esc(legacy(labelKey))}</span>
      <span class="hex-panel-number">${esc(numberLine)}</span>
    </div>
    <div class="hex-figure">
      <span class="hex-symbol" aria-hidden="true">${hex.symbol}</span>
      <div class="hex-lines" aria-hidden="true">${renderHexLines(hex.binary, movingLine)}</div>
      <div class="hex-name-wrap">
        <strong class="hex-name">${esc(name)}</strong>
        <span class="hex-trigram-line">${esc(trigramLine)}</span>
      </div>
    </div>
    <p class="hex-judgment"><span class="hex-judgment-label">${esc(legacy('div.judgment'))}</span>${esc(judgment)}</p>
  </article>`;
}

function renderBaziCard(bazi) {
  const isZh = lang() === 'zh';
  const lunar = bazi.lunar;
  const yearGz = isZh
    ? `${STEMS[lunar.yearStem]}${BRANCHES[lunar.yearBranch]}`
    : `${STEMS_EN[lunar.yearStem]}-${BRANCHES_EN[lunar.yearBranch]}`;
  const monthText = isZh
    ? lunar.monthNameZh
    : `${lunar.isLeap ? 'Leap ' : ''}${LUNAR_MONTH_ORD_EN[lunar.lunarMonth - 1]} month`;
  const dayText = isZh ? lunar.dayNameZh : String(lunar.lunarDay);
  const animal = isZh ? ANIMALS_ZH[lunar.yearBranch] : ANIMALS_EN[lunar.yearBranch];
  const dateText = fmtDate(`${bazi.input.date}T12:00:00+08:00`, 'long', lang()) || bazi.input.date;
  const lunarLine = legacy('div.lunarLine', {
    date: dateText,
    year: yearGz,
    month: monthText,
    day: dayText,
    animal,
  });
  const pillarDefs = [
    ['year', 'div.yearPillar'],
    ['month', 'div.monthPillar'],
    ['day', 'div.dayPillar'],
    ['hour', 'div.hourPillar'],
  ];
  const pillarsHtml = pillarDefs
    .map(([key, labelKey]) => {
      const p = bazi.pillars[key];
      if (!p.known) {
        return `<div class="pillar is-unknown">
          <span class="pillar-label">${esc(legacy(labelKey))}</span>
          <strong class="pillar-gz">${esc(legacy('div.hourUnknown'))}</strong>
          <span class="pillar-el">—</span>
          <span class="pillar-nayin">—</span>
        </div>`;
      }
      const big = isZh ? p.ganZhiZh : p.ganZhiEn;
      const naYin = isZh ? p.naYinZh : p.naYinEn;
      return `<div class="pillar">
        <span class="pillar-label">${esc(legacy(labelKey))}</span>
        <strong class="pillar-gz">${esc(big)}</strong>
        <span class="pillar-el">${esc(elementLabel(p.stemElement))} · ${esc(elementLabel(p.branchElement))}</span>
        <span class="pillar-nayin">${esc(legacy('div.naYin', { value: naYin }))}</span>
      </div>`;
    })
    .join('');
  const dayMaster = isZh
    ? { stem: bazi.dayMaster.stemZh, element: bazi.dayMaster.elementZh }
    : { stem: bazi.dayMaster.stemEn, element: bazi.dayMaster.elementEn };
  const masterChip = legacy('div.dayMaster', dayMaster);
  const meters = ELEMENT_KEYS.map((key) => {
    const count = bazi.fiveElements[key];
    const width = Math.max(0, Math.min(100, (count / 4) * 100));
    return `<div class="el-row">
      <span class="el-name">${esc(legacy(`div.el.${key}`))}</span>
      <span class="el-track"><i style="width:${width}%"></i></span>
      <span class="el-count">${count}</span>
    </div>`;
  }).join('');
  const missing = ELEMENT_KEYS.filter((key) => !bazi.fiveElements[key]).map((key) => legacy(`div.el.${key}`));
  const missingText = missing.length
    ? legacy('div.elementsMissing', { list: missing.join(isZh ? '、' : ', ') })
    : legacy('div.elementsComplete');
  const notes = [
    bazi.termBoundaryDay ? `<p class="oracle-note is-warn">${esc(legacy('div.termBoundaryWarn'))}</p>` : '',
    !bazi.hourKnown ? `<p class="oracle-note">${esc(legacy('div.hourUnknownNote'))}</p>` : '',
  ].join('');
  return `<article class="bazi-card">
    <div class="oracle-card-head">
      <div>
        <p class="section-kicker"><span class="sec-no">A</span><span>${esc(legacy('div.baziKicker'))}</span></p>
        <p class="lunar-line">${esc(lunarLine)}</p>
      </div>
      <span class="bazi-chip">${esc(masterChip)}</span>
    </div>
    <div class="pillars-grid">${pillarsHtml}</div>
    <div class="elements-block">
      <div class="elements-head">
        <span class="elements-title">${esc(legacy('div.fiveElements', { count: bazi.characterCount }))}</span>
        <span class="elements-note">${esc(missingText)}</span>
      </div>
      <div class="elements-grid">${meters}</div>
    </div>
    ${notes}
  </article>`;
}

function renderOracleReading(reading, d) {
  const isZh = lang() === 'zh';
  const hex = reading.hexagram;
  const bazi = reading.bazi;
  const n = hex.numbers;
  const consentAt = fmtDate(d.consentAt, 'long', lang());
  const recastBtn = d.birth.time
    ? ''
    : `<button type="button" class="btn btn-small btn-ghost" data-action="oracle-recast">${esc(legacy('div.recast'))}</button>`;
  const castFormula = legacy('div.castFormula', {
    yb: n.yearBranch,
    m: n.month,
    d: n.day,
    upperSum: n.upperSum,
    upper: trigramCaption(hex.trigrams.upper.nameZh),
    hb: n.hourBranch,
    lowerSum: n.lowerSum,
    lower: trigramCaption(hex.trigrams.lower.nameZh),
    moving: n.movingLine,
  });
  const fallbackLine = hex.hourFallback
    ? `<p class="oracle-note is-warn">${esc(
        legacy('div.castHourFallback', { hour: hourLabel(hex.castHourBranch), num: n.hourBranch }),
      )}</p>`
    : '';
  const tiYongLine = legacy('div.tiYongLine', {
    ti: trigramRoleLabel(hex.trigrams.ti.nameZh),
    el: legacy(`div.el.${hex.trigrams.ti.element}`),
    yong: trigramRoleLabel(hex.trigrams.yong.nameZh),
    el2: legacy(`div.el.${hex.trigrams.yong.element}`),
  });
  const changedYongLine = legacy('div.changedYongLine', {
    yong: trigramRoleLabel(hex.trigrams.changedYong.nameZh),
    el: legacy(`div.el.${hex.trigrams.changedYong.element}`),
  });
  const relOriginal = legacy(`div.rel.${hex.relations.original}`);
  const relChanged = legacy(`div.rel.${hex.relations.changed}`);
  const trendOriginal = legacy('div.trendOriginal', {
    rel: relOriginal,
    desc: legacy(`div.relDesc.${hex.relations.original}`),
  });
  const trendChanged = legacy('div.trendChanged', {
    rel: relChanged,
    desc: legacy(`div.relDesc.${hex.relations.changed}`),
  });
  const movingLineLabel = isZh ? hex.movingLine.labelZh : hex.movingLine.labelEn;
  const movingLineText = isZh ? hex.movingLine.textZh : hex.movingLine.textEn;

  let contextHtml = '';
  if (state.decision) {
    contextHtml = `<p class="oracle-context">${esc(legacy('div.contextDecision', { title: displayFrozenTitle(state.decision.wishId, state.decision.title, lang()) }))}</p>`;
  }

  return `<div class="oracle-result" data-oracle-state="reading" data-hex-number="${hex.original.number}" data-hour-fallback="${hex.hourFallback}">
    <div class="oracle-toolbar">
      <div class="oracle-status">
        <span class="oracle-badge is-on">${esc(legacy('div.activeBadge'))}</span>
        <span class="oracle-consent">${esc(legacy('div.consentRecorded', { date: consentAt }))}</span>
      </div>
      <div class="oracle-actions">
        ${recastBtn}
        <button type="button" class="btn btn-small btn-ghost" data-action="oracle-fill-birth">${esc(legacy('div.editBirth'))}</button>
        <button type="button" class="btn btn-small btn-ghost" data-action="oracle-open-terms">${esc(legacy('div.viewTerms'))}</button>
        <button type="button" class="btn btn-small btn-ghost-danger" data-action="oracle-off">${esc(legacy('div.turnOff'))}</button>
      </div>
    </div>
    ${renderBaziCard(bazi)}
    <article class="hex-card">
      <div class="oracle-card-head">
        <div>
          <p class="section-kicker"><span class="sec-no">B</span><span>${esc(legacy('div.hexKicker'))}</span></p>
          <p class="method-note">${esc(legacy('div.methodNote'))}</p>
        </div>
        <span class="oracle-badge is-quiet">${esc(legacy('div.localOnly'))}</span>
      </div>
      <div class="cast-formula">
        <p>${esc(castFormula)}</p>
        ${fallbackLine}
      </div>
      <div class="hex-grid">
        ${renderHexPanel('div.original', hex.original, hex.movingLine.position)}
        ${renderHexPanel('div.mutual', hex.mutual)}
        ${renderHexPanel('div.changed', hex.changed)}
      </div>
      <div class="moving-callout">
        <span class="moving-kicker">${esc(legacy('div.movingLine', { label: movingLineLabel }))}</span>
        <p class="moving-text">${esc(movingLineText)}</p>
      </div>
      <div class="tiyong-block">
        <div class="tiyong-roles">
          <span class="role-chip"><small>${esc(legacy('div.ti'))}</small><strong>${esc(tiYongLine)}</strong></span>
          <span class="role-chip is-changed"><small>${esc(legacy('div.changed'))}</small><strong>${esc(changedYongLine)}</strong></span>
        </div>
        <div class="tiyong-reading">
          <p class="relation-line"><span class="relation-pill">${esc(relOriginal)}</span>${esc(trendOriginal)}</p>
          <p class="relation-line"><span class="relation-pill is-secondary">${esc(relChanged)}</span>${esc(trendChanged)}</p>
        </div>
      </div>
    </article>
    <div class="oracle-foot">
      ${contextHtml}
      <p class="oracle-disclaimer">${esc(legacy('div.disclaimer'))}</p>
      <a class="oracle-back-link" href="#contract">${esc(legacy('div.backToLedger'))} <span aria-hidden="true">↑</span></a>
    </div>
  </div>`;
}

function renderDivination() {
  if (!els.oracleMount) return;
  const d = state.divination;
  if (!d || d.enabled !== true) {
    els.oracleMount.innerHTML = renderOracleLocked();
    return;
  }
  if (!d.birth) {
    els.oracleMount.innerHTML = renderOracleReady();
    return;
  }
  const reading = computeReading(d.birth, d.castAt || new Date().toISOString());
  if (!reading.ok) {
    els.oracleMount.innerHTML = renderOracleReady();
    return;
  }
  els.oracleMount.innerHTML = renderOracleReading(reading.value, d);
}

function syncTermsDialog() {
  const existing = Boolean(state.divination?.enabled);
  ui.termsExisting = existing;
  els.consentCheck.checked = existing;
  els.consentCheck.disabled = existing;
  els.agreeBtn.disabled = !existing;
  els.agreeBtn.textContent = legacy(existing ? 'div.termsDone' : 'div.termsAgree');
  els.termsDeclineBtn.hidden = existing;
}

function openOracleTerms() {
  syncTermsDialog();
  if (!els.termsDialog.open) els.termsDialog.showModal();
}

function openBirthDialog() {
  if (!state.divination?.enabled) {
    openOracleTerms();
    return;
  }
  const birth = state.divination.birth;
  els.birthDate.max = todayBeijingIso();
  els.birthDate.value = birth?.date || '';
  els.birthTime.value = birth?.time || '';
  ui.birthErrorKey = null;
  els.birthError.hidden = true;
  els.birthError.textContent = '';
  if (!els.birthDialog.open) els.birthDialog.showModal();
  setTimeout(() => els.birthDate.focus(), 30);
}

function showBirthError(key) {
  ui.birthErrorKey = key;
  els.birthError.textContent = legacy(key);
  els.birthError.hidden = false;
}

function recastOracle() {
  if (!state.divination?.enabled || !state.divination.birth) return;
  if (state.divination.birth.time) return;
  state.divination = { ...state.divination, castAt: new Date().toISOString() };
  persist();
  paint();
  toast(legacy('toast.divRecast'));
}

async function turnOffOracle() {
  if (!state.divination?.enabled) return;
  const ok = await askConfirm({
    title: legacy('confirm.divOff.title'),
    body: legacy('confirm.divOff.body'),
    okLabel: legacy('confirm.divOff.ok'),
  });
  if (!ok) return;
  state.divination = emptyDivination();
  persist();
  paint();
  toast(legacy('toast.divDisabled'));
}

/* -------------------------------------------------------------------------- */
/* Events                                                                      */
/* -------------------------------------------------------------------------- */

function bindEvents() {
  // Generic close buttons + backdrop dismissal.
  document.addEventListener('click', (event) => {
    const closer = event.target.closest('[data-close]');
    if (closer) {
      const dialog = document.getElementById(closer.dataset.close);
      if (dialog?.open) dialog.close();
    }
  });
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      if (dialog.id === 'confirmDialog') dialog.close('cancel');
      else dialog.close();
    });
  });

  // Action delegation.
  document.addEventListener('click', async (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'lang') {
      setLanguage(target.dataset.lang);
      return;
    }
    if (action.startsWith('oracle-')) return; // handled by oracleMount listener
    if (action.startsWith('coin-')) {
      if (action === 'coin-open') openCoin();
      else if (action === 'coin-flip') flipCoin();
      else if (action === 'coin-take') takeCoin(target.dataset.side);
      return;
    }
    switch (action) {
      case 'wish-new':
        event.preventDefault();
        openWishDialog();
        break;
      case 'wish-edit':
        openWishDialog(target.dataset.wishId);
        break;
      case 'wish-park':
        togglePark(target.dataset.wishId);
        break;
      case 'wish-delete':
        await deleteWish(target.dataset.wishId);
        break;
      case 'reset-sample':
        await confirmReset();
        break;
      case 'clear-all':
        await confirmClear();
        break;
      case 'duel-pick':
        pickDuel(target.dataset.wishId);
        break;
      case 'duel-restart':
        restartDuel();
        break;
      case 'open-contract':
        openContractDialog(target.dataset.mode || 'commit');
        break;
      case 'contract-poster':
        openCert();
        break;
      case 'contract-copy':
        await copyContract();
        break;
      case 'contract-change':
        await changeMind();
        break;
      case 'contract-review':
        await completeReview();
        break;
      default:
        break;
    }
  });

  // Resource inputs.
  const resourceMap = {
    resBudget: 'budget',
    resReserve: 'reserve',
    resHours: 'hours',
    resEnergy: 'energy',
  };
  Object.entries(resourceMap).forEach(([id, key]) => {
    const input = els[id];
    if (!input) return;
    input.addEventListener('input', () => {
      const raw = input.value.trim();
      const parsed = raw === '' ? (key === 'energy' ? 3 : 0) : Number(raw);
      state.resources = normalizeResources({
        ...state.resources,
        [key]: Number.isFinite(parsed) ? parsed : key === 'energy' ? 3 : 0,
      });
      state.duel = syncDuel(state.duel, state.wishes, state.resources);
      persist();
      renderAll();
    });
    input.addEventListener('blur', () => syncResourceInputs());
  });

  // Wish dialog.
  els.wishForm.addEventListener('submit', submitWishForm);
  els.wishForm.addEventListener('input', () => {
    if (!els.wishError.hidden) clearWishError();
  });
  els.wishForm.addEventListener('change', () => {
    if (!els.wishError.hidden) clearWishError();
  });

  // Contract dialog.
  els.contractForm.addEventListener('submit', submitContractForm);
  els.contractDialogBody.addEventListener('change', (event) => {
    if (event.target.name === 'contractMode') {
      const mode = event.target.value === 'probe' ? 'probe' : 'commit';
      if (ui.contractDraft) ui.contractDraft.mode = mode;
      els.contractDialogBody.querySelectorAll('.mode-option').forEach((label) => {
        const radio = label.querySelector('input');
        label.classList.toggle('is-selected', radio?.checked);
      });
      const probeField = document.getElementById('contractProbeField');
      if (probeField) probeField.hidden = mode !== 'probe';
      if (!els.contractError.hidden) clearContractError();
    }
  });
  els.contractDialogBody.addEventListener('input', () => {
    if (!els.contractError.hidden) clearContractError();
  });

  // Confirm dialog.
  els.confirmDialog.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-confirm]');
    if (!btn) return;
    const ok = btn.dataset.confirm === 'ok';
    els.confirmDialog.close(ok ? 'ok' : 'cancel');
  });
  els.confirmDialog.addEventListener('close', () => {
    const resolve = ui.confirmResolve;
    ui.confirmResolve = null;
    const ok = els.confirmDialog.returnValue === 'ok';
    els.confirmDialog.returnValue = '';
    if (resolve) resolve(ok);
  });

  // Poster dialog buttons.
  $('downloadCertBtn')?.addEventListener('click', downloadContractPoster);
  $('copyRecordBtn')?.addEventListener('click', copyContract);

  // Oracle dialogs / consent gate.
  if (els.oracleMount) {
    els.oracleMount.addEventListener('click', async (event) => {
      const btn = event.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'oracle-open-terms') openOracleTerms();
      else if (action === 'oracle-fill-birth') openBirthDialog();
      else if (action === 'oracle-off') await turnOffOracle();
      else if (action === 'oracle-recast') recastOracle();
    });
  }

  els.consentCheck.addEventListener('change', () => {
    if (!ui.termsExisting) els.agreeBtn.disabled = !els.consentCheck.checked;
  });

  els.agreeBtn.addEventListener('click', () => {
    if (ui.termsExisting) {
      els.termsDialog.close();
      return;
    }
    if (!els.consentCheck.checked) return;
    state.divination = {
      enabled: true,
      consentVersion: DIVINATION_TERMS_VERSION,
      consentAt: new Date().toISOString(),
      birth: null,
      castAt: null,
    };
    persist();
    els.termsDialog.close();
    paint();
    toast(legacy('toast.divEnabled'));
    openBirthDialog();
  });

  els.termsDialog.addEventListener('close', () => {
    ui.termsExisting = false;
    els.consentCheck.disabled = false;
    els.consentCheck.checked = Boolean(state.divination?.enabled);
    els.agreeBtn.disabled = !state.divination?.enabled;
  });

  els.birthForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!state.divination?.enabled) {
      els.birthDialog.close();
      openOracleTerms();
      return;
    }
    const result = normalizeBirth({ date: els.birthDate.value, time: els.birthTime.value });
    if (!result.ok) {
      showBirthError(BIRTH_ERROR_KEYS[result.error] || 'div.birthErrorInvalid');
      if (result.error === 'time') els.birthTime.focus();
      else els.birthDate.focus();
      return;
    }
    state.divination = {
      ...state.divination,
      birth: result.value,
      castAt: new Date().toISOString(),
    };
    ui.birthErrorKey = null;
    els.birthError.hidden = true;
    els.birthDialog.close();
    persist();
    paint();
    toast(legacy('toast.divBirthSaved'));
    scrollToEl(document.getElementById('divination'));
  });

  [els.birthDate, els.birthTime].forEach((input) => {
    input?.addEventListener('input', () => {
      if (els.birthError.hidden) return;
      els.birthError.hidden = true;
      ui.birthErrorKey = null;
    });
  });
}

/* -------------------------------------------------------------------------- */
/* Init                                                                        */
/* -------------------------------------------------------------------------- */

bindEvents();
paint({ staticCopy: true });
persist();