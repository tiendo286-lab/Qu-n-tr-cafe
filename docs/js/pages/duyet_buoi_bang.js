// BẢNG CỦA TAB RIÊNG "Duyệt theo buổi" (anh Tiến 30/11/2026: "đưa lên tab riêng") — thay trang Nghỉ & làm thay cũ (đã bỏ 30/11).
// Chặng 6.2 (anh Tiến duyệt hình mẫu 23/11/2026): trang "Duyệt nghỉ & làm thay" — nhiều ca trên một trang.
// 3 thẻ: Chờ phân loại (Quản lý tổng) · Chờ duyệt · Đã duyệt (theo tháng; Chủ Sửa → Duyệt lại).
// Mỗi ca một dòng, sửa tại chỗ như khung "Nghỉ & làm thay" trong từng ca (nghi_thay.js). Áp hàng loạt chỉ điền sẵn, chưa lưu.
// Lưu / duyệt từng ca bằng app_cv_save / app_cv_approve sẵn có (quyền, cách tính x2 / trừ giờ ở máy chủ không đổi).
// 27/11: ca 1 người nghỉ + 1 người hỗ trợ tự ghép sẵn thành một khung (không có nút Lưu người này).
// 27/11: nút riêng từng ca (Lưu ca này / Duyệt ca này); ca nhiều người có nút Lưu người này (app_cv_save_one, tệp 186).
// 28/11 (anh Tiến): hai ca là một lần ĐỔI CA (A nghỉ ca mình và làm thay ở ca của B, B ngược lại) → gộp một khung,
//   ghép sẵn người làm thay, một nút Lưu cả 2 ca / Duyệt cả 2 ca. Lý do, x2 vẫn chọn tay từng lần. Chỉ ở giao diện.
// 28/11 (tệp 194): lý do "Đổi ca (lịch chưa sửa)" + nút bấm nhanh Đổi ca ở từng người nghỉ — ca toàn Đổi ca lưu xong là xong luôn, khỏi duyệt.
// 28/11 tối (anh Tiến: "thay hẳn danh sách bằng bảng này"): bảng theo ca là MẶC ĐỊNH ở hai thẻ chờ; danh sách cũ còn ở ?kieu=ds (dự phòng, đường nhỏ cuối trang).
// 29/11 (anh Tiến: "bấm thẳng vào tên để chọn"): ở bảng theo ca, lý do nghỉ là các NÚT BẤM ngay dưới dòng tên (Tự tìm người thay · Nhờ QL tìm · QL cho nghỉ · Bỏ ca · Đổi ca)
//   thay cho ô xổ xuống; ô xổ xuống vẫn còn (ẩn) để giữ giá trị, dạng danh sách cũ vẫn dùng ô xổ xuống.
// 29/11 (phần 2, anh Tiến chốt "có" bắt ghi lý do): sửa NHÂN SỰ của ca ngay trên bảng — nút Sửa ở từng dòng tên (có làm / nghỉ, giờ đến – về, bỏ người ngoài lịch)
//   và "+ Thêm người" cuối cột. Dùng đúng đường của trang đối soát ca: app_ca_recon_save({staff}) + lý do bắt buộc; Nhân sự đã duyệt thì bỏ duyệt trước (app_ca_check).
// 28/11 khuya (anh Tiến: "sửa trực tiếp tại bảng này luôn" — phần 1): ở bảng theo ca, ô lý do / người làm thay / x2 / Đổi ca nằm NGAY DƯỚI DÒNG TÊN của từng người
//   (bấm dòng tên để thu gọn / mở), không còn khung riêng cuối cột. Vẫn là app_cv_save / app_cv_approve của cả ca.
// 28/11 (anh Tiến): "bảng theo ca": mỗi lần một buổi (ngày + ca), mỗi cơ sở một cột hiện đủ lịch của ca
//   (✓ có làm · ✗ có lịch nhưng nghỉ · + làm ngoài lịch), người nghỉ ở cơ sở này mà làm ở cơ sở khác được tô màu; khung lưu / duyệt nằm ngay dưới cột.
//   Lịch lấy từ app_lich_thuc_te (không có quyền thì chỉ hiện các ca đang chờ). Mặc định vẫn là danh sách.
// 30/11 (tệp 227, 228 — anh Tiến chốt): giờ sai báo đỏ ngay ở dòng tên, chưa sửa thì chưa duyệt được; người CHUYỂN QUÁN (nghỉ nơi này, làm nơi khác cùng buổi) không phải
//   phân loại; một người nghỉ chọn được nhiều người thay; Nhờ QL tìm trừ cả ca; nút Duyệt cả buổi. Thông tin cả ngày: app_cv_ngay (không có thì bảng chạy như cũ).
// 30/11 (tệp 229 — anh Tiến duyệt): bỏ Đổi ca, thay bằng Đổi cơ sở; khung Sửa đủ tính năng mở ngay dưới tên (duyet_buoi_sua.js); nhãn ai đã thêm / sửa / bỏ sau chốt ca;
//   ô định biên tổng; gợi ý đổi cơ sở; lọc quán (embed.cs); chế độ xem cả ngày (embed.ngay: ba bảng, không có thẻ duyệt).
// 30/11 tối (anh Tiến duyệt: "một dòng ngày + 3 ca"): chọn buổi bằng thanh chọn ngày (duyet_buoi_ngay.js), bỏ ô chọn buổi dài và ô Xem ngày; đang chọn dở mà đổi buổi thì hỏi lại.
// 01/12 (anh Tiến: "A, sửa cả hai lỗi"): chú thích gập lại; nút phụ vào ⋯ ở góc mỗi quán; Duyệt cả buổi dính đáy, chỉ khi còn từ 2 ca; khung Sửa nhận lựa chọn đang dở dưới tên;
//   lưu ở khung Sửa xong thì lựa chọn dở ở các ô khác được điền lại (trước đây mất). Không đổi gì ở lệnh lưu / duyệt.
// Danh sách: app_cv_todo (chờ) + app_cv_done (đã duyệt, tệp 165); chi tiết từng ca: app_cv_get.
import { can, render as rerender, state } from '../app.js?v=2026.12.30.4';
import { rpc } from '../sb.js?v=2026.12.30.4';
import { dmy, dt } from '../tien.js?v=2026.12.30.4';
import { $, $$, flash, go, html, raw, str } from '../ui.js?v=2026.12.30.4';
import { CV_CSS, REASONS, REASON_CU, cvKem } from '../nghi_thay.js?v=2026.12.30.4';
import { loadCa } from '../sua_nhan_su.js?v=2026.12.30.4';
import { DB_CSS, dbTxt, segTxt, tinhDB } from '../dinh_bien_tinh.js?v=2026.12.30.4';
import { SUA_CSS, taoKhung } from './duyet_buoi_sua.js?v=2026.12.30.4';
import { nhanTien, taoTien, TIEN_CSS } from './duyet_buoi_tien.js?v=2026.12.30.4';
import { NGAY_CSS, taoNgay } from './duyet_buoi_ngay.js?v=2026.12.30.4';
import { moX2Khoan, x2kDanhDau, x2kMoi, x2kNhan } from '../x2_khoan.js?v=2026.12.30.4';
import { ganX2Ly } from '../x2_ly_do.js?v=2026.12.30.4';
import { ganKetQua, ghiDong, ketQuaDong } from './duyet_buoi_kq.js?v=2026.12.30.4';   // 30/12: cuối thẻ "Khi duyệt ca này" + nút Duyệt nói còn thiếu gì   // 30/12: x2 luôn có lý do (web tự ghi)
import { ftLechCua, ftLechDong } from '../ft_lech_tinh.js?v=2026.12.30.4';   // tệp 368: ca FULL TIME còn lệch

export const perm = 'doi_soat';

const hrs = (h) => (Number(h) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
// Nút lý do ở bảng theo ca (tên ngắn); Đổi ca là nút riêng (bấm là lưu luôn)
// 30/12 (mẫu mới, anh Tiến duyệt): nút ghi luôn hậu quả (không trừ / trừ cả ca / phạt 200k)
const CHIPS = [['tu_tim', 'Tự tìm người thay', 'không trừ'], ['nho_ql', 'Nhờ QL tìm', 'trừ cả ca'], ['ma_chay', 'QL cho nghỉ', 'không trừ'], ['bo_ca', 'Bỏ ca', 'phạt 200k']];
// 30/12 (anh Tiến): "Nghỉ hẳn" = nghỉ việc luôn — duyệt xong web cho Ngừng làm từ ngày của ca; không cần lý do; tiền ca đó Chủ chọn sau ở Đối soát lương HRM.
// Chỉ hiện cho người có quyền Quản lý nhân viên (quyền của nút Ngừng làm ở trang Nhân viên) — không mở thêm quyền.
const NH = ['nghi_han', 'Nghỉ hẳn', 'nghỉ việc'], NH_OPT = ['nghi_han', 'Nghỉ hẳn (nghỉ việc) — Chủ chọn tiền sau'], coNH = (r0) => can('quan_ly_nhan_vien') || r0 === 'nghi_han';
// tệp 366: Nghỉ hẳn Chủ đã chọn tiền (máy chủ đổi lý do sang lý do thường, ghi dấu nh_chon)
const NHC = { phat: 'phạt 200.000đ', tru: 'trừ cả ca', khong: 'không trừ' };
// tệp 366 (anh Tiến 30/12 "Một ca, tính một lần"): người nghỉ có ca FULL TIME nằm trên hai phiếu — tình trạng phần kia do máy chủ gửi (C.ft)
const ftOf = (C, eid) => (C?.ft || []).find((f) => f.employee_id === eid) || null;
const ftLy = (f) => { const p = (f?.parts || []).find((q) => q.reason); return p ? (p.nh_chon ? 'nghi_han' : p.reason) : ''; };
const ftTheo = (f) => (f?.parts || []).filter((p) => p.lam === false && p.status === 'hoan_thanh');   // phần kia cũng ghi nghỉ, đã chốt xong → tự theo lý do chọn ở đây
const ftPhat = (f) => (f?.parts || []).find((p) => p.reason === 'bo_ca' && Number(p.fine) > 0) || null;
const TABS = [['cho', 'Chờ phân loại'], ['duyet', 'Chờ duyệt'], ['xong', 'Đã duyệt']];
const NHAN = { chua_phan_loai: 'Chưa phân loại', cho_duyet: 'Chờ duyệt', lech: 'Nhân sự đã đổi' };   // nhãn đầu cột của ca đang chờ
const STYLE = html`<style>
  .x2p-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
  .x2p-tab { border: 1px solid var(--line); background: var(--card); border-radius: 999px; padding: 6px 12px; font: inherit; font-weight: 600; color: var(--ink); cursor: pointer; }
  .x2p-tab[aria-selected="true"] { background: var(--primary); border-color: var(--primary); color: #fff; }
  .x2p-bulk { background: var(--caramel-soft); border: 1px solid var(--caramel-line); border-radius: 10px; padding: 10px 12px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .x2p-bulk select.input { flex: 1 1 240px; width: auto; max-width: 100%; }
  .x2p-list { display: flex; flex-direction: column; gap: 8px; }
  .x2p-ca { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 10px; }
  .x2p-ca > .x2p-pick { margin-top: 3px; width: 18px; height: 18px; }
  .x2p-ca.bad { border-left-color: var(--off-line, #dc2626); }
  .x2p-body { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .x2p-t { font-weight: 700; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .x2p-err { color: var(--off-line, #dc2626); font-weight: 600; font-size: 13px; }
  .x2p-foot { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; align-items: center; }
  .x2p-foot .st-meta { margin-right: auto; }
  .x2p-pair { border: 2px dashed var(--caramel-line); background: var(--caramel-soft); border-radius: 12px; padding: 8px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .x2p-pair .x2p-ca { background: var(--card); }
  .x2p-pt { font-weight: 700; display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: baseline; }
  .x2p-board { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; align-items: start; }
  .x2p-col { border: 1px solid var(--line); border-radius: 12px; background: var(--card); padding: 8px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .x2p-col h3 { margin: 0; font-size: 15px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .x2p-pp { display: flex; gap: 6px; align-items: baseline; padding: 2px 6px; border-radius: 6px; font-size: 14px; flex-wrap: wrap; }
  /* 28/11 (anh Tiến): XANH = quản lý đã tích có làm, hoặc nghỉ / làm thêm đã duyệt xong; ĐỎ = còn phải xử lý */
  .x2p-pp.g { background: #dcfce7; color: #166534; }
  .x2p-pp.r { background: #fee2e2; color: #b91c1c; font-weight: 600; }
  .x2p-pp .st-meta { color: inherit; opacity: .85; }
  .x2p-pp.mv { outline: 2px dashed #f59e0b; }
  .x2p-pp.bu { outline: 3px solid #15803d; outline-offset: 1px; } .x2p-bu { flex-basis: 100%; font-size: 12px; font-weight: 700; color: #15803d; }
  /* 30/11 (anh Tiến): màu theo người — đi làm xanh · được x2 xanh đậm · nghỉ đỏ · cần xử lý vàng */
  .x2p-pp.c-lam { background: #dcfce7; color: #166534; font-weight: 400; }
  .x2p-pp.c-x2 { background: #166534; color: #fff; font-weight: 600; }
  .x2p-pp.c-nghi { background: #fee2e2; color: #b91c1c; font-weight: 600; }
  .x2p-pp.c-xl { background: #fef3c7; color: #78350f; font-weight: 600; }
  .x2p-pp.c-mv { background: #dbe7f3; color: #1e4468; font-weight: 400; }
  .x2p-do { flex: 1 1 100%; color: #b91c1c; font-weight: 700; font-size: 13px; background: #fff; border-radius: 6px; padding: 2px 6px; }
  .x2p-chan { color: #b91c1c; font-weight: 600; font-size: 13px; }
  .x2p-buoi { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; align-items: center; position: sticky; bottom: 0; z-index: 6; background: var(--card); border: 1px solid var(--line-strong); border-radius: 12px; padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px)); box-shadow: 0 -6px 20px rgba(43, 29, 20, .10); }
  .x2p-buoi .st-meta { flex: 1 1 110px; font-size: 13px; line-height: 1.3; text-align: right; } .x2p-buoi .btn { flex: none; min-height: 44px; padding: 8px 14px; font-size: 14px; }
  .x2p-buoi[hidden] { display: none; } #db-x2:has(.x2p-buoi), #cd-x2:has(.x2p-buoi) { overflow: visible; }   /* khung cuộn ngang làm mất tác dụng dính đáy */
  .x2p-ct summary { cursor: pointer; color: var(--muted); font-size: 14px; min-height: 36px; } .x2p-ct > div { margin-top: 4px; }
  .x2p-ba { margin-left: auto; width: 44px; height: 40px; flex: none; border: 1px solid var(--line-strong); background: var(--card); color: var(--ink); border-radius: 10px; font: inherit; font-weight: 700; line-height: 1; cursor: pointer; } .x2p-ba[aria-expanded="true"] { border-color: var(--primary); background: var(--caramel-soft); }
  .x2p-menu { display: flex; flex-direction: column; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--card); overflow: hidden; } .x2p-menu[hidden] { display: none; }
  .x2p-menu > * { min-height: 44px; padding: 8px 14px; display: flex; align-items: center; border: 0; background: none; font: inherit; font-size: 14px; font-weight: 600; color: var(--ink); text-align: left; text-decoration: none; text-transform: none; letter-spacing: 0; cursor: pointer; } .x2p-menu > * + * { border-top: 1px solid var(--line); }
  .x2p-lk { border: 0; background: none; padding: 6px 0; min-height: 36px; font: inherit; font-size: 14px; font-weight: 600; color: var(--primary); text-decoration: underline; cursor: pointer; text-align: left; }
  .x2p-col .x2p-foot { justify-content: stretch; } .x2p-col .x2p-foot .btn { flex: 1 1 auto; min-height: 44px; } .x2p-colfoot:empty { display: none; }
  .cv-hr + .cv-hr { margin-top: 4px; }
  .x2p-pp.c-x2 .x2p-ed { color: #fff; }
  .x2p-col > .dbx.xn { background: #eef1ef; color: #4b5563; border: 1px dashed #b8c4bc; } .x2p-col > .dbx .dbxn { color: #166534; font-weight: 700; }
  .x2p-x2b { display: inline-block; background: #facc15; color: #14532d; font-weight: 800; border-radius: 6px; padding: 0 6px; margin: 0 1px; }
  .x2p-col h3 .pill { font-size: 12px; }
  .x2p-ic { width: 14px; text-align: center; font-weight: 700; }
  .x2p-gnav { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .x2p-col .x2p-ca { grid-template-columns: minmax(0, 1fr); }
  .x2p-col .x2p-ca > span:first-child { display: none; }
  .x2p-col .x2p-ca.x2p-in { border: 0; padding: 0; background: none; }
  .x2p-in .x2p-body { gap: 4px; }
  .x2p-in .cv-a, .x2p-in .cv-e { margin: 0 0 6px 14px; padding: 6px 8px; border-left: 3px solid #f59e0b; background: #fffbeb; border-radius: 0 8px 8px 0; display: flex; flex-direction: column; gap: 6px; }
  .x2p-in .cv-a > .cv-grid:first-child > strong, .x2p-in .cv-a > .cv-grid:first-child > .pill, .x2p-in .cv-e > .cv-grid:first-child > strong, .x2p-in .cv-e > .cv-grid:first-child > .pill { display: none; }
  .x2p-rs { display: none; }
  .x2p-in .x2p-rs { display: flex; flex-wrap: wrap; gap: 6px; flex: 1 1 100%; }
  .x2p-in .cv-a .cv-reason { display: none; }
  .x2p-chip { border: 1px solid var(--line); background: var(--card); border-radius: 999px; padding: 5px 10px; font: inherit; font-size: 13px; font-weight: 600; color: var(--ink); cursor: pointer; }
  .x2p-mvk { flex: 1 1 100%; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 13px; color: #1e4468; background: #eef4fa; border-radius: 8px; padding: 5px 8px; }
  .x2p-mvk[hidden] { display: none; }
  .x2p-x2kn { display: inline-flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .x2p-x2kn[hidden] { display: none; }
  .x2p-x2kt { font-size: 12px; font-weight: 700; border-radius: 999px; padding: 2px 8px; background: #fff3c4; color: #7a5200; border: 1px solid #e0b84a; }
  .x2p-x2kt.chua { background: #fff; color: #9a3412; border-color: #f0a37a; }
  .x2p-chip.on, .x2p-in [data-dc].on { background: var(--primary); border-color: var(--primary); color: #fff; }
  .x2p-chip.bad.on { background: #b91c1c; border-color: #b91c1c; }
  .x2p-chip.nh { border-style: dashed; border-color: #7e22ce; color: #6b21a8; } .x2p-chip.nh.on { background: #6b21a8; border-color: #6b21a8; color: #fff; border-style: solid; }
  .x2p-in [hidden] { display: none !important; }   /* ô "hỗ trợ" tự ẩn khi người đó đã được chọn làm người thay */
  .x2p-pp[data-tg] { cursor: pointer; position: relative; padding-right: 20px; }
  .x2p-pp[data-tg]::after { content: '▾'; position: absolute; right: 6px; top: 3px; opacity: .7; }
  .x2p-fold { display: none !important; }
  .x2p-ed { margin-left: auto; border: 0; background: none; padding: 0 2px; font: inherit; font-size: 12px; text-decoration: underline; color: inherit; cursor: pointer; font-weight: 400; }
  .x2p-colfoot { display: flex; justify-content: flex-start; flex-wrap: wrap; gap: 8px; }
  dialog form [hidden] { display: none !important; }   /* hộp Sửa nhân sự: ô giờ / lý do ẩn đúng theo lựa chọn */
  .x2p-pp.ql { outline: 2px dashed #7a3b73; outline-offset: -1px; } .x2p-pp.nl { outline: 2px solid #0f6b6b; outline-offset: -1px; } .x2p-pp.bo { background: #f2ebe1; color: var(--muted); } .x2p-pp.bo > span:nth-child(2) { text-decoration: line-through; }
  .x2p-nhan { border: 1px solid #7a3b73; background: #f3e6f1; color: #7a3b73; border-radius: 6px; font: inherit; font-size: 11px; font-weight: 700; padding: 1px 7px; min-height: 24px; cursor: pointer; white-space: nowrap; } .x2p-nhan.t { border-color: #0f6b6b; background: #dff1f0; color: #0f6b6b; }
  .x2p-nct { flex: 1 1 100%; border: 1px solid #7a3b73; background: #f3e6f1; color: var(--ink); border-radius: 8px; padding: 6px 10px; font-size: 13px; font-weight: 400; } .x2p-nct.t { border-color: #0f6b6b; background: #dff1f0; } .x2p-nct[hidden] { display: none; }
  .x2p-ft { border: 1px solid #c7d2e0; background: #f6f8fb; color: #1e293b; border-radius: 8px; padding: 6px 10px; font-size: 13px; margin: 4px 0; overflow-wrap: anywhere; }
  .x2p-ft.bad { border-color: #fca5a5; background: #fef2f2; color: #b91c1c; }
  .x2p-gy2 { border: 1px solid #1e4468; background: #fff; color: #1e4468; border-radius: 8px; padding: 6px 10px; font-size: 13px; display: flex; flex-direction: column; gap: 5px; }
  .x2p-gy2 .toolbar { gap: 6px; flex-wrap: wrap; }
  .x2p-buoi3 { display: flex; flex-direction: column; gap: 8px; }
  .x2p-p1 { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; align-items: center; margin-top: 4px; }
  /* 30/12 (mẫu mới, anh Tiến duyệt): đi làm đúng lịch gộp một dòng xanh · mỗi người cần xử lý là một "việc" có số và câu hỏi · cuối thẻ "Khi duyệt ca này" */
  .x2p-col { counter-reset: viec; gap: 8px; padding: 10px; border-radius: 14px; }
  .x2p-col.x2p-cok { border-color: #9cc9a5; background: #f6fbf7; }
  .x2p-col h3 .x2p-cn { font-size: 17px; }
  .x2p-dilam { display: flex; flex-wrap: wrap; gap: 2px 12px; align-items: baseline; background: #eaf6ec; color: #1d6b34; border-radius: 10px; padding: 7px 10px; font-size: 13px; }
  .x2p-dlt { font-weight: 600; }
  .x2p-dilam > * { flex: 1 1 100%; }
  .x2p-dilam > .x2p-pp.c-lam:not(.mv):not(.ql):not(.nl):not(.bu):not(:has(.x2p-do, .x2p-nct, .x2p-nhan, [data-tm], .x2p-x2kn:not([hidden]))) { flex: none; background: none; padding: 0; gap: 4px; font-size: 13px; }
  .x2p-dilam > .x2p-pp.c-lam:not(.mv):not(.ql):not(.nl):not(.bu) > .x2p-ic { display: none; }
  .x2p-dilam > .x2p-pp.c-lam > span:nth-of-type(2) { font-weight: 700; color: #14532d; }
  .x2p-dilam > .x2p-pp.c-lam .x2p-ed { margin-left: 2px; }
  .x2p-in .x2p-pp[data-tg] { counter-increment: viec; border-radius: 10px 10px 0 0; padding: 7px 26px 4px 8px; margin-top: 2px; font-size: 14px; }
  .x2p-in .x2p-pp[data-tg]::before { content: counter(viec); flex: none; align-self: center; width: 20px; height: 20px; border-radius: 50%; background: #8a4b14; color: #fff; font-size: 12px; font-weight: 700; line-height: 20px; text-align: center; }
  .x2p-in .x2p-pp[data-tg].c-nghi { background: #fdecea; color: #b3261e; border-left: 4px solid #b3261e; }
  .x2p-in .x2p-pp[data-tg].c-xl { background: #fff6dc; color: #a15c00; border-left: 4px solid #e0a23b; }
  .x2p-in .x2p-pp[data-tg].c-nghi > .st-meta::after { content: ' — vì sao?'; }
  .x2p-in .x2p-pp[data-tg].c-xl > .st-meta::after { content: ' — đến làm vì?'; }
  .x2p-in .x2p-pp[data-tg]:has(+ .cv-e[hidden]) { counter-increment: none; border-radius: 6px; border-left: 0; padding: 2px 6px; background: #eaf6ec; color: #1d6b34; font-weight: 400; }
  .x2p-in .x2p-pp[data-tg]:has(+ .cv-e[hidden])::before, .x2p-in .x2p-pp[data-tg]:has(+ .cv-e[hidden])::after, .x2p-in .x2p-pp[data-tg]:has(+ .cv-e[hidden]) > .st-meta::after { content: none; display: none; }
  .x2p-in .cv-a, .x2p-in .cv-e { margin: 0 0 4px; padding: 4px 10px 9px; border-radius: 0 0 10px 10px; }
  .x2p-in .cv-a { border-left: 4px solid #b3261e; background: #fdecea; }
  .x2p-in .cv-e { border-left: 4px solid #e0a23b; background: #fff6dc; }
  .x2p-in .cv-e[data-lich] { border-radius: 10px; }
  .x2p-q { display: none; }
  .x2p-in .x2p-q { display: block; font-size: 12px; font-weight: 700; color: #555; text-transform: uppercase; letter-spacing: .02em; flex: 1 1 100%; }
  .x2p-in .cv-hr > .st-meta:first-child { display: none; }
  .x2p-in .x2p-dent { display: none; }
  .x2p-chip small { font-weight: 400; opacity: .8; }
  .x2p-chip.on small { opacity: .95; }
  .x2p-kq { border-top: 1px dashed #d8cbb8; padding-top: 8px; font-size: 13px; display: flex; flex-direction: column; gap: 3px; }
  .x2p-kq .h { font-size: 12px; font-weight: 700; color: #555; text-transform: uppercase; }
  .x2p-kq .db { color: #8a3d0c; } .x2p-kq .nh { color: #6b21a8; font-weight: 600; } .x2p-kq .tru { color: #b3261e; font-weight: 600; } .x2p-kq .cong { color: #0f5132; font-weight: 600; } .x2p-kq .xam { color: #555; } .x2p-kq .thieu { color: #a15c00; font-weight: 600; }
  .x2p-thieu { font-size: 13px; color: #a15c00; font-weight: 600; flex: 1 1 100%; text-align: center; }
  .x2p-foot .btn.x2p-mo { background: #d9cdbb; border-color: #d9cdbb; color: #6b5a44; }
  .x2p-nv { font-size: 12px; font-weight: 700; border-radius: 999px; padding: 2px 9px; background: #fff6dc; color: #a15c00; }
${raw(DB_CSS + SUA_CSS + TIEN_CSS + NGAY_CSS)}</style>`;

// Chạy song song có giới hạn để mở trang nhanh mà không dồn máy chủ.
async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]).catch((e) => ({ error: e.message })); } }));
  return out;
}

// 30/11 (anh Tiến: "quản lý tổng và chủ sửa được nhân viên ở tab này, toàn bộ nhân viên kể cả là đã đối soát"; tệp 226): ca đã Hoàn thành đối soát
//   → Chủ / Quản lý tổng sửa nhân sự bằng đường Sửa thẳng (app_ca_recon_direct, mục nhan_su), ca vẫn Hoàn thành. Người đã nhận lương tiền mặt
//   thì không cho đổi nghỉ / bỏ (sẽ đổi tiền mặt của ca đã chốt) — vẫn phải Mở lại ở trang của ca.
// 30/11 (anh Tiến: "ngày 1 tôi muốn sửa lại nhưng không hiện thẻ như đã chốt"): Chủ / Quản lý tổng chọn lại được buổi ĐÃ DUYỆT (ô chọn buổi, ô ngày);
//   cột có ca đã duyệt có nút Sửa lại → hiện thẻ ngay dưới tên như ca chờ, bấm Duyệt lại (app_cv_approve sẵn có). Chỉ ở giao diện.
// 29/11 (tab Chờ Chủ duyệt): embed = { onChange } → vẽ nguyên bảng theo ca vào trang khác (ẩn đầu trang, dãy thẻ, nút đổi kiểu xem).
// 30/11 (anh Tiến: "cho phân loại luôn trong bảng này"): embed.all → thẻ Chờ duyệt hiện CẢ ca chờ phân loại, sửa được ngay tại cột;
//   nút Duyệt ca này (Chủ / Quản lý tổng) = phân loại + duyệt một lần (app_cv_approve nhận luôn phần phân loại, như nút Duyệt sẵn có).
export async function render({ params, embed }) {
  const xem = embed?.ngay || '', cs = Number(embed?.cs) || null;   // xem = chế độ xem cả ngày; cs = chỉ một quán
  const buOf = new Map((embed?.bu || []).map((b) => [`${b.r}:${b.e}`, b]));   // tệp 303: người bù từ HRM (trang Đối soát lương HRM, bước ④) — tô viền riêng
  const tab = TABS.some(([k]) => k === params.tab) ? params.tab : 'cho';
  const month = /^\d{4}-\d{2}$/.test(params.thang || '') ? params.thang : new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
  const board = params.kieu !== 'ds' && tab !== 'xong';   // bảng theo ca (mặc định); ?kieu=ds = danh sách cũ
  const cn = params.cn && !board ? Number(params.cn) : null;
  const todo = await rpc('app_cv_todo');   // a10b.10: đọc lỗi thì báo lỗi, không giả như "Không có ca nào"
  let done = null, doneErr = '';
  try { done = await rpc('app_cv_done', { p_month: month }); } catch (e) { doneErr = e.message; }
  const lists = { cho: todo.filter((c) => c.state !== 'cho_duyet'), duyet: embed?.all ? todo : todo.filter((c) => c.state === 'cho_duyet'), xong: done || [] };
  const branches = [...new Map([...todo, ...(done || [])].map((c) => [c.branch_id, c.branch])).entries()];
  const inCn = (c) => !cn || c.branch_id === cn;
  // Thẻ chờ: đọc cả các cơ sở khác để nhận ra cặp đổi ca giữa hai cơ sở (lọc cơ sở vẫn thấy đủ cặp).
  const shown = lists[tab].filter((c) => tab !== 'xong' || inCn(c))
    .sort((a, b) => (tab === 'xong' ? (b.complaint ? 1 : 0) - (a.complaint ? 1 : 0) : 0));   // Đã duyệt: ca còn khiếu nại lên đầu
  if (xem) shown.length = 0;   // xem cả ngày: không cần chi tiết từng ca
  const details = await pool(shown, 6, (c) => rpc('app_cv_get', { p_id: c.id }));
  const allRows = shown.map((c, i) => ({ ...c, C: details[i] }));
  // Cặp đổi ca: A nghỉ ở ca X và là người hỗ trợ ở ca Y; B nghỉ ở ca Y và là người hỗ trợ ở ca X (cách nhau không quá 7 ngày).
  if (tab !== 'xong') {
    const ppl = (r, k) => (r.C && !r.C.error ? r.C.people.filter((p) => p.kind === k) : []);
    const has = (r, k, id) => ppl(r, k).some((p) => p.employee_id === id);
    const gap = (a, b) => Math.abs(new Date(a.date) - new Date(b.date)) / 864e5;
    const nm = (p) => `${p.code} – ${p.name}`;
    for (const x of allRows) {
      if (x.swap) continue; let best = null;
      for (const y of allRows) {
        if (y === x || y.swap || !(gap(x, y) <= 7)) continue;
        const a = ppl(x, 'nghi').find((p) => has(y, 'ho_tro', p.employee_id));
        const b = a && ppl(y, 'nghi').find((p) => p.employee_id !== a.employee_id && has(x, 'ho_tro', p.employee_id));
        if (a && b && (!best || gap(x, y) < best.d)) best = { y, a, b, d: gap(x, y) };
      }
      if (best) { x.swap = { [best.a.employee_id]: best.b.employee_id }; best.y.swap = { [best.b.employee_id]: best.a.employee_id };
        x.mate = best.y; best.y.tail = true; x.swapTitle = `${nm(best.a)} ↔ ${nm(best.b)}`; }
    }
  }
  const rows = [];
  for (const r of allRows) { if (r.tail) continue; if (inCn(r) || (r.mate && inCn(r.mate))) { rows.push(r); if (r.mate) rows.push(r.mate); } }
  const anyC = rows.find((r) => r.C && !r.C.error)?.C;
  const roleOk = !anyC && ['chu', 'ql_tong'].includes(state.me?.role);   // 30/11: hết ca chờ thì lấy theo vai (máy chủ vẫn kiểm khi lưu)
  const canClassify = anyC ? !!anyC.can_classify : roleOk, isOwner = anyC ? !!anyC.is_owner : roleOk;
  const redo = new Map();   // ca đã duyệt đang mở thẻ sửa lại: mã ca → dòng { ..., C, done: true }
  const nav = (p) => go('/quan-ly/duyet-buoi?' + new URLSearchParams(Object.entries({ tab, cn: cn || '', thang: tab === 'xong' ? month : '', kieu: params.kieu === 'ds' ? 'ds' : '', ...p }).filter(([, v]) => v !== '' && v != null)).toString());
  const ticked = new Set(tab === 'duyet' ? rows.filter((r) => r.C && !r.C.error).map((r) => r.id) : []);
  const editing = new Set();

  // ---- một ca ----
  const caTitle = (r) => `${dmy(r.date)} · ${r.branch} · Ca ${r.shift}`;
  const editable = (r) => r.C && !r.C.error && r.C.open && (r.done ? isOwner : tab !== 'xong' ? canClassify : isOwner && editing.has(r.id));
  // Gợi ý: nghỉ ở đây nhưng làm ngoài lịch buổi khác cùng ngày; còn quán chưa chốt buổi này. Chỉ nhắc, không tự đổi.
  const gyHtml = (r, eid) => { const g = ng(r.date).goi_y.find((z) => z.report_id === r.id && z.employee_id === eid), k = `${r.id}:${eid}`;
    if (g && !anGy.has(k)) return html`<div class="x2p-gy2 x2p-gy"><div>💡 Cùng ngày có làm ngoài lịch ca ${g.shift} ở ${g.branch}. Có phải hai bạn đổi ca cho nhau? Đúng thì chọn Tự tìm người thay.</div><div class="toolbar"><button type="button" class="x2p-chip" data-gyt="${k}">Chọn Tự tìm người thay</button><button type="button" class="x2p-chip" data-gyx="${k}">Không phải</button></div></div>`;
    const ct = chuaChot(r.date, r.shift); return !g && ct.length ? html`<div class="x2p-gy2"><div>💡 ${ct.join(', ')} chưa chốt ca này. Nếu người này sang đó làm thì khi quán đó chốt, web tự nhận là đổi cơ sở.</div></div>` : ''; };
  const anGy = new Set();
  const chuaChot = (d, sh) => { const B = embed?.quan || [], L = rosterBy[d]; if (!L || !B.length) return []; return B.filter((b) => !L.some((x) => x.shift === sh && x.branch_id === b.id) && L.some((x) => x.branch_id === b.id)).map((b) => b.name); };
  // 23/12 (anh Tiến chốt "Chữ + nút điền sẵn"): người làm thay là người CHUYỂN QUÁN → web không cho x2 (máy chủ tự bỏ, luật 30/11).
  // Hiện ghi chú + nút "Thêm khoản cộng x2" (khoản cộng nhập tay, x2_khoan.js) — chỉ Chủ / Quản lý tổng (người phân loại / duyệt; máy chủ vẫn kiểm quyền).
  // x = dòng đã lưu (bản chỉ xem) → nút mang sẵn người / giờ; null = ô đang sửa → lockMv bật / tắt và điền người / giờ lúc bấm.
  const isMvId = (r, v) => !!v && (r.C?.moved || []).map(String).includes(String(v));
  const canK = (r) => !!(r.C?.can_classify || r.C?.is_owner);
  const mvkHtml = (r, a, x) => (!canK(r) ? '' : html`<div class="x2p-mvk" ${x ? '' : 'hidden'}><span>${x ? `${x.helper} chuyển quán` : 'Người này chuyển quán'} nên web không cho x2. Muốn trả thêm thì thêm khoản cộng.</span>
    <button type="button" class="x2p-chip" data-x2k data-rid="${r.id}" data-an="${a.name || ''}" data-e="${x ? x.helper_id : ''}" data-d="${x ? r.date : ''}" data-g="${x ? x.hours ?? '' : ''}">+ Thêm khoản cộng x2</button></div>`);
  const editor = (r) => {
    const hd = (id, tg) => (board && r._ctx ? r._ctx.head(id, tg) : '');   // bảng theo ca: dòng tên đứng ngay trên ô xử lý của người đó
    // tệp 186: ca đang lưu dở từng người (vẫn "Chưa phân loại" nhưng đã có dòng) → điền sẵn dòng đã lưu
    const C = r.C, part = C.state === 'chua_phan_loai' && C.rows.length > 0, valid = C.state === 'cho_duyet' || C.state === 'da_duyet' || C.state === 'lech' || part;   // 30/11: nhân sự đã đổi → điền sẵn lý do cũ của người vẫn còn trong ca
    const absents = C.people.filter((p) => p.kind === 'nghi'), helpers = C.people.filter((p) => p.kind === 'ho_tro'), workers = C.workers || [];
    const rowOf = (id) => (valid ? C.rows.find((x) => x.absent_id === id) : null);
    const extraOf = (hid) => (valid ? C.rows.find((x) => x.absent_id === null && x.helper_id === hid) : null);
    const moreOf = (id) => (valid ? C.rows.filter((x) => x.absent_id === id).slice(1) : []);   // người thay thứ hai trở đi
    const used = new Set(valid ? C.rows.filter((x) => x.absent_id !== null && x.helper_id).map((x) => String(x.helper_id)) : []);
    // tệp 232: người TRONG LỊCH đang được x2 mà không gắn người nghỉ nào (người làm hộ cũ của người đã đổi cơ sở) → vẽ ô để Lưu / Duyệt không làm mất dòng
    const giuX2 = valid ? C.rows.filter((x) => x.absent_id === null && x.helper_id && x.x2 && !helpers.some((h) => h.employee_id === x.helper_id) && !(C.moved || []).map(Number).includes(x.helper_id)).map((x) => workers.find((w) => w.employee_id === x.helper_id)).filter(Boolean) : [];
    // 27/11 (cách 2): ca có từ 2 người trở lên → mỗi người một nút Lưu riêng (chỉ ở thẻ Chờ phân loại)
    // 27/11 (anh Tiến): ca đúng 1 người nghỉ + 1 người hỗ trợ, chưa lưu gì → ghép sẵn người hỗ trợ làm người thay,
    // cả ca chỉ còn một khung, một nút Lưu ca này (không phải làm 2 lần cho người nghỉ và người được nhờ).
    const pair11 = absents.length === 1 && helpers.length === 1;
    const auto = pair11 && !rowOf(absents[0].employee_id) && !extraOf(helpers[0].employee_id) ? helpers[0] : null;
    const multi = tab === 'cho' && !r.done && absents.length + helpers.length > 1 && !pair11 && !r.swap;
    // 28/11: ca thuộc cặp đổi ca → người nghỉ được ghép sẵn với người đổi ca với mình (nếu chưa lưu gì)
    const autoOf = (aid) => { const hid = r.swap?.[aid]; return (hid != null && !rowOf(aid) && helpers.find((h) => h.employee_id === hid)) || auto; };
    const p1 = (saved) => (multi ? html`<div class="x2p-p1"><span class="pill ok x2p-saved" ${part && saved ? '' : 'hidden'}>Đã lưu</span><button type="button" class="btn sm secondary" data-p1>Lưu người này</button></div>` : '');
    const opts = (sel) => html`<option value="">— Không có người làm thay —</option>
      ${helpers.length ? html`<optgroup label="Người hỗ trợ phát sinh">${helpers.map((h) => html`<option value="${h.employee_id}" ${String(sel) === String(h.employee_id) ? 'selected' : ''}>${h.code} – ${h.name} (${hrs(h.hours)} giờ)</option>`)}</optgroup>` : ''}
      ${workers.length ? html`<optgroup label="Người trong lịch có làm">${workers.map((w) => html`<option value="${w.employee_id}" ${String(sel) === String(w.employee_id) ? 'selected' : ''}>${w.code} – ${w.name} (${hrs(w.hours)} giờ)</option>`)}</optgroup>` : ''}
      <option value="ngoai" ${sel === 'ngoai' ? 'selected' : ''}>Người ngoài quán…</option>`;
    const line = (hs, on, gio, x2, a, first) => html`${first ? html`<div class="x2p-q">Ai làm thay?</div>` : ''}<div class="cv-grid cv-hr"><span class="st-meta">${first ? 'Người làm thay' : 'và'}</span><select class="input sm cv-helper" aria-label="Người làm thay cho ${a.code}">${opts(hs)}</select>
            <input class="input sm cv-on" placeholder="Tên người ngoài quán" value="${on}" ${hs === 'ngoai' ? '' : 'hidden'} aria-label="Tên người ngoài quán">
            <label class="cv-hl" ${hs ? '' : 'hidden'}>Giờ <input class="input sm cv-h" type="number" min="0" max="24" step="0.25" value="${gio}"></label>
            <label class="cv-x2"><input type="checkbox" class="check cv-x" ${x2 ? 'checked' : ''}> x2</label>${first ? '' : html`<button type="button" class="btn sm secondary" data-delh aria-label="Bỏ người thay này">✕</button>`}
            ${mvkHtml(r, a, null)}</div>`;
    return html`${absents.map((a) => { const x = rowOf(a.employee_id) || {}; const au = autoOf(a.employee_id); const hs = x.helper_id || (x.outsider ? 'ngoai' : '') || (au ? au.employee_id : '');
        const f = ftOf(C, a.employee_id), ly0 = x.nh_chon ? 'nghi_han' : x.reason || ftLy(f) || '';   // tệp 366
        return html`${hd(a.employee_id, true)}<div class="cv-a" data-absent="${a.employee_id}" ${r.swap?.[a.employee_id] != null ? 'data-swap' : ''}>
          <div class="cv-grid"><strong>${a.code} – ${a.name}</strong> <span class="pill off">Nghỉ</span>
            <div class="x2p-rs" role="group" aria-label="Lý do nghỉ của ${a.code}">${[...CHIPS, ...(coNH(ly0) ? [NH] : [])].map(([k, l, h]) => html`<button type="button" class="x2p-chip ${k === 'bo_ca' ? 'bad' : k === 'nghi_han' ? 'nh' : ''}" data-rs="${k}">${l} <small>${h}</small></button>`)}${board ? html`<button type="button" class="x2p-chip" data-dcs="${r.id}:${a.employee_id}" data-d="${r.date}">⇄ Đổi cơ sở</button>` : ''}</div>
            <select class="input sm cv-reason" aria-label="Lý do nghỉ của ${a.code}"><option value="">— Chọn lý do —</option>${[...REASONS, ...(ly0 === 'doi_ca' ? [REASON_CU] : []), ...(coNH(ly0) ? [NH_OPT] : [])].map(([k, l]) => html`<option value="${k}" ${ly0 === k ? 'selected' : ''}>${l}</option>`)}</select></div>
          ${gyHtml(r, a.employee_id)}${ftHtml(f)}
          <div class="st-meta x2p-tru" data-gio="${C.gio_lich?.[a.employee_id] ?? ''}" hidden></div>
          ${line(hs, x.outsider ? x.helper_name || x.helper || '' : '', x.hours ?? (au ? au.hours : '') ?? '', x.x2, a, true)}
          ${moreOf(a.employee_id).map((y) => line(y.helper_id || 'ngoai', y.outsider ? y.helper_name || y.helper || '' : '', y.hours ?? '', y.x2, a, false))}
          <div><button type="button" class="x2p-lk" data-addh>+ Thêm người thay</button></div>${p1(!!x.reason)}</div>`; })}
      ${helpers.filter((h) => !used.has(String(h.employee_id))).map((h) => { const x = extraOf(h.employee_id) || {};
        return html`${hd(h.employee_id, true)}<div class="cv-e" data-helper="${h.employee_id}"><div class="cv-grid"><strong>${h.code} – ${h.name}</strong> <span class="pill warn">Hỗ trợ</span> · ${hrs(h.hours)} giờ
          <label class="cv-x2"><input type="checkbox" class="check cv-x" ${x.x2 ? 'checked' : ''}> x2</label></div>
          <div class="x2p-rs x2p-den" role="group" aria-label="${h.code} đến làm vì"><button type="button" class="x2p-chip on" data-den>QL gọi làm thêm</button>${absents.map((a) => html`<button type="button" class="x2p-chip" data-lt="${a.employee_id}" data-h="${h.employee_id}">Làm thay ${a.name}</button>`)}${board ? html`<button type="button" class="x2p-chip" data-st="${r.id}:${h.employee_id}" data-d="${r.date}">Bỏ khỏi ca…</button>` : ''}</div>
          <div class="st-meta x2p-dent">Không làm thay ai → tính là Làm hộ do quản lý yêu cầu (không ai bị trừ). Chọn người này làm người thay ở trên thì dòng này tự bỏ.</div>${p1(!!x.reason)}</div>`; })}
      ${giuX2.filter((h) => !used.has(String(h.employee_id))).map((h) => html`<div class="cv-e" data-helper="${h.employee_id}" data-lich><div class="st-meta"><b>${h.code} – ${h.name}</b> · ${hrs(h.hours)} giờ, trong lịch, đang được x2 làm hộ do quản lý yêu cầu. Bỏ tích thì không còn x2.</div>
          <label class="cv-x2"><input type="checkbox" class="check cv-x" checked> x2</label></div>`)}
      ${helpers.filter((h) => used.has(String(h.employee_id))).map((h) => hd(h.employee_id, false))}${board && r._ctx ? r._ctx.post : ''}
      ${absents.length > 1 ? html`<div class="st-meta">Ca có ${absents.length} người nghỉ — chọn tay người làm thay cho từng người.</div>` : ''}`;
  };
  // tệp 366: lý do ở ca đã duyệt — Nghỉ hẳn Chủ đã chọn tiền; Bỏ ca của ca FULL TIME mà phạt nằm ở phần kia
  const lyXem = (C, x) => { if (x.nh_chon) return `Nghỉ hẳn — Chủ đã chọn ${NHC[x.nh_chon] || x.nh_chon}`;
    if (x.reason !== 'bo_ca' || C.rows.filter((y) => y.absent_id === x.absent_id).some((y) => Number(y.fine) > 0)) return x.reason_label;
    const p = ftPhat(ftOf(C, x.absent_id)); return p ? `Bỏ ca — phạt 200.000đ đã tính ở phần ${p.shift} của ca FULL TIME` : 'Bỏ ca — không phạt'; };
  // tệp 366: dòng "Ca FULL TIME" dưới tên người nghỉ — phần kia đang thế nào; hai phiếu ghi lệch thì đỏ (máy chủ chặn duyệt)
  const ftPhan = (p) => p.status !== 'hoan_thanh' ? 'phiếu đang chốt' : p.lam === true ? `có làm ${p.gio || ''}`.trim() : p.lam !== false ? 'không có trong phiếu'
    : !p.reason ? 'nghỉ, chưa chọn lý do' : `nghỉ — ${p.nh_chon ? `nghỉ hẳn, Chủ đã chọn ${NHC[p.nh_chon] || p.nh_chon}` : `${LY_NGAN[p.reason] || p.reason}${Number(p.fine) > 0 ? ', phạt 200.000đ' : Number(p.deduct_hours) > 0 ? `, trừ ${hrs(p.deduct_hours)} giờ` : p.reason === 'bo_ca' ? ', phạt tính ở phần này' : ', không trừ'}`}${p.duyet ? ' (đã duyệt)' : ''}`;
  const ftHtml = (f) => { if (!f) return ''; const theo = ftTheo(f), ph = ftPhat(f), tru = theo.reduce((t, p) => t + Number(p.reason === 'nho_ql' ? p.deduct_hours : p.gio_lich || 0), 0);
    return html`<div class="x2p-ft ${f.loi ? 'bad' : ''}" data-loi="${f.loi ? '1' : ''}" data-theo="${theo.map((p) => p.shift).join(' + ')}" data-phat="${ph ? ph.shift : ''}" data-tru="${theo.length ? tru : ''}">
      ${f.loi ? html`<b>⛔ ${f.loi}</b>` : html`<b>${f.ft}</b> · ${f.parts.map((p, i) => html`${i ? ' · ' : ''}phần ${p.shift}: ${ftPhan(p)}`)}${theo.length ? html`<div class="st-meta">Lý do chọn ở đây áp luôn cho phần ${theo.map((p) => p.shift).join(' + ')}; Bỏ ca chỉ phạt 200.000đ một lần cho cả ca.</div>` : ''}`}</div>`; };
  const readOnly = (r) => html`${r.C.rows.map((x) => html`<div>
      ${x.absent ? html`<strong>${x.absent}</strong> nghỉ · ${lyXem(r.C, x)}` : html`<strong>${x.helper}</strong> · ${x.reason_label}`}
      ${x.absent && x.helper ? html`<div>Người làm thay: <strong>${x.helper}</strong>${x.outsider ? ' (người ngoài quán)' : ''} · ${hrs(x.hours)} giờ</div>` : ''}
      <div>${x.helper ? html`Đãi ngộ: <strong>${x.x2 ? 'x2 lương' : 'lương thường'}</strong>` : ''}${Number(x.deduct_hours) > 0 ? html` · <span class="x2p-err">${x.absent} bị trừ ${hrs(x.deduct_hours)} giờ</span>` : ''}</div>
      ${x.absent && x.helper_id && isMvId(r, x.helper_id) ? mvkHtml(r, { employee_id: x.absent_id, name: x.absent }, x) : ''}
      ${x.complaint_absent ? html`<div class="st-meta">Khiếu nại của người nghỉ: ${x.complaint_absent}</div>` : ''}
      ${x.complaint_helper ? html`<div class="st-meta">Khiếu nại của người làm thay: ${x.complaint_helper}</div>` : ''}
      ${x.resolved_at ? html`<div class="st-meta">Đã xem khiếu nại · ${x.resolved_by_name || ''} ${dt(x.resolved_at)}</div>` : ''}</div>`)}
    ${!r.C.rows.length ? html`<div class="st-meta">${r.absent ? `Nghỉ: ${r.absent}` : ''}${r.absent && r.helper ? ' · ' : ''}${r.helper ? `Hỗ trợ: ${r.helper}` : ''}</div>` : ''}`;
  // Bảng theo ca: nhóm các ca theo buổi (ngày + ca). Cặp đổi ca chỉ đi chung một nút khi hai ca nằm cùng buổi đang xem.
  const gkey = (r) => `${r.date}|${r.shift}`;
  const gorder = [...new Set(allRows.map(gkey))];
  const mateOf = (r) => r.mate || rows.find((q) => q.mate === r) || null;
  const together = (r) => !!r.swap && (!board || (!!mateOf(r) && gkey(mateOf(r)) === gkey(r)));
  let gcur = gorder.includes(params.ca) ? params.ca : '';
  const ngayBy = {};   // ngày → app_cv_ngay (giờ đỏ, chuyển quán, gợi ý…); máy chủ chưa có hàm thì rỗng
  const NG0 = { gio: [], moved: [], goi_y: [], ba_ca: [], lich_doi: [] };
  const ng = (d) => ngayBy[d] || NG0;
  const loiOf = (rid, date) => ng(date).gio.filter((g) => g.report_id === rid);
  const mvOf = (rid, eid, date) => ng(date).moved.find((m) => m.report_id === rid && m.employee_id === eid);
  const tenQuan = new Map();   // tên mọi quán theo app_cv_ngay (tệp 253): quán chưa có ca chờ / ca đã duyệt trong tháng vẫn có tên
  const rosterBy = {};   // ngày → dòng app_lich_thuc_te (null = không đọc được)
  const dongBy = {};   // ngày → { mã ca: các dòng ĐÃ DUYỆT } (app_cv_get) — để ghi rõ ai nhận ca của ai
  const buoiBy = {};   // ngày → app_cv_buoi (tệp 229: định biên, nhãn); máy chủ chưa có hàm / không có quyền thì rỗng
  const dlBy = {}, gyBy = {};   // tệp 231: ngày → các lần đổi lịch (app_cv_doi_lich_ngay); tháng → gợi ý dây chuyền ba người (app_cv_goi_y_doi_lich). Máy chủ chưa có hàm thì rỗng.
  const tmBy = {};   // tệp 233: ngày → ca trả tiền mặt (app_tm_ngay); máy chủ chưa có hàm thì rỗng
  const ftlBy = {};   // tệp 368: ngày → app_ft_lech (ca FULL TIME còn lệch: tô đỏ dưới tên); máy chủ chưa có hàm thì rỗng
  const loadFtl = (d) => rpc('app_ft_lech', { p_from: d, p_to: d }).then((x) => { ftlBy[d] = Array.isArray(x) ? x : []; }).catch(() => { ftlBy[d] = []; });
  const ftlOf = (rid, eid, d) => (rid ? ftLechCua(ftlBy[d], rid, eid) : null);
  const loadTm = (d) => rpc('app_tm_ngay', { p_date: d }).then((x) => { tmBy[d] = x || []; }).catch(() => { tmBy[d] = []; });
  const tmOf = (rid, eid, d) => (tmBy[d] || []).find((n) => n.report_id === rid && n.employee_id === eid) || null;
  const loadDl = async (d) => { if (d && isOwner && !(d in tmBy)) { tmBy[d] = []; await Promise.all([loadTm(d), loadDl0(d), loadFtl(d)]); return; } await loadDl0(d); };
  const loadDl0 = async (d) => { if (!d || !isOwner || d in dlBy) return; dlBy[d] = []; const m = d.slice(0, 7);
    await Promise.all([rpc('app_cv_doi_lich_ngay', { p_date: d }).then((x) => { dlBy[d] = x || []; }).catch(() => {}), m in gyBy ? null : rpc('app_cv_goi_y_doi_lich', { p_month: m }).then((x) => { gyBy[m] = x || []; }).catch(() => { gyBy[m] = []; })]); };
  const loadRoster = async (d) => { await loadDl(d); if (d && !(d in rosterBy)) [rosterBy[d], ngayBy[d], buoiBy[d]] = await Promise.all([rpc('app_lich_thuc_te', { p_from: d, p_to: d, p_branch: null }).catch(() => null), rpc('app_cv_ngay', { p_date: d }).catch(() => NG0), isOwner ? rpc('app_cv_buoi', { p_date: d }).catch(() => null) : null]).then(async (kq) => { for (const q of kq[1]?.quan || []) tenQuan.set(q.id, q.name); const ids = [...new Set((kq[0] || []).filter((x) => x.reason && !todo.some((t) => t.id === x.report_id)).map((x) => x.report_id))]; const C = await pool(ids, 6, (id) => rpc('app_cv_get', { p_id: id })); dongBy[d] = Object.fromEntries(ids.map((id, k) => [id, C[k] && !C[k].error && C[k].state === 'da_duyet' ? C[k].rows : []])); return kq; }); };
  // Câu ghi thêm ở dòng tên của ca đã duyệt. Không có dòng nào thì trả null (dùng câu cũ).
  const LY_NGAN = { tu_tim: 'tự tìm người thay', nho_ql: 'nhờ QL tìm', ma_chay: 'QL cho nghỉ', bo_ca: 'bỏ ca', doi_ca: 'đổi ca', nghi_han: 'nghỉ hẳn' }, tenKo = (t) => String(t || '').split(' – ').slice(1).join(' – ') || String(t || '');
  // 23/12 (anh Tiến chọn Duyệt theo buổi): chỗ giữ nhãn khoản cộng x2 ở dòng người chuyển quán vào quán này (x2kNhan điền sau khi đọc khoản của tháng)
  const x2kCho = (p, bid, d, sh) => { if (!(canClassify || isOwner) || !p.rid || !d) return ''; const x = ((dongBy[d] || {})[p.rid] || []).find((y) => y.helper_id === p.id && y.absent_id);
    return html`<span class="x2p-x2kn" hidden data-x2kn data-e="${p.id}" data-d="${d}" data-lam="${x ? '1' : ''}" data-cs="${bname(bid)}" data-ca="${sh}" data-gio="${x ? x.hours ?? p.hours ?? '' : p.hours ?? ''}" data-thay="${x ? tenKo(x.absent) : ''}" data-ten="${p.label}"></span>`; };
  // 30/12 (anh Tiến: "ghi rõ nghỉ bị sao"): lý do nghỉ kèm hậu quả — "Bỏ ca — phạt 200.000đ", "Nhờ quản lý tìm người — trừ 5,75 giờ", "Tự tìm người thay — không trừ"
  // tệp 366: phạt = số phạt thật của người đó ở phiếu này (ca FULL TIME chỉ phạt một lần — phần không mang tiền ghi rõ); Nghỉ hẳn Chủ đã chọn thì ghi lựa chọn
  const lyHau = (ly, lab, tru, fine = null, nhc = null, phatKia = false) => nhc ? `Nghỉ hẳn — Chủ đã chọn ${NHC[nhc] || nhc}` : ly === 'nghi_han' ? 'Nghỉ hẳn — đã cho Ngừng làm · tiền ca này Chủ chọn ở Đối soát lương HRM'
    : `${String(lab || LY_NGAN[ly] || ly || '').replace(/\s*\(.*\)\s*$/, '').trim()} — ${ly === 'bo_ca' ? (fine != null && !Number(fine) ? (phatKia ? 'phạt 200.000đ tính một lần ở phần kia của ca FULL TIME' : 'không phạt') : 'phạt 200.000đ') : tru ? `trừ ${hrs(tru)} giờ` : 'không trừ'}`;
  const nhanCa = (rid, eid, d, nghi) => { const R = (dongBy[d] || {})[rid] || [];
    if (nghi) { const L = R.filter((x) => x.absent_id === eid); if (!L.length) return null; const hs = L.filter((x) => x.helper), tru = L.reduce((t, x) => t + Number(x.deduct_hours || 0), 0), fi = L.reduce((t, x) => t + Number(x.fine || 0), 0);
      const kia = L[0].reason === 'bo_ca' && !fi && Object.entries(dongBy[d] || {}).some(([k, rs]) => Number(k) !== rid && (rs || []).some((y) => y.absent_id === eid && y.reason === 'bo_ca' && Number(y.fine) > 0));
      return ` · ${lyHau(L[0].reason, L[0].reason_label, tru, fi, L[0].nh_chon, kia)}${hs.length ? ` · ${hs.map((x) => `${x.outsider ? x.helper : tenKo(x.helper)} nhận ca${x.x2 ? ', x2' : ''}`).join('; ')}` : ''}`; }
    const x = R.find((y) => y.helper_id === eid && y.absent_id); if (x) return `${x.x2 ? 'x2 · ' : ''}nhận ca từ ${tenKo(x.absent)} (${LY_NGAN[x.reason] || x.reason_label})`;
    const z = R.find((y) => y.helper_id === eid && !y.absent_id), cu = z ? thayCu(rid, eid) : null; return z ? `${z.x2 ? 'x2 · ' : ''}${cu ? `làm hộ · trước nhận ca từ ${cu.a_name}` : 'làm hộ do quản lý yêu cầu'}` : null; };
  // tệp 232: người này từng nhận ca của người đã đổi sang quán khác (lần đổi sau cùng)
  const thayCu = (rid, eid) => Object.values(dlBy).flat().filter((x) => x.a_from_report === rid && (x.thay_cu || []).map(Number).includes(eid)).sort((a, b) => b.id - a.id)[0] || null;
  const dbOf = (rid, d) => tinhDB((buoiBy[d]?.db || []).find((x) => x.report_id === rid));
  // 30/12 (anh Tiến: "nút duyệt ca này là bao gồm"): bấm Duyệt ca là xác nhận luôn ca thiếu / thừa người so với định biên — ô định biên của ca đã duyệt xám đi, ghi "đã xác nhận khi duyệt"
  const dbBox = (d, xn) => (d ? html`<div class="dbx ${d.st} ${xn && d.st !== 'du' ? 'xn' : ''}"><div><b>${d.have} / ${d.need} người</b> · ${dbTxt(d)}</div>${d.segs.length ? html`<div>${segTxt(d)}</div>` : ''}${xn && d.st !== 'du' ? html`<div class="dbxn">✓ Đã xác nhận khi duyệt ca</div>` : ''}</div>` : '');
  const nhanOf = (rid, eid, d) => (buoiBy[d]?.nhan || []).find((x) => x.report_id === rid && x.employee_id === eid);
  const cuoiOf = (n) => n.lan[n.lan.length - 1];
  const nhanBtn0 = (n) => (n ? html`<button type="button" class="x2p-nhan ${n.k === 'ngoai' ? 't' : ''}" data-nhan>${n.k === 'ngoai' ? 'NGOÀI LỊCH' : `${cuoiOf(n)?.vai ? cuoiOf(n).vai + ' ' : ''}${n.k}`}</button>` : '');
  const nhanCt0 = (n) => (!n ? '' : n.k === 'ngoai' ? html`<div class="x2p-nct t" hidden><div><b>Không có trong lịch tuần</b>, ghi từ phiếu chốt ca: ${n.to}.</div>${n.note ? html`<div>Ghi chú: ${n.note}</div>` : ''}<div class="st-meta">${n.by || ''}${n.at ? ` · ${dt(n.at)}` : ''}</div></div>`
    : html`<div class="x2p-nct" hidden><div><b>Lúc chốt ca:</b> ${n.from}</div><div><b>Hiện tại:</b> ${n.to}</div>${n.lan.length ? n.lan.map((l) => html`<div class="st-meta">${l.by || ''} · ${dt(l.at)}: ${l.from} → ${l.to}${l.why ? ` · lý do: ${l.why}` : ''}</div>`) : html`<div class="st-meta">Không thấy lần sửa trong nhật ký của ca.</div>`}</div>`);
  // tệp 231: người vừa được đổi lịch giữa hai cơ sở → nhãn tím "<vai> SỬA LỊCH" (thay nhãn NGOÀI LỊCH / THÊM / BỎ), bấm thấy trước → sau
  const dlOf = (rid, eid) => { for (const x of Object.values(dlBy).flat().sort((a, b) => b.id - a.id)) { if (rid !== x.a_from_report && rid !== x.c_from_report) continue;
    if (x.a_emp === eid) return { ...x, tu: x.branch_a, ve: x.branch_c }; if (x.c_emp && x.c_emp === eid) return { ...x, tu: x.branch_c, ve: x.branch_a }; } return null; };
  const nhanBtn = (n) => { if (!n) return ''; const dl = dlOf(n.report_id, n.employee_id); return dl ? html`<button type="button" class="x2p-nhan" data-nhan>${dl.vai} SỬA LỊCH</button>` : nhanBtn0(n); };
  const nhanCt = (n) => { if (!n) return ''; const dl = dlOf(n.report_id, n.employee_id); return dl ? html`<div class="x2p-nct" hidden><div><b>Trước:</b> có lịch ở ${dl.tu}</div><div><b>Sau:</b> lịch đổi về ${dl.ve}</div><div class="st-meta">${dl.by || ''}${dl.at ? ` · ${dt(dl.at)}` : ''}${dl.reason ? ` · lý do: ${dl.reason}` : ''}</div></div>` : nhanCt0(n); };
  const dlVe = (n) => { const dl = dlOf(n.report_id, n.employee_id); return dl ? html`<span class="st-meta">Lịch đã đổi về ${dl.ve}</span>` : ''; };
  // Gợi ý dây chuyền ba người ở cột của người nghỉ: chỉ mở khung điền sẵn, không tự đổi
  const dlGy = (rid, date) => { if (!rid || !date) return ''; const tn = (z) => `${z.code} – ${z.name}`;
    return (gyBy[date.slice(0, 7)] || []).filter((g) => g.report_a === rid && g.date === date && g.b?.length && !anGy.has(`dl:${rid}:${g.a.id}`)).map((g) => { const toi = (rosterBy[date] || []).find((x) => x.report_id === g.report_c)?.branch_id;
      return html`<div class="x2p-gy2"><div>💡 ${tn(g.a)} nghỉ; ${tn(g.c)} có lịch ở ${g.branch_c} nhưng làm ở đây; ${g.b.map(tn).join(', ')} làm ngoài lịch ở ${g.branch_c}. Có phải ${g.a.name} đổi lịch về ${g.branch_c} với ${g.c.name} và nhờ ${g.b[0].name} làm thay?</div>
        ${canClassify && isOwner && toi ? html`<div class="toolbar"><button type="button" class="x2p-chip" data-dlgy="${rid}:${g.a.id}" data-d="${date}" data-toi="${toi}" data-voi="${g.c.id}" data-h="${g.b[0].id}">Đúng, mở khung điền sẵn</button><button type="button" class="x2p-chip" data-gyx="dl:${rid}:${g.a.id}">Không phải</button></div>` : ''}</div>`; }); };
  const SH = ['Sáng', 'Chiều', 'Tối'];
  const doneKeys = () => (isOwner ? [...new Set((done || []).map(gkey))] : []);   // buổi có ca đã duyệt trong tháng
  const gcmp = (a, b) => { const [d1, s1] = a.split('|'), [d2, s2] = b.split('|'); return d1 < d2 ? -1 : d1 > d2 ? 1 : SH.indexOf(s1) - SH.indexOf(s2); };
  const free = (k) => isOwner && /^\d{4}-\d{2}-\d{2}\|./.test(k);   // Chủ / Quản lý tổng xem được buổi không còn ca chờ
  const gkeys = () => gorder.filter((k) => rows.some((r) => gkey(r) === k && (!cs || r.branch_id === cs)));
  const M0 = { di: () => {}, dangDo: () => false, ct: false };   // mount điền vào (vẽ lại bảng, có đang chọn dở không)
  const ngay = taoNgay({ cs, owner: isOwner, nay: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10), cur: () => gcur, thang: embed?.thang, thangXong: done ? month : '', docThang: (m) => rpc('app_cv_thang', { p_month: m }), di: (k) => M0.di(k), dangDo: () => M0.dangDo(),
    nguon: () => { const d = gcur.split('|')[0]; return { cho: rows, xong: done, ngay: Array.isArray(rosterBy[d]) && ngayBy[d] ? { date: d, ros: rosterBy[d], gio: ngayBy[d].gio } : null }; } });
  if (!board) await Promise.all([...new Set(rows.map((r) => r.date))].map(async (d) => { ngayBy[d] = await rpc('app_cv_ngay', { p_date: d }).catch(() => NG0); }));
  if (xem) { gcur = `${xem}|Sáng`; await loadRoster(xem); }
  else if (board) { if (free(params.ca || '')) gcur = params.ca; if (!gkeys().includes(gcur) && !(params.ca && gcur === params.ca)) gcur = gkeys()[0] || doneKeys().sort(gcmp).pop() || ''; await loadRoster(gcur.split('|')[0]); }
  const caHtml = (r) => {
    if (!r.C || r.C.error) return html`<div class="cv-row x2p-ca" data-id="${r.id}"><span></span><div class="x2p-body"><div class="x2p-t">${caTitle(r)}</div><div class="x2p-err">Không đọc được ca: ${r.C?.error || ''}</div></div></div>`;
    const C = r.C, ed = editable(r), dos = loiOf(r.id, r.date), ftl = (C.ft || []).filter((f) => f.loi), cam = dos.length + ftl.length;   // tệp 366: ca FULL TIME hai phiếu lệch
    const chan = cam ? html`${dos.length ? html`<div class="x2p-chan">Còn ${dos.length} người sai giờ — sửa giờ xong mới duyệt được.</div>` : ''}${ftl.length ? html`<div class="x2p-chan ft">Ca FULL TIME hai phiếu ghi lệch — sửa nhân sự một trong hai phiếu xong mới duyệt được.</div>` : ''}` : '';
    const pill = r.done ? html`<span class="pill warn">Đã duyệt — đang sửa lại</span>` : tab === 'xong' ? html`<span class="pill ok">${String(C.ok_note || '').startsWith('Đổi ca') ? 'Đổi ca — không cần duyệt' : 'Đã duyệt'}</span>${r.complaint ? html` <span class="pill off">Có khiếu nại</span>` : ''}`
      : C.state === 'lech' ? html`<span class="pill warn">Nhân sự đã đổi — phân loại lại</span>` : C.state === 'cho_duyet' ? html`<span class="pill warn">Chờ duyệt</span>` : html`<span class="pill warn">Chưa phân loại</span>`;
    const pick = tab !== 'xong' && ed && !board && !r.done ? html`<input type="checkbox" class="check x2p-pick" ${ticked.has(r.id) ? 'checked' : ''} aria-label="Chọn ca ${caTitle(r)}">` : html`<span></span>`;
    const inl = board && ed && !!r._ctx;   // sửa ngay tại dòng tên trong bảng theo ca
    return html`<div class="cv-row x2p-ca ${tab === 'xong' ? 'ok' : ''} ${inl ? 'x2p-in' : ''} ${r.done ? 'x2p-redo' : ''}" data-id="${r.id}">${pick}<div class="x2p-body">
      ${inl ? r._ctx.pre : html`<div class="x2p-t"><a href="#/ca/doi-soat?id=${r.id}">${caTitle(r)}</a> ${pill}</div>`}
      ${ed ? editor(r) : readOnly(r)}
      ${C.set_at ? html`<div class="st-meta">Phân loại: ${C.set_by || ''} ${dt(C.set_at)}${C.ok_at ? html` · Duyệt: ${C.ok_by || ''} ${dt(C.ok_at)}` : ''}</div>` : ''}
      ${!C.open ? html`<div class="st-meta">Tháng đã chốt — chỉ xem.</div>` : ''}
      ${tab === 'xong' && isOwner && C.open && editing.has(r.id) && ftl.length ? chan : ''}
      ${tab === 'xong' && isOwner && C.open ? (editing.has(r.id)
        ? html`<div class="x2p-foot"><button type="button" class="btn sm secondary" data-undo="${r.id}">Huỷ</button><button type="button" class="btn sm" data-reok="${r.id}" ${ftl.length ? 'disabled' : ''}>Duyệt lại</button></div>`
        : html`<div class="x2p-foot"><button type="button" class="btn sm secondary" data-edit="${r.id}">Sửa</button></div>`) : ''}
      ${ed && (r.done || (tab === 'duyet' && isOwner)) ? chan : ''}
      ${r.done && ed ? html`<div class="x2p-foot"><button type="button" class="btn sm secondary" data-undo="${r.id}">Huỷ</button><button type="button" class="btn sm" data-reok="${r.id}" ${cam ? 'disabled' : ''}>Duyệt lại</button></div>` : ''}
      ${tab !== 'xong' && ed && !r.done && !together(r) ? html`<div class="x2p-foot"><button type="button" class="btn sm" data-one="${tab === 'duyet' && isOwner ? 'ok' : 'save'}" ${cam && tab === 'duyet' && isOwner ? 'disabled' : ''}>${tab === 'duyet' && isOwner ? 'Duyệt ca này' : 'Lưu ca này'}</button></div>` : ''}
      <div class="x2p-err" hidden></div></div></div>`;
  };

  const counts = { cho: lists.cho.length, duyet: lists.duyet.length, xong: done ? done.length : '–' };
  const bulk = tab === 'cho' && canClassify && rows.length && !board ? html`<div class="x2p-bulk"><strong>Áp cho các ca đã tích:</strong>
      <select class="input sm" id="x2p-reason" aria-label="Lý do áp hàng loạt"><option value="">— Chọn lý do —</option>${REASONS.map(([k, l]) => html`<option value="${k}">${l}</option>`)}</select>
      <label class="cv-x2"><input type="checkbox" class="check" id="x2p-x"> x2</label>
      <button type="button" class="btn sm secondary" id="x2p-apply">Áp cho ca đã tích</button>
      <span class="st-meta">Chỉ điền sẵn, chưa lưu. Ca 1 người nghỉ + 1 người hỗ trợ tự ghép người làm thay.</span></div>` : '';
  const monthBar = tab === 'xong' ? html`<div class="x2p-bulk"><label class="field" style="margin:0"><span>Tháng</span><input class="input sm" type="month" id="x2p-m" value="${month}"></label>
      <span class="st-meta">Ca còn khiếu nại chưa xem hiện lên đầu.${isOwner ? ' Bấm Sửa để sửa rồi Duyệt lại.' : ' Chỉ Chủ / Quản lý tổng sửa / duyệt lại được.'}</span></div>` : '';
  const foot = tab === 'xong' || !rows.length || board ? '' : html`<div class="x2p-foot"><span class="st-meta" id="x2p-count"></span>
      ${tab === 'cho' && canClassify ? html`<button type="button" class="btn" id="x2p-save">Lưu phân loại các ca đã tích</button>` : ''}
      ${tab === 'duyet' && canClassify && !isOwner ? html`<button type="button" class="btn" id="x2p-save">Lưu các ca đã tích</button>` : ''}
      ${tab === 'duyet' && isOwner ? html`<button type="button" class="btn" id="x2p-ok">Duyệt các ca đã tích</button>` : ''}</div>`;
  const pairHtml = (r) => { const kind = tab === 'duyet' && isOwner ? 'ok' : 'save';
    return html`<div class="x2p-pair"><div class="x2p-pt"><span>Đổi ca: ${r.swapTitle}</span><span class="st-meta">Hai ca này là một lần đổi ca — ${kind === 'ok' ? 'duyệt' : 'lưu'} một lần cho cả hai.</span></div>
      ${caHtml(r)}${caHtml(r.mate)}
      ${editable(r) || editable(r.mate) ? html`<div class="x2p-foot"><button type="button" class="btn sm" data-pairgo="${kind}">${kind === 'ok' ? 'Duyệt cả 2 ca' : 'Lưu cả 2 ca'}</button></div>` : ''}</div>`; };
  const bname = (id) => (branches.find(([b]) => b === id) || [])[1] || tenQuan.get(id) || `Cơ sở ${id}`;
  const boardHtml = () => {
    const keys = gkeys(); if (!keys.includes(gcur) && !free(gcur)) gcur = keys[0] || '';
    const [date, shift] = gcur.split('|'), rs = rows.filter((r) => gkey(r) === gcur), i = keys.indexOf(gcur);
    const { cols, bars, colHtml } = viewOf(date, shift, rs);
    const kind = tab === 'duyet' && isOwner ? 'ok' : 'save';
    return html`${ngay.html()}<div class="x2p-gnav">${i < 0 ? html`<span class="st-meta x2p-kc">Buổi này không có ca chờ.</span>` : ''}
        <details class="x2p-ct" ${M0.ct ? 'open' : ''}><summary>Chú thích màu và quy định</summary><div class="st-meta"><span class="x2p-pp c-lam" style="display:inline">xanh</span> đi làm · <span class="x2p-pp c-x2" style="display:inline">xanh đậm</span> được x2 · <span class="x2p-pp c-nghi" style="display:inline">đỏ</span> nghỉ · <span class="x2p-pp c-mv" style="display:inline">xanh lam</span> đổi cơ sở · <span class="x2p-pp c-xl" style="display:inline">vàng</span> cần xử lý · ✓ có làm · ✗ có lịch nhưng nghỉ · + làm ngoài lịch · viền vàng: nghỉ ở cơ sở này nhưng làm ở cơ sở khác cùng ca${isOwner ? ' · viền tím: Chủ / QLT / QL thêm, sửa, bỏ sau chốt ca · viền xanh ngọc: ngoài lịch, ghi từ phiếu · bấm nhãn để xem' : ''}</div>
          <div class="st-meta">Người đổi cơ sở cùng buổi không phải duyệt. Nhờ quản lý tìm người thì người nghỉ bị trừ cả ca theo lịch. Còn giờ sai thì chưa duyệt được, xem ở <a href="#/quan-ly/gio-can-sua">Giờ cần sửa</a>.</div></details></div>
      ${rosterBy[date] === null ? html`<div class="alert warn">Chưa đọc được lịch đầy đủ của các cơ sở — chỉ hiện các ca đang chờ.</div>` : ''}
      <div class="x2p-board">${cols.map(colHtml)}</div>
      ${bars.map((r) => html`<div class="x2p-pair x2p-bar"><div class="x2p-pt"><span>Đổi ca: ${r.swapTitle}</span><span class="st-meta">Hai ca ${bname(r.branch_id)} và ${bname(r.mate.branch_id)} là một lần đổi ca — ${kind === 'ok' ? 'duyệt' : 'lưu'} một lần cho cả hai.</span></div>
        <div class="x2p-foot"><button type="button" class="btn sm" data-pairgo="${kind}" data-ids="${r.id} ${r.mate.id}">${kind === 'ok' ? 'Duyệt cả 2 ca' : 'Lưu cả 2 ca'}</button></div></div>`)}
      ${kind === 'ok' && !cs && rs.filter(editable).length > 1 ? html`<div class="x2p-buoi"><span class="st-meta" id="x2p-bn"></span><button type="button" class="btn" id="x2p-buoi">Duyệt cả buổi (${rs.filter(editable).length} ca)</button></div>` : ''}`;
  };
  const viewOf = (date, shift, rs) => {
    const ros = (rosterBy[date] || []).filter((x) => x.shift === shift);
    const bids = [...new Set([...ros.map((x) => x.branch_id), ...rs.map((r) => r.branch_id)])].filter((b) => !cs || b === cs).sort((a, b) => a - b);
    const peopleOf = (bid) => { const L = ros.filter((x) => x.branch_id === bid);
      if (L.length) return L.map((x) => ({ id: x.employee_id, label: `${x.code} – ${x.name}`, k: !x.worked ? 'x' : x.source === 'lich' ? 'v' : 'p', hours: x.hours, reason: x.reason, x2: x.x2, rid: x.report_id }));
      const r = rs.find((q) => q.branch_id === bid); if (!r?.C || r.C.error) return [];
      return [...(r.C.workers || []).map((w) => ({ id: w.employee_id, label: `${w.code} – ${w.name}`, k: 'v', hours: w.hours, rid: r.id })),
        ...r.C.people.map((p) => ({ id: p.employee_id, label: `${p.code} – ${p.name}`, k: p.kind === 'nghi' ? 'x' : 'p', hours: p.hours, rid: r.id }))]; };
    const cols = bids.map((bid) => ({ bid, name: bname(bid), P: peopleOf(bid).sort((a, b) => 'vxp'.indexOf(a.k) - 'vxp'.indexOf(b.k)), r: rs.filter((q) => q.branch_id === bid), d: [...redo.values()].filter((q) => gkey(q) === gcur && q.branch_id === bid) }));
    const at = (id, bid, ks) => cols.find((c) => c.bid !== bid && c.P.some((p) => p.id === id && ks.includes(p.k)));
    const other = (bid) => todo.find((c) => c.date === date && c.shift === shift && c.branch_id === bid && !rs.some((r) => r.id === c.id));
    // Xanh: có làm theo lịch (quản lý đã tích), hoặc ca đó đã duyệt xong nghỉ / làm thay. Đỏ: ca còn chờ phân loại / chờ Chủ duyệt.
    const pending = (bid) => rs.some((r) => r.branch_id === bid) || !!other(bid);
    const ppHtml = (p, bid, tg) => { const o = p.k === 'x' ? at(p.id, bid, ['v', 'p']) : p.k === 'p' ? at(p.id, bid, ['x']) : null;
      const nc = p.rid && !pending(bid) ? nhanCa(p.rid, p.id, date, p.k === 'x') : null;
      const green = p.k === 'v' || !pending(bid), why = nc != null ? (p.k === 'x' ? nc : ` · ${nc}`) : green && p.k !== 'v' && p.reason ? ` · ${p.reason}${p.x2 ? ' · x2' : ''}` : '';
      const mv = p.rid ? mvOf(p.rid, p.id, date) : null, loi = p.rid ? loiOf(p.rid, date).filter((g) => g.employee_id === p.id) : [], ba = p.k !== 'x' && ng(date).ba_ca.includes(p.id);
      const nh = p.rid ? nhanOf(p.rid, p.id, date) : null, ncl = nh ? (nh.k === 'ngoai' ? 'nl' : 'ql') : '';
      const fl = ftlOf(p.rid, p.id, date), fd = fl ? ftLechDong(fl) : null;   // tệp 368
      const doHtml = html`${nhanCt(nh)}${ba ? html`<span class="st-meta">⚠ làm 3 ca trong ngày</span>` : ''}${loi.map((g) => html`<span class="x2p-do">Giờ sai: ${g.text}</span>`)}${fd ? html`<span class="x2p-do x2p-ftl" data-ftl="${p.id}">Ca FULL TIME lệch: ${fd.tieuDe} — ${fd.chiTiet}</span>` : ''}`;
      const edBtn = canClassify && p.rid ? html`<button type="button" class="x2p-ed" data-st="${p.rid}:${p.id}" data-d="${date}">Sửa</button>` : '', nbtn = html`${nhanBtn(nh)}${p.rid && p.k !== 'x' ? nhanTien(tmOf(p.rid, p.id, date), date) : ''}`;
      const tc = nc && p.k !== 'x' && / trước nhận ca từ /.test(nc) ? thayCu(p.rid, p.id) : null;
      const hai = p.k !== 'x' && !mv ? (tc ? html`<div class="x2p-gy2" data-tc>💡 ${tc.a_name} đã chuyển sang ${tc.branch_c}. ${p.label.split(' – ').slice(1).join(' – ')} làm hộ người khác ở đây thì bấm Sửa để chọn lại.</div>` : haiQuan(p, bid, date, shift)) : '';
      if (mv) return html`<div class="x2p-pp ${p.k} g c-mv ${ncl}" data-emp="${p.id}" data-mv="${mv.dir}"><span class="x2p-ic">⇄</span><span>${p.label}</span>
        <span class="st-meta">${mv.dir === 'ra' ? `đổi cơ sở → sang ${mv.other}` : `đổi cơ sở ← từ ${mv.other} · ${hrs(p.hours)} giờ`}${why}</span>${nbtn}${edBtn}${mv.dir !== 'ra' ? x2kCho(p, bid, date, shift) : ''}${doHtml}</div>`;
      const cl = p.k === 'x' ? 'c-nghi' : p.k === 'p' && !green ? 'c-xl' : p.x2 ? 'c-x2' : 'c-lam';   // 30/11: màu theo người
      const bu = p.rid ? buOf.get(`${p.rid}:${p.id}`) : null;
      return html`<div class="x2p-pp ${p.k} ${green ? 'g' : 'r'} ${cl} ${o ? 'mv' : ''} ${ncl} ${bu ? 'bu' : ''}" data-emp="${p.id}" ${tg ? 'data-tg' : ''}>${bu ? html`<span class="x2p-bu" title="${`${bu.boi || ''} bấm lúc ${String(bu.luc || '').slice(0, 16)} · giờ HRM ${bu.in}–${bu.out}`}">Bù từ HRM</span>` : ''}<span class="x2p-ic">${p.k === 'v' ? '✓' : p.k === 'x' ? '✗' : '+'}</span><span>${p.label}</span>
        <span class="st-meta">${p.k === 'x' ? (o ? `nghỉ → đang làm ở ${o.name}` : 'nghỉ') : p.k === 'p' ? nc ? `${nc} · ${hrs(p.hours)} giờ` : `làm ngoài lịch · ${hrs(p.hours)} giờ${o ? ` ← có lịch ở ${o.name}` : ''}` : `${hrs(p.hours)} giờ`}${nc && p.k === 'p' ? '' : why}</span>${nbtn}${edBtn}${doHtml}</div>${hai}`; };
    // Gợi ý: ghi có làm ở HAI quán cùng buổi và trùng giờ → có phải đổi cơ sở sang quán mà người đó là người ngoài lịch?
    const haiQuan = (p, bid, d, sh) => { const me = ros.find((x) => x.report_id === p.rid && x.employee_id === p.id); if (!me || me.source !== 'lich' || anGy.has(`${p.rid}:${p.id}`)) return '';
      const q = ros.find((x) => x.employee_id === p.id && x.branch_id !== bid && x.worked && x.source === 'ho_tro' && x.time_in < me.time_out && me.time_in < x.time_out); if (!q) return '';
      const nut = canClassify && !(done || []).some((z) => z.id === p.rid || z.id === q.report_id);
      return html`<div class="x2p-gy2" data-hai><div>💡 Ghi có làm cả ở đây và ở ${bname(q.branch_id)} cùng buổi. Có phải đổi cơ sở sang ${bname(q.branch_id)}?</div>${nut ? html`<div class="toolbar"><button type="button" class="x2p-chip" data-dcs="${p.rid}:${p.id}" data-d="${d}" data-toi="${q.branch_id}">Đổi cơ sở sang ${bname(q.branch_id)}</button><button type="button" class="x2p-chip" data-st="${p.rid}:${p.id}" data-d="${d}">Không phải, sửa giờ</button></div>` : ''}</div>`; };
    // 30/12 (mẫu mới): người đi làm đúng lịch gộp một dòng xanh, mỗi tên vẫn có nút Sửa riêng (dòng có ghi chú / giờ sai thì vẫn đứng riêng)
    const dilam = (L, bid) => (L.length ? html`<div class="x2p-dilam"><span class="x2p-dlt">✓ Đi làm đúng lịch:</span>${L.map((p) => ppHtml(p, bid))}</div>` : '');
    // Ca sửa được: người có làm (✓) đứng trên, mỗi người nghỉ / làm ngoài lịch có dòng tên + ô xử lý ngay dưới.
    const ctxOf = (c, r) => { const ids = new Set(r.C.people.map((p) => p.employee_id));
      return { pre: dilam(c.P.filter((p) => p.k === 'v'), c.bid), post: c.P.filter((p) => p.k !== 'v' && !ids.has(p.id)).map((p) => ppHtml(p, c.bid)),
        head: (id, tg) => { let p = c.P.find((q) => q.id === id && q.k !== 'v');
          if (!p) { const q = r.C.people.find((z) => z.employee_id === id); p = q ? { id, label: `${q.code} – ${q.name}`, k: q.kind === 'nghi' ? 'x' : 'p', hours: q.hours, rid: r.id } : null; }
          return p ? ppHtml(p, c.bid, tg) : ''; } }; };
    const ridOf = (c) => (c.r[0] && c.r[0].id) || (c.P.find((p) => p.rid) || {}).rid || null;   // mã ca của cột (để thêm người)
    const canRedo = (c) => (isOwner && !xem && !c.r.length && !c.d.length && !other(c.bid) && c.P.some((p) => p.k !== 'v' && !(p.rid && mvOf(p.rid, p.id, date))) ? ridOf(c) : null);   // ca đã duyệt → nút Sửa lại
    const bars = rs.filter((r) => r.mate && rs.includes(r.mate) && !cs);
    const colHtml = (c) => html`<div class="x2p-col ${c.r.length || c.d.length || other(c.bid) ? 'x2p-cxl' : 'x2p-cok'}" data-col="${c.bid}"><h3><span class="x2p-cn">${c.name}</span>
          ${c.r.length ? html`<span class="pill warn">${NHAN[c.r[0].C?.state] || 'Cần xử lý'}</span>` : c.d.length ? html`<span class="pill warn">Đang sửa lại</span>` : other(c.bid) ? html`<span class="pill warn">${xem ? 'Cần xử lý' : other(c.bid).state === 'cho_duyet' ? 'Đang ở thẻ Chờ duyệt' : 'Đang ở thẻ Chờ phân loại'}</span>`
            : c.P.some((p) => p.rid && loiOf(p.rid, date).some((g) => g.employee_id === p.id)) ? html`<span class="pill off">Giờ sai</span>`
            : c.P.some((p) => ftlOf(p.rid, p.id, date)) ? html`<span class="pill off">FULL TIME lệch</span>`
            : html`<span class="pill ok">${!c.P.some((p) => p.k !== 'v') ? 'Đủ người theo lịch' : c.P.every((p) => p.k === 'v' || (p.rid && mvOf(p.rid, p.id, date))) ? 'Tự xong (đổi cơ sở)' : 'Đã xử lý xong'}</span>`}${canClassify && ridOf(c) ? html`<button type="button" class="x2p-ba" data-ba aria-haspopup="menu" aria-expanded="false" aria-label="Việc khác của ${c.name}">⋯</button>` : ''}</h3>
          ${canClassify && ridOf(c) ? html`<div class="x2p-menu" role="menu" hidden><button type="button" role="menuitem" data-stadd="${ridOf(c)}" data-d="${date}">+ Thêm người vào ca</button><a role="menuitem" href="#/ca/doi-soat?id=${ridOf(c)}">Mở trang đối soát ca ›</a></div>` : ''}
          ${dbBox(dbOf(ridOf(c), date), !pending(c.bid) && c.P.some((p) => p.k !== 'v'))}
          ${dlGy(ridOf(c), date)}
          ${ridOf(c) && ng(date).lich_doi.includes(ridOf(c)) ? html`<div class="st-meta x2p-ld">Lịch đã đổi so với phiếu của ca — kết quả giữ theo phiếu.</div>` : ''}
          ${[...c.r, ...c.d].some(editable) ? '' : c.P.length ? html`${dilam(c.P.filter((p) => p.k === 'v'), c.bid)}${c.P.filter((p) => p.k !== 'v').map((p) => ppHtml(p, c.bid))}` : html`<div class="st-meta">Chưa có danh sách nhân sự.</div>`}
          ${[...c.r, ...c.d].map((r) => { r._ctx = editable(r) ? ctxOf(c, r) : null; return caHtml(r); })}
          ${(buoiBy[date]?.nhan || []).filter((n) => n.k === 'BỎ' && n.report_id === ridOf(c)).map((n) => html`<div class="x2p-pp bo ql" data-bo="${n.employee_id}"><span class="x2p-ic">–</span><span>${n.code} – ${n.name}</span>${dlVe(n)}${nhanBtn(n)}${nhanCt(n)}</div>`)}
          ${canClassify && ridOf(c) ? html`<div class="x2p-colfoot">${canRedo(c) ? html`<button type="button" class="btn sm" data-redo="${canRedo(c)}">Sửa lại</button>` : ''}</div>` : ''}</div>`;
    return { cols, bars, colHtml };
  };
  // Xem cả ngày: ba bảng Sáng · Chiều · Tối, không có thẻ duyệt; ca chờ có nút Mở để duyệt
  const ngayHtml = () => html`<div class="x2p-buoi3">${rosterBy[xem] === null ? html`<div class="alert warn">Chưa đọc được lịch đầy đủ của các cơ sở.</div>` : ''}${SH.map((sh) => { const V = viewOf(xem, sh, []), cho = todo.some((t) => t.date === xem && t.shift === sh && (!cs || t.branch_id === cs));
    return html`<section class="card stack" data-buoi="${sh}" style="gap:8px"><div class="toolbar" style="justify-content:space-between"><h2 style="margin:0">Ca ${sh}</h2>${cho ? html`<button type="button" class="btn sm" data-mo="${xem}|${sh}">Mở để duyệt</button>` : ''}</div>${V.cols.length ? html`<div class="x2p-board">${V.cols.map(V.colHtml)}</div>` : html`<div class="st-meta">Chưa có ca nào chốt.</div>`}</section>`; })}</div>`;
  const body = () => html`${xem ? ngayHtml() : board && (rows.length || (isOwner && gcur)) ? boardHtml() : rows.length ? rows.filter((r) => !r.tail).map((r) => (r.mate ? pairHtml(r) : caHtml(r))) : html`<div class="card st-meta">${tab === 'xong' && doneErr ? `Chưa đọc được danh sách đã duyệt: ${doneErr}` : 'Không có ca nào.'}</div>`}`;

  return {
    title: 'Duyệt nghỉ & làm thay',
    html: html`${CV_CSS}${STYLE}${embed ? raw('<style>.x2p-ph,.x2p-top,.x2p-kieu{display:none!important}</style>') : ''}
      <div class="page-head x2p-ph"><div><h1>Duyệt nghỉ & làm thay</h1><div class="sub">Quản lý tổng phân loại lý do nghỉ và đãi ngộ người làm thay (x2 hay lương thường); Chủ hoặc Quản lý tổng duyệt. Nhờ quản lý tìm người thì người nghỉ bị trừ cả ca theo lịch. Người đổi cơ sở cùng buổi không phải duyệt.</div></div></div>
      <div class="stack" style="max-width:${board ? 1500 : 1000}px;gap:12px">
        <div class="toolbar x2p-top" style="gap:8px;flex-wrap:wrap;align-items:center">
          <div class="x2p-tabs" role="tablist">${TABS.map(([k, l]) => html`<button type="button" class="x2p-tab" role="tab" aria-selected="${k === tab}" data-tab="${k}">${l} <strong>${counts[k]}</strong></button>`)}</div>
          <select class="input sm" id="x2p-cn" aria-label="Cơ sở" style="width:auto" ${board ? 'hidden' : ''}><option value="">Tất cả cơ sở</option>${branches.map(([id, name]) => html`<option value="${id}" ${id === cn ? 'selected' : ''}>${name}</option>`)}</select>
        </div>
        ${bulk}${monthBar}
        <div class="x2p-list" id="x2p-list">${body()}</div>
        ${foot}
        ${tab !== 'xong' ? html`<div class="st-meta x2p-kieu" style="text-align:right"><button type="button" class="btn sm secondary" id="x2p-kieu">${board ? 'Xem dạng danh sách cũ' : 'Về bảng theo ca'}</button></div>` : ''}
      </div>`,
    mount(root) {
      x2kMoi();   // 23/12: đọc lại khoản cộng x2 mỗi lần mở trang
      const list = $('#x2p-list', root);
      const card = (id) => list.querySelector(`.x2p-ca[data-id="${id}"]`);
      const rowById = (id) => rows.find((r) => r.id === Number(id)) || redo.get(Number(id));
      const count = () => { const c = $('#x2p-count', root); if (c) c.textContent = `Đã tích ${ticked.size} ca`; };
      const redrawCa = (r) => { const el = card(r.id); if (el) { el.outerHTML = str(caHtml(r)); bindCa(card(r.id)); buoiSync(); } };
      // Người làm thay đổi → hiện ô tên / giờ, giờ tự điền theo người được chọn; dòng "hỗ trợ" của người đó tự ẩn.
      function bindCa(el) {
        if (!el) return;
        const r = rowById(el.dataset.id);
        el.querySelector('.x2p-pick')?.addEventListener('change', (e) => { if (e.target.checked) ticked.add(r.id); else ticked.delete(r.id); count(); });
        const bindH = (s) => { s.addEventListener('change', () => syncHelper(el, r, s)); lockMv(r, s); };
        $$('.cv-helper', el).forEach(bindH);
        // một người nghỉ, nhiều người thay: chép dòng người thay đầu thành dòng mới (trống)
        $$('[data-addh]', el).forEach((b) => b.addEventListener('click', () => { const box = b.closest('.cv-a'), ls = $$('.cv-hr', box), n = ls[0].cloneNode(true);
          n.querySelector('.st-meta').textContent = 'và'; n.querySelector('.cv-helper').value = ''; n.querySelector('.cv-on').value = ''; n.querySelector('.cv-on').hidden = true; n.querySelector('.cv-hl').hidden = true; n.querySelector('.cv-h').value = '';
          n.querySelector('.cv-x').checked = false; n.insertAdjacentHTML('beforeend', '<button type="button" class="btn sm secondary" data-delh aria-label="Bỏ người thay này">✕</button>');
          ls[ls.length - 1].after(n); bindH(n.querySelector('.cv-helper')); lockX(box); n.querySelector('.cv-helper').focus(); }));
        el.addEventListener('click', (e) => { const d = e.target.closest('[data-delh]'); if (!d) return; const box = d.closest('.cv-a'); d.closest('.cv-hr').remove(); hideUsed(el); box.dispatchEvent(new Event('change', { bubbles: true })); });
        el.addEventListener('change', () => { const x = el.querySelector('.x2p-err'); if (x && !x.hidden) mark(el, ''); buoiSync(); });   // sửa rồi thì bỏ dòng đỏ cũ
        el.querySelector('[data-edit]')?.addEventListener('click', () => { editing.add(r.id); redrawCa(r); });
        el.querySelector('[data-undo]')?.addEventListener('click', () => { if (r.done) { redo.delete(r.id); redrawCol(r.branch_id); return; } editing.delete(r.id); redrawCa(r); });
        el.querySelector('[data-reok]')?.addEventListener('click', () => approveOne(r));
        el.querySelector('[data-one]')?.addEventListener('click', (e) => oneCa(r, e.currentTarget));
        $$('[data-p1]', el).forEach((b) => b.addEventListener('click', () => onePerson(r, b)));
        $$('.x2p-pp[data-tg]', el).forEach((h) => h.addEventListener('click', (e) => { if (e.target.closest('[data-st], [data-nhan], [data-tm]')) return; h.nextElementSibling?.classList.toggle('x2p-fold'); }));   // bấm dòng tên: thu gọn / mở ô xử lý
        // Đổi ca thì không có x2 (máy chủ cũng bỏ) → khoá ô x2 của người đó
        // nút lý do: bấm là đặt giá trị cho ô lý do (ẩn) của người đó; nút đang chọn được tô màu
        $$('[data-rs]', el).forEach((b) => b.addEventListener('click', () => { const s = b.closest('.cv-a').querySelector('.cv-reason'); s.value = s.value === b.dataset.rs ? '' : b.dataset.rs; s.dispatchEvent(new Event('change', { bubbles: true })); }));
        // 30/12 (mẫu mới): người ngoài lịch › "Làm thay <người nghỉ>" = chọn người này ở ô Người làm thay của người nghỉ (ô trống đầu tiên, hết ô thì thêm dòng)
        $$('[data-lt]', el).forEach((b) => b.addEventListener('click', () => { const box = el.querySelector(`.cv-a[data-absent="${b.dataset.lt}"]`); if (!box) return;
          let s = $$('.cv-helper', box).find((x) => !x.value); if (!s) { box.querySelector('[data-addh]')?.click(); s = $$('.cv-helper', box).pop(); }
          s.value = b.dataset.h; s.dispatchEvent(new Event('change', { bubbles: true })); }));
        $$('.cv-a', el).forEach((box) => { const s = box.querySelector('.cv-reason');
          const paint = () => { $$('[data-rs]', box).forEach((c) => c.classList.toggle('on', c.dataset.rs === s.value)); };
          paint(); s.addEventListener('change', paint); });
        const lockX = (box) => { const v = box.querySelector('.cv-reason').value, dc = v === 'doi_ca', t = box.querySelector('.x2p-tru');
          $$('.cv-hr', box).forEach((h) => { const c = h.querySelector('.cv-x'); if (dc) c.checked = false; c.disabled = dc || isMv(r, h.querySelector('.cv-helper').value); });
          if (t) { t.hidden = v !== 'nho_ql'; t.textContent = t.dataset.gio ? `Trừ cả ca: ${hrs(t.dataset.gio)} giờ (không đổi theo số giờ người làm thay).` : 'Trừ cả ca theo lịch.'; } };
        $$('.cv-a', el).forEach((box) => { lockX(box); box.querySelector('.cv-reason').addEventListener('change', () => lockX(box)); });
        // sửa lại ô của người đã lưu → bỏ nhãn "Đã lưu" (chưa lưu lại)
        $$('.cv-a, .cv-e', el).forEach((box) => box.addEventListener('change', () => { const p = box.querySelector('.x2p-saved'); if (p) p.hidden = true; }));
        hideUsed(el); $$('.cv-a, .cv-e', el).forEach(chup);
      }
      // 30/11 (anh Tiến duyệt): ô nào khác lúc vừa vẽ / vừa lưu = đang chọn dở; khung Sửa, Ghép phiếu chi: đã gõ hoặc bấm chọn gì trong khung đang mở.
      const goc = new WeakMap(), khungDo = new WeakSet();
      const giaTri = (b) => JSON.stringify(b.classList.contains('cv-e') ? b.querySelector('.cv-x').checked : [b.querySelector('.cv-reason').value, $$('.cv-hr', b).map((h) => { const v = h.querySelector('.cv-helper').value; return v ? [v, v === 'ngoai' ? h.querySelector('.cv-on').value.trim() : '', h.querySelector('.cv-h').value, h.querySelector('.cv-x').checked] : [h.querySelector('.cv-x').checked]; }).filter((z, k) => k === 0 || z.length > 1)]);
      const doc = (b) => (b.classList.contains('cv-e') ? { x: b.querySelector('.cv-x').checked } : { r: b.querySelector('.cv-reason').value, hs: $$('.cv-hr', b).map((h) => ({ v: h.querySelector('.cv-helper').value, n: h.querySelector('.cv-on').value, g: h.querySelector('.cv-h').value, x: h.querySelector('.cv-x').checked })) });
      const luuCua = (b) => { const r = rowById(b.closest('.x2p-ca').dataset.id), id = Number(b.dataset.absent || b.dataset.helper); return JSON.stringify((r?.C?.rows || []).filter((x) => (b.dataset.absent ? x.absent_id === id : x.absent_id == null && x.helper_id === id))); };   // bản đã lưu của người đó
      const gioCua = (b) => { const C = rowById(b.closest('.x2p-ca').dataset.id)?.C || {}; return Object.fromEntries([...(C.people || []), ...(C.workers || [])].map((p) => [String(p.employee_id), Number(p.hours)])); };   // giờ của từng người lúc vẽ ô
      function chup(b) { goc.set(b, { s: giaTri(b), v: doc(b), luu: luuCua(b), gio: gioCua(b) }); }
      const tuDien = (w, g) => !!w.v && w.v !== 'ngoai' && Number(w.g) === g.gio[w.v];   // giờ này web tự điền (không phải tự gõ) → khi điền lại thì theo giờ MỚI của người đó, không lấy số cũ (tính lương)
      const choKhung = (b) => { const v = doc(b), g = goc.get(b); (v.hs || []).forEach((w) => { w.tu = tuDien(w, g); }); return v; };
      const doO = (b) => goc.has(b) && goc.get(b).s !== giaTri(b);   // ô đang chọn dở
      const oCho = () => $$('.x2p-ca .cv-a, .x2p-ca .cv-e', list);
      const nhoDo = () => oCho().filter(doO).map((b) => ({ rid: b.closest('.x2p-ca').dataset.id, a: b.dataset.absent || '', e: b.dataset.helper || '', g: goc.get(b), v: doc(b) }));
      // Điền lại đúng phần đã chọn dở. Bản đã lưu của người đó đã đổi thì thôi (theo bản đã lưu); người thay không còn trong ca thì để trống, không chọn bừa.
      function traDo(L) {
        const doi = (x) => x.dispatchEvent(new Event('change', { bubbles: true })), y = scrollY;
        for (const n of L) { const b = card(n.rid)?.querySelector(n.a ? `.cv-a[data-absent="${n.a}"]` : `.cv-e[data-helper="${n.e}"]`); if (!b || goc.get(b)?.luu !== n.g.luu) continue;
          if (n.e) { const c = b.querySelector('.cv-x'); if (!c.disabled && c.checked !== n.v.x) { c.checked = n.v.x; doi(c); } continue; }
          if (n.v.r !== n.g.v.r) { const s = b.querySelector('.cv-reason'); s.value = n.v.r; doi(s); }
          if (JSON.stringify(n.v.hs) === JSON.stringify(n.g.v.hs)) continue;
          for (let k = $$('.cv-hr', b).length; k < n.v.hs.length; k++) b.querySelector('[data-addh]')?.click();   // số lần cố định: nút không thêm được dòng thì thôi, không lặp mãi
          for (const h of $$('.cv-hr', b).slice(n.v.hs.length)) h.querySelector('[data-delh]')?.click();
          $$('.cv-hr', b).forEach((h, k) => { const w = n.v.hs[k], s = h.querySelector('.cv-helper'); s.value = [...s.options].some((o) => o.value === w.v) ? w.v : ''; doi(s); if (s.value !== w.v) return;
            h.querySelector('.cv-on').value = w.n; if (!tuDien(w, n.g)) h.querySelector('.cv-h').value = w.g; const c = h.querySelector('.cv-x'); if (!c.disabled) c.checked = w.x; doi(c); }); }
        if (L.length) { if (list.contains(document.activeElement) && document.activeElement.matches('.cv-helper')) document.activeElement.blur(); scrollTo(0, y); buoiSync(); }
      }
      M0.dangDo = () => oCho().some(doO) || $$('.dbs', list).some((x) => khungDo.has(x));
      M0.di = async (k) => { gcur = k; await drawBoard(); };
      for (const k of ['click', 'input', 'change']) list.addEventListener(k, (e) => { const x = e.target.closest('.dbs'); if (x && (k !== 'click' || e.target.closest('button:not([data-dong]):not([data-tatca])'))) khungDo.add(x); }, true);
      // Bỏ khung Sửa / Ghép phiếu chi đang mở bằng chính nút Đóng của nó (đang lưu thì nút khoá, không cắt ngang). Bỏ suông thì khung tưởng còn mở, lần bấm Sửa kế tiếp không hiện.
      const dongKhung = () => $$('.dbs [data-dong]', list).forEach((b) => b.click());
      ngay.bind(list);
      const isMv = (r, v) => !!v && (r.C.moved || []).map(String).includes(String(v));
      const lockMv = (r, s) => { const c = s.closest('.cv-hr').querySelector('.cv-x'); if (isMv(r, s.value)) { c.checked = false; c.disabled = true; } else if (s.closest('.cv-a').querySelector('.cv-reason').value !== 'doi_ca') c.disabled = false;   // người chuyển quán không x2
        const k = s.closest('.cv-hr').querySelector('.x2p-mvk'); if (!k) return; k.hidden = !isMv(r, s.value);   // 23/12: ghi chú + nút khoản cộng x2
        const b = k.querySelector('[data-x2k]'); if (k.hidden) { delete b.dataset.e; return; } b.dataset.e = s.value; b.dataset.d = r.date; x2kDanhDau(k); };
      const hideUsed = (el) => { const usedNow = new Set($$('.cv-a .cv-helper', el).map((x) => x.value)); $$('.cv-e', el).forEach((e) => { e.hidden = usedNow.has(e.dataset.helper); }); };
      function syncHelper(el, r, s) {
        const box = s.closest('.cv-hr'), v = s.value;
        box.querySelector('.cv-on').hidden = v !== 'ngoai'; box.querySelector('.cv-hl').hidden = !v;
        const p = [...r.C.people, ...(r.C.workers || [])].find((x) => String(x.employee_id) === v);
        if (p?.hours != null) box.querySelector('.cv-h').value = p.hours;
        lockMv(r, s); hideUsed(el);
      }
      // Một người = một khung: .cv-a (người nghỉ) hoặc .cv-e (người hỗ trợ không làm thay ai)
      const itemOf = (b) => { if (b.classList.contains('cv-e')) return { absent_id: null, reason: 'thieu_lich', helper_id: Number(b.dataset.helper), x2: b.querySelector('.cv-x').checked };
        return $$('.cv-hr', b).map((h) => ({ h, v: h.querySelector('.cv-helper').value })).filter((z, k) => k === 0 || z.v).map(({ h, v: hv }) => (
          { absent_id: Number(b.dataset.absent), reason: b.querySelector('.cv-reason').value, helper_id: hv && hv !== 'ngoai' ? Number(hv) : null,
            helper_name: hv === 'ngoai' ? h.querySelector('.cv-on').value.trim() : null, hours: hv ? h.querySelector('.cv-h').value : null, x2: hv ? h.querySelector('.cv-x').checked : false })); };
      const items = (el) => [...$$('.cv-a', el), ...$$('.cv-e', el).filter((e) => !e.hidden && !('lich' in e.dataset && !e.querySelector('.cv-x').checked))].flatMap(itemOf);
      const kem = (el, r) => cvKem(items(el), r?.C?.ver);   // tệp 254: dấu phiên bản lúc mở màn hình
      // Thiếu gì thì báo ngay dòng đó (máy chủ vẫn kiểm lại).
      const problemOf = (b) => {
        if (b.classList.contains('cv-e')) return '';
        if (!b.querySelector('.cv-reason').value) return 'Chưa chọn lý do nghỉ.';
        const seen = new Set();
        for (const h of $$('.cv-hr', b)) { const hv = h.querySelector('.cv-helper').value;
          if (h.querySelector('.cv-x').checked && !hv) return 'Tích x2 thì chọn người làm thay.';
          if (hv === 'ngoai' && !h.querySelector('.cv-on').value.trim()) return 'Ghi tên người ngoài quán.';
          if (hv && hv !== 'ngoai' && seen.has(hv)) return 'Một người được chọn làm thay hai lần.'; seen.add(hv); }
        return '';
      };
      const problem = (el) => { for (const b of $$('.cv-a', el)) { const m = problemOf(b); if (m) return m; } return ''; };
      // a6.21 (tệp 266): giờ làm thay gõ quá 12 giờ → hỏi lại trước khi lưu
      const gioQua = (els) => els.flatMap((el) => $$('.cv-hr', el).filter((h) => h.querySelector('.cv-helper').value).map((h) => Number(String(h.querySelector('.cv-h').value).replace(',', '.'))).filter((g) => g > 12));
      // 30/12: duyệt ca có "Nghỉ hẳn" = cho người đó Ngừng làm → hỏi lại như nút Ngừng làm ở trang Nhân viên
      const hoiNH = (els) => { const L = els.flatMap((el) => $$('.cv-a', el).filter((b) => b.querySelector('.cv-reason')?.value === 'nghi_han').map((b) => (b.querySelector('.cv-grid > strong')?.textContent || '').trim()));
        return !L.length || confirm(`Duyệt xong, ${L.join(', ')} sẽ NGỪNG LÀM từ ngày của ca:\n\n• Tài khoản bị khoá ngay, không đăng nhập được nữa.\n• Không còn hiện trong order và xếp lịch mới; ca đã xếp sau ngày này hiện đỏ để thay người.\n• Tiền ca này (phạt / trừ / không) Chủ chọn sau ở Đối soát lương HRM.\n\nTiếp tục duyệt?`); };
      const hoiGio = (els) => { const g = gioQua(els); return !g.length || confirm(`Có người làm thay ${g.join(', ')} giờ — nhiều hơn 12 giờ một ca. Kiểm tra lại số giờ.\n\nVẫn lưu?`); };
      const mark = (el, msg) => { el.classList.toggle('bad', !!msg); const e = el.querySelector('.x2p-err'); e.hidden = !msg; e.textContent = msg || ''; };
      async function run(kind) {
        const ids = [...ticked]; if (!ids.length) { flashNow('Chưa tích ca nào.', 'error'); return; }
        if (!hoiGio(ids.map(card).filter(Boolean))) return;
        if (kind === 'ok' && !hoiNH(ids.map(card).filter(Boolean))) return;
        let ok = 0, fail = 0;
        for (const id of ids) {
          const el = card(id); if (!el) continue;
          const msg = problem(el); if (msg) { mark(el, msg + ' Ca này chưa lưu.'); fail++; continue; }
          try {
            if (kind === 'ok') await rpc('app_cv_approve', { p_id: id, p_items: kem(el, rowById(id)), p_note: '' });
            else await rpc('app_cv_save', { p_id: id, p_items: kem(el, rowById(id)) });
            const r1 = rowById(id), C1 = r1 && await rpc('app_cv_get', { p_id: id }).catch(() => null); if (C1) r1.C = C1;   // ca vừa lưu xong: lần bấm sau không bị coi là màn hình cũ
            ok++; mark(el, '');
          } catch (e) { mark(el, e.message); fail++; }
        }
        if (!fail) { flash(`Đã ${kind === 'ok' ? 'duyệt' : 'lưu'} ${ok} ca.${kind === 'ok' ? ' Người nghỉ và người làm thay đã được báo.' : ''}`); rerender(); return; }
        flashNow(`Đã ${kind === 'ok' ? 'duyệt' : 'lưu'} ${ok} ca · ${fail} ca báo đỏ cần sửa (xem dòng đỏ). Tải lại trang để thấy danh sách mới.`, ok ? 'warn' : 'error');
      }
      // 27/11 (anh Tiến): lưu / duyệt riêng một ca ngay tại khung của ca, không tải lại trang để các ca đang điền dở không mất.
      const bump = (k, d) => { const n = root.querySelector(`[data-tab="${k}"] strong`); if (n && /^\d+$/.test(n.textContent)) n.textContent = String(Math.max(0, Number(n.textContent) + d)); };
      // Lưu / duyệt một ca; trả về true khi máy chủ nhận. Ca rời danh sách (hoặc vẽ lại nếu vẫn ở Chờ duyệt).
      async function doCa(r, kind) {
        const el = card(r.id), msg = problem(el);
        if (msg) { mark(el, msg + ' Ca này chưa lưu.'); return false; }
        if (!hoiGio([el])) return false;
        if (kind === 'ok' && !hoiNH([el])) return false;
        let st;
        try {
          if (kind === 'ok') st = await rpc('app_cv_approve', { p_id: r.id, p_items: kem(el, r), p_note: '' });
          else st = await rpc('app_cv_save', { p_id: r.id, p_items: kem(el, r) });
        } catch (e) { mark(el, e.message); return false; }
        await lamMoiFt(r);   // tệp 366
        const auto = kind === 'save' && st === 'da_duyet';   // tệp 194: ca toàn Đổi ca → xong luôn, khỏi duyệt
        if (kind === 'save' && tab === 'duyet' && !auto) {   // vẫn ở Chờ duyệt → chỉ vẽ lại khung ca
          const C = await rpc('app_cv_get', { p_id: r.id }).catch(() => null); if (C) { r.C = C; redrawCa(r); } else mark(el, '');
          return 'luu';
        }
        leave(r, auto ? 'ok' : kind); return auto ? 'doi_ca' : 'roi';
      }
      const kindOf = (btn, k) => { const f = btn.dataset.force; delete btn.dataset.force; return f || k; };
      // tệp 366: phiếu kia của ca FULL TIME vừa được máy chủ đổi theo — đọc lại để thẻ đó không giữ bản cũ (lưu bản cũ sẽ bị báo "có người vừa sửa")
      async function lamMoiFt(r) { const ids = [...new Set((r?.C?.ft || []).flatMap((f) => (f.parts || []).map((p) => p.report_id)))].filter((id) => id !== r.id && card(id) && rowById(id));
        for (const id of ids) { const r2 = rowById(id), C2 = await rpc('app_cv_get', { p_id: id }).catch(() => null); if (C2 && card(id)) { r2.C = C2; redrawCa(r2); } } }
      async function oneCa(r, btn) {
        const kind = kindOf(btn, btn.dataset.one); btn.disabled = true;
        const done = await doCa(r, kind); if (btn.isConnected) btn.disabled = false;
        if (!done) return;
        const note = kind === 'ok' ? await moLai([r]) : ''; if (note) { flashNow(`Đã duyệt ca ${caTitle(r)}.${note}`, 'warn'); return; }
        flashNow(done === 'doi_ca' ? `Đã ghi Đổi ca cho ca ${caTitle(r)} — xong, không cần duyệt.` : done === 'luu' ? `Đã lưu ca ${caTitle(r)}.` : kind === 'ok' ? `Đã duyệt ca ${caTitle(r)}. Người nghỉ và người làm thay đã được báo.` : `Đã lưu ca ${caTitle(r)} — chuyển sang Chờ duyệt.`, 'info');
      }
      // 28/11: cặp đổi ca — một nút cho cả hai ca. Thiếu gì ở ca nào thì báo đỏ ca đó và chưa lưu ca nào.
      async function pairGo(btn) {
        const wrap = btn.closest('.x2p-pair'), kind = kindOf(btn, btn.dataset.pairgo);
        const els = btn.dataset.ids ? btn.dataset.ids.split(' ').map((id) => card(id)).filter(Boolean) : $$('.x2p-ca', wrap);
        const rs = els.filter((el) => el.querySelector('.cv-a, .cv-e')).map((el) => rowById(el.dataset.id)).filter(Boolean);
        let bad = 0; for (const r of rs) { const el = card(r.id), msg = problem(el); mark(el, msg ? msg + ' Chưa lưu ca nào trong cặp.' : ''); if (msg) bad++; }
        if (bad || !rs.length) return;
        btn.disabled = true; let n = 0, dc = 0;
        for (const r of rs) { const d = await doCa(r, kind); if (d) n++; if (d === 'doi_ca') dc++; }
        if (btn.isConnected) btn.disabled = false;
        const verb = kind === 'ok' ? 'duyệt' : 'lưu';
        if (dc && dc === rs.length) flashNow(`Đã ghi Đổi ca cho ${dc} ca — xong, không cần duyệt.`, 'info');
        else if (n === rs.length) flashNow(`Đã ${verb} ${n} ca của lần đổi ca.${kind === 'ok' ? ' Người nghỉ và người làm thay đã được báo.' : tab === 'cho' ? ' Chuyển sang Chờ duyệt.' : ''}`, 'info');
        else flashNow(`Đã ${verb} ${n} ca · ${rs.length - n} ca báo đỏ cần sửa (xem dòng đỏ).`, n ? 'warn' : 'error');
      }
      // 30/11 (tệp 228): DUYỆT CẢ BUỔI — mọi ca còn chờ của buổi đang xem, một lần gọi; một ca lỗi thì không ca nào được lưu.
      const buoiRows = () => rows.filter((r) => gkey(r) === gcur && editable(r) && card(r.id));
      const noi = (L) => { const c = [...new Set(L.map((g) => $$('.x2p-col', list).find((x) => $$('.x2p-ed', x).some((b) => b.dataset.st?.startsWith(g.report_id + ':')))).filter(Boolean).map((x) => bname(Number(x.dataset.col))))]; return c.length ? ` ở ${c.join(', ')}` : ''; };
      function buoiSync() {
        const btn = $('#x2p-buoi', list), note = $('#x2p-bn', list); if (!btn) return;
        const rs = buoiRows(), thieu = rs.reduce((t, r) => t + $$('.cv-a', card(r.id)).filter((b) => problemOf(b)).length, 0), [d, sh] = gcur.split('|'), do1 = ng(d).gio.filter((g) => g.shift === sh), dos = do1.length;   // cả buổi, kể cả ca tự xong không nằm trong danh sách chờ
        btn.closest('.x2p-buoi').hidden = rs.length < 2;   // còn một ca thì nút Duyệt ca này là đủ
        const ftn = rs.reduce((t, r) => t + (r.C?.ft || []).filter((f) => f.loi).length, 0);   // tệp 366
        btn.textContent = `Duyệt cả buổi (${rs.length} ca)`; btn.disabled = !rs.length || thieu > 0 || dos > 0 || ftn > 0;
        note.textContent = dos ? `Còn ${dos} chỗ sai giờ${noi(do1)} — sửa giờ xong mới duyệt cả buổi được.` : ftn ? `Còn ${ftn} người FULL TIME hai phiếu ghi lệch — sửa nhân sự xong mới duyệt cả buổi được.` : thieu ? `Còn ${thieu} người chưa đủ lý do.` : rs.length ? 'Mọi người đã có lý do, không còn giờ sai.' : '';
      }
      // Duyệt xong máy chủ xét lại phần tiền; ca bị mở lại vì tiền thì nói rõ (phần nghỉ vẫn đã duyệt).
      async function moLai(rs) {
        const out = []; for (const r of rs) { const truoc = r.C?.recon_status, C = await rpc('app_cv_get', { p_id: r.id }).catch(() => null); if (C && C.recon_status === 'mo_lai' && truoc !== 'mo_lai') out.push(caTitle(r)); }
        return out.length ? ` Nghỉ đã duyệt, nhưng ca mở lại vì tiền: ${out.join('; ')} — xem lại phần tiền rồi Hoàn thành lại.` : '';
      }
      async function duyetBuoi(btn) {
        const rs = buoiRows(); if (!rs.length) return;
        for (const r of rs) { const m = problem(card(r.id)) || ((r.C?.ft || []).find((f) => f.loi)?.loi || ''); mark(card(r.id), m); if (m) { flashNow(`${caTitle(r)}: ${m} Chưa duyệt ca nào.`, 'error'); return; } }
        if (!hoiNH(rs.map((r) => card(r.id)).filter(Boolean))) return;
        const [d, sh] = gcur.split('|'); btn.disabled = true;
        try { await rpc('app_cv_approve_buoi', { p_date: d, p_shift: sh, p_items: rs.map((r) => ({ id: r.id, items: kem(card(r.id), r) })) }); }
        catch (e) { btn.disabled = false; flashNow(e.message || String(e), 'error'); return; }
        const note = await moLai(rs); rs.forEach((r) => leave(r, 'ok'));
        flashNow(`Đã duyệt cả buổi ${dmy(d)} · Ca ${sh} (${rs.length} ca). Người nghỉ và người làm thay đã được báo.${note}`, note ? 'warn' : 'info');
      }
      list.addEventListener('click', (e) => { const b = e.target.closest('#x2p-buoi'); if (b && !b.disabled) duyetBuoi(b); });
      // Ca đã lưu / duyệt xong rời danh sách của thẻ đang xem, số trên các thẻ đổi theo.
      function leave(r, kind) {
        const el = card(r.id), wrap = el?.closest('.x2p-pair'), col0 = el?.closest('.x2p-col');
        const x2ids = new Set(el ? [...$$('.cv-hr', el).filter((b) => b.querySelector('.cv-x')?.checked).map((b) => b.querySelector('.cv-helper')?.value),
          ...$$('.cv-e', el).filter((b) => b.querySelector('.cv-x')?.checked).map((b) => b.dataset.helper)].filter(Boolean) : []);   // 30/11: ai được x2 trong lần duyệt này
        { const col = el?.closest('.x2p-col'), cf = col?.querySelector(':scope > .x2p-colfoot') || null;   // giữ lại các dòng tên trong cột (30/12: cả dòng xanh Đi làm đúng lịch, đứng trên nút Sửa lại)
          const kqd = kind === 'ok' && el ? ketQuaDong(el) : null, moi = el ? $$('.x2p-pp', el) : [];   // 30/12: duyệt xong, dòng tên ghi luôn "x2 · nhận ca từ …"
          if (col) [...$$('.x2p-dilam', el), ...$$('.x2p-pp', el).filter((p) => !p.closest('.x2p-dilam'))].forEach((p) => { p.removeAttribute('data-tg'); col.insertBefore(p, cf); });
          if (kqd) moi.forEach((q) => { if (!q.dataset.mv && kqd.has(String(q.dataset.emp))) ghiDong(q, kqd.get(String(q.dataset.emp))); });
          { const dx = kind === 'ok' && col?.querySelector(':scope > .dbx:not(.du):not(.xn)'); if (dx) { dx.classList.add('xn'); dx.insertAdjacentHTML('beforeend', '<div class="dbxn">✓ Đã xác nhận khi duyệt ca</div>'); } }
          if (col && kind === 'ok') { col.classList.add('done'); col.classList.replace('x2p-cxl', 'x2p-cok'); const p = col.querySelector('h3 .pill'); if (p) { p.className = 'pill ok'; p.textContent = 'Đã xử lý xong'; }
            $$('.x2p-pp', col).forEach((q) => { if (q.dataset.mv) return; q.classList.remove('c-xl', 'c-lam', 'c-x2', 'r'); q.classList.add('g', q.classList.contains('x') ? 'c-nghi' : x2ids.has(q.dataset.emp) ? 'c-x2' : 'c-lam'); }); }   // bảng theo ca: duyệt xong → cả cột xanh
          else if (col) { const p = col.querySelector('h3 .pill'); if (p) p.textContent = 'Đang ở thẻ Chờ duyệt'; } }
        ticked.delete(r.id); rows.splice(rows.indexOf(r), 1); el?.remove(); count(); embed?.onChange?.(rows.length);
        if (wrap && !wrap.querySelector('.x2p-ca')) wrap.remove(); buoiSync();
        bump(tab, -1); bump(kind === 'ok' ? 'xong' : 'duyet', 1); stale.add(r.date);
        { const i = todo.findIndex((x) => x.id === r.id); if (i >= 0) { if (kind === 'ok') todo.splice(i, 1); else todo[i].state = 'cho_duyet'; } }   // danh sách chờ đi theo, để vẽ lại cột không báo nhầm ca còn chờ
        if (kind === 'ok' && done && !done.some((x) => x.id === r.id)) done.push({ id: r.id, branch_id: r.branch_id, branch: r.branch, date: r.date, shift: r.shift });
        if (kind === 'ok' && isOwner && col0) { const f = col0.querySelector('.x2p-colfoot'); if (f && !col0.querySelector('.x2p-ca') && !f.querySelector('[data-redo]')) f.insertAdjacentHTML('afterbegin', str(html`<button type="button" class="btn sm" data-redo="${r.id}">Sửa lại</button>`)); }
        ngay.ve();
        if (!rows.length) { if (board && isOwner) { if (!list.querySelector('.x2p-ca')) drawBoard(); } else list.innerHTML = str(body()); return; }
        if (board) {
          $$('[data-ids]', list).forEach((b) => { if (!b.dataset.ids.split(' ').some((id) => card(id))) b.closest('.x2p-bar')?.remove(); });
          if (!list.querySelector('.x2p-ca')) { const keys = gkeys(); gcur = keys.find((k) => gorder.indexOf(k) > gorder.indexOf(gcur)) || keys[0] || ''; drawBoard(); }   // buổi này xong → sang buổi kế
        }
      }
      const stale = new Set();   // ngày vừa có ca duyệt / sửa → đọc lại lịch trước khi vẽ (màu x2, lý do)
      const fresh = async () => { const d = gcur.split('|')[0]; if (stale.delete(d)) { delete rosterBy[d]; delete buoiBy[d]; delete dongBy[d]; delete dlBy[d]; delete gyBy[d.slice(0, 7)]; delete tmBy[d]; } await loadRoster(d); };
      // Vẽ lại đúng MỘT cột (mở / đóng / duyệt lại thẻ của ca đã duyệt) — chỗ đang điền dở ở các cột khác giữ nguyên.
      async function redrawCol(bid) { await fresh(); const t = document.createElement('template'); t.innerHTML = str(boardHtml());
        const a = list.querySelector(`.x2p-col[data-col="${bid}"]`), b = t.content.querySelector(`.x2p-col[data-col="${bid}"]`);
        if (!a || !b) { await drawBoard(); return; } a.replaceWith(b); $$('.x2p-ca', b).forEach(bindCa); buoiSync(); ngay.ve(); }
      let veKey = gcur;   // buổi đang vẽ trên màn hình: vẽ lại đúng buổi đó thì điền lại lựa chọn dở, sang buổi khác thì không
      async function drawBoard() { x2kMoi(); await fresh(); await loadRoster(gcur.split('|')[0]); ngay.dong(); dongKhung(); const nho = veKey === gcur ? nhoDo() : []; list.innerHTML = str(body()); ngay.can(gcur.slice(0, 7)); $$('.x2p-ca', list).forEach(bindCa); veKey = gcur; traDo(nho); buoiSync(); x2kNhan(list); }
      // 27/11 (cách 2, tệp 186): lưu riêng 1 người trong ca nhiều người. Đủ người thì ca tự sang Chờ duyệt.
      async function onePerson(r, btn) {
        const el = card(r.id), box = btn.closest('.cv-a, .cv-e'), msg = problemOf(box);
        const who = box.querySelector('strong')?.textContent || 'người này';
        if (msg) { mark(el, `${who}: ${msg} Chưa lưu.`); return; }
        btn.disabled = true; let st;
        try { st = await rpc('app_cv_save_one', { p_id: r.id, p_item: cvKem(((i) => (Array.isArray(i) && i.length === 1 ? i[0] : i))(itemOf(box)), r.C?.ver) }); } catch (e) { mark(el, `${who}: ${e.message}`); btn.disabled = false; return; }
        btn.disabled = false; mark(el, '');
        if (st === 'da_duyet') { leave(r, 'ok'); flashNow(`Đã ghi Đổi ca cho ${who}. Ca ${caTitle(r)} xong, không cần duyệt.`, 'info'); return; }   // tệp 194
        if (st === 'cho_duyet') { leave(r, 'save'); flashNow(`Đã lưu ${who}. Ca ${caTitle(r)} đủ người — chuyển sang Chờ duyệt.`, 'info'); return; }
        const p = box.querySelector('.x2p-saved'); if (p) p.hidden = false;
        const C = await rpc('app_cv_get', { p_id: r.id }).catch(() => null);
        let left = '';
        if (C && !C.error) { r.C = C;
          const n = C.people.filter((x) => (x.kind === 'nghi' ? !C.rows.some((y) => y.absent_id === x.employee_id) : !C.rows.some((y) => y.helper_id === x.employee_id))).length;
          left = n ? ` Ca còn ${n} người chưa lưu — ca vẫn ở Chờ phân loại.` : ''; }
        flashNow(`Đã lưu ${who}.${left}`, 'info');
      }
      async function approveOne(r) {
        const el = card(r.id), msg = problem(el); if (msg) { mark(el, msg); return; }
        if (!hoiNH([el])) return;
        if (r.done) {   // 30/11: sửa lại ca đã duyệt ngay trong bảng — không tải lại trang
          const b = el.querySelector('[data-reok]'); if (b.disabled) return; b.disabled = true;
          try { await rpc('app_cv_approve', { p_id: r.id, p_items: kem(el, r), p_note: '' }); } catch (e) { mark(el, e.message); b.disabled = false; return; }
          redo.delete(r.id); stale.add(r.date); await redrawCol(r.branch_id); flashNow(`Đã duyệt lại ca ${caTitle(r)}. Người nghỉ và người làm thay được báo lại.`, 'info');
          embed?.onEdit?.(); return;   // tệp 368: duyệt lại có thể làm phần kia của ca FULL TIME đổi theo → trang đọc lại khung "Ca FULL TIME còn lệch"
        }
        try { await rpc('app_cv_approve', { p_id: r.id, p_items: kem(el, r), p_note: '' }); flash('Đã duyệt lại 1 ca. Người nghỉ và người làm thay được báo lại.'); rerender(); } catch (e) { mark(el, e.message); }
      }
      const flashNow = (m, kind) => { let n = $('#x2p-msg', root); if (!n) { n = document.createElement('div'); n.id = 'x2p-msg'; list.before(n); } n.className = `alert ${kind === 'error' ? 'error' : kind === 'warn' ? 'warn' : 'info'}`; n.setAttribute('role', 'alert'); n.textContent = m; n.scrollIntoView({ block: 'nearest' }); };
      $$('[data-tab]', root).forEach((b) => b.addEventListener('click', () => nav({ tab: b.dataset.tab })));
      $('#x2p-cn', root)?.addEventListener('change', (e) => nav({ cn: e.target.value }));
      $('#x2p-kieu', root)?.addEventListener('click', () => nav({ kieu: board ? 'ds' : '', cn: '' }));
      // 30/11: Sửa lại ca đã duyệt → đọc lại ca, hiện thẻ ngay trong cột
      list.addEventListener('click', async (e) => { const b = e.target.closest('[data-redo]'); if (!b || b.disabled) return; b.disabled = true;
        const id = Number(b.dataset.redo), bid = Number(b.closest('.x2p-col').dataset.col), [date, shift] = gcur.split('|'), key = gcur;
        let C; try { C = await rpc('app_cv_get', { p_id: id }); } catch (er) { b.disabled = false; flashNow(er.message || String(er), 'error'); return; }
        if (gcur !== key) return;
        if (!C.open) { b.disabled = false; flashNow('Tháng này đã chốt bảng công, chỉ xem. Chủ mở lại ở Chốt tháng › Đối soát lương HRM.', 'error'); return; }
        if (C.state !== 'da_duyet') { b.disabled = false; flashNow(C.state === 'khong_can' ? 'Ca này không có ai nghỉ hay làm thay.' : 'Ca này vừa đổi trạng thái — tải lại trang.', 'warn'); return; }
        redo.set(id, { id, branch_id: bid, branch: bname(bid), date, shift, C, done: true }); await redrawCol(bid); });
      $('#x2p-m', root)?.addEventListener('change', (e) => nav({ thang: e.target.value }));
      $('#x2p-apply', root)?.addEventListener('click', () => {
        const reason = $('#x2p-reason', root).value, x2 = $('#x2p-x', root).checked;
        if (!reason) { flashNow('Chọn lý do trước khi áp.', 'error'); return; }
        if (!ticked.size) { flashNow('Tích các ca muốn áp trước.', 'error'); return; }
        let n = 0;
        for (const id of ticked) {
          const el = card(id), r = rowById(id); if (!el || !r?.C) continue;
          const abs = $$('.cv-a', el), helpers = r.C.people.filter((p) => p.kind === 'ho_tro');
          abs.forEach((b) => { b.querySelector('.cv-reason').value = reason; });
          if (abs.length === 1 && helpers.length === 1) { const s = abs[0].querySelector('.cv-helper'); if (!s.value) { s.value = String(helpers[0].employee_id); syncHelper(el, r, s); } }
          abs.forEach((b) => { b.querySelector('.cv-x').checked = x2 && !!b.querySelector('.cv-helper').value; });
          if (!abs.length) $$('.cv-e .cv-x', el).forEach((c) => { c.checked = x2; });
          mark(el, ''); n++;
        }
        flashNow(`Đã điền sẵn cho ${n} ca (chưa lưu). Kiểm tra lại rồi bấm Lưu phân loại.`, 'info');
      });
      list.addEventListener('click', (e) => { const b = e.target.closest('[data-pairgo]'); if (b) pairGo(b); });
      // Cặp đổi ca: chọn lý do cho một người thì người kia (đang để trống) điền theo — vẫn sửa riêng được.
      list.addEventListener('change', (e) => { const w = e.target.matches?.('.cv-a[data-swap] .cv-reason') && e.target.closest('.x2p-pair');
        if (w) $$('.cv-a[data-swap] .cv-reason', w).forEach((s) => { if (!s.value) s.value = e.target.value; }); });
      // ---- khung Sửa mở ngay dưới tên (duyet_buoi_sua.js): nhân sự → lý do nghỉ → duyệt, dùng đúng các đường lưu sẵn có ----
      const stOpen = async (rid) => { let R; try { R = await loadCa(rid); } catch (e) { flashNow(`Chưa sửa được nhân sự của ca này tại bảng: ${e.message || String(e)}`, 'error'); return null; }
        if (R.recon_status === 'hoan_thanh') { if (!isOwner) { flashNow('Ca này đã Hoàn thành đối soát — vào trang của ca bấm Mở lại rồi mới sửa nhân sự.', 'error'); return null; }
          R.direct = true; }   // 30/11: Chủ / Quản lý tổng sửa thẳng
        return R; };
      const khung = taoKhung({ list, stOpen, flashNow, isOwner, bname, mvOf, hrs, dbx: (rid, d) => (buoiBy[d]?.db || []).find((x) => x.report_id === rid), roster: (d) => rosterBy[d] || [], moSua: (rid, eid, d, opt) => { const b = list.querySelector(`[data-st="${rid}:${eid}"]`); if (b) khung.sua(rid, eid, d, b, opt); }, xong: async (ids, date) => { stale.add(date); for (const id of ids) await refreshCa(id, date, true); await drawBoard(); } });
      // tệp 233: khung Ghép phiếu chi mở dưới tên; ghép xong chỉ đọc lại nhãn tiền, không vẽ lại bảng (chỗ đang điền dở còn nguyên)
      const tien = taoTien({ flashNow, xong: async (ds) => { for (const d of new Set([...ds, ...Object.keys(tmBy)])) if (d in tmBy) await loadTm(d);
        $$('[data-tm]', list).forEach((b) => { const [rid, eid] = b.dataset.tm.split(':').map(Number), t = document.createElement('template'); t.innerHTML = str(nhanTien(tmOf(rid, eid, b.dataset.d), b.dataset.d)); if (t.content.firstElementChild) b.replaceWith(t.content.firstElementChild); else b.remove(); }); embed?.onTien?.(); } });
      // Sau khi sửa nhân sự: đọc lại danh sách chờ + chi tiết ca đó + lịch của ngày, rồi vẽ lại bảng (không tải lại cả trang).
      async function refreshCa(id, date, im = false) {
        const [td, C] = await Promise.all([rpc('app_cv_todo').catch(() => null), rpc('app_cv_get', { p_id: id }).catch((e) => ({ error: e.message }))]);
        delete rosterBy[date]; delete ngayBy[date]; delete buoiBy[date]; delete dongBy[date]; delete tmBy[date]; redo.delete(id); ngay.cu(date); embed?.onEdit?.();
        if (td) { todo.splice(0, todo.length, ...td);
          const setN = (k, v) => { const n = root.querySelector(`[data-tab="${k}"] strong`); if (n) n.textContent = String(v); };
          setN('cho', td.filter((c) => c.state !== 'cho_duyet').length); setN('duyet', td.filter((c) => c.state === 'cho_duyet').length); }
        const t = todo.find((c) => c.id === id), i = rows.findIndex((q) => q.id === id), inTab = t && (embed?.all || (tab === 'duyet') === (t.state === 'cho_duyet'));
        if (inTab) { if (i >= 0) Object.assign(rows[i], t, { C }); else { rows.push({ ...t, C }); if (!gorder.includes(gkey(t))) gorder.push(gkey(t)); embed?.onChange?.(rows.length); } }   // 01/12: ca quay lại chờ duyệt cũng báo số (trước chỉ báo khi bớt ca)
        else if (i >= 0) { const [r] = rows.splice(i, 1); if (C && C.state === 'da_duyet' && done && !done.some((x) => x.id === id)) done.push({ id, branch_id: r.branch_id, branch: r.branch, date: r.date, shift: r.shift }); embed?.onChange?.(rows.length); }
        const sh = (t || rows[i] || {}).shift || gcur.split('|')[1], near = new Set([...rows.filter((q) => q.date === date && q.shift === sh), ...todo.filter((q) => q.date === date && q.shift === sh && (embed?.all || (tab === 'duyet') === (q.state === 'cho_duyet')))].map((q) => q.id).filter((x) => x !== id));
        for (const oid of near) { const q = todo.find((x) => x.id === oid), k = rows.findIndex((x) => x.id === oid);
          if (!q) { if (k >= 0) { rows.splice(k, 1); embed?.onChange?.(rows.length); } continue; }
          const C2 = await rpc('app_cv_get', { p_id: oid }).catch((e) => ({ error: e.message }));
          if (k >= 0) Object.assign(rows[k], q, { C: C2 }); else { rows.push({ ...q, C: C2 }); if (!gorder.includes(gkey(q))) gorder.push(gkey(q)); embed?.onChange?.(rows.length); } }
        if (!im) await drawBoard();
      }
      // nút ⋯ ở góc mỗi quán: mở / đóng menu; chỉ một menu mở một lúc
      const moMenu = (b) => $$('[data-ba]', list).forEach((x) => { const m = x.closest('.x2p-col').querySelector('.x2p-menu'), mo = x === b && m.hidden; m.hidden = !mo; x.setAttribute('aria-expanded', String(mo)); });
      const ngoai = (e) => { if (!list.isConnected) { document.removeEventListener('click', ngoai); return; } if (!e.target.closest?.('.x2p-menu, [data-ba]')) moMenu(null); };
      const phim = (e) => { if (!list.isConnected) { document.removeEventListener('keydown', phim); return; } const b = list.querySelector('[data-ba][aria-expanded="true"]'); if (e.key === 'Escape' && b) { moMenu(null); b.focus(); } };
      document.addEventListener('click', ngoai); document.addEventListener('keydown', phim);
      list.addEventListener('toggle', (e) => { if (e.target.matches?.('.x2p-ct')) M0.ct = e.target.open; }, true);   // mở chú thích rồi thì đổi ca vẫn mở
      list.addEventListener('click', (e) => { const hit = (q) => e.target.closest(q); let b;
        if ((b = hit('[data-nhan]'))) { const c = b.closest('.x2p-pp').querySelector('.x2p-nct'); if (c) c.hidden = !c.hidden; }
        else if ((b = hit('[data-ba]'))) moMenu(b);
        else if ((b = hit('[data-st]'))) { const [rid, eid] = b.dataset.st.split(':').map(Number), o = oCho().find((x) => Number(x.closest('.x2p-ca').dataset.id) === rid && Number(x.dataset.absent || x.dataset.helper) === eid); khung.sua(rid, eid, b.dataset.d, b, null, o && doO(o) ? choKhung(o) : null); }
        else if ((b = hit('[data-tm]'))) { const [rid, eid] = b.dataset.tm.split(':').map(Number); tien.mo({ rid, eid, date: b.dataset.d }, b, b.closest('.x2p-pp')); }
        else if ((b = hit('[data-dlgy]'))) { const [rid, eid] = b.dataset.dlgy.split(':').map(Number); khung.sua(rid, eid, b.dataset.d, b, { w: '2', toi: Number(b.dataset.toi), voi: Number(b.dataset.voi), kia: 'nghi', h: Number(b.dataset.h) }); }
        else if ((b = hit('[data-dcs]'))) { const [rid, eid] = b.dataset.dcs.split(':').map(Number); khung.sua(rid, eid, b.dataset.d, b, { w: '2', toi: Number(b.dataset.toi) || null }); }
        else if ((b = hit('[data-stadd]'))) { moMenu(null); khung.them(Number(b.dataset.stadd), b.dataset.d, b); }
        else if ((b = hit('[data-mo]'))) embed?.onMo?.(b.dataset.mo);
        else if ((b = hit('[data-x2k]'))) x2k(b);
        else if ((b = hit('[data-x2kb]'))) x2kb(b);
        else if ((b = hit('[data-gyx]'))) { anGy.add(b.dataset.gyx); b.closest('.x2p-gy2').remove(); }
        else if ((b = hit('[data-gyt]'))) { const box = b.closest('.cv-a'); box.querySelector('[data-rs="tu_tim"]:not(.on)')?.click(); anGy.add(b.dataset.gyt); b.closest('.x2p-gy2').remove(); } });
      // 23/12: nút "Thêm khoản cộng x2" — người, giờ lấy từ ô đang sửa (hoặc dòng đã lưu); quán = quán của ca (nơi làm hộ)
      const x2k = async (b) => { const r = rowById(b.dataset.rid); if (!r || b.disabled) return; const h = b.closest('.cv-hr'), e = h ? h.querySelector('.cv-helper').value : b.dataset.e;
        if (!e || e === 'ngoai') return; const p = [...(r.C.people || []), ...(r.C.workers || [])].find((x) => String(x.employee_id) === String(e));
        if (!p) { flashNow('Không thấy người này trong ca — tải lại trang.', 'error'); return; }
        b.disabled = true;
        try { await moX2Khoan({ e: Number(e), ma: p.code, ten: `${p.code} – ${p.name}`, ngay: r.date, cs: r.branch, ca: r.shift, gio: h ? h.querySelector('.cv-h').value : b.dataset.g, thay: tenGon(b.dataset.an) },
          (m) => { flashNow(m, 'ok'); x2kDanhDau(list); x2kNhan(list); }); }
        catch (x) { flashNow(`Chưa mở được khung khoản cộng: ${x.message}`, 'error'); }
        finally { b.disabled = false; } };
      const tenGon = (t) => String(t || '').split(' – ').slice(-1)[0];
      // nút "+ Cộng x2" ở nhãn dòng tên (ca đã duyệt / không mở ô sửa): người, giờ, người nghỉ lấy từ chỗ giữ nhãn
      const x2kb = async (b) => { const n = b.closest('[data-x2kn]'), q = n?.dataset; if (!q || b.disabled) return; b.disabled = true;
        try { await moX2Khoan({ e: Number(q.e), ma: String(q.ten || '').split(' – ')[0], ten: q.ten, ngay: q.d, cs: q.cs, ca: q.ca, gio: q.gio, thay: q.thay },
          (m) => { flashNow(m, 'ok'); x2kNhan(list); x2kDanhDau(list); }); }
        catch (x) { flashNow(`Chưa mở được khung khoản cộng: ${x.message}`, 'error'); }
        finally { b.disabled = false; } };
      x2kDanhDau(list); x2kNhan(list);
      $('#x2p-save', root)?.addEventListener('click', () => run('save'));
      $('#x2p-ok', root)?.addEventListener('click', () => run('ok'));
      $$('.x2p-ca', list).forEach(bindCa);
      count(); buoiSync(); if (board && !xem) ngay.can(gcur.slice(0, 7));
      if (embed?.moSua) { const m = embed.moSua, b = list.querySelector(`[data-st="${m.rid}:${m.eid}"]`);   // 10/12: trang Đối soát lương HRM mở thẳng khung Sửa, điền sẵn theo chấm công HRM
        if (b) { khung.sua(m.rid, m.eid, m.d, b, m.opt); b.scrollIntoView({ block: 'center' }); } else flashNow('Không thấy người này trong bảng ngày — tải lại trang.', 'error'); }
    },
  };
}

// Dùng chung cho tab "Chờ Chủ duyệt": vẽ đúng bảng theo ca của thẻ đang chọn vào host; onChange(số ca còn chờ) sau mỗi lần lưu / duyệt.
export async function mountX2Board(host, { tab = 'duyet', onChange, all = false, ca = '', ...them } = {}) {   // ca = 'YYYY-MM-DD|Ca': mở thẳng buổi đó; them: cs, quan, ngay, onMo, onEdit
  const page = await render({ params: { tab, ca }, embed: { onChange, all, ...them } });
  host.innerHTML = str(page.html);
  await page.mount(host);
  ganX2Ly(host); ganKetQua(host);
}
