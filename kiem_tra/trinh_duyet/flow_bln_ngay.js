// Bài thử 19/12/2026 — Chốt tháng › Đối soát lương HRM theo NGÀY (anh Tiến chốt 18/12; kế hoạch chốt lương theo ngày, phần việc 4).
// Thay flow_bln304 (trang cũ: lịch 31 ô, bảng 15 cột) và flow_ct310 (khung Chốt tuần) — khung Chốt tuần không còn (ruling R8). Ý còn đúng của flow_bln304 ở phần G:
// file HRM, phiếu nhập tay (chi tiết dòng), Bù vào web (cột Xử lý), Ghép mã, thẻ Theo nhân viên / Cuối tháng, Chốt bảng công tháng, máy chủ cũ, đường trang cũ.
// Một ngày của tháng trước (mọi ngày đã qua): dải ngày đủ 6 trạng thái, mở trang vào ngày cần xử lý cũ nhất, 3 khối ca × 4 cơ sở, nhóm C chữ xám,
// nhóm B nút chọn + Hoàn tác, nhóm A ô tích tím (bỏ tích = khoá blb:), lọc "Chỉ chỗ cần xử lý", Chốt ngày gửi số lúc chốt + việc đang tích + việc bỏ tích.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bln_ngay (role=qlt như Chủ trừ Mở lại ngày; role=ql không vào được) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang cả trang (bảng cuộn trong khung)`);
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const role = new URLSearchParams(location.search).get('role');
  const xong = () => out.push({ route: 'bln_ngay ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w, 250); await sleep(500); return x; };
  const goi = (ten) => (window.__LOG || []).filter((x) => x[0] === 'rpc' && x[1] === ten).map((x) => x[2]);
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const nay = new Date(Date.now() + 7 * 3600e3), month = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
    const D = `${month}-10`, ng = (n) => `${month}-${String(n).padStart(2, '0')}`;
    const url = `#/quan-ly/chot-thang/luong-ngay?thang=${month}`;
    if (role === 'ql') {
      await di(url, '#bln, #bln-chu, .card');
      ok(!$('#bln') && /chỉ Chủ và Quản lý tổng xem được|không có quyền vào trang này/.test(txt($('#root'))), 'F11c. Quản lý cơ sở: không mở được trang Đối soát lương HRM');
      let chan = false; try { await rpc('app_bln_thang', { p_month: month }); } catch (_) { chan = true; } ok(chan, 'F11d. máy chủ chặn Quản lý cơ sở đọc tháng');
      let chan2 = false; try { await rpc('app_bln_ngay_chot', { p_ngay: D, p_so: [], p_chon: [], p_moi: [], p_xoa: [], p_bo: [] }); } catch (e) { chan2 = /Chỉ Chủ \/ Quản lý tổng chốt ngày/.test(e.message); } ok(chan2, 'F11e. máy chủ chặn Quản lý cơ sở chốt ngày');
      tran('F13'); xong(); return; }
    // ---- dữ liệu: ngày D (tháng trước) — 3 ca × 4 cơ sở, HS ca Sáng không có ai
    const me = await rpc('app_me');
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id);
    const [H, A, B, K, M, P, N, Q, R] = E, br = (c) => T.branches.find((b) => b.code === c);
    let rid = 940100; const reps = {};
    const rep = (cs, ca, staff, covers = []) => { const x = { id: ++rid, branch_id: br(cs).id, work_date: D, shift: ca, status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: D }; T.shift_reports.push(x); reps[`${ca}|${cs}`] = x;
      staff.forEach(([e, w, vao, ra], i) => T.shift_report_staff.push({ id: x.id * 10 + i, report_id: x.id, employee_id: e.id, source: 'lich', worked: w, time_in: w ? vao : null, time_out: w ? ra : null, absent_reason: w ? null : 'nghỉ', cash_paid: null, role: null, note: null }));
      T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
      covers.forEach((c, i) => T.shift_covers.push({ id: x.id * 10 + 5 + i, report_id: x.id, helper_name: null, hours: 5.75, x2: false, deduct_hours: 0, fine: 0, resolved_at: null, ...c }));
      if (covers.length) T.cover_reviews[x.id] = { set_at: `${D} 23:00:00`, ok_at: `${D} 23:00:00` };
      return x; };
    const S1 = rep('LHP', 'Sáng', [[H, 1, '06:45', '12:30'], [A, 0], [B, 0]], [{ absent_id: A.id, reason: 'nho_ql', helper_id: H.id, x2: true, deduct_hours: 5.75 }, { absent_id: B.id, reason: 'bo_ca', helper_id: null, fine: 200000 }]);
    const S2 = rep('ĐK', 'Sáng', [[Q, 1, '06:45', '12:30']]), S4 = rep('LL', 'Sáng', [[R, 1, '06:45', '12:30']]);
    const C1 = rep('LHP', 'Chiều', [[M, 1, '12:30', '17:30']]), C2 = rep('ĐK', 'Chiều', [[K, 1, '12:30', '17:30']]), C3 = rep('HS', 'Chiều', [[P, 1, '12:30', '17:30']]);
    const T3 = rep('HS', 'Tối', [[N, 0]], [{ absent_id: N.id, reason: 'doi_ca', helper_id: null, hours: 5.5 }]), T4 = rep('LL', 'Tối', [[P, 1, '17:30', '23:00']]);
    const ca = (e, rp, vao, ra, gio) => ({ e: e.id, code: e.code, name: e.name, d: D, cs: T.branches.find((b) => b.id === rp.branch_id).code, ca: rp.shift, in: vao, out: ra, r: rp.id, gio, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false });
    window.__BLN_CA = [ca(H, S1, '06:45', '12:30', 5.75), ca(Q, S2, '06:45', '12:30', 5.75), ca(R, S4, '06:45', '12:30', 5.75), ca(M, C1, '12:30', '17:30', 5), ca(K, C2, '12:30', '17:30', 5), ca(P, C3, '12:30', '17:30', 5), ca(P, T4, '17:30', '23:00', 5.5)];
    // thông ca của P (HS Chiều + LL Tối, 10,5 giờ): máy chủ thật gửi kèm giờ từng ca — máy chủ giả tự tính thì thiếu giờ nên ghi sẵn
    window.__BCH_TC = [{ employee_id: P.id, date: D, ca: [{ report_id: C3.id, shift: 'Chiều', branch_id: br('HS').id, branch: 'HS', in: '12:30', out: '17:30', gio: 5 }, { report_id: T4.id, shift: 'Tối', branch_id: br('LL').id, branch: 'LL', in: '17:30', out: '23:00', gio: 5.5 }] }];
    window.__BCH_XONG = {}; window.__BLN_CU = false;
    // định biên ngày D: 3 ô đủ người (LHP Sáng, ĐK Sáng, HS Chiều — mỗi ô 1 người) để ô cơ sở ghi "Định biên 1 · có 1" (F3c); không đặt ô thừa / thiếu cho khỏi đổi số chỗ cần chọn
    window.__BLN_DB = [{ date: D, shift: 'Sáng', branch: 'LHP', need: 1 }, { date: D, shift: 'Sáng', branch: 'ĐK', need: 1 }, { date: D, shift: 'Chiều', branch: 'HS', need: 1 }];
    // file Báo cáo lương HRM: K lệch 1,5 giờ (C), M lệch 2,5 giờ (B), H / Q / R / P khớp giờ; A, B, N có mặt trong file ở ngày 03 (để HRM biết mã)
    const { xlsx } = await import('../js/excel.js'); const XL = await xlsx(); const { HRM_CS, docLuongHrm } = await import('../js/bang_cong_hrm_tinh.js'); const { docTrang } = await import('../js/bang_cong_hrm.js');
    const dmy = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phụ cấp ca', 'Thực nhận'];
    const TEN = { 'Sáng': ['Ca Sáng', '06:45 - 12:30'], 'Chiều': ['Ca chiều', '12:30 - 17:30'], 'Tối': ['Ca tối', '17:30 - 23:00'] };
    const caH = (e, d, cs, c, vao, ra, gio) => [dmy(d), 'T2', 'Hrm', '00' + e.code, 'Bán thời gian', 20000, 'Chính thức', 20000, HRM_CS[cs] || cs, 'Phục vụ', TEN[c][0], 'Ca thường', TEN[c][1], vao, ra, gio, Math.round(gio * 20000), 0, 0, 0, 0, Math.round(gio * 20000)];
    const dauNg = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Số ca', 'Giờ tính lương', 'Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận'];
    const wb = XL.utils.book_new();
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauCa, caH(H, D, 'LHP', 'Sáng', '06:45', '12:30', 5.75), caH(Q, D, 'ĐK', 'Sáng', '06:45', '12:30', 5.75), caH(R, D, 'LL', 'Sáng', '06:45', '12:30', 5.75),
      caH(M, D, 'LHP', 'Chiều', '15:00', '17:30', 2.5), caH(K, D, 'ĐK', 'Chiều', '14:00', '17:30', 3.5), caH(P, D, 'HS', 'Chiều', '12:30', '17:30', 5), caH(P, D, 'LL', 'Tối', '17:30', '23:00', 5.5),
      caH(A, ng(3), 'LHP', 'Sáng', '06:45', '12:30', 5.75), caH(B, ng(3), 'LHP', 'Sáng', '06:45', '12:30', 5.75), caH(N, ng(3), 'HS', 'Tối', '17:30', '23:00', 5.5), caH(Q, ng(12), 'ĐK', 'Sáng', '06:45', '12:30', 5.75)]), 'Lương theo ca');
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauNg]), 'Lương theo ngày');
    const L = docLuongHrm(await docTrang(new File([XL.write(wb, { type: 'array', bookType: 'xlsx' })], 'Bao-cao-luong.xlsx')));
    window.__BCH_FILE = { [month]: { luong: { data: L, ten: 'Bao-cao-luong.xlsx', n: 1, at: `${ng(11)} 08:39:00`, by: 'Máy' } } };
    // trạng thái ngày phía máy chủ: 03 khớp · 04 HRM đổi sau chốt · 05 đã chốt, máy đang sửa · 06 còn 2 buổi chưa duyệt · còn lại chưa chốt
    const chot = (n, trang, o = {}) => ({ chot: { luc: `${ng(n + 1)} 09:00:00`, boi: 'Chủ thử', nguon: 'nut' }, da_chot: true, trang, ...o });
    window.__BLN = { ngay: { [ng(3)]: chot(3, 'khop'), [ng(4)]: chot(4, 'doi', { do_n: 2 }), [ng(5)]: chot(5, 'dang_sua', { may: { tong: 2, cho: 1, xong: 1, loi: 0 } }), [ng(6)]: { chua_duyet: 2 } }, so: {}, ls: {}, may: {} };
    // ---- F1, F2: mở trang
    await di(url, '#bln-ngay, #bln-loi, #bln-chu');
    const soNgay = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
    const o = (d) => $(`.bln-dai [data-d="${d}"]`), tt = (d) => o(d)?.dataset.trang;
    ok($$('.bln-dai [data-d][data-trang]').length === soNgay, `F1a. dải ngày đủ ${soNgay} ngày của tháng (${$$('.bln-dai [data-d]').length})`);
    { const co = new Set($$('.bln-dai [data-trang]').map((x) => x.dataset.trang));
      ok(['cho_duyet', 'can_xu_ly', 'san_sang', 'da_chot', 'khop', 'doi'].every((k) => co.has(k)), `F1b. dải ngày có đủ 6 trạng thái (${[...co].join(', ')})`);
      ok(tt(ng(3)) === 'khop' && tt(ng(4)) === 'doi' && tt(ng(5)) === 'da_chot' && tt(ng(6)) === 'cho_duyet' && tt(D) === 'can_xu_ly' && /Khớp/.test(txt(o(ng(3)))) && /Đổi/.test(txt(o(ng(4)))) && /Đã chốt|Máy/.test(txt(o(ng(5)))) && /QLT còn \d+/.test(txt(o(ng(6)))) && /Cần/.test(txt(o(D))),
        `F1c. từng ngày đúng trạng thái và dấu (03 ${tt(ng(3))} · 04 ${tt(ng(4))} · 05 ${tt(ng(5))} · 06 ${tt(ng(6))} · 10 ${tt(D)})`); }
    { const ql = (d) => txt(o(d)?.querySelector('.ql'));
      ok(ql(ng(6)) === 'QLT còn 2' && ql(D) === 'QLT ✓' && ql(ng(3)) === 'QLT ✓' && $$('.bln-dai .bln-o.tuong .ql').length === 0 && !/buổi/.test(txt(o(ng(6))?.querySelector('.ch'))),
        `F1d. dải ngày ghi rõ Quản lý tổng: QLT ✓ (duyệt xong) / QLT còn N, ngày chưa tới không ghi (06: ${ql(ng(6))} · 10: ${ql(D)} · 03: ${ql(ng(3))})`); }
    ok($('#bln-ngay')?.dataset.d === D && $('#bln-ngay')?.dataset.trang === 'can_xu_ly' && o(D)?.classList.contains('cur'), `F2. mở trang: vào ngày cần xử lý cũ nhất (${$('#bln-ngay')?.dataset.d})`);
    ok(/2 ngày cần xử lý/.test(txt($('#bln-viec-nay'))) && /1 ngày HRM đổi sau chốt/.test(txt($('#bln-viec-nay'))) && /ngày sẵn sàng chốt/.test(txt($('#bln-viec-nay'))), `F2b. dòng Việc hôm nay đếm ngày theo trạng thái (${txt($('#bln-viec-nay'))})`);
    // ---- F3: 3 khối ca, mỗi khối đủ 4 cơ sở
    const khoi = (c) => $(`#bln-ngay .bln-ca[data-ca="${c}"]`);
    ok(['Sáng', 'Chiều', 'Tối'].every((c) => khoi(c) && ['LHP', 'ĐK', 'HS', 'LL'].every((cs) => khoi(c).querySelector(`[data-cs="${cs}"]`))), 'F3a. có 3 khối ca Sáng · Chiều · Tối, mỗi khối đủ 4 cơ sở LHP · ĐK · HS · LL');
    ok(/không có ai/.test(txt(khoi('Sáng')?.querySelector('tr.bln-trong[data-cs="HS"]'))) && /không có ai/.test(txt(khoi('Tối')?.querySelector('tr.bln-trong[data-cs="LHP"]'))), 'F3b. cơ sở không có ai ở ca đó vẫn có một dòng "không có ai"');
    { const cs = $$('#bln-ngay .bln-csx[data-db]'), co = cs.filter((x) => x.dataset.db !== 'khong');
      ok(co.length > 0 && co.every((x) => /^Định biên \d+ · có \d+$/.test(txt(x.querySelector('.db1'))) && /^HRM \d+/.test(txt(x.querySelector('.db2')))) && !/đủ định biên/.test(txt($('#bln-ngay')))
        && cs.filter((x) => x.dataset.db === 'thieu').every((x) => x.querySelector('.db1.do')) && cs.filter((x) => x.dataset.db === 'thua').every((x) => x.querySelector('.db1.cam')),
        `F3c. ô cơ sở ghi rõ "Định biên n · có m" + dòng HRM · trả ngoài…, thiếu chữ đỏ, thừa chữ cam (${co.length} ô: ${co.slice(0, 3).map(txt).join(' | ')} · ô cơ sở: ${$$('#bln-ngay .bln-csn').slice(0, 4).map(txt).join(' | ')})`); }
    const row = (e, c) => $$(`#bln-ngay tr.bln-dong[data-nv="${e.code}"]`).find((x) => !c || (x.closest('.bln-ca')?.dataset.ca ?? x.dataset.ca) === c);   // bảng ngày đã chốt: ca ở data-ca của dòng
    const xl = (e, c) => row(e, c)?.querySelector('td.bln-xl');
    const moCs = async (k) => { const b = $(`#bln-ngay [data-mocs="${k}"]`); if (b) { b.click(); await wait(() => !$(`#bln-ngay [data-mocs="${k}"]`), 30); await sleep(150); } };   // cơ sở khớp hết đang gập: bấm Mở
    // ---- F4: lệch 1,5 giờ → nhóm C, chữ xám, không nút
    ok(row(K) && row(K).dataset.nhom === 'c' && /Theo HRM\s*·?\s*web ghi 5 giờ/.test(txt(xl(K))) && !xl(K).querySelector('button, input') && xl(K).querySelector('.mo, .xam'), `F4. lệch 1,5 giờ: "Theo HRM · web ghi 5 giờ" chữ xám, không có nút (${txt(xl(K))})`);
    // ---- F5: lệch 2,5 giờ → nhóm B, 2 nút; bấm Theo HRM (Duyệt) → ✓ + Hoàn tác, máy chủ nhận đúng khoá
    { const ns = [...(xl(M)?.querySelectorAll('button[data-chon]') || [])];
      ok(row(M)?.dataset.nhom === 'b' && ns.map(txt).join('|') === 'Theo HRM (Duyệt)|Anh tự sửa trên HRM' && /lệch 2 giờ 30 phút/.test(txt(xl(M))), `F5a. lệch 2,5 giờ: lý do cam + 2 nút (${ns.map(txt).join('|')} · ${txt(xl(M))})`);
      const k = ns[0]?.dataset.chon, n0 = goi('app_bc_hrm_xong').length; ns[0]?.click();
      await wait(() => /✓ Theo HRM \(Duyệt\)/.test(txt(xl(M))), 60);
      const g = goi('app_bc_hrm_xong').slice(n0);
      ok(/✓ Theo HRM \(Duyệt\)/.test(txt(xl(M))) && xl(M).querySelector('button[data-hoan]') && /Hoàn tác/.test(txt(xl(M).querySelector('button[data-hoan]'))) && !xl(M).querySelector('button[data-chon]'), `F5b. bấm Theo HRM (Duyệt): ô ghi "✓ Theo HRM (Duyệt)" + Hoàn tác (${txt(xl(M))})`);
      ok(g.length === 1 && g[0].p_k === k && /^bln:/.test(k) && g[0].p_xong === true && g[0].p_month === month, `F5c. app_bc_hrm_xong nhận đúng khoá lệch giờ (${JSON.stringify(g)})`); }
    // ---- F6: ô tích tím việc máy tích sẵn; bỏ tích → khoá blb:
    { const c = () => xl(H)?.querySelector('input[data-tich]'), nhan = () => txt(c()?.closest('label'));
      ok(row(H)?.dataset.nhom === 'a' && c()?.checked && /^Máy lập phiếu cộng [\d.]+đ$/.test(nhan()), `F6a. việc máy x2 là ô tích tím tích sẵn (${nhan()})`);
      const n0 = goi('app_bc_hrm_xong').length; c()?.click();
      await wait(() => c() && !c().checked && goi('app_bc_hrm_xong').length > n0, 60);
      const g = goi('app_bc_hrm_xong').slice(n0);
      ok(g.length === 1 && /^blb:\d{8}:\d+$/.test(g[0].p_k) && g[0].p_k.slice(4, 12) === D.replace(/-/g, '') && g[0].p_xong === true && c() && !c().checked, `F6b. bỏ tích: bật khoá blb: của ngày, ô hết tích (${JSON.stringify(g)})`); }
    // ---- F9: ghi chú đỏ / xám (HS Tối chỉ có N nghỉ đổi ca — khớp hết nên gập, bấm Mở)
    await moCs('Tối|HS');
    { const gc = (e, c) => row(e, c)?.querySelector('.bln-ghi');
      ok(gc(A)?.classList.contains('do') && /trừ x2 lương [\d.]+đ/.test(txt(gc(A))), `F9a. nghỉ nhờ quản lý tìm, bị trừ x2: ghi chú chữ đỏ "trừ x2 lương …" (${txt(gc(A))})`);
      ok(gc(B)?.classList.contains('do') && /200\.000/.test(txt(gc(B))), `F9b. bỏ ca bị phạt: ghi chú chữ đỏ (${txt(gc(B))})`);
      ok(gc(N) && !gc(N).classList.contains('do') && /Nghỉ: Đổi ca/.test(txt(gc(N))), `F9c. nghỉ đổi ca: ghi chú chữ xám "Nghỉ: Đổi ca" (${txt(gc(N))})`); }
    // ---- F10: tiền ăn thông ca 2 cơ sở (P làm HS Chiều + LL Tối, cả hai khớp nên gập)
    await moCs('Chiều|HS'); await moCs('Tối|LL');
    { const tc = (c) => txt(row(P, c)?.querySelector('td.bln-tc'));
      ok(/12\.500\s*·?\s*phiếu cộng/.test(tc('Chiều')) && /12\.500\s*·?\s*phiếu cộng/.test(tc('Tối')), `F10. làm 2 cơ sở: cột Tiền ăn thông ca ghi "12.500 · phiếu cộng" ở từng dòng (${tc('Chiều')} | ${tc('Tối')})`); }
    // ---- chi tiết khi bấm dòng
    { const mo = $('#bln-ngay [data-mocs="Sáng|ĐK"]'); ok(!!mo && !row(Q, 'Sáng'), 'F3e. cơ sở khớp hết (ĐK Sáng): gọn một dòng có nút Mở');   // bản thiết kế mục 7: "N người · khớp hết"
      mo?.click(); await wait(() => row(Q, 'Sáng'), 30);
      row(Q, 'Sáng')?.querySelector('td.bln-ten')?.click(); await wait('#bln-ngay .bln-ct', 30);
      const ct = $('#bln-ngay .bln-ct');
      ok(!!ct && /Vào – Ra/.test(txt(ct)) && /Giờ tính lương/.test(txt(ct)) && /Thực nhận/.test(txt(ct)) && /06:45 – 12:30/.test(txt(ct)), `F3c. bấm vào dòng: mở chi tiết Mục · Web · HRM (${txt(ct).slice(0, 80)})`);
      row(Q, 'Sáng')?.querySelector('td.bln-ten')?.click(); await sleep(300); ok(!$('#bln-ngay .bln-ct'), 'F3d. bấm lần nữa: gập chi tiết'); }
    // ---- F7: lọc chỉ chỗ cần xử lý
    { const n = Number((/\((\d+)/.exec(txt($('#bln-loc-can'))) || [])[1]);
      $('#bln-loc-can')?.click(); await sleep(400);
      const ds = $$('#bln-ngay tr.bln-dong');
      ok(n > 0 && ds.length === n && ds.every((x) => ['a', 'b'].includes(x.dataset.nhom)) && !row(K) && !row(Q), `F7a. "Chỉ chỗ cần xử lý (${n})": chỉ còn dòng cam và dòng tím (${ds.length} dòng: ${ds.map((x) => x.dataset.nhom).join('')})`);
      $('#bln-loc-tat')?.click(); await sleep(400); ok(!!row(K) && !!row(Q), 'F7b. bấm Tất cả: hiện lại mọi dòng'); }
    // ---- S: "Sửa các dòng đã chọn" (anh Tiến chốt 28/12/2026 — tệp 363): Chủ cho máy sửa HRM trước khi Chốt ngày; dòng máy nhận việc thì khoá; Mở lại dòng
    { const nut = () => $('#bln-suasom'), som = (e, c) => xl(e, c)?.querySelector('[data-som]');
      if (role !== 'chu') {
        ok(!nut() && !$('#bln-som-w'), 'S1. Quản lý tổng không thấy nút "Sửa các dòng đã chọn"');
        let chan = false; try { await rpc('app_bln_sua_som', { p_ngay: D, p_moi: [{ k: 'lich:1', nguon: 'phat', dong: 'x' }], p_khoa: [], p_lai: null }); } catch (e) { chan = /Chỉ Chủ/.test(e.message); } ok(chan, 'S1b. máy chủ chặn Quản lý tổng cho máy sửa trước khi chốt ngày');
        let chan2 = false; try { await rpc('app_bln_dong_mo', { p_ngay: D, p_dong: 'x' }); } catch (e) { chan2 = /Chỉ Chủ/.test(e.message); } ok(chan2, 'S1c. máy chủ chặn Quản lý tổng mở lại dòng');
      } else {
        const n = Number((/\((\d+)\)/.exec(txt(nut())) || [])[1]);
        ok(!!nut() && !nut().disabled && n >= 2 && $('#bln-chot') && /dòng đã chọn xong có \d+ việc máy/.test(txt($('#bln-som-w'))), `S1. Chủ thấy nút "Sửa các dòng đã chọn" sáng, ghi số dòng (${txt(nut())})`);
        window.__BLN.may_hoi = new Date(Date.now() + 7 * 3600e3 - 5 * 60e3).toISOString().slice(0, 19).replace('T', ' ');   // máy hỏi việc 5 phút trước
        ok(!$('#bln-tiendo'), 'S1d. ngày chưa có việc máy: chưa có thanh tiến độ');
        nut().click(); await wait(() => $('dialog[open] #bln-som-f'), 40);
        const f = $('dialog[open] #bln-som-f'), cb = [...(f?.querySelectorAll('input[name=dg]') || [])], nhan = (c) => txt(c.closest('label'));
        ok(cb.length === n && cb.every((c) => c.checked) && cb.some((c) => nhan(c).includes(`${B.code} –`)) && !cb.some((c) => nhan(c).includes(`${H.code} –`)) && !cb.some((c) => nhan(c).includes(`${M.code} –`)),
          `S2a. hộp chọn: ${n} dòng tích sẵn, có dòng bỏ ca, không có dòng đã bỏ tích việc máy (H) lẫn dòng không có việc máy (M) (${cb.map(nhan).join(' | ').slice(0, 200)})`);
        const cB = cb.find((c) => nhan(c).includes(`${B.code} –`)); if (cB) cB.checked = false;
        const n0 = goi('app_bln_sua_som').length; f?.requestSubmit();
        await wait(() => goi('app_bln_sua_som').length > n0 && $('#bln-som-ok'), 80); await sleep(300);
        const g = goi('app_bln_sua_som').slice(n0)[0] || {}, moi = g.p_moi || [];
        ok(g.p_ngay === D && moi.length >= n - 1 && moi.every((v) => v.dong && v.k && v.d === D) && !moi.some((v) => Number(v.e) === B.id) && (g.p_khoa || []).length === n - 1 && (g.p_khoa || []).every((x) => x.dong && Array.isArray(x.ks)),
          `S2b. bỏ tích dòng chưa chắc rồi bấm: máy chủ chỉ nhận việc của ${n - 1} dòng còn tích, kèm khoá dòng (${moi.map((v) => v.k).join(', ')})`);
        ok(!$('dialog[open]') && !!som(A) && /Máy đã nhận việc — dòng khoá/.test(txt(som(A))) && !!som(A).querySelector('button[data-modong]') && [...(xl(A)?.querySelectorAll('input[data-tich]') || [])].every((c) => c.disabled) && /Chờ máy làm/.test(txt(xl(A))),
          `S3a. dòng máy đã nhận việc: ghi "Máy đã nhận việc — dòng khoá", ô tích khoá, có trạng thái việc và nút Mở lại dòng (${txt(xl(A)).slice(0, 160)})`);
        ok(!som(B) && xl(B)?.querySelector('input[data-tich]') && !xl(B).querySelector('input[data-tich]').disabled, 'S3b. dòng anh bỏ tích trong hộp: không khoá, máy không đụng');
        ok(!!$('#bln-ls-som') && /Sửa trước khi chốt/.test(txt($('#bln-ls-som'))) && $('#bln-ngay')?.dataset.trang !== 'da_chot' && !!$('#bln-chot'), `S3c. ngày vẫn chưa chốt, có Lịch sử sửa HRM của ngày (${txt($('#bln-ls-som')).slice(0, 120)})`);
        { const td = $('#bln-tiendo'), tx = txt(td);
          ok(!!td && td.dataset.xong === '0' && Number(td.dataset.tong) >= n - 1 && /Máy đang sửa HRM/.test(tx) && /0 \/ \d+ việc xong/.test(tx) && /Máy hỏi việc lần cuối \d\d:\d\d · lượt kế tiếp khoảng \d\d:\d\d \(còn ~\d+ phút\)/.test(tx) && !!td.querySelector('.td-thanh i'),
            `S3e. thanh tiến độ máy sửa HRM: số việc xong / tổng, giờ máy hỏi việc lần cuối và lượt kế tiếp (${tx})`); }
        { const hang = $$('#bln-vm tbody tr'), li = $$('#bln-ls-som ol li');
          ok(hang.length === moi.length && hang.every((x) => x.dataset.trang === 'cho' && /Chờ máy làm/.test(txt(x))) && $$('#bln-vm thead th').map(txt).join('|') === 'Nhân viên|Cơ sở · Ca|Việc máy|Tiền|Giao lúc|Máy làm lúc|Kết quả' && li.length === 1 && /cho máy sửa HRM trước khi chốt ngày/.test(txt(li[0])),
            `S3f. lịch sử gộp một bảng: mỗi việc máy một dòng (${hang.length}), dòng riêng từng việc không lặp ở dưới (${li.length} dòng chung)`); }
        ok(Number((/\((\d+)\)/.exec(txt(nut())) || [])[1]) === 1, `S3d. nút còn mời đúng 1 dòng chưa giao máy (${txt(nut())})`);
        { const kq = (window.__BLN.khoa[D] || []).flatMap((x) => x.ks)[0]; let chan = false;
          try { await rpc('app_bc_hrm_xong', { p_month: month, p_k: kq, p_xong: true }); } catch (e) { chan = /Mở lại dòng/.test(e.message); } ok(!!kq && chan, `S4. máy chủ chặn đổi lựa chọn của dòng đã khoá (${kq})`); }
        const m0 = goi('app_bln_dong_mo').length; som(A).querySelector('button[data-modong]').click();
        await wait(() => goi('app_bln_dong_mo').length > m0 && !som(A), 80); await sleep(200);
        ok(!som(A) && [...(xl(A)?.querySelectorAll('input[data-tich]') || [])].every((c) => !c.disabled) && (window.__BLN.may[D] || []).some((z) => z.trang === 'huy' && Number(z.e) === A.id) && /Mở lại dòng/.test(txt($('#bln-ls-som'))),
          'S5. Mở lại dòng: hết khoá, ô tích bấm lại được, việc máy chưa làm đã huỷ, có ghi lịch sử');
        // dọn: mở lại các dòng còn khoá để phần F8 (Chốt ngày) chạy như cũ
        for (let i = 0; i < 6 && $('#bln-ngay button[data-modong]'); i++) { const k0 = goi('app_bln_dong_mo').length; $('#bln-ngay button[data-modong]').click(); await wait(() => goi('app_bln_dong_mo').length > k0, 40); await sleep(250); }
        ok(!$('#bln-ngay [data-som]') && !(window.__BLN.khoa[D] || []).length, 'S6. mở lại hết: không còn dòng khoá');
        window.__BLN.may[D] = []; window.__BLN.ls[D] = [];
      } }
    // ---- F8: Chốt ngày mờ khi còn chỗ cam, sáng khi hết; bấm → máy chủ nhận số lúc chốt, việc đang tích, việc bỏ tích; ngày thành 🔒
    { const n0 = goi('app_bc_hrm_xong').length; xl(M)?.querySelector('button[data-hoan]')?.click(); await wait(() => xl(M)?.querySelector('button[data-chon]'), 60); await sleep(200);   // Hoàn tác chỗ đã chọn ở F5 → lại còn chỗ cam
      const g = goi('app_bc_hrm_xong').slice(n0);
      ok(g.length === 1 && /^bln:/.test(g[0].p_k) && g[0].p_xong === false && xl(M)?.querySelectorAll('button[data-chon]').length === 2 && !/✓/.test(txt(xl(M))), `F5d. Hoàn tác: máy chủ bỏ khoá, ô lại hiện lý do cam + 2 nút (${JSON.stringify(g)})`); }
    ok(!!$('#bln-chot') && $('#bln-chot').disabled && $$('#bln-ngay tr.bln-dong[data-nhom="b"]').length > 0 && /Còn \d+ chỗ chưa chọn/.test(txt($('#bln-chot').closest('.bln-chot-thanh') || $('#bln-ngay'))), 'F8a. còn chỗ cam: nút Chốt ngày (cuối trang ngày) mờ, ghi "Còn N chỗ chưa chọn"');
    for (let i = 0; i < 20; i++) { const b = $$('#bln-ngay tr.bln-dong[data-nhom="b"] td.bln-xl button[data-chon]').find((x) => !x.dataset.link); if (!b) break; b.click(); await sleep(500); }
    ok(!$$('#bln-ngay td.bln-xl button[data-chon]').some((x) => !x.dataset.link) && $('#bln-ngay')?.dataset.trang === 'san_sang' && tt(D) === 'san_sang' && !$('#bln-chot').disabled, `F8b. chọn hết chỗ cam: ngày "Sẵn sàng chốt", nút Chốt ngày sáng (${$('#bln-ngay')?.dataset.trang})`);
    // F8h (rà soát cuối I5): người khác vừa Hoàn tác một chỗ (máy chủ) sau khi trang mở → bấm Chốt ngày: tải lại, thấy số đổi → KHÔNG chốt, báo xem lại
    { const kb = (window.__BCH_XONG[month] || []).filter((k) => /^bln:/.test(k)), n0 = goi('app_bln_ngay_chot').length;
      window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((k) => k !== kb[0]);
      $('#bln-chot').click(); await wait('#bln-chot-doi', 80);
      ok(kb.length > 0 && !!$('#bln-chot-doi') && goi('app_bln_ngay_chot').length === n0 && $('#bln-ngay')?.dataset.trang !== 'da_chot' && $$('#bln-ngay td.bln-xl button[data-chon]').some((x) => !x.dataset.link),
        `F8h. số vừa đổi sau khi mở trang → không chốt, báo xem lại, chỗ cam hiện lại (${txt($('#bln-chot-doi')).slice(0, 80)})`);
      for (let i = 0; i < 20; i++) { const b = $$('#bln-ngay tr.bln-dong[data-nhom="b"] td.bln-xl button[data-chon]').find((x) => !x.dataset.link); if (!b) break; b.click(); await sleep(500); } }
    // F8i (rà soát 31/12 lần 9): bấm Chốt ngày mà đọc lại file HRM không được (nhoDoc lỗi trả null) → KHÔNG chốt theo file có thể đã cũ, báo; bấm lại được
    //   (trước: lặng lẽ chốt theo file đang có trên trang, lại nhận giờ lấy file mới của nhật ký máy — việc máy lỗi có thể thành "không phải làm gì" sai).
    // F8i2 (rà soát lần 10): lần đọc file lỗi đó KHÔNG thay số của trang — lần 9 thay hết rồi mới báo → lần bấm sau lấy "số trước khi tải lại" từ số mới chưa vẽ,
    //   chốt luôn việc người khác vừa bỏ tích mà anh chưa thấy. Giữa hai lần bấm có người bỏ tích một việc máy → lần bấm sau báo "Số liệu ngày … vừa đổi", không chốt
    { const { khoaBoTich } = await import('../js/bln_ngay_tinh.js');
      const c = $$('#bln-ngay input[data-tich]:checked').filter((x) => !x.disabled)[0], k = c?.dataset.tich, n0 = goi('app_bln_ngay_chot').length, goc = JSON.stringify(window.__BCH_XONG || {});
      if (k) (window.__BCH_XONG[month] ||= []).push(khoaBoTich(D, k));
      window.__BCH_FILE_CU = true;
      $('#bln-chot')?.click(); await wait(() => /chưa đọc lại được file HRM/.test(txt($('#bln-chot-loi'))), 80);
      const t1 = txt($('#bln-chot-loi')), tich1 = !!$$('#bln-ngay input[data-tich]').find((x) => x.dataset.tich === k)?.checked;
      ok(/Chưa chốt được ngày \d\d\/\d\d: chưa đọc lại được file HRM/.test(t1) && goi('app_bln_ngay_chot').length === n0 && $('#bln-ngay')?.dataset.trang !== 'da_chot'
        && !!$('#bln-chot') && !$('#bln-chot').disabled, `F8i. đọc lại file HRM không được → không chốt, báo, nút Chốt ngày bấm lại được (${t1.slice(0, 120)})`);
      delete window.__BCH_FILE_CU;
      $('#bln-chot')?.click(); await wait(() => goi('app_bln_ngay_chot').length > n0 || !!$('#bln-chot-doi'), 80); await sleep(300);
      ok(!!k && tich1 && !!$('#bln-chot-doi') && goi('app_bln_ngay_chot').length === n0 && $('#bln-ngay')?.dataset.trang !== 'da_chot',
        `F8i2. giữa hai lần bấm có người bỏ tích việc máy ${k || '?'}: lần đọc file lỗi không thay số của trang → lần bấm sau báo "vừa đổi", không chốt (${txt($('#bln-chot-doi')).slice(0, 80) || 'không báo'} · gọi chốt ${goi('app_bln_ngay_chot').length - n0})`);
      window.__BCH_XONG = JSON.parse(goc);
      await di(`#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${D}`, () => $('#bln-ngay')?.dataset.d === D && $('#bln-ngay')?.dataset.trang === 'san_sang'); await sleep(300); }
    // F8i3 (rà soát lần 10): Chốt mọi ngày sẵn sàng mà đọc lại file HRM lỗi → "Chưa chốt được ngày nào: chưa tải lại được số liệu (…)", không chốt ngày nào
    //   (trước ghép vào chữ dừng ở ngày: "Dừng ở ngày chưa tải lại được số liệu — …")
    { await wait('#bln-chot-het', 40); const n0 = goi('app_bln_ngay_chot').length; window.__BCH_FILE_CU = true;
      $('#bln-chot-het')?.click(); await wait('#bln-chot-het-kq', 80); const t1 = txt($('#bln-chot-het-kq')); delete window.__BCH_FILE_CU;
      ok(/^Chưa chốt được ngày nào: chưa tải lại được số liệu \(chưa đọc lại được file HRM\) — anh thử lại sau ít phút\.$/.test(t1) && !/Dừng ở ngày/.test(t1)
        && $('#bln-chot-het-kq')?.classList.contains('error') && goi('app_bln_ngay_chot').length === n0,
        `F8i3. Chốt mọi ngày mà đọc lại file HRM lỗi → báo chưa tải lại được, không chốt ngày nào (${t1 || 'không thấy nút / câu báo'})`);
      await di(`#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${D}`, () => $('#bln-ngay')?.dataset.d === D && $('#bln-ngay')?.dataset.trang === 'san_sang'); await sleep(300); }
    // F8j (rà soát 31/12 lần 7): dấu đã chọn của tháng riêng cho từng lần dựng trang — bấm Chốt ngày rồi đổi sang tháng trước lúc trang còn đọc sổ: việc chốt dùng
    //   đúng dấu tháng này (trước: trang tháng kia dựng xong gán dấu của nó cho cả tệp → gói lúc đầu khác gói sau khi tải lại → dừng oan "số liệu vừa đổi"). Xong trả lại như cũ
    { const m2 = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 2, 1)).toISOString().slice(0, 7), n0 = goi('app_bln_ngay_chot').length;
      const goc = JSON.stringify({ B: window.__BLN, X: window.__BCH_XONG });
      window.__CHAM = { ...(window.__CHAM || {}), app_bln_ngay_doc: 1500 };
      $('#bln-chot').click(); await sleep(300);
      location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${m2}`;
      await wait(() => goi('app_bln_ngay_chot').length > n0 || /vừa đổi/.test(document.body.textContent || ''), 80); await sleep(500);
      const p = goi('app_bln_ngay_chot').slice(n0)[0], doiOan = /vừa đổi/.test(document.body.textContent || '');
      ok(p?.p_ngay === D && !doiOan, `F8j. bấm Chốt ngày rồi đổi sang tháng ${m2.slice(5)}/${m2.slice(0, 4)} lúc đang đọc sổ: ngày ${D.slice(8)} vẫn chốt theo dấu tháng này, không dừng oan "số liệu vừa đổi" (${p?.p_ngay || 'không chốt'}${doiOan ? ' · báo vừa đổi' : ''})`);
      delete window.__CHAM.app_bln_ngay_doc; for (const x of [...document.querySelectorAll('dialog[open]')]) x.close();
      const g0 = JSON.parse(goc); window.__BLN = g0.B; window.__BCH_XONG = g0.X;
      await di(`#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${D}`, () => $('#bln-ngay')?.dataset.d === D && $('#bln-ngay')?.dataset.trang === 'san_sang'); await sleep(300); }
    { const dong = $$('#bln-ngay tr.bln-dong').length, tich = $$('#bln-ngay input[data-tich]:checked').map((x) => x.dataset.ks.split(',')).flat(), n0 = goi('app_bln_ngay_chot').length;
      $('#bln-chot').click(); await wait(() => goi('app_bln_ngay_chot').length > n0 && $('#bln-ngay')?.dataset.trang !== 'san_sang', 80);
      const p = goi('app_bln_ngay_chot').slice(n0)[0] || {};
      ok(p.p_ngay === D && Array.isArray(p.p_so) && p.p_so.length >= dong && p.p_so.every((x) => x.dong && x.cho === false) && new Set(p.p_so.map((x) => x.dong)).size === p.p_so.length, `F8c. Chốt ngày gửi số lúc chốt đủ dòng, khoá dòng không trùng (${p.p_so?.length} số / ${dong} dòng)`);
      ok(Array.isArray(p.p_moi) && p.p_moi.length === tich.length && p.p_moi.every((v) => tich.includes(v.k) && v.d === D) && !p.p_moi.some((v) => /^x2:/.test(v.k)), `F8d. việc máy gửi = việc đang tích, không có việc đã bỏ tích (${(p.p_moi || []).map((v) => v.k).join(', ')})`);
      ok(Array.isArray(p.p_bo) && p.p_bo.some((x) => /^x2:/.test(x.k) && /Máy lập phiếu cộng/.test(x.chu)) && Array.isArray(p.p_chon) && p.p_chon.length > 0 && p.p_chon.every((x) => x.dong && x.cach), `F8e. việc bỏ tích và các chỗ đã chọn đi kèm (${JSON.stringify(p.p_bo)})`);
      ok(['da_chot', 'khop'].includes($('#bln-ngay')?.dataset.trang) && ['da_chot', 'khop'].includes(tt(D)) && /Đã chốt|Khớp|Máy/.test(txt(o(D))) && /Đã chốt lúc/.test(txt($('#bln-thanh'))) && !$('#bln-chot'), `F8f. chốt xong: ngày thành 🔒, thanh ngày ghi "Đã chốt lúc …", hết nút Chốt ngày (${$('#bln-ngay')?.dataset.trang})`);
      ok(!$('#bln-ngay td.bln-xl button[data-chon], #bln-ngay td.bln-xl button[data-hoan]') && $$('#bln-ngay input[data-tich]').every((x) => x.disabled), 'F8g. ngày đã chốt: không còn nút chọn / Hoàn tác, ô tích khoá'); }
    // ---- F11: Mở lại ngày chỉ Chủ
    ok(role === 'chu' ? !!$('#bln-mo') && /Mở lại ngày/.test(txt($('#bln-mo'))) : !$('#bln-mo'), `F11a. ${role === 'chu' ? 'Chủ thấy nút Mở lại ngày' : 'Quản lý tổng không thấy nút Mở lại ngày'}`);
    if (role === 'chu') { $('#bln-mo').click(); await wait(() => $('dialog[open] #bln-mongay-f'), 30);
      const f = $('dialog[open] #bln-mongay-f'); ok(!!f, 'F11b. bấm Mở lại ngày: hỏi lý do');
      if (f) { f.querySelector('[name=why]').value = 'Sửa nghỉ của ca chiều';
        // F11b2 (rà soát lần 6): đang gửi Mở lại ngày (máy chủ trả lời chậm) → Esc / Huỷ không đóng hộp (trước: hộp đóng mà ngày vẫn mở lại; lỗi thì mất câu báo)
        window.__CHAM = { ...(window.__CHAM || {}), app_bln_ngay_mo: 1200 }; f.querySelector('[type=submit]').click(); await sleep(150);
        { const dg = f.closest('dialog'), ev = new Event('cancel', { cancelable: true }); dg?.dispatchEvent(ev); dg?.querySelector('[data-x]')?.click(); await sleep(60);
          ok(!!dg && ev.defaultPrevented && dg.open && !!dg.querySelector('[data-x]')?.disabled, `F11b2. đang gửi Mở lại ngày: Esc / Huỷ không đóng hộp (Esc chặn: ${ev.defaultPrevented} · hộp mở: ${dg?.open})`); }
        delete window.__CHAM.app_bln_ngay_mo;
        await wait(() => goi('app_bln_ngay_mo').length && $('#bln-ngay')?.dataset.trang !== 'da_chot' && $('#bln-ngay')?.dataset.trang !== 'khop', 60);
        const m = goi('app_bln_ngay_mo')[0] || {}; ok(m.p_ngay === D && m.p_ly_do === 'Sửa nghỉ của ca chiều' && $('#bln-ngay')?.dataset.trang === 'san_sang' && !!$('#bln-chot'), `F11c. mở lại có lý do: ngày về "Sẵn sàng chốt", có lại nút Chốt ngày (${JSON.stringify(m)})`);
        // F11e (rà soát 31/12 lần 5): ngày mở lại còn việc máy LỖI (việc của lần chốt trước — ngày nay vẫn cần đúng việc đó) → Chốt ngày hỏi lại có câu
        //      "Còn 1 việc máy lỗi — máy không tự làm lại", số việc máy không đếm việc lỗi; anh bấm Huỷ thì không chốt
        { const so = (window.__BLN.may[D] || []).find((s) => s.trang === 'cho'), cu = so ? { ...so } : null; if (so) Object.assign(so, { trang: 'loi', loi: 'Lỗi thử lúc chốt' });
          await di(`${url}&ngay=${D}`, () => $('#bln-ngay')?.dataset.d === D && $('#bln-chot') && $('#bln-som-w') && !$('#bln-som-doc'));
          const nC = goi('app_bln_ngay_chot').length, cf0 = window.confirm; let cau = null; window.confirm = (q) => { cau = String(q); return false; };
          $('#bln-chot')?.click(); await sleep(400); window.confirm = cf0;
          ok(!!so && cau !== null && /Máy làm \d+ việc đã tích trên HRM/.test(cau) && /Còn 1 việc máy lỗi — máy không tự làm lại, Chốt ngày để nguyên/.test(cau) && goi('app_bln_ngay_chot').length === nC
            && $('#bln-ngay')?.dataset.trang === 'san_sang',
            `F11e. ngày mở lại còn 1 việc máy lỗi: Chốt ngày hỏi lại có "Còn 1 việc máy lỗi — máy không tự làm lại"; bấm Huỷ thì không chốt (${cau === null ? `không hỏi — nút ${$('#bln-chot') ? ($('#bln-chot').disabled ? 'mờ' : 'có') : 'không có'} · sổ ${so ? so.k : 'không có việc chờ'}` : cau.replace(/\s+/g, ' ').slice(-220)})`);
          // F11f (rà soát lần 6): câu hỏi chỉ tới chỗ thật có cách làm — mục "Việc máy lỗi" ngay trên nút Chốt ngày (trước: "cột Xử lý của dòng", mà dòng không khoá không ghi gì);
          //       mục đó ghi việc, lý do lỗi và cách làm (việc còn cần → Chốt ngày để nguyên, sau khi Chốt ngày Chủ bấm Thử lại); dòng thanh Chốt ngày có id riêng (không trùng câu lỗi Chốt)
          { const mo = $('#bln-mayloi-mo'), dg = mo?.querySelector(`[data-loiid="${so?.id}"]`), sp = $('#bln-chot-mayloi'), sau = mo && $('#bln-chot-w') && (mo.compareDocumentPosition($('#bln-chot-w')) & Node.DOCUMENT_POSITION_FOLLOWING);
            ok(!!so && /cách làm ghi ở mục "Việc máy lỗi", ngay trên nút Chốt ngày/.test(cau || '') && !!mo && mo.dataset.can === '1' && mo.classList.contains('do') && !!dg && dg.dataset.loicach === 'thu'
              && /Lỗi thử lúc chốt/.test(txt(dg)) && /Chốt ngày để nguyên việc này — sau khi Chốt ngày: Chủ bấm Thử lại/.test(txt(dg)) && !!sau && !!sp && /1 việc máy lỗi/.test(txt(sp)) && !$('#bln-chot-loi'),
              `F11f. ngày chưa chốt còn việc máy lỗi: mục "Việc máy lỗi" ngay trên Chốt ngày ghi lý do + cách làm, câu hỏi chỉ tới mục đó (${txt(mo).slice(0, 160)} · ${txt(sp)})`); }
          if (so) Object.assign(so, cu); await di(`${url}&ngay=${D}`, '#bln-ngay'); } } }
    // ---- F12: không còn khung Chốt tuần; đường cũ ?xem=tuan vẫn mở trang này
    ok(!$('#bln-tuan') && !/Chốt tuần/.test(txt($('#bln'))) && !$('#bln-cal'), 'F12a. trang không còn khung Chốt tuần, không còn lịch 31 ô kiểu cũ');
    await di('#/quan-ly/duyet-buoi?xem=tuan', () => $('#bln-ngay') || $('#db-page'));
    ok(location.hash.startsWith('#/quan-ly/chot-thang/luong-ngay') && !!$('#bln'), `F12b. đường cũ ?xem=tuan mở trang Đối soát lương HRM (${location.hash})`);
    // F12c (rà soát 31/12 lần 7): mở từ menu (địa chỉ chưa có tháng) → trang ghi tháng đang xem vào địa chỉ, chỉ tháng (không ghi ngày) — qua 00:00 ngày 1 trang
    //   không tự coi như "đã đổi tháng" (trước: tháng tính lại theo giờ mỗi lần hỏi → hộp đang mở bị đóng kèm câu báo sai, Ghép mã xong không vẽ lại)
    { await di('#/quan-ly/chot-thang/luong-ngay', '#bln'); await sleep(300);
      const q = new URLSearchParams(location.hash.split('?')[1] || '');
      ok(/^\d{4}-(0[1-9]|1[0-2])$/.test(q.get('thang') || '') && !q.has('ngay') && location.hash.startsWith('#/quan-ly/chot-thang/luong-ngay?'),
        `F12c. mở trang không có tháng: địa chỉ thêm tháng đang xem (không thêm ngày) (${location.hash})`); }

    // ==== Phần G — các phần trang giữ nguyên (chuyển từ bài trang cũ flow_bln304; thẻ Cuối tháng / Theo nhân viên làm lại ở phần việc 12, 13)
    const D12 = ng(12), xlD = (e, c) => $$(`#bln-ngay tr.bln-dong[data-nv="${e.code}"]`).find((x) => !c || x.closest('.bln-ca')?.dataset.ca === c)?.querySelector('td.bln-xl');
    // ---- G2: phiếu cộng / trừ nhập tay trong chi tiết dòng (không khoá theo ngày — R1: sửa tới Chốt tháng)
    await di(`${url}&ngay=${D}`, '#bln-ngay');
    if (/Hiện/.test(txt($('#bln-hienkhop')))) { $('#bln-hienkhop').click(); await sleep(300); }   // ngày đã chốt (Quản lý tổng không mở lại được): hiện cả dòng khớp
    { const ten = () => row(H, 'Sáng')?.querySelector('td.bln-ten'), them = () => $('#bln-ngay .bln-ct button[data-ktthem]'), ktd = () => $$('#bln-ngay .bln-ct [data-ktdong]');
      ten()?.click(); await wait(() => them(), 40);
      ok(!!them() && them().dataset.ktthem === String(H.id) && them().dataset.ktd === D && !ktd().length, `G2a. chi tiết dòng có nút "+ phiếu" (ngày ${$('#bln-ngay')?.dataset.trang === 'da_chot' || $('#bln-ngay')?.dataset.trang === 'khop' ? 'đã chốt — khoản không khoá theo ngày' : 'chưa chốt'}); chưa có phiếu nhập tay`);
      them()?.click(); await wait('#bln-kt-f', 40);
      { const f = $('#bln-kt-f'); if (f) { f.querySelector('input[name=cong][value="0"]').checked = true; f.tien.value = '45000'; f.tien.dispatchEvent(new Event('input')); f.ly_do.value = 'Làm vỡ ly'; f.querySelector('[type=submit]').click(); } }
      await wait(() => ktd().length === 1, 60); await sleep(200);
      const sv = goi('app_bc_hrm_khoan_save').pop() || {};
      ok(ktd().length === 1 && /45\.000đ/.test(txt(ktd()[0])) && /Làm vỡ ly/.test(txt(ktd()[0])) && /HRM chưa có phiếu/.test(txt(ktd()[0])) && ktd()[0].querySelector('button[data-ktsua]') && ktd()[0].querySelector('button[data-ktxoa]') && /Đã thêm phiếu/.test(txt($('#bln-fkq')))
        && sv.p_emp === H.id && sv.p_ngay === D && sv.p_cong === false && sv.p_tien === 45000, `G2b. thêm phiếu trừ: máy chủ nhận đúng, chi tiết dòng hiện phiếu (số tiền, nội dung, HRM chưa có phiếu, Sửa / Xoá) (${JSON.stringify(sv)})`);
      ktd()[0]?.querySelector('button[data-ktsua]')?.click(); await wait('#bln-kt-f', 40);
      { const f = $('#bln-kt-f'); ok(f?.tien.value === '45.000' && f?.ly_do.value === 'Làm vỡ ly', 'G2c. Sửa: hộp mở sẵn số tiền, nội dung');
        if (f) { f.tien.value = '60000'; f.tien.dispatchEvent(new Event('input')); f.querySelector('[type=submit]').click(); } }
      await wait(() => /60\.000đ/.test(txt(ktd()[0])), 60); await sleep(200); ok(ktd().length === 1 && /60\.000đ/.test(txt(ktd()[0])), 'G2d. sửa số tiền: chi tiết dòng đổi theo');
      ktd()[0]?.querySelector('button[data-ktxoa]')?.click(); await wait(() => !ktd().length, 60); await sleep(200);
      ok(!ktd().length && /Đã xoá phiếu/.test(txt($('#bln-fkq'))) && goi('app_bc_hrm_khoan_del').length === 1, 'G2e. Xoá: hỏi lại rồi xoá, phiếu biến mất');
      tran('G2'); }
    // ---- G3: Bù vào web ở cột Xử lý (Q có công trên HRM ngày 12, web không ghi)
    await di(`${url}&ngay=${D12}`, '#bln-ngay');
    { const bu = () => xlD(Q, 'Sáng')?.querySelector('button[data-bu]'), bo = () => xlD(Q, 'Sáng')?.querySelector('button[data-bobu]');
      ok(!!bu() && /Bù vào web/.test(txt(bu())) && new RegExp(`^lc:${Q.id}:${D12.replace(/-/g, '')}:\\d+$`).test(bu().dataset.bu) && bu().dataset.link === 'bu' && /không có ca trên web/.test(txt(xlD(Q, 'Sáng'))), `G3a. dòng "HRM có công, web không ghi" có nút Bù vào web ở cột Xử lý (${txt(xlD(Q, 'Sáng'))})`);
      bu()?.click(); await wait('#bln-bu-loi', 50);
      ok(!!$('#bln-bu-loi') && /chưa chốt/.test(txt($('#bln-bu-loi'))) && !!bu() && !goi('app_bc_hrm_xong').some((x) => String(x.p_k).startsWith('lc:')), 'G3b. ca web ngày đó chưa chốt: máy chủ chặn, báo rõ, nút giữ nguyên (không ghi khoá chọn)');
      const rk = { id: 940190, branch_id: br('ĐK').id, work_date: D12, shift: 'Sáng', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: D12 }; T.shift_reports.push(rk);
      bu()?.click(); await wait(() => bo(), 80); await sleep(200);
      ok(!!bo() && /✓ Bù vào web/.test(txt(xlD(Q, 'Sáng'))) && !bu() && goi('app_bc_hrm_bu').length >= 1 && !!$('#bln-bu-ok'), `G3c. chốt ca rồi bấm Bù: web ghi người này đi làm, ô ghi "✓ Bù vào web" + Hoàn tác (${txt(xlD(Q, 'Sáng'))})`);
      bo()?.click(); await wait(() => bu(), 80); await sleep(200);
      ok(!!bu() && !bo() && goi('app_bc_hrm_bo_bu').length === 1, 'G3d. Hoàn tác = Bỏ bù: về như trước, lại có nút Bù vào web');
      T.shift_reports.splice(T.shift_reports.indexOf(rk), 1); tran('G3'); }
    // ---- G4: Ghép mã thử việc (Z có ca web ngày 12, mã không có trên HRM; HRM có mã 777 cùng tên)
    { const Z = E[9];
      if (!Z) ok(false, 'G4. dữ liệu thử thiếu nhân viên thứ 10');
      else { const caZ = { e: Z.id, code: Z.code, name: Z.name, d: D12, cs: 'LHP', ca: 'Chiều', in: '12:30', out: '17:30', r: 940191, gio: 5, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false };
        window.__BLN_CA.push(caZ); window.__BCH_FILE[month].luong.data.nv['777'] = { ma: '777', ten: Z.name, email: '', luong: {}, ngay: {} };
        await di(`${url}&ngay=${D12}`, '#bln-ghep'); const gz = () => $(`#bln-ghep tr[data-ghep="${Z.id}"]`);
        ok(gz() && gz().querySelector('select')?.value === '777' && /trùng tên/.test(txt(gz())), 'G4a. khung Ghép mã thử việc: người có ca web mà mã không có trên HRM, gợi ý sẵn mã HRM trùng tên');
        gz()?.querySelector('button[data-ghepok]')?.click(); await wait(() => $(`#bln-ghep [data-ghepda="${Z.id}"]`), 80); await sleep(200);
        ok(window.__GHEP?.[Z.id] === '777' && !gz() && !!$(`#bln-ngay [data-maweb="${Z.code}"]`), 'G4b. bấm Ghép: lưu lên máy chủ, dòng của người đó ở trang ngày có nhãn "mã web …"');
        $(`#bln-ghep button[data-ghepbo="${Z.id}"]`)?.click(); await wait(() => gz(), 80); await sleep(200);
        ok(!window.__GHEP?.[Z.id] && !!gz() && !$('#bln-ngay [data-maweb]'), 'G4c. Bỏ ghép: về như trước');
        window.__BLN_CA = window.__BLN_CA.filter((x) => x !== caZ); delete window.__BCH_FILE[month].luong.data.nv['777']; } }
    // ---- F14 (22/12/2026 — máy bù cả ca + gộp câu): X đi làm HS Chiều ngày 09 (phiếu ca 12:30 – 17:30); HRM có mã (ca ngày 03) mà ngày 09 không chấm công, tự phạt 200.000đ
    //      → ô Xử lý MỘT câu "HRM không có ca · Thiếu chấm công": hai nút Máy bù cả ca đứng đầu, không còn nút "Anh tự sửa trên HRM"; bấm có phạt → khoá blq:…:2; Chốt ngày gửi việc ca:
    { const X = E[10], D9 = ng(9);
      if (!X) ok(false, 'F14. dữ liệu thử thiếu nhân viên thứ 11');
      else {
        const rX = { id: 940193, branch_id: br('HS').id, work_date: D9, shift: 'Chiều', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: D9 }; T.shift_reports.push(rX);
        const sX = { id: rX.id * 10, report_id: rX.id, employee_id: X.id, source: 'lich', worked: 1, time_in: '12:30', time_out: '17:30', absent_reason: null, cash_paid: null, role: null, note: null }; T.shift_report_staff.push(sX);
        const caX = { ...ca(X, rX, '12:30', '17:30', 5), d: D9 }; window.__BLN_CA.push(caX);   // ca() ghi sẵn ngày D
        const L0 = window.__BCH_FILE[month].luong.data, wbX = XL.utils.book_new();
        XL.utils.book_append_sheet(wbX, XL.utils.aoa_to_sheet([...XL.utils.sheet_to_json(wb.Sheets['Lương theo ca'], { header: 1 }), caH(X, ng(3), 'HS', 'Chiều', '12:30', '17:30', 5)]), 'Lương theo ca');
        XL.utils.book_append_sheet(wbX, XL.utils.aoa_to_sheet([dauNg, [dmy(D9), 'T2', 'Hrm', '00' + X.code, HRM_CS.HS, 0, 0, 0, 0, 0, 200000, 0, -200000]]), 'Lương theo ngày');
        window.__BCH_FILE[month].luong.data = docLuongHrm(await docTrang(new File([XL.write(wbX, { type: 'array', bookType: 'xlsx' })], 'Bao-cao-luong.xlsx')));
        try {
          await di(`${url}&ngay=${D9}`, '#bln-ngay'); await moCs('Chiều|HS');
          const ns = () => [...(xl(X, 'Chiều')?.querySelectorAll('button[data-chon]') || [])];
          ok(row(X, 'Chiều')?.dataset.nhom === 'b' && ns().map(txt).join('|') === 'Máy bù cả ca · không phạt|Máy bù cả ca · phạt quên 40.000đ|Thử việc, không lương|Nghỉ việc, không lương|Anh tự thêm trên HRM'
            && /HRM không có ca · Thiếu chấm công/.test(txt(xl(X, 'Chiều'))) && !/Anh tự sửa trên HRM/.test(txt(xl(X, 'Chiều'))),
            `F14a. đi làm mà HRM không chấm công, tự phạt: một câu, hai nút Máy bù cả ca đứng đầu, không còn "Anh tự sửa trên HRM" (${ns().map(txt).join('|')} · ${txt(xl(X, 'Chiều'))})`);
          const bP = ns()[1], k = bP?.dataset.chon, n0 = goi('app_bc_hrm_xong').length; bP?.click();
          await wait(() => /✓ Máy bù cả ca · phạt quên 40\.000đ/.test(txt(xl(X, 'Chiều'))), 60);
          const g = goi('app_bc_hrm_xong').slice(n0);
          ok(g.length === 1 && g[0].p_k === k && new RegExp(`^blq:\\d+:${D9.replace(/-/g, '')}:\\d+:2$`).test(k || '') && g[0].p_xong === true && !!xl(X, 'Chiều')?.querySelector('button[data-hoan]') && !xl(X, 'Chiều')?.querySelector('button[data-chon]'),
            `F14b. bấm "phạt quên 40.000đ": máy chủ nhận khoá blq:…:2, ô ghi ✓ + Hoàn tác (${JSON.stringify(g)} · ${txt(xl(X, 'Chiều'))})`);
          for (let i = 0; i < 20; i++) { const b = $$('#bln-ngay tr.bln-dong[data-nhom="b"] td.bln-xl button[data-chon]').find((x) => !x.dataset.link); if (!b) break; b.click(); await sleep(500); }
          const n1 = goi('app_bln_ngay_chot').length; $('#bln-chot')?.click(); await wait(() => goi('app_bln_ngay_chot').length > n1, 80); await sleep(300);
          const pc = goi('app_bln_ngay_chot').slice(n1)[0] || {}, v = (pc.p_moi || []).filter((x) => String(x.k).startsWith('ca:'));
          ok(v.length === 1 && v[0].k === `ca:${rX.id}:${X.id}` && v[0].loai === 'gio' && v[0].nguon === 'ca' && v[0].gio?.ben === 'ca' && v[0].gio.vao === '12:30' && v[0].gio.ra === '17:30' && v[0].gio.phat === true
            && v[0].d === D9 && (pc.p_chon || []).some((x) => x.cach === 'bu_ca_p'), `F14c. Chốt ngày gửi đúng một việc bù cả ca 12:30 – 17:30 có phạt quên, chỗ đã chọn ghi bu_ca_p (${JSON.stringify(v)})`);
          tran('F14');
        } finally {
          window.__BCH_FILE[month].luong.data = L0; window.__BLN_CA = window.__BLN_CA.filter((x) => x !== caX);
          T.shift_reports.splice(T.shift_reports.indexOf(rX), 1); T.shift_report_staff.splice(T.shift_report_staff.indexOf(sX), 1);
        } } }
    // ---- F15 (23/12/2026 — người mới, 2 ngày thử việc; anh chọn "Chỉ đánh dấu, anh vẫn bấm"): X đi làm HS Tối ngày 14, HRM không có ca, không phạt;
    //      ngày 14 (ngày D = 10 đã bị các bài trước chốt — Quản lý tổng không Mở lại được); máy chủ (app_bln_nguoi_moi) báo ngày 14 là ngày đi làm thứ 1 của X → chữ "Người mới — ngày thử việc thứ 1/2", nút Thử việc nổi, KHÔNG tự chọn
    { const X = E[10], D10 = ng(14);
      if (!X) ok(false, 'F15. dữ liệu thử thiếu nhân viên thứ 11');
      else {
        const rX = { id: 940194, branch_id: br('HS').id, work_date: D10, shift: 'Tối', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: D10 }; T.shift_reports.push(rX);
        const sX = { id: rX.id * 10, report_id: rX.id, employee_id: X.id, source: 'lich', worked: 1, time_in: '17:30', time_out: '23:00', absent_reason: null, cash_paid: null, role: null, note: null }; T.shift_report_staff.push(sX);
        const caX = { ...ca(X, rX, '17:30', '23:00', 5.5), d: D10, ca: 'Tối' }; window.__BLN_CA.push(caX);
        const L0 = window.__BCH_FILE[month].luong.data, wbX = XL.utils.book_new();
        XL.utils.book_append_sheet(wbX, XL.utils.aoa_to_sheet([...XL.utils.sheet_to_json(wb.Sheets['Lương theo ca'], { header: 1 }), caH(X, ng(3), 'HS', 'Chiều', '12:30', '17:30', 5)]), 'Lương theo ca');
        window.__BCH_FILE[month].luong.data = docLuongHrm(await docTrang(new File([XL.write(wbX, { type: 'array', bookType: 'xlsx' })], 'Bao-cao-luong.xlsx')));
        (window.__BLN ||= {}).moi = { [X.id]: [D10, ng(15)] };
        try {
          await di(`${url}&ngay=${D10}`, '#bln-ngay'); await moCs('Tối|HS');
          const o = () => xl(X, 'Tối'), nThu = () => [...(o()?.querySelectorAll('button[data-chon]') || [])].find((b) => txt(b) === 'Thử việc, không lương');
          ok(/HRM không có ca/.test(txt(o())) && /Người mới — ngày thử việc thứ 1\/2 \(2 ngày đầu không lương\)/.test(txt(o()?.querySelector('.bln-goiy')))
            && nThu()?.classList.contains('goiy') && !o()?.querySelector('button[data-hoan]') && row(X, 'Tối')?.dataset.nhom === 'b',
            `F15a. người mới, ngày đi làm thứ 1, HRM không có ca: chữ gợi ý + nút Thử việc nổi, chưa chọn sẵn (${txt(o())})`);
          const n0 = goi('app_bc_hrm_xong').length; nThu()?.click();
          await wait(() => /✓ Thử việc, không lương/.test(txt(o())), 60);
          ok(goi('app_bc_hrm_xong').length === n0 + 1 && !o()?.querySelector('.bln-goiy'), `F15b. anh bấm Thử việc → ✓, hết chữ gợi ý (${txt(o())})`);
          o()?.querySelector('button[data-hoan]')?.click(); await wait(() => !!o()?.querySelector('.bln-goiy'), 60);
          ok(!!nThu()?.classList.contains('goiy') && !o()?.querySelector('button[data-hoan]'), `F15c. Hoàn tác → chữ gợi ý và nút nổi hiện lại (${txt(o())})`);
          tran('F15');
        } finally {
          delete window.__BLN.moi; window.__BCH_FILE[month].luong.data = L0; window.__BLN_CA = window.__BLN_CA.filter((x) => x !== caX);
          T.shift_reports.splice(T.shift_reports.indexOf(rX), 1); T.shift_report_staff.splice(T.shift_report_staff.indexOf(sX), 1);
        } } }
    // ---- G1: file Báo cáo lương — chọn file mới, file sai tháng, file cũ chưa có phần tiền
    { const dat = (f) => { const dt = new DataTransfer(); dt.items.add(f); const i = $('#bln-fl'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); };
      await di(`${url}&ngay=${D}`, '#bln-ngay');
      dat(new File([XL.write(wb, { type: 'array', bookType: 'xlsx' })], 'Bao-cao-moi.xlsx')); await wait(() => /Bao-cao-moi/.test(txt($('#bln-f-ok'))), 80); await sleep(300);
      ok(!!$('#bln-f-luu') && window.__BCH_FILE[month]?.luong?.ten === 'Bao-cao-moi.xlsx' && !!$('#bln-ngay') && !!$('.bln-dai'), 'G1a. chọn file Báo cáo lương mới: đọc được, lưu lên web, trang ngày vẽ lại');
      const [y, m] = month.split('-').map(Number), khac = `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}-10`, wb2 = XL.utils.book_new();
      XL.utils.book_append_sheet(wb2, XL.utils.aoa_to_sheet([dauCa, caH(H, khac, 'LHP', 'Sáng', '06:45', '12:30', 5.75)]), 'Lương theo ca');
      dat(new File([XL.write(wb2, { type: 'array', bookType: 'xlsx' })], 'Sai-thang.xlsx')); await wait('#bln-f-lech', 80);
      ok(!!$('#bln-f-lech') && window.__BCH_FILE[month].luong.ten === 'Bao-cao-moi.xlsx', 'G1b. file sai tháng: báo rõ, không thay file đang lưu');
      window.__BCH_FILE[month].luong.data.coTien = false; await di(`${url}&ngay=${D}`, '#bln');
      ok(!!$('#bln-f-cu') && /chưa có phần tiền/.test(txt($('#bln-f-cu'))), 'G1c. file lưu từ trước (chưa có phần tiền): nhắc chọn lại file');
      window.__BCH_FILE[month].luong.data.coTien = true; }
    // ---- G5: thẻ Theo nhân viên (bấm ngày → Theo ngày) và thẻ Cuối tháng (Xuất file, Chốt bảng công tháng, Phiếu sẽ tải)
    await di(`${url}&ngay=${D}`, '#bln-ngay');
    { $('#bln-xem-nv')?.click(); await wait('#bnv-nguoi', 40); await sleep(150);   // 19/12 phần việc 13: thẻ mới mỗi lần một người (bỏ bảng mọi người — bản thiết kế mục 7.6)
      const laH = () => txt($('#bnv-ten')).startsWith(`${H.code} – `), q = $('#bnv-q');
      if (q) { q.value = String(H.code); q.dispatchEvent(new Event('change', { bubbles: true })); } await wait(laH, 30);
      ok(!!$('#bln-nvw #bnv') && location.hash.includes('xem=nv') && $('#bln-xem-nv')?.classList.contains('on') && laH() && !$('#bln-ngay'), 'G5a. thẻ Theo nhân viên: mỗi lần một người cả tháng (gõ mã → đúng người), địa chỉ nhớ xem=nv');
      $(`#bnv-ca tr[data-d="${D}"] a[data-den="${D}"]`)?.click(); await wait('#bln-ngay', 40); await sleep(200);
      ok($('#bln-ngay')?.dataset.d === D && !$('#bnv') && !location.hash.includes('xem=') && location.hash.includes(`ngay=${D}`) && $('#bln-xem-ngay')?.classList.contains('on'), 'G5b. bấm ngày ở bảng từng ca: sang trang ngày đó (Theo ngày)');
      $('#bln-xem-cuoi')?.click(); await wait('#bln-cuoiw', 40); await sleep(150);
      ok(location.hash.includes('xem=cuoi') && $('#bln-xem-cuoi')?.classList.contains('on') && !!$('#bln-cuoiw #blc #bln-xuat') && !!$('#bln-cuoiw #blc-b8') && !!$('#bln-ptk #bln-pt') && !$('#bln-ngay'), 'G5c. thẻ Cuối tháng (4 bước): khung bước 8 Chốt tháng, khung dự phòng Xuất file phiếu và bảng Phiếu sẽ tải');
      ok(role === 'chu' ? !!$('#blc-chot') : !$('#blc-chot') && !!$('#bln-chot-chu'), `G5d. tháng đã qua: ${role === 'chu' ? 'Chủ có nút Chốt tháng' : 'Quản lý tổng không có nút Chốt tháng'}`);
      await di(`${url}&ngay=${D}&xem=phieu`, '#bln-cuoiw'); ok($('#bln-xem-cuoi')?.classList.contains('on') && !!$('#bln-ptk #bln-pt'), 'G5e. đường cũ xem=phieu (Phiếu sẽ tải) mở thẻ Cuối tháng');
      tran('G5'); }
    // ---- G6: tháng đã Chốt bảng công — trang ngày không chốt / mở lại ngày, không nút chọn, không "+ phiếu"; Chủ Mở lại tháng có lý do
    window.__LUONG = { ...(window.__LUONG || {}), [month]: { qua_han: true, mo: false } };
    await di(`${url}&ngay=${D12}`, '#bln-ngay');
    ok(/Tháng đã Chốt tháng/.test(txt($('#bln-thanh'))) && $('#bln-chot')?.disabled !== false && !$('#bln-mo') && !$('#bln-chot-het') && !$('#bln-ngay td.bln-xl button') && $$('#bln-ngay input[data-tich]').every((x) => x.disabled), 'G6a. tháng đã chốt: trang ngày chỉ xem — nút Chốt ngày mờ, không Mở lại ngày, không nút chọn, ô tích khoá');
    row(Q, 'Sáng')?.querySelector('td.bln-ten')?.click(); await wait('#bln-ngay .bln-ct', 30); ok(!!$('#bln-ngay .bln-ct') && !$('#bln-ngay .bln-ct button[data-ktthem]'), 'G6b. tháng đã chốt: chi tiết dòng không còn nút "+ phiếu"');
    $('#bln-xem-cuoi')?.click(); await wait('#bln-cuoiw', 40); await sleep(150);
    ok(!!$('#bln-chot-da') && (role === 'chu' ? !!$('#bln-chot-mo') : !$('#bln-chot-mo') && /nhờ Chủ mở lại/.test(txt($('#bln-chot-da')))), `G6c. Cuối tháng: báo đã chốt, ${role === 'chu' ? 'Chủ có nút Mở lại' : 'Quản lý tổng không có nút Mở lại'}`);
    if (role === 'chu') { $('#bln-chot-mo')?.click(); await wait('#bln-mo-f', 30); const fm = $('#bln-mo-f'); if (fm) { fm.why.value = 'sửa thử'; fm.requestSubmit(); } await wait(() => $('#bln-chot-dangmo'), 80); await sleep(200);
      ok(!!$('#bln-chot-dangmo') && /sửa thử/.test(txt($('#bln-chot-dangmo'))) && window.__LUONG[month].mo === true, 'G6d. Chủ bấm Mở lại tháng (ghi lý do): khung báo đang mở lại kèm lý do'); }
    delete window.__LUONG[month]; tran('G6');
    // ---- G7: máy chủ chưa có tệp 304; đường trang Đối soát lương HRM cũ
    window.__BLN_CU = true; await di(url, '#bln'); ok(!!$('#bln-loi') && !$('#bln-ngay'), 'G7a. máy chủ chưa có tệp 304: báo lỗi rõ, trang không vỡ'); window.__BLN_CU = false;
    await di(`#/quan-ly/chot-thang/hrm?thang=${month}`, '#bln');
    ok(!!$('#bln') && location.hash.startsWith(`#/quan-ly/chot-thang/luong-ngay?thang=${month}`) && /luong-ngay/.test($$('a').find((a) => txt(a) === 'Đối soát lương HRM')?.getAttribute('href') || ''), 'G7b. đường trang Đối soát lương HRM cũ tự chuyển sang trang này (giữ tháng); mục menu trỏ sang trang này');
    tran('F13');
  } catch (e) { r.push(`LỖI ném: ${e?.message || e} ${String(e?.stack || '').split('\n').slice(0, 3).join(' | ')}`); }
  xong();
};
