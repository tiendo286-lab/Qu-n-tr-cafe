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
    // 10) (rà soát 31/12 lần 5) nút Kiểm tra ở bước 7 thẻ Cuối tháng: trước bấm hộ nút Lấy lại bằng .click() — tiện ích chỉ nhận bấm thật nên không chạy mà trang vẫn
    //     báo "Đã nhờ tiện ích…". Nay gọi thẳng tiện ích kèm cú bấm thật; bấm hộ (bài thử / mã khác — không phải bấm thật) thì không gửi lệnh, trang so lại với file đang lưu
    { await di(`${url}&xem=cuoi`, '#blc-kiem'); await wait(() => $('#hrm-sync')?.dataset.ket === 'co', 120);
      const g0 = gui.length; $('#hrm-sync-chay')?.click(); await sleep(300);
      ok(!gui.slice(g0).some(([, m]) => m.type === 'run'), '10a. bấm hộ nút Lấy lại số liệu HRM (không phải bấm thật): không gửi lệnh chạy cho tiện ích');
      const g1 = gui.length; $('#blc-kiem')?.click(); await wait(() => /Đã so lại|Chưa có file|Chưa so lại|Đã nhờ/.test(txt($('#blc-kiem-kq'))), 60);
      ok(!gui.slice(g1).some(([, m]) => m.type === 'run') && /Đã so lại tháng \d\d\/\d{4} với file HRM lấy lúc|[Cc]hưa có file Báo cáo lương HRM/.test(txt($('#blc-kiem-kq'))) && !/Đã nhờ tiện ích/.test(txt($('#blc-kiem-kq'))),
        `10b. bấm hộ nút Kiểm tra: không gửi lệnh, không báo "Đã nhờ tiện ích" — so lại với file đang lưu (${txt($('#blc-kiem-kq'))})`); }
    // 11) cú bấm thật (giả bằng sự kiện có isTrusted) → gửi lệnh chạy đúng tháng, trả 'gui'; anh bấm Huỷ ở câu hỏi → 'huy', không gửi; không phải bấm thật → 'khong'
    { location.hash = '#/__tam'; await wait(() => !$('#bln'), 40); await sleep(300);
      const { mountHrmSync, hrmSyncHtml } = await import('../js/hrm_sync.js'); const { str } = await import('../js/ui.js');
      const w = document.createElement('div'); w.id = 'thu-hrm-sync'; w.innerHTML = str(hrmSyncHtml()); document.body.append(w);
      const stop = mountHrmSync(month, () => {}); await wait(() => $('#hrm-sync')?.dataset.ket === 'co' && !$('#hrm-sync-chay').disabled, 80);
      const g0 = gui.length, k1 = await stop.chay?.({ isTrusted: false });
      window.confirm = () => false; const k2 = await stop.chay?.({ isTrusted: true }); window.confirm = () => true;
      const g2 = gui.length, k3 = await stop.chay?.({ isTrusted: true }), chy = gui.slice(g2).filter(([, m]) => m.type === 'run');
      ok(k1 === 'khong' && k2 === 'huy' && !gui.slice(g0, g2).some(([, m]) => m.type === 'run') && k3 === 'gui' && chy.length === 1 && chy[0][0] === 'hlkhaikhddgbbdpkddmlbgoddobofejb'
        && chy[0][1].month === month && chy[0][1].v === 1,
        `11. Lấy lại số liệu HRM: cú bấm thật → gửi lệnh chạy tháng ${month} ('${k3}'); bấm Huỷ → '${k2}', không gửi; không phải bấm thật → '${k1}' (${JSON.stringify(chy)})`);
      if (typeof stop === 'function') stop(); w.remove(); }
    // 12–14 (rà soát lần 6) tiện ích nhận lệnh 'run' nhưng BỎ khi đang bận (lượt máy sửa HRM / đang lấy tháng khác) mà vẫn trả trạng thái như thường → trước trang báo
    //     "Đã nhờ tiện ích…" mà không lượt nào chạy. Nay chỉ 'gui' khi trạng thái là đang lấy ĐÚNG tháng này; không thì 'ban' + câu bận ở khung. Lượt trang nhờ xong:
    //     số mới (lần lấy từ lúc lượt bắt đầu) → onSaved; HRM không đổi / lỗi → onKet (lượt lỗi giữ "đã lưu" của lần trước: không vẽ lại như có số mới)
    { const { mountHrmSync, hrmSyncHtml } = await import('../js/hrm_sync.js'); const { str } = await import('../js/ui.js');
      let s2 = { bridgeVersion: 1, enabled: true, status: 'success', month, started: 1000, finished: 2000, message: 'xong', last: { [month]: { at: 2000, trang: 'da_luu' } } }, nhan = false;
      window.chrome = { runtime: { lastError: null, sendMessage: (id, m, cb) => { gui.push([id, m]); if (m.type === 'run' && nhan) s2 = { ...s2, status: 'running', month, started: Date.now(), message: 'Đang bắt đầu…' }; setTimeout(() => cb({ state: s2 }), 20); } } };
      const w = document.createElement('div'); w.id = 'thu-hrm-sync2'; w.innerHTML = str(hrmSyncHtml()); document.body.append(w);
      const sv = [], kt = []; const stop = mountHrmSync(month, () => sv.push(1), (k) => kt.push(k));
      await wait(() => $('#hrm-sync')?.dataset.ket === 'co' && !$('#hrm-sync-chay').disabled, 80);
      const k1 = await stop.chay?.({ isTrusted: true });
      ok(k1 === 'ban' && /đang bận/.test(txt($('#hrm-sync-tt'))) && !$('#hrm-sync-chay').disabled && !sv.length && !kt.length,
        `12. tiện ích bận (bỏ lệnh, trả trạng thái cũ): 'ban', khung ghi tiện ích đang bận, nút sáng lại, không báo xong (${k1} · ${txt($('#hrm-sync-tt'))})`);
      // 13. lượt của trang lỗi — lần trước 'da_luu' (tiện ích giữ trang cũ, thêm loi) → không onSaved; onKet({ trang: 'loi' })
      nhan = true; const k2 = await stop.chay?.({ isTrusted: true }); nhan = false; const st0 = s2.started;
      s2 = { ...s2, status: 'error', finished: st0 + 5000, message: 'Chưa lấy được: HRM chưa đăng nhập', last: { [month]: { at: 2000, trang: 'da_luu', loiAt: st0 + 5000, loi: 'HRM chưa đăng nhập' } } };
      await wait(() => kt.length || sv.length, 90);
      ok(k2 === 'gui' && !sv.length && kt.length === 1 && kt[0].trang === 'loi' && /chưa đăng nhập/.test(kt[0].loi),
        `13. lượt trang nhờ bị lỗi (lần trước "đã lưu"): không vẽ lại như có số mới, báo lỗi cho trang (${k2} · onSaved ${sv.length} · ${JSON.stringify(kt)})`);
      // 14. lượt xong, HRM không đổi → onKet giong; lượt xong có số mới → onSaved
      nhan = true; await stop.chay?.({ isTrusted: true }); nhan = false;
      s2 = { ...s2, status: 'success', finished: s2.started + 5000, last: { [month]: { at: s2.started + 4000, trang: 'giong' } } }; await wait(() => kt.length > 1, 90);
      nhan = true; await stop.chay?.({ isTrusted: true }); nhan = false;
      s2 = { ...s2, status: 'success', finished: s2.started + 5000, last: { [month]: { at: s2.started + 4000, trang: 'da_luu' } } }; await wait(() => sv.length, 90);
      ok(kt.length === 2 && kt[1].trang === 'giong' && sv.length === 1, `14. lượt xong: HRM không đổi → báo trang so lại (giong); có số mới → vẽ lại trang (onSaved) (${JSON.stringify(kt[1])} · onSaved ${sv.length})`);
      if (typeof stop === 'function') stop(); w.remove(); }
    // 15. (rà soát lần 6) tiện ích lưu số HRM mới lúc khung thêm khoản (bước 6) đang mở → không vẽ lại cả trang (trước: khung mất cùng chữ đang gõ, trang nhảy lên đầu);
    //     báo "lưu hoặc huỷ khoản rồi trang tự so lại"; anh bấm Huỷ khoản → trang vẽ lại lấy số mới
    { let s3 = { bridgeVersion: 1, enabled: true, status: 'success', month, started: 1000, finished: 2000, message: 'xong', last: { [month]: { at: 2000, trang: 'giong' } } };
      window.chrome = { runtime: { lastError: null, sendMessage: (id, m, cb) => { gui.push([id, m]); setTimeout(() => cb({ state: s3 }), 20); } } };
      await di(`${url}&xem=cuoi`, '#blc-them'); await wait(() => $('#hrm-sync')?.dataset.ket === 'co', 120);
      $('#blc-them')?.click(); await wait('#blc-f', 30);
      const tien = $('#blc-tien'); if (tien) { tien.value = '45000'; tien.dispatchEvent(new Event('input', { bubbles: true })); }
      const nd = $('#blc-nd'); if (nd) { nd.value = 'Khoản đang gõ dở'; nd.dispatchEvent(new Event('input', { bubbles: true })); }
      const bln0 = $('#bln'); bln0.dataset.cu = '1';
      s3 = { ...s3, status: 'running', started: Date.now(), message: 'Đang bắt đầu…' }; await sleep(4600);   // lần hỏi kế tiếp (4 giây) thấy đang lấy tháng này
      s3 = { ...s3, status: 'success', finished: s3.started + 9000, last: { [month]: { at: s3.started + 8000, trang: 'da_luu' } } };
      await wait('#bln-hrm-hoan', 90);
      ok(!!$('#bln-hrm-hoan') && $('#bln')?.dataset.cu === '1' && !!$('#blc-f') && /Khoản đang gõ dở/.test($('#blc-nd')?.value || '') && /45\.000/.test($('#blc-tien')?.value || '') && /lưu hoặc huỷ khoản/.test(txt($('#blc-kiem-kq'))),
        `15a. số HRM mới lúc khung khoản đang mở: không vẽ lại trang, khung giữ chữ đang gõ, báo lưu / huỷ khoản rồi trang tự so lại (${txt($('#bln-hrm-hoan'))})`);
      $('#blc-huy')?.click(); await wait(() => $('#bln') && $('#bln').dataset.cu !== '1', 60);
      ok(!!$('#bln') && $('#bln').dataset.cu !== '1' && !$('#blc-f') && !$('#bln-hrm-hoan'), '15b. bấm Huỷ khoản: trang vẽ lại lấy số mới');
      // 15c. khung khoản không mở: số mới → vẽ lại cả trang như cũ
      await wait('#blc-them', 60); await wait(() => $('#hrm-sync')?.dataset.ket === 'co', 120); $('#bln').dataset.cu = '2';
      s3 = { ...s3, status: 'running', started: Date.now(), message: 'Đang bắt đầu…' }; await sleep(4600);
      s3 = { ...s3, status: 'success', finished: s3.started + 9000, last: { [month]: { at: s3.started + 8000, trang: 'da_luu' } } };
      await wait(() => $('#bln') && $('#bln').dataset.cu !== '2', 90);
      ok(!!$('#bln') && $('#bln').dataset.cu !== '2', '15c. khung khoản không mở: số HRM mới → vẽ lại cả trang như cũ'); }
    delete window.chrome;
  } catch (e) { r.push('LỖI ngoại lệ: ' + (e.message || e)); }
  out.push({ route: 'hrm_nap ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
