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
    // 16–19 (rà soát 31/12 lần 7) xét kết quả theo TỪNG THÁNG (s.last[tháng]) — trước chỉ xét lượt đang ghi ở s.run (s.month, s.started)
    { const { mountHrmSync, hrmSyncHtml } = await import('../js/hrm_sync.js'); const { str } = await import('../js/ui.js');
      let s4 = { bridgeVersion: 1, enabled: true, status: 'success', month, started: 1000, finished: 2000, message: 'xong', last: { [truoc]: { at: 1500, trang: 'giong' }, [month]: { at: 2000, trang: 'giong' } } }, tra = true, im = false;
      window.chrome = { runtime: { lastError: null, sendMessage: (id, m, cb) => { gui.push([id, m]); if ((m.type === 'run' && !tra) || im) { setTimeout(() => cb(undefined), 20); return; }
        if (m.type === 'run') s4 = { ...s4, status: 'running', month: m.month, started: Date.now(), message: 'Đang bắt đầu…' }; setTimeout(() => cb({ state: s4 }), 20); } } };
      const lam = (m0) => { const w = document.createElement('div'); w.id = 'thu-hrm-sync4'; w.innerHTML = str(hrmSyncHtml()); document.body.append(w);
        const sv = [], kt = []; const stop = mountHrmSync(m0, () => sv.push(1), (k) => kt.push(k)); return { w, sv, kt, stop }; };
      // 16. lượt tự chạy 08:30 ngày 1–5 lấy [tháng trước, tháng này] (s.month = tháng này) lưu số mới của tháng trước → trang tháng trước vẽ lại (trước: không bao giờ)
      { const T = lam(truoc); await wait(() => $('#hrm-sync')?.dataset.ket === 'co', 80); await sleep(200);
        s4 = { ...s4, status: 'running', month, started: Date.now(), message: 'Đang lấy hai tháng…' }; await sleep(4600);
        s4 = { ...s4, status: 'success', month, finished: s4.started + 9000, last: { ...s4.last, [truoc]: { at: s4.started + 4000, trang: 'da_luu' }, [month]: { at: s4.started + 8000, trang: 'giong' } } };
        await wait(() => T.sv.length, 70);
        ok(T.sv.length === 1 && !T.kt.length, `16. lượt tự chạy hai tháng lưu số mới của tháng trước: trang tháng trước vẽ lại (onSaved ${T.sv.length} · onKet ${T.kt.length})`);
        T.stop(); T.w.remove(); }
      // 17. lượt trang nhờ bị lượt khác chèn lên lúc thẻ ẩn (trang không hỏi): lượt của trang xong "HRM không đổi", rồi lượt tháng khác chạy xong → trang vẫn nhận kết quả
      //     (trước: mất kết quả — bước 7 ghi mãi "Đã nhờ tiện ích…")
      { const T = lam(month); await wait(() => $('#hrm-sync')?.dataset.ket === 'co' && !$('#hrm-sync-chay').disabled, 80);
        const k = await T.stop.chay({ isTrusted: true }), st = s4.started;
        s4 = { ...s4, status: 'success', month: truoc, started: st + 20000, finished: st + 30000, message: 'xong', last: { ...s4.last, [month]: { at: st + 8000, trang: 'giong' }, [truoc]: { at: st + 28000, trang: 'giong' } } };
        await wait(() => T.kt.length, 70);
        ok(k === 'gui' && T.kt.length === 1 && T.kt[0].trang === 'giong' && !T.sv.length, `17. lượt trang nhờ bị lượt khác chèn lên: trang vẫn nhận "HRM không đổi" (${k} · ${JSON.stringify(T.kt)})`);
        // 18. lượt trang nhờ dừng mà tháng này không có kết quả mới, lượt khác đã chạy sau → báo trang như lượt lỗi (trang so lại với file đang lưu).
        //     Rà soát lần 8: lý do là câu chung — không lấy lời báo của lượt KIA (trước: bước 7 ghi "Tiện ích chưa lấy được số HRM (Tháng 11/2026: HRM không đổi…)")
        const k2 = await T.stop.chay({ isTrusted: true }), st2 = s4.started, ml0 = `${truoc.slice(5)}/${truoc.slice(0, 4)}`;
        s4 = { ...s4, status: 'success', month: truoc, started: st2 + 20000, finished: st2 + 30000, message: `Tháng ${ml0}: HRM không đổi so với bản đang lưu` };
        await wait(() => T.kt.length > 1, 70);
        ok(k2 === 'gui' && T.kt.length === 2 && T.kt[1].trang === 'loi' && /lượt lấy đã dừng mà chưa có kết quả/.test(T.kt[1].loi) && !/Tháng|không đổi/.test(T.kt[1].loi) && !T.sv.length,
          `18. lượt trang nhờ dừng không có kết quả, lượt khác chạy sau: báo trang như lượt lỗi, lý do câu chung — không lấy lời báo của lượt kia (${JSON.stringify(T.kt[1])})`);
        // 18b (rà soát lần 8). lượt trang nhờ bị ngắt giữa chừng (tiện ích tải lại: trạng thái 'error' + "Lượt trước bị ngắt…", giữ started, KHÔNG có giờ xong — như ngat()
        //     của tiện ích) → báo trang như lượt lỗi với đúng lời báo đó (trước lần 8: trang chờ mãi, bước 7 ghi mãi "Đã nhờ tiện ích… lấy xong trang tự so lại")
        const k3 = await T.stop.chay({ isTrusted: true }), st3 = s4.started;
        { const { finished: _f, ...chay0 } = s4; s4 = { ...chay0, status: 'error', message: 'Lượt trước bị ngắt (tiện ích tải lại).' }; }
        await wait(() => T.kt.length > 2, 70);
        ok(k3 === 'gui' && s4.started === st3 && !('finished' in s4) && T.kt.length === 3 && T.kt[2].trang === 'loi' && /bị ngắt/.test(T.kt[2].loi) && !T.sv.length,
          `18b. lượt trang nhờ bị ngắt giữa chừng (tiện ích tải lại, không có giờ xong): trang thôi chờ, báo lượt bị ngắt (${k3} · ${JSON.stringify(T.kt[2])})`);
        T.stop(); T.w.remove(); }
      // 19. anh đã OK câu hỏi mà gửi lệnh không được (tiện ích không trả lời) → 'loi_gui', khung báo chưa nhờ được, nút còn (trước: 'khong' + "máy này chưa cài tiện ích")
      { const T = lam(month); await wait(() => $('#hrm-sync')?.dataset.ket === 'co' && !$('#hrm-sync-chay').disabled, 80);
        tra = false; const k = await T.stop.chay({ isTrusted: true }); tra = true;
        ok(k === 'loi_gui' && /chưa nhờ được tiện ích/.test(txt($('#hrm-sync-tt'))) && !$('#hrm-sync-chay').hidden && !$('#hrm-sync-chay').disabled && $('#hrm-sync')?.dataset.ket === 'co',
          `19. gửi lệnh không được: '${k}', khung ghi chưa nhờ được tiện ích, nút Lấy lại còn (${txt($('#hrm-sync-tt'))})`);
        // 19b (rà soát lần 8). tiện ích im lặng MỌI lệnh (đang tải lại / bị tắt) sau khi đã trả lời ở trang này: lần hỏi kế tiếp báo "tiện ích không trả lời", nút còn
        //     (trước: "máy này chưa cài tiện ích", ẩn nút — đè câu chưa nhờ được); tiện ích trả lời lại → khung như thường
        im = true; const k2 = await T.stop.chay({ isTrusted: true }); await sleep(4700);
        const tt = txt($('#hrm-sync-tt')), imOk = k2 === 'loi_gui' && /không trả lời/.test(tt) && !/chưa cài/.test(tt) && $('#hrm-sync')?.dataset.ket === 'co' && !$('#hrm-sync-chay').hidden
          && getComputedStyle($('#hrm-sync-chay')).display !== 'none' && !$('#hrm-sync-chay').disabled && $('#hrm-sync-tt').className === 'red';
        //     trả lời lại → khung vẽ như thường (15 giây sau cú bấm hỏng vẫn giữ câu "chưa nhờ được tiện ích" của nút — lần 7)
        im = false; await wait(() => !/đang tải lại hoặc bị tắt/.test(txt($('#hrm-sync-tt'))), 70);
        const tt2 = txt($('#hrm-sync-tt'));
        ok(imOk && /chưa nhờ được tiện ích|lần lấy gần nhất|chưa lấy tháng/.test(tt2) && !/đang tải lại hoặc bị tắt|chưa cài/.test(tt2) && $('#hrm-sync')?.dataset.ket === 'co' && !$('#hrm-sync-chay').hidden,
          `19b. tiện ích im lặng sau khi đã trả lời: lần hỏi sau báo "không trả lời", không báo "chưa cài", nút còn; trả lời lại → khung vẽ như thường ('${k2}' · ${tt} → ${tt2})`);
        T.stop(); T.w.remove(); }
      // 22 (rà soát lần 8). nút Kiểm tra lúc lượt tự chạy hai tháng (s.month = tháng sau) đang lấy THÁNG TRƯỚC (lời báo "Tháng MM/YYYY: …"): trang tháng trước nhận lượt đó
      //     (nhanLuot true) — lấy xong "HRM không đổi" → trang so lại (onKet giong). Lời báo tháng khác / lượt vừa bắt đầu → không nhận (báo bận như cũ)
      s4 = { ...s4, last: { ...s4.last, [truoc]: { at: 1500, trang: 'giong' } } };   // ý 17 ghi giờ lấy tháng trước ở tương lai — tiện ích thật ghi giờ lúc có kết quả
      { const T = lam(truoc); await wait(() => $('#hrm-sync')?.dataset.ket === 'co' && !$('#hrm-sync-chay').disabled, 80);
        const mlT = `${truoc.slice(5)}/${truoc.slice(0, 4)}`, mlN = `${month.slice(5)}/${month.slice(0, 4)}`, st = Date.now();
        s4 = { ...s4, status: 'running', month, started: st, finished: undefined, message: 'Đang bắt đầu…' }; await wait(() => $('#hrm-sync-chay')?.disabled, 60);
        const n0 = T.stop.nhanLuot();
        s4 = { ...s4, message: `Tháng ${mlN}: HRM đang xử lý báo cáo lương… (20 giây)` }; await sleep(4600); const n1 = T.stop.nhanLuot();
        s4 = { ...s4, message: `Tháng ${mlT}: HRM đang xử lý báo cáo lương… (40 giây)` }; await sleep(4600); const n2 = T.stop.nhanLuot();
        s4 = { ...s4, message: `Tháng ${mlN}: đang bấm Xuất trên HRM…`, last: { ...s4.last, [truoc]: { at: st + 4000, trang: 'giong' } } }; await sleep(4600);
        s4 = { ...s4, status: 'success', finished: st + 9000, message: 'xong', last: { ...s4.last, [month]: { at: st + 8000, trang: 'giong' } } };   // như mọi lượt: xét kết quả khi lượt xong
        await wait(() => T.kt.length, 70); await sleep(300);
        ok(!n0 && !n1 && n2 && T.kt.length === 1 && T.kt[0].trang === 'giong' && !T.sv.length,
          `22. lượt tự chạy hai tháng đang lấy tháng trước: trang tháng trước nhận lượt (bắt đầu ${n0} · tháng sau ${n1} · tháng trước ${n2}), lấy xong HRM không đổi → so lại (${JSON.stringify(T.kt)})`);
        T.stop(); T.w.remove(); } }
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
      ok(!!$('#bln') && $('#bln').dataset.cu !== '2', '15c. khung khoản không mở: số HRM mới → vẽ lại cả trang như cũ');
    // 20, 21 (rà soát 31/12 lần 7) nút Kiểm tra lúc nút Lấy lại đang mờ (tiện ích đang chạy): lượt tháng khác → báo bận, lát nữa bấm lại (trước: "Đã so lại…" như máy
    //     không có tiện ích); lượt đúng tháng này → nhận lượt đó, lấy xong trang tự so lại. Khung khoản đang mở lúc lượt đó xong "HRM không đổi" mà web đã có file mới hơn
    //     → Huỷ khoản thì trang so lại với file mới (trước: không so lại, bước 7 so mãi với file lúc mở trang)
    { await wait('#blc-kiem', 60); await wait(() => $('#hrm-sync')?.dataset.ket === 'co', 120);
      s3 = { ...s3, status: 'running', month: truoc, started: Date.now(), message: 'Đang lấy tháng trước…' }; await wait(() => $('#hrm-sync-chay')?.disabled, 60);
      $('#blc-kiem')?.click(); await wait(() => /bận/.test(txt($('#blc-kiem-kq'))), 60);
      ok(/Tiện ích đang bận/.test(txt($('#blc-kiem-kq'))) && /lát nữa bấm Kiểm tra lại/.test(txt($('#blc-kiem-kq'))), `20. Kiểm tra lúc tiện ích đang lấy tháng khác: báo bận, lát nữa bấm lại (${txt($('#blc-kiem-kq'))})`);
      s3 = { ...s3, status: 'success', finished: s3.started + 5000, last: { ...s3.last, [truoc]: { at: s3.started + 4000, trang: 'giong' } } }; await wait(() => $('#hrm-sync-chay') && !$('#hrm-sync-chay').disabled, 60);
      $('#blc-them')?.click(); await wait('#blc-f', 30);
      s3 = { ...s3, status: 'running', month, started: Date.now(), message: 'Đang bắt đầu…' }; await wait(() => $('#hrm-sync-chay')?.disabled, 60);
      $('#blc-kiem')?.click(); await wait(() => /Tiện ích đang lấy số liệu HRM tháng/.test(txt($('#blc-kiem-kq'))), 40);
      const nhan = /Tiện ích đang lấy số liệu HRM tháng .* lấy xong trang tự so lại/.test(txt($('#blc-kiem-kq')));
      const F0 = window.__BCH_FILE[month]?.luong; if (F0) window.__BCH_FILE[month].luong = { ...F0, at: `${day} 23:58:00` };   // lượt máy 15 phút lưu file mới (trang không được báo)
      s3 = { ...s3, status: 'success', finished: s3.started + 9000, last: { ...s3.last, [month]: { at: s3.started + 8000, trang: 'giong' } } };
      await wait(() => /lưu hoặc huỷ khoản/.test(txt($('#blc-kiem-kq'))), 70);
      const hoan = /HRM không đổi/.test(txt($('#blc-kiem-kq'))) && /lưu hoặc huỷ khoản/.test(txt($('#blc-kiem-kq'))) && !!$('#blc-f');
      $('#blc-huy')?.click(); await wait(() => /đã so lại/.test(txt($('#blc-kiem-kq'))), 60);
      ok(!!F0 && nhan && hoan && /23:58/.test(txt($('#blc-kiem-kq'))),
        `21. lượt đúng tháng này (nhận qua Kiểm tra) xong lúc khung khoản mở: Huỷ khoản → trang so lại với file mới nhất (nhận ${nhan} · hoãn ${hoan} · ${txt($('#blc-kiem-kq'))})`); } }
    delete window.chrome;
  } catch (e) { r.push('LỖI ngoại lệ: ' + (e.message || e)); }
  out.push({ route: 'hrm_nap ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
