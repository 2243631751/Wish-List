export function fmtMoney(value, lang = 'zh') {
  const n = Math.round(Number(value) || 0);
  return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'zh-CN').format(n);
}

export function fmtSignedMoney(value, lang = 'zh') {
  const n = Math.round(Number(value) || 0);
  return `${n < 0 ? '-' : ''}¥${fmtMoney(Math.abs(n), lang)}`;
}

export function fmtPct(value, lang = 'zh') {
  if (value === null || value === undefined || !Number.isFinite(value)) return lang === 'en' ? 'Over budget' : '超预算';
  return `${Math.round(value * 100)}%`;
}

export function fmtDate(iso, style = 'long', lang = 'zh') {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  if (style === 'dots') {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  }
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}

export function truncate(text, max = 12) {
  const s = String(text || '');
  return s.length > max ? `${s.slice(0, max)}…` : s;
}