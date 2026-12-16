// Duyệt theo buổi › Chốt tuần — khung "Máy sửa trên HRM" của tuần đã chốt (đối soát HRM tuần phần 3, anh Tiến chốt 15/12/2026 23:49).
// 16/12 chiều (hình mẫu, anh chốt "làm cả 2 trang"): bảng THEO NGÀY như trang Đối soát lương HRM — 7 ô ngày (đỏ "N quên giờ"), mỗi ngày Ca Sáng / Chiều / Tối,
// đủ cơ sở, đủ người; cột WEB | HRM (kèm dòng chi tiết HRM như sheet "Lương theo ca" — hrm_ct.js) | Lệch · Máy sẽ làm.
// CHẠY THỬ: mỗi việc máy (việc mới, xoá việc không còn đúng, làm lại việc lỗi) có ô tích riêng, máy chỉ làm việc anh tích; "Tích hết" khi đã tin.
// Việc máy đã làm có lịch sử "trước → sau" (số HRM người · ngày · chi nhánh lúc anh cho làm — sổ cột truoc, tệp 314 — so với file HRM mới nhất).
// Cho máy làm / Hoàn lại / "Từ nay tự lập không cần hỏi": chỉ Chủ (máy chủ cũng chặn); Quản lý tổng chỉ xem.
import { CA, CS, quenGio } from '../bang_luong_ngay_tinh.js?v=2026.12.16.1';
import { MAX_VIEC, PHAT_HRM_CA, anhHrm, doiHrm, fileCu, hangCa, ngayTuan, soVoiSo } from '../hrm_tuan_tinh.js?v=2026.12.16.1';
import { ctCss, ctHrm } from '../hrm_ct.js?v=2026.12.16.1';
import { napTuan } from '../hrm_may.js?v=2026.12.16.1';
import { rpc } from '../sb.js?v=2026.12.16.1';
import { html, str } from '../ui.js?v=2026.12.16.1';

const K = '#db-tuan .hm';
export const MAY_CSS = `#db-tuan{max-width:1120px}
${K}{border:1px dashed #1f6feb;background:#f5f8ff;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px;min-width:0}
#db-tuan .tw-tt.xanh{background:#e8f0fe;color:#1a56c4}
${K} .do{color:#b3261e}${K} .grn{color:#137333}
${K} .hm-cuon{overflow-x:auto;max-width:100%}
${K} .hm-so{font-size:13px;border-collapse:collapse;width:100%}${K} .hm-so td{padding:5px 6px;border-top:1px solid var(--line);vertical-align:top;overflow-wrap:anywhere}
${K} .hm-so td:first-child{white-space:nowrap}
#db-tuan .hm-tl{display:flex;gap:8px;align-items:center;font-weight:600}
${K} .hm-ngan{display:none}
@media (max-width:600px){${K} .hm-dai{display:none}${K} .hm-ngan{display:inline}}
${K} .hm-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
${K} .hm-d{border-radius:7px;padding:5px 0;text-align:center;font-size:12px;border:1px solid #d9e9dc;background:#eef7f0;color:#22663a;font-family:inherit;line-height:1.35;min-height:44px;cursor:pointer;min-width:0}
${K} .hm-d b{display:block;font-size:13px}
${K} .hm-d.p{background:#fff6e0;border-color:#f0cf7a;color:#7a5600}${K} .hm-d.c{background:#eaf1f8;border-color:#b9cde2;color:#2a4f7a}${K} .hm-d.l{background:#fdeceb;border-color:#f1b3ad;color:#a02a1f}
${K} .hm-d.k{background:#f4f1ec;border-color:#e3dccf;color:#8a7f74}
${K} .hm-d.cur{outline:2px solid #6b4f3a;outline-offset:1px}
${K} .hm-d .hm-quen{display:block;color:#a02a1f;font-weight:700}
${K} .hm-loc{display:flex;gap:6px;align-items:center;font-size:13px}
${K} .hm-ngay{margin:4px 0 0;font-size:15px;color:#3d3029}
${K} .hm-tichbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}${K} .hm-tichbar [data-tichn]{font-weight:700}
${K} .hm-tich{display:flex;gap:5px;align-items:center;font-weight:600;color:#2a4f7a;cursor:pointer}
${K} .hm-ls{font-size:11.5px;line-height:1.4;background:#eef6ee;border-left:3px solid #6aa36f;padding:3px 6px;border-radius:4px;color:#2f4f33}
${K} .hm-may{display:flex;flex-direction:column;gap:3px;align-items:flex-start;text-align:left;white-space:normal;padding:4px 0}
${K} .hm-may + .hm-may{border-top:1px dashed #d9cfc2}
${K} .hm-may .hm-nho{font-size:11.5px;color:#7a6e64;line-height:1.35}
${K} .bln-ca{font-size:15px;margin:6px 0 4px;padding:6px 12px;background:#6b4f3a;color:#fff;border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
${K} .bln-ca span{font-size:13px;font-weight:400}
${K} .bln-cuon{overflow-x:auto;background:#fff;border-radius:6px;max-width:100%}
${K} table.bln-t{border-collapse:collapse;table-layout:fixed;width:100%;min-width:900px;font-size:12px}
${K} .bln-t th,${K} .bln-t td{border-bottom:1px solid #eee5da;padding:6px 5px;text-align:right;vertical-align:top;white-space:nowrap}
${K} .bln-t td.t,${K} .bln-t td.bln-chu,${K} .bln-t td.bln-vr{white-space:normal;overflow-wrap:anywhere}
${K} .bln-t th{background:#faf6f0;font-weight:600;color:#5a4d43;font-size:12px;white-space:normal}
${K} .bln-t .t{text-align:left}
${K} .bln-t th.g{background:#efe7dc;text-align:center}${K} .bln-t th.mg{background:#e6efe2;text-align:center}
${K} .bln-t .h{background:#f3f7fb}${K} .bln-t th.hg{background:#e3edf7;text-align:center}
${K} .bln-t .m{background:#f6faf3}
${K} .bln-t tr.l td{background:#fff3f2}${K} .bln-t tr.l td.h{background:#fbe9e7}
${K} .bln-t tr.p td{background:#fffaf0}${K} .bln-t tr.p td.h{background:#fdf3dc}
${K} .bln-t tr.c td{background:#f2f6fa}${K} .bln-t tr.c td.h{background:#e8eff6}
${K} .bln-t tr.cs td{background:#f4ede3;font-weight:700;text-align:left;color:#5a4d43;font-size:13.5px;padding-top:7px;padding-bottom:7px}
${K} .bln-t tr.cs td .bln-cs{font-size:15px;color:#3d3029;margin-right:2px}
${K} .bln-tag{display:inline-block;border-radius:10px;padding:1px 7px;font-size:11px;font-weight:600;margin-left:4px;white-space:nowrap}
${K} .bln-tag.tm{background:#fff0d6;color:#8a5a00}${K} .bln-tag.ng{background:#fde2df;color:#a02a1f}${K} .bln-tag.ho{background:#e4ecfb;color:#2a4f9a}
${K} .bln-tag.x2{background:#e8f4e5;color:#2f6b2a}${K} .bln-tag.ft{background:#ece8f6;color:#4b3a8a}${K} .bln-tag.hr{background:#e3edf7;color:#2a4f7a}
${K} .bln-chu{font-size:12px;color:#7a6e64;text-align:left}
${K} .bln-giua{text-align:center!important;color:#7a6e64}
${K} .bln-t .red{color:#b3261e;font-weight:600}${K} .bln-t .vang{color:#8a5a00;font-weight:600}${K} .bln-t .mo{color:#8a7f74}
${K} .bln-t td.hcell{padding:6px 0;white-space:normal}
${K} .bln-t .hso{display:grid;grid-template-columns:6fr 3.5fr 6.5fr 5.5fr 5.5fr 6fr;text-align:right}
${K} .bln-t .hso > div{padding:0 5px;white-space:nowrap}${K} .bln-t .hso > div.bln-vr{white-space:normal;overflow-wrap:normal}
${ctCss(K)}`;

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const so0 = (n) => (Number(n) ? vnd(n) : '—');
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const ml = (m) => `${String(m).slice(5)}/${String(m).slice(0, 4)}`;
// lượt 08:30 của tiện ích tự lấy tháng đang chạy, tháng trước chỉ tới ngày 5 (thangTuDong ở cong_cu/hrm_chrome/core.mjs)
const tuLay = (m) => { const h = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), [y, t] = h.split('-').map(Number);
  return m === h.slice(0, 7) || (m === (t === 1 ? `${y - 1}-12` : `${y}-${String(t - 1).padStart(2, '0')}`) && Number(h.slice(8)) <= 5); };
const luc = (t) => (t ? `${String(t).slice(8, 10)}/${String(t).slice(5, 7)} ${String(t).slice(11, 16)}` : '');
const CA_SO = { 'Sáng': 0, 'Chiều': 1, 'Tối': 2 };
const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'], THU_N = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const thu = (d) => new Date(`${d}T00:00:00Z`).getUTCDay();
const ho = (k) => String(k ?? '').replace(/^bu:/, 'tru:').replace(/^phat:/, 'lich:');   // phiếu chênh cùng họ phiếu trừ của dòng nghỉ đó
const soD = (s) => ({ ...s, d: s.ngay });
const laLich = (v) => v.loai === 'lich' || v.nguon === 'phat';
const tenViec = (v) => (laLich(v) ? 'Thêm lịch' : v.nguon === 'bu' ? (v.loai === 'tru' ? 'Phiếu trừ phần thiếu' : 'Phiếu cộng phần chênh')
  : v.loai === 'cong' || v.nguon === 'x2' ? 'Phiếu cộng' : 'Phiếu trừ');
const NHAN = { nghi: ['nghỉ', 'ng'], ho: ['làm hộ', 'ho'], x2: ['x2', 'x2'], tc: ['thông ca', 'ho'], tm: ['trả ngoài', 'tm'], ft: ['lương tháng', 'ft'], xem: ['chấm trên HRM', 'ft'], tv: ['thử việc', 'hr'], nv: ['nghỉ việc', 'hr'], kdb: ['kế toán', 'hr'] };

// Trạng thái một dòng sổ → [lớp nhãn, chữ]. hanh = việc không còn đúng (soVoiSo): 'huy' | 'cho_xoa'. layFile = lần lấy file HRM gần nhất của tháng.
function ttSo(s, hanh, layFile) {
  const lich = s.loai === 'lich';
  switch (s.trang) {
    case 'cho': return hanh ? ['chua', 'Số liệu đã đổi — máy không làm việc này'] : ['cho', `Chờ máy làm · cho làm ${luc(s.dong_y_luc)}${s.dong_y_ten ? ` (${s.dong_y_ten})` : ''}`];
    case 'da_lam': if (s.co_san) return ['ok', `HRM đã có lịch sẵn — máy không thêm (${luc(s.lam_luc)})`];
      if (layFile && String(s.lam_luc || '') < layFile) return ['chua', `Đã ${lich ? 'thêm lịch' : 'lập'} ${luc(s.lam_luc)} nhưng chưa thấy trên HRM`];
      return ['ok', `✓ Đã ${lich ? 'thêm lịch' : 'lập'} ${luc(s.lam_luc)} · chờ lấy file HRM để kiểm`];
    case 'da_thay': return ['ok', lich ? `✓ Đã thêm lịch ${luc(s.lam_luc)} · HRM đã phạt ${vnd(PHAT_HRM_CA)}đ` : `✓ Đã lập ${luc(s.lam_luc)} · đã thấy trên HRM`];
    case 'loi': return ['chua', `Lỗi: ${s.loi || 'không rõ'}`];
    case 'cho_xoa': return ['cho', lich ? 'Chờ máy gỡ lịch trên HRM' : 'Chờ máy xoá phiếu trên HRM'];
    case 'da_hoan': return ['xanh', `Đã hoàn lại ${luc(s.xoa_luc)}${s.xoa_yc_ten ? ` (${s.xoa_yc_ten})` : ''}${s.co_san ? ' · lịch có sẵn, máy không gỡ' : ''}`];
    case 'loi_xoa': return ['chua', `Xoá lỗi: ${s.loi || 'không rõ'}`];
    case 'huy': return ['', `Đã huỷ${s.loi ? ` — ${s.loi}` : ''}`];
    default: return ['', s.trang || ''];
  }
}
// "trước → sau" của một dòng sổ: số HRM lúc anh cho làm (s.truoc) so với file HRM mới nhất của tháng (tien = napTuan().tien)
const doiTxt = (s, tien) => doiHrm(s.truoc, anhHrm(tien?.[String(s.ngay).slice(0, 7)], soD(s)))
  .map((x) => (x.k === 'gio' ? `giờ ${h2(x.a)} → ${h2(x.b)}` : `${x.t} ${vnd(x.a)} → ${vnd(x.b)}đ`)).join(' · ');

// "Từ nay tự lập không cần hỏi" — một cờ chung cho mọi tuần (settings hrm_tu_lap). lai() = vẽ lại cả trang Chốt tuần.
export async function veTuLap(box, tu0, lai) {
  if (!box) return;
  const S = await rpc('app_hrm_so_ds', { p_tu: tu0 }).catch(() => null);
  if (!S || !box.isConnected) { if (box.isConnected) box.innerHTML = ''; return; }
  box.innerHTML = str(S.la_chu
    ? html`<label class="hm-tl"><input type="checkbox" class="check" id="hm-tulap" ${S.tu_lap ? 'checked' : ''}> Máy sửa trên HRM: từ nay tự lập không cần hỏi</label>
      <div class="st-meta">${S.tu_lap ? 'Đang bật: tuần nào chốt xong máy tự cho làm mọi việc (trừ tuần chốt lại sau lần cho làm trước và việc phải xoá trên HRM — vẫn chờ anh).' : 'Đang tắt: anh tích việc nào máy làm việc đó.'}</div>`
    : html`<div class="st-meta">Máy sửa trên HRM: ${S.tu_lap ? 'Chủ đã bật tự lập — máy tự làm cho tuần đã chốt.' : 'chờ Chủ tích từng việc.'}</div>`);
  const cb = box.querySelector('#hm-tulap');
  if (cb) cb.onchange = async () => {
    const bat = cb.checked;
    if (!confirm(bat ? 'Bật "Từ nay tự lập không cần hỏi"? Tuần nào chốt xong máy ở quán tự cho làm mọi việc, tự lập phiếu / thêm lịch trên HRM.' : 'Tắt tự lập? Từ nay anh tích việc nào máy làm việc đó.')) { cb.checked = !bat; return; }
    cb.disabled = true;
    try { await rpc('app_hrm_tu_lap', { p_bat: bat }); await lai(); } catch (err) { cb.disabled = false; cb.checked = !bat; alert(err?.message || err); }
  };
}

// ---- bảng theo ngày: một dòng người (r = dòng bảng lương ngày; null khi chỉ có việc máy) + các việc máy của dòng đó
const DAU_MAY = html`<colgroup>${[9.5, 6, 3.5, 6, 5, 7, 6, 7, 6, 3.5, 6.5, 5.5, 5.5, 6, 17].map((w) => html`<col style="width:${w}%">`)}</colgroup>
  <tr><th class="g" colspan="8">WEB (phiếu ca đã chốt)</th><th class="hg" colspan="6">HRM (file Báo cáo lương)</th><th class="mg">SO · MÁY</th></tr>
  <tr><th class="t">Nhân viên</th><th>Vào – Ra</th><th>Giờ</th><th>Lương</th><th>Phạt</th><th>Cộng</th><th>Trừ</th><th class="t">Ghi chú</th>
    <th class="h">Vào – Ra</th><th class="h">Giờ</th><th class="h">Lương</th><th class="h">Phạt</th><th class="h">Cộng</th><th class="h">Trừ</th><th class="t m">Lệch · Máy sẽ làm</th></tr>`;
const laViec = (x) => !!x.s || !x.bo;   // việc máy (không tính dòng "máy bỏ qua" chưa có trong sổ)
// màu một việc: lỗi đỏ · chờ (tích / máy làm) vàng · đã làm xanh · máy bỏ qua không màu
const lopViec = (x) => (x.tich ? (x.tich.startsWith('l:') ? 'l' : 'p') : !laViec(x) ? '' : ({ chua: 'l', cho: 'p', ok: 'c', xanh: 'c' }[x.tt?.[0]] || ''));
const lopDong = (vs) => { const v = vs.filter(laViec); return v.some((x) => lopViec(x) === 'l') ? 'l' : v.some((x) => lopViec(x) === 'p') ? 'p' : v.length && v.every((x) => lopViec(x) === 'c') ? 'c' : ''; };
const NHAN_TICH = (x) => (x.tich.startsWith('m:') ? 'Cho máy làm việc này' : x.tich.startsWith('l:') ? 'Cho máy làm lại'
  : x.hanh === 'huy' ? 'Huỷ việc chờ này (máy chưa làm gì trên HRM)' : `Cho máy ${laLich(x.v) ? 'gỡ lịch' : 'xoá phiếu'} này trên HRM`);
function viecMay(x, chu, tick, tien) {
  const { v, s, bo, tt } = x, lich = laLich(v), ten = lich ? `Thêm lịch ${hangCa(v.ca)?.ten || `ca ${v.ca || ''}`}` : tenViec(v);
  const tienO = !lich && Number(v.tien) > 0 ? `${v.loai === 'cong' ? '+' : '−'}${vnd(v.tien)}đ` : '';
  if (!laViec(x)) return html`<div class="hm-may" data-k="${v.k}"><span class="tw-tt chua">Máy bỏ qua</span><span>Anh tự làm như cũ: <b>${ten}</b> ${tienO}</span><span class="hm-nho">Vì sao: ${bo}</span></div>`;
  const so = lich ? html`<span class="hm-nho">→ HRM tự phạt ${vnd(PHAT_HRM_CA)}đ sau khi tính lại</span>` : tienO ? html`<b class="${v.loai === 'cong' ? 'grn' : 'red'}">${tienO}</b>` : '';
  const dt = s && ['da_lam', 'da_thay'].includes(s.trang) && s.truoc ? doiTxt(s, tien) : '';
  const ls = s && ['da_lam', 'da_thay'].includes(s.trang) ? [`máy làm ${luc(s.lam_luc)}`, s.thay_luc && `thấy trên HRM ${luc(s.thay_luc)}`,
    dt ? `trước → sau: ${dt}` : s.truoc ? 'số HRM ngày này chưa đổi' : ''].filter(Boolean).join(' · ') : '';
  return html`<div class="hm-may" data-k="${v.k}" data-id="${s ? s.id : ''}">${chu && x.tich ? html`<label class="hm-tich"><input type="checkbox" data-tich="${x.tich}" ${tick.has(x.tich) ? 'checked' : ''}> ${NHAN_TICH(x)}</label>` : ''}
    <b>Máy: ${ten}</b>${so}
    ${tt ? html`<span class="tw-tt ${tt[0]}">${tt[1]}</span>` : html`<span class="tw-tt cho">${chu ? 'Chờ anh tích' : 'Chờ Chủ tích'}</span>`}
    ${x.hanh === 'cho_xoa' ? html`<span class="hm-nho do">Không còn đúng — ${chu ? 'tích để máy xoá trên HRM' : 'chờ Chủ tích để máy xoá trên HRM'}</span>` : ''}
    ${ls ? html`<div class="hm-ls"><b>Lịch sử:</b> ${ls}</div>` : ''}
    ${bo ? html`<span class="tw-tt chua">Máy bỏ qua</span><span class="hm-nho">${bo}</span>` : ''}
    ${v.gc && !lich ? html`<span class="hm-nho">${v.gc}</span>` : ''}
    ${chu && s && ['da_lam', 'da_thay', 'loi'].includes(s.trang) ? html`<button type="button" class="btn sm secondary" data-hoan="${s.id}">Hoàn lại</button>` : ''}</div>`;
}
const VI = (r) => ({ tm: 'không qua HRM', ngoai: 'không có trong file HRM', chua: 'chưa có file HRM', box: 'web không có phiếu ca', chung: `chung dòng HRM với ca ${r?.chung || ''}` });
function dongMay(z, chu, tick, tien) {
  const { r, vs } = z, w = r?.web, h = r?.hrm, nh = r?.nhan || [];
  const nhan = html`${nh.filter((n) => NHAN[n]).map((n) => html`<span class="bln-tag ${NHAN[n][1]}">${NHAN[n][0]}</span>`)}${r?.kieu === 'hrm' ? html`<span class="bln-tag hr">chỉ HRM</span>` : ''}${r?.kieu === 'khoan' ? html`<span class="bln-tag hr">không theo ca</span>` : ''}`;
  const luongW = !r || !w ? '' : nh.includes('tm') ? (w.luong ? vnd(w.luong) : html`<span class="red">chưa ghi</span>`) : w.luong != null ? vnd(w.luong) : r.kieu === 'lam' ? html`<span class="mo">${nh.includes('ft') ? 'tháng' : '?'}</span>` : '—';
  const web = !r ? html`<td class="bln-giua" colspan="7">—</td>`
    : r.kieu === 'hrm' ? html`<td class="bln-giua" colspan="7">— web không ghi đi làm ca này —</td>`
    : !w ? html`<td class="bln-giua" colspan="7">— web không ghi gì ngày này —</td>`
    : html`<td class="bln-vr">${w.in || w.out ? `${w.in || '?'} – ${w.out || '?'}` : '—'}</td><td>${r.kieu === 'lam' ? h2(w.gio) : '—'}</td><td>${luongW}</td><td>${so0(w.phat)}</td><td>${so0(w.cong)}</td><td>${so0(w.tru)}</td><td class="bln-chu">${(r.ghi || []).join(' · ')}</td>`;
  const hrm = h && !h.khongCa
    ? html`<td class="h hcell" colspan="6"><div class="hso"><div class="bln-vr">${h.vao || '?'} – ${h.ra || html`<span class="red">(trống)</span>`}</div><div>${h2(h.gio)}</div><div>${h.luong != null ? vnd(h.luong) : '—'}</div><div>${so0(h.phat)}</div><div>${so0((h.pc || 0) + (h.cong || 0))}</div><div>${so0(h.tru)}</div></div>${h.ct ? ctHrm(h) : ''}</td>`
    : h ? html`<td class="h hcell" colspan="6"><div class="hso"><div class="bln-giua bln-vr" style="grid-column:span 3">${h.tu > 0 ? 'có lịch, không chấm công' : '—'}</div><div>${so0(h.phat)}</div><div>${so0((h.pc || 0) + (h.cong || 0))}</div><div>${so0(h.tru)}</div></div></td>`
    : html`<td class="h bln-giua" colspan="6">${vs.some((x) => laLich(x.v) && laViec(x)) ? 'HRM chưa có lịch ca này' : VI(r)[r?.hrmVi] || (r?.kieu === 'lam' ? '— không có ca —' : '—')}</td>`;
  // lệch của dòng (chỉ xem, như cột "Lệch chỗ nào" của trang Đối soát lương) — bỏ dòng "HRM chưa có phiếu" mà việc máy đã lo
  const daLo = new Set(vs.filter(laViec).map((x) => ho(x.v.k)));
  const lechP = (r?.lechP || []).filter((t, j) => !daLo.has(ho(r.lechPK?.[j])));
  const coBu = vs.some((x) => x.v.nguon === 'bu' && laViec(x));   // anh chốt 15/12 ý 6: giữ phạt HRM, máy cộng phần chênh → không nhắc "xoá phạt"
  const so = html`${(r?.lech || []).map((t) => (coBu && /^HRM tự phạt/.test(t) ? html`<div class="mo">HRM tự phạt — máy giữ phạt, lập phiếu phần chênh</div>` : html`<div class="red">${t}</div>`))}${lechP.map((t) => html`<div class="vang">${t}</div>`)}${r?.chot?.duyet ? html`<div class="grn">✓ Đã chốt theo ${r.chot.theo === 'hrm' ? 'HRM' : 'web'}</div>` : ''}${r && !vs.length && !(r.lech || []).length && !lechP.length && !r.chot?.duyet ? (r.tt === 'khop' ? html`<div class="grn">✓ khớp</div>` : html`<div class="mo">không so</div>`) : ''}`;
  return html`<tr class="${lopDong(vs)}" data-nv="${r?.code || z.code || ''}"${vs.length ? html` data-k="${vs.map((x) => x.v.k).join(',')}"` : ''}><td class="t">${r?.code || z.code || ''} – ${r?.name || vs[0]?.v.ten || ''}${nhan}</td>${web}${hrm}<td class="t m">${so}${vs.map((x) => viecMay(x, chu, tick, tien))}</td></tr>`;
}
const demMay = (vs) => { const v = vs.filter(laViec), c = v.filter((x) => x.v.loai === 'cong').reduce((a, x) => a + (Number(x.v.tien) || 0), 0), t = v.filter((x) => x.v.loai === 'tru').reduce((a, x) => a + (Number(x.v.tien) || 0), 0),
  l = v.filter((x) => laLich(x.v)).length, b = vs.length - v.length;
  return [v.length && `máy ${v.length} việc`, c && `cộng +${vnd(c)}đ`, t && `trừ −${vnd(t)}đ`, l && `${l} lịch`, b && `${b} việc máy bỏ qua`].filter(Boolean).join(' · '); };
// tu = thứ Hai · dong = việc máy (có tt, tich) · N = napTuan · dChon = ngày đang xem · chiMay = chỉ hiện dòng có việc máy
function bangMay(tu, dong, N, chu, dChon, chiMay, tick) {
  const ngay = ngayTuan(tu), theoNgay = (d) => dong.filter((x) => String(x.v.d) === d), rowsN = (d) => N?.ngay?.[d] || [];
  const quen = (d) => rowsN(d).filter(quenGio).length;
  const lopNgay = (d) => { const vs = theoNgay(d).filter(laViec);
    return quen(d) || vs.some((x) => lopViec(x) === 'l') ? 'l' : vs.some((x) => lopViec(x) === 'p') ? 'p' : vs.length ? 'c' : rowsN(d).length ? '' : 'k'; };
  const cal = html`<div class="hm-cal">${ngay.map((d) => { const n = theoNgay(d).filter(laViec).length, q = quen(d);
    return html`<button type="button" class="hm-d ${lopNgay(d)}${d === dChon ? ' cur' : ''}" data-chon="${d}"><b>${THU_N[thu(d)]} ${dm(d)}</b>${q ? html`<span class="hm-quen"><span class="hm-dai">${q} quên giờ</span><span class="hm-ngan">${q} quên</span></span>` : ''}${n ? html`${n} việc<span class="hm-dai"> máy</span>` : rowsN(d).length ? html`<span class="hm-dai">không có việc máy</span><span class="hm-ngan">0 việc</span>` : '—'}</button>`; })}</div>
    <label class="hm-loc"><input type="checkbox" data-chimay ${chiMay ? 'checked' : ''}> Chỉ hiện dòng có việc máy</label>`;
  // gắn việc máy vào dòng người cùng ngày · ca · cơ sở (không thấy cùng ca thì cùng cơ sở); không thấy dòng nào → dòng riêng
  const maWeb = new Map(); for (const d of ngay) for (const r of rowsN(d)) if (r.e != null && r.code) maWeb.set(Number(r.e), r.code);
  const rows = rowsN(dChon).map((r) => ({ r, vs: [] }));
  for (const x of theoNgay(dChon)) { const e = Number(x.v.e ?? x.v.emp);
    const o = rows.find((z) => z.r && Number(z.r.e) === e && z.r.ca === x.v.ca && z.r.cs === x.v.cs) || rows.find((z) => z.r && Number(z.r.e) === e && z.r.cs === x.v.cs)
      || rows.find((z) => !z.r && z.e === e && z.ca === (x.v.ca || '') && z.cs === x.v.cs);
    if (o) o.vs.push(x); else rows.push({ r: null, vs: [x], e, code: maWeb.get(e) || x.v.ma || '', ca: x.v.ca || '', cs: x.v.cs }); }
  const caCua = (z) => (z.r ? z.r.ca || '' : z.ca), csCua = (z) => (z.r ? z.r.cs : z.cs);
  const hien = rows.filter((z) => !chiMay || z.vs.length);
  const nguoi = (ds) => new Set(ds.filter((z) => z.r?.kieu === 'lam').map((z) => z.r.e)).size;
  // số người đếm trên mọi dòng của ca / cơ sở (kể cả dòng đang ẩn vì lọc "chỉ dòng có việc máy")
  const khoi = (ca, ten) => { const tat = rows.filter((z) => caCua(z) === ca), a = hien.filter((z) => caCua(z) === ca); if (!a.length) return '';
    const cs = CS.concat([...new Set(a.map(csCua))].filter((c) => !CS.includes(c))).filter((c) => a.some((z) => csCua(z) === c)), vsCa = a.flatMap((z) => z.vs);
    return html`<div class="bln-ca" data-ca="${ca}"><strong>${ten}</strong><span>${nguoi(tat)} người đi làm${vsCa.length ? ` · ${demMay(vsCa)}` : ''}</span></div>
      <div class="bln-cuon"><table class="bln-t">${DAU_MAY}${cs.map((c) => { const b = a.filter((z) => csCua(z) === c), vs = b.flatMap((z) => z.vs);
        return html`<tr class="cs"><td colspan="15"><span class="bln-cs">${c}</span> · ${nguoi(tat.filter((z) => csCua(z) === c))} người đi làm${vs.length ? ` · ${demMay(vs)}` : ''}</td></tr>${b.map((z) => dongMay(z, chu, tick, N?.tien))}`; })}</table></div>`; };
  const than = hien.length ? html`${CA.map((c) => khoi(c, `Ca ${c}`))}${khoi('', 'Khoản cộng / trừ không theo ca')}`
    : html`<div class="st-meta">${rows.length ? 'Ngày này không có việc máy.' : `Ngày ${dm(dChon)} chưa có phiếu ca nào đã chốt.`}</div>`;
  return html`${cal}<h4 class="hm-ngay">${THU[thu(dChon)]} ${dm(dChon)}/${dChon.slice(0, 4)}</h4>${than}`;
}

// dấu tích của từng tuần (giữ khi vẽ lại khung, bỏ khi đã gửi): m:<k> việc mới · x:<id> xoá / huỷ việc không còn đúng · l:<id> làm lại việc lỗi
const TICH = new Map();

// Khung của một tuần đã chốt. el = ô [data-hm] trong thẻ tuần (vẽ lại tại chỗ sau khi cho máy làm / Hoàn lại).
export async function veMay(el, tu) {
  if (!el) return;
  let S = null, N = null, loiN = '';
  try {
    [S, N] = await Promise.all([rpc('app_hrm_so_ds', { p_tu: tu }), napTuan(tu).catch((e) => { loiN = e?.message || String(e); return null; })]);
  } catch (e) { if (el.isConnected) el.innerHTML = str(html`<div class="hm-dau"><b>Máy sửa trên HRM</b></div><div class="do">Không mở được sổ máy sửa trên HRM: ${e?.message || e}</div>`); return; }
  if (!el.isConnected) return;   // trang đã vẽ lại
  const chu = !!S.la_chu, so = (S.so || []).map(soD);
  const { moi, xoa } = N ? soVoiSo(N.viec, so, N) : { moi: [], xoa: [] };
  const hanh = new Map(xoa.map((x) => [Number(x.id), x.hanh]));
  const lay = {}; for (const n of S.nk || []) if (n.loai === 'lay_file' && n.thang && String(n.luc) > String(lay[n.thang] || '')) lay[n.thang] = n.luc;
  // các việc: việc mới (chưa có trong sổ) · mọi dòng sổ trừ đã huỷ · việc máy bỏ qua (gắn vào dòng sổ cùng họ nếu có)
  const dong = [...moi.map((v) => ({ v, s: null, tich: `m:${v.k}` })), ...so.filter((s) => s.trang !== 'huy').map((s) => {
    const hx = hanh.get(Number(s.id)), loi = !hx && (s.trang === 'loi' || s.trang === 'loi_xoa');
    return { v: s, s, hanh: hx, tich: hx ? `x:${s.id}` : loi ? `l:${s.id}` : null, tt: ttSo(s, hx, lay[String(s.ngay).slice(0, 7)]) }; })];
  for (const b of N?.bo || []) { const x = dong.find((z) => z.s && ho(z.s.k) === ho(b.k)); if (x) x.bo = b.vi; else dong.push({ v: b, s: null, bo: b.vi, tich: null }); }
  dong.sort((a, b) => String(a.v.d).localeCompare(String(b.v.d)) || (CA_SO[a.v.ca] ?? 9) - (CA_SO[b.v.ca] ?? 9) || String(a.v.k).localeCompare(String(b.v.k), 'vi', { numeric: true }));
  const cho = dong.filter((x) => x.tich), khoaCho = new Set(cho.map((x) => x.tich));
  const tick = TICH.get(tu) || TICH.set(tu, new Set()).get(tu); for (const k of [...tick]) if (!khoaCho.has(k)) tick.delete(k);
  const nP = moi.filter((v) => !laLich(v)).length, nL = moi.filter(laLich).length, nX = xoa.length, nLoi = cho.filter((x) => x.tich.startsWith('l:')).length;
  const nCho = so.filter((s) => (s.trang === 'cho' && !hanh.has(Number(s.id))) || s.trang === 'cho_xoa').length;
  const nLam = so.filter((s) => s.trang === 'da_lam' || s.trang === 'da_thay').length, nHoan = so.filter((s) => s.trang === 'da_hoan').length;
  const nhan = cho.length ? ['cho', `${chu ? 'Chờ anh tích' : 'Chờ Chủ tích'} · ${[nP && `${nP} phiếu`, nL && `${nL} lịch`, nX && `xoá ${nX}`, nLoi && `làm lại ${nLoi}`].filter(Boolean).join(' + ')}${nCho ? ` · chờ máy làm ${nCho}` : ''}${nLam ? ` · đã làm ${nLam}` : ''}`]
    : nCho ? ['cho', `Chờ máy làm · ${nCho} việc`] : nLam || nHoan ? ['ok', `Đã làm ${nLam}${nHoan ? ` · hoàn lại ${nHoan}` : ''}`] : ['', 'Không có việc'];
  // rà soát I2: máy chỉ làm khi file HRM của tháng đã được Tính lại lương sau khi hết tuần (fileCu — như viecMay) → nói rõ để anh không chờ suông
  const thangViec = [...new Set([...moi, ...so.filter((s) => ['cho', 'loi'].includes(s.trang) && !hanh.has(Number(s.id)))].map((x) => String(x.d).slice(0, 7)))]
    .filter((m) => !(N?.daChot || []).includes(m)).sort();
  const cuF = fileCu(S.nk_thang, tu, thangViec);
  // phiếu trên HRM mà sổ đã có (máy lập) thì không gọi là "có sẵn"; phần nào bằng 0 thì không ghi
  const daSo = new Set(so.filter((s) => s.trang !== 'huy').map((s) => s.k));
  const KH = N?.khop || [], kPhat = KH.filter((x) => x.nguon === 'phat').length, kPhieu = KH.filter((x) => (x.loai === 'cong' || x.loai === 'tru') && !daSo.has(x.k)).length, kBu = KH.filter((x) => x.nguon === 'bu' && !x.loai).length;
  const lichCan = (N?.viec || []).filter((v) => v.loai === 'lich').length;
  const boCa = [kPhat && `HRM đã tự phạt ${kPhat} ca ✓`, lichCan && `${lichCan} ca HRM chưa có lịch → máy thêm lịch`].filter(Boolean).join(' · ');
  const tomTat = [boCa && `Bỏ ca: ${boCa}`, kPhieu && `HRM đã có sẵn ${kPhieu} phiếu ✓`,
    kBu && `${kBu} ca nghỉ nhờ quản lý tìm: HRM phạt đúng bằng tiền trừ ✓`].filter(Boolean).join(' · ');
  const nhat = [...(S.so || []).map((s) => { const [lop, chu2] = ttSo(soD(s), hanh.get(Number(s.id)), lay[String(s.ngay).slice(0, 7)]);
    const viec = s.loai === 'lich' ? `Thêm lịch ${s.ma} vào ${hangCa(s.ca)?.ten || s.ca} ${dm(s.ngay)} ${s.cs}` : `${tenViec(s)} ${s.loai === 'cong' ? '+' : '−'}${vnd(s.tien)}đ · ${s.ma} · ${dm(s.ngay)} ${s.ca} ${s.cs}`;
    const dt = s.truoc && ['da_lam', 'da_thay'].includes(s.trang) ? doiTxt(s, N?.tien) : '';
    return { luc: s.xoa_luc || s.thay_luc || s.lam_luc || s.dong_y_luc || s.tao_luc || '', viec: `${viec} · mã M${s.id}${dt ? ` · trước → sau: ${dt}` : ''}`, tt: chu2, lop: lop === 'ok' ? 'grn' : lop === 'chua' ? 'do' : '' }; }),
  ...(S.nk || []).map((n) => ({ luc: n.luc, viec: n.ghi || (n.loai === 'tinh_lai' ? 'Bấm Tính lại lương' : n.loai === 'lay_file' ? 'Lấy file HRM mới' : 'Lỗi'), tt: n.loai === 'loi' ? 'lỗi' : 'xong', lop: n.loai === 'loi' ? 'do' : 'grn' }))]
    .sort((a, b) => String(a.luc).localeCompare(String(b.luc)));
  // ngày đang xem: giữ ngày anh đã chọn; lần đầu = ngày đầu tiên còn việc chờ tích → ngày có việc máy → ngày có phiếu ca → thứ Hai
  const ngay = ngayTuan(tu), coNgay = (f) => ngay.find((d) => dong.some((x) => String(x.v.d) === d && f(x)));
  let dChon = ngay.includes(el.dataset.ngayXem) ? el.dataset.ngayXem : coNgay((x) => !!x.tich) || coNgay(laViec) || ngay.find((d) => (N?.ngay?.[d] || []).length) || tu;
  let chiMay = el.dataset.locMay === '1';
  const thanhTich = () => { const n = tick.size;
    return html`<span data-tichn>Đã tích ${n} / ${cho.length} việc</span><button type="button" class="btn sm secondary" data-tichhet>Tích hết</button><button type="button" class="btn sm" data-dongy="${tu}" ${!n || n > MAX_VIEC ? 'disabled' : ''}>Cho máy làm các việc đã tích</button>
      ${n > MAX_VIEC ? html`<span class="do">Đã tích quá ${MAX_VIEC} việc một lần — bỏ bớt dấu tích</span>` : cho.length > MAX_VIEC ? html`<span class="st-meta">mỗi lần tối đa ${MAX_VIEC} việc</span>` : ''}`; };
  const veBang = () => { el.dataset.ngayXem = dChon; el.dataset.locMay = chiMay ? '1' : ''; const bx = el.querySelector('.hm-bang'); if (bx) bx.innerHTML = str(bangMay(tu, dong, N, chu, dChon, chiMay, tick)); };
  const veThanh = () => { const t = el.querySelector('.hm-tichbar'); if (t) t.innerHTML = str(thanhTich()); };
  el.dataset.ngayXem = dChon;   // ngày + lọc đang xem giữ qua lần vẽ lại (data-ngay-xem / data-loc-may: tên khác nút để closest() không bắt nhầm chính khung)
  el.innerHTML = str(html`<div class="tw-dong hm-dau"><b>Máy sửa trên HRM</b><span class="tw-tt ${nhan[0]}">${nhan[1]}</span></div>
    ${loiN ? html`<div class="do">Không tính được việc máy sửa: ${loiN}</div>` : ''}
    ${N?.chuaFile?.length ? html`<div class="do">Chưa có file Báo cáo lương HRM tháng ${N.chuaFile.map(ml).join(', ')} — máy chưa tính được (máy ở quán tự lấy file mỗi sáng).</div>` : ''}
    ${cho.length ? (chu ? html`<div class="hm-tichbar">${thanhTich()}</div>
        <div class="st-meta">Đang chạy thử: anh tích từng việc, máy chỉ làm việc đã tích (máy cài tiện ích làm ở lượt kế tiếp, khi file HRM của tháng đã được Tính lại lương sau khi hết tuần); làm xong có lịch sử trước → sau để anh kiểm. Một tuần không sai thì bấm Tích hết, hoặc bật "Từ nay tự lập không cần hỏi".${S.tu_lap ? ' Đang bật tự lập: máy tự cho làm mọi việc trong lượt tới.' : ''}</div>`
      : html`<div class="st-meta">Chờ Chủ tích từng việc cho máy làm.</div>`) : ''}
    ${N ? html`<div class="hm-bang">${bangMay(tu, dong, N, chu, dChon, chiMay, tick)}</div>` : ''}
    ${tomTat ? html`<div class="st-meta">${tomTat}</div>` : ''}
    ${cuF.length ? html`<div class="st-meta" data-cho-file>${cuF.map((m) => html`<div>Máy chờ file HRM tháng ${ml(m)} được Tính lại lương sau khi hết tuần rồi mới làm — ${tuLay(m) ? 'máy cài tiện ích tự lấy lúc 08:30 sáng' : 'tháng này máy không tự lấy nữa (tháng trước chỉ tới ngày 5)'}. Muốn làm ngay: trên máy cài tiện ích mở <a href="#/quan-ly/chot-thang/luong-ngay?thang=${m}">Bảng lương theo ngày tháng ${ml(m)}</a> → bấm "Lấy lại số liệu HRM".</div>`)}</div>` : ''}
    ${nhat.length ? html`<details data-so="${tu}"><summary><b>Sổ các việc máy đã sửa trên HRM (${nhat.length} dòng)</b></summary>
      <div class="hm-cuon"><table class="hm-so">${nhat.map((x) => html`<tr><td>${luc(x.luc)}</td><td>${x.viec}</td><td class="${x.lop}">${x.tt}</td></tr>`)}</table></div></details>` : ''}`);
  el.onclick = async (e) => {
    const tc = e.target.closest('input[data-tich]');
    if (tc) { if (tc.checked) tick.add(tc.dataset.tich); else tick.delete(tc.dataset.tich); veThanh(); return; }
    if (e.target.closest('button[data-tichhet]')) { for (const x of cho) tick.add(x.tich); veBang(); veThanh(); return; }
    const ch = e.target.closest('button[data-chon]'); if (ch) { dChon = ch.dataset.chon; veBang(); return; }
    const lc = e.target.closest('input[data-chimay]'); if (lc) { chiMay = lc.checked; veBang(); return; }
    const b = e.target.closest('button[data-dongy],button[data-hoan]'); if (!b || !chu) return;
    const dy = !!b.dataset.dongy, chon = cho.filter((x) => tick.has(x.tich));
    if (dy && (!chon.length || chon.length > MAX_VIEC)) return;
    if (!confirm(dy ? `Cho máy làm ${chon.length} việc đã tích trên HRM — tuần ${dm(tu)}?` : 'Hoàn lại việc này? Máy ở quán sẽ xoá phiếu / gỡ lịch trên HRM rồi tính lại lương.')) return;
    b.disabled = true;
    try {
      if (dy) {
        await rpc('app_hrm_so_dong_y', { p_tu: tu, p_moi: chon.filter((x) => x.tich.startsWith('m:')).map((x) => x.v),
          p_xoa: chon.filter((x) => x.tich.startsWith('x:')).map((x) => Number(x.s.id)), p_lai: chon.filter((x) => x.tich.startsWith('l:')).map((x) => Number(x.s.id)) });
        tick.clear();
      } else await rpc('app_hrm_so_hoan', { p_id: Number(b.dataset.hoan) });
      await veMay(el, tu);
    } catch (err) { b.disabled = false; alert(err?.message || err); }
  };
}
