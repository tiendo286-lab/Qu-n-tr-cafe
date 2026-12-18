// Bài thử 18/12 (tệp 317, phần 4 — anh Tiến chốt đêm 17/12 "Đúng, làm đi"): HRM tự phạt 200.000đ mà web không phạt → máy GỠ LỊCH trên HRM.
//  A nghỉ tự tìm người thay (ca đã duyệt, web không phạt) · C nghỉ nhờ quản lý tìm (web trừ bằng phiếu trừ + gỡ lịch, tích đi cùng nhau)
//  · Q đổi quán (web ghi Q làm ở quán khác, HRM phạt ở quán này → gỡ MỌI lịch của Q ở quán này).
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_hrm_go (role=qlt: xem, máy chạy được, không tích / Hoàn lại; role=ql: bị chặn) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => (r ? r.querySelector(s) : null), $$ = (s, r = document) => (r ? [...r.querySelectorAll(s)] : []), txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  window.__ERR = window.__ERR || []; window.confirm = () => true; window.alert = (m) => window.__ERR.push(`alert: ${m}`);
  const role = new URLSearchParams(location.search).get('role');
  const xong = () => out.push({ route: 'hrm_go ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  const loi = async (f) => { try { await f(); return ''; } catch (e) { return e.message || String(e); } };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const { docLuongHrm, HRM_CS, maGon } = await import('../js/bang_cong_hrm_tinh.js');
    const M = await import('../js/hrm_may.js');
    const me = await rpc('app_me');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), month = day.slice(0, 7);
    const c7 = (d, n) => new Date(new Date(d + 'T00:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);
    const tu = c7(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id && !['12', '14', 'NV01'].includes(String(e.code).toUpperCase()));
    const [H, A, C, Q] = E, cs = T.branches[0].code, csH = HRM_CS[cs], cs2 = T.branches[1].code;
    // ---- dựng: ca Sáng ngày thử ở quán 1 đã chốt — H đi làm (làm thay A và C); A nghỉ tự tìm, C nghỉ nhờ quản lý tìm (ca đã duyệt); Q làm ca Chiều ở quán 2
    const rep = { id: 931301, branch_id: T.branches[0].id, work_date: day, shift: 'Sáng', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: day };
    const rep2 = { id: 931302, branch_id: T.branches[1].id, work_date: day, shift: 'Chiều', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: day };
    T.shift_reports.push(rep, rep2);
    [[rep, H, 1], [rep, A, 0], [rep, C, 0], [rep2, Q, 1]].forEach(([p, e, w], i) => T.shift_report_staff.push({ id: 931350 + i, report_id: p.id, employee_id: e.id, source: 'lich', worked: w,
      time_in: w ? (p === rep ? '06:45' : '12:30') : null, time_out: w ? (p === rep ? '12:30' : '17:30') : null, absent_reason: w ? null : 'nghỉ', cash_paid: null }));
    T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
    const Cv = (id, o) => T.shift_covers.push({ id, report_id: rep.id, helper_name: null, hours: 5.75, x2: false, deduct_hours: 0, fine: 0, resolved_at: null, ...o });
    Cv(931311, { absent_id: A.id, reason: 'tu_tim', helper_id: H.id });
    Cv(931312, { absent_id: C.id, reason: 'nho_ql', helper_id: null, deduct_hours: 5.75 });
    T.cover_reviews[rep.id] = { set_at: `${day} 13:00:00`, ok_at: `${day} 13:00:00` };
    window.__BLN_CA = [[H, cs, 'Sáng', '06:45', '12:30', rep], [Q, cs2, 'Chiều', '12:30', '17:30', rep2]].map(([e, b, ca, i, o, p]) => ({ e: e.id, code: e.code, name: e.name, d: day, cs: b, ca, in: i, out: o, r: p.id, gio: 5, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false }));
    T.hrm_tuan[tu] = { dang_chot: true, chot_luc: `${day} 00:00:00`, chot_boi: 'Chủ' }; T.hrm_so = T.hrm_so || []; T.hrm_nk = T.hrm_nk || [];
    // ---- file HRM: H đi làm ca Sáng; A, C có mã + mức lương (ca ngày khác); HRM tự phạt A, C, Q mỗi người 200.000đ ở quán 1 ngày thử (lịch không chấm công)
    const dmy = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`, kia = day.slice(8) === '01' ? `${month}-02` : `${month}-01`;
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phụ cấp ca', 'Thực nhận', 'Nguồn', 'Người sửa', 'Ngày sửa', 'Lý do chỉnh sửa'];
    const caH = (e, d) => [dmy(d), 'T2', e.name, '00' + e.code, 'Bán thời gian', 20000, 'Chính thức', 20000, csH, 'Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:44', '12:31', 5.75, 115000, 0, 0, 0, 0, 115000, 'Nhân viên tự chấm công', null, null, null];
    const dauNg = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Số ca', 'Giờ tính lương', 'Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận'];
    const phat = (e, t = 200000) => [dmy(day), 'T2', e.name, '00' + e.code, csH, 0, 0, 0, 0, 0, t, 0, -t];
    const fileL = (o = {}) => docLuongHrm({ 'Lương theo ca': [dauCa, caH(H, day), caH(A, kia), caH(C, kia), caH(Q, kia)],
      'Lương theo ngày': [dauNg, [dmy(day), 'T2', H.name, '00' + H.code, csH, 1, 5.75, 115000, 0, 0, 0, 0, 115000], ...(o.boA ? [] : [phat(A)]), phat(C), ...(o.boQ ? [] : [phat(Q)])],
      'Phiếu cộng tiền, trừ tiền': [['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Ngày áp dụng', 'Giá trị', 'Phạm vi', 'Ghi chú'], ...(o.phieu || [])] });
    const datFile = (L, at) => { (window.__BCH_FILE = window.__BCH_FILE || {})[month] = { luong: { data: JSON.parse(JSON.stringify(L)), ten: 'Bao-cao-luong.xlsx', n: 1, at, by: 'Máy' } }; };
    datFile(fileL(), `${day} 08:31:00`);
    const MAY = 'thu-may-go-0001', nkMoi = () => { for (const m of [...new Set([tu, c7(tu, 6)].map((d) => d.slice(0, 7)))]) T.hrm_nk.push(
      { id: 0, luc: `${c7(tu, 7)} 08:30:00`, loai: 'tinh_lai', thang: m, tu: null, ghi: 'thử', boi: 1 }, { id: 0, luc: `${c7(tu, 7)} 08:32:00`, loai: 'lay_file', thang: m, tu: null, ghi: 'thử', boi: 1 }); };
    const kA = 'go:931311', kCt = 'tru:931312', kC = 'go:931312', kQ = `gq:${Q.id}:${day.replaceAll('-', '')}:${cs}`;
    const so = () => T.hrm_so.filter((s) => s.tu === tu), dong = (k) => so().find((s) => s.k === k && s.trang !== 'huy'), mine = (x) => [H.id, A.id, C.id, Q.id].includes(Number(x.e ?? x.emp));
    if (role === 'ql') {
      ok(!!(await loi(() => M.napTuan(tu))), 'Q1. Quản lý: không nạp được số liệu tuần cho máy');
      ok(/quyền/i.test(await loi(() => M.viecMay({ may: MAY, go: true }))), 'Q2. Quản lý: máy chủ chặn lấy việc máy');
      xong(); return; }
    // ---- 1. số liệu tuần: gỡ lịch A (tự tìm), phiếu trừ + gỡ lịch C (nhờ quản lý tìm), gỡ mọi lịch Q ở quán 1 (đổi quán)
    const N = await M.napTuan(tu), NV = N.viec.filter(mine), v = (k) => NV.find((x) => x.k === k);
    ok(v(kA)?.loai === 'lich' && v(kA).nguon === 'go' && v(kA).ca === 'Sáng' && v(kA).cs === cs && v(kA).tien === 200000 && /nghỉ tự tìm người thay, web không phạt/.test(v(kA).gc || ''),
      `1. A nghỉ tự tìm (ca đã duyệt) mà HRM tự phạt → việc gỡ lịch Ca Sáng (${JSON.stringify(v(kA))})`);
    ok(v(kCt)?.loai === 'tru' && v(kCt).tien > 0 && /nhờ quản lý tìm/.test(v(kCt).gc || '') && v(kC)?.nguon === 'go' && /web trừ bằng phiếu trừ/.test(v(kC).gc || '') && !NV.some((x) => /^bu:/.test(x.k)),
      `1b. C nhờ quản lý tìm → phiếu trừ đúng số web trừ + gỡ lịch; không còn phiếu cộng phần chênh (${JSON.stringify(v(kCt))} · ${v(kC)?.gc} · bu ${NV.filter((x) => /^bu:/.test(x.k)).length})`);
    ok(v(kQ)?.nguon === 'gq' && v(kQ).ca === '' && v(kQ).cs === cs && v(kQ).tien === 200000 && new RegExp(`làm ca Chiều ${cs2}`).test(v(kQ).gc || ''), `1c. Q đổi quán → gỡ mọi lịch của Q ở ${cs} (${v(kQ)?.gc})`);
    ok(NV.length === 4, `1d. đúng 4 việc máy (${NV.map((x) => x.k).join(', ')})`);
    // ---- 2. trang: dòng con, chữ, tích đi cùng, dòng đỏ HRM tự phạt → xanh "máy gỡ lịch"
    const moTrang = async () => { location.hash = '#/__tam'; await sleep(200); location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${day}`;
      await wait(() => $('#bln-bang') || $('#bln-loi'), 250); await wait(() => $(`#bln-bang .hm[data-hm="${tu}"] .hm-dau`), 250); await sleep(300); };
    const khung = () => $(`#bln-bang .hm[data-hm="${tu}"]`), viecK = (k) => $(`#bln-bang tr.mayr[data-k="${k}"]`), tich = (k) => $(`#bln-bang input[data-mtich="${k}"]`), dau = () => txt($('.hm-dau', khung()));
    const nguoiTren = (tr) => { let x = tr?.previousElementSibling; while (x && (x.classList.contains('mayr') || x.classList.contains('hctr'))) x = x.previousElementSibling; return x?.dataset.nv; };
    const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
    await moTrang();
    ok(/Chờ (anh|Chủ) tích · 1 phiếu \+ 3 gỡ lịch/.test(dau()), `2. thanh tuần: "Chờ … tích · 1 phiếu + 3 gỡ lịch" (${dau()})`);
    { const xA = viecK(kA), xC = viecK(kC), xQ = viecK(kQ);
      ok(xA && nguoiTren(xA) === String(A.code) && /Gỡ lịch Ca Sáng/i.test(txt(xA)) && /HRM bỏ phạt 200\.000đ sau khi tính lại/.test(txt(xA)) && !/Thêm lịch/.test(txt(xA)),
        `2b. dòng con dưới A: "Gỡ lịch Ca Sáng → HRM bỏ phạt 200.000đ sau khi tính lại" (${txt(xA)})`);
      ok(xC && nguoiTren(xC) === String(C.code) && /web trừ bằng phiếu trừ/.test(txt(xC)) && viecK(kCt) && /Phiếu trừ/.test(txt(viecK(kCt))), `2c. dòng con dưới C: gỡ lịch + phiếu trừ (${txt(xC)})`);
      ok(xQ && new RegExp(`Gỡ mọi lịch ở ${cs}`).test(txt(xQ)) && new RegExp(`làm ca Chiều ${cs2}`).test(txt(xQ)), `2d. đổi quán: "Gỡ mọi lịch ở ${cs}" kèm lý do (${txt(xQ)})`);
      const nA = $(`#bln-bang tr[data-nv="${A.code}"]`);
      ok(nA && $('[data-maygo]', nA) && /HRM tự phạt — máy gỡ lịch ca này/.test(txt(nA)), `2e. dòng A: "HRM tự phạt — máy gỡ lịch ca này ↓" thay dòng đỏ (${txt(nA).slice(0, 160)})`); }
    if (role === 'chu') {
      tich(`m:${kC}`)?.click(); await sleep(200);
      ok(tich(`m:${kC}`)?.checked && tich(`m:${kCt}`)?.checked && /Đã tích 2 \//.test(txt($('[data-tichn]', khung()))), '3. tích gỡ lịch C → phiếu trừ C cũng tích (đi cùng nhau)');
      tich(`m:${kCt}`)?.click(); await sleep(200);
      ok(!tich(`m:${kC}`)?.checked && !tich(`m:${kCt}`)?.checked, '3b. bỏ tích phiếu trừ C → gỡ lịch C cũng bỏ');
      $('[data-mtichhet]', khung())?.click(); await sleep(300);
      const n0 = (window.__LOG || []).filter((x) => x[1] === 'app_hrm_so_dong_y').length; $(`[data-mdongy="${tu}"]`, khung())?.click();
      await wait(() => (window.__LOG || []).filter((x) => x[1] === 'app_hrm_so_dong_y').length > n0 && so().length === 4, 60); await sleep(300);
    } else {
      ok(!tich(`m:${kA}`) && /Chỉ Chủ/.test(await loi(() => rpc('app_hrm_so_dong_y', { p_tu: tu, p_moi: NV, p_xoa: [] }))), '3. Quản lý tổng: không có ô tích, không Đồng ý được');
      NV.forEach((x, i) => T.hrm_so.push({ id: 861 + i, tu, k: x.k, loai: x.loai, nguon: x.nguon, emp: x.e, ma: x.ma, ten: x.ten, ngay: x.d, ca: x.ca, cs: x.cs, tien: x.tien, gc: x.gc, trang: 'cho', loi: null, co_san: false,
        dong_y_luc: `${day} 08:40:00`, dong_y_boi: 1, dong_y_may: false, thu_lan: 0, go: null })); }
    ok(so().length === 4 && so().every((s) => s.trang === 'cho') && dong(kQ)?.ca === '', `4. sổ có 4 việc chờ máy (${so().map((s) => s.k + ':' + s.trang).join(', ')})`);
    // ---- 5. máy: tiện ích cũ (không go) → không đưa việc gỡ, báo cài 0.4.0; tiện ích 0.4.0 → gỡ lịch một ca (lam) + gỡ mọi lịch (golich)
    nkMoi();
    { const V0 = await M.viecMay({ may: MAY });
      ok(!V0.lich.length && !(V0.golich || []).length && (V0.phieu || []).length === 1 && (V0.bao || []).some((b) => /3 việc gỡ lịch cần tiện ích HRM bản 0\.4\.0/.test(b)), `5. tiện ích cũ: không nhận việc gỡ lịch, báo cài lại 0.4.0 (${(V0.bao || []).join(' | ')})`); }
    const V = await M.viecMay({ may: MAY, go: true }), lA = V.lich.find((x) => x.id === dong(kA)?.id), lC0 = V.lich.find((x) => x.id === dong(kC)?.id), gQ = (V.golich || [])[0];
    const pC = (V.phieu || []).some((p) => (p.ids || []).includes(dong(kCt)?.id));
    ok(lA && lA.them === false && lA.lam === true && lA.ca === 'Ca Sáng' && lA.caGio === '06:45 - 12:30' && lA.cs === csH && maGon(lA.ma) === maGon(A.code) && !lC0 && pC
      && (V.bao || []).some((b) => /1 việc gỡ lịch nhờ quản lý tìm chờ phiếu trừ có trên HRM/.test(b)),
      `5b. viecMay (0.4.0): gỡ lịch Ca Sáng của A — đúng chi nhánh HRM, hàng ca, mã; C: lập phiếu trừ trước, gỡ lịch chờ lượt sau (rà soát cuối I1) (${JSON.stringify(lA)} | ${(V.bao || []).join(' | ')})`);
    ok(V.golich?.length === 1 && gQ.id === dong(kQ).id && gQ.them === false && gQ.lam === true && gQ.cs === csH && gQ.ngay === day && maGon(gQ.ma) === maGon(Q.code) && gQ.hang === null,
      `5c. viecMay: gỡ mọi lịch của Q ở chi nhánh HRM ngày thử (${JSON.stringify(gQ)})`);
    // máy lập phiếu trừ C, tính lại + lấy file mới có phiếu đó (mã sổ) → lượt sau mới gỡ lịch C
    await M.batMay({ id: dong(kCt).id, may: MAY }); await M.ketMay({ id: dong(kCt).id, ok: true, may: MAY });
    datFile(fileL({ phieu: [['00' + C.code, C.name, 'Phiếu trừ tiền khác', 'Phiếu trừ tiền khác', dmy(day), dong(kCt).tien, csH, `${dong(kCt).gc} · M${dong(kCt).id}`]] }), `${day} 08:50:00`);
    const V1 = await M.viecMay({ may: MAY, go: true }), lC = V1.lich.find((x) => x.id === dong(kC)?.id);
    ok(dong(kCt)?.trang === 'da_lam' && lC?.them === false && lC.lam === true && lC.ca === 'Ca Sáng' && maGon(lC.ma) === maGon(C.code) && !(V1.bao || []).some((b) => /chờ phiếu trừ/.test(b)),
      `5d. phiếu trừ C đã có trên HRM → lượt sau máy gỡ lịch Ca Sáng của C (${JSON.stringify(lC)} | ${(V1.bao || []).join(' | ')})`);
    // ---- 6. máy báo kết quả: A — HRM không có lịch (có sẵn); C — đã gỡ; Q — gỡ 2 hàng
    await M.batMay({ id: lA.id, may: MAY }); await M.ketMay({ id: lA.id, ok: true, loi: 'co_san', may: MAY });
    await M.batMay({ id: lC.id, may: MAY }); await M.ketMay({ id: lC.id, ok: true, may: MAY });
    const H2 = [{ ca: 'Ca Sáng', caGio: '06:45 - 12:30' }, { ca: 'Ca tối', caGio: '17:30 - 23:00' }];
    await M.batMay({ id: gQ.id, may: MAY }); await M.ketMay({ id: gQ.id, ok: true, may: MAY, hang: H2 });
    ok(dong(kA)?.trang === 'da_lam' && dong(kA).co_san && dong(kC)?.trang === 'da_lam' && !dong(kC).co_san && JSON.stringify(dong(kQ)?.go) === JSON.stringify(H2),
      `6. sổ: A có sẵn (HRM không có lịch), C đã gỡ, Q đã gỡ 2 hàng (${JSON.stringify(dong(kQ)?.go)})`);
    // đúng trình tự thật: sáng thứ Hai máy Tính lại + lấy file (nkMoi 08:30–08:32) RỒI mới làm việc → giờ máy làm sau lần lấy file đó
    [kA, kC, kQ].forEach((k) => { dong(k).lam_luc = `${c7(tu, 7)} 08:40:00`; });
    await moTrang();
    ok(/HRM không có lịch này — máy không gỡ/.test(txt(viecK(kA))) && /✓ Đã gỡ lịch/.test(txt(viecK(kC))) && /✓ Đã gỡ lịch/.test(txt(viecK(kQ))) && /đã gỡ: Ca Sáng, Ca tối/.test(txt(viecK(kQ))),
      `6b. dòng con: A "HRM không có lịch này — máy không gỡ", C / Q "✓ Đã gỡ lịch", Q kèm các hàng đã gỡ (${txt(viecK(kQ))})`);
    // lần lấy file sau đó mà HRM vẫn còn phạt → đỏ "HRM vẫn còn phạt"; máy thấy HRM đã bỏ phạt (da_thay) → "HRM đã bỏ phạt"
    T.hrm_nk.push({ id: 0, luc: `${c7(tu, 7)} 09:00:00`, loai: 'lay_file', thang: month, tu: null, ghi: 'Lấy file HRM mới', boi: 1 }); await moTrang();
    ok(/Đã gỡ lịch .*nhưng HRM vẫn còn phạt/.test(txt(viecK(kC))) && viecK(kC)?.classList.contains('l'), `6c. lấy file sau khi gỡ mà HRM vẫn phạt → dòng đỏ (${txt(viecK(kC))})`);
    Object.assign(dong(kC), { trang: 'da_thay', thay_luc: `${c7(tu, 7)} 09:00:00` }); await moTrang();
    ok(/✓ Đã gỡ lịch .*HRM đã bỏ phạt/.test(txt(viecK(kC))) && viecK(kC)?.classList.contains('c'), `6d. HRM đã bỏ phạt → dòng xanh (${txt(viecK(kC))})`);
    // gỡ mọi lịch đã gỡ một phần rồi lỗi (rà soát cuối I3) → không có ô "Cho máy làm lại", chỉ Hoàn lại; máy chủ chặn làm lại
    Object.assign(dong(kQ), { trang: 'loi', loi: 'Lỗi thử', go: [H2[0]] }); await moTrang();
    ok(!tich(`l:${dong(kQ).id}`) && /đã gỡ một phần/.test(txt(viecK(kQ))) && (role !== 'chu' || !!$(`#bln-bang [data-mhoan="${dong(kQ).id}"]`)),
      `6e. gỡ mọi lịch gỡ dở rồi lỗi: không làm lại, chỉ Hoàn lại (${txt(viecK(kQ))})`);
    if (role === 'chu') ok(/gỡ một phần/.test(await loi(() => rpc('app_hrm_so_dong_y', { p_tu: tu, p_moi: [], p_xoa: [], p_lai: [dong(kQ).id] }))) && dong(kQ)?.trang === 'loi',
      '6f. máy chủ chặn làm lại việc gỡ mọi lịch đã gỡ một phần');
    Object.assign(dong(kQ), { trang: 'da_lam', loi: null, go: H2 });
    // ---- 7. Hoàn lại (Chủ): A có sẵn → đã hoàn lại, máy không thêm lại; Q → chờ máy thêm lại đúng 2 hàng
    if (role === 'chu') {
      $(`#bln-bang [data-mhoan="${dong(kA).id}"]`)?.click(); await wait(() => dong(kA)?.trang === 'da_hoan', 60); await sleep(300);
      $(`#bln-bang [data-mhoan="${dong(kQ).id}"]`)?.click(); await wait(() => dong(kQ)?.trang === 'cho_xoa', 60); await sleep(500);
      ok(T.hrm_so.find((s) => s.k === kA)?.trang === 'da_hoan' && /máy không thêm lại/.test(txt(viecK(kA))) && /Chờ máy thêm lại lịch trên HRM/.test(txt(viecK(kQ))),
        `7. Hoàn lại: A "đã hoàn lại — máy không thêm lại", Q "Chờ máy thêm lại lịch trên HRM" (${txt(viecK(kA))} | ${txt(viecK(kQ))})`);
      const V2 = await M.viecMay({ may: MAY, go: true }), g2 = (V2.golich || [])[0];
      ok(!V2.lich.some((x) => x.id === T.hrm_so.find((s) => s.k === kA)?.id) && g2?.them === true && g2.lam === false && JSON.stringify(g2.hang) === JSON.stringify(H2),
        `7b. máy: không thêm lại lịch A; thêm lại đúng 2 hàng đã gỡ của Q (${JSON.stringify(g2)})`);
    } else ok(!$('#bln-bang [data-mhoan]') && /Chỉ Chủ/.test(await loi(() => rpc('app_hrm_so_hoan', { p_id: dong(kQ).id }))), '7. Quản lý tổng: không có nút Hoàn lại, máy chủ chặn');
    tran('8. bảng có dòng gỡ lịch');
  } catch (e) { ok(false, `lỗi chạy: ${e.message}`); window.__ERR.push(String(e.stack || e)); }
  xong();
};
