import { applyI18n, t } from './i18n.js';
import { getCopy } from './copy.js';
import {
  analyzePool,
  comparePair,
  toggleCompare,
  coinFlip,
  buildDecisionRecordText,
  normalizeResources,
  normalizeWish,
} from './ledger.js';
import {
  createDefaultWishDraft,
  displayWishTitle,
  displayWishNeed,
} from './sample-data.js';
import { loadState, saveState, resetSampleState, emptyDivination } from './storage.js';
import { renderCertificate, downloadCanvas } from './poster.js';
import { fmtMoney, fmtSignedMoney, fmtDate } from './format.js';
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

let state = loadState();
let analysis = analyzePool(state.wishes, state.resources, state.lang);
const ui = {
  editingWishId: null,
  decisionWishId: null,
  draftCategory: 'experience',
  coin: null,
  termsExisting: false,
  birthErrorKey: null,
};

const els = {
  langSwitch: document.getElementById('langSwitch'),
  headerAddBtn: document.getElementById('headerAddBtn'),
  sideAddBtn: document.getElementById('sideAddBtn'),
  heroSampleBtn: document.getElementById('heroSampleBtn'),
  heroCount: document.getElementById('heroCount'),
  heroBudget: document.getElementById('heroBudget'),
  heroTime: document.getElementById('heroTime'),
  budgetInput: document.getElementById('budgetInput'),
  budgetRange: document.getElementById('budgetRange'),
  hoursInput: document.getElementById('hoursInput'),
  hoursRange: document.getElementById('hoursRange'),
  energyInput: document.getElementById('energyInput'),
  energyOut: document.getElementById('energyOut'),
  poolPulse: document.getElementById('poolPulse'),
  resetSampleBtn: document.getElementById('resetSampleBtn'),
  clearBtn: document.getElementById('clearBtn'),
  results: document.getElementById('verdict'),
  wishDialog: document.getElementById('wishDialog'),
  wishForm: document.getElementById('wishForm'),
  wishDialogTitle: document.getElementById('wishDialogTitle'),
  wishTitle: document.getElementById('wishTitle'),
  wishTitleError: document.getElementById('wishTitleError'),
  wishCategoryChips: document.getElementById('wishCategoryChips'),
  wishMoney: document.getElementById('wishMoney'),
  wishHours: document.getElementById('wishHours'),
  wishEnergy: document.getElementById('wishEnergy'),
  wishEnergyOut: document.getElementById('wishEnergyOut'),
  wishNeed: document.getElementById('wishNeed'),
  wishSubmitBtn: document.getElementById('wishSubmitBtn'),
  decisionDialog: document.getElementById('decisionDialog'),
  decisionForm: document.getElementById('decisionForm'),
  decisionSummary: document.getElementById('decisionSummary'),
  decisionReason: document.getElementById('decisionReason'),
  certDialog: document.getElementById('certDialog'),
  certCanvas: document.getElementById('certCanvas'),
  downloadCertBtn: document.getElementById('downloadCertBtn'),
  copyRecordBtn: document.getElementById('copyRecordBtn'),
  copyDialog: document.getElementById('copyDialog'),
  copyTitle: document.getElementById('copyTitle'),
  copyText: document.getElementById('copyText'),
  confirmDialog: document.getElementById('confirmDialog'),
  confirmTitle: document.getElementById('confirmTitle'),
  confirmBody: document.getElementById('confirmBody'),
  confirmOkBtn: document.getElementById('confirmOkBtn'),
  oracleMount: document.getElementById('oracleMount'),
  termsDialog: document.getElementById('divinationTermsDialog'),
  consentCheck: document.getElementById('divinationConsentCheck'),
  agreeBtn: document.getElementById('divinationAgreeBtn'),
  termsDeclineBtn: document.getElementById('divinationTermsDeclineBtn'),
  birthDialog: document.getElementById('divinationBirthDialog'),
  birthForm: document.getElementById('divinationBirthForm'),
  birthDate: document.getElementById('divinationBirthDate'),
  birthTime: document.getElementById('divinationBirthTime'),
  birthError: document.getElementById('divinationBirthError'),
  birthSubmitBtn: document.getElementById('divinationBirthSubmitBtn'),
  toastStack: document.getElementById('toastStack'),
};

const esc = (value = '') =>
  String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const lang = () => (state.lang === 'en' ? 'en' : 'zh');
const tr = (key, vars) => t(lang(), key, vars);
const copy = () => getCopy(lang());
const money = (value) => `¥${fmtMoney(value, lang())}`;
const signedMoney = (value) => fmtSignedMoney(value, lang());
const hours = (value) => tr('unit.hours', { n: value });
const energyShort = (value) => tr('unit.energyShort', { n: value });
const signedHours = (value) => `${value < 0 ? '-' : ''}${hours(Math.abs(value))}`;
const signedEnergy = (value) => `${value < 0 ? '-' : ''}${energyShort(Math.abs(value))}`;
const listSep = () => (lang() === 'en' ? ', ' : '、');

function catLabel(category) {
  return copy().categories[category]?.label || category;
}

function wishTitle(wish) {
  return displayWishTitle(wish, lang());
}

function wishNeed(wish) {
  return displayWishNeed(wish, lang());
}

function available() {
  return {
    money: analysis.resources.budget,
    hours: analysis.resources.hours,
    energy: analysis.resources.energy,
  };
}

function exceedsDetail(cost, limit) {
  const parts = [];
  if (cost.money > limit.money) parts.push(money(cost.money - limit.money));
  if (cost.hours > limit.hours) parts.push(hours(cost.hours - limit.hours));
  if (cost.energy > limit.energy) parts.push(energyShort(cost.energy - limit.energy));
  return parts.join(' · ');
}

function overDetail(over) {
  const parts = [];
  if (over.money > 0) parts.push(money(over.money));
  if (over.hours > 0) parts.push(hours(over.hours));
  if (over.energy > 0) parts.push(energyShort(over.energy));
  return parts.join(' · ');
}

function toast(message) {
  if (!els.toastStack) return;
  while (els.toastStack.children.length >= 3) els.toastStack.firstElementChild.remove();
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  els.toastStack.appendChild(node);
  setTimeout(() => {
    node.classList.add('is-leaving');
    setTimeout(() => node.remove(), 280);
  }, 2800);
}

function askConfirm({ title, body, confirmLabel }) {
  return new Promise((resolve) => {
    let settled = false;
    const cleanup = () => {
      els.confirmOkBtn.removeEventListener('click', onOk);
      els.confirmDialog.removeEventListener('click', onCancelClick);
      els.confirmDialog.removeEventListener('click', onBackdrop);
      els.confirmDialog.removeEventListener('cancel', onCancelKey);
    };
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (els.confirmDialog.open) els.confirmDialog.close();
      resolve(ok);
    };
    const onOk = () => finish(true);
    const onCancelClick = (event) => {
      if (event.target.closest('[data-confirm="cancel"]')) finish(false);
    };
    const onBackdrop = (event) => {
      if (event.target === els.confirmDialog) finish(false);
    };
    const onCancelKey = (event) => {
      event.preventDefault();
      finish(false);
    };
    els.confirmTitle.textContent = title;
    els.confirmBody.textContent = body;
    els.confirmOkBtn.textContent = confirmLabel;
    els.confirmOkBtn.addEventListener('click', onOk);
    els.confirmDialog.addEventListener('click', onCancelClick);
    els.confirmDialog.addEventListener('click', onBackdrop);
    els.confirmDialog.addEventListener('cancel', onCancelKey);
    els.confirmDialog.showModal();
  });
}

function updateLangButtons() {
  els.langSwitch.querySelectorAll('.lang-btn').forEach((btn) => {
    const active = btn.dataset.lang === lang();
    btn.setAttribute('aria-pressed', String(active));
  });
}

function syncResourceInputs(skip = null) {
  if (skip !== 'budgetInput') els.budgetInput.value = state.resources.budget;
  if (skip !== 'budgetRange') els.budgetRange.value = Math.min(30000, state.resources.budget);
  if (skip !== 'hoursInput') els.hoursInput.value = state.resources.hours;
  if (skip !== 'hoursRange') els.hoursRange.value = Math.min(120, state.resources.hours);
  if (skip !== 'energyInput') els.energyInput.value = state.resources.energy;
  els.energyOut.textContent = String(state.resources.energy);
}

function renderHero() {
  els.heroCount.textContent = String(state.wishes.length);
  els.heroBudget.textContent = money(analysis.resources.budget);
  els.heroTime.textContent = hours(analysis.resources.hours);
}

function renderPulse() {
  if (!state.wishes.length) {
    els.poolPulse.innerHTML = `<p class="pulse-empty">${esc(tr('pulse.empty'))}</p>`;
    return;
  }
  const over = analysis.overage;
  const hasOver = over.money > 0 || over.hours > 0 || over.energy > 0;
  els.poolPulse.innerHTML = `
    <p class="pulse-head">${esc(tr('pulse.total', { count: state.wishes.length }))}</p>
    <div class="pulse-metrics">
      <span>${esc(tr('pulse.moneyLabel'))} ${esc(money(analysis.totals.money))}</span>
      <span>${esc(tr('pulse.hoursLabel'))} ${esc(hours(analysis.totals.hours))}</span>
      <span>${esc(tr('pulse.energyLabel'))} ${esc(energyShort(analysis.totals.energy))}</span>
    </div>
    <p class="pulse-status ${hasOver ? 'is-over' : 'is-fit'}">${
      hasOver ? `${esc(tr('pulse.over'))} ${esc(overDetail(over))}` : esc(tr('pulse.fit'))
    }</p>`;
}

function fitsAlongText(item) {
  if (!item.fitsAlong.length) return tr('ledger.fitsAlongNone');
  const names = item.fitsAlong
    .map((id) => {
      const wish = analysis.byId[id]?.wish;
      return wish ? wishTitle(wish) : '';
    })
    .filter(Boolean);
  const limit = 3;
  let list = names.slice(0, limit).join(listSep());
  if (names.length > limit) {
    list += lang() === 'en' ? ` +${names.length - limit} more` : ` 等 ${names.length} 个`;
  }
  return tr('ledger.fitsAlong', { list });
}

function renderDecisionBanner() {
  if (!state.decision) return '';
  const item = analysis.byId[state.decision.wishId];
  if (!item) return '';
  const reason = state.decision.reason;
  const date = fmtDate(state.decision.lockedAt, 'long', lang());
  return `
    <div class="decision-banner">
      <div class="decision-banner-copy">
        <p class="section-kicker"><span class="sec-no">✓</span><span>${esc(tr('decision.bannerKicker'))}</span></p>
        <h3>${esc(tr('decision.bannerTitle', { title: wishTitle(item.wish) }))}</h3>
        <p class="decision-banner-meta">${esc(tr('decision.bannerMeta', { date }))} · ${
          reason ? esc(tr('decision.bannerReason', { reason })) : esc(tr('decision.noReason'))
        }</p>
      </div>
      <div class="decision-banner-actions">
        <button type="button" class="btn btn-small btn-cinnabar" data-action="open-record">${esc(tr('decision.view'))}</button>
        <button type="button" class="btn btn-small btn-ghost" data-action="unlock">${esc(tr('decision.change'))}</button>
      </div>
    </div>`;
}

function renderSummary() {
  const over = analysis.overage;
  const hasOver = over.money > 0 || over.hours > 0 || over.energy > 0;
  const title = hasOver
    ? tr('ledger.summaryOverTitle')
    : tr('ledger.summaryFitTitle', { count: state.wishes.length });
  const sub = hasOver ? tr('ledger.summaryOverSub', { detail: overDetail(over) }) : tr('ledger.summaryFitSub');
  const meters = [
    {
      label: tr('pulse.moneyLabel'),
      total: analysis.totals.money,
      cap: analysis.resources.budget,
      value: `${money(analysis.totals.money)} / ${money(analysis.resources.budget)}`,
      fmt: money,
    },
    {
      label: tr('pulse.hoursLabel'),
      total: analysis.totals.hours,
      cap: analysis.resources.hours,
      value: `${hours(analysis.totals.hours)} / ${hours(analysis.resources.hours)}`,
      fmt: (n) => hours(n),
    },
    {
      label: tr('pulse.energyLabel'),
      total: analysis.totals.energy,
      cap: analysis.resources.energy,
      value: `${energyShort(analysis.totals.energy)} / ${energyShort(analysis.resources.energy)}`,
      fmt: energyShort,
    },
  ];
  return `
    <section class="ledger-summary ${hasOver ? 'is-over' : 'is-fit'}">
      <div class="summary-main">
        <p class="section-kicker"><span class="sec-no">02</span><span>${esc(tr('ledger.summaryKicker'))}</span></p>
        <h2>${esc(title)}</h2>
        <p class="summary-sub">${esc(sub)}</p>
      </div>
      <div class="summary-meters">
        ${meters
          .map((m) => {
            const isOver = m.total > m.cap;
            const pct = m.cap > 0 ? Math.min(100, Math.round((m.total / m.cap) * 100)) : m.total > 0 ? 100 : 0;
            return `<div class="res-meter ${isOver ? 'is-over' : ''}">
              <div class="res-meter-head"><span>${esc(m.label)}</span><strong>${esc(m.value)}</strong></div>
              <div class="res-meter-track"><i style="width:${pct}%"></i></div>
            </div>`;
          })
          .join('')}
      </div>
    </section>`;
}

function renderWishRow(item, index) {
  const wish = item.wish;
  const id = wish.id;
  const slot = state.compare.indexOf(id);
  const isCompared = slot >= 0;
  const isChosen = state.decision?.wishId === id;
  const compareLabel = slot === 0 ? tr('ledger.compareA') : slot === 1 ? tr('ledger.compareB') : tr('ledger.compareAdd');
  const need = wishNeed(wish);
  const perHour =
    item.perHour !== null ? tr('ledger.perHour', { money: money(Math.round(item.perHour)) }) : tr('ledger.noTime');
  const badge = item.fits
    ? `<span class="tag tag-ok">${esc(tr('ledger.fitsBadge'))}</span>`
    : `<span class="tag tag-warn">${esc(tr('ledger.exceedsBadge'))} · ${esc(exceedsDetail(item.cost, available()))}</span>`;
  const leftHtml = item.fits
    ? `<strong>${esc(signedMoney(item.remaining.money))} · ${esc(signedHours(item.remaining.hours))} · ${esc(
        signedEnergy(item.remaining.energy),
      )}</strong><p>${esc(fitsAlongText(item))}</p>`
    : `<strong>${esc(tr('ledger.leftNone'))}</strong>`;
  return `
    <article class="trade-row ${isCompared ? 'is-compared' : ''} ${isChosen ? 'is-chosen' : ''}" data-id="${esc(id)}">
      <div class="trade-main">
        <div class="trade-title-line">
          ${isCompared ? `<span class="trade-slot">${slot === 0 ? 'A' : 'B'}</span>` : `<span class="trade-no">${String(index + 1).padStart(2, '0')}</span>`}
          <h3 class="trade-title">${esc(wishTitle(wish))}</h3>
          <span class="tag">${esc(catLabel(wish.category))}</span>
          ${isChosen ? `<span class="tag tag-ink">${esc(tr('ledger.chosen'))}</span>` : ''}
          ${badge}
        </div>
        <p class="trade-need">${esc(tr('ledger.needPrefix'))}${need ? esc(need) : `<em>${esc(tr('ledger.noNeed'))}</em>`}</p>
        <div class="trade-costs">
          <div class="cost-chip"><small>${esc(tr('compare.money'))}</small><strong>${esc(money(item.cost.money))}</strong></div>
          <div class="cost-chip"><small>${esc(tr('compare.hours'))}</small><strong>${esc(hours(item.cost.hours))}</strong></div>
          <div class="cost-chip"><small>${esc(tr('compare.energy'))}</small><strong>${esc(energyShort(item.cost.energy))}</strong></div>
          <span class="cost-per-hour">${esc(perHour)}</span>
        </div>
      </div>
      <div class="trade-side">
        <div class="left-box ${item.fits ? '' : 'is-over'}">
          <span class="left-label">${esc(tr('ledger.leftLabel'))}</span>
          ${leftHtml}
        </div>
        <div class="trade-actions">
          <button type="button" class="btn btn-small ${isCompared ? 'btn-ink' : 'btn-ghost'}" data-action="toggle-compare">${esc(compareLabel)}</button>
          <button type="button" class="btn btn-small btn-ghost" data-action="edit">${esc(tr('ledger.edit'))}</button>
          <button type="button" class="btn btn-small btn-ghost-danger" data-action="delete">${esc(tr('ledger.delete'))}</button>
          <button type="button" class="btn btn-small btn-cinnabar" data-action="choose">${esc(isChosen ? tr('ledger.chosen') : tr('ledger.choose'))}</button>
        </div>
      </div>
    </article>`;
}

function deltaText(kind, diff, formatAbs) {
  if (Math.abs(diff) < 0.0001) return tr('compare.same');
  const side = diff > 0 ? tr('compare.a') : tr('compare.b');
  const other = diff > 0 ? tr('compare.b') : tr('compare.a');
  return tr(`compare.more${kind}`, { side, other, value: formatAbs(Math.abs(diff)) });
}

function renderCompare() {
  const [aId, bId] = state.compare;
  const pair = comparePair(analysis, aId, bId);
  if (!pair) {
    const chosenNames = state.compare
      .map((id) => analysis.byId[id]?.wish)
      .filter(Boolean)
      .map((wish) => `<span class="compare-chip">${esc(wishTitle(wish))}</span>`)
      .join('');
    return `
      <section class="compare-panel is-empty">
        <div class="compare-head">
          <div>
            <p class="section-kicker"><span class="sec-no">VS</span><span>${esc(tr('ledger.compareKicker'))}</span></p>
            <h3>${esc(tr('ledger.compareTitle'))}</h3>
          </div>
        </div>
        <p class="compare-prompt">${esc(tr('ledger.comparePrompt'))}</p>
        ${chosenNames ? `<div class="compare-chips">${chosenNames}</div>` : ''}
      </section>`;
  }

  const { a, b } = pair;
  const catA = catLabel(a.wish.category);
  const catB = catLabel(b.wish.category);
  const slotCol = (item, slot, category) => {
    const after = item.fits
      ? `<strong>${esc(
          tr('compare.remaining', {
            money: signedMoney(item.remaining.money),
            hours: signedHours(item.remaining.hours),
            energy: signedEnergy(item.remaining.energy),
          }),
        )}</strong><p>${esc(fitsAlongText(item))}</p>`
      : `<strong>${esc(tr('ledger.leftNone'))}</strong>`;
    return `
      <div class="compare-col compare-${slot.toLowerCase()}">
        <div class="compare-col-top">
          <span class="compare-slot">${slot}</span>
          <span class="tag">${esc(category)}</span>
          ${item.fits ? '' : `<span class="tag tag-warn">${esc(tr('compare.overLabel', { detail: exceedsDetail(item.cost, available()) }))}</span>`}
        </div>
        <h4>${esc(wishTitle(item.wish))}</h4>
        <p class="compare-need">${esc(wishNeed(item.wish) || tr('ledger.noNeed'))}</p>
        <ul class="compare-facts">
          <li><span>${esc(tr('compare.money'))}</span><strong>${esc(money(item.cost.money))}</strong></li>
          <li><span>${esc(tr('compare.hours'))}</span><strong>${esc(hours(item.cost.hours))}</strong></li>
          <li><span>${esc(tr('compare.energy'))}</span><strong>${esc(energyShort(item.cost.energy))}</strong></li>
          <li><span>${esc(tr('compare.perHour'))}</span><strong>${esc(
            item.perHour !== null ? money(Math.round(item.perHour)) : tr('ledger.noTime'),
          )}</strong></li>
        </ul>
        <div class="compare-after">
          <span class="left-label">${esc(tr('compare.after'))}</span>
          ${after}
        </div>
      </div>`;
  };

  const deltaChips = [
    `<span class="delta-chip">${esc(deltaText('Money', pair.delta.money, money))}</span>`,
    `<span class="delta-chip">${esc(deltaText('Hours', pair.delta.hours, hours))}</span>`,
    `<span class="delta-chip">${esc(deltaText('Energy', pair.delta.energy, energyShort))}</span>`,
    pair.perHour.diff !== null
      ? `<span class="delta-chip">${esc(deltaText('PerHour', pair.perHour.diff, (n) => money(Math.round(n))))}</span>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const insight = pair.sameCategory
    ? tr('compare.sameCategory', { category: catA })
    : tr('compare.diffCategory', { catA, catB });

  let togetherText;
  if (pair.togetherFits) {
    togetherText = tr('compare.togetherFits', {
      total: `${money(pair.sum.money)} · ${hours(pair.sum.hours)} · ${energyShort(pair.sum.energy)}`,
      remaining: `${signedMoney(pair.togetherRemaining.money)} · ${signedHours(pair.togetherRemaining.hours)} · ${signedEnergy(pair.togetherRemaining.energy)}`,
    });
  } else {
    togetherText = tr('compare.togetherOver', { detail: exceedsDetail(pair.sum, available()) });
  }

  const pairKey = `${a.wish.id}|${b.wish.id}`;
  const coinActive = ui.coin && ui.coin.pairKey === pairKey;
  const coinResult = coinActive
    ? (() => {
        const winner = ui.coin.side === 'a' ? a : b;
        return `<div class="coin-result" role="status">
          <p class="coin-landed">${esc(tr('compare.coinResult', { side: ui.coin.side.toUpperCase(), title: wishTitle(winner.wish) }))}</p>
          <p class="coin-ask">${esc(tr('compare.coinAsk'))}</p>
        </div>`;
      })()
    : '';

  return `
    <section class="compare-panel">
      <div class="compare-head">
        <div>
          <p class="section-kicker"><span class="sec-no">VS</span><span>${esc(tr('ledger.compareKicker'))}</span></p>
          <h3>${esc(tr('ledger.compareTitle'))}</h3>
        </div>
        <button type="button" class="link-btn" data-action="clear-compare">${esc(tr('ledger.compareClear'))}</button>
      </div>
      <div class="compare-grid">${slotCol(a, 'A', catA)}${slotCol(b, 'B', catB)}</div>
      <div class="compare-deltas">${deltaChips}</div>
      <div class="compare-notes">
        <p class="compare-insight">${esc(insight)}</p>
        <p class="compare-together">${esc(togetherText)}</p>
      </div>
      <div class="coin-box">
        <div class="coin-copy">
          <strong>${esc(tr('compare.coin'))}</strong>
          <p>${esc(tr('compare.coinHint'))}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-small" data-action="coin-flip">${esc(
          coinActive ? tr('compare.coinAgain') : tr('compare.coinFlip'),
        )}</button>
      </div>
      ${coinResult}
    </section>`;
}

function renderResults() {
  if (!state.wishes.length) {
    els.results.innerHTML = `
      <div class="ledger-empty">
        <div class="section-kicker"><span class="sec-no">02</span><span>THE LEDGER</span></div>
        <h2>${esc(tr('ledger.emptyTitle'))}</h2>
        <p>${esc(tr('ledger.emptyBody'))}</p>
        <button type="button" class="btn btn-cinnabar" data-action="open-add">${esc(tr('ledger.emptyCta'))}</button>
      </div>`;
    return;
  }
  els.results.innerHTML = `${renderDecisionBanner()}${renderSummary()}
    <div class="ledger-list-head">
      <h3>${esc(tr('ledger.listTitle'))}</h3>
      <span>${state.wishes.length}</span>
    </div>
    <div class="wish-ledger">${analysis.items.map(renderWishRow).join('')}</div>
    ${renderCompare()}`;
}

/* --------------------------------------------------------------------------
   Optional oracle: consent-gated Four Pillars + Mei Hua hexagram
   -------------------------------------------------------------------------- */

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
  return tr('div.hourName', {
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
      <span class="oracle-badge is-off">${esc(tr('div.lockedBadge'))}</span>
      <h3>${esc(tr('div.lockedTitle'))}</h3>
      <p class="oracle-body">${esc(tr('div.lockedBody'))}</p>
      <ul class="oracle-points">
        <li>${esc(tr('div.lockedPoint1'))}</li>
        <li>${esc(tr('div.lockedPoint2'))}</li>
        <li>${esc(tr('div.lockedPoint3'))}</li>
      </ul>
      <div class="oracle-actions">
        <button type="button" class="btn btn-cinnabar" data-action="oracle-open-terms">${esc(tr('div.openTerms'))}</button>
      </div>
    </div>
    <div class="oracle-art">${oracleWheel()}</div>
  </article>`;
}

function renderOracleReady() {
  const consentAt = fmtDate(state.divination.consentAt, 'long', lang());
  return `<article class="oracle-card oracle-ready" data-oracle-state="ready">
    <div class="oracle-lock-copy">
      <span class="oracle-badge is-on">${esc(tr('div.enabledBadge'))}</span>
      <h3>${esc(tr('div.enabledTitle'))}</h3>
      <p class="oracle-body">${esc(tr('div.enabledBody'))}</p>
      <p class="oracle-consent">${esc(tr('div.consentRecorded', { date: consentAt }))}</p>
      <div class="oracle-actions">
        <button type="button" class="btn btn-cinnabar" data-action="oracle-fill-birth">${esc(tr('div.fillBirth'))}</button>
        <button type="button" class="btn btn-ghost" data-action="oracle-open-terms">${esc(tr('div.viewTerms'))}</button>
        <button type="button" class="btn btn-ghost-danger" data-action="oracle-off">${esc(tr('div.turnOff'))}</button>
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
  const trigramLine = tr('div.trigramSummary', {
    upper: trigramCaption(hex.upperZh, true),
    lower: trigramCaption(hex.lowerZh, true),
  });
  return `<article class="hex-panel${movingLine ? ' is-primary' : ''}">
    <div class="hex-panel-head">
      <span class="hex-panel-label">${esc(tr(labelKey))}</span>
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
    <p class="hex-judgment"><span class="hex-judgment-label">${esc(tr('div.judgment'))}</span>${esc(judgment)}</p>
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
  const lunarLine = tr('div.lunarLine', {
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
          <span class="pillar-label">${esc(tr(labelKey))}</span>
          <strong class="pillar-gz">${esc(tr('div.hourUnknown'))}</strong>
          <span class="pillar-el">—</span>
          <span class="pillar-nayin">—</span>
        </div>`;
      }
      const big = isZh ? p.ganZhiZh : p.ganZhiEn;
      const naYin = isZh ? p.naYinZh : p.naYinEn;
      return `<div class="pillar">
        <span class="pillar-label">${esc(tr(labelKey))}</span>
        <strong class="pillar-gz">${esc(big)}</strong>
        <span class="pillar-el">${esc(elementLabel(p.stemElement))} · ${esc(elementLabel(p.branchElement))}</span>
        <span class="pillar-nayin">${esc(tr('div.naYin', { value: naYin }))}</span>
      </div>`;
    })
    .join('');
  const dayMaster = isZh
    ? { stem: bazi.dayMaster.stemZh, element: bazi.dayMaster.elementZh }
    : { stem: bazi.dayMaster.stemEn, element: bazi.dayMaster.elementEn };
  const masterChip = tr('div.dayMaster', dayMaster);
  const meters = ELEMENT_KEYS.map((key) => {
    const count = bazi.fiveElements[key];
    const width = Math.max(0, Math.min(100, (count / 4) * 100));
    return `<div class="el-row">
      <span class="el-name">${esc(tr(`div.el.${key}`))}</span>
      <span class="el-track"><i style="width:${width}%"></i></span>
      <span class="el-count">${count}</span>
    </div>`;
  }).join('');
  const missing = ELEMENT_KEYS.filter((key) => !bazi.fiveElements[key]).map((key) => tr(`div.el.${key}`));
  const missingText = missing.length
    ? tr('div.elementsMissing', { list: missing.join(isZh ? '、' : ', ') })
    : tr('div.elementsComplete');
  const notes = [
    bazi.termBoundaryDay ? `<p class="oracle-note is-warn">${esc(tr('div.termBoundaryWarn'))}</p>` : '',
    !bazi.hourKnown ? `<p class="oracle-note">${esc(tr('div.hourUnknownNote'))}</p>` : '',
  ].join('');
  return `<article class="bazi-card">
    <div class="oracle-card-head">
      <div>
        <p class="section-kicker"><span class="sec-no">A</span><span>${esc(tr('div.baziKicker'))}</span></p>
        <p class="lunar-line">${esc(lunarLine)}</p>
      </div>
      <span class="bazi-chip">${esc(masterChip)}</span>
    </div>
    <div class="pillars-grid">${pillarsHtml}</div>
    <div class="elements-block">
      <div class="elements-head">
        <span class="elements-title">${esc(tr('div.fiveElements', { count: bazi.characterCount }))}</span>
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
    : `<button type="button" class="btn btn-small btn-ghost" data-action="oracle-recast">${esc(tr('div.recast'))}</button>`;
  const castFormula = tr('div.castFormula', {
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
        tr('div.castHourFallback', { hour: hourLabel(hex.castHourBranch), num: n.hourBranch }),
      )}</p>`
    : '';
  const tiYongLine = tr('div.tiYongLine', {
    ti: trigramRoleLabel(hex.trigrams.ti.nameZh),
    el: tr(`div.el.${hex.trigrams.ti.element}`),
    yong: trigramRoleLabel(hex.trigrams.yong.nameZh),
    el2: tr(`div.el.${hex.trigrams.yong.element}`),
  });
  const changedYongLine = tr('div.changedYongLine', {
    yong: trigramRoleLabel(hex.trigrams.changedYong.nameZh),
    el: tr(`div.el.${hex.trigrams.changedYong.element}`),
  });
  const relOriginal = tr(`div.rel.${hex.relations.original}`);
  const relChanged = tr(`div.rel.${hex.relations.changed}`);
  const trendOriginal = tr('div.trendOriginal', {
    rel: relOriginal,
    desc: tr(`div.relDesc.${hex.relations.original}`),
  });
  const trendChanged = tr('div.trendChanged', {
    rel: relChanged,
    desc: tr(`div.relDesc.${hex.relations.changed}`),
  });
  const movingLineLabel = isZh ? hex.movingLine.labelZh : hex.movingLine.labelEn;
  const movingLineText = isZh ? hex.movingLine.textZh : hex.movingLine.textEn;

  const decisionWish = state.decision ? state.wishes.find((w) => w.id === state.decision.wishId) : null;
  const pair = (state.compare || []).map((id) => state.wishes.find((w) => w.id === id)).filter(Boolean);
  let contextHtml = '';
  if (decisionWish) {
    contextHtml = `<p class="oracle-context">${esc(tr('div.contextDecision', { title: wishTitle(decisionWish) }))}</p>`;
  } else if (pair.length === 2) {
    contextHtml = `<p class="oracle-context">${esc(
      tr('div.contextCompare', { a: wishTitle(pair[0]), b: wishTitle(pair[1]) }),
    )}</p>`;
  }

  return `<div class="oracle-result" data-oracle-state="reading" data-hex-number="${hex.original.number}" data-hour-fallback="${hex.hourFallback}">
    <div class="oracle-toolbar">
      <div class="oracle-status">
        <span class="oracle-badge is-on">${esc(tr('div.activeBadge'))}</span>
        <span class="oracle-consent">${esc(tr('div.consentRecorded', { date: consentAt }))}</span>
      </div>
      <div class="oracle-actions">
        ${recastBtn}
        <button type="button" class="btn btn-small btn-ghost" data-action="oracle-fill-birth">${esc(tr('div.editBirth'))}</button>
        <button type="button" class="btn btn-small btn-ghost" data-action="oracle-open-terms">${esc(tr('div.viewTerms'))}</button>
        <button type="button" class="btn btn-small btn-ghost-danger" data-action="oracle-off">${esc(tr('div.turnOff'))}</button>
      </div>
    </div>
    ${renderBaziCard(bazi)}
    <article class="hex-card">
      <div class="oracle-card-head">
        <div>
          <p class="section-kicker"><span class="sec-no">B</span><span>${esc(tr('div.hexKicker'))}</span></p>
          <p class="method-note">${esc(tr('div.methodNote'))}</p>
        </div>
        <span class="oracle-badge is-quiet">${esc(tr('div.localOnly'))}</span>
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
        <span class="moving-kicker">${esc(tr('div.movingLine', { label: movingLineLabel }))}</span>
        <p class="moving-text">${esc(movingLineText)}</p>
      </div>
      <div class="tiyong-block">
        <div class="tiyong-roles">
          <span class="role-chip"><small>${esc(tr('div.ti'))}</small><strong>${esc(tiYongLine)}</strong></span>
          <span class="role-chip is-changed"><small>${esc(tr('div.changed'))}</small><strong>${esc(changedYongLine)}</strong></span>
        </div>
        <div class="tiyong-reading">
          <p class="relation-line"><span class="relation-pill">${esc(relOriginal)}</span>${esc(trendOriginal)}</p>
          <p class="relation-line"><span class="relation-pill is-secondary">${esc(relChanged)}</span>${esc(trendChanged)}</p>
        </div>
      </div>
    </article>
    <div class="oracle-foot">
      ${contextHtml}
      <p class="oracle-disclaimer">${esc(tr('div.disclaimer'))}</p>
      <a class="oracle-back-link" href="#verdict">${esc(tr('div.backToLedger'))} <span aria-hidden="true">↑</span></a>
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

function paint({ staticCopy = false, syncControls = false } = {}) {
  if (staticCopy) applyI18n(lang());
  updateLangButtons();
  if (syncControls) syncResourceInputs();
  analysis = analyzePool(state.wishes, state.resources, state.lang);
  renderHero();
  renderPulse();
  renderResults();
  renderDivination();
}

function onResourceChange(skip = null) {
  state.resources = normalizeResources(state.resources);
  saveState(state);
  syncResourceInputs(skip);
  paint();
}

function syncWishChips() {
  els.wishCategoryChips.querySelectorAll('button[data-category]').forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.category === ui.draftCategory));
  });
}

function openWishDialog(id = null) {
  const wish = id ? state.wishes.find((w) => w.id === id) : null;
  if (id && !wish) {
    toast(tr('toast.wishGone'));
    return;
  }
  ui.editingWishId = wish?.id || null;
  const draft = wish
    ? { ...wish, title: wishTitle(wish), need: wishNeed(wish) }
    : createDefaultWishDraft();
  ui.draftCategory = draft.category || 'experience';
  els.wishDialogTitle.textContent = tr(wish ? 'wish.editTitle' : 'wish.newTitle');
  els.wishSubmitBtn.textContent = tr(wish ? 'wish.save' : 'wish.submit');
  els.wishTitle.value = draft.title || '';
  els.wishMoney.value = String(draft.money ?? 500);
  els.wishHours.value = String(draft.hours ?? 4);
  els.wishEnergy.value = String(draft.energy ?? 3);
  els.wishEnergyOut.textContent = `${draft.energy ?? 3} / 5`;
  els.wishNeed.value = draft.need || '';
  els.wishTitleError.hidden = true;
  syncWishChips();
  if (!els.wishDialog.open) els.wishDialog.showModal();
  setTimeout(() => {
    els.wishTitle.focus();
    els.wishTitle.select?.();
  }, 30);
}

function readNumber(input, fallback) {
  const n = Number(input.value);
  return Number.isFinite(n) ? n : fallback;
}

function openDecisionDialog(id) {
  const item = analysis.byId[id];
  if (!item) {
    toast(tr('toast.wishGone'));
    return;
  }
  ui.decisionWishId = id;
  els.decisionReason.value = state.decision?.wishId === id ? state.decision.reason : '';
  renderDecisionSummary(id);
  if (!els.decisionDialog.open) els.decisionDialog.showModal();
  setTimeout(() => els.decisionReason.focus(), 30);
}

function renderDecisionSummary(id) {
  const item = analysis.byId[id];
  if (!item) return;
  const need = wishNeed(item.wish);
  const left = item.fits
    ? `${signedMoney(item.remaining.money)} · ${signedHours(item.remaining.hours)} · ${signedEnergy(item.remaining.energy)}`
    : tr('ledger.leftNone');
  els.decisionSummary.innerHTML = `
    <div class="decision-summary-top">
      <span class="tag">${esc(catLabel(item.wish.category))}</span>
      <span class="decision-choice-label">${esc(tr('ledger.choose'))}</span>
    </div>
    <h3>${esc(wishTitle(item.wish))}</h3>
    ${need ? `<p class="decision-need">${esc(tr('ledger.needPrefix'))}${esc(need)}</p>` : ''}
    <div class="decision-metrics">
      <div><small>${esc(tr('compare.money'))}</small><strong>${esc(money(item.cost.money))}</strong></div>
      <div><small>${esc(tr('compare.hours'))}</small><strong>${esc(hours(item.cost.hours))}</strong></div>
      <div><small>${esc(tr('compare.energy'))}</small><strong>${esc(energyShort(item.cost.energy))}</strong></div>
    </div>
    <p class="decision-left"><span>${esc(tr('ledger.leftLabel'))}</span><strong>${esc(left)}</strong></p>
    ${item.fits ? '' : `<p class="decision-warn">${esc(tr('decision.overNotice', { detail: exceedsDetail(item.cost, available()) }))}</p>`}`;
}

function openCertificate() {
  if (!state.decision) return;
  const item = analysis.byId[state.decision.wishId];
  if (!item) {
    toast(tr('toast.wishGone'));
    return;
  }
  renderCertificate(els.certCanvas, {
    item,
    allItems: analysis.items,
    decision: state.decision,
    date: state.decision.lockedAt,
    lang: lang(),
  });
  if (!els.certDialog.open) els.certDialog.showModal();
}

function openCopyFallback(text) {
  els.copyTitle.textContent = tr('copy.title');
  els.copyText.value = text;
  if (!els.copyDialog.open) els.copyDialog.showModal();
  setTimeout(() => {
    els.copyText.focus();
    els.copyText.select();
    toast(tr('toast.copyFailed'));
  }, 60);
}

async function copyDecisionText() {
  if (!state.decision) return;
  const text = buildDecisionRecordText(analysis, state.decision, lang());
  if (!text) return;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      toast(tr('toast.copied'));
      return;
    }
  } catch {
    /* fall through to manual copy */
  }
  openCopyFallback(text);
}

async function deleteWish(id) {
  const wish = state.wishes.find((w) => w.id === id);
  if (!wish) {
    toast(tr('toast.wishGone'));
    return;
  }
  const hasDecision = state.decision?.wishId === id;
  const ok = await askConfirm({
    title: tr('confirm.delete.title'),
    body: tr('confirm.delete.body', {
      title: wishTitle(wish),
      extra: hasDecision ? tr('confirm.delete.extra') : '',
    }),
    confirmLabel: tr('confirm.delete.ok'),
  });
  if (!ok) return;
  state.wishes = state.wishes.filter((w) => w.id !== id);
  state.compare = state.compare.filter((x) => x !== id);
  if (hasDecision) state.decision = null;
  ui.coin = null;
  saveState(state);
  paint();
  toast(tr('toast.removed', { title: wishTitle(wish) }));
}

async function clearAll() {
  if (!state.wishes.length) {
    toast(tr('toast.poolEmpty'));
    return;
  }
  const ok = await askConfirm({
    title: tr('confirm.clear.title'),
    body: tr('confirm.clear.body'),
    confirmLabel: tr('confirm.clear.ok'),
  });
  if (!ok) return;
  state.wishes = [];
  state.compare = [];
  state.decision = null;
  ui.coin = null;
  saveState(state);
  paint();
  toast(tr('toast.cleared'));
}

async function resetToSample() {
  const pristine =
    state.wishes.length === 5 &&
    state.wishes.every((w) => w.sample) &&
    state.compare.length === 2 &&
    !state.decision &&
    state.resources.budget === 8000 &&
    state.resources.hours === 40 &&
    state.resources.energy === 10;
  if (pristine) {
    toast(tr('toast.sampleHint'));
    document.getElementById('pool')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const ok = await askConfirm({
    title: tr('confirm.reset.title'),
    body: tr('confirm.reset.body'),
    confirmLabel: tr('confirm.reset.ok'),
  });
  if (!ok) return;
  const next = resetSampleState(lang());
  state.resources = next.resources;
  state.wishes = next.wishes;
  state.compare = next.compare;
  state.decision = null;
  state.lang = next.lang;
  ui.coin = null;
  saveState(state);
  paint({ syncControls: true });
  toast(tr('toast.sampleRestored'));
}

async function unlockDecision() {
  if (!state.decision) return;
  const ok = await askConfirm({
    title: tr('confirm.change.title'),
    body: tr('confirm.change.body'),
    confirmLabel: tr('confirm.change.ok'),
  });
  if (!ok) return;
  state.decision = null;
  saveState(state);
  paint();
}

function flipCoin() {
  const [aId, bId] = state.compare;
  const pair = comparePair(analysis, aId, bId);
  if (!pair) return;
  const side = coinFlip();
  ui.coin = { side, pairKey: `${aId}|${bId}` };
  renderResults();
  renderDivination();
}

/* --------------------------------------------------------------------------
   Oracle dialogs / consent gate
   -------------------------------------------------------------------------- */

function syncTermsDialog() {
  const existing = Boolean(state.divination?.enabled);
  ui.termsExisting = existing;
  els.consentCheck.checked = existing;
  els.consentCheck.disabled = existing;
  els.agreeBtn.disabled = !existing;
  els.agreeBtn.textContent = tr(existing ? 'div.termsDone' : 'div.termsAgree');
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
  els.birthError.textContent = tr(key);
  els.birthError.hidden = false;
}

function recastOracle() {
  if (!state.divination?.enabled || !state.divination.birth) return;
  if (state.divination.birth.time) return;
  state.divination = {
    ...state.divination,
    castAt: new Date().toISOString(),
  };
  saveState(state);
  paint();
  toast(tr('toast.divRecast'));
}

async function turnOffOracle() {
  if (!state.divination?.enabled) return;
  const ok = await askConfirm({
    title: tr('confirm.divOff.title'),
    body: tr('confirm.divOff.body'),
    confirmLabel: tr('confirm.divOff.ok'),
  });
  if (!ok) return;
  state.divination = emptyDivination();
  saveState(state);
  paint();
  toast(tr('toast.divDisabled'));
}

function setLanguage(next) {
  if (next !== 'zh' && next !== 'en') return;
  if (state.lang === next) return;
  state.lang = next;
  saveState(state);
  if (els.toastStack) els.toastStack.innerHTML = '';
  paint({ staticCopy: true, syncControls: true });
  if (els.wishDialog.open) {
    els.wishDialogTitle.textContent = tr(ui.editingWishId ? 'wish.editTitle' : 'wish.newTitle');
    els.wishSubmitBtn.textContent = tr(ui.editingWishId ? 'wish.save' : 'wish.submit');
  }
  if (els.decisionDialog.open && ui.decisionWishId) renderDecisionSummary(ui.decisionWishId);
  if (els.certDialog.open) openCertificate();
  if (els.copyDialog.open) {
    els.copyText.value = state.decision ? buildDecisionRecordText(analysis, state.decision, lang()) : '';
  }
  if (els.termsDialog.open) syncTermsDialog();
  if (els.birthDialog.open && ui.birthErrorKey && !els.birthError.hidden) {
    els.birthError.textContent = tr(ui.birthErrorKey);
  }
  toast(tr(next === 'en' ? 'toast.langEn' : 'toast.langZh'));
}

function bindEvents() {
  els.headerAddBtn.addEventListener('click', () => openWishDialog());
  els.sideAddBtn.addEventListener('click', () => openWishDialog());
  els.heroSampleBtn.addEventListener('click', resetToSample);
  els.resetSampleBtn.addEventListener('click', resetToSample);
  els.clearBtn.addEventListener('click', clearAll);

  els.langSwitch.addEventListener('click', (event) => {
    const btn = event.target.closest('.lang-btn');
    if (!btn) return;
    setLanguage(btn.dataset.lang);
  });

  els.budgetInput.addEventListener('input', () => {
    state.resources = { ...state.resources, budget: readNumber(els.budgetInput, 0) };
    onResourceChange('budgetInput');
  });
  els.budgetInput.addEventListener('blur', () => syncResourceInputs());
  els.budgetRange.addEventListener('input', () => {
    state.resources = { ...state.resources, budget: readNumber(els.budgetRange, 0) };
    onResourceChange('budgetRange');
  });
  els.hoursInput.addEventListener('input', () => {
    state.resources = { ...state.resources, hours: readNumber(els.hoursInput, 0) };
    onResourceChange('hoursInput');
  });
  els.hoursInput.addEventListener('blur', () => syncResourceInputs());
  els.hoursRange.addEventListener('input', () => {
    state.resources = { ...state.resources, hours: readNumber(els.hoursRange, 0) };
    onResourceChange('hoursRange');
  });
  els.energyInput.addEventListener('input', () => {
    state.resources = { ...state.resources, energy: readNumber(els.energyInput, 10) };
    onResourceChange('energyInput');
  });

  els.results.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.closest('[data-id]')?.dataset.id;
    if (action === 'open-add') {
      openWishDialog();
    } else if (action === 'toggle-compare' && id) {
      state.compare = toggleCompare(state.compare, id);
      ui.coin = null;
      saveState(state);
      paint();
    } else if (action === 'edit' && id) {
      openWishDialog(id);
    } else if (action === 'delete' && id) {
      deleteWish(id);
    } else if (action === 'choose' && id) {
      openDecisionDialog(id);
    } else if (action === 'open-record') {
      openCertificate();
    } else if (action === 'unlock') {
      unlockDecision();
    } else if (action === 'clear-compare') {
      state.compare = [];
      ui.coin = null;
      saveState(state);
      paint();
    } else if (action === 'coin-flip') {
      flipCoin();
    }
  });

  els.wishCategoryChips.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    ui.draftCategory = btn.dataset.category;
    syncWishChips();
  });
  els.wishEnergy.addEventListener('input', () => {
    els.wishEnergyOut.textContent = `${els.wishEnergy.value} / 5`;
  });
  els.wishTitle.addEventListener('input', () => {
    if (els.wishTitle.value.trim()) els.wishTitleError.hidden = true;
  });
  els.wishForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = els.wishTitle.value.trim();
    if (!title) {
      els.wishTitleError.hidden = false;
      els.wishTitle.focus();
      return;
    }
    const existing = ui.editingWishId ? state.wishes.find((w) => w.id === ui.editingWishId) : null;
    const draft = normalizeWish({
      id: existing?.id || undefined,
      title,
      category: ui.draftCategory || 'experience',
      money: readNumber(els.wishMoney, 0),
      hours: readNumber(els.wishHours, 0),
      energy: readNumber(els.wishEnergy, 3),
      need: els.wishNeed.value.trim(),
      createdAt: existing?.createdAt || new Date().toISOString(),
      sample: false,
    });
    if (existing) {
      state.wishes = state.wishes.map((w) => (w.id === existing.id ? draft : w));
      toast(tr('toast.updated', { title: wishTitle(draft) }));
    } else {
      state.wishes.push(draft);
      if (state.compare.length < 2) state.compare.push(draft.id);
      toast(tr('toast.added', { title: wishTitle(draft) }));
    }
    state.compare = state.compare.filter((id, idx, arr) => state.wishes.some((w) => w.id === id) && arr.indexOf(id) === idx).slice(0, 2);
    ui.coin = null;
    els.wishDialog.close();
    saveState(state);
    paint();
  });
  els.wishDialog.addEventListener('close', () => {
    ui.editingWishId = null;
  });

  els.decisionForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const id = ui.decisionWishId;
    const item = analysis.byId[id];
    if (!item) {
      toast(tr('toast.wishGone'));
      els.decisionDialog.close();
      return;
    }
    state.decision = {
      wishId: id,
      reason: els.decisionReason.value.trim().slice(0, 160),
      lockedAt: new Date().toISOString(),
    };
    els.decisionDialog.close();
    saveState(state);
    paint();
    toast(tr('toast.decisionSaved'));
    openCertificate();
  });

  els.downloadCertBtn.addEventListener('click', async () => {
    if (!state.decision) return;
    try {
      const day = new Date().toISOString().slice(0, 10);
      await downloadCanvas(els.certCanvas, `wish-list-tradeoff-${day}.png`);
      toast(tr('toast.savedImg'));
    } catch {
      toast(tr('toast.imgFail'));
    }
  });
  els.copyRecordBtn.addEventListener('click', copyDecisionText);

  document.addEventListener('click', (event) => {
    const closer = event.target.closest('[data-close]');
    if (!closer) return;
    const dialog = document.getElementById(closer.dataset.close);
    if (dialog && dialog.open) dialog.close();
  });

  document.querySelectorAll('dialog.modal').forEach((dialog) => {
    if (dialog.id === 'confirmDialog') return;
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  // Oracle consent gate: birth fields live in a separate dialog that can only open after consent.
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
    saveState(state);
    els.termsDialog.close();
    paint();
    toast(tr('toast.divEnabled'));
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
    saveState(state);
    paint();
    toast(tr('toast.divBirthSaved'));
    const section = document.getElementById('divination');
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    section?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });

  [els.birthDate, els.birthTime].forEach((input) => {
    input?.addEventListener('input', () => {
      if (els.birthError.hidden) return;
      els.birthError.hidden = true;
      ui.birthErrorKey = null;
    });
  });
}

bindEvents();
paint({ staticCopy: true, syncControls: true });
const saved = saveState(state);
if (saved === false) toast(tr('toast.storage'));