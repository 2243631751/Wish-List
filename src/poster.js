import { fmtDate, fmtMoney, fmtSignedMoney } from './format.js';
import { getCopy, normalizeLang, displayWishNeed, displayWishTitle } from './copy.js';

const W = 1080;
const H = 1440;

const SERIF = '"Noto Serif SC", "Songti SC", "STSong", "Source Han Serif SC", "SimSun", Georgia, serif';
const SANS = '"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const MONO = '"Cascadia Mono", "SFMono-Regular", "Consolas", monospace';

const INK = '#1b1814';
const INK_SOFT = '#4b443a';
const MUTED = '#817768';
const LINE = '#d9cfbd';
const LINE_STRONG = '#bdb09a';
const CINNABAR = '#cf3c24';
const CARD = '#fbf7ee';
const PAPER = '#f4efe4';

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** CJK 逐字断行；拉丁文按词断行，长词再按字符拆分 */
function wrapText(ctx, text, maxWidth) {
  const tokens = String(text).match(/[\u2e80-\u9fff]|[^\s\u2e80-\u9fff]+|\s+/gu) || [];
  const lines = [];
  let line = '';
  const pushLine = () => {
    lines.push(line.trimEnd());
    line = '';
  };
  for (const token of tokens) {
    if (/^\s+$/.test(token)) {
      if (line) line += ' ';
      continue;
    }
    const test = line + token;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
      continue;
    }
    if (line.trim()) pushLine();
    if (ctx.measureText(token).width <= maxWidth) {
      line = token;
    } else {
      for (const char of token) {
        const next = line + char;
        if (ctx.measureText(next).width > maxWidth && line) pushLine();
        line += char;
      }
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

function fitLines(ctx, text, maxWidth, maxLines) {
  const lines = wrapText(ctx, text, maxWidth);
  if (lines.length <= maxLines) return lines;
  const clipped = lines.slice(0, maxLines);
  let last = clipped[maxLines - 1];
  while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
  clipped[maxLines - 1] = `${last.trimEnd()}…`;
  return clipped;
}

function trackedWidth(ctx, text, spacing) {
  let width = 0;
  for (const char of String(text)) width += ctx.measureText(char).width + spacing;
  return Math.max(0, width - spacing);
}

function drawTracked(ctx, text, x, y, spacing, align = 'left') {
  const chars = [...String(text)];
  const total = trackedWidth(ctx, text, spacing);
  let cursor = x;
  if (align === 'center') cursor = x - total / 2;
  else if (align === 'right') cursor = x - total;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (const char of chars) {
    ctx.fillText(char, cursor, y);
    cursor += ctx.measureText(char).width + spacing;
  }
  ctx.textAlign = prevAlign;
  return total;
}

function drawRule(ctx, x1, x2, y, color = LINE_STRONG, dash = []) {
  ctx.save();
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function drawCornerTicks(ctx, inset, len) {
  ctx.save();
  ctx.strokeStyle = CINNABAR;
  ctx.lineWidth = 2;
  const corners = [
    [inset, inset, 1, 1],
    [W - inset, inset, -1, 1],
    [inset, H - inset, 1, -1],
    [W - inset, H - inset, -1, -1],
  ];
  for (const [x, y, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + dx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSeal(ctx, x, y, size, copy) {
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.translate(-size / 2, -size / 2);

  ctx.strokeStyle = CINNABAR;
  ctx.lineWidth = Math.max(4, size * 0.042);
  ctx.strokeRect(0, 0, size, size);
  ctx.lineWidth = Math.max(1.5, size * 0.014);
  ctx.strokeRect(size * 0.085, size * 0.085, size * 0.83, size * 0.83);

  ctx.fillStyle = CINNABAR;
  const top = copy.poster.sealTop;
  const bottom = copy.poster.sealBottom;
  const isEn = top.length > 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (isEn) {
    ctx.font = `700 ${Math.round(size * 0.22)}px ${MONO}`;
    ctx.fillText(top, size / 2, size * 0.34);
    ctx.fillText(bottom, size / 2, size * 0.68);
  } else {
    ctx.font = `700 ${Math.round(size * 0.31)}px ${SERIF}`;
    ctx.fillText(top, size / 2, size * 0.33);
    ctx.fillText(bottom, size / 2, size * 0.69);
  }
  ctx.restore();
}

function signedHours(value, isEn) {
  return `${value < 0 ? '-' : ''}${Math.abs(value)}${isEn ? 'h' : '小时'}`;
}

function signedEnergy(value, isEn) {
  return `${value < 0 ? '-' : ''}${Math.abs(value)}${isEn ? ' pts' : ' 格'}`;
}

function fitFontSize(ctx, text, maxWidth, start, family, weight = 700) {
  let size = start;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 18);
  return size;
}

function drawMetric(ctx, { center, top, label, value, isEn }) {
  ctx.fillStyle = MUTED;
  ctx.font = `600 14px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  drawTracked(ctx, label, center, top + 40, 2.2, 'center');

  const maxW = 250;
  ctx.fillStyle = INK;
  const size = fitFontSize(ctx, value, maxW, isEn ? 42 : 46, SERIF, 700);
  ctx.font = `700 ${size}px ${SERIF}`;
  ctx.fillText(value, center, top + 104);
}

/**
 * 把一次选择画成 1080×1440 的「取舍记录」海报。
 * @param {HTMLCanvasElement} canvas
 * @param {{item: object, allItems: Array, decision: object, date?: Date|string, lang?: 'zh'|'en'}} data
 */
export function renderCertificate(canvas, data) {
  const locale = normalizeLang(data.lang || 'zh');
  const copy = getCopy(locale);
  const isEn = locale === 'en';
  const { item, decision } = data;
  const wish = item.wish;
  const title = displayWishTitle(wish, locale);
  const need = displayWishNeed(wish, locale);
  const category = copy.categories[wish.category].label;
  const categoryEn = getCopy('en').categories[wish.category].label.toUpperCase();
  const others = (data.allItems || []).filter((x) => x.wish.id !== wish.id).map((x) => displayWishTitle(x.wish, locale));
  const dateObj = data.date || decision?.lockedAt || new Date();
  const dateDots = fmtDate(dateObj, 'dots', locale);
  const dateLong = fmtDate(dateObj, 'long', locale);

  const ctx = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;

  // Paper
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  const rand = seededRandom(20261228);
  for (let i = 0; i < 3600; i += 1) {
    const x = rand() * W;
    const y = rand() * H;
    const r = rand() * 1.4 + 0.3;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(70, 52, 25, 0.045)' : 'rgba(255, 253, 246, 0.06)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const halo = ctx.createRadialGradient(W * 0.82, 120, 20, W * 0.82, 120, 520);
  halo.addColorStop(0, 'rgba(207, 60, 36, 0.07)');
  halo.addColorStop(1, 'rgba(207, 60, 36, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // Frames
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.strokeStyle = LINE_STRONG;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(44, 44, W - 88, H - 88);
  drawCornerTicks(ctx, 44, 26);

  // Header
  ctx.fillStyle = INK_SOFT;
  ctx.font = `600 17px ${MONO}`;
  ctx.textBaseline = 'alphabetic';
  drawTracked(ctx, copy.poster.brand, 84, 104, 2.4);
  ctx.fillStyle = MUTED;
  ctx.font = `500 15px ${MONO}`;
  drawTracked(ctx, `NO. ${dateDots.replaceAll('.', '')}`, 996, 104, 2, 'right');
  drawRule(ctx, 84, 996, 124, INK, []);

  // Title
  ctx.fillStyle = INK;
  ctx.font = `700 ${isEn ? 54 : 88}px ${SERIF}`;
  drawTracked(ctx, copy.poster.title, 540, isEn ? 226 : 246, isEn ? 4 : 12, 'center');
  ctx.fillStyle = MUTED;
  ctx.font = `500 14px ${MONO}`;
  drawTracked(ctx, copy.poster.subtitle, 540, 286, isEn ? 2.4 : 3.2, 'center');

  // Ornament
  ctx.strokeStyle = CINNABAR;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(438, 316);
  ctx.lineTo(522, 316);
  ctx.moveTo(558, 316);
  ctx.lineTo(642, 316);
  ctx.stroke();
  ctx.fillStyle = CINNABAR;
  ctx.save();
  ctx.translate(540, 316);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();

  // Chosen label
  ctx.fillStyle = CINNABAR;
  ctx.font = `600 16px ${MONO}`;
  drawTracked(ctx, copy.poster.chosenLabel, 540, 394, 3, 'center');

  // Chosen title
  ctx.fillStyle = INK;
  const titleSize = isEn ? 46 : 60;
  ctx.font = `700 ${titleSize}px ${SERIF}`;
  const titleLines = fitLines(ctx, title, 880, 2);
  const titleLineH = isEn ? 56 : 74;
  const titleStart = titleLines.length > 1 ? 452 : 486;
  titleLines.forEach((line, i) => {
    ctx.textAlign = 'center';
    ctx.fillText(line, 540, titleStart + i * titleLineH);
  });
  const lastTitleBaseline = titleStart + (titleLines.length - 1) * titleLineH;

  // Category pill
  const pillText = isEn ? category.toUpperCase() : `${category} · ${categoryEn}`;
  ctx.font = `600 14px ${MONO}`;
  const pillW = Math.min(760, ctx.measureText(pillText).width + 62);
  const pillTop = lastTitleBaseline + 28;
  const pillH = 36;
  const pillX = 540 - pillW / 2;
  ctx.fillStyle = CARD;
  ctx.fillRect(pillX, pillTop, pillW, pillH);
  ctx.strokeStyle = LINE_STRONG;
  ctx.lineWidth = 1;
  ctx.strokeRect(pillX, pillTop, pillW, pillH);
  ctx.fillStyle = INK_SOFT;
  drawTracked(ctx, pillText, 540, pillTop + 24, 1.6, 'center');

  // Need
  ctx.fillStyle = INK_SOFT;
  ctx.font = `${isEn ? 23 : 26}px ${SERIF}`;
  const needLines = fitLines(ctx, need || copy.poster.noNeed, 820, 2);
  const needLineH = isEn ? 32 : 36;
  const needStart = pillTop + pillH + 48;
  needLines.forEach((line, i) => {
    ctx.textAlign = 'center';
    ctx.fillText(line, 540, needStart + i * needLineH);
  });
  const lastNeedBaseline = needStart + (needLines.length - 1) * needLineH;
  const panelTop = Math.max(632, lastNeedBaseline + 42);
  const panelH = 190;
  const panelBottom = panelTop + panelH;

  // Cost panel
  ctx.fillStyle = CARD;
  ctx.fillRect(84, panelTop, 912, panelH);
  ctx.strokeStyle = LINE_STRONG;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(84, panelTop, 912, panelH);
  ctx.fillStyle = CINNABAR;
  ctx.fillRect(84, panelTop, 96, 4);
  // vertical dividers
  ctx.save();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  [388, 692].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, panelTop + 26);
    ctx.lineTo(x, panelTop + panelH - 50);
    ctx.stroke();
  });
  ctx.restore();

  drawMetric(ctx, {
    center: 236,
    top: panelTop,
    label: copy.poster.costLabel,
    value: `¥${fmtMoney(item.cost.money, locale)}`,
    isEn,
  });
  drawMetric(ctx, {
    center: 540,
    top: panelTop,
    label: isEn ? 'TIME' : '时间',
    value: copy.poster.hours(item.cost.hours),
    isEn,
  });
  drawMetric(ctx, {
    center: 844,
    top: panelTop,
    label: isEn ? 'ENERGY' : '精力',
    value: copy.poster.energy(item.cost.energy),
    isEn,
  });

  ctx.fillStyle = MUTED;
  ctx.font = `500 16px ${MONO}`;
  ctx.textAlign = 'center';
  drawTracked(
    ctx,
    copy.poster.remainingShort(
      fmtSignedMoney(item.remaining.money, locale),
      signedHours(item.remaining.hours, isEn),
      signedEnergy(item.remaining.energy, isEn),
    ),
    540,
    panelTop + panelH - 24,
    0.8,
    'center',
  );

  // Given up
  let cursorY = panelBottom + 48;
  ctx.fillStyle = CINNABAR;
  ctx.font = `600 15px ${MONO}`;
  ctx.textAlign = 'left';
  drawTracked(ctx, copy.poster.givenUpLabel, 84, cursorY, 1.8);

  ctx.fillStyle = INK;
  ctx.font = `${isEn ? 24 : 26}px ${SERIF}`;
  const givenText = others.length ? others.join(copy.poster.givenUpSep) : copy.poster.noOthers;
  const givenLines = fitLines(ctx, givenText, 880, 2);
  cursorY += 42;
  givenLines.forEach((line, i) => {
    ctx.textAlign = 'left';
    ctx.fillText(line, 84, cursorY + i * 35);
  });
  cursorY += (givenLines.length - 1) * 35 + 50;

  // Reason
  ctx.fillStyle = CINNABAR;
  ctx.font = `600 15px ${MONO}`;
  ctx.textAlign = 'left';
  drawTracked(ctx, copy.poster.reasonLabel, 84, cursorY, 1.8);

  ctx.fillStyle = INK_SOFT;
  ctx.font = `${isEn ? 24 : 26}px ${SERIF}`;
  const reasonLines = fitLines(ctx, decision?.reason || copy.poster.noReason, 740, 2);
  cursorY += 40;
  reasonLines.forEach((line, i) => {
    ctx.textAlign = 'left';
    ctx.fillText(line, 84, cursorY + i * 34);
  });

  // Footer quote + seal
  const quoteLines = copy.poster.footer.split('\n');
  ctx.fillStyle = INK;
  ctx.font = `600 ${isEn ? 22 : 24}px ${SERIF}`;
  ctx.textAlign = 'left';
  quoteLines.forEach((line, i) => ctx.fillText(line, 84, 1238 + i * 40));
  drawSeal(ctx, 860, 1180, 112, copy);

  drawRule(ctx, 84, 996, 1316, INK, []);
  ctx.fillStyle = MUTED;
  ctx.font = `500 14px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText(dateLong, 84, 1354);
  ctx.textAlign = 'right';
  drawTracked(ctx, copy.poster.brand, 996, 1354, 1.4, 'right');
}

export function downloadCanvas(canvas, filename) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('empty blob'));
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        resolve();
      }, 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}