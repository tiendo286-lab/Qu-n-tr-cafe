// Tệp đệm dùng chung cho các bài tính (.mjs) — thêm 23/12/2026 (hạng mục 10, sửa bài thử hỏng).
// Máy anh Tiến không có node, bài tính chạy bằng jsc có sẵn của macOS. jsc không có `console` và `process`,
// nên bài viết kiểu node (console.log, process.exit) văng lỗi ngay ở dòng in kết quả dù phép tính đúng.
// Dùng: đặt   import './_dem_jsc.js';   làm dòng import ĐẦU TIÊN của bài. Chạy bằng node thì tệp này không làm gì.
const g = globalThis;
if (typeof g.console === 'undefined' && typeof g.print === 'function') {
  const viet = (...a) => g.print(a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '));
  g.console = { log: viet, info: viet, warn: viet, error: viet, debug: viet };
}
if (typeof g.process === 'undefined') {
  g.process = {
    argv: [], env: {},
    // jsc không có lệnh thoát kèm mã: mã khác 0 thì văng lỗi (jsc thoát mã khác 0), mã 0 thì để bài chạy hết.
    exit(ma) { if (ma) throw new Error('BÀI THỬ HỎNG — thoát mã ' + ma); },
  };
}
