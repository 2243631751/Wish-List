import { translateV3 } from './v3-i18n.js';
import { categoryCopy, displayFrozenTitle } from './copy.js';
import { fmtMoney, fmtDate } from './format.js';

function tr(lang, key, vars) {
  return translateV3(lang, key, vars);
}

function formatDateOnly(iso, lang) {
  if (!iso) return '—';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return fmtDate(d.toISOString(), 'long', lang);
}

function moneyLabel(value, lang) {
  return `¥${fmtMoney(value, lang)}`;
}

function hoursLabel(value, lang) {
  const n = Number.isFinite(Number(value)) ? Number(value) : 0;
  const rounded = Math.round(n * 10) / 10;
  return `${rounded} ${tr(lang, 'duel.unitHours')}`;
}

function energyLabel(value, lang) {
  return `${value} ${tr(lang, 'duel.unitEnergy')}`;
}

/** Plain-text contract for clipboard fallback, README demos and tests. */
export function buildContractText(decision, lang = 'zh') {
  if (!decision) return '';
  const cat = categoryCopy(lang, decision.category).label;
  const lines = [];
  lines.push(`WISH LIST · ${tr(lang, 'cert.title')}`);
  lines.push(decision.mode === 'probe' ? tr(lang, 'contract.modeProbeBadge') : tr(lang, 'contract.modeCommitBadge'));
  lines.push('');
  lines.push(
    `${lang === 'zh' ? '我选择' : 'I choose'}: ${displayFrozenTitle(decision.wishId, decision.title, lang)}${lang === 'zh' ? '（' : ' ('}${cat}${lang === 'zh' ? '）' : ')'}`,
  );
  lines.push(
    `${lang === 'zh' ? '为它付出' : 'Price'}: ${moneyLabel(decision.money, lang)} · ${hoursLabel(
      decision.hours,
      lang,
    )} · ${energyLabel(decision.energy, lang)}`,
  );
  lines.push(
    `${tr(lang, 'contract.remainingLabel')}: ${moneyLabel(decision.remaining.money, lang)} · ${hoursLabel(
      decision.remaining.hours,
      lang,
    )} · ${energyLabel(decision.remaining.energy, lang)}`,
  );
  const given = decision.givenUp && decision.givenUp.length
    ? decision.givenUp.map((g) => displayFrozenTitle(g.id, g.title, lang)).join(lang === 'en' ? ', ' : '、')
    : tr(lang, 'duel.noGivenUp');
  lines.push(`${tr(lang, 'contract.givenUpLabel')}: ${given}`);
  lines.push(tr(lang, 'contract.bracketPath', { n: decision.bracketPath ?? (decision.bracketHistory || []).length }));
  if (decision.mode === 'probe') {
    lines.push(tr(lang, 'contract.minimalProbe', { probe: decision.probe || tr(lang, 'contract.noProbe') }));
  }
  if (decision.killSignal) lines.push(tr(lang, 'contract.killSignal', { signal: decision.killSignal }));
  lines.push(`${tr(lang, 'contract.reviewLabel')}: ${formatDateOnly(decision.reviewDate, lang)}`);
  if (decision.reason) lines.push(tr(lang, 'contract.signReason', { reason: decision.reason }));
  lines.push(`${tr(lang, 'contract.signedAt', { date: formatDateOnly(decision.committedAt.slice(0, 10), lang) })}`);
  lines.push('');
  lines.push(tr(lang, 'footer.source'));
  return lines.join('\n');
}

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const chars = Array.from(String(text || ''));
  const lines = [];
  let current = '';
  for (const ch of chars) {
    if (ch === '\n') {
      lines.push(current);
      current = '';
      continue;
    }
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  else if (lines.length >= maxLines && current) {
    let last = lines[maxLines - 1] || '';
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last}…`;
  }
  return lines.slice(0, maxLines);
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Render a 1080×1440 contract poster on a Canvas (browser). Returns the canvas.
 */
export function renderContractPoster(decision, lang = 'zh', canvas = null) {
  const cv = canvas || document.createElement('canvas');
  cv.width = 1080;
  cv.height = 1440;
  const ctx = cv.getContext('2d');
  if (!ctx) return cv;
  const W = 1080;
  const H = 1440;
  const isEn = lang === 'en';
  const paper = '#F2EBDD';
  const ink = '#14120F';
  const red = '#D94124';
  const moss = '#2F5747';
  const muted = '#6F6658';
  const card = '#FBF7EC';
  const line = '#CFC4AE';
  const sans = '"Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif';
  const display = '"Arial Black","Microsoft YaHei","Noto Sans SC",sans-serif';
  const mono = '"IBM Plex Mono","Consolas","Courier New",monospace';

  // Paper + engineering grid
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(20,18,15,0.055)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 54) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Top bar
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, W, 104);
  ctx.fillStyle = paper;
  ctx.font = `800 26px ${mono}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('WISH LIST / DECISION CONTRACT', 64, 44);
  ctx.fillStyle = '#E6C84A';
  ctx.font = `700 20px ${mono}`;
  ctx.fillText('V3.0 · FIRST PRINCIPLES · NO FAKE SCORES', 64, 78);
  ctx.fillStyle = paper;
  ctx.font = `800 24px ${mono}`;
  ctx.textAlign = 'right';
  ctx.fillText(decision.mode === 'probe' ? 'PROBE FIRST' : 'EXECUTE NOW', W - 64, 56);

  // Title block
  ctx.textAlign = 'left';
  ctx.fillStyle = red;
  ctx.font = `800 24px ${mono}`;
  ctx.fillText('04 / COMMIT', 64, 168);
  ctx.fillStyle = ink;
  ctx.font = `900 ${isEn ? 68 : 78}px ${display}`;
  const titleLines = wrapLines(ctx, displayFrozenTitle(decision.wishId, decision.title, lang), W - 128 - 190, 2);
  let y = isEn ? 246 : 256;
  for (const ln of titleLines) {
    ctx.fillText(ln, 64, y);
    y += isEn ? 78 : 90;
  }

  // Category + door chips
  const cat = categoryCopy(lang, decision.category).label;
  ctx.font = `700 24px ${sans}`;
  const chipY = Math.max(y + 8, isEn ? 388 : 410);
  const catW = ctx.measureText(cat).width + 40;
  roundedRect(ctx, 64, chipY - 24, catW, 48, 24);
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.fillStyle = paper;
  ctx.fillText(cat, 84, chipY + 1);
  const doorText = tr(lang, `duel.door.${decision.door}`);
  ctx.fillStyle = moss;
  ctx.font = `600 26px ${sans}`;
  ctx.fillText(doorText, 64 + catW + 24, chipY + 1);

  // Seal
  ctx.save();
  ctx.translate(W - 144, 238);
  ctx.rotate(-0.13);
  ctx.strokeStyle = red;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = red;
  ctx.textAlign = 'center';
  ctx.font = `900 38px ${display}`;
  ctx.fillText(isEn ? 'SIGNED' : '已签署', 0, -8);
  ctx.font = `700 15px ${mono}`;
  ctx.fillText(formatDateOnly(decision.committedAt.slice(0, 10), lang).replace(/\s/g, '').slice(0, 14), 0, 30);
  ctx.restore();
  ctx.textAlign = 'left';

  // Price row: three dark cards
  const cardY = 532;
  const gap = 20;
  const colW = (W - 128 - gap * 2) / 3;
  const cols = [
    { label: isEn ? 'MONEY' : '钱', value: moneyLabel(decision.money, lang), sub: decision.hours > 0 ? `${moneyLabel(Math.round(decision.money / decision.hours), lang)}/h` : tr(lang, 'duel.perHourNA') },
    { label: isEn ? 'TIME' : '时间', value: hoursLabel(decision.hours, lang), sub: '' },
    { label: isEn ? 'ENERGY' : '精力', value: energyLabel(decision.energy, lang), sub: '' },
  ];
  cols.forEach((col, i) => {
    const x = 64 + i * (colW + gap);
    roundedRect(ctx, x, cardY, colW, 190, 16);
    ctx.fillStyle = i === 0 ? ink : i === 1 ? moss : red;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `700 21px ${mono}`;
    ctx.fillText(col.label, x + 28, cardY + 40);
    ctx.fillStyle = paper;
    ctx.font = `900 ${i === 0 ? 38 : 34}px ${sans}`;
    ctx.fillText(col.value, x + 28, cardY + 100);
    if (col.sub) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = `600 20px ${sans}`;
      ctx.fillText(wrapLines(ctx, col.sub, colW - 52, 1)[0] || '', x + 28, cardY + 150);
    }
  });

  // Remaining + given up panel
  const panelY = 762;
  const panelH = 286;
  roundedRect(ctx, 64, panelY, W - 128, panelH, 18);
  ctx.fillStyle = card;
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = `700 21px ${mono}`;
  ctx.fillText(tr(lang, 'contract.remainingLabel').toUpperCase(), 96, panelY + 42);
  ctx.fillStyle = ink;
  ctx.font = `800 30px ${sans}`;
  ctx.fillText(
    `${moneyLabel(decision.remaining.money, lang)} · ${hoursLabel(decision.remaining.hours, lang)} · ${energyLabel(
      decision.remaining.energy,
      lang,
    )}`,
    96,
    panelY + 88,
  );

  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, panelY + 122);
  ctx.lineTo(W - 96, panelY + 122);
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = `700 21px ${mono}`;
  ctx.fillText(tr(lang, 'contract.givenUpLabel').toUpperCase(), 96, panelY + 158);
  ctx.fillStyle = ink;
  ctx.font = `600 23px ${sans}`;
  const given = decision.givenUp && decision.givenUp.length
    ? decision.givenUp.map((g) => displayFrozenTitle(g.id, g.title, lang)).join(' · ')
    : tr(lang, 'duel.noGivenUp');
  const givenLines = wrapLines(ctx, given, W - 192, 3);
  givenLines.forEach((ln, i) => ctx.fillText(ln, 96, panelY + 202 + i * 36));

  // Probe / kill signal blocks
  let blockY = 1082;
  const drawBlock = (label, text, accent) => {
    ctx.fillStyle = accent;
    ctx.fillRect(64, blockY, 8, 72);
    ctx.fillStyle = muted;
    ctx.font = `700 20px ${mono}`;
    ctx.fillText(label, 92, blockY + 16);
    ctx.fillStyle = ink;
    ctx.font = `600 25px ${sans}`;
    const lines = wrapLines(ctx, text, W - 200, 2);
    lines.forEach((ln, i) => ctx.fillText(ln, 92, blockY + (lines.length === 1 ? 48 : 42 + i * 30)));
    blockY += lines.length > 1 ? 96 : 84;
  };
  if (decision.mode === 'probe' || decision.probe) {
    drawBlock(
      tr(lang, 'contract.probeLabel').toUpperCase(),
      decision.probe || tr(lang, 'contract.noProbe'),
      '#E6C84A',
    );
  }
  drawBlock(
    tr(lang, 'contract.killLabel').toUpperCase(),
    decision.killSignal || tr(lang, 'contract.noKill'),
    red,
  );

  // Reason if present
  if (decision.reason) {
    ctx.fillStyle = muted;
    ctx.font = `italic 500 23px ${sans}`;
    const reasonLine = wrapLines(ctx, `“${decision.reason}”`, W - 192, 2)[0];
    ctx.fillText(reasonLine, 92, Math.min(blockY + 8, 1288));
  }

  // Bracket meta line above the footer
  ctx.textAlign = 'right';
  ctx.fillStyle = muted;
  ctx.font = `700 18px ${mono}`;
  ctx.fillText(tr(lang, 'contract.bracketPath', { n: decision.bracketPath ?? 0 }), W - 64, H - 118);
  ctx.textAlign = 'left';

  // Footer bar
  ctx.fillStyle = ink;
  ctx.fillRect(0, H - 96, W, 96);
  ctx.fillStyle = paper;
  ctx.font = `700 22px ${mono}`;
  ctx.fillText(tr(lang, 'contract.reviewOn', {
    date: formatDateOnly(decision.reviewDate, lang),
    days: '—',
  }).replace(/\s*（— 天后）|\s*\(— days left\)/, ''), 64, H - 48);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E6C84A';
  ctx.font = `700 20px ${mono}`;
  ctx.fillText('COUNT CONSTRAINTS. THEN CHOOSE.', W - 64, H - 48);
  ctx.textAlign = 'left';
  return cv;
}

export function contractFileName(decision) {
  const safe =
    String(decision?.title || '')
      .replace(/[\\/:*?"<>|\s]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24)
      .replace(/-+$/g, '') || 'wish';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(decision?.reviewDate || '')) ? decision.reviewDate : 'undated';
  return `wish-list-contract-${date}-${safe}.png`;
}

export function downloadCanvas(canvas, filename) {
  if (!canvas || typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.download = filename || 'wish-list-contract.png';
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  link.remove();
}