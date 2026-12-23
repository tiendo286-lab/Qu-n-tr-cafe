// Nhập hàng từ kho tổng (bước 31): đọc phiếu xuất Excel (thẻ nhận hàng kiểu cũ trong phiếu chốt ca đã bỏ, tệp 243)
import { html } from './ui.js?v=2026.12.23.10';
import { xlsx, normKey, normText } from './excel.js?v=2026.12.23.10';

// ---------------------------------------------------------------- Đọc file Excel "Phiếu xuất điều chuyển"
export const parseNum = (v) => {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return v;
  let s = String(v).trim().replace(/\s/g, '');
  // dấu ngăn nghìn chỉ khi phần đầu bắt đầu bằng 1–9 (đợt 4, 22/12: ô chữ "0.500" / "0,500" là 0,5 — trước đây đọc thành 500)
  if (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(',', '.');
  if (!/\d/.test(s)) return null;   // chữ không có số: không đọc thành 0
  const n = Number(s.replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : null;
};
function parseDate(v, X) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') { const d = X.SSF.parse_date_code(v); if (d) return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')} ${String(d.H).padStart(2, '0')}:${String(d.M).padStart(2, '0')}`; }
  const m = String(v).match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:\D+(\d{1,2}):(\d{2}))?/);
  const that = (y, mo, d) => { const x = new Date(Date.UTC(+y, +mo - 1, +d)); return x.getUTCFullYear() === +y && x.getUTCMonth() === +mo - 1 && x.getUTCDate() === +d; };   // ngày có thật (11/30/2026 thì không)
  if (m && !that(m[3], m[2], m[1])) return null;
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}${m[4] ? ` ${m[4].padStart(2, '0')}:${m[5]}` : ' 00:00'}`;
  const iso = String(v).match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  return iso && that(iso[1], iso[2], iso[3]) ? `${iso[1]}-${iso[2]}-${iso[3]} ${iso[4] || '00'}:${iso[5] || '00'}` : null;
}
export async function parseXuatExcel(file) {
  const X = await xlsx();
  let wb;
  try { wb = X.read(await file.arrayBuffer(), { type: 'array', cellDates: false }); } catch (e) { throw new Error('Không mở được file Excel: ' + e.message); }
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = X.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true, blankrows: true });
  let r0 = 0; try { r0 = X.utils.decode_range(ws['!ref']).s.r; } catch (_) { /* bảng bắt đầu từ dòng 1 */ }
  const hi = rows.findIndex((r) => { const k = (r || []).map(normKey); return k.includes('TEN HANG') && k.includes('SO LUONG'); });
  if (hi < 0) throw new Error('Không thấy bảng hàng (cần cột "Tên hàng" và "Số lượng"). File có đúng là phiếu xuất kho tổng không?');
  const meta = {};
  rows.slice(0, hi).forEach((r) => {
    const cells = (r || []).filter((c) => c !== null && c !== '');
    if (!cells.length) return;
    let label; let value;
    if (cells.length === 1 && String(cells[0]).includes(':')) { const s = String(cells[0]); label = s.slice(0, s.indexOf(':')); value = s.slice(s.indexOf(':') + 1); }
    else { label = cells[0]; value = cells[1]; }
    meta[normKey(label)] = typeof value === 'string' ? normText(value) : value;
    if (!meta._title && cells.length === 1 && !String(cells[0]).includes(':')) meta._title = normText(cells[0]);
  });
  const H = rows[hi].map(normKey);
  const col = (...names) => names.map((n) => H.indexOf(n)).find((i) => i >= 0) ?? -1;
  const c = { code: col('MA HANG', 'MA SP', 'MA'), name: col('TEN HANG', 'TEN SAN PHAM'), unit: col('TEN DON VI TINH', 'DON VI TINH', 'DVT', 'MA DON VI TINH'),
    qty: col('SO LUONG', 'SL'), price: col('DON GIA', 'GIA'), amount: col('TONG', 'THANH TIEN', 'TONG TIEN') };
  const lines = []; const bad = []; let total = null;
  for (const [k, r] of rows.slice(hi + 1).entries()) {
    const dong = `dòng ${r0 + hi + 2 + k}`;   // số dòng như Excel hiện
    if (!r || r.every((x) => x === null || x === '')) continue;
    const first = normKey(r.find((x) => x !== null && x !== '') ?? '');
    if (first.startsWith('TONG')) { total = parseNum(c.amount >= 0 ? r[c.amount] : null) ?? parseNum([...r].reverse().find((x) => parseNum(x) !== null)); break; }
    const name = normText(r[c.name]);
    if (!name) continue;
    const L = { code: c.code >= 0 ? normText(r[c.code]) : '', name, unit: c.unit >= 0 ? normText(r[c.unit]) : '',
      qty: parseNum(r[c.qty]) ?? 0, price: c.price >= 0 ? parseNum(r[c.price]) : null, amount: c.amount >= 0 ? parseNum(r[c.amount]) : null };
    const rawQ = normText(r[c.qty] ?? '');   // ô số lượng là chữ / trống → báo, không coi là 0 (03/12 a4.23: cả dòng chỉ có tên hàng — dừng, báo đúng dòng, không lưu)
    if (parseNum(r[c.qty]) === null) bad.push(`${dong} "${name}": số lượng ${rawQ ? `"${rawQ}" không đọc được` : 'để trống'}`);
    else if ([L.qty, L.price, L.amount].some((x) => x !== null && x < 0)) bad.push(`${dong} "${name}": có số âm`);
    lines.push(L);
  }
  if (!lines.length) throw new Error('File không có dòng hàng nào.');
  if (bad.length) throw new Error(`Không đọc được ${bad.length} dòng hàng — sửa file rồi tải lại: ${bad.slice(0, 3).join('; ')}${bad.length > 3 ? '…' : ''}`);
  if (total !== null && total < 0) throw new Error('Tổng tiền của file là số âm — kiểm tra lại file.');
  const sum = lines.reduce((s, l) => s + Number(l.amount || 0), 0);
  const kho = String(meta['KHO NHAP'] || '');
  const km = kho.match(/^(.*?)\s*\(([A-Za-z0-9]+)\)\s*$/);
  return { title: meta._title || '', doc_no: normText(meta['SO DON'] || meta['SO PHIEU'] || meta['MA PHIEU'] || ''),
    ship_at: parseDate(meta['THOI GIAN XUAT'] ?? meta['NGAY XUAT'] ?? meta['NGAY TAO'], X),
    kho_name: km ? km[1] : kho, kho_code: km ? km[2] : (kho ? normKey(kho).replace(/ /g, '_') : ''),
    kho_xuat: String(meta['KHO XUAT'] || ''), ref: String(meta['THAM CHIEU'] || ''), src_creator: String(meta['NGUOI TAO'] || ''),
    lines, total: Math.round(total ?? sum), sum, file_name: file.name };
}
// tệp 243: gộp dòng trùng (cùng mã, không có mã thì cùng tên; cùng đơn vị) như máy chủ làm khi ghép phiếu
export function gopTrung(list, cong) {
  const up = (v) => String(v ?? '').trim().replace(/\s+/g, ' ').toUpperCase(); const M = new Map();
  list.forEach((x) => { const k = (up(x.code) ? 'm:' + up(x.code) : 't:' + up(x.name)) + '|' + up(x.unit); const y = M.get(k); if (!y) M.set(k, { ...x }); else cong.forEach((f) => { y[f] = Number(y[f] || 0) + Number(x[f] || 0); }); });
  return [...M.values()];
}
// Đoán cơ sở từ tên kho nhập: "Milano Coffee - Lê Hồng Phong" → chữ cái đầu "LHP"
export function guessBranch(khoName, branches) {
  const tail = String(khoName || '').split(' - ').pop();
  const ini = normKey(tail).split(' ').map((w) => w[0]).join('');
  const k = normKey(khoName);
  return (branches.find((b) => normKey(b.code) === ini || normKey(b.display_code || '') === ini)
    || branches.find((b) => k.includes(normKey(b.name)) || normKey(b.name).includes(normKey(tail))) || {}).id || null;
}

export const NH_CSS = html`<style>
  .nh-card { border: 1px solid var(--line); border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 10px; background: var(--card); }
  .nh-card.todo { border-color: var(--warn-line, #f59e0b); background: var(--warn-bg); }
  .nh-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; flex-wrap: wrap; }
  .nh-pills { display: flex; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
  .nh-t td, .nh-t th { padding: 6px 8px; } .table .r { text-align: right; }
  .nh-t tr.nh-off td { background: var(--off-bg); }
  .nh-red { color: #b91c1c; font-weight: 700; }
  .nh-qbox { display: inline-flex; gap: 4px; align-items: center; }
  .nh-q { width: 90px; text-align: right; } .nh-q.nh-bad { border-color: #b91c1c; background: #fff1f2; }
  .nh-cam { cursor: pointer; white-space: nowrap; font-size: 15px; }
  .nh-photos .ph figcaption { position: absolute; left: 0; right: 0; bottom: 0; font-size: 11px; background: rgba(0,0,0,.55); color: #fff; text-align: center; padding: 1px 2px; }
  .nh-photos .ph figcaption.nh-untag { background: #b91c1c; }
  .nh-tag { position: absolute; top: 2px; left: 2px; border: none; border-radius: 50%; width: 22px; height: 22px; background: rgba(0,0,0,.6); color: #fff; cursor: pointer; }
  .nh-dlg { width: min(640px, calc(100vw - 48px)); max-height: calc(100vh - 80px); overflow: auto; }
  .nh-big { width: 100%; max-height: 52vh; object-fit: contain; background: #111; border-radius: 10px; display: block; }
  .nh-tags { display: flex; flex-direction: column; gap: 4px; max-height: 40vh; overflow: auto; }
  .nh-tagrow { display: flex; gap: 8px; align-items: center; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--line-soft, var(--line)); }
  .nh-tagrow.todo { background: var(--warn-bg); }
  .nh-rcrow { display: grid; grid-template-columns: minmax(0, 1fr) 80px 80px auto; gap: 6px; margin-bottom: 6px; }
  .nh-rcl { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px; border-radius: 8px; border: 1px solid var(--line-soft, var(--line)); }
  .nh-rcl.ok { background: var(--ok-bg); } .nh-rcl .grow { flex: 1 1 220px; min-width: 0; }
  .nh-fix { display: flex; gap: 6px; flex-wrap: wrap; flex-basis: 100%; } .nh-fq { width: 100px; } .nh-fn { flex: 1 1 160px; }
  .nh-miss { white-space: normal; }
  @media (max-width: 760px) { .nh-rcrow { grid-template-columns: minmax(0, 1fr) 64px 64px auto; } .table.rt td.r { text-align: left; } }
</style>`;
