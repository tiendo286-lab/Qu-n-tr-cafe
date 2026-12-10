// Hàng hoá — quản lý cơ sở (vai 'ql') chỉ đối soát hàng của cơ sở được giao (03/12/2026, đi kèm tệp máy chủ 265 a4.29).
// Máy chủ đã chặn (app__hh_cs_need: đối soát xong / mở lại / xoá phiếu nhận / tích giao bù / gắn giao bù) — ở đây web chỉ ẨN các nút đó cho gọn.
// Chủ, Quản lý tổng, kế toán: không đổi gì. Không đọc được thì coi như được (hiện nút như cũ, máy chủ vẫn chặn).
// 09/12 (tệp 301, anh Tiến: một quản lý lo hàng hoá, quản lý khác lo tiền ở cùng cơ sở): được giao "Đối soát ca" HOẶC
// "Nhận hàng quá ngày giao" / "Đối soát hàng" ở cơ sở nào thì làm hàng hoá ở cơ sở đó — máy chủ trả thẳng danh sách cơ sở KHÔNG được (app_hh_cs_khac).
import { rpc } from './sb.js?v=2026.12.10.23';
import { state } from './app.js?v=2026.12.10.23';

let MEMO = null;   // { at, khong: Set<branch_id> } — nhớ 2 phút trong phiên
// → Set các cơ sở chắc chắn KHÔNG được giao (rỗng nếu không phải vai 'ql' hoặc không đọc được)
export async function csKhac() {
  if (state.me?.role !== 'ql') return new Set();
  if (MEMO && Date.now() - MEMO.at < 120000) return MEMO.khong;
  let khong;
  try { khong = new Set(((await rpc('app_hh_cs_khac')) || []).map(Number)); }
  catch (_) { return new Set(); }
  MEMO = { at: Date.now(), khong };
  return khong;
}
