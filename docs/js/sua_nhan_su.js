// Sửa nhân sự của một ca (có làm / nghỉ, giờ đến – về) — dùng chung cho bảng theo ca (duyet_buoi_bang.js) và trang Giờ cần sửa (gio_sua.js).
// Tách từ duyet_x2.js 30/11/2026, giữ nguyên cách làm: app_ca_recon_save + lý do bắt buộc; ca đã Hoàn thành đối soát → Sửa thẳng (Chủ / Quản lý tổng).
import { mergeRecon } from './doi_soat_moi_tinh.js?v=2026.12.10.15';
import { rpc } from './sb.js?v=2026.12.10.15';

export const isW = (z) => !(z.worked === 0 || z.worked === false);
// Phải đọc được BẢN ĐỐI SOÁT của ca (nhân sự quản lý đã sửa). Không đọc được thì KHÔNG cho sửa — nếu lấy tạm phiếu gốc rồi lưu sẽ ghi đè mất các chỗ quản lý đã sửa.
// 30/11: ca CHỜ KẾ TOÁN → đọc riêng phần nhân sự của bản đối soát (app_ca_recon_work, tệp 206).
export const loadCa = async (rid) => { const [R0, RC] = await Promise.all([rpc('app_ca_get', { p_id: rid }),
  rpc('app_ca_recon', { p_id: rid }).catch((e) => rpc('app_ca_recon_work', { p_id: rid }).then((w) => (w ? { work: w } : Promise.reject(e))))]); return mergeRecon(R0, RC); };

// Tệp 254: nhân sự ca đã có người khác sửa từ lúc mở trang → báo TRƯỚC khi làm gì (trước cả bước bỏ duyệt Nhân sự). Máy chủ bản cũ không trả dấu thì thôi; máy chủ vẫn tự chặn lần nữa lúc lưu.
export async function kiemMoi(rid, ver) {
  if (!ver?.staff) return;
  const w = await rpc('app_ca_recon_work', { p_id: rid }).catch(() => null);
  if (w?.ver?.staff && w.ver.staff !== ver.staff) throw new Error(`Có người vừa sửa lúc ${String(w.ver.luc || '').slice(11, 16) || 'mới đây'} — tải lại trang rồi sửa tiếp.`);
}
export const kemVer = (staff, ver) => ({ staff: ver?.staff && staff.length ? [{ ...staff[0], _ver: ver.staff }, ...staff.slice(1)] : staff });   // dấu đi ở người đầu danh sách: gói gửi lên vẫn chỉ có người làm

// Lưu danh sách nhân sự mới. R = loadCa(...), R.direct = ca đã Hoàn thành (sửa thẳng). Trả về { msg, kind }.
export async function saveStaff(R, listNew, reason) {
  if (R.direct) {   // không đụng tiền mặt đã chi của ca đã chốt
    for (const o of R.staff || []) { if (!(Number(o.cash_paid) > 0)) continue; const n = listNew.find((z) => Number(z.employee_id) === Number(o.employee_id));
      if (!n || !isW(n) || Number(n.cash_paid || 0) !== Number(o.cash_paid)) throw new Error(`${o.code || o.name || 'Người này'} đã nhận lương tiền mặt trong ca đã đối soát — đổi nghỉ / bỏ người sẽ làm đổi tiền mặt của ca. Vào trang của ca bấm Mở lại rồi sửa.`); }
    await rpc('app_ca_recon_direct', { p_id: R.id, p: kemVer(listNew, R.recon_ver), p_reason: reason, p_items: ['nhan_su'] });
    return { msg: 'Đã sửa nhân sự của ca (ca vẫn Hoàn thành đối soát, nhật ký đã ghi lý do).', kind: 'info' };
  }
  const had = !!(R.checks || {}).nhan_su;
  await kiemMoi(R.id, R.recon_ver);
  if (had) await rpc('app_ca_check', { p_id: R.id, p_item: 'nhan_su', p_on: false });   // Nhân sự đã duyệt → bỏ duyệt trước, như trang đối soát ca
  await rpc('app_ca_recon_save', { p_id: R.id, p: kemVer(listNew, R.recon_ver), p_reason: reason });
  // 29/11 (anh Tiến): ca TRƯỚC ĐÓ đã duyệt Nhân sự → sửa xong đánh dấu duyệt lại luôn. Máy chủ không nhận (vd giờ đỏ) thì báo để duyệt tay ở trang của ca.
  let redo = '';
  if (had) { try { await rpc('app_ca_check', { p_id: R.id, p_item: 'nhan_su', p_on: true }); redo = ' Đã tự duyệt lại phần Nhân sự của ca.'; }
    catch (e) { redo = ` CHƯA tự duyệt lại được phần Nhân sự (${e.message || e}) — duyệt lại ở trang của ca.`; } }
  return { msg: `Đã lưu nhân sự của ca.${redo}`, kind: redo.includes('CHƯA') ? 'warn' : 'info' };
}
