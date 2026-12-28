import {
  scoreAll,
  scoreWish,
  PRIORITIES,
  CATEGORIES,
  WEIGHT_LABELS,
  buildSummaryText,
} from './scoring.js';
import { linesTopDown } from './hexagram.js';
import { createDefaultWishDraft } from './sample-data.js';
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
};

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
  if (energy <= 3) return '省电模式';
  if (energy <= 6) return '日常余量';
  if (energy <= 8) return '精力不错';
  return '电量满格';
}

function pctLabel(result) {
  if (result.overBudget) {
    return result.priceShare === null ? '预算 ¥0' : `超预算 ${Math.round(result.priceShare * 100)}%`;
  }
  return `占预算 ${Math.round((result.priceShare || 0) * 100)}%`;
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

function askConfirm({ title, body, confirmLabel = '确定' }) {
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
  analysis = scoreAll(state.wishes, state.scenario);
  renderHero();
  if (syncControls) syncScenarioControls();
  renderResults();
  renderMystic();
}

function renderHero() {
  els.heroCount.textContent = `${state.wishes.length} 个`;
  els.heroBudget.textContent = `¥${fmtMoney(state.scenario.budget)}`;
  const top = analysis.results[0];
  if (!top) {
    els.heroTop.textContent = '等待录入';
    els.heroTop.removeAttribute('title');
  } else {
    els.heroTop.textContent = `${top.wish.title} · ${top.score.toFixed(1)} 分`;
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
  els.priorityHint.textContent = PRIORITIES[state.scenario.priority].sub;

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

  if (!results.length) {
    els.results.innerHTML = `
      <div class="empty-state">
        <div class="empty-mark" aria-hidden="true">愿</div>
        <h2>愿望池还是空的。</h2>
        <p>先写下那个最近总在你脑子里打转的愿望。哪怕只有一个，也算开始。</p>
        <div class="empty-actions">
          <button type="button" class="btn btn-cinnabar" data-action="add">写下第一个愿望</button>
          <button type="button" class="btn btn-ghost" data-action="reset-sample">先看看示例</button>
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

  const cat = CATEGORIES[top.wish.category];
  const warnTop = verdict.tone === 'warn';
  const kickerLabel = warnTop ? 'THE ONE · 分数最高，但超预算' : 'THE ONE · 本次最值得';
  const lockLabel = warnTop ? '仍要选它' : '就选它了';
  const lockedChip = lockedThis
    ? `<span class="locked-chip">已锁定 · ${escapeHTML(fmtDate(decision.lockedAt, 'dots'))}</span>`
    : '';
  const actions = lockedThis
    ? `<button class="btn btn-cinnabar" type="button" data-action="view-cert">查看裁决书</button>
       <button class="btn btn-text" type="button" data-action="unlock">重新考虑</button>`
    : `<button class="btn btn-cinnabar" type="button" data-action="lock">${lockLabel}</button>
       <button class="btn btn-ghost" type="button" data-action="copy">复制裁决书</button>`;

  let lockedNote = '';
  if (decision && !lockedThis) {
    if (lockedOtherResult) {
      lockedNote = `<p class="locked-note">你之前锁定的是 <strong>${escapeHTML(decision.title)}</strong>，它现在排第 ${lockedOtherResult.rank} 位。要改主意，就重新选一次。</p>`;
    } else {
      lockedNote = `<p class="locked-note">你之前锁定的愿望已经不在池子里了，可以重新选择。</p>`;
    }
  }

  const topCard = `
    <article class="top-card tone-${verdict.tone}">
      <div class="top-main">
        <div class="top-kicker">
          <span class="dot" aria-hidden="true"></span>
          <span>${kickerLabel}</span>
          ${lockedChip}
        </div>
        <div class="top-title-line">
          <h2 class="top-title">${escapeHTML(top.wish.title)}</h2>
          <span class="tag">${cat.label}</span>
          ${top.overBudget ? '<span class="tag tag-warn">超预算</span>' : ''}
        </div>
        <p class="top-verdict">
          <strong>${escapeHTML(verdict.headline)}</strong>
          ${escapeHTML(verdict.subline)}
        </p>
        <ul class="top-reasons">
          ${top.reasons.map((reason) => `<li>${escapeHTML(reason)}</li>`).join('')}
        </ul>
        <div class="top-meta-row">
          <span>¥${fmtMoney(top.wish.price)}</span>
          <span>${pctLabel(top)}</span>
          <span>省心 ${top.wish.ease}/10</span>
          <span>契合 ${top.wish.alignment}/10</span>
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
          <div class="stamp-seal" aria-hidden="true"><span>宜</span><small>行动</small></div>
        </div>
        <div class="ring-caption">综合评分 · ${escapeHTML(verdict.clarity)}</div>
      </div>
    </article>`;

  const runner = verdict.runner;
  const gapValue = verdict.gap === null ? '—' : verdict.gap > 0 ? `+${verdict.gap.toFixed(1)}` : '±0.0';
  const gapStrip = `
    <div class="gap-strip">
      <div class="gap-copy">
        <span class="gap-label">${runner ? '领先第 2 名' : '候选数量'}</span>
        <strong>${runner ? `${gapValue} 分` : '仅 1 个'}</strong>
      </div>
      <div class="gap-visual">
        <div class="gap-lines">
          <div class="gap-line"><span style="width:${top.score * 10}%"></span></div>
          ${runner ? `<div class="gap-line runner"><span style="width:${runner.score * 10}%"></span></div>` : ''}
        </div>
        <div class="gap-legend">
          <span>${escapeHTML(top.wish.title)} · ${top.score.toFixed(1)}</span>
          ${runner ? `<span>${escapeHTML(runner.wish.title)} · ${runner.score.toFixed(1)}</span>` : '<span>暂无其他候选</span>'}
        </div>
      </div>
      <div class="gap-clarity">
        <span>选择清晰度</span>
        <strong>${escapeHTML(verdict.clarity)}</strong>
      </div>
    </div>`;

  const ledgerHead = `
    <div class="ledger-head">
      <div class="ledger-title">
        <div class="section-kicker"><span class="sec-no">02</span><span>THE RANKING</span></div>
        <h2>所有愿望，排个序</h2>
        <p>点开任意一行，看它的 10 / 10 / 10 与得失理由。</p>
      </div>
      <div class="view-toggle" role="group" aria-label="切换视图">
        <button type="button" data-view="ledger" aria-pressed="${ui.view === 'ledger'}">清单</button>
        <button type="button" data-view="matrix" aria-pressed="${ui.view === 'matrix'}">矩阵</button>
      </div>
    </div>
    ${allSample ? `<div class="sample-note"><span>这是一组示例愿望，方便你先看效果——预算、分数和理由都会跟着你的设定实时变化。</span><button type="button" data-action="clear">清空，写我自己的</button></div>` : ''}`;

  const body = ui.view === 'matrix' ? renderMatrix(results) : renderLedger(results);

  els.results.innerHTML = `${topCard}${gapStrip}${ledgerHead}${body}`;
}

function renderLedger(results) {
  return `<div class="wish-ledger">${results.map((result) => renderWishRow(result)).join('')}</div>`;
}

function renderWishRow(result) {
  const w = result.wish;
  const cat = CATEGORIES[w.category];
  const open = ui.expanded.has(w.id);
  const isTop = result.rank === 1;
  const locked = state.decision?.wishId === w.id;

  const reasons = result.reasons
    .map((reason) => `<li>${escapeHTML(reason)}</li>`)
    .join('');

  const caveatsBlock = result.caveats.length
    ? `<ul class="detail-list warn">${result.caveats.map((c) => `<li>${escapeHTML(c)}</li>`).join('')}</ul>`
    : `<ul class="detail-list neutral"><li>没有明显硬伤——剩下的只是你想不想。</li></ul>`;

  const weightRows = ['joy', 'dur', 'align', 'ease']
    .map((key) => {
      const pct = Math.round(result.weights[key] * 100);
      return `<div class="weight-row"><span class="w-name">${WEIGHT_LABELS[key]}</span><span class="w-track"><i style="width:${pct}%"></i></span><b>${pct}%</b></div>`;
    })
    .join('');

  const hexBox = result.hexagram
    ? `<div class="hex-box">
         <div class="hex-lines" aria-hidden="true">${yaoHTML(result.hexagram)}</div>
         <div class="hex-copy">
           <div class="hex-top">
             <span class="hex-tier">${result.hexagram.tierLabel}</span>
             <strong>${result.hexagram.name}</strong>
             <span class="hex-fate">${result.fortune >= 0 ? '+' : ''}${result.fortune.toFixed(1)}</span>
           </div>
           <p>${escapeHTML(result.hexagram.phrase)}</p>
         </div>
       </div>`
    : '';

  const compareNote = result.compare
    ? `<p class="compare-note">${escapeHTML(result.compare.text)}</p>`
    : `<p class="compare-note">目前排在第 1 位。改动左侧情境，排序会立刻重算。</p>`;

  return `
    <details class="wish-row ${isTop ? 'is-top' : ''} ${result.overBudget ? 'is-over' : ''}" data-id="${escapeHTML(w.id)}" ${open ? 'open' : ''}>
      <summary class="wish-summary">
        <span class="wish-rank">${pad2(result.rank)}</span>
        <span class="wish-info">
          <span class="wish-line">
            <span class="wish-title">${escapeHTML(w.title)}</span>
            <span class="tag">${cat.label}</span>
            ${result.overBudget ? '<span class="tag tag-warn">超预算</span>' : ''}
            ${locked ? '<span class="tag tag-locked">已锁定</span>' : ''}
          </span>
          <span class="wish-sub">
            <span>¥${fmtMoney(w.price)}</span>
            <span>${pctLabel(result)}</span>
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
            <div class="horizon-head"><span class="h-label">10 分钟后</span><span class="h-val">${result.subs.now.toFixed(1)}</span></div>
            <div class="h-bar"><i style="width:${result.subs.now * 10}%"></i></div>
            <p>当下的心动，减去钱包的肉疼。</p>
          </div>
          <div class="horizon mid">
            <div class="horizon-head"><span class="h-label">10 个月后</span><span class="h-val">${result.subs.mid.toFixed(1)}</span></div>
            <div class="h-bar"><i style="width:${result.subs.mid * 10}%"></i></div>
            <p>享乐适应之后，还剩下多少。</p>
          </div>
          <div class="horizon long">
            <div class="horizon-head"><span class="h-label">10 年后</span><span class="h-val">${result.subs.long.toFixed(1)}</span></div>
            <div class="h-bar"><i style="width:${result.subs.long * 10}%"></i></div>
            <p>十年后回看，它是否仍经得起推敲。</p>
          </div>
        </div>
        <div class="breakdown">
          <div>
            <div class="detail-block">
              <h4>为什么它拿到这个分</h4>
              <ul class="detail-list plus">${reasons}</ul>
            </div>
            <div class="detail-block">
              <h4>也要看清</h4>
              ${caveatsBlock}
            </div>
          </div>
          <aside class="detail-side">
            <div class="weight-box">
              <span>当前权重 · ${PRIORITIES[analysis.scenario.priority].label}优先</span>
              ${weightRows}
            </div>
            ${hexBox}
            ${compareNote}
            <div class="detail-actions">
              <button type="button" class="btn btn-small btn-ghost" data-action="edit" data-id="${escapeHTML(w.id)}">编辑</button>
              <button type="button" class="btn btn-small btn-ghost-danger" data-action="delete" data-id="${escapeHTML(w.id)}">移出愿望池</button>
            </div>
          </aside>
        </div>
      </div>
    </details>`;
}

function pctExpiring(key) {
  return { once: '错过不再', dated: '有期限', open: '随时可做' }[key] || '随时可做';
}

function renderMatrix(results) {
  const rows = results
    .map((r) => {
      const cat = CATEGORIES[r.wish.category];
      const share = r.overBudget
        ? r.priceShare === null
          ? '超预算'
          : `超 ${Math.round(r.priceShare * 100)}%`
        : `${Math.round((r.priceShare || 0) * 100)}%`;
      return `
        <tr class="${r.rank === 1 ? 'is-top' : ''} ${r.overBudget ? 'is-over' : ''}">
          <td class="m-rank">${pad2(r.rank)}</td>
          <td><span class="m-wish">${escapeHTML(r.wish.title)}</span><span class="m-sub">${cat.label} · ¥${fmtMoney(r.wish.price)}</span></td>
          <td class="m-num m-score">${r.score.toFixed(1)}</td>
          <td class="m-num">${r.subs.now.toFixed(1)}</td>
          <td class="m-num">${r.subs.mid.toFixed(1)}</td>
          <td class="m-num">${r.subs.long.toFixed(1)}</td>
          <td class="m-num ${r.overBudget ? 'm-over' : ''}">${share}</td>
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
            <th>#</th><th>愿望</th><th>综合</th><th>10 分钟后</th><th>10 个月后</th><th>10 年后</th><th>预算占用</th><th>省心</th><th>契合</th>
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
  if (!state.scenario.mystic) {
    els.mysticReadout.hidden = true;
    els.mysticReadout.innerHTML = '';
    return;
  }

  els.mysticReadout.hidden = false;
  const top = analysis.results[0];

  if (!top) {
    els.mysticReadout.innerHTML = `<p class="hex-empty">写下一个愿望，再来摇一卦。</p>`;
    return;
  }

  const hex = top.hexagram;
  els.mysticReadout.innerHTML = `
    <div class="mystic-readout-inner">
      <div class="hex-lines" aria-hidden="true">${yaoHTML(hex)}</div>
      <div class="hex-copy">
        <div class="hex-top">
          <span class="hex-tier">${hex.tierLabel}</span>
          <strong>${hex.name}</strong>
          <span class="hex-fate">${top.fortune >= 0 ? '+' : ''}${top.fortune.toFixed(1)}</span>
        </div>
        <p>${escapeHTML(hex.phrase)}</p>
      </div>
    </div>
    <div class="mystic-actions">
      <span class="hex-target">当前首选 · ${escapeHTML(truncate(top.wish.title, 12))}</span>
      <button type="button" class="btn btn-text btn-small" data-action="draw">再摇一卦 ↻</button>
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
  const draft = readWishForm();
  if (!draft.title) {
    els.previewScore.textContent = '待评';
    els.previewScore.classList.add('is-empty');
    els.previewMeta.textContent = '填好名称即可加入';
    els.previewRank.textContent = '';
    return;
  }

  const others = state.wishes.filter((w) => w.id !== ui.editingId);
  const draftWish = {
    ...draft,
    id: ui.editingId || '__draft__',
    createdAt: new Date().toISOString(),
  };
  const single = scoreWish(draftWish, state.scenario);

  els.previewScore.classList.remove('is-empty');
  els.previewScore.textContent = single.score.toFixed(1);
  const shareText = single.overBudget
    ? '超出预算'
    : draft.price === 0
      ? '免费'
      : `占预算 ${Math.round((single.priceShare || 0) * 100)}%`;
  els.previewMeta.textContent = `${CATEGORIES[draft.category].label} · ¥${fmtMoney(draft.price)} · ${shareText}`;

  if (!others.length) {
    els.previewRank.textContent = '加入后就是唯一候选';
    return;
  }

  const combined = scoreAll([...others, draftWish], state.scenario);
  const dr = combined.results.find((r) => r.wish.id === draftWish.id);
  const top = combined.results[0];
  if (dr.rank === 1) {
    const runner = combined.results[1];
    const gap = runner ? dr.score - runner.score : 0;
    els.previewRank.textContent = `会排在第 1 位 · 领先 ${gap.toFixed(1)} 分`;
  } else {
    els.previewRank.textContent = `当前第 ${dr.rank} 名 · 比第 1 名低 ${(top.score - dr.score).toFixed(1)} 分`;
  }
}

function openWishDialog(wishId = null) {
  ui.editingId = wishId;
  const existing = wishId ? state.wishes.find((w) => w.id === wishId) : null;
  const draft = existing ? { ...existing } : createDefaultWishDraft();

  els.wishDialogTitle.textContent = existing ? '编辑这个愿望' : '写下一个愿望';
  els.wishSubmitBtn.textContent = existing ? '保存修改' : '加入愿望池';
  els.wishTitle.value = draft.title || '';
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
  toast(`已锁定：${top.wish.title}`);
}

function unlockDecision() {
  if (!state.decision) return;
  state.decision = null;
  saveAndRender();
  toast('已解锁，继续慢慢挑');
}

function openCertificate(wishId = state.decision?.wishId) {
  if (!wishId) return;
  const result = analysis.results.find((r) => r.wish.id === wishId);
  if (!result) {
    toast('这个愿望已经不在池子里了');
    return;
  }
  ui.certResultId = result.wish.id;
  const date = state.decision?.wishId === result.wish.id ? state.decision.lockedAt : new Date();
  renderCertificate(els.certCanvas, {
    result,
    scenario: analysis.scenario,
    verdict: analysis.verdict,
    date,
  });
  if (!els.certDialog.open) els.certDialog.showModal();
}

async function copySummary() {
  const text = buildSummaryText(analysis);
  if (!text) return;
  const ok = await copyText(text);
  if (ok) {
    toast('裁决书已复制，去发给纠结的自己');
    return;
  }
  els.copyText.value = text;
  if (!els.copyDialog.open) els.copyDialog.showModal();
  window.requestAnimationFrame(() => {
    els.copyText.focus();
    els.copyText.select();
  });
  toast('自动复制没成功，已为你全选文本，按 Ctrl / ⌘ + C 即可');
}

async function deleteWish(id) {
  const wish = state.wishes.find((w) => w.id === id);
  if (!wish) return;
  const locked = state.decision?.wishId === id;
  const ok = await askConfirm({
    title: '把它移出愿望池？',
    body: `「${wish.title}」会被移出愿望池${locked ? '，已经锁定的决定也会一起取消' : ''}。`,
    confirmLabel: '移出',
  });
  if (!ok) return;
  state.wishes = state.wishes.filter((w) => w.id !== id);
  if (locked) state.decision = null;
  ui.expanded.delete(id);
  saveAndRender();
  toast(`已移出：${wish.title}`);
}

async function clearAll() {
  if (!state.wishes.length) {
    toast('愿望池本来就是空的');
    return;
  }
  const ok = await askConfirm({
    title: '清空愿望池？',
    body: '所有愿望会被移出，已锁定的决定也会取消。预算与精力等情境设定会保留。',
    confirmLabel: '清空重写',
  });
  if (!ok) return;
  state.wishes = [];
  state.decision = null;
  ui.expanded.clear();
  saveAndRender();
  toast('愿望池已清空，写点新的吧');
}

async function resetToSample() {
  const hasCustom = state.wishes.some((w) => !w.sample) || state.wishes.length === 0;
  if (hasCustom || state.wishes.length) {
    if (hasCustom) {
      const ok = await askConfirm({
        title: '恢复示例愿望？',
        body: '当前的愿望和情境会全部替换为 5 个示例愿望，已锁定的决定也会取消。',
        confirmLabel: '恢复示例',
      });
      if (!ok) return;
    }
  }
  state = { ...resetSampleState(), persisted: state.persisted };
  ui.expanded.clear();
  ui.view = 'ledger';
  saveAndRender();
  toast('已恢复示例愿望');
}

/* --------------------------------------------------------------------------
   Event wiring
   -------------------------------------------------------------------------- */

els.headerAddBtn.addEventListener('click', () => openWishDialog());
els.sideAddBtn.addEventListener('click', () => openWishDialog());

els.heroSampleBtn.addEventListener('click', () => {
  const allSample = state.wishes.length > 0 && state.wishes.every((w) => w.sample);
  if (allSample) {
    $('#verdict').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('示例就在下面，试试改一改预算和优先级');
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
  if (top?.hexagram) toast(`再摇一卦：${top.hexagram.name} · ${top.hexagram.tierLabel}`);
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
    message = `已更新：${draft.title}`;
  } else {
    const id = `wish-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    state.wishes.push({
      ...draft,
      id,
      createdAt: new Date().toISOString(),
      sample: false,
    });
    message = `已加入愿望池：${draft.title}`;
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
  const result = analysis.results.find((r) => r.wish.id === ui.certResultId);
  const name = result ? `Wish-List-裁决书-${result.wish.title.replace(/[\\/:*?"<>|]/g, '')}.png` : 'Wish-List-裁决书.png';
  const ok = await downloadCanvas(els.certCanvas, name);
  toast(ok ? '裁决书已保存为图片' : '生成图片失败，请再试一次');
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

render();
window.requestAnimationFrame(() => document.body.classList.add('is-ready'));

if (!state.persisted) {
  window.setTimeout(() => toast('浏览器未开启本地存储，本次修改可能不会被保存'), 800);
}
