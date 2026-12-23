// Phần còn lại của trang Đối soát lương HRM cũ (5 bước, 09–10/12/2026) — trang Chốt tháng › Đối soát lương HRM mới thay từ 11/12.
// Phần vẽ trang cũ (hrmHtml, hrmMount…) và khung So ca cũ (bang_cong_hrm_ca.js) bỏ 17/12/2026: xem lịch sử git / tai_lieu/luu_tru/ma_da_bo_2026-12-17/.
// Còn giữ: docTrang (trang Đối soát lương HRM mới đọc file HRM) · hrmXls (trang VIEC_HRM trong file Excel của Bảng công).
import { xlsx } from './excel.js?v=2026.12.23.10';

// nhãn loại phiếu (trước ở bang_cong_hrm_ca.js)
const LOAI = { x2: ['Cộng x2', 'ok'], tru: ['Trừ', 'tru'], phat: ['Phạt', 'tru'], am: ['Trừ âm tiền', 'tru'], tc: ['Phụ cấp thông ca', 'info'], tay_c: ['Phiếu cộng thêm', 'ok'], tay_t: ['Phiếu trừ thêm', 'tru'] };

// Đọc mọi trang của một file Excel → { tên trang: mảng dòng }
export async function docTrang(file) {
  const X = await xlsx(); let wb;
  try { wb = X.read(await file.arrayBuffer(), { type: 'array', raw: false }); } catch (e) { throw new Error(`Không mở được file "${file.name}": ${e.message}`); }
  return Object.fromEntries(wb.SheetNames.map((n) => [n, X.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null, raw: false })]));
}

export const hrmXls = (P) => ({ name: 'VIEC_HRM', rows: [['MÃ NV', 'TÊN', 'LOẠI', 'NGÀY', 'CƠ SỞ', 'CA', 'NỘI DUNG', 'SỐ TIỀN', 'GHI CHÚ', 'TRẢ TIỀN MẶT', 'ĐỒNG Ý LẬP'],
  ...P.hrm.concat(P.tm).flatMap((p) => p.items.map((i) => [p.code, p.name, LOAI[i.loai][0], i.date, i.branch, i.shift || '', i.text, i.tien || '', i.sub || '', p.tienMat || i.tm ? 'Có' : '', i.dy ? 'Có' : '']))] });
