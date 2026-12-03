// Luật chốt tiền đợt 4 (tệp 280, anh Tiến 03/12/2026): kế toán đổi tệp Fabi / số dư ngân hàng / tiền về muộn làm đổi số của một ca.
// Phần tính thuần cho khung vàng ở trang đối soát ca và nhãn ở Chốt ca (không gọi máy chủ, thử bằng kiem_tra/doi_so_tinh.mjs).
// Một dòng máy chủ (app_ca_doi_so): { nguon, by, at, cu, moi, da_mo_lai, bo_chot_tien, thang_bo, ghi_chu, xong_at } — cu / moi đủ các khoá dưới.

export const DOI_SO_NGUON = { fabi: 'tệp Fabi', ngan_hang: 'số dư ngân hàng', tien_ve_muon: 'tiền về muộn' };
// thứ tự hiện: tiền của ca trước, số Fabi / ngân hàng sau
export const DOI_SO_KHOA = [
  ['lech_tm', 'Lệch tiền mặt'], ['lech_ck', 'Lệch chuyển khoản'], ['quy_tm', 'Tiền mặt vào quỹ'], ['quy_ck', 'Chuyển khoản vào quỹ'],
  ['nh', 'Ngân hàng nhận'], ['dt', 'Doanh thu (Fabi)'], ['tm_fabi', 'Bán tiền mặt (Fabi)'], ['ck_fabi', 'Bán chuyển khoản (Fabi)'], ['no', 'Nợ (Fabi)'],
];
const TIEN = new Set(['lech_tm', 'lech_ck', 'quy_tm', 'quy_ck']);
const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));

// các số đã đổi: [{ k, t, cu, moi, tien }] (cu / moi = null khi trống)
export function doiSoDong(cu, moi) {
  const a = cu || {}; const b = moi || {};
  return DOI_SO_KHOA.filter(([k]) => num(a[k]) !== num(b[k])).map(([k, t]) => ({ k, t, cu: num(a[k]), moi: num(b[k]), tien: TIEN.has(k) }));
}

// chia dòng của một ca: còn chờ (chưa Hoàn thành lại) / lịch sử
export function doiSoChia(list) {
  const L = Array.isArray(list) ? list : [];
  return { cho: L.filter((x) => !x.xong_at), xong: L.filter((x) => x.xong_at) };
}

// việc cần làm (khung vàng): xem lại số → xử lý lệch → Hoàn thành lại (+ Chốt tiền lại nếu dấu đã bỏ)
export function doiSoViec(x) {
  const v = ['Xem lại số ở bước ② Tiền (số mới của kế toán đã tự vào).', 'Lệch mới (nếu có): chọn cách xử lý như thường.', 'Bấm Hoàn thành ở bước ③ — khung này chuyển vào lịch sử ca.'];
  if (x && x.bo_chot_tien) v.push(`Quản lý Chốt tiền lại tháng ${thangVn(x.thang_bo)} ở Chốt tháng.`);
  return v;
}

export const thangVn = (m) => (m ? `${String(m).slice(5, 7)}/${String(m).slice(0, 4)}` : '');
