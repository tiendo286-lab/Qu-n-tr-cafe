// Bài thử 15/12 (phần 2 đối soát HRM tuần): tiện ích "Milano — Lấy số liệu HRM" tự xuất Báo cáo lương trên HRM rồi gọi web lưu (docs/js/hrm_nap.js);
// khung "Tự lấy từ HRM" ở Chốt tháng › Bảng lương theo ngày (docs/js/hrm_sync.js).
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_hrm_nap (và role=qlt) + test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w); await sleep(500); return x; };
  const role = new URLSearchParams(location.search).get('role');
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), month = day.slice(0, 7);
    const truoc = (() => { const [y, m] = month.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; })();
    window.__BCH_FILE = {}; window.__BLN_CA = []; window.__LUONG = {};
    const url = `#/quan-ly/chot-thang/luong-ngay?thang=${month}`;
    // 1) máy không cài tiện ích: một dòng nhắc, không có nút
    await di(url, '#bln'); await wait(() => $('#hrm-sync')?.dataset.ket === 'khong', 120);
    ok($('#hrm-sync')?.dataset.ket === 'khong' && /chưa cài tiện ích/.test(txt($('#hrm-sync'))) && $('#hrm-sync-chay').hidden && getComputedStyle($('#hrm-sync-chay')).display === 'none', '1. máy chưa cài tiện ích: dòng nhắc "chạy trên máy Mac ở quán mỗi sáng", không có nút Lấy lại (nút thật sự ẩn, không chỉ gắn hidden)');
    tran('1');
    // 2) web đọc + lưu file do tiện ích gửi
    const { xlsx } = await import('../js/excel.js'); const XL = await xlsx(); const { napLuong, giongNhau } = await import('../js/hrm_nap.js');
    const dmy = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phụ cấp ca', 'Thực nhận'];
    const caH = (ma, d, gio) => [dmy(d), 'T2', 'Hrm', ma, 'Bán thời gian', 20000, 'Chính thức', 20000, 'Milano Coffee Lê Hồng Phong', 'Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:45', '12:30', gio, gio * 20000, 0, 0, 0, 0, gio * 20000];
    const b64 = (rows) => { const wb = XL.utils.book_new(); XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), 'Lương theo ca'); const u = new Uint8Array(XL.write(wb, { type: 'array', bookType: 'xlsx' })); let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s); };
    const f1 = b64([dauCa, caH('0099', day, 5.75)]), f2 = b64([dauCa, caH('0099', day, 5)]);
    const a = await napLuong({ month, base64: f1, ten: 'Bao-cao-tu-lay.xlsx', tuDong: true });
    const F = window.__BCH_FILE[month]?.luong;
    ok(a.trang === 'da_luu' && F?.ten === 'Bao-cao-tu-lay.xlsx' && F?.data?.thang?.includes(month), '2. file tiện ích gửi: web đọc và lưu như nút Chọn Báo cáo lương (đúng tháng, đúng tên)');
    window.__BCH_AT = '2026-11-06 08:31:00';
    const b = await napLuong({ month, base64: f1, ten: 'Lan-2.xlsx', tuDong: true });
    ok(b.trang === 'giong' && window.__BCH_FILE[month].luong.ten === 'Bao-cao-tu-lay.xlsx', '3. số liệu HRM không đổi: không ghi lại (giữ file và dấu giờ cũ)');
    const c = await napLuong({ month, base64: f2, ten: 'Lan-3.xlsx', tuDong: true });
    ok(c.trang === 'da_luu' && window.__BCH_FILE[month].luong.ten === 'Lan-3.xlsx' && !giongNhau(window.__BCH_FILE[month].luong.data, F.data), '4. HRM đổi số: thay file đang lưu');
    let loi = ''; try { await napLuong({ month: truoc, base64: f1, ten: 'x.xlsx', tuDong: false }); } catch (e) { loi = e.message; }
    ok(/không phải tháng/.test(loi) && !window.__BCH_FILE[truoc], '5. file khác tháng: báo lỗi, không lưu');
    window.__LUONG[month] = { qua_han: true, mo: false };
    const d = await napLuong({ month, base64: f1, ten: 'Lan-4.xlsx', tuDong: true });
    const e2 = await napLuong({ month, base64: f1, ten: 'Lan-5.xlsx', tuDong: false });
    ok(d.trang === 'da_chot' && e2.trang === 'da_luu' && window.__BCH_FILE[month].luong.ten === 'Lan-5.xlsx', '6. tháng đã chốt bảng công: lượt tự chạy không ghi đè; bấm Lấy lại trên trang thì vẫn thay');
    window.__LUONG = {};
    // 3) máy có tiện ích (giả): hiện trạng thái tháng đang xem + nút Lấy lại; bấm nút gửi lệnh đúng tháng
    const gui = [];
    let st = { bridgeVersion: 1, enabled: true, status: 'success', month, message: '', last: { [month]: { at: Date.UTC(2026, 11, 15, 1, 31), trang: 'da_luu' } } };
    window.chrome = { runtime: { lastError: null, sendMessage: (id, m, cb) => { gui.push([id, m]); if (m.type === 'run') st = { ...st, status: 'running', message: 'HRM đang xử lý báo cáo lương… (20 giây)' }; setTimeout(() => cb({ state: st }), 20); } } };
    await di(url, '#bln'); await wait(() => $('#hrm-sync')?.dataset.ket === 'co', 120);
    ok($('#hrm-sync')?.dataset.ket === 'co' && /mỗi sáng 08:30/.test(txt($('#hrm-sync'))) && /đã lưu số liệu mới/.test(txt($('#hrm-sync'))) && !$('#hrm-sync-chay').hidden && getComputedStyle($('#hrm-sync-chay')).display !== 'none', '7. máy có tiện ích: hiện lần lấy gần nhất của tháng đang xem + nút Lấy lại số liệu HRM');
    ok(gui.every(([id, m]) => id === 'hlkhaikhddgbbdpkddmlbgoddobofejb' && m.v === 1 && ['state', 'run'].includes(m.type)), '8. chỉ hỏi đúng mã tiện ích HRM, lệnh v1');
    const { cauTrangThai } = await import('../js/hrm_sync.js');
    const t1 = cauTrangThai({ enabled: true, status: 'error', last: { [month]: { at: 1, loiAt: 2, loi: 'HRM chưa đăng nhập' } } }, month);
    const t2 = cauTrangThai({ enabled: false, status: 'idle', last: {} }, month);
    const t3 = cauTrangThai({ enabled: true, status: 'success', last: { [month]: { at: 3, trang: 'giong', loiAt: 2, loi: 'cũ' } } }, month);
    ok(t1.loi && /chưa lấy được — HRM chưa đăng nhập/.test(t1.chu) && /ĐANG TẮT/.test(t2.chu) && /chưa lấy tháng/.test(t2.chu) && !t3.loi && /không đổi/.test(t3.chu), '9. câu trạng thái: lỗi mới nhất báo đỏ, lịch tắt ghi ĐANG TẮT, lỗi cũ hơn lần lấy được thì thôi báo');
    tran('7');
    delete window.chrome;
  } catch (e) { r.push('LỖI ngoại lệ: ' + (e.message || e)); }
  out.push({ route: 'hrm_nap ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
