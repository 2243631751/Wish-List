import { fmtMoney, fmtDate, fmtPct } from './format.js';
import { getCopy, normalizeLang } from './copy.js';
import { linesTopDown } from './hexagram.js';

const W = 1080;
const H = 1440;

const SERIF = '"Noto Serif SC", "Songti SC", "STSong", "Source Han Serif SC", "SimSun", Georgia, serif';
const SANS = '"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const MONO = '"Cascadia Mono", "SFMono-Regular", "Consolas", monospace';

const INK = '#1b1814';
const INK_SOFT = '#4b443a';
const MUTED = '#817768';
const FAINT = '#a69c8b';
const LINE = '#d9cfbd';
const LINE_STRONG = '#bdb09a';
const CINNABAR = '#cf3c24';
const MOSS = '#2f5747';
const GOLD = '#b4862f';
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
  const x1 = inset;
  const y1 = inset;
  const x2 = W - inset;
  const y2 = H - inset;
  const corners = [
    [x1, y1, 1, 1],
    [x2, y1, -1, 1],
    [x1, y2, 1, -1],
    [x2, y2, -1, -1],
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

function drawSeal(ctx, x, y, size) {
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
  ctx.font = `700 ${Math.round(size * 0.3)}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rightX = size * 0.685;
  const leftX = size * 0.315;
  ctx.fillText('愿', rightX, size * 0.315);
  ctx.fillText('望', rightX, size * 0.705);
  ctx.fillText('裁', leftX, size * 0.315);
  ctx.fillText('决', leftX, size * 0.705);
  ctx.restore();
}

function drawYao(ctx, lines, x, y, width) {
  const gap = 7;
  const barH = 5;
  lines.forEach((solid, i) => {
    const yy = y + i * (barH + gap);
    ctx.fillStyle = GOLD;
    if (solid) {
      ctx.fillRect(x, yy, width, barH);
    } else {
      const half = (width - 10) / 2;
      ctx.fillRect(x, yy, half, barH);
      ctx.fillRect(x + half + 10, yy, half, barH);
    }
  });
}

/**
 * 把一场裁决画成 1080×1440 的「愿望裁决书」海报。
 * @param {HTMLCanvasElement} canvas
 * @param {{result: object, scenario: object, verdict: object, date?: Date|string, lang?: 'zh'|'en'}} data
 */
export function renderCertificate(canvas, data) {
  const { result, scenario, verdict } = data;
  const locale = normalizeLang(data.lang || result.lang);
  const copy = getCopy(locale);
  const isEn = locale === 'en';
  const wish = result.wish;
  const cat = copy.categories[wish.category];
  const dateStr = fmtDate(data.date || new Date(), 'dots', locale);
  const dateLong = fmtDate(data.date || new Date(), 'long', locale);
  const ctx = canvas.getContext('2d');

  canvas.width = W;
  canvas.height = H;

  // Paper
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // Subtle paper fibre / grain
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

  // Warm halo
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
  ctx.font = `600 19px ${MONO}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  drawTracked(ctx, copy.poster.brand, 84, 104, copy.poster.brand.length > 18 ? 2 : 3.2);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = `500 17px ${MONO}`;
  drawTracked(ctx, `NO. ${dateStr.replaceAll('.', '')}`, 996, 104, 2.2, 'right');
  drawRule(ctx, 84, 996, 124, INK, []);

  // Title
  ctx.fillStyle = INK;
  ctx.font = `700 ${isEn ? 64 : 94}px ${SERIF}`;
  ctx.textBaseline = 'alphabetic';
  drawTracked(ctx, copy.poster.title, 540, isEn ? 242 : 252, isEn ? 4 : 14, 'center');
  ctx.fillStyle = MUTED;
  ctx.font = `500 15px ${MONO}`;
  drawTracked(ctx, copy.poster.subtitle, 540, 292, 5, 'center');

  // Ornament
  ctx.strokeStyle = CINNABAR;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(440, 324);
  ctx.lineTo(524, 324);
  ctx.moveTo(556, 324);
  ctx.lineTo(640, 324);
  ctx.stroke();
  ctx.fillStyle = CINNABAR;
  ctx.save();
  ctx.translate(540, 324);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();

  // Intro
  ctx.fillStyle = MUTED;
  ctx.font = `400 ${isEn ? 22 : 25}px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(copy.poster.intro, 540, 392);

  // Wish title (auto shrink + wrap)
  const metaY = 614;
  let titleSize = isEn ? 74 : 86;
  let titleLines = [wish.title];
  while (titleSize > 42) {
    ctx.font = `700 ${titleSize}px ${SERIF}`;
    titleLines = wrapText(ctx, wish.title, 860);
    if (titleLines.length <= 2) break;
    titleSize -= 6;
  }
  if (titleLines.length > 2) titleLines = fitLines(ctx, wish.title, 860, 2);
  const lineHeight = titleSize * 1.22;
  const lastBaseline = metaY - 48;
  const firstBaseline = lastBaseline - (titleLines.length - 1) * lineHeight;
  ctx.fillStyle = INK;
  ctx.font = `700 ${titleSize}px ${SERIF}`;
  ctx.textAlign = 'center';
  titleLines.forEach((line, i) => {
    ctx.fillText(line, 540, firstBaseline + i * lineHeight);
  });

  // Meta line
  const priceText = wish.price === 0 ? copy.poster.free : `¥${fmtMoney(wish.price, locale)}`;
  const pctText = fmtPct(result.priceShare, locale);
  const shareText = result.overBudget ? copy.poster.overBudget(pctText) : copy.poster.budgetShare(pctText);
  const metaText = `${cat.label}  ·  ${priceText}  ·  ${shareText}`;
  ctx.fillStyle = result.overBudget ? CINNABAR : INK_SOFT;
  ctx.font = `500 ${isEn ? 21 : 22}px ${SANS}`;
  drawTracked(ctx, metaText, 540, metaY, 1.6, 'center');

  drawRule(ctx, 84, 996, 654, LINE_STRONG, [4, 6]);

  // Score block (left)
  ctx.textAlign = 'left';
  ctx.fillStyle = CINNABAR;
  ctx.font = `700 214px ${SERIF}`;
  ctx.fillText(result.score.toFixed(1), 72, 894);
  ctx.fillStyle = MUTED;
  ctx.font = `500 22px ${MONO}`;
  ctx.fillText('/ 10', 386, 834);
  ctx.fillStyle = INK_SOFT;
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText(copy.poster.overall, 86, 944);
  ctx.fillStyle = MUTED;
  ctx.font = `500 17px ${SANS}`;
  ctx.fillText(copy.poster.clarity(verdict.clarity), 86, 978);

  // 10 / 10 / 10 (right)
  const horizons = [
    { label: copy.poster.horizons[0], value: result.subs.now, color: CINNABAR },
    { label: copy.poster.horizons[1], value: result.subs.mid, color: MOSS },
    { label: copy.poster.horizons[2], value: result.subs.long, color: GOLD },
  ];
  let hy = 730;
  horizons.forEach((h) => {
    ctx.fillStyle = MUTED;
    ctx.font = `500 18px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(h.label, 536, hy);
    ctx.fillStyle = INK;
    ctx.font = `700 30px ${SERIF}`;
    ctx.textAlign = 'right';
    ctx.fillText(h.value.toFixed(1), 996, hy + 2);
    ctx.fillStyle = 'rgba(27, 24, 20, 0.09)';
    ctx.fillRect(536, hy + 16, 460, 5);
    ctx.fillStyle = h.color;
    ctx.fillRect(536, hy + 16, (460 * Math.max(0, Math.min(10, h.value))) / 10, 5);
    hy += 68;
  });

  // Hexagram note (right, under horizons)
  if (scenario.mystic && result.hexagram) {
    const hex = result.hexagram;
    const fateText = copy.poster.fate(
      `${result.fortune >= 0 ? '+' : ''}${result.fortune.toFixed(1)}`,
      hex.name,
      hex.phrase,
    );
    ctx.fillStyle = GOLD;
    ctx.font = `500 ${isEn ? 14 : 17}px ${SANS}`;
    ctx.textAlign = 'left';
    const fateLines = fitLines(ctx, fateText, 452, isEn ? 2 : 2);
    const startY = isEn ? 928 : 940;
    fateLines.forEach((line, i) => ctx.fillText(line, 536, startY + i * 20));
    ctx.fillStyle = MUTED;
    ctx.font = `500 15px ${MONO}`;
    drawTracked(ctx, `${hex.tierLabel} · ${hex.tierMark}`, 536, startY + fateLines.length * 20 + 4, 1.6);
  }

  drawRule(ctx, 84, 996, 1008, LINE_STRONG, [4, 6]);

  // Reasons (left bottom)
  ctx.fillStyle = CINNABAR;
  ctx.font = `600 16px ${MONO}`;
  ctx.textAlign = 'left';
  drawTracked(ctx, copy.poster.why, 84, 1042, 2.2);

  const reasons = (result.reasons || []).slice(0, 3);
  let ry = 1082;
  const maxReasonWidth = 724;
  ctx.font = `400 22px ${SANS}`;
  for (const reason of reasons) {
    const lines = wrapText(ctx, reason, maxReasonWidth - 30);
    ctx.fillStyle = CINNABAR;
    ctx.font = `700 22px ${MONO}`;
    ctx.fillText('+', 86, ry);
    ctx.fillStyle = INK_SOFT;
    ctx.font = `400 22px ${SANS}`;
    lines.forEach((line, idx) => {
      ctx.fillText(line, 114, ry + idx * 32);
    });
    ry += lines.length * 32 + 12;
    if (ry > 1180) break;
  }

  // Seal
  drawSeal(ctx, 862, 1034, 124);

  // Bottom quote
  drawRule(ctx, 84, 996, 1238, LINE, []);
  ctx.fillStyle = INK;
  ctx.font = `600 ${isEn ? 24 : 30}px ${SERIF}`;
  ctx.textAlign = 'center';
  if (isEn) {
    const quoteLines = wrapText(ctx, copy.poster.quote, 860);
    const shown = quoteLines.slice(0, 2);
    shown.forEach((line, i) => {
      drawTracked(ctx, line, 540, 1268 + i * 30, 0.4, 'center');
    });
    ctx.fillStyle = MUTED;
    ctx.font = `500 17px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(copy.poster.issued(dateLong), 540, shown.length > 1 ? 1338 : 1304);
  } else {
    drawTracked(ctx, copy.poster.quote, 540, 1296, 3.5, 'center');
    ctx.fillStyle = MUTED;
    ctx.font = `500 17px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(copy.poster.issued(dateLong), 540, 1338);
  }

  // Tiny footer
  ctx.fillStyle = FAINT;
  ctx.font = `500 13px ${MONO}`;
  drawTracked(ctx, copy.poster.mini, 540, 1368, 2.4, 'center');

  return canvas;
}

export function downloadCanvas(canvas, filename) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      resolve(true);
    }, 'image/png');
  });
}