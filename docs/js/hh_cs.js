// Hàng hoá — quản lý cơ sở (vai 'ql') chỉ đối soát hàng của cơ sở được giao (03/12/2026, đi kèm tệp máy chủ 265 a4.29).
// Máy chủ đã chặn (app__hh_cs_need: đối soát xong / mở lại / xoá phiếu nhận / tích giao bù / gắn giao bù) — ở đây web chỉ ẨN các nút đó cho gọn.
// Chủ, Quản lý tổng, kế toán: không đổi gì. Không đọc được thì coi như được (hiện nút như cũ, máy chủ vẫn chặn).
// Cách biết cơ sở được giao: app_ca_lich (tệp 236, như lịch tháng của Chốt ca) trả cờ q = app__stc_can của từng phiếu ca 31 ngày gần nhất — cùng điều kiện với app__cs_ok của vai 'ql'.
import { addDays, vnToday } from './data.js?v=2026.12.08.13';
import { rpc } from './sb.js?v=2026.12.08.13';
import { state } from './app.js?v=2026.12.08.13';

let MEMO = null;   // { at, khong: Set<branch_id> } — nhớ 2 phút trong phiên
// → Set các cơ sở chắc chắn KHÔNG được giao (rỗng nếu không phải vai 'ql' hoặc không đọc được)
export async function csKhac() {
  if (state.me?.role !== 'ql') return new Set();
  if (MEMO && Date.now() - MEMO.at < 120000) return MEMO.khong;
  const khong = new Set();
  try {
    const d = vnToday(); const ok = new Set(); const thay = new Set();
    for (const r of (await rpc('app_ca_lich', { p_from: addDays(d, -30), p_to: d })) || []) { thay.add(Number(r.b)); if (r.q) ok.add(Number(r.b)); }
    thay.forEach((b) => { if (!ok.has(b)) khong.add(b); });
  } catch (_) { return new Set(); }
  MEMO = { at: Date.now(), khong };
  return khong;
}
