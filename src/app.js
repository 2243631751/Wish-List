import {
  scoreAll,
  scoreWish,
  buildSummaryText,
} from './scoring.js';
import { getCopy } from './copy.js';
import { t, applyI18n } from './i18n.js';
import { linesTopDown } from './hexagram.js';
import { createDefaultWishDraft, displayWishTitle } from './sample-data.js';
import { loadState, saveState, resetSampleState } from './storage.js';
import { fmtMoney, fmtDate, truncate } from './format.js';
import { renderCertificate, downloadCanvas } from './poster.js';

let state = loadState();
let analysis = null;

const ui = {
  view: 'ledger',
  expanded: new Set(),
  editingId: null,
  draftCategory: 'experience',
  draftExpiring: 'open',
  certResultId: null,
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const escapeHTML = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[char];
  });

const pad2 = (n) => String(n).padStart(2, '0');

const els = {
  heroCount: $('#heroCount'),
  heroBudget: $('#heroBudget'),
  heroTop: $('#heroTop'),
  heroSampleBtn: $('#heroSampleBtn'),
  headerAddBtn: $('#headerAddBtn'),
  sideAddBtn: $('#sideAddBtn'),
  budgetInput: $('#budgetInput'),
  budgetRange: $('#budgetRange'),
  energyInput: $('#energyInput'),
  energyOut: $('#energyOut'),
  energyHint: $('#energyHint'),
  priorityChips: $('#priorityChips'),
  priorityHint: $('#priorityHint'),
  opportunitySeg: $('#opportunitySeg'),
  mysticToggle: $('#mysticToggle'),
  mysticReadout: $('#mysticReadout'),
  resetSampleBtn: $('#resetSampleBtn'),
  clearBtn: $('#clearBtn'),
  results: $('#verdict'),
  wishDialog: $('#wishDialog'),
  wishForm: $('#wishForm'),
  wishDialogTitle: $('#wishDialogTitle'),
  wishTitle: $('#wishTitle'),
  wishTitleError: $('#wishTitleError'),
  wishCategoryChips: $('#wishCategoryChips'),
  wishPrice: $('#wishPrice'),
  wishExpiringSeg: $('#wishExpiringSeg'),
  wishJoy: $('#wishJoy'),
  wishLasting: $('#wishLasting'),
  wishEase: $('#wishEase'),
  wishAlignment: $('#wishAlignment'),
  wishJoyOut: $('#wishJoyOut'),
  wishLastingOut: $('#wishLastingOut'),
  wishEaseOut: $('#wishEaseOut'),
  wishAlignmentOut: $('#wishAlignmentOut'),
  wishSubmitBtn: $('#wishSubmitBtn'),
  previewScore: $('#previewScore'),
  previewMeta: $('#previewMeta'),
  previewRank: $('#previewRank'),
  certDialog: $('#certDialog'),
  certCanvas: $('#certCanvas'),
  certTitle: $('#certTitle'),
  downloadCertBtn: $('#downloadCertBtn'),
  confirmDialog: $('#confirmDialog'),
  copyDialog: $('#copyDialog'),
  copyText: $('#copyText'),
  confirmTitle: $('#confirmTitle'),
  confirmBody: $('#confirmBody'),
  confirmOkBtn: $('#confirmOkBtn'),
  toastStack: $('#toastStack'),
  langSwitch: $('#langSwitch'),
};

/* --------------------------------------------------------------------------
   Language helpers
   -------------------------------------------------------------------------- */

const lang = () => state.lang || 'zh';
const copy = () => getCopy(lang());

/** 示例愿望在英文模式下显示英文标题；用户自己写的愿望永远原样保留 */
function localizedWishes() {
  const L = lang();
  return state.wishes.map((wish) =>
    wish.sample ? { ...wish, title: displayWishTitle(wish, L) } : wish,
  );
}

function countLabel(n) {
  if (lang() === 'en') return `${n} wish${n === 1 ? '' : 'es'}`;
  return `${n} 个`;
}

function scoreWithUnit(score) {
  return lang() === 'en' ? `${score.toFixed(1)} / 10` : `${score.toFixed(1)} 分`;
}

/* --------------------------------------------------------------------------
   Small helpers
   -------------------------------------------------------------------------- */

function toast(message) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  els.toastStack.appendChild(node);
  while (els.toastStack.children.length > 3) {
    els.toastStack.firstElementChild?.remove();
  }
  window.setTimeout(() => {
    node.classList.add('is-leaving');
    window.setTimeout(() => node.remove(), 280);
  }, 2800);
}

function setRangeFill(input) {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const value = Number(input.value || 0);
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100;
  input.style.setProperty('--fill', `${Math.max(0, Math.min(100, pct))}%`);
}

function energyWord(energy) {
  if (energy <= 3) return t(lang(), 'energy.low');
  if (energy <= 6) return t(lang(), 'energy.mid');
  if (energy <= 8) return t(lang(), 'energy.good');
  return t(lang(), 'energy.full');
}

function pctLabel(result) {
  const L = lang();
  if (result.overBudget) {
    return result.priceShare === null
      ? t(L, 'pct.zeroBudget')
      : t(L, 'pct.overPct', { pct: Math.round(result.priceShare * 100) });
  }
  return t(L, 'pct.share', { pct: Math.round((result.priceShare || 0) * 100) });
}

function yaoHTML(hexagram, sizeClass = '') {
  return linesTopDown(hexagram.lines)
    .map((solid) =>
      solid
        ? `<span class="yao ${sizeClass}"></span>`
        : `<span class="yao broken ${sizeClass}"><i></i><i></i></span>`,
    )
    .join('');
}

function askConfirm({ title, body, confirmLabel = t(lang(), 'confirm.ok') }) {
  return new Promise((resolve) => {
    els.confirmTitle.textContent = title;
    els.confirmBody.textContent = body;
    els.confirmOkBtn.textContent = confirmLabel;

    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      els.confirmDialog.removeEventListener('close', onClose);
      els.confirmDialog.removeEventListener('click', onClick);
      if (els.confirmDialog.open) els.confirmDialog.close();
      resolve(value);
    };
    const onClose = () => finish(false);
    const onClick = (event) => {
      if (event.target === els.confirmDialog) {
        finish(false);
        return;
      }
      const button = event.target.closest('[data-confirm]');
      if (!button) return;
      finish(button.dataset.confirm === 'ok');
    };

    els.confirmDialog.addEventListener('close', onClose);
    els.confirmDialog.addEventListener('click', onClick);
    els.confirmDialog.showModal();
  });
}

async function copyText(text) {
  // 先在用户点击的同步调用栈里试 execCommand，避免 await 消耗掉用户手势。
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) return true;
  } catch {
    // fall through to async clipboard API
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // both paths failed
  }
  return false;
}

/* --------------------------------------------------------------------------
   Core render
   -------------------------------------------------------------------------- */

function saveAndRender(options = {}) {
  saveState(state);
  render(options);
}

function render({ syncControls = true } = {}) {
  analysis = scoreAll(localizedWishes(), state.scenario, lang());
  renderHero();
  if (syncControls) syncScenarioControls();
  renderResults();
  renderMystic();
}

function renderHero() {
  const L = lang();
  els.heroCount.textContent = countLabel(state.wishes.length);
  els.heroBudget.textContent = `¥${fmtMoney(state.scenario.budget, L)}`;
  const top = analysis.results[0];
  if (!top) {
    els.heroTop.textContent = t(L, 'hero.waiting');
    els.heroTop.removeAttribute('title');
  } else {
    els.heroTop.textContent = `${top.wish.title} · ${scoreWithUnit(top.score)}`;
    els.heroTop.title = top.wish.title;
  }
}

function syncScenarioControls() {
  if (document.activeElement !== els.budgetInput) {
    els.budgetInput.value = String(state.scenario.budget);
  }
  els.budgetRange.value = String(Math.min(30000, state.scenario.budget));
  setRangeFill(els.budgetRange);

  els.energyInput.value = String(state.scenario.energy);
  els.energyOut.textContent = `${state.scenario.energy} / 10`;
  els.energyHint.textContent = energyWord(state.scenario.energy);
  setRangeFill(els.energyInput);

  $$('button[data-priority]', els.priorityChips).forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.priority === state.scenario.priority));
  });
  els.priorityHint.textContent = copy().priorities[state.scenario.priority].sub;

  $$('button[data-opportunity]', els.opportunitySeg).forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.opportunity === state.scenario.opportunity));
  });

  els.mysticToggle.checked = Boolean(state.scenario.mystic);
}

/* --------------------------------------------------------------------------
   Results rendering
   -------------------------------------------------------------------------- */

function renderResults() {
  const { results, verdict } = analysis;
  const L = lang();
  const c = copy();

  if (!results.length) {
    els.results.innerHTML = `
      <div class="empty-state">
        <div class="empty-mark" aria-hidden="true">愿</div>
        <h2>${escapeHTML(t(L, 'empty.title'))}</h2>
        <p>${escapeHTML(t(L, 'empty.body'))}</p>
        <div class="empty-actions">
          <button type="button" class="btn btn-cinnabar" data-action="add">${escapeHTML(t(L, 'empty.add'))}</button>
          <button type="button" class="btn btn-ghost" data-action="reset-sample">${escapeHTML(t(L, 'empty.sample'))}</button>
        </div>
      </div>`;
    return;
  }

  const top = results[0];
  const decision = state.decision;
  const lockedThis = Boolean(decision && decision.wishId === top.wish.id);
  const lockedOtherResult = decision && decision.wishId !== top.wish.id
    ? results.find((r) => r.wish.id === decision.wishId)
    : null;
  const allSample = state.wishes.every((w) => w.sample);

  const cat = c.categories[top.wish.category];
  const warnTop = verdict.tone === 'warn';
  const kickerLabel = t(L, warnTop ? 'results.kickerWarn' : 'results.kicker');
  const lockLabel = t(L, warnTop ? 'results.lockWarn' : 'results.lock');
  const lockedChip = lockedThis
    ? `<span class="locked-chip">${escapeHTML(t(L, 'results.lockedChip', { date: fmtDate(decision.lockedAt, 'dots', L) }))}</span>`
    : '';
  const actions = lockedThis
    ? `<button class="btn btn-cinnabar" type="button" data-action="view-cert">${escapeHTML(t(L, 'results.viewCert'))}</button>
       <button class="btn btn-text" type="button" data-action="unlock">${escapeHTML(t(L, 'results.unlock'))}</button>`
    : `<button class="btn btn-cinnabar" type="button" data-action="lock">${escapeHTML(lockLabel)}</button>
       <button class="btn btn-ghost" type="button" data-action="copy">${escapeHTML(t(L, 'results.copy'))}</button>`;

  let lockedNote = '';
  if (decision && !lockedThis) {
    if (lockedOtherResult) {
      lockedNote = `<p class="locked-note">${t(L, 'results.lockedOther', {
        title: escapeHTML(decision.title),
        rank: lockedOtherResult.rank,
      })}</p>`;
    } else {
      lockedNote = `<p class="locked-note">${escapeHTML(t(L, 'results.lockedGone'))}</p>`;
    }
  }

  const topCard = `
    <article class="top-card tone-${verdict.tone}">
      <div class="top-main">
        <div class="top-kicker">
          <span class="dot" aria-hidden="true"></span>
          <span>${escapeHTML(kickerLabel)}</span>
          ${lockedChip}
        </div>
        <div class="top-title-line">
          <h2 class="top-title">${escapeHTML(top.wish.title)}</h2>
          <span class="tag">${escapeHTML(cat.label)}</span>
          ${top.overBudget ? `<span class="tag tag-warn">${escapeHTML(t(L, 'results.tagOver'))}</span>` : ''}
        </div>
        <p class="top-verdict">
          <strong>${escapeHTML(verdict.headline)}</strong>
          ${escapeHTML(verdict.subline)}
        </p>
        <ul class="top-reasons">
          ${top.reasons.map((reason) => `<li>${escapeHTML(reason)}</li>`).join('')}
        </ul>
        <div class="top-meta-row">
          <span>¥${fmtMoney(top.wish.price, L)}</span>
          <span>${escapeHTML(pctLabel(top))}</span>
          <span>${escapeHTML(t(L, 'results.ease', { v: top.wish.ease }))}</span>
          <span>${escapeHTML(t(L, 'results.align', { v: top.wish.alignment }))}</span>
        </div>
        <div class="top-actions">${actions}</div>
        ${lockedNote}
      </div>
      <div class="top-side">
        <div class="score-ring-wrap">
          <svg viewBox="0 0 200 200" class="score-ring" aria-hidden="true">
            <circle cx="100" cy="100" r="86" class="ring-track"/>
            <circle cx="100" cy="100" r="86" class="ring-value" pathLength="100"
              style="stroke-dasharray:100; stroke-dashoffset:${100 - top.score * 10}"/>
          </svg>
          <div class="score-center">
            <span class="score-big">${top.score.toFixed(1)}</span>
            <span class="score-denom">/ 10</span>
          </div>
          <div class="stamp-seal" aria-hidden="true"><span>${escapeHTML(t(L, 'results.sealTop'))}</span><small>${escapeHTML(t(L, 'results.sealBottom'))}</small></div>
        </div>
        <div class="ring-caption">${escapeHTML(t(L, 'results.ringCaption', { clarity: verdict.clarity }))}</div>
      </div>
    </article>`;

  const runner = verdict.runner;
  const gapValue = verdict.gap === null ? '—' : verdict.gap > 0 ? `+${verdict.gap.toFixed(1)}` : '±0.0';
  const gapStrip = `
    <div class="gap-strip">
      <div class="gap-copy">
        <span class="gap-label">${escapeHTML(t(L, runner ? 'gap.lead' : 'gap.count'))}</span>
        <strong>${runner ? escapeHTML(t(L, 'gap.points', { gap: gapValue })) : escapeHTML(t(L, 'gap.onlyOne'))}</strong>
      </div>
      <div class="gap-visual">
        <div class="gap-lines">
          <div class="gap-line"><span style="width:${top.score * 10}%"></span></div>
          ${runner ? `<div class="gap-line runner"><span style="width:${runner.score * 10}%"></span></div>` : ''}
        </div>
        <div class="gap-legend">
          <span>${escapeHTML(top.wish.title)} · ${top.score.toFixed(1)}</span>
          ${runner ? `<span>${escapeHTML(runner.wish.title)} · ${runner.score.toFixed(1)}</span>` : `<span>${escapeHTML(t(L, 'gap.noRunner'))}</span>`}
        </div>
      </div>
      <div class="gap-clarity">
        <span>${escapeHTML(t(L, 'gap.clarity'))}</span>
        <strong>${escapeHTML(verdict.clarity)}</strong>
      </div>
    </div>`;

  const ledgerHead = `
    <div class="ledger-head">
      <div class="ledger-title">
        <div class="section-kicker"><span class="sec-no">02</span><span>THE RANKING</span></div>
        <h2>${escapeHTML(t(L, 'ledger.title'))}</h2>
        <p>${escapeHTML(t(L, 'ledger.lede'))}</p>
      </div>
      <div class="view-toggle" role="group" aria-label="${escapeHTML(t(L, 'ledger.toggleAria'))}">
        <button type="button" data-view="ledger" aria-pressed="${ui.view === 'ledger'}">${escapeHTML(t(L, 'ledger.list'))}</button>
        <button type="button" data-view="matrix" aria-pressed="${ui.view === 'matrix'}">${escapeHTML(t(L, 'ledger.matrix'))}</button>
      </div>
    </div>
    ${allSample ? `<div class="sample-note"><span>${escapeHTML(t(L, 'ledger.sampleNote'))}</span><button type="button" data-action="clear">${escapeHTML(t(L, 'ledger.sampleClear'))}</button></div>` : ''}`;

  const body = ui.view === 'matrix' ? renderMatrix(results) : renderLedger(results);

  els.results.innerHTML = `${topCard}${gapStrip}${ledgerHead}${body}`;
}

function renderLedger(results) {
  return `<div class="wish-ledger">${results.map((result) => renderWishRow(result)).join('')}</div>`;
}

function renderWishRow(result) {
  const L = lang();
  const c = copy();
  const w = result.wish;
  const cat = c.categories[w.category];
  const open = ui.expanded.has(w.id);
  const isTop = result.rank === 1;
  const locked = state.decision?.wishId === w.id;

  const reasons = result.reasons
    .map((reason) => `<li>${escapeHTML(reason)}</li>`)
    .join('');

  const caveatsBlock = result.caveats.length
    ? `<ul class="detail-list warn">${result.caveats.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}</ul>`
    : `<ul class="detail-list neutral"><li>${escapeHTML(t(L, 'row.noCaveat'))}</li></ul>`;

  const weightRows = ['joy', 'dur', 'align', 'ease']
    .map((key) => {
      const pct = Math.round(result.weights[key] * 100);
      return `<div class="weight-row"><span class="w-name">${escapeHTML(c.weights[key])}</span><span class="w-track"><i style="width:${pct}%"></i></span><b>${pct}%</b></div>`;
    })
    .join('');

  const hexBox = result.hexagram
    ? `<div class="hex-box">
         <div class="hex-lines" aria-hidden="true">${yaoHTML(result.hexagram)}</div>
         <div class="hex-copy">
           <div class="hex-top">
             <span class="hex-tier">${escapeHTML(result.hexagram.tierLabel)}</span>
             <strong>${escapeHTML(result.hexagram.name)}</strong>
             <span class="hex-fate">${result.fortune >= 0 ? '+' : ''}${result.fortune.toFixed(1)}</span>
           </div>
           <p>${escapeHTML(result.hexagram.phrase)}</p>
         </div>
       </div>`
    : '';

  const compareText = result.compare ? result.compare.text : c.compare.topNote;
  const compareNote = `<p class="compare-note">${escapeHTML(compareText)}</p>`;

  return `
    <details class="wish-row ${isTop ? 'is-top' : ''} ${result.overBudget ? 'is-over' : ''}" data-id="${escapeHTML(w.id)}" ${open ? 'open' : ''}>
      <summary class="wish-summary">
        <span class="wish-rank">${pad2(result.rank)}</span>
        <span class="wish-info">
          <span class="wish-line">
            <span class="wish-title">${escapeHTML(w.title)}</span>
            <span class="tag">${escapeHTML(cat.label)}</span>
            ${result.overBudget ? `<span class="tag tag-warn">${escapeHTML(t(L, 'results.tagOver'))}</span>` : ''}
            ${locked ? `<span class="tag tag-locked">${escapeHTML(t(L, 'results.tagLocked'))}</span>` : ''}
          </span>
          <span class="wish-sub">
            <span>¥${fmtMoney(w.price, L)}</span>
            <span>${escapeHTML(pctLabel(result))}</span>
            <span>${escapeHTML(pctExpiring(w.expiring))}</span>
          </span>
          <span class="wish-horizons" aria-hidden="true">
            <span class="mini-meter now"><i style="width:${result.subs.now * 10}%"></i></span>
            <span class="mini-meter mid"><i style="width:${result.subs.mid * 10}%"></i></span>
            <span class="mini-meter long"><i style="width:${result.subs.long * 10}%"></i></span>
            <small>10min / 10mo / 10yr</small>
          </span>
        </span>
        <span class="wish-score-col"><span class="num">${result.score.toFixed(1)}</span><span class="denom">/10</span></span>
        <span class="wish-chev" aria-hidden="true"></span>
      </summary>
      <div class="wish-detail">
        <div class="horizon-grid">
          <div class="horizon now">
            <div class="horizon-head"><span class="h-label">${escapeHTML(t(L, 'horizon.now'))}</span><span class="h-val">${result.subs.now.toFixed(1)}</span></div>
            <div class="h-bar"><i style="width:${result.subs.now * 10}%"></i></div>
            <p>${escapeHTML(t(L, 'horizon.nowDesc'))}</p>
          </div>
          <div class="horizon mid">
            <div class="horizon-head"><span class="h-label">${escapeHTML(t(L, 'horizon.mid'))}</span><span class="h-val">${result.subs.mid.toFixed(1)}</span></div>
            <div class="h-bar"><i style="width:${result.subs.mid * 10}%"></i></div>
            <p>${escapeHTML(t(L, 'horizon.midDesc'))}</p>
          </div>
          <div class="horizon long">
            <div class="horizon-head"><span class="h-label">${escapeHTML(t(L, 'horizon.long'))}</span><span class="h-val">${result.subs.long.toFixed(1)}</span></div>
            <div class="h-bar"><i style="width:${result.subs.long * 10}%"></i></div>
            <p>${escapeHTML(t(L, 'horizon.longDesc'))}</p>
          </div>
        </div>
        <div class="breakdown">
          <div>
            <div class="detail-block">
              <h4>${escapeHTML(t(L, 'detail.why'))}</h4>
              <ul class="detail-list plus">${reasons}</ul>
            </div>
            <div class="detail-block">
              <h4>${escapeHTML(t(L, 'detail.caveats'))}</h4>
              ${caveatsBlock}
            </div>
          </div>
          <aside class="detail-side">
            <div class="weight-box">
              <span>${escapeHTML(t(L, 'detail.weight', { label: c.priorities[analysis.scenario.priority].label }))}</span>
              ${weightRows}
            </div>
            ${hexBox}
            ${compareNote}
            <div class="detail-actions">
              <button type="button" class="btn btn-small btn-ghost" data-action="edit" data-id="${escapeHTML(w.id)}">${escapeHTML(t(L, 'detail.edit'))}</button>
              <button type="button" class="btn btn-small btn-ghost-danger" data-action="delete" data-id="${escapeHTML(w.id)}">${escapeHTML(t(L, 'detail.delete'))}</button>
            </div>
          </aside>
        </div>
      </div>
    </details>`;
}

function pctExpiring(key) {
  const c = copy();
  return (c.expiring[key] || c.expiring.open).label;
}

function renderMatrix(results) {
  const L = lang();
  const c = copy();
  const rows = results
    .map((r) => {
      const cat = c.categories[r.wish.category];
      const share = r.overBudget
        ? r.priceShare === null
          ? t(L, 'pct.over')
          : t(L, 'pct.overShort', { pct: Math.round(r.priceShare * 100) })
        : `${Math.round((r.priceShare || 0) * 100)}%`;
      return `
        <tr class="${r.rank === 1 ? 'is-top' : ''} ${r.overBudget ? 'is-over' : ''}">
          <td class="m-rank">${pad2(r.rank)}</td>
          <td><span class="m-wish">${escapeHTML(r.wish.title)}</span><span class="m-sub">${escapeHTML(cat.label)} · ¥${fmtMoney(r.wish.price, L)}</span></td>
          <td class="m-num m-score">${r.score.toFixed(1)}</td>
          <td class="m-num">${r.subs.now.toFixed(1)}</td>
          <td class="m-num">${r.subs.mid.toFixed(1)}</td>
          <td class="m-num">${r.subs.long.toFixed(1)}</td>
          <td class="m-num ${r.overBudget ? 'm-over' : ''}">${escapeHTML(share)}</td>
          <td class="m-num">${r.wish.ease}/10</td>
          <td class="m-num">${r.wish.alignment}/10</td>
        </tr>`;
    })
    .join('');

  return `
    <div class="matrix-wrap">
      <table class="matrix">
        <thead>
          <tr>
            <th>#</th><th>${escapeHTML(t(L, 'matrix.wish'))}</th><th>${escapeHTML(t(L, 'matrix.total'))}</th><th>${escapeHTML(t(L, 'matrix.now'))}</th><th>${escapeHTML(t(L, 'matrix.mid'))}</th><th>${escapeHTML(t(L, 'matrix.long'))}</th><th>${escapeHTML(t(L, 'matrix.budget'))}</th><th>${escapeHTML(t(L, 'matrix.ease'))}</th><th>${escapeHTML(t(L, 'matrix.align'))}</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

/* --------------------------------------------------------------------------
   Mystic readout
   -------------------------------------------------------------------------- */

function renderMystic() {
  const L = lang();
  if (!state.scenario.mystic) {
    els.mysticReadout.hidden = true;
    els.mysticReadout.innerHTML = '';
    return;
  }

  els.mysticReadout.hidden = false;
  const top = analysis.results[0];

  if (!top) {
    els.mysticReadout.innerHTML = `<p class="hex-empty">${escapeHTML(t(L, 'mystic.empty'))}</p>`;
    return;
  }

  const hex = top.hexagram;
  els.mysticReadout.innerHTML = `
    <div class="mystic-readout-inner">
      <div class="hex-lines" aria-hidden="true">${yaoHTML(hex)}</div>
      <div class="hex-copy">
        <div class="hex-top">
          <span class="hex-tier">${escapeHTML(hex.tierLabel)}</span>
          <strong>${escapeHTML(hex.name)}</strong>
          <span class="hex-fate">${top.fortune >= 0 ? '+' : ''}${top.fortune.toFixed(1)}</span>
        </div>
        <p>${escapeHTML(hex.phrase)}</p>
      </div>
    </div>
    <div class="mystic-actions">
      <span class="hex-target">${escapeHTML(t(L, 'mystic.target', { title: truncate(top.wish.title, 12) }))}</span>
      <button type="button" class="btn btn-text btn-small" data-action="draw">${escapeHTML(t(L, 'mystic.draw'))}</button>
    </div>`;
}

/* --------------------------------------------------------------------------
   Wish dialog
   -------------------------------------------------------------------------- */

function syncWishChips() {
  $$('button[data-category]', els.wishCategoryChips).forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.category === ui.draftCategory));
  });
  $$('button[data-expiring]', els.wishExpiringSeg).forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.expiring === ui.draftExpiring));
  });
}

function fillWishSliders(draft) {
  const pairs = [
    ['joy', els.wishJoy, els.wishJoyOut],
    ['lasting', els.wishLasting, els.wishLastingOut],
    ['ease', els.wishEase, els.wishEaseOut],
    ['alignment', els.wishAlignment, els.wishAlignmentOut],
  ];
  for (const [key, input, output] of pairs) {
    input.value = String(draft[key]);
    output.textContent = String(draft[key]);
    setRangeFill(input);
  }
}

function readWishForm() {
  return {
    title: els.wishTitle.value.trim().slice(0, 40),
    category: ui.draftCategory,
    price: Math.max(0, Math.round(Number(els.wishPrice.value) || 0)),
    joy: Number(els.wishJoy.value),
    lasting: Number(els.wishLasting.value),
    ease: Number(els.wishEase.value),
    alignment: Number(els.wishAlignment.value),
    expiring: ui.draftExpiring,
  };
}

function updateWishPreview() {
  const L = lang();
  const c = copy();
  const draft = readWishForm();
  if (!draft.title) {
    els.previewScore.textContent = t(L, 'wish.previewEmpty');
    els.previewScore.classList.add('is-empty');
    els.previewMeta.textContent = t(L, 'wish.liveEmpty');
    els.previewRank.textContent = '';
    return;
  }

  const others = localizedWishes().filter((w) => w.id !== ui.editingId);
  const draftWish = {
    ...draft,
    id: ui.editingId || '__draft__',
    createdAt: new Date().toISOString(),
  };
  const single = scoreWish(draftWish, state.scenario, L);

  els.previewScore.classList.remove('is-empty');
  els.previewScore.textContent = single.score.toFixed(1);
  const shareText = single.overBudget
    ? t(L, 'wish.previewOver')
    : draft.price === 0
      ? t(L, 'wish.previewFree')
      : t(L, 'pct.share', { pct: Math.round((single.priceShare || 0) * 100) });
  els.previewMeta.textContent = `${c.categories[draft.category].label} · ¥${fmtMoney(draft.price, L)} · ${shareText}`;

  if (!others.length) {
    els.previewRank.textContent = t(L, 'preview.only');
    return;
  }

  const combined = scoreAll([...others, draftWish], state.scenario, L);
  const dr = combined.results.find((r) => r.wish.id === draftWish.id);
  const top = combined.results[0];
  if (dr.rank === 1) {
    const runner = combined.results[1];
    const gap = runner ? dr.score - runner.score : 0;
    els.previewRank.textContent = t(L, 'preview.rank1', { gap: gap.toFixed(1) });
  } else {
    els.previewRank.textContent = t(L, 'preview.rankN', {
      rank: dr.rank,
      gap: (top.score - dr.score).toFixed(1),
    });
  }
}

function openWishDialog(wishId = null) {
  ui.editingId = wishId;
  const L = lang();
  const existing = wishId ? state.wishes.find((w) => w.id === wishId) : null;
  const draft = existing ? { ...existing } : createDefaultWishDraft();

  els.wishDialogTitle.textContent = t(L, existing ? 'wish.editTitle' : 'wish.newTitle');
  els.wishSubmitBtn.textContent = t(L, existing ? 'wish.submitSave' : 'wish.submitAdd');
  els.wishTitle.value = existing ? displayWishTitle(existing, L) : '';
  els.wishTitleError.hidden = true;
  els.wishPrice.value = String(draft.price ?? 0);
  ui.draftCategory = draft.category || 'experience';
  ui.draftExpiring = draft.expiring || 'open';

  syncWishChips();
  fillWishSliders(draft);
  updateWishPreview();

  if (!els.wishDialog.open) els.wishDialog.showModal();
  window.requestAnimationFrame(() => {
    els.wishTitle.focus();
    els.wishTitle.select();
  });
}

/* --------------------------------------------------------------------------
   Actions
   -------------------------------------------------------------------------- */

function lockDecision() {
  const top = analysis.results[0];
  if (!top) return;
  state.decision = {
    wishId: top.wish.id,
    title: top.wish.title,
    score: top.score,
    lockedAt: new Date().toISOString(),
  };
  saveState(state);
  render();
  openCertificate(top.wish.id);
  toast(t(lang(), 'toast.locked', { title: top.wish.title }));
}

function unlockDecision() {
  if (!state.decision) return;
  state.decision = null;
  saveAndRender();
  toast(t(lang(), 'toast.unlocked'));
}

function openCertificate(wishId = state.decision?.wishId) {
  if (!wishId) return;
  const result = analysis.results.find((r) => r.wish.id === wishId);
  if (!result) {
    toast(t(lang(), 'toast.wishGone'));
    return;
  }
  ui.certResultId = result.wish.id;
  const date = state.decision?.wishId === result.wish.id ? state.decision.lockedAt : new Date();
  renderCertificate(els.certCanvas, {
    result,
    scenario: analysis.scenario,
    verdict: analysis.verdict,
    date,
    lang: lang(),
  });
  if (!els.certDialog.open) els.certDialog.showModal();
}

async function copySummary() {
  const text = buildSummaryText(analysis);
  if (!text) return;
  const ok = await copyText(text);
  if (ok) {
    toast(t(lang(), 'toast.copied'));
    return;
  }
  els.copyText.value = text;
  if (!els.copyDialog.open) els.copyDialog.showModal();
  window.requestAnimationFrame(() => {
    els.copyText.focus();
    els.copyText.select();
  });
  toast(t(lang(), 'toast.copyFailed'));
}

async function deleteWish(id) {
  const wish = state.wishes.find((w) => w.id === id);
  if (!wish) return;
  const L = lang();
  const title = displayWishTitle(wish, L);
  const locked = state.decision?.wishId === id;
  const ok = await askConfirm({
    title: t(L, 'confirm.delete.title'),
    body: t(L, 'confirm.delete.body', {
      title,
      extra: locked ? t(L, 'confirm.delete.extra') : '',
    }),
    confirmLabel: t(L, 'confirm.delete.ok'),
  });
  if (!ok) return;
  state.wishes = state.wishes.filter((w) => w.id !== id);
  if (locked) state.decision = null;
  ui.expanded.delete(id);
  saveAndRender();
  toast(t(L, 'toast.removed', { title }));
}

async function clearAll() {
  const L = lang();
  if (!state.wishes.length) {
    toast(t(L, 'toast.poolEmpty'));
    return;
  }
  const ok = await askConfirm({
    title: t(L, 'confirm.clear.title'),
    body: t(L, 'confirm.clear.body'),
    confirmLabel: t(L, 'confirm.clear.ok'),
  });
  if (!ok) return;
  state.wishes = [];
  state.decision = null;
  ui.expanded.clear();
  saveAndRender();
  toast(t(L, 'toast.cleared'));
}

async function resetToSample() {
  const L = lang();
  const hasCustom = state.wishes.some((w) => !w.sample) || state.wishes.length === 0;
  if (hasCustom || state.wishes.length) {
    if (hasCustom) {
      const ok = await askConfirm({
        title: t(L, 'confirm.reset.title'),
        body: t(L, 'confirm.reset.body'),
        confirmLabel: t(L, 'confirm.reset.ok'),
      });
      if (!ok) return;
    }
  }
  state = { ...resetSampleState(L), persisted: state.persisted };
  ui.expanded.clear();
  ui.view = 'ledger';
  saveAndRender();
  toast(t(L, 'toast.sampleRestored'));
}

function syncLangSwitch() {
  if (!els.langSwitch) return;
  $$('button[data-lang]', els.langSwitch).forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang()));
  });
}

function setLanguage(nextLang) {
  const locale = nextLang === 'en' ? 'en' : 'zh';
  if (locale === lang()) return;
  state.lang = locale;
  if (state.decision) {
    const decisionWish = state.wishes.find((w) => w.id === state.decision.wishId);
    if (decisionWish) state.decision.title = displayWishTitle(decisionWish, locale);
  }
  applyI18n(locale);
  syncLangSwitch();
  saveAndRender();
  if (els.wishDialog.open) {
    els.wishDialogTitle.textContent = t(locale, ui.editingId ? 'wish.editTitle' : 'wish.newTitle');
    els.wishSubmitBtn.textContent = t(locale, ui.editingId ? 'wish.submitSave' : 'wish.submitAdd');
    updateWishPreview();
  }
  if (els.certDialog.open && ui.certResultId) openCertificate(ui.certResultId);
  toast(t(locale, locale === 'en' ? 'toast.langEn' : 'toast.langZh'));
}

/* --------------------------------------------------------------------------
   Event wiring
   -------------------------------------------------------------------------- */

els.headerAddBtn.addEventListener('click', () => openWishDialog());
els.sideAddBtn.addEventListener('click', () => openWishDialog());

els.langSwitch?.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-lang]');
  if (!btn) return;
  setLanguage(btn.dataset.lang);
});

els.heroSampleBtn.addEventListener('click', () => {
  const allSample = state.wishes.length > 0 && state.wishes.every((w) => w.sample);
  if (allSample) {
    $('#verdict').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast(t(lang(), 'toast.sampleHint'));
  } else {
    resetToSample();
  }
});

els.budgetInput.addEventListener('input', () => {
  const raw = els.budgetInput.value.trim();
  const value = raw === '' ? 0 : Math.max(0, Math.min(99999999, Math.round(Number(raw) || 0)));
  state.scenario.budget = value;
  els.budgetRange.value = String(Math.min(30000, value));
  setRangeFill(els.budgetRange);
  saveAndRender({ syncControls: false });
});

els.budgetInput.addEventListener('blur', () => {
  els.budgetInput.value = String(state.scenario.budget);
});

els.budgetRange.addEventListener('input', () => {
  state.scenario.budget = Number(els.budgetRange.value);
  els.budgetInput.value = String(state.scenario.budget);
  setRangeFill(els.budgetRange);
  saveAndRender({ syncControls: false });
});

els.energyInput.addEventListener('input', () => {
  state.scenario.energy = Number(els.energyInput.value);
  els.energyOut.textContent = `${state.scenario.energy} / 10`;
  els.energyHint.textContent = energyWord(state.scenario.energy);
  setRangeFill(els.energyInput);
  saveAndRender({ syncControls: false });
});

els.priorityChips.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-priority]');
  if (!btn) return;
  state.scenario.priority = btn.dataset.priority;
  saveAndRender();
});

els.opportunitySeg.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-opportunity]');
  if (!btn) return;
  state.scenario.opportunity = btn.dataset.opportunity;
  saveAndRender();
});

els.mysticToggle.addEventListener('change', () => {
  state.scenario.mystic = els.mysticToggle.checked;
  saveAndRender();
});

els.mysticReadout.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-action="draw"]');
  if (!btn) return;
  state.scenario.mysticNonce += 1;
  saveAndRender();
  const top = analysis.results[0];
  if (top?.hexagram) {
    toast(
      t(lang(), 'toast.draw', {
        name: top.hexagram.name,
        tier: top.hexagram.tierLabel,
      }),
    );
  }
});

els.resetSampleBtn.addEventListener('click', resetToSample);
els.clearBtn.addEventListener('click', clearAll);

els.results.addEventListener('click', (event) => {
  const viewBtn = event.target.closest('[data-view]');
  if (viewBtn) {
    ui.view = viewBtn.dataset.view;
    renderResults();
    return;
  }
  const actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) return;
  const action = actionBtn.dataset.action;
  const id = actionBtn.dataset.id;

  switch (action) {
    case 'add':
      openWishDialog();
      break;
    case 'reset-sample':
      resetToSample();
      break;
    case 'clear':
      clearAll();
      break;
    case 'lock':
      lockDecision();
      break;
    case 'unlock':
      unlockDecision();
      break;
    case 'view-cert':
      openCertificate();
      break;
    case 'copy':
      copySummary();
      break;
    case 'edit':
      openWishDialog(id);
      break;
    case 'delete':
      deleteWish(id);
      break;
    default:
      break;
  }
});

els.results.addEventListener(
  'toggle',
  (event) => {
    const row = event.target.closest?.('details.wish-row');
    if (!row) return;
    if (row.open) ui.expanded.add(row.dataset.id);
    else ui.expanded.delete(row.dataset.id);
  },
  true,
);

// Wish dialog events
els.wishCategoryChips.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-category]');
  if (!btn) return;
  ui.draftCategory = btn.dataset.category;
  syncWishChips();
  updateWishPreview();
});

els.wishExpiringSeg.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-expiring]');
  if (!btn) return;
  ui.draftExpiring = btn.dataset.expiring;
  syncWishChips();
  updateWishPreview();
});

els.wishForm.addEventListener('input', (event) => {
  const target = event.target;
  if (target.id === 'wishTitle') {
    els.wishTitleError.hidden = true;
  }
  const outMap = {
    wishJoy: els.wishJoyOut,
    wishLasting: els.wishLastingOut,
    wishEase: els.wishEaseOut,
    wishAlignment: els.wishAlignmentOut,
  };
  if (outMap[target.id]) {
    outMap[target.id].textContent = target.value;
    setRangeFill(target);
  }
  updateWishPreview();
});

els.wishForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const draft = readWishForm();
  if (!draft.title) {
    els.wishTitleError.hidden = false;
    els.wishTitle.focus();
    return;
  }

  let message;
  if (ui.editingId) {
    const idx = state.wishes.findIndex((w) => w.id === ui.editingId);
    if (idx >= 0) {
      state.wishes[idx] = {
        ...state.wishes[idx],
        ...draft,
        sample: false,
      };
    }
    message = t(lang(), 'toast.updated', { title: draft.title });
  } else {
    const id = `wish-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    state.wishes.push({
      ...draft,
      id,
      createdAt: new Date().toISOString(),
      sample: false,
    });
    message = t(lang(), 'toast.added', { title: draft.title });
  }

  const editedId = ui.editingId;
  els.wishDialog.close();
  ui.editingId = null;
  saveState(state);
  render();

  if (editedId && state.decision?.wishId === editedId) {
    const updated = analysis.results.find((r) => r.wish.id === editedId);
    if (updated) {
      state.decision.title = updated.wish.title;
      state.decision.score = updated.score;
      saveState(state);
    }
  }

  toast(message);
  if (window.matchMedia('(max-width: 1020px)').matches) {
    $('#verdict').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});

els.wishDialog.addEventListener('close', () => {
  ui.editingId = null;
});

document.addEventListener('click', (event) => {
  const closer = event.target.closest('[data-close]');
  if (!closer) return;
  const dialog = document.getElementById(closer.dataset.close);
  if (dialog?.open) dialog.close();
});

els.downloadCertBtn.addEventListener('click', async () => {
  const L = lang();
  const result = analysis.results.find((r) => r.wish.id === ui.certResultId);
  const base = `Wish-List-${L === 'en' ? 'verdict' : '裁决书'}`;
  const safeTitle = result ? result.wish.title.replace(/[\\/:*?"<>|]/g, '').trim() : '';
  const name = `${base}${safeTitle ? `-${safeTitle}` : ''}.png`;
  const ok = await downloadCanvas(els.certCanvas, name);
  toast(t(L, ok ? 'toast.savedImg' : 'toast.imgFail'));
});

// Backdrop click closes wish / certificate dialogs.
for (const dialog of [els.wishDialog, els.certDialog, els.copyDialog]) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */

applyI18n(lang());
syncLangSwitch();
render();
window.requestAnimationFrame(() => document.body.classList.add('is-ready'));

if (!state.persisted) {
  window.setTimeout(() => toast(t(lang(), 'toast.storage')), 800);
}