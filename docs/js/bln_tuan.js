// Khung "Chốt tuần" đầu trang Chốt tháng › Đối soát lương HRM (pages/bang_luong_ngay.js) — anh Tiến 16/12/2026 tối chọn "Sang Đối soát lương HRM"
// (trước đó là thẻ Chốt tuần ở Duyệt theo buổi, 15/12, tệp 310; đường cũ ?xem=tuan tự chuyển sang trang này — app.js).
// Quản lý tổng / Chủ duyệt xong tuần (thứ Hai – Chủ nhật) thì bấm Chốt tuần. Chốt rồi: không sửa nghỉ / làm hộ / x2 / trừ / phạt của tuần (máy chủ chặn),
// máy ở quán mới sửa HRM cho tuần đó; chỉ Chủ mở lại. Máy chủ không đổi: app_hrm_tuan_ds / app_hrm_tuan_chot / app_hrm_tuan_mo.
import { rpc } from './sb.js?v=2026.12.18.10';
import { html } from './ui.js?v=2026.12.18.10';

export const TUAN_CSS = `#bln-tuan .tw-r{display:flex;gap:6px 12px;align-items:center;flex-wrap:wrap;padding:6px 0;border-top:1px solid var(--line)}
#bln-tuan .tw-r:first-of-type{border-top:0}#bln-tuan .tw-r a{font-weight:600}
#bln-tuan .tw-tt{font-size:12px;font-weight:700;padding:2px 10px;border-radius:999px;background:var(--line)}
#bln-tuan .tw-tt.ok{background:#e3f6e8;color:#137333}#bln-tuan .tw-tt.cho{background:#fff4d6;color:#8a5a00}#bln-tuan .tw-tt.chua{background:#fde8e8;color:#b3261e}`;

const dm = (s) => `${s.slice(8)}/${s.slice(5, 7)}`;

function dong(t, hn, laChu) {
  const het = t.den < hn, nhan = t.dang_chot ? ['ok', `Đã chốt ${t.chot_luc ? t.chot_luc.slice(0, 16).replace(/^(\d{4})-(\d\d)-(\d\d)/, '$3/$2') : ''}`]
    : !het ? ['', 'Tuần đang chạy'] : t.chua_duyet ? ['chua', `Còn ${t.chua_duyet} buổi chưa duyệt`] : ['cho', 'Chưa chốt'];
  return html`<div class="tw-r" data-tuan="${t.tu}"><b>Tuần ${dm(t.tu)} – ${dm(t.den)}</b><span class="tw-tt ${nhan[0]}" data-tt="${t.dang_chot ? 'chot' : nhan[0] || 'chay'}">${nhan[1]}</span>
    <span class="st-meta">Nghỉ / làm hộ: ${t.buoi} buổi · x2: ${t.x2} · trừ: ${t.tru} · bỏ ca: ${t.phat}${t.dang_chot && t.chot_boi ? ` · chốt bởi ${t.chot_boi}` : ''}${!t.dang_chot && t.mo_lai_luc ? ` · đã mở lại bởi ${t.mo_lai_boi || ''}` : ''}</span>
    ${t.dang_chot ? html`${laChu ? html`<button type="button" class="btn sm secondary" data-mo="${t.tu}">Mở lại tuần</button>` : ''}<a href="#/quan-ly/chot-thang/luong-ngay?thang=${t.tu.slice(0, 7)}&ngay=${t.tu}" data-may-den="${t.tu}">Xem việc máy của tuần</a>`
      : het && !t.chua_duyet ? html`<button type="button" class="btn sm" data-chot="${t.tu}">Chốt tuần ${dm(t.tu)} – ${dm(t.den)}</button>` : ''}</div>`;
}

// TD = app_hrm_tuan_ds { tuan (6 tuần, mới trước), hom_nay, la_chu } — hoặc { loi } khi không lấy được
export function tuanHtml(TD) {
  if (!TD) return '';
  return html`<div class="bln-box" id="bln-tuan"><div><strong>Chốt tuần</strong> <span class="st-meta">— duyệt xong tuần nào (thứ Hai – Chủ nhật) thì chốt tuần đó: máy ở quán mới sửa HRM cho tuần, và không ai sửa được nghỉ / làm hộ / x2 / trừ / phạt của tuần nữa. Chỉ Chủ mở lại.</span></div>
    ${TD.loi ? html`<div class="do">Chưa lấy được danh sách tuần: ${TD.loi}</div>` : TD.tuan.map((t) => dong(t, TD.hom_nay, TD.la_chu))}</div>`;
}

// Bấm Chốt tuần / Mở lại tuần trong khung. sau(tu) chạy khi máy chủ đã nhận (vẽ lại khung + tính lại việc máy). Trả true nếu là nút của khung.
export async function bamTuan(ev, TD, sau) {
  const b = ev.target.closest('#bln-tuan [data-chot], #bln-tuan [data-mo]'); if (!b || !TD?.tuan) return false;
  const chot = !!b.dataset.chot, tu = b.dataset.chot || b.dataset.mo;
  if (!window.confirm(chot ? `Chốt tuần ${dm(tu)}? Sau khi chốt không sửa được nghỉ / làm hộ / x2 của tuần này.` : `Mở lại tuần ${dm(tu)}? Sau khi mở lại, quản lý sửa được nghỉ / làm hộ / x2 của tuần này.`)) return true;
  b.disabled = true;
  try { const t = await rpc(chot ? 'app_hrm_tuan_chot' : 'app_hrm_tuan_mo', { p_tu: tu }); TD.tuan = TD.tuan.map((x) => (x.tu === t.tu ? t : x)); await sau(tu); }
  catch (e) { b.disabled = false; window.alert(e?.message || String(e)); }
  return true;
}
