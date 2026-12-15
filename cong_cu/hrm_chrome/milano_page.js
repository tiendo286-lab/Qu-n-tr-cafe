// Chạy trong thẻ Milano (world MAIN), dùng đúng mô-đun web và phiên đăng nhập của trang. Không đọc / lưu khoá đăng nhập.
// Phần đọc file + lưu nằm ở web (docs/js/hrm_nap.js) để đổi cách đọc không phải cài lại tiện ích.
export async function milanoPage(args) {
  try {
    const base = 'https://tiendo286-lab.github.io/Qu-n-tr-cafe/';
    if (!location.href.startsWith(base)) throw Error('Sai trang Milano.');
    const { napLuong } = await import(base + 'js/hrm_nap.js?t=' + Date.now());
    return await napLuong(args);
  } catch (e) { return { pageError: String(e.message || e) }; }
}
