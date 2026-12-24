// Đọc / ghi Excel ngay trên trình duyệt (SheetJS). Chuyển từ excel_io.py của bản offline 1.7.6.
import { loadScript } from './ui.js?v=2026.12.23.20';

const XLSX_URL = 'lib/xlsx-0.18.5/xlsx.full.min.js';
export async function xlsx() { await loadScript(XLSX_URL); return window.XLSX; }

export const normText = (v) => String(v ?? '').trim().split(/\s+/).filter(Boolean).join(' ');
export function normKey(v) {
  let t = normText(v).toUpperCase().replace(/Đ/g, 'D').replace(/đ/g, 'd');
  t = t.normalize('NFD').replace(/[̀-ͯ]/g, '');
  return t.replace(/[^A-Z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean).join(' ');
}

export async function downloadXlsx(filename, sheets) {
  const X = await xlsx();
  const wb = X.utils.book_new();
  for (const s of sheets) {
    const ws = X.utils.aoa_to_sheet(s.rows);
    const ncol = Math.max(...s.rows.map((r) => r.length), 1);
    ws['!cols'] = s.widths ? s.widths.map((w) => ({ wch: w }))
      : Array.from({ length: ncol }, (_, c) => ({ wch: Math.min(Math.max(...s.rows.map((r) => String(r[c] ?? '').split('\n').reduce((m, l) => Math.max(m, l.length), 0)), 8) + 3, 40) }));
    if (s.freeze) ws['!freeze'] = s.freeze;
    X.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
  }
  X.writeFile(wb, filename);
}
