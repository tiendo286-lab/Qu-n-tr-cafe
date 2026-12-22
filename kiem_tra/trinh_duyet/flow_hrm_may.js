// Bài thử 16/12 (tệp 312): máy sửa HRM cho tuần đã Chốt tuần (anh Tiến chốt 15/12 23:49).
//  Phần A — mô-đun web của máy (hrm_may.js, tiện ích gọi trong thẻ Milano): napTuan, viecMay (tự lập, số liệu đổi, quá 60 việc), ketMay, nkMay, choTinhLai, thayMay.
//  Phần B — Chốt tháng › Đối soát lương HRM (anh Tiến chốt 16/12 tối: gộp, mỗi việc máy là dòng con "└ Máy sửa HRM" dưới người đó; nút Chốt tuần / Mở lại ở khung Chốt tuần đầu trang này — thẻ Chốt tuần ở Duyệt theo buổi đã bỏ).
//  Phần C — Bảng lương theo ngày: phiếu của tuần đã chốt do máy lo (chữ ở cột Lệch chỗ nào, file Cuối tháng).
//  19/12 (chốt lương theo ngày, phần việc 4): trang bỏ thanh tuần / dòng con / Tích hết / Cho máy làm / tự lập (R5) / lịch 31 ô → phần B, D kiểm ô tích tím ở cột Xử lý
//  của trang ngày; phần C chỉ còn file Cuối tháng + Phiếu sẽ tải. Sổ máy tạo thẳng (đường Chốt ngày → sổ là phần việc 6, 7); lỗi / Thử lại / Hoàn lại trên trang: phần việc 8.
//  Phần D — (17/12, tệp 316) bù giờ quên chấm công: HRM có giờ vào, quên chấm ra → máy điền giờ ra phiếu ca web, giữ phạt 20.000đ, không có Hoàn lại.
//  Phần E — (22/12, tệp 339, tiện ích 0.6.0) bù cả ca thiếu chấm công: anh chọn ở trang ngày → viecMay chỉ đưa cho tiện ích biết bù cả ca (ca: true).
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
      'Lương theo ngày': [dauNg, [dmy(day), 'T2', H.name, '00' + H.code, csH, 1, 5.75, 115000, 0, o.congH || 0, 0, 0, 115000 + (o.congH || 0)], ...(o.phatB ? [[dmy(day), 'T2', B.name, '00' + B.code, csH, 0, 0, 0, 0, 0, 200000, 0, -200000]] : []), ...(o.ngThem || [])],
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
      location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi?xem=tuan'; await wait(() => $('#bln-chu') || ($('#root .card') && !$('#db-page')), 250); await sleep(500);
      ok(!$('#bln') && !$('input[data-tich]'), 'Q3. Quản lý: đường Chốt tuần cũ không mở được trang có việc máy');
      location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${day}`; await wait(() => $('#bln-chu') || $('#bln-ngay') || $('#root .card'), 250); await sleep(500);
      ok(!$('#bln-ngay') && !$('#bln input[data-tich]'), 'Q4. Quản lý: không mở được Đối soát lương HRM, không thấy việc máy');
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
    // ---- 10–14. (19/12 chốt lương theo ngày, phần việc 7) bỏ "Từ nay tự lập không cần hỏi": việc máy chỉ vào sổ qua Chốt ngày —
    //      công tắc cũ còn bật máy cũng không tự Đồng ý (cả thẻ Milano là Chủ lẫn Quản lý tổng)
    if (role === 'chu') await rpc('app_hrm_tu_lap', { p_bat: true }); else T.hrm_tu_lap = true;
    { const d0 = nLog('app_hrm_so_dong_y').length, V3 = await M.viecMay({ may: MAY });
      ok(nLog('app_hrm_so_dong_y').length === d0 && !V3.phieu.length && V3.lich.length === 1 && (V3.bao || []).some((b) => /số liệu đã đổi/.test(b)) && !(V3.bao || []).some((b) => /tài khoản Chủ|Đồng ý lại/.test(b)),
        `10. bỏ tự lập: công tắc cũ bật, số liệu đổi → máy không tự Đồng ý, không lập 2 phiếu cũ, báo số liệu đã đổi (${(V3.bao || []).join(' | ')})`); }
    if (role === 'chu') await rpc('app_hrm_tu_lap', { p_bat: false }); else T.hrm_tu_lap = false;
    datFile(fileL(), `${day} 10:05:00`);
    const V5 = await M.viecMay({ may: MAY });
    ok(V5.phieu.length === 2 && Number(V5.phieu[0].dong?.[0]?.tien) === 115000 && V5.lich.length === 1, '13b. số liệu về như cũ → máy lập 2 phiếu 115.000 đã có trong sổ, không cần Đồng ý lại');
    for (const id of [...V5.lich.map((x) => x.id), ...V5.phieu.flatMap((f) => f.ids)]) await M.ketMay({ id, ok: true, may: MAY });
    ok(['x2:931211', 'tru:931211', 'lich:931213'].every((k) => dong(k)?.trang === 'da_lam'), '14. ketMay: 3 việc "đã làm"');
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
    // ---- 21. một tuần quá 60 việc → máy làm 60 việc lượt này, còn lại lượt sau (rà soát cuối 22/12, I1 — trước đây đứng cả tuần)
    { const t2 = c7(tu, -7); T.hrm_tuan[t2] = { dang_chot: true, chot_luc: `${t2} 00:00:00`, chot_boi: 'Chủ' };
      for (let i = 0; i < 61; i++) T.hrm_so.push({ id: 990000 + i, tu: t2, k: `x2:${990000 + i}`, loai: 'cong', nguon: 'x2', emp: H.id, ma: '00' + H.code, ten: H.name, ngay: t2, ca: 'Sáng', cs, tien: 1000, gc: 'thử', trang: 'cho', co_san: false });
      const V9 = await M.viecMay({ may: MAY }); T.hrm_so = T.hrm_so.filter((s) => s.tu !== t2); delete T.hrm_tuan[t2];
      const n9 = V9.phieu.flatMap((f) => f.ids).filter((id) => id >= 990000).length;
      ok(n9 <= 60 && !V9.lich.length && (V9.bao || []).some((b) => /61 việc — lượt này máy làm 60 việc, còn 1 việc lượt sau/.test(b)) && !(V9.bao || []).some((b) => /quá 60/.test(b)),
        `21. một tuần quá 60 việc: lượt này máy làm tối đa 60 việc, báo còn lại lượt sau (${(V9.bao || []).join(' | ').slice(0, 200)})`); }
    // ================= Phần B — trang ngày (19/12): mỗi việc máy là một ô tích tím ở cột Xử lý của đúng dòng người, tích sẵn — Chốt ngày gửi các ô đang tích =================
    T.hrm_so = []; T.hrm_nk = []; T.hrm_tu_lap = false; T.hrm_tuan[tu] = { dang_chot: true, chot_luc: `${day} 00:00:00`, chot_boi: 'Chủ' }; datFile(fileL({ suaH: true }), `${day} 08:31:00`);
    const moTrang = async (d = day) => { location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${d}`;
      await wait(() => $('#bln-ngay') || $('#bln-loi') || $('#bln-chu'), 250); await sleep(300); for (const b of $$('#bln-ngay [data-mocs]')) { b.click(); await sleep(80); } };
    const tichK = (k) => $$('#bln-ngay input[data-tich]').find((c) => c.dataset.ks.split(',').includes(k)), nhan = (k) => txt(tichK(k)?.closest('label')), nguoi = (k) => tichK(k)?.closest('tr.bln-dong')?.dataset.nv;
    const dongNv = (e) => (e ? $(`#bln-ngay tr.bln-dong[data-nv="${e.code}"]`) : null), xlN = (e) => dongNv(e)?.querySelector('td.bln-xl');
    const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
    await moTrang();
    ok(nguoi('x2:931211') === String(H.code) && nhan('x2:931211') === 'Máy lập phiếu cộng 115.000đ' && nguoi('tru:931211') === String(A.code) && nhan('tru:931211') === 'Máy lập phiếu trừ 115.000đ'
      && nguoi('lich:931213') === String(B.code) && nhan('lich:931213') === 'Máy thêm lịch Ca Sáng · HRM phạt 200.000đ' && ['x2:931211', 'tru:931211', 'lich:931213'].every((k) => tichK(k)?.checked && !tichK(k).disabled),
      `B2. mỗi việc máy là một ô tích tím ở cột Xử lý của đúng người, tích sẵn (${['x2:931211', 'tru:931211', 'lich:931213'].map((k) => `${nguoi(k)}: ${nhan(k)}`).join(' · ')})`);
    ok(dongNv(K)?.dataset.nhom === 'b' && /máy bỏ qua/.test(txt(xlN(K))) && /Anh tự làm trên HRM/.test(txt(xlN(K))) && !tichK('x2:931215'), `B2b. việc máy bỏ qua (không có mã trên HRM): dòng cam "máy bỏ qua" + nút "Anh tự làm trên HRM", không có ô tích (${txt(xlN(K))})`);
    ok(/3 máy sẽ sửa/.test(txt($('#bln-ngay .bln-ca[data-ca="Sáng"] .bln-ca-dau'))), `B2c. tiêu đề khối Ca Sáng ghi "3 máy sẽ sửa" (${txt($('#bln-ngay .bln-ca[data-ca="Sáng"] .bln-ca-dau'))})`);
    ok(!J || (dongNv(J) && !dongNv(J).querySelector('input[data-tich]') && /✓ Khớp/.test(txt(xlN(J)))), 'B2e. người khớp, không có việc máy: không có ô tích, "✓ Khớp"');
    datFile(fileL({ raH: '' }), `${day} 08:32:00`); await moTrang();
    { const g = $$('input[data-tich]', xlN(H)).find((c) => /^gio:/.test(c.dataset.ks));   // phiếu ca web có giờ ra → máy bù giờ (tệp 316), không hiện thêm chữ "Thiếu check out" (máy lo — xuLy N3f; máy không lo được → N3g)
      ok(g?.checked && txt(g.closest('label')) === 'Máy bù giờ ra 12:30 · giữ phạt 20.000đ' && !/Thiếu check out|thiếu giờ ra|quên/i.test(txt(xlN(H))),
        `B4d. ca HRM thiếu giờ ra, phiếu ca web có giờ ra: ô tích "Máy bù giờ ra 12:30 · giữ phạt 20.000đ", không hiện thêm "Thiếu check out" (${txt(xlN(H))})`); }
    datFile(fileL({ suaH: true }), `${day} 08:31:00`); await moTrang();
    ok(!$('#bln-tuan') && !$('.hm[data-hm]') && !$('#hm-tulap') && !$('tr.mayr') && !$('#bln-cal'), 'B18. không còn thanh tuần, dòng con "└ Máy sửa HRM", ô tự lập, khung Chốt tuần, lịch 31 ô');
    tran('B17. trang ngày có ô tích việc máy');
    // ================= Phần C — thẻ Cuối tháng: phiếu x2 / trừ / phạt của tuần đã Chốt tuần (trước 19/12) do máy lo không vào file, không ở Phiếu sẽ tải (spec ý 8, Review Focus 4) =================
    T.hrm_so = []; T.hrm_nk = []; T.hrm_tu_lap = false; T.hrm_tuan[tu] = { dang_chot: true, chot_luc: `${day} 00:00:00`, chot_boi: 'Chủ' }; datFile(fileL(), `${day} 08:31:00`);
    window.__BCH_XONG = window.__BCH_XONG || {}; window.__BCH_XONG[month] = ['dx2:931211', 'dtru:931211', 'dphat:931213', 'dx2:931215'];   // anh đã tích "đồng ý lập" từ trước khi có máy
    location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${day}&xem=cuoi`; await wait('#bln-cuoiw', 250); await sleep(500);
    ok(!$('#bln-x-so') && /3 phiếu do máy lập trên HRM/.test(txt($('#bln-x-bo'))), `C4. (Review Focus 4) phiếu đã tích từ trước của tuần đã chốt không vào file Cuối tháng (${txt($('#bln-x-bo'))})`);
    ok($('#bln-pt') && !$('#bln-pt tr[data-pt-k="x2:931211"]') && !$('#bln-pt tr[data-pt-k="phat:931213"]') && $('#bln-pt tr[data-pt-k="x2:931215"]') && /3 phiếu do máy lập trên HRM/.test(txt($('#bln-pt-may'))),
      `C5. Phiếu sẽ tải (thẻ Cuối tháng): không còn phiếu máy lập, có dòng nhắc; phiếu máy bỏ qua vẫn ở đó (${txt($('#bln-pt-may'))})`);
    { const rong = $$('#root *').filter((x) => x.getBoundingClientRect().right > innerWidth + 1 && !x.closest('.bln-cuon, .bln-cal')).slice(0, 4).map((x) => `${x.tagName.toLowerCase()}${x.id ? '#' + x.id : ''}.${[...x.classList].join('.')}`).join(' ');
      ok(document.documentElement.scrollWidth <= innerWidth + 1, `C9. thẻ Cuối tháng: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth}${rong ? ' · rộng: ' + rong : ''})`); }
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
        ok(nguoi(kG) === String(G.code) && nhan(kG) === 'Máy bù giờ ra 12:35 · giữ phạt 20.000đ' && tichK(kG)?.checked && !/[+−]\d/.test(nhan(kG)), `D1. ô tích ở dòng đúng người: "Máy bù giờ ra 12:35 · giữ phạt 20.000đ", không có ± tiền (${nguoi(kG)}: ${nhan(kG)})`);
        ok(!G2 || (!tichK(kG2) && /máy bỏ qua/.test(txt(xlN(G2)))), `D1b. ca phiếu chưa có giờ ra: máy bỏ qua — dòng cam "máy bỏ qua", không có ô tích (${G2 ? txt(xlN(G2)) : ''})`);
        { if (role !== 'chu') ok(/Chỉ Chủ/.test(await loi(() => rpc('app_hrm_so_dong_y', { p_tu: tu, p_moi: [vG], p_xoa: [] }))), 'D2a. Quản lý tổng: máy chủ chặn đồng ý việc máy theo tuần cũ');
          T.hrm_so.push({ id: 851, tu, k: vG.k, loai: 'gio', nguon: 'quen', emp: vG.e, ma: vG.ma, ten: vG.ten, ngay: vG.d, ca: vG.ca, cs: vG.cs, tien: vG.tien, gc: vG.gc, gio: vG.gio, trang: 'cho', loi: null, co_san: false,
            dong_y_luc: `${day} 08:40:00`, dong_y_boi: 1, dong_y_may: false, thu_lan: 0 }); }
        ok(dG()?.trang === 'cho' && dG().loai === 'gio' && dG().gio?.ben === 'ra' && dG().gio.gio === '12:35' && dG().gio.cu === '06:55', `D2. sổ có việc bù giờ chờ máy, kèm giờ (${JSON.stringify(dG()?.gio)})`);
        const V = await M.viecMay({ may: MAY }), g0 = V.gio?.[0];
        ok(V.tu === tu && V.gio?.length === 1 && g0.id === dG().id && g0.ben === 'ra' && g0.gio === '12:35' && g0.cu === '06:55' && g0.caHrm === 'Ca Sáng' && g0.maSo === `M${dG().id}` && g0.cs === csH && g0.ngay === day
          && maGon(g0.ma) === maGon(G.code) && !V.lich.length && !V.phieu.length && JSON.stringify(V.thang) === JSON.stringify([month]), `D3. viecMay: 1 việc bù giờ — đúng chi nhánh HRM, ngày, mã, bên, giờ điền, giờ đang có, ca HRM, mã sổ (${JSON.stringify(g0)})`);
        const nb = g0 ? await M.batMay({ id: g0.id, may: MAY }) : 0; if (g0) await M.ketMay({ id: g0.id, ok: true, may: MAY });
        ok(nb === 1 && dG()?.trang === 'da_lam', `D4. máy báo xong: sổ "đã làm" (${dG()?.trang})`);
        ok(new RegExp(role === 'chu' ? 'không hoàn lại' : 'Chỉ Chủ').test(await loi(() => rpc('app_hrm_so_hoan', { p_id: dG().id }))) && dG().trang === 'da_lam',
          `D5. Hoàn lại việc bù giờ đã làm: máy chủ từ chối${role === 'chu' ? ' (không hoàn lại được)' : ' (chỉ Chủ)'}`);
        datFile(fG('12:35'), `${day} 11:30:00`);
        { const t = await M.thayMay(month); ok(t?.thay === 1 && dG()?.trang === 'da_thay', `D6. file HRM mới có giờ ra 12:35 → sổ "đã thấy trên HRM" (${JSON.stringify(t)})`); }
        await moTrang(); tran('D7. trang ngày sau khi máy bù giờ'); } }
    // ================= Phần E — máy bù cả ca thiếu chấm công (anh Tiến chốt 22/12/2026, tệp 339, tiện ích 0.6.0) =================
    // F đi làm ca Sáng ngày thử (phiếu ca 06:45 – 12:30); HRM có mã (ca ngày khác) mà ngày thử không chấm công, tự phạt 200.000đ → mục mời Máy bù cả ca.
    // Anh đã chọn "Máy bù cả ca · không phạt" (sổ nguồn 'ca') → tiện ích cũ không nhận việc (báo cài 0.6.0); tiện ích 0.6.0 (ca: true) nhận đủ giờ / ca / phạt.
    { const F = E[7];
      if (!F) ok(false, 'E0. dữ liệu thử thiếu nhân viên thứ 8');
      else {
        T.hrm_so = []; T.hrm_nk = []; T.hrm_tu_lap = false; T.hrm_tuan[tu] = { dang_chot: true, chot_luc: `${day} 00:00:00`, chot_boi: 'Chủ' }; window.__BCH_XONG[month] = [];
        T.shift_report_staff.push({ id: 931270, report_id: rep.id, employee_id: F.id, source: 'lich', worked: 1, time_in: '06:45', time_out: '12:30', absent_reason: null, cash_paid: null });
        window.__BLN_CA.push({ e: F.id, code: F.code, name: F.name, d: day, cs, ca: 'Sáng', in: '06:45', out: '12:30', r: rep.id, gio: 5.75, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false });
        datFile(fileL({ them: [caH(F, kia)], ngThem: [[dmy(day), 'T2', F.name, '00' + F.code, csH, 0, 0, 0, 0, 0, 200000, 0, -200000]] }), `${day} 08:31:00`); nkMoi();
        const kF = `ca:${rep.id}:${F.id}`, dF = () => dong(kF);
        M.quenNho(); const NF = await M.napTuan(tu), bF = NF.bo.find((b) => b.k === kF);
        ok(bF && bF.nguon === 'ca' && bF.gio?.ben === 'ca' && bF.gio.vao === '06:45' && bF.gio.ra === '12:30' && bF.gio.ca_hrm === 'Ca Sáng' && bF.tien === 200000 && !NF.viec.some((v) => v.k === kF),
          `E0. napTuan: đi làm mà HRM không chấm công, tự phạt 200.000đ → mục mời Máy bù cả ca 06:45 – 12:30 (máy không tự làm) (${JSON.stringify(bF)})`);
        if (bF) {
          T.hrm_so.push({ id: 861, tu, k: kF, loai: 'gio', nguon: 'ca', emp: bF.e, ma: bF.ma, ten: bF.ten, ngay: bF.d, ca: bF.ca, cs: bF.cs, tien: 200000, gc: 'Bù cả ca thử', gio: { ...bF.gio, phat: false },
            trang: 'cho', loi: null, co_san: false, dong_y_luc: `${day} 08:40:00`, dong_y_boi: 1, dong_y_may: false, thu_lan: 0 });
          const V0 = await M.viecMay({ may: MAY });
          ok(!(V0.gio || []).length && (V0.bao || []).some((b) => /1 việc bù cả ca cần tiện ích HRM bản 0\.6\.0/.test(b)) && dF()?.trang === 'cho',
            `E1. tiện ích cũ (không ca: true): không đưa việc bù cả ca, báo cài tiện ích 0.6.0, sổ vẫn chờ (${JSON.stringify(V0.bao)})`);
          const V = await M.viecMay({ may: MAY, ca: true }), g = V.gio?.[0];
          ok(V.tu === tu && V.gio?.length === 1 && JSON.stringify(g) === JSON.stringify({ id: 861, cs: csH, ngay: day, ma: bF.ma, ten: bF.ten || '', ben: 'ca', vao: '06:45', ra: '12:30', phat: false, caHrm: 'Ca Sáng', tg: bF.gio.tg, maSo: 'M861' }),
            `E2. tiện ích 0.6.0: viecMay đưa việc bù cả ca — chi nhánh HRM, ngày, mã, giờ vào – ra, không phạt, ca HRM, giờ ca, mã sổ (${JSON.stringify(g)})`);
          T.hrm_so[0].gio = { ...T.hrm_so[0].gio, phat: true };
          const Vp = await M.viecMay({ may: MAY, ca: true });
          ok(Vp.gio?.[0]?.phat === true, `E3. anh chọn có phạt quên → việc mang phat: true (${JSON.stringify(Vp.gio?.[0])})`);
        } } }
  } catch (e) { ok(false, `lỗi chạy: ${e.message}`); window.__ERR.push(String(e.stack || e)); }
  xong();
};
