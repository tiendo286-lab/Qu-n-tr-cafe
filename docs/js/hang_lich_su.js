// Hàng hoá — khung "Lịch sử" của một phiếu giao (tệp máy chủ 209, anh Tiến chốt 29/11/2026).
// Máy chủ tự ghi mỗi thao tác (ai, lúc nào, số cũ → số mới); web chỉ đọc bằng app_gh_history. Chỉ quản lý / kế toán thấy.
import { rpc } from './sb.js?v=2026.12.23.18';
import { dmy } from './tien.js?v=2026.12.23.18';
import { html, str } from './ui.js?v=2026.12.23.18';

const q3 = (n) => (n === null || n === undefined || n === '' ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 }));
const u = (d) => (d.unit ? ' ' + d.unit : '');
const vnd = (n) => Number(n).toLocaleString('vi-VN') + ' đ';

// câu tiếng Việt cho từng loại dòng lịch sử
export function hisText(ev) {
  const d = ev.data || {}; let s;
  switch (ev.kind) {
    case 'tao': s = d.doc_no ? `Tải phiếu xuất ${d.doc_no}` : 'Tạo phiếu nhận hàng chưa có phiếu xuất'; break;
    case 'ghep': s = `Ghép phiếu xuất ${d.doc_no}`; break;
    case 'bo_ghep': s = `Bỏ ghép phiếu xuất ${d.doc_no}`; break;
    case 'tai_lai': s = `Tải lại phiếu xuất: ${d.cu} → ${d.moi}`; break;
    case 'nhan': s = 'Gửi báo nhận hàng'; break;
    case 'gui_lai': s = 'Mở lại báo nhận và gửi lần nữa'; break;
    case 'nhan_lech': s = `${d.name}: phiếu ${q3(d.phieu)}, nhận ${q3(d.nhan)}${u(d)}`; break;
    case 'sl': s = `Sửa số ${d.name}: ${q3(d.cu)} → ${q3(d.moi)}${u(d)}`; break;
    // 18/12 (anh Tiến "đổi luôn"): từ tệp 318 (chạy thật 18/12/2026 07:21) quản lý chỉ báo số mình thấy, kế toán chọn số cuối → "thấy khác";
    // dòng trước đó quản lý sửa số thật → giữ chữ cũ cho đúng sự thật
    case 'soat': s = Number(d.ql) === Number(d.nv) ? `Quản lý soát ${d.name}: đúng (${q3(d.nv)}${u(d)})` : `Quản lý ${String(ev.at || '') >= '2026-12-18 07:21' ? 'thấy khác' : 'sửa số'} ${d.name}: ${q3(d.nv)} → ${q3(d.ql)}${u(d)}${d.note ? ' — ' + d.note : ''}`; break;
    case 'bo_soat': s = `Bỏ dấu soát ${d.name}`; break;
    case 'them_mon': s = `Thêm món ${d.name}: ${q3(d.sl)}${u(d)}`; break;
    case 'xoa_mon': s = `Xoá món ${d.name} (${q3(d.sl)}${u(d)})`; break;
    case 'ghep_ten': s = d.luc === 'chon_lai' ? `Chọn lại món đúng: "${d.tu}"${d.tu_unit ? ' (' + d.tu_unit + ')' : ''} → ${d.sang}${d.sl != null ? ' — ' + q3(d.sl) + u(d) : ''}` : `Gộp món gõ sai tên "${d.tu}"${d.tu_unit ? ' (' + d.tu_unit + ')' : ''} vào ${d.sang}${d.sl != null ? ' — ' + q3(d.sl) + u(d) : ''}${d.luc === 'ghep' ? ' khi ghép phiếu xuất' : ''}${d.bo_phieu_thua ? ' · bỏ phiếu hàng thừa' : ''}`; break;   // tệp 261
    case 'ghep_ten_bo': s = `Bỏ món "${d.tu}" khỏi phiếu hàng thừa — là ${d.sang} của phiếu ${d.goc || 'gốc'} (gõ sai tên)`; break;   // tệp 261
    case 'gop_mon': s = `Gộp ${d.n} dòng trùng của ${d.name} thành một dòng ${q3(d.sl)}${u(d)} khi ghép phiếu xuất`; break;   // tệp 243
    case 'them_anh': s = 'Thêm ảnh hàng'; break;
    case 'xoa_anh': s = 'Xoá ảnh hàng'; break;
    case 'hd_giao': s = d.co_anh ? 'Chụp hoá đơn giao' : `Ghi "tài xế không mang hoá đơn giao"${d.note ? ': ' + d.note : ''}`; break;
    case 'hd_bu': s = `Tải hoá đơn bù${d.name ? ' ' + d.name : ''}`; break;
    case 'ds_xong': s = 'Xác nhận đối soát xong'; break;
    case 'ds_mo_lai': s = 'Mở lại đối soát'; break;
    case 'fu_tao': s = `${d.name}: ${d.loai === 'bu' ? 'chờ giao bù' : 'chờ hoá đơn bổ sung'} ${q3(d.sl)}${u(d)}`; break;
    case 'fu_xong': s = d.loai === 'bu' ? `Đóng món chờ giao bù ${d.name}` : `Đã có hoá đơn bổ sung ${d.name}${d.ref ? ': số ' + d.ref : ''}${Number(d.tien) ? ' · ' + vnd(d.tien) : ''}`; break;   // 22/12: không có giá thì không hiện "0 đ"
    // tệp 330: máy chủ lưu thêm số / đơn vị / tiền (người không xem tiền thì không có 'tien'); dòng trước tệp 330 không có số → chữ cũ
    // 22/12 (rà soát đợt 2, điểm nhỏ 7): món nhận dư / ngoài hoá đơn gọi đúng "chờ hoá đơn bổ sung" như lúc tạo (không gọi "thừa"); tiền 0 / không có giá thì bỏ
    case 'fu_huy': s = d.sl != null ? `Huỷ món ${d.loai === 'bu' ? 'thiếu' : 'chờ hoá đơn bổ sung'} ${d.name} ${q3(d.sl)}${u(d)}${Number(d.tien) ? ' (' + vnd(d.tien) + ')' : ''}${d.note ? ' — lý do: ' + d.note : ''}`
      : `Huỷ món chờ ${d.name}${d.note ? ': ' + d.note : ''}`; break;
    case 'fu_hoan_tac': s = `Hoàn tác ${d.name}${d.sl != null ? ' ' + q3(d.sl) + u(d) : ''}${d.tu === 'huy' ? ' (bỏ huỷ)' : d.tu === 'xong' ? ' (bỏ đã xử lý)' : ''} về chờ xử lý`; break;
    case 'bu_nhan': s = `Nhận hàng giao bù ${d.name}: ${q3(d.sl)}${u(d)}`; break;
    case 'bu_xoa': s = `Xoá lần nhận giao bù ${d.name} (${q3(d.sl)}${u(d)})`; break;
    case 'bu_soat': s = Number(d.ql) === Number(d.nv) ? `Quản lý xác nhận giao bù ${d.name}: đúng (${q3(d.nv)}${u(d)})` : `Quản lý đếm lại giao bù ${d.name}: ${q3(d.nv)} → ${q3(d.ql)}${u(d)}${d.note ? ' — ' + d.note : ''}`; break;
    case 'bu_bo_soat': s = `Bỏ xác nhận giao bù ${d.name}`; break;
    case 'bu_kt': s = `Kế toán chốt giao bù ${d.name}: ${q3(d.kt)}${u(d)}${Number(d.kt) !== Number(d.ql) ? ` (quản lý thấy ${q3(d.ql)}, nhân viên ghi ${q3(d.nv)})` : ''}${d.note ? ' — ' + d.note : ''}`; break;   // tệp 322
    case 'bu_kt_bo': s = `Kế toán bỏ chốt giao bù ${d.name}`; break;
    case 'bu_huy_con': s = `Kế toán huỷ phần còn lại của món thiếu ${d.name}: ${q3(d.sl)}${u(d)} (đã nhận bù ${q3(d.da)}/${q3(d.goc)})${d.ly_do ? ' — ' + d.ly_do : ''}`; break;   // tệp 337
    case 'bu_huy_con_bo': s = `Kế toán hoàn tác huỷ phần còn lại ${d.name} ${q3(d.sl)}${u(d)} — món thiếu mở lại chờ giao bù`; break;
    case 'kt_soat': s = `Kế toán khớp ảnh ${d.name}${d.sl != null ? ` (${q3(d.sl)}${u(d)})` : ''}`; break;   // tệp 223
    case 'kt_bo_soat': s = `Kế toán bỏ dấu khớp ${d.name}`; break;
    case 'kt_xong': s = 'Kế toán đối soát xong'; break;
    case 'kt_mo_lai': s = 'Kế toán mở lại bước đối soát'; break;
    // rà soát 19/12: các dòng máy chủ ghi từ tệp 318 mà trước đây hiện mã (ivt_nhap…)
    case 'kt_chon': s = `Kế toán chọn số cuối ${d.name}: ${q3(d.tu)} → ${q3(d.sang)}${u(d)}${d.note ? ' — ' + d.note : ''}`; break;
    case 'ivt_nhap': s = 'Kế toán tích "Đã nhập kho IVT"'; break;
    case 'ivt_bo': s = 'Kế toán bỏ tích "Đã nhập kho IVT"'; break;
    case 'mo_lai': s = `Mở lại ${{ kt: 'bước 4 — kế toán soát lại', ql: 'bước 3 — trả quản lý soát lại', nv: 'bước 2 — trả nhân viên nhận / chụp lại' }[d.buoc] || 'bước trước'}${d.ly_do ? ' — lý do: ' + d.ly_do : ''}`; break;
    case 'bu_tinh_dat': s = Number(d.sl) ? `Quản lý ghi ${q3(d.sl)}${u(d)} ${d.name} là hàng giao bù${d.goc ? ' của phiếu ' + d.goc : ''}` : `Quản lý bỏ số tính là giao bù ${d.name}`; break;   // tệp 224
    case 'bu_tinh': s = `${d.name} ${q3(d.sl)}${u(d)} tính là hàng giao bù của phiếu ${d.goc || ''}${d.ngay ? ' ngày ' + dmy(d.ngay) : ''}`; break;
    case 'bu_trong': s = `Nhận bù ${d.name} ${q3(d.sl)}${u(d)} trong lần nhận ${d.doc ? 'phiếu ' + d.doc : ''}${d.ngay ? ' ngày ' + dmy(d.ngay) : ''}`; break;
    case 'bu_trong_huy': s = `Gỡ hàng bù ${d.name} ${q3(d.sl)}${u(d)} (lần nhận ${d.doc || ''} mở lại đối soát)`; break;
    case 'tach': s = `Hàng thừa tách sang phiếu nhận chưa có phiếu xuất${d.mon ? ': ' + d.mon : ''}`; break;
    case 'tach_tu': s = `Phiếu tách từ hàng thừa của phiếu ${d.tu || ''}`; break;
    case 'phieu_cu': s = 'Phiếu cũ, nhập bù — hàng đã nhận trước khi dùng web, không đối soát'; break;   // tệp 292
    case 'tt_tich': s = `Chủ tích để trả kho${d.so_tien != null ? ' (' + Number(d.so_tien).toLocaleString('vi-VN') + 'đ)' : ''}`; break;
    case 'tt_bo': s = 'Chủ bỏ tích trả kho'; break;
    case 'tt_tra': s = d.bu_tru ? 'Bù trừ với tiền kho nợ quán' : 'Ghi trả kho — chờ kế toán nhận tiền'; break;
    case 'tt_huy': s = `Huỷ lần trả kho${d.ly_do ? ': ' + d.ly_do : ''}`; break;
    case 'tt_xong': s = 'Kế toán đã nhận tiền trả kho'; break;
    default: s = ev.kind;
  }
  return s + (d.reason ? ` — lý do: ${d.reason}` : '');
}

export const HIS_CSS = html`<style>
  .gh-his { padding: 10px 14px; } .gh-his > summary { cursor: pointer; font-weight: 700; }
  .gh-his-b { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }
  .gh-his-r { display: grid; grid-template-columns: 92px 1fr; gap: 8px; font-size: 13.5px; padding: 4px 0; border-top: 1px solid var(--line); }
  .gh-his-r:first-child { border-top: 0; } .gh-his-r time { color: var(--muted); white-space: nowrap; } .gh-his-r small { color: var(--muted); display: block; }
</style>`;

// khung thu gọn; mở ra mới tải (mỗi lần mở tải lại để thấy thao tác vừa làm)
export const historyBox = (id) => html`${HIS_CSS}<details class="card gh-his" id="gh-his" data-id="${id}"><summary>🕘 Lịch sử phiếu</summary><div class="gh-his-b"><span class="st-meta">Đang tải…</span></div></details>`;

export function wireHistory(root = document) {
  const box = root.querySelector('#gh-his'); if (!box || box.dataset.wired) return; box.dataset.wired = '1';
  box.addEventListener('toggle', async () => {
    if (!box.open) return;
    const body = box.querySelector('.gh-his-b');
    try {
      const rows = (await rpc('app_gh_history', { p_id: Number(box.dataset.id) })) || [];
      body.innerHTML = str(rows.length ? html`${rows.map((e) => html`<div class="gh-his-r"><time>${dmy(String(e.at).slice(0, 10)).slice(0, 5)} ${String(e.at).slice(11, 16)}</time><div>${hisText(e)}<small>${e.by || ''}</small></div></div>`)}`
        : html`<span class="st-meta">Chưa có dòng lịch sử nào. Lịch sử bắt đầu ghi từ ngày tính năng này lên web; thao tác trước đó xem ở phần đầu phiếu (ai nhận, ai xác nhận).</span>`);
    } catch (e) { body.innerHTML = str(html`<div class="alert error">${e.message}</div>`); }
  });
}
