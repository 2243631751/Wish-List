export function fmtMoney(value) {
  const n = Math.round(Number(value) || 0);
  return new Intl.NumberFormat('zh-CN').format(n);
}

export function fmtPct(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '超预算';
  return `${Math.round(value * 100)}%`;
}

export function fmtDate(iso, style = 'long') {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  if (style === 'dots') {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  }
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}

export function truncate(text, max = 12) {
  const s = String(text || '');
  return s.length > max ? `${s.slice(0, max)}…` : s;
}
