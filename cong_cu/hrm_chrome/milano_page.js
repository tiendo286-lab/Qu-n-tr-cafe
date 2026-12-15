// Chạy trong thẻ Milano (world MAIN), dùng đúng mô-đun web và phiên đăng nhập của trang. Không đọc / lưu khoá đăng nhập.
// Phần đọc file + lưu (docs/js/hrm_nap.js) và phần việc máy sửa HRM (docs/js/hrm_may.js) nằm ở web để đổi cách tính không phải cài lại tiện ích.
//   không có lenh → napLuong(args) như bản 0.1 (trả thẳng kết quả)
//   { lenh, … }   → { kq }: 'viecMay' {soLai, may} · 'batMay' {id, may} · 'ketMay' {id, ok, loi, may} · 'nkMay' {loai, thang, tu, ghi} · 'choTinhLai' {month} · 'thayMay' {month}
//                           · 'filePhieuMay' {dong, nv} (dựng file phiếu khi đã có email ở Danh sách nhân viên HRM)
export async function milanoPage(args) {
  try {
    const base = 'https://tiendo286-lab.github.io/Qu-n-tr-cafe/';
    if (!location.href.startsWith(base)) throw Error('Sai trang Milano.');
    if (!args?.lenh) {
      const { napLuong } = await import(base + 'js/hrm_nap.js?t=' + Date.now());
      return await napLuong(args);
    }
    const M = await import(base + 'js/hrm_may.js?t=' + Date.now());
    const { lenh, ...x } = args;
    const f = { viecMay: () => M.viecMay(x), batMay: () => M.batMay(x), ketMay: () => M.ketMay(x), nkMay: () => M.nkMay(x), choTinhLai: () => M.choTinhLai(x.month), thayMay: () => M.thayMay(x.month), filePhieuMay: () => M.filePhieuMay(x) }[lenh];
    if (!f) throw Error('Lệnh Milano không hỗ trợ: ' + lenh);
    return { kq: (await f()) ?? null };
  } catch (e) { return { pageError: String(e.message || e) }; }
}
