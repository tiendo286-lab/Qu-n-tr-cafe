// Bài thử 16/12 (tệp 312): máy sửa HRM cho tuần đã Chốt tuần (anh Tiến chốt 15/12 23:49).
//  Phần A — mô-đun web của máy (hrm_may.js, tiện ích gọi trong thẻ Milano): napTuan, viecMay (tự lập, số liệu đổi, quá 60 việc), ketMay, nkMay, choTinhLai, thayMay.
//  Phần B — Chốt tháng › Đối soát lương HRM (anh Tiến chốt 16/12 tối: gộp, mỗi việc máy là dòng con "└ Máy sửa HRM" dưới người đó; nút Chốt tuần / Mở lại ở khung Chốt tuần đầu trang này — thẻ Chốt tuần ở Duyệt theo buổi đã bỏ).
//  Phần C — Bảng lương theo ngày: phiếu của tuần đã chốt do máy lo (chữ ở cột Lệch chỗ nào, file Cuối tháng).
//  Phần D — (17/12, tệp 316) bù giờ quên chấm công: HRM có giờ vào, quên chấm ra → máy điền giờ ra phiếu ca web, giữ phạt 20.000đ, không có Hoàn lại.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_hrm_may (role=qlt: máy chạy được nhưng không tự Đồng ý; role=ql: bị chặn) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => (r ? r.querySelector(s) : null), $$ = (s, r = document) => (r ? [...r.querySelectorAll(s)] : []), txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  window.__ERR = window.__ERR || []; window.confirm = () => true; window.alert = (m) => window.__ERR.push(`alert: ${m}`);   // lỗi máy chủ hiện bằng alert → ghi lại để thấy
  const role = new URLSearchParams(location.search).get('role');
  const xong = () => out.push({ route: 'hrm_may ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  const loi = async (f) => { try { await f(); return ''; } catch (e) { return e.message || String(e); } };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const { docLuongHrm, HRM_CS, maGon } = await import('../js/bang_cong_hrm_tinh.js');
    let M = null; try { M = await import('../js/hrm_may.js'); } catch (e) { ok(false, `0. nạp mô-đun hrm_may.js: ${e.message}`); xong(); return; }
    const me = await rpc('app_me');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), month = day.slice(0, 7);
    const c7 = (d, n) => new Date(new Date(d + 'T00:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);
    const tu = c7(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));   // thứ Hai của tuần có ngày thử
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id && !['12', '14', 'NV01'].includes(String(e.code).toUpperCase()));
    const [H, A, B, K, J] = E, cs = T.branches[0].code, csH = HRM_CS[cs];   // J: đi làm, HRM khớp → dòng không có việc máy (16/12 bảng theo ngày)   // K: làm thêm x2 nhưng không có mã trên HRM → máy bỏ qua
    // ---- dựng: ca Sáng ngày thử đã chốt — H đi làm (làm thay A, x2), A nghỉ nhờ quản lý tìm, B bỏ ca phạt 200.000đ; tuần đã Chốt tuần
    const rep = { id: 931201, branch_id: T.branches[0].id, work_date: day, shift: 'Sáng', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: day };
    T.shift_reports.push(rep);
    [[H, 1], [A, 0], [B, 0], [K, 1]].forEach(([e, w], i) => T.shift_report_staff.push({ id: 931250 + i, report_id: rep.id, employee_id: e.id, source: 'lich', worked: w, time_in: w ? '06:45' : null, time_out: w ? '12:30' : null, absent_reason: w ? null : 'nghỉ', cash_paid: null }));
    T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
    const C = (id, o) => T.shift_covers.push({ id, report_id: rep.id, helper_name: null, hours: 5.75, x2: false, deduct_hours: 0, fine: 0, resolved_at: null, ...o });
    C(931211, { absent_id: A.id, reason: 'nho_ql', helper_id: H.id, x2: true, deduct_hours: 5.75 });
    C(931213, { absent_id: B.id, reason: 'bo_ca', helper_id: null, fine: 200000 });
    C(931215, { absent_id: null, reason: 'thieu_lich', helper_id: K.id, x2: true });
    T.cover_reviews[rep.id] = { set_at: `${day} 13:00:00`, ok_at: `${day} 13:00:00` };
    window.__BLN_CA = [H, K, J].filter(Boolean).map((e) => ({ e: e.id, code: e.code, name: e.name, d: day, cs, ca: 'Sáng', in: '06:45', out: '12:30', r: rep.id, gio: 5.75, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false }));
    T.hrm_tuan[tu] = { dang_chot: true, chot_luc: `${day} 00:00:00`, chot_boi: 'Chủ' };
    // ---- file Báo cáo lương HRM (đã đọc): H có lương giờ, A và B có mã trên HRM (ca ngày khác), chưa có phiếu, HRM chưa tự phạt B
    const dmy = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`, kia = day.slice(8) === '01' ? `${month}-02` : `${month}-01`;
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phụ cấp ca', 'Thực nhận', 'Nguồn', 'Người sửa', 'Ngày sửa', 'Lý do chỉnh sửa'];
    // o2: vao / ra = giờ vào / ra HRM ('' = quên check-in / check-out) · sua = quản lý sửa ca (chi tiết HRM 16/12)
    const caH = (e, d, muc = 20000, o2 = {}) => [dmy(d), 'T2', e.name, '00' + e.code, 'Bán thời gian', muc, 'Chính thức', muc, csH, 'Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', o2.vao ?? '06:44', o2.ra ?? '12:31', 5.75, Math.round(5.75 * muc), 0, 0, 0, 0, Math.round(5.75 * muc),
      o2.sua ? 'Quản lý bổ sung chấm công - Nhân viên quên checkout' : 'Nhân viên tự chấm công', o2.sua ? 'Quản Lý Thử' : null, o2.sua ? dmy(d) : null, o2.sua ? 'quên bấm ra' : null];
    const dauNg = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Số ca', 'Giờ tính lương', 'Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận'];
    const dauP = ['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Ngày áp dụng', 'Giá trị', 'Phạm vi', 'Ghi chú'];
    const fileL = (o = {}) => docLuongHrm({ 'Lương theo ca': [dauCa, caH(H, day, o.muc, { ra: o.raH, sua: o.suaH }), caH(A, kia), caH(B, kia), ...(J ? [caH(J, day)] : []), ...(o.them || [])],
      'Lương theo ngày': [dauNg, [dmy(day), 'T2', H.name, '00' + H.code, csH, 1, 5.75, 115000, 0, o.congH || 0, 0, 0, 115000 + (o.congH || 0)], ...(o.phatB ? [[dmy(day), 'T2', B.name, '00' + B.code, csH, 0, 0, 0, 0, 0, 200000, 0, -200000]] : [])],
      'Phiếu cộng tiền, trừ tiền': [dauP, ...(o.phieu || [])] });
    const datFile = (L, at) => { (window.__BCH_FILE = window.__BCH_FILE || {})[month] = { luong: { data: JSON.parse(JSON.stringify(L)), ten: 'Bao-cao-luong.xlsx', n: 1, at, by: 'Máy' } }; };
    datFile(fileL(), `${day} 08:31:00`);
    const nLog = (n) => (window.__LOG || []).filter((x) => x[1] === n), so = () => T.hrm_so.filter((s) => s.tu === tu), dong = (k) => so().find((s) => s.k === k && s.trang !== 'huy');
    const mine = (x) => [H.id, A.id, B.id].includes(Number(x.e ?? x.emp));
    // rà soát I3: tiện ích có mã máy riêng (chỉ một máy giữ lượt) · I2: máy chỉ làm khi đã Tính lại lương + lấy file sau khi hết tuần (nhật ký máy)
    const MAY = 'thu-may-a-0001', nkMoi = () => { for (const m of [...new Set([tu, c7(tu, 6)].map((d) => d.slice(0, 7)))]) T.hrm_nk.push(
      { id: 0, luc: `${c7(tu, 7)} 08:30:00`, loai: 'tinh_lai', thang: m, tu: null, ghi: 'thử', boi: 1 }, { id: 0, luc: `${c7(tu, 7)} 08:32:00`, loai: 'lay_file', thang: m, tu: null, ghi: 'thử', boi: 1 }); };
    if (role === 'ql') {
      ok(!!(await loi(() => M.napTuan(tu))), 'Q1. Quản lý: không nạp được số liệu tuần cho máy');
      ok(/quyền/i.test(await loi(() => M.viecMay({ may: MAY }))), 'Q2. Quản lý: máy chủ chặn lấy việc máy');
      location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi?xem=tuan'; await wait(() => $('#db-tuan') || ($('#root .card') && !$('#db-page')), 250); await sleep(500);
      ok(!$('[data-hm]') && !$('#hm-tulap'), 'Q3. Quản lý: không thấy khung Máy sửa trên HRM');
      location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${day}`; await wait(() => $('#bln-chu') || $('#bln-bang') || $('#root .card'), 250); await sleep(500);
      ok(!$('#bln-bang') && !$('.hm[data-hm]') && !$('tr.mayr'), 'Q4. Quản lý: không mở được Đối soát lương HRM, không thấy việc máy');
      xong(); return; }
    // ---- 1. số liệu tuần
    const N = await M.napTuan(tu), NV = N.viec.filter(mine);
    const vx = NV.find((v) => v.k === 'x2:931211'), vt = NV.find((v) => v.k === 'tru:931211'), vl = NV.find((v) => v.k === 'lich:931213');
    ok(NV.length === 3 && vx?.loai === 'cong' && vx.tien === 115000 && vt?.loai === 'tru' && vt.tien === 115000 && vl?.loai === 'lich' && vl.tien === 200000 && vl.ca === 'Sáng' && vl.cs === cs,
      '1. napTuan: tuần đã chốt có 3 việc — phiếu cộng x2 115.000, phiếu trừ nhờ quản lý tìm 115.000, thêm lịch bỏ ca');
    ok(Array.isArray(N.chuaFile) && !N.chuaFile.includes(month) && Array.isArray(N.bo) && Array.isArray(N.khop), '1b. napTuan trả chuaFile / bo / khop; tháng đã có file HRM không nằm trong chuaFile');
    ok(N.ngay && Object.keys(N.ngay).length === 7 && (N.ngay[day] || []).some((r) => r.e === H.id && r.hrm?.vao === '06:44') && N.tien && N.tien[month] && vx?.truoc?.thuc === 115000 && vx.truoc.cong === 0
      && vl?.truoc && vl.truoc.phat === 0 && Object.keys(vl.truoc).length === 7, `1c. (16/12) napTuan trả bảng ngày cả tuần, số HRM theo ngày, số trước của từng việc (${JSON.stringify(vx?.truoc)})`);
    // ---- 2. Chủ Đồng ý (Quản lý tổng không Đồng ý được → dựng sổ như Chủ đã Đồng ý)
    if (role === 'chu') await rpc('app_hrm_so_dong_y', { p_tu: tu, p_moi: NV, p_xoa: [] });
    else { ok(/Chỉ Chủ/.test(await loi(() => rpc('app_hrm_so_dong_y', { p_tu: tu, p_moi: NV, p_xoa: [] }))), '2a. Quản lý tổng: không Đồng ý được');
      NV.forEach((v, i) => T.hrm_so.push({ id: 801 + i, tu, k: v.k, loai: v.loai, nguon: v.nguon, emp: v.e, ma: v.ma, ten: v.ten, ngay: v.d, ca: v.ca, cs: v.cs, tien: v.tien, gc: v.gc, trang: 'cho', loi: null, co_san: false, dong_y_luc: `${day} 08:40:00`, dong_y_boi: 1, dong_y_may: false })); }
    ok(so().length === 3 && so().every((s) => s.trang === 'cho'), '2. sổ có 3 việc chờ máy');
    if (role === 'chu') ok(dong('x2:931211')?.truoc?.thuc === 115000, '2b. (tệp 314) sổ lưu số HRM trước khi máy làm');
    // ---- 3–7. máy lấy việc
    { const V0 = await M.viecMay({ may: MAY });
      ok(!V0.lich.length && !V0.phieu.length && (V0.bao || []).some((b) => /chờ file HRM/.test(b)) && so().every((s) => s.trang === 'cho'), '3a. (rà soát I2) file HRM chưa được Tính lại lương sau khi hết tuần → máy chưa làm, báo chờ file'); }
    nkMoi();
    { const Vb = await M.viecMay({ may: 'thu-may-b-0002' });
      ok(!Vb.lich.length && !Vb.phieu.length && (Vb.bao || []).some((b) => /Máy khác đang sửa HRM/.test(b)), '3b. (rà soát I3) máy thứ hai khi máy kia đang giữ lượt: không nhận việc'); }
    const V = await M.viecMay({ may: MAY }), L1 = V.lich?.[0], [fc, ft] = V.phieu || [];
    { const nb = L1 ? await M.batMay({ id: L1.id, may: MAY }) : 0; ok(nb === 1 && dong('lich:931213')?.thu_lan === 1, '3c. (rà soát I4) batMay: máy bắt đầu thêm lịch → đếm lần thử 1'); }
    ok(V.tu === tu && V.lich?.length === 1 && L1.them === true && L1.id === dong('lich:931213').id && L1.cs === csH && L1.tu === tu && L1.ngay === day && L1.ca === 'Ca Sáng' && L1.caGio === '06:45 - 12:30' && maGon(L1.ma) === maGon(B.code) && !!L1.ten,
      '3. viecMay: 1 lịch thêm — đúng chi nhánh HRM, tuần, ngày, hàng Ca Sáng 06:45 - 12:30, mã HRM người bỏ ca');
    ok(V.phieu?.length === 2 && fc.loai === 'cong' && ft.loai === 'tru' && fc.trang === 'plus' && ft.trang === 'minus' && fc.cs === csH && ft.cs === csH && fc.n === 1 && ft.n === 1
      && fc.ids?.[0] === dong('x2:931211').id && ft.ids?.[0] === dong('tru:931211').id && /--may\.xlsx$/.test(fc.ten) && /^Phiếu cộng tiền khác$/.test(fc.loaiPhieu) && /^Phiếu trừ tiền khác$/.test(ft.loaiPhieu),
      '4. viecMay: 2 file phiếu (cộng / trừ) của LHP, mỗi file 1 dòng, đúng mã sổ, đúng loại phiếu HRM');
    const XL = window.XLSX || (await (await import('../js/excel.js')).xlsx());
    const doc = (f) => { const wb = XL.read(Uint8Array.from(atob(f.base64), (c) => c.charCodeAt(0)), { type: 'array' }); return XL.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null, raw: true }); };
    // 16/12: HRM bắt buộc Email NV → viecMay chỉ trả dòng phiếu (dong), tiện ích đọc email ở Danh sách nhân viên HRM rồi web dựng file (filePhieuMay)
    ok(!fc?.base64 && fc?.dong?.length === 1 && fc.dong[0].id === fc.ids[0] && maGon(fc.dong[0].ma) === maGon(H.code) && ft?.dong?.length === 1 && maGon(ft.dong[0].ma) === maGon(A.code),
      '4b. viecMay: mỗi file phiếu kèm dòng sổ (mã HRM), chưa dựng file khi chưa có email');
    const NVH = { [fc?.dong?.[0]?.ma]: { ma: String(H.code), email: 'nv.h@vi.du', ten: 'Hrm H' }, [ft?.dong?.[0]?.ma]: { ma: String(A.code), email: 'nv.a@vi.du', ten: 'Hrm A' } };
    ok(/email của mã/.test(await loi(() => M.filePhieuMay({ dong: fc?.dong || [], nv: {} }))), '4c. filePhieuMay: HRM không có email của mã → không dựng file');
    const Fc = fc ? await M.filePhieuMay({ dong: fc.dong, nv: NVH }) : null, Ft = ft ? await M.filePhieuMay({ dong: ft.dong, nv: NVH }) : null;
    ok(Fc?.n === 1 && JSON.stringify(Fc.ids) === JSON.stringify(fc.ids) && Ft?.n === 1 && JSON.stringify(Ft.ids) === JSON.stringify(ft.ids), '4d. filePhieuMay: đúng số dòng, đúng mã sổ');
    { const rc = Fc ? doc(Fc) : [], rt = Ft ? doc(Ft) : [];
      ok(rc[1]?.[1] === 'nv.h@vi.du' && rc[1]?.[2] === 'Hrm H' && rt[1]?.[1] === 'nv.a@vi.du' && rt[1]?.[2] === 'Hrm A', '4e. file phiếu có Email NV + Họ tên NV như Danh sách nhân viên HRM');
      ok(rc.length === 2 && maGon(rc[1][0]) === maGon(H.code) && rc[1][3] === 'Ngày cụ thể' && rc[1][4] === dmy(day) && rc[1][7] === 'Cộng tiền' && Number(rc[1][8]) === 115000 && String(rc[1][9]).endsWith(` · M${dong('x2:931211').id}`),
        '5. file phiếu cộng: mã HRM, ngày cụ thể, Cộng tiền 115.000, ghi chú kết thúc bằng mã sổ');
      ok(rt.length === 2 && maGon(rt[1][0]) === maGon(A.code) && rt[1][7] === 'Trừ tiền' && Number(rt[1][8]) === 115000 && /Nghỉ nhờ quản lý tìm/.test(rt[1][9]) && String(rt[1][9]).endsWith(` · M${dong('tru:931211').id}`),
        '6. file phiếu trừ: người nghỉ, Trừ tiền 115.000, ghi chú nhờ quản lý tìm + mã sổ'); }
    ok(Array.isArray(V.xoaPhieu) && !V.xoaPhieu.length && JSON.stringify(V.thang) === JSON.stringify([month]) && Array.isArray(V.bao), '7. không có phiếu cần xoá; tháng cần tính lại = tháng của tuần');
    // ---- 8. tính lại lương chỉ khi tháng chưa Chốt tháng
    { const c1 = await M.choTinhLai(month); window.__LUONG = { ...(window.__LUONG || {}), [month]: { qua_han: true, mo: false } };
      const c2 = await M.choTinhLai(month), Vk = await M.viecMay({ may: MAY }); delete window.__LUONG[month];
      ok(c1?.duoc === true && c2?.duoc === false && /Chốt tháng/.test(c2.vi || ''), '8. choTinhLai: tháng chưa chốt → được; đã Chốt tháng → không, nói rõ vì sao');
      ok(!Vk.lich.length && !Vk.phieu.length && !Vk.xoaPhieu.length, '8b. tháng đã Chốt tháng: máy không có việc'); }
    // ---- 9. số liệu đổi sau khi Đồng ý (lương giờ HRM của người thay đổi → tiền x2 / trừ đổi)
    datFile(fileL({ muc: 22000 }), `${day} 09:00:00`);
    { const k0 = nLog('app_hrm_may_ket').length, V2 = await M.viecMay({ may: MAY });
      ok(V2.lich.length === 1 && !V2.phieu.length && dong('x2:931211').trang === 'cho' && dong('tru:931211').trang === 'cho' && nLog('app_hrm_may_ket').length === k0 && (V2.bao || []).some((b) => /số liệu đã đổi/i.test(b)),
        '9. số liệu đổi sau khi Đồng ý: máy không lập 2 phiếu cũ (giữ chờ, không ghi lỗi), vẫn thêm lịch, báo "số liệu đã đổi"'); }
    if (role === 'chu') {
      // ---- 10–14. "Từ nay tự lập không cần hỏi"
      await rpc('app_hrm_tu_lap', { p_bat: true });
      { const d0 = nLog('app_hrm_so_dong_y').length, V3 = await M.viecMay({ may: MAY }), dy = nLog('app_hrm_so_dong_y').slice(d0);
        ok(dy.length === 1 && dy[0][2].p_may === true && dy[0][2].p_tu === tu && dy[0][2].p_moi.length === 2 && dy[0][2].p_xoa.length === 2, `10. bật tự lập: máy tự Đồng ý (p_may) — huỷ 2 việc cũ, thêm 2 việc mới (thấy ${dy.length} lần: ${dy.map((x) => `${x[2].p_tu} may=${x[2].p_may} moi=${x[2].p_moi.length} xoa=${x[2].p_xoa.length}`).join('; ')})`);
        ok(V3.phieu.length === 2 && Number(V3.phieu[0].dong?.[0]?.tien) === 126500 && Number(V3.phieu[1].dong?.[0]?.tien) === 126500 && so().filter((s) => s.trang === 'huy').length === 2, '11. sau tự Đồng ý: 2 file phiếu số mới 126.500; 2 việc cũ "huỷ"'); }
      { const d1 = nLog('app_hrm_so_dong_y').length; await M.viecMay({ may: MAY }); ok(nLog('app_hrm_so_dong_y').length === d1, '12. tự lập: số liệu không đổi thì máy không Đồng ý thêm'); }
      T.hrm_tuan[tu].chot_luc = '2999-01-01 00:00:00'; datFile(fileL(), `${day} 09:30:00`);
      { const d1 = nLog('app_hrm_so_dong_y').length, V4 = await M.viecMay({ may: MAY });
        ok(nLog('app_hrm_so_dong_y').length === d1 && !V4.phieu.length && V4.lich.length === 1 && (V4.bao || []).some((b) => /Đồng ý lại/.test(b)), '13. tuần chốt lại sau lần Đồng ý trước: máy không tự Đồng ý, chờ anh'); }
      T.hrm_tuan[tu].chot_luc = `${day} 00:00:00`;
      const V5 = await M.viecMay({ may: MAY });
      ok(V5.phieu.length === 2 && Number(V5.phieu[0].dong?.[0]?.tien) === 115000 && V5.lich.length === 1, '13b. tự lập: số liệu về như cũ → máy tự Đồng ý lại 2 phiếu 115.000');
      for (const id of [...V5.lich.map((x) => x.id), ...V5.phieu.flatMap((f) => f.ids)]) await M.ketMay({ id, ok: true, may: MAY });
      ok(['x2:931211', 'tru:931211', 'lich:931213'].every((k) => dong(k)?.trang === 'da_lam'), '14. ketMay: 3 việc "đã làm"');
      datFile(fileL({ muc: 22000 }), `${day} 10:00:00`);
      { const d1 = nLog('app_hrm_so_dong_y').length, V6 = await M.viecMay({ soLai: true, may: MAY });
        ok(nLog('app_hrm_so_dong_y').length === d1 && !V6.phieu.length && !V6.xoaPhieu.length && (V6.bao || []).some((b) => /xoá trên HRM/.test(b)), '14b. tự lập: việc đã làm không còn đúng (phải xoá trên HRM) → máy không tự Đồng ý, chờ anh'); }
      datFile(fileL(), `${day} 10:05:00`); await rpc('app_hrm_tu_lap', { p_bat: false });
    } else {
      T.hrm_tu_lap = true; const d0 = nLog('app_hrm_so_dong_y').length, V3 = await M.viecMay({ may: MAY }); T.hrm_tu_lap = false;
      ok(nLog('app_hrm_so_dong_y').length === d0 && (V3.bao || []).some((b) => /tài khoản Chủ/.test(b)), '10. thẻ Milano là Quản lý tổng: đang bật tự lập nhưng máy không tự Đồng ý, báo cần tài khoản Chủ');
      datFile(fileL(), `${day} 10:05:00`);
      const V5 = await M.viecMay({ may: MAY }); for (const id of [...V5.lich.map((x) => x.id), ...V5.phieu.flatMap((f) => f.ids)]) await M.ketMay({ id, ok: true, may: MAY });
      ok(['x2:931211', 'tru:931211', 'lich:931213'].every((k) => dong(k)?.trang === 'da_lam'), '14. ketMay: 3 việc "đã làm"');
    }
    // ---- 15–17. lấy file HRM mới → sổ "đã thấy trên HRM"
    const idx = dong('x2:931211').id, idt = dong('tru:931211').id, idl = dong('lich:931213').id, tt = (id) => T.hrm_so.find((s) => s.id === id)?.trang;
    { const t0 = await M.thayMay(month); ok(t0?.thay === 0 && [idx, idt, idl].every((id) => tt(id) === 'da_lam'), '15. thayMay khi file HRM chưa có phiếu máy lập: sổ không đổi'); }
    datFile(fileL({ phatB: true, phieu: [['00' + H.code, H.name, 'Phiếu cộng tiền khác', 'Phiếu cộng tiền khác', dmy(day), 115000, csH, `x2 5,75 giờ ca Sáng · M${idx}`],
      ['00' + A.code, A.name, 'Phiếu trừ tiền khác', 'Phiếu trừ tiền khác', dmy(day), 115000, csH, `Nghỉ nhờ quản lý tìm · M${idt}`]] }), `${day} 11:00:00`);
    T.hrm_so.find((s) => s.id === idx).trang = 'cho';   // (rà soát C2) máy lập phiếu rồi báo web hỏng → dòng còn "chờ"
    { const t1 = await M.thayMay(month); ok(t1?.thay === 3 && [idx, idt, idl].every((id) => tt(id) === 'da_thay'), '16. thayMay: thấy 2 phiếu mang mã sổ (kể cả dòng còn "chờ" — máy lập rồi báo web hỏng) + HRM đã tự phạt ca bỏ → 3 việc "đã thấy trên HRM"'); }
    { const V7 = await M.viecMay({ may: MAY }); ok(!V7.lich.length && !V7.phieu.length && !V7.xoaPhieu.length, '17. HRM đã có đủ: máy không còn việc'); }
    // ---- 18–19. Chủ Hoàn lại → máy xoá phiếu theo mã sổ, gỡ lịch
    if (role === 'chu') {
      await rpc('app_hrm_so_hoan', { p_id: idx }); await rpc('app_hrm_so_hoan', { p_id: idl });
      const V8 = await M.viecMay({ may: MAY });
      ok(V8.xoaPhieu.length === 1 && V8.xoaPhieu[0].id === idx && V8.xoaPhieu[0].trang === 'plus' && V8.xoaPhieu[0].maSo === `M${idx}` && V8.xoaPhieu[0].ngay === day && maGon(V8.xoaPhieu[0].ma) === maGon(H.code)
        && V8.lich.length === 1 && V8.lich[0].them === false && V8.lich[0].id === idl && V8.lich[0].ca === 'Ca Sáng' && !V8.phieu.length, '18. Hoàn lại: máy xoá phiếu cộng theo mã sổ M…, gỡ lịch, không lập gì');
      await M.ketMay({ id: idx, ok: true, may: MAY }); await M.ketMay({ id: idl, ok: false, loi: 'Không thấy người trong ô lịch', may: MAY });
      ok(tt(idx) === 'da_hoan' && tt(idl) === 'loi_xoa', '19. ketMay: xoá xong → "đã hoàn lại"; gỡ lỗi → "xoá lỗi"');
      // 19b. máy đã xoá phiếu Chủ Hoàn lại, file mới không còn phiếu đó (HRM cũng chưa phạt ca bỏ): bật tự lập → máy KHÔNG lập lại
      datFile(fileL({ phieu: [['00' + A.code, A.name, 'Phiếu trừ tiền khác', 'Phiếu trừ tiền khác', dmy(day), 115000, csH, `Nghỉ nhờ quản lý tìm · M${idt}`]] }), `${day} 12:00:00`);
      T.hrm_tu_lap = true; { const d1 = nLog('app_hrm_so_dong_y').length, V = await M.viecMay({ soLai: true, may: MAY }); T.hrm_tu_lap = false;
        const gui = nLog('app_hrm_so_dong_y').slice(d1).flatMap((x) => (x[2]?.p_moi || []).map((v) => v.k));
        ok(!gui.includes('x2:931211') && !gui.includes('lich:931213') && !V.phieu.length && !V.lich.some((x) => x.them) && !T.hrm_so.some((x) => x.k === 'x2:931211' && x.trang === 'cho'),
          `19b. việc Chủ đã Hoàn lại (phiếu x2, lịch): file mới không còn thì máy tự lập cũng KHÔNG lập lại (gửi: ${gui.join(',') || 'không'})`); }
    } else ok(/Chỉ Chủ/.test(await loi(() => rpc('app_hrm_so_hoan', { p_id: idx }))), '18. Quản lý tổng: không Hoàn lại được');
    // ---- 20. nhật ký máy
    { const id = await M.nkMay({ loai: 'tinh_lai', thang: month, tu, ghi: 'Đã bấm Tính lại lương' }); ok(Number(id) > 0 && T.hrm_nk.some((n) => n.id === id && n.loai === 'tinh_lai' && n.thang === month && n.tu === tu), '20. nkMay: ghi nhật ký tính lại lương'); }
    // ---- 21. một tuần quá 60 việc → máy không làm tuần đó
    { const t2 = c7(tu, -7); T.hrm_tuan[t2] = { dang_chot: true, chot_luc: `${t2} 00:00:00`, chot_boi: 'Chủ' };
      for (let i = 0; i < 61; i++) T.hrm_so.push({ id: 990000 + i, tu: t2, k: `x2:${990000 + i}`, loai: 'cong', nguon: 'x2', emp: H.id, ma: '00' + H.code, ten: H.name, ngay: t2, ca: 'Sáng', cs, tien: 1000, gc: 'thử', trang: 'cho', co_san: false });
      const V9 = await M.viecMay({ may: MAY }); T.hrm_so = T.hrm_so.filter((s) => s.tu !== t2); delete T.hrm_tuan[t2];
      ok(!V9.phieu.some((f) => f.ids.some((id) => id >= 990000)) && !V9.lich.length && (V9.bao || []).some((b) => /quá 60/.test(b)), '21. một tuần quá 60 việc: máy không làm tuần đó, báo chờ anh'); }
    // ================= Phần B — Chốt tháng › Đối soát lương HRM: việc máy sửa HRM gộp vào bảng Theo ngày (anh Tiến chốt 16/12 tối: "Chốt, dòng con") =================
    // Mỗi việc máy là dòng xanh "└ Máy sửa HRM" ngay dưới người đó; thanh tuần (tích / Tích hết / cho máy làm / tự lập / sổ) trên bảng ngày; lịch tháng có gạch tuần đã chốt, "N việc máy", "N quên giờ".
    T.hrm_so = []; T.hrm_nk = []; T.hrm_tu_lap = false; T.hrm_tuan[tu] = { dang_chot: true, chot_luc: `${day} 00:00:00`, chot_boi: 'Chủ' }; datFile(fileL({ suaH: true }), `${day} 08:31:00`);
    const dd = (d) => `${d.slice(8)}/${d.slice(5, 7)}`, tuanNay = Array.from({ length: 7 }, (_, i) => c7(tu, i)), trongThang = (d) => d.slice(0, 7) === month;
    const moTrang = async (d = day) => { location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${d}`;
      await wait(() => $('#bln-bang') || $('#bln-loi') || $('#bln-chu'), 250); await wait(() => $(`#bln-bang .hm[data-hm="${tu}"] .hm-dau`) || $('#bln-may-chua'), 250); await sleep(300); };
    const khung = () => $(`#bln-bang .hm[data-hm="${tu}"]`), viecK = (k) => $(`#bln-bang tr.mayr[data-k="${k}"]`), dongNv = (e) => (e ? $(`#bln-bang tr[data-nv="${e.code}"]`) : null), dau = () => txt($('.hm-dau', khung()));
    const nutDy = () => $(`[data-mdongy="${tu}"]`, khung()), tich = (key) => $(`#bln-bang input[data-mtich="${key}"]`), demT = () => txt($('[data-tichn]', khung())), oNgay = (d) => $(`#bln-cal .bln-d[data-d="${d}"]`);
    // dòng người ngay trên một dòng con (bỏ qua các dòng con khác và dòng chi tiết HRM)
    const nguoiTren = (tr) => { let x = tr?.previousElementSibling; while (x && (x.classList.contains('mayr') || x.classList.contains('hctr'))) x = x.previousElementSibling; return x?.dataset.nv; };
    const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
    const khacTuan = tuanNay.find((d) => d !== day && trongThang(d)), ngoaiTuan = [c7(tu, 7), c7(tu, -1)].find(trongThang);
    await moTrang();
    ok(!!khung() && new RegExp(`Tuần ${dd(tu)} – ${dd(c7(tu, 6))} · Máy sửa trên HRM`).test(dau()) && /Chờ (anh|Chủ) tích · 2 phiếu \+ 1 lịch/.test(dau()),
      `B1. ngày thuộc tuần đã chốt: thanh tuần "Tuần … · Máy sửa trên HRM", nhãn "Chờ … tích · 2 phiếu + 1 lịch" (${dau()})`);
    { const cur = oNgay(day);
      ok(cur?.classList.contains('cur') && tuanNay.filter(trongThang).every((d) => oNgay(d)?.classList.contains('tc')) && (!ngoaiTuan || !oNgay(ngoaiTuan)?.classList.contains('tc')) && /^3 việc máy$/.test(txt($('.vm', cur))),
        `B1b. lịch tháng: ô ngày của tuần đã chốt có gạch xanh, ngày ngoài tuần không; ô ngày thử ghi "3 việc máy" (${txt(cur)})`);
      const nl = $(`button.hm-ngl[data-d="${day}"]`, khung());
      ok(/Việc máy của cả tuần/.test(txt(khung())) && nl && txt(nl) === `${dd(day)}: 3`, `B1c. thanh tuần đếm việc máy từng ngày của cả tuần, bấm được (${txt(nl)})`);
      const xH = viecK('x2:931211'), xA = viecK('tru:931211'), xB = viecK('lich:931213'), xK = viecK('x2:931215');
      ok(xH && nguoiTren(xH) === String(H.code) && xA && nguoiTren(xA) === String(A.code) && xB && nguoiTren(xB) === String(B.code) && xK && nguoiTren(xK) === String(K.code)
        && [xH, xA, xB, xK].every((x) => /└ Máy sửa HRM/.test(txt(x))) && /Máy bỏ qua/.test(txt(xK)) && /không có mã/.test(txt(xK)),
        `B2. mỗi việc máy là dòng con "└ Máy sửa HRM" ngay dưới đúng người; việc máy bỏ qua ghi lý do (${[xH, xA, xB, xK].map(nguoiTren).join(',')})`);
      ok(/\+115\.000đ/.test(txt(xH)) && /Phiếu cộng/.test(txt(xH)) && xH?.querySelector('.grn') && /−115\.000đ/.test(txt(xA)) && /Phiếu trừ/.test(txt(xA)) && xA?.querySelector('.red')
        && /Thêm lịch/.test(txt(xB)) && /HRM tự phạt 200\.000đ/.test(txt(xB)), 'B2b. từng việc: việc gì, số tiền ± (cộng xanh, trừ đỏ), thêm lịch → HRM tự phạt 200.000đ');
      const caK = xH?.closest('.bln-cuon')?.previousElementSibling, csK = $(`#bln-bang tr.cs[data-cs="${cs}"]`);
      ok(caK?.dataset.ca === 'Sáng' && /máy 3 việc/.test(txt(caK)) && /máy 3 việc/.test(txt(csK)), `B2c. tiêu đề Ca Sáng và dòng cơ sở ghi "máy 3 việc" (${txt(caK)})`);
      const rH = dongNv(H);
      ok(rH?.nextElementSibling?.classList.contains('hctr') && rH.nextElementSibling.nextElementSibling === xH && /Quản Lý Thử sửa/.test(txt(rH.nextElementSibling)), 'B2d. dòng con nằm ngay sau dòng chi tiết HRM của người đó');
      ok(!J || (dongNv(J) && !$$('#bln-bang tr.mayr').some((x) => x.dataset.mnv === String(J.code)) && /✓ khớp/.test(txt(dongNv(J)))), 'B2e. người khớp, không có việc máy: không có dòng con, "✓ khớp"');
      // số người ở tiêu đề ca + dòng cơ sở không đổi khi bật lọc (bài học 16/12: "0 người đi làm")
      const soNg = () => Object.fromEntries([...$$('#bln-bang .bln-ca[data-ca]').map((x) => [x.dataset.ca, (txt(x).match(/(\d+) người/) || [])[1]]),
        ...$$('#bln-bang tr.cs[data-cs]').map((x) => [`${x.closest('.bln-cuon')?.previousElementSibling?.dataset.ca}@${x.dataset.cs}`, (txt(x).match(/web ghi (\d+)/) || txt(x).match(/(\d+) người/) || [])[1]])]);
      const ngTruoc = soNg();
      ok(/Chỉ hiện dòng có việc máy/.test(txt($('#bln-chimay')?.closest('label'))), 'B2f0. có ô lọc "Chỉ hiện dòng có việc máy" cạnh "Chỉ hiện dòng lệch"');
      $('#bln-chimay')?.click(); await sleep(300);
      ok((!J || !dongNv(J)) && dongNv(H) && viecK('x2:931211') && $('#bln-chimay')?.checked, 'B2f. tích "Chỉ hiện dòng có việc máy": ẩn dòng không có việc máy');
      { const ngSau = soNg(), k = Object.keys(ngSau);
        ok(k.length > 0 && k.every((c) => ngSau[c] && ngSau[c] === ngTruoc[c]), `B2f2. bật lọc: tiêu đề ca và dòng cơ sở vẫn đếm đủ người (${JSON.stringify(ngTruoc)} → ${JSON.stringify(ngSau)})`); }
      $('#bln-chimay')?.click(); await sleep(300);
      if (khacTuan) { oNgay(khacTuan)?.click(); await wait(() => $('#bln-cal .bln-d.cur')?.dataset.d === khacTuan, 30); await sleep(300);
        ok(!viecK('x2:931211') && !!khung() && /Máy sửa trên HRM/.test(dau()), 'B2g. bấm ngày khác cùng tuần: hết dòng con của ngày thử, thanh tuần vẫn còn'); }
      if (khacTuan) { $(`button.hm-ngl[data-d="${day}"]`, khung())?.click(); await wait(() => viecK('x2:931211'), 50); await sleep(200);
        ok(!!viecK('x2:931211') && $('#bln-cal .bln-d.cur')?.dataset.d === day, 'B2g2. bấm ngày ở dòng "Việc máy của cả tuần": sang ngày đó'); }
      if (ngoaiTuan) { oNgay(ngoaiTuan)?.click(); await wait(() => $('#bln-cal .bln-d.cur')?.dataset.d === ngoaiTuan, 30); await sleep(300);
        ok(!$('#bln-bang .hm') && /chưa chốt — máy chưa sửa HRM/.test(txt($('#bln-may-chua'))) && !!$('#bln-may-chua [data-len-tuan]'),
          `B2h. ngày thuộc tuần chưa chốt: không có thanh tuần, một dòng "Tuần … chưa chốt — máy chưa sửa HRM" có nút lên khung Chốt tuần đầu trang (${txt($('#bln-may-chua'))})`); }
      oNgay(day)?.click(); await wait(() => viecK('x2:931211'), 50); await sleep(200);
      ok(!!viecK('x2:931211') && !!khung(), 'B2i. về lại ngày có việc'); }
    ok(/Bỏ ca: 1 ca HRM chưa có lịch → máy thêm lịch/.test(txt(khung())) && !/\b0 ca\b/.test(txt(khung())), 'B4. thanh tuần: dòng tóm tắt bỏ ca (không ghi phần 0 ca)');
    ok(/Máy chờ file HRM tháng/.test(txt($('[data-cho-file]', khung()))), 'B4b. (rà soát I2) file HRM chưa được tính lại sau khi hết tuần: thanh tuần nhắc máy chờ file');
    nkMoi(); await moTrang();
    ok(!!khung() && !$('[data-cho-file]', khung()), 'B4c. đã tính lại + lấy file sau khi hết tuần: hết dòng nhắc');
    datFile(fileL({ raH: '' }), `${day} 08:32:00`); await moTrang();
    ok(/^1 quên giờ$/.test(txt($('.qg', oNgay(day)))) && /Thiếu check out/.test(txt(dongNv(H))) && !/thiếu giờ ra/.test(txt(dongNv(H))), `B4d. ca HRM Thiếu check out: ô ngày ghi đỏ "1 quên giờ", dòng ghi lệch (${txt(oNgay(day))})`);
    datFile(fileL({ suaH: true }), `${day} 08:31:00`); T.hrm_nk = []; await moTrang();
    if (role === 'chu') {
      ok(nutDy()?.disabled && /Đã tích 0 \/ 3 việc/.test(demT()) && tich('m:x2:931211') && tich('m:tru:931211') && tich('m:lich:931213') && !tich('m:x2:931215') && /Tích hết/.test(txt($('[data-mtichhet]', khung())))
        && /Cho máy làm việc này/.test(txt(tich('m:x2:931211')?.closest('label'))), `B5. Chủ: mỗi việc một ô "Cho máy làm việc này" ở dòng con (việc máy bỏ qua không có), nút "Cho máy làm các việc đã tích" khoá khi chưa tích (${demT()})`);
      if (khacTuan) { oNgay(khacTuan)?.click(); await sleep(300); oNgay(day)?.click(); await wait(() => tich('m:x2:931211'), 50); await sleep(200); }   // đổi ngày rồi về: vẫn tích được
      tich('m:x2:931211')?.click(); await sleep(200);
      ok(/Đã tích 1 \/ 3 việc/.test(demT()) && nutDy() && !nutDy().disabled && /Cho máy làm các việc đã tích/.test(txt(nutDy())), `B5b. tích 1 việc: đếm 1 / 3, mở nút (${demT()})`);
      const d0 = nLog('app_hrm_so_dong_y').length; nutDy()?.click(); await wait(() => nLog('app_hrm_so_dong_y').length > d0 && /1 phiếu \+ 1 lịch/.test(dau()), 60); await sleep(300);
      const dy = nLog('app_hrm_so_dong_y').slice(d0)[0]?.[2];
      ok(dy && dy.p_tu === tu && dy.p_moi.map((v) => v.k).join(',') === 'x2:931211' && dy.p_moi[0].truoc?.thuc === 115000 && Array.isArray(dy.p_xoa) && !dy.p_xoa.length && Array.isArray(dy.p_lai) && !dy.p_lai.length && !dy.p_may,
        `B6. chỉ gửi việc đã tích, kèm số HRM trước khi máy làm; không làm lại việc lỗi nào (${JSON.stringify(dy && { moi: dy.p_moi.map((v) => v.k), lai: dy.p_lai })})`);
      ok(/Chờ máy làm/.test(txt(viecK('x2:931211'))) && !tich('m:x2:931211') && tich('m:tru:931211') && /Chờ anh tích · 1 phiếu \+ 1 lịch/.test(dau()), `B6b. việc đã cho làm: "Chờ máy làm", hết ô tích; còn 2 việc chờ tích (${dau()})`);
      $('[data-mtichhet]', khung())?.click(); await sleep(300);
      ok(/Đã tích 2 \/ 2 việc/.test(demT()) && tich('m:tru:931211')?.checked && tich('m:lich:931213')?.checked, `B6c. Tích hết: tích mọi việc còn chờ (${demT()})`);
      const d1 = nLog('app_hrm_so_dong_y').length; nutDy()?.click(); await wait(() => /Chờ máy làm · 3 việc/.test(dau()), 60); await sleep(300);
      const dy2 = nLog('app_hrm_so_dong_y').slice(d1)[0]?.[2];
      ok(dy2 && dy2.p_moi.map((v) => v.k).sort().join(',') === 'lich:931213,tru:931211' && !nutDy() && !$('.hm-tichbar', khung()) && /Chờ máy làm · 3 việc/.test(dau()), `B7. gửi 2 việc còn lại; xong thì "Chờ máy làm · 3 việc", hết nút (${dau()} · gửi ${nLog('app_hrm_so_dong_y').length - d1} lần)`);
    } else {
      ok(!nutDy() && !$('#bln-bang input[data-mtich]') && !$('#bln-bang [data-mhoan]') && /Chờ Chủ tích/.test(txt(khung())) && /Chờ Chủ tích/.test(txt(viecK('x2:931211'))), 'B5. Quản lý tổng: thấy dòng con, không có ô tích / nút, ghi chờ Chủ tích');
      NV.forEach((v, i) => T.hrm_so.push({ id: 811 + i, tu, k: v.k, loai: v.loai, nguon: v.nguon, emp: v.e, ma: v.ma, ten: v.ten, ngay: v.d, ca: v.ca, cs: v.cs, tien: v.tien, gc: v.gc, trang: 'cho', loi: null, co_san: false, dong_y_luc: `${day} 08:40:00`, dong_y_boi: 1, dong_y_may: false, truoc: v.truoc }));
    }
    // máy làm xong (đã lập) rồi lấy file mới mà chưa thấy → đỏ
    so().forEach((s) => Object.assign(s, { trang: 'da_lam', lam_luc: `${day} 00:00:01` })); T.hrm_nk.push({ id: 61, luc: `${day} 23:59:59`, loai: 'lay_file', thang: month, tu: null, ghi: 'Lấy file HRM mới', boi: 1 });
    await moTrang();
    ok(/chưa thấy trên HRM/.test(txt(viecK('x2:931211'))) && viecK('x2:931211')?.querySelector('.tw-tt.chua') && viecK('x2:931211')?.classList.contains('l'), 'B8. việc đã lập mà lần lấy file sau vẫn chưa thấy → dòng con đỏ "chưa thấy trên HRM"');
    if (role === 'chu') {   // việc lỗi: ô tích riêng, chỉ làm lại việc đã tích
      const sx = dong('x2:931211'); Object.assign(sx, { trang: 'loi', loi: 'HRM báo 0 dòng hợp lệ' }); await moTrang();
      ok(tich(`l:${sx.id}`) && /Cho máy làm lại/.test(txt(tich(`l:${sx.id}`)?.closest('label'))) && /Lỗi: HRM báo 0 dòng hợp lệ/.test(txt(viecK('x2:931211'))) && /làm lại 1/.test(dau()), `B8b. việc lỗi: ô tích "Cho máy làm lại", nhãn thanh tuần đếm việc lỗi (${dau()})`);
      tich(`l:${sx.id}`)?.click(); await sleep(200); const d2 = nLog('app_hrm_so_dong_y').length; nutDy()?.click(); await wait(() => dong('x2:931211')?.trang === 'cho', 60); await sleep(300);
      const dy3 = nLog('app_hrm_so_dong_y').slice(d2)[0]?.[2];
      ok(dy3 && !dy3.p_moi.length && JSON.stringify(dy3.p_lai) === JSON.stringify([sx.id]) && dong('x2:931211').trang === 'cho', `B8c. tích việc lỗi rồi bấm: chỉ làm lại đúng việc đó (${JSON.stringify(dy3?.p_lai)})`);
      Object.assign(dong('x2:931211'), { trang: 'da_lam', lam_luc: `${day} 00:00:01` });
    }
    datFile(fileL({ phatB: true, congH: 115000, suaH: true, phieu: [['00' + H.code, H.name, 'Phiếu cộng tiền khác', 'Phiếu cộng tiền khác', dmy(day), 115000, csH, `x2 · M${dong('x2:931211').id}`],
      ['00' + A.code, A.name, 'Phiếu trừ tiền khác', 'Phiếu trừ tiền khác', dmy(day), 115000, csH, `nghỉ · M${dong('tru:931211').id}`]] }), `${day} 11:00:00`);
    await M.thayMay(month); await moTrang();
    const ix = dong('x2:931211').id;
    ok(/✓ Đã lập .* · đã thấy trên HRM/.test(txt(viecK('x2:931211'))) && /✓ Đã thêm lịch .* · HRM đã phạt 200\.000đ/.test(txt(viecK('lich:931213'))) && /Đã làm 3/.test(dau()) && viecK('x2:931211')?.classList.contains('c'),
      'B9. sau khi thấy trên HRM: dòng con xanh "✓ Đã lập … · đã thấy trên HRM", lịch "HRM đã phạt 200.000đ", nhãn "Đã làm 3"');
    { const lx = $('.hm-ls', viecK('x2:931211')), lb = $('.hm-ls', viecK('lich:931213'));
      ok(/phiếu cộng 0 → 115\.000đ/.test(txt(lx)) && /thực nhận 115\.000 → 230\.000đ/.test(txt(lx)), `B9c. lịch sử trước → sau của phiếu cộng ngay ở dòng con (${txt(lx)})`);
      ok(/phạt 0 → 200\.000đ/.test(txt(lb)) && /thực nhận 0 → -200\.000đ/.test(txt(lb)), `B9d. lịch sử thêm lịch: phạt 0 → 200.000đ (${txt(lb)})`); }
    { const k = txt(khung()); ok(/Bỏ ca: HRM đã tự phạt 1 ca ✓/.test(k) && !/chưa có lịch → máy thêm lịch/.test(k) && !/có sẵn/.test(k), 'B9b. tóm tắt sau khi máy làm: "HRM đã tự phạt 1 ca ✓", không còn "chưa có lịch", không gọi phiếu máy lập là "có sẵn"'); }
    { const sd = $(`[data-so="${tu}"]`, khung()); ok(sd && /Sổ các việc máy đã sửa trên HRM tuần này \(4 dòng\)/.test(txt(sd.querySelector('summary'))) && txt(sd).includes(`mã M${ix}`) && /Lấy file HRM mới/.test(txt(sd)) && /phiếu cộng 0 → 115\.000đ/.test(txt(sd)),
      'B10. Sổ các việc máy đã sửa trên HRM tuần này: 3 việc (có mã sổ, trước → sau) + nhật ký lấy file'); }
    if (role === 'chu') {
      const h = $(`#bln-bang [data-mhoan="${ix}"]`); ok(!!h && !!$(`#bln-bang [data-mhoan="${dong('lich:931213').id}"]`) && viecK('x2:931211')?.contains(h), 'B11. Chủ thấy nút Hoàn lại ở dòng con của việc đã làm');
      const h0 = nLog('app_hrm_so_hoan').length; h?.click(); await wait(() => /Chờ máy xoá phiếu/.test(txt(viecK('x2:931211'))), 60); await sleep(300);
      ok(nLog('app_hrm_so_hoan').slice(h0).some((x) => Number(x[2].p_id) === ix) && /Chờ máy xoá phiếu trên HRM/.test(txt(viecK('x2:931211'))) && /Chờ máy làm · 1 việc/.test(dau()), 'B12. Hoàn lại: gửi đúng việc, dòng con "Chờ máy xoá phiếu trên HRM"');
      Object.assign(T.hrm_so.find((x) => x.id === ix), { trang: 'da_hoan', xoa_luc: `${day} 12:00:00` });   // máy đã xoá phiếu, lấy file mới không còn phiếu đó
      datFile(fileL({ phatB: true, phieu: [['00' + A.code, A.name, 'Phiếu trừ tiền khác', 'Phiếu trừ tiền khác', dmy(day), 115000, csH, `nghỉ · M${dong('tru:931211').id}`]] }), `${day} 12:01:00`);
      await moTrang();
      ok(!nutDy() && !tich('m:x2:931211') && !/Chờ anh tích/.test(dau()) && /Đã hoàn lại/.test(txt(viecK('x2:931211'))) && $$('#bln-bang tr.mayr[data-k="x2:931211"]').length === 1,
        `B12b. máy đã xoá phiếu Chủ Hoàn lại: việc đó không hiện lại thành việc chờ tích, không có nút (nhãn: ${dau()})`);
      const cb = $('#hm-tulap', khung()); ok(cb && !cb.checked, 'B13. Chủ thấy ô "Từ nay tự lập không cần hỏi" ở thanh tuần (đang tắt)');
      cb?.click(); await wait(() => $('#hm-tulap')?.checked, 60); await sleep(300);
      ok(T.hrm_tu_lap === true && $('#hm-tulap')?.checked && nLog('app_hrm_tu_lap').some((x) => x[2].p_bat === true), 'B14. tích "Từ nay tự lập": máy chủ bật tự lập, ô giữ dấu tích');
      $('#hm-tulap')?.click(); await wait(() => $('#hm-tulap') && !$('#hm-tulap').checked, 60); await sleep(300); ok(T.hrm_tu_lap === false, 'B15. bỏ tích: tắt tự lập');
    } else ok(!$('#bln-bang [data-mhoan]') && !$('#hm-tulap'), 'B11. Quản lý tổng: không có Hoàn lại, không có ô tự lập');
    // 61 việc chờ (việc không còn đúng phải huỷ): mỗi việc một ô; tích quá 60 → khoá nút
    for (let i = 0; i < 61; i++) T.hrm_so.push({ id: 980000 + i, tu, k: `x2:${980000 + i}`, loai: 'cong', nguon: 'x2', emp: H.id, ma: '00' + H.code, ten: H.name, ngay: day, ca: 'Sáng', cs, tien: 1000, gc: 'thử', trang: 'cho', co_san: false });
    await moTrang();
    if (role === 'chu') {
      ok(tich('x:980000') && /tối đa 60 việc/.test(txt($('.hm-tichbar', khung()))), 'B16. 61 việc chờ: mỗi việc một ô tích, nhắc mỗi lần tối đa 60 việc');
      $('[data-mtichhet]', khung())?.click(); await sleep(300);
      ok(nutDy()?.disabled && /quá 60/i.test(txt($('.hm-tichbar', khung()))), `B16b. Tích hết 61 việc: khoá nút, báo quá 60 việc một lần (${txt($('.hm-tichbar', khung()))})`);
    } else ok(!nutDy() && /Chờ Chủ tích/.test(dau()), 'B16. Quản lý tổng: 61 việc chờ Chủ tích, không có nút');
    T.hrm_so = T.hrm_so.filter((s) => s.id < 980000);
    await moTrang(); { const sd = $(`[data-so="${tu}"]`, khung()); if (sd) sd.open = true; await sleep(200); tran('B17. thanh tuần + bảng + sổ mở'); }
    // nạp số liệu tuần lỗi (napTuan chặt): thanh tuần báo lỗi, không có nút / dòng con
    window.__BCH_FILE_CU = true; await moTrang(); delete window.__BCH_FILE_CU;
    ok(/Không tính được việc máy sửa/.test(txt(khung())) && !nutDy() && !$('#bln-bang tr.mayr'), `B19. nạp số liệu tuần lỗi: thanh tuần báo lỗi, không có nút, không có dòng con (${txt(khung()).slice(0, 120)})`);
    // khung Chốt tuần đầu trang (16/12 tối, anh chọn "Sang Đối soát lương HRM"): không có khung máy; tuần đã chốt có đường "Xem việc máy" tới đúng thứ Hai
    location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${month}`; await wait(() => $(`#bln-tuan [data-tuan="${tu}"]`), 250); await sleep(400);
    { const a = $(`#bln-tuan [data-tuan="${tu}"] a[data-may-den]`);
      ok(!$('#bln-tuan [data-hm]') && !$('#bln-tuan .hm') && !$('#bln-tuan #hm-tulap') && a && a.getAttribute('href') === `#/quan-ly/chot-thang/luong-ngay?thang=${tu.slice(0, 7)}&ngay=${tu}` && /Xem việc máy/.test(txt(a)),
        `B18. khung Chốt tuần: không có khung máy, tuần đã chốt có đường "Xem việc máy" (${a?.getAttribute('href')})`);
      a?.click(); await wait(() => khung() && $('.hm-dau', khung()), 250); await sleep(300);
      ok(!!khung() && $('#bln-cal .bln-d.cur')?.dataset.d === tu, 'B18b. bấm đường dẫn: đúng thứ Hai của tuần, có thanh tuần'); }
    // ================= Phần C — Bảng lương theo ngày: phiếu x2 / trừ / phạt của tuần đã chốt do máy lo (spec ý 8, Review Focus 4) =================
    T.hrm_so = []; T.hrm_nk = []; T.hrm_tu_lap = false; T.hrm_tuan[tu] = { dang_chot: true, chot_luc: `${day} 00:00:00`, chot_boi: 'Chủ' }; datFile(fileL(), `${day} 08:31:00`);
    window.__BCH_XONG = window.__BCH_XONG || {}; window.__BCH_XONG[month] = ['dx2:931211', 'dtru:931211', 'dphat:931213', 'dx2:931215'];   // anh đã tích "đồng ý lập" từ trước khi có máy
    const moBl = async () => { location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${day}`;
      await wait(() => $('#bln-bang') || $('#bln-loi') || $('#bln-chu'), 250); await wait('#bln-cuoiw', 100); await sleep(500); };
    const mayO = (k) => $(`#bln-bang [data-may="${k}"]`), oDy = (k) => $(`#bln-bang input[data-dy="d${k}"]`);
    await moBl();
    ok(mayO('x2:931211') && txt(mayO('x2:931211')) === 'Máy sẽ lập khi anh tích ở dòng Máy sửa HRM ↓' && !oDy('x2:931211'), `C1. tuần đã chốt: phiếu x2 không còn ô "đồng ý lập", ghi "Máy sẽ lập khi anh tích ở dòng Máy sửa HRM ↓" (${txt(mayO('x2:931211'))})`);
    ok(/Máy sẽ lập khi anh tích ở dòng Máy sửa HRM ↓/.test(txt(mayO('tru:931211'))) && !oDy('tru:931211') && /Máy sẽ thêm lịch khi anh tích ở dòng Máy sửa HRM ↓/.test(txt(mayO('phat:931213'))) && !oDy('phat:931213'),
      'C2. phiếu trừ nhờ quản lý tìm + bỏ ca HRM chưa có lịch: chữ máy, không có ô tích');
    ok(oDy('x2:931215') && oDy('x2:931215').checked && /Máy bỏ qua/.test(txt(mayO('x2:931215'))), 'C3. phiếu máy bỏ qua (không có mã trên HRM): vẫn có ô "đồng ý lập" (đã tích giữ nguyên) + lý do');
    ok(!$('#bln-x-so') && /3 phiếu tuần đã Chốt tuần do máy lập trên HRM/.test(txt($('#bln-x-bo'))), `C4. (Review Focus 4) phiếu đã tích từ trước của tuần đã chốt không vào file Cuối tháng (${txt($('#bln-x-bo'))})`);
    { $('#bln-xem-phieu')?.click(); await wait('#bln-pt', 60); await sleep(300);
      ok($('#bln-pt') && !$('#bln-pt tr[data-pt-k="x2:931211"]') && !$('#bln-pt tr[data-pt-k="phat:931213"]') && $('#bln-pt tr[data-pt-k="x2:931215"]') && /3 phiếu của tuần đã Chốt tuần do máy lập trên HRM/.test(txt($('#bln-pt-may'))),
        'C5. thẻ Phiếu sẽ tải: không còn phiếu máy lập, có dòng nhắc; phiếu máy bỏ qua vẫn ở đó'); }
    // máy đã làm (chưa lấy file mới): chữ trạng thái theo sổ
    const soL = (id, k, loai, tien, trang, o = {}) => T.hrm_so.push({ id, tu, k, loai, nguon: k.split(':')[0], emp: 0, ma: '', ten: '', ngay: day, ca: 'Sáng', cs, tien, gc: '', trang, loi: null, co_san: false, lam_luc: `${day} 08:41:00`, ...o });
    soL(821, 'x2:931211', 'cong', 115000, 'da_lam'); soL(822, 'tru:931211', 'tru', 115000, 'loi', { loi: 'HRM báo 0 dòng hợp lệ' }); soL(823, 'lich:931213', 'lich', 200000, 'da_lam');
    await moBl(); const dm5 = `${day.slice(8)}/${day.slice(5, 7)}`;
    ok(txt(mayO('x2:931211')) === `✓ Máy đã lập trên HRM ${dm5} 08:41` && txt(mayO('phat:931213')) === `✓ Máy đã thêm lịch ${dm5} 08:41` && /^Máy lỗi: HRM báo 0 dòng hợp lệ/.test(txt(mayO('tru:931211'))) && mayO('tru:931211').classList.contains('do') && !!oDy('tru:931211'),
      'C6. sau khi máy làm: "✓ Máy đã lập trên HRM dd/mm hh:mm", "✓ Máy đã thêm lịch …", lỗi đỏ kèm ô tích (rà soát I5: máy lỗi thì anh tự lập như cũ)');
    T.hrm_tuan[tu].dang_chot = false; await moBl();
    ok(!oDy('x2:931211') && /✓ Máy đã lập trên HRM/.test(txt(mayO('x2:931211'))) && !oDy('phat:931213'), 'C7. tuần mở lại mà máy đã lập trên HRM: vẫn ghi "✓ Máy đã lập", không trả ô tích (tránh lập hai lần)');
    ok(/đã mở lại — máy không làm thêm/.test(txt($('#bln-may-chua'))) && !$('#bln-bang .hm'), `C7b. tuần đã mở lại mà sổ có việc máy: dòng "Tuần … đã mở lại — máy không làm thêm", không có thanh tuần (${txt($('#bln-may-chua'))})`);
    T.hrm_so = []; await moBl();
    ok(oDy('x2:931211')?.checked && oDy('tru:931211')?.checked && !mayO('x2:931211') && /3 phiếu đã tích/.test(txt($('#bln-x-so'))), 'C8. tuần chưa chốt, máy chưa làm gì: ô "đồng ý lập" như cũ, phiếu đã tích vào file');
    T.hrm_tuan[tu].dang_chot = true; await moBl();
    { const rong = $$('#root *').filter((x) => x.getBoundingClientRect().right > innerWidth + 1 && !x.closest('.bln-cuon, .bln-cal')).slice(0, 4).map((x) => `${x.tagName.toLowerCase()}${x.id ? '#' + x.id : ''}.${[...x.classList].join('.')}`).join(' ');
      ok(document.documentElement.scrollWidth <= innerWidth + 1, `C9. bảng lương theo ngày: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth}${rong ? ' · rộng: ' + rong : ''})`); }
    // ================= Phần D — bù giờ quên chấm công (bước 2, anh Tiến chốt 17/12/2026, tệp 316) =================
    // G đi làm ca Sáng ngày thử, phiếu ca 06:45 – 12:35, HRM có giờ vào 06:55 mà quên chấm ra → máy điền 12:35, tích phạt quên check-out (giữ 20.000đ).
    // G2 quên chấm ra mà phiếu ca chưa có giờ ra → máy bỏ qua, ghi lý do.
    { const G = E[5], G2 = E[6];
      if (!G) ok(false, 'D0. dữ liệu thử thiếu nhân viên thứ 6');
      else {
        T.hrm_so = []; T.hrm_nk = []; T.hrm_tu_lap = false; T.hrm_tuan[tu] = { dang_chot: true, chot_luc: `${day} 00:00:00`, chot_boi: 'Chủ' }; window.__BCH_XONG[month] = [];
        [[G, '12:35'], ...(G2 ? [[G2, null]] : [])].forEach(([e, ra], i) => {
          T.shift_report_staff.push({ id: 931260 + i, report_id: rep.id, employee_id: e.id, source: 'lich', worked: 1, time_in: '06:45', time_out: ra, absent_reason: null, cash_paid: null });
          window.__BLN_CA.push({ e: e.id, code: e.code, name: e.name, d: day, cs, ca: 'Sáng', in: '06:45', out: ra || '', r: rep.id, gio: 5.75, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false }); });
        const fG = (ra) => fileL({ them: [caH(G, day, 20000, { vao: '06:55', ra }), ...(G2 ? [caH(G2, day, 20000, { vao: '06:50', ra: '' })] : [])] });
        datFile(fG(''), `${day} 08:31:00`); nkMoi();
        const kG = `gio:${rep.id}:${G.id}`, dG = () => dong(kG), kG2 = G2 ? `gio:${rep.id}:${G2.id}` : '';
        M.quenNho(); const NG = await M.napTuan(tu), vG = NG.viec.find((v) => v.k === kG);   // napTuan nhớ số tháng tới khi quenNho()
        ok(vG && vG.loai === 'gio' && vG.nguon === 'quen' && vG.gio?.ben === 'ra' && vG.gio.gio === '12:35' && vG.gio.cu === '06:55' && vG.tien === 20000 && (!G2 || NG.bo.some((b) => b.k === kG2 && /chưa có giờ ra/.test(b.vi))),
          `D0. napTuan: ca quên chấm ra → việc bù giờ ra 12:35; ca phiếu chưa có giờ ra → máy bỏ qua (${JSON.stringify(vG?.gio)})`);
        await moTrang();
        { const x = viecK(kG), x2 = kG2 && viecK(kG2);
          ok(x && nguoiTren(x) === String(G.code) && /└ Máy sửa HRM/.test(txt(x)) && /Bù giờ ra 12:35/.test(txt(x)) && /giữ phạt quên chấm ra 20\.000đ/.test(txt(x)) && !/[+−]\d/.test(txt(x)) && !x.querySelector('.grn, .red'),
            `D1. dòng con dưới đúng người: "Bù giờ ra 12:35", giữ phạt quên chấm ra 20.000đ, không có ± tiền (${txt(x)})`);
          ok(/1 bù giờ/.test(dau()) && (!G2 || (x2 && nguoiTren(x2) === String(G2.code) && /Máy bỏ qua/.test(txt(x2)) && /Bù giờ/.test(txt(x2)) && /chưa có giờ ra/.test(txt(x2)))),
            `D1b. thanh tuần đếm "1 bù giờ"; ca phiếu chưa có giờ ra: "Máy bỏ qua" + lý do (${dau()} | ${txt(x2)})`); }
        if (role === 'chu') {
          ok(!!tich(`m:${kG}`) && (!G2 || !tich(`m:${kG2}`)), 'D2a. Chủ: việc bù giờ có ô tích, việc máy bỏ qua thì không');
          tich(`m:${kG}`)?.click(); await sleep(200);
          const d0 = nLog('app_hrm_so_dong_y').length; nutDy()?.click(); await wait(() => nLog('app_hrm_so_dong_y').length > d0 && dG()?.trang === 'cho', 60); await sleep(300);
        } else {
          ok(!tich(`m:${kG}`) && /Chỉ Chủ/.test(await loi(() => rpc('app_hrm_so_dong_y', { p_tu: tu, p_moi: [vG], p_xoa: [] }))), 'D2a. Quản lý tổng: không có ô tích, không Đồng ý được');
          T.hrm_so.push({ id: 851, tu, k: vG.k, loai: 'gio', nguon: 'quen', emp: vG.e, ma: vG.ma, ten: vG.ten, ngay: vG.d, ca: vG.ca, cs: vG.cs, tien: vG.tien, gc: vG.gc, gio: vG.gio, trang: 'cho', loi: null, co_san: false,
            dong_y_luc: `${day} 08:40:00`, dong_y_boi: 1, dong_y_may: false, thu_lan: 0 }); }
        ok(dG()?.trang === 'cho' && dG().loai === 'gio' && dG().gio?.ben === 'ra' && dG().gio.gio === '12:35' && dG().gio.cu === '06:55', `D2. sổ có việc bù giờ chờ máy, kèm giờ (${JSON.stringify(dG()?.gio)})`);
        const V = await M.viecMay({ may: MAY }), g0 = V.gio?.[0];
        ok(V.tu === tu && V.gio?.length === 1 && g0.id === dG().id && g0.ben === 'ra' && g0.gio === '12:35' && g0.cu === '06:55' && g0.caHrm === 'Ca Sáng' && g0.maSo === `M${dG().id}` && g0.cs === csH && g0.ngay === day
          && maGon(g0.ma) === maGon(G.code) && !V.lich.length && !V.phieu.length && JSON.stringify(V.thang) === JSON.stringify([month]), `D3. viecMay: 1 việc bù giờ — đúng chi nhánh HRM, ngày, mã, bên, giờ điền, giờ đang có, ca HRM, mã sổ (${JSON.stringify(g0)})`);
        const nb = g0 ? await M.batMay({ id: g0.id, may: MAY }) : 0; if (g0) await M.ketMay({ id: g0.id, ok: true, may: MAY });
        await moTrang();
        { const x = viecK(kG);
          ok(nb === 1 && dG()?.trang === 'da_lam' && x && /Đã bù giờ/.test(txt(x)) && !x.querySelector('[data-mhoan]') && /không hoàn lại/.test(txt(x)) && !tich(`m:${kG}`),
            `D4. máy báo xong: "Đã bù giờ", không có nút Hoàn lại (ghi rõ không hoàn lại được), không thành việc mới (${txt(x)})`); }
        ok(new RegExp(role === 'chu' ? 'không hoàn lại' : 'Chỉ Chủ').test(await loi(() => rpc('app_hrm_so_hoan', { p_id: dG().id }))) && dG().trang === 'da_lam',
          `D5. Hoàn lại việc bù giờ đã làm: máy chủ từ chối${role === 'chu' ? ' (không hoàn lại được)' : ' (chỉ Chủ)'}`);
        datFile(fG('12:35'), `${day} 11:30:00`);
        { const t = await M.thayMay(month); ok(t?.thay === 1 && dG()?.trang === 'da_thay', `D6. file HRM mới có giờ ra 12:35 → sổ "đã thấy trên HRM" (${JSON.stringify(t)})`); }
        await moTrang();
        { const x = viecK(kG), so = $(`details[data-so="${tu}"]`, khung());
          ok(x && /đã thấy trên HRM/.test(txt(x)) && !x.querySelector('[data-mhoan]') && so && /Bù giờ ra 12:35/.test(txt(so)) && !/Bù giờ ra 12:35 [+−]/.test(txt(so)),
            `D6b. dòng con "đã thấy trên HRM"; sổ các việc máy ghi "Bù giờ ra 12:35", không ± tiền (${txt(x)})`); }
        tran('D7. bảng có dòng bù giờ'); } }
  } catch (e) { ok(false, `lỗi chạy: ${e.message}`); window.__ERR.push(String(e.stack || e)); }
  xong();
};
