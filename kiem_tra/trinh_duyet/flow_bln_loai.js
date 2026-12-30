// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bln_loai
// Bài thử 31/12/2026 — Chốt tháng › Đối soát lương HRM: thẻ THEO LOẠI VIỆC (anh Tiến chốt 30/12; bản thiết kế tai_lieu/superpowers/specs/2026-12-30-loc-theo-loai-viec-design.md).
// Dựng 2 ngày chưa chốt của tháng trước (dữ liệu giả): ngày D như flow_bln_ngay (H làm hộ x2 · A nghỉ nhờ quản lý tìm, trừ x2 · B bỏ ca phạt 200.000đ · N nghỉ đổi ca ·
// M lệch 2,5 giờ · K lệch 1,5 giờ · Q, R, P khớp) · ngày D2: R có ca web mà HRM không có · M lệch 2,5 giờ · Q chỉ có công trên HRM · một mã chỉ có trên HRM · LHP Chiều thiếu
// định biên · ngày 03 đã chốt (dòng HRM của A, B, N ngày 03 không được vào thẻ).
// Kiểm: L1 thẻ mở, 8 nút đúng thứ tự + đúng số · L2 bấm nhóm → danh sách theo ngày, "Mở ngày" · L3 nút chọn ở dòng của ngày khác ngày đang mở → khoá đúng ngày, dòng ở lại
// ✓ + Hoàn tác, số giảm; Hoàn tác trả lại · L4 lọc một người · L5 (Chủ) hộp gửi máy không tích sẵn, gửi đúng ngày + việc, dòng khoá; (Quản lý tổng) không có nút hộp ·
// L6 số đổi giữa lúc mở hộp và lúc gửi → dừng, không gọi máy chủ · L7 "Mở ngày" sang thẻ Theo ngày đúng ngày · L8 không tràn ngang.
// Rà soát 31/12: L5e2 đang gửi thì nút Gửi giữ mờ · L9 Ghép mã trong nhóm Ghép: một ô chọn mã, nút Ghép đọc đúng ô của dòng, đổi thẻ → địa chỉ có &loai= ·
// L10 ca Nghỉ hẳn chưa chọn tiền vào Nghỉ & x2 › Anh phải chọn (Chủ bấm được như trang ngày; Quản lý tổng chỉ xem).
// role=qlt: như Chủ, không có hộp gửi máy · role=ql: không vào được trang. Chạy cả test/phone.html?... (390px)
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => { const rong = $$('#root *').filter((x) => x.getBoundingClientRect().right > innerWidth + 1 && !x.closest('.bln-cuon')).slice(0, 4).map((x) => `${x.tagName.toLowerCase()}${x.id ? '#' + x.id : ''}.${[...x.classList].join('.')}`).join(' ');
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth}${rong ? ' · rộng: ' + rong : ''})`); };
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const role = new URLSearchParams(location.search).get('role');
  const xong = () => out.push({ route: 'bln_loai ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w, 250); await sleep(600); return x; };
  const goi = (ten) => (window.__LOG || []).filter((x) => x[0] === 'rpc' && x[1] === ten).map((x) => x[2]);
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const nay = new Date(Date.now() + 7 * 3600e3), month = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
    const ng = (n) => `${month}-${String(n).padStart(2, '0')}`, D = ng(10), D2 = ng(12), dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`, d8 = (d) => d.replace(/-/g, '');
    const url = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&xem=loai`;
    if (role === 'ql') {
      await di(url, '#bln, #bln-chu, .card');
      ok(!$('#bln') && !$('#blo'), 'L0. Quản lý cơ sở: không mở được trang Đối soát lương HRM (thẻ Theo loại việc)');
      let chan = false; try { await rpc('app_bln_sua_som', { p_ngay: D, p_moi: [{ k: 'lich:1', nguon: 'phat', dong: 'x' }], p_khoa: [], p_lai: null }); } catch (e) { chan = /Chỉ Chủ/.test(e.message); }
      ok(chan, 'L0b. máy chủ chặn Quản lý cơ sở cho máy sửa cả loạt');
      tran('L8'); xong(); return; }
    // ---- dữ liệu (giả): ngày D như flow_bln_ngay + ngày D2
    const me = await rpc('app_me');
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id);
    const [H, A, B, K, M, P, N, Q, R] = E, br = (c) => T.branches.find((b) => b.code === c);
    let rid = 953100;
    const rep = (d, cs, ca, staff, covers = []) => { const x = { id: ++rid, branch_id: br(cs).id, work_date: d, shift: ca, status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: d }; T.shift_reports.push(x);
      staff.forEach(([e, w, vao, ra], i) => T.shift_report_staff.push({ id: x.id * 10 + i, report_id: x.id, employee_id: e.id, source: 'lich', worked: w, time_in: w ? vao : null, time_out: w ? ra : null, absent_reason: w ? null : 'nghỉ', cash_paid: null, role: null, note: null }));
      T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
      covers.forEach((c, i) => T.shift_covers.push({ id: x.id * 10 + 5 + i, report_id: x.id, helper_name: null, hours: 5.75, x2: false, deduct_hours: 0, fine: 0, resolved_at: null, ...c }));
      if (covers.length) T.cover_reviews[x.id] = { set_at: `${d} 23:00:00`, ok_at: `${d} 23:00:00` };
      return x; };
    const S1 = rep(D, 'LHP', 'Sáng', [[H, 1, '06:45', '12:30'], [A, 0], [B, 0]], [{ absent_id: A.id, reason: 'nho_ql', helper_id: H.id, x2: true, deduct_hours: 5.75 }, { absent_id: B.id, reason: 'bo_ca', helper_id: null, fine: 200000 }]);
    const S2 = rep(D, 'ĐK', 'Sáng', [[Q, 1, '06:45', '12:30']]), S4 = rep(D, 'LL', 'Sáng', [[R, 1, '06:45', '12:30']]);
    const C1 = rep(D, 'LHP', 'Chiều', [[M, 1, '12:30', '17:30']]), C2 = rep(D, 'ĐK', 'Chiều', [[K, 1, '12:30', '17:30']]), C3 = rep(D, 'HS', 'Chiều', [[P, 1, '12:30', '17:30']]);
    rep(D, 'HS', 'Tối', [[N, 0]], [{ absent_id: N.id, reason: 'doi_ca', helper_id: null, hours: 5.5 }]); const T4 = rep(D, 'LL', 'Tối', [[P, 1, '17:30', '23:00']]);
    const U1 = rep(D2, 'LL', 'Sáng', [[R, 1, '06:45', '12:30']]), U2 = rep(D2, 'LHP', 'Chiều', [[M, 1, '12:30', '17:30']]);
    const ca = (e, rp, vao, ra, gio) => ({ e: e.id, code: e.code, name: e.name, d: rp.work_date, cs: T.branches.find((b) => b.id === rp.branch_id).code, ca: rp.shift, in: vao, out: ra, r: rp.id, gio, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false });
    window.__BLN_CA = [ca(H, S1, '06:45', '12:30', 5.75), ca(Q, S2, '06:45', '12:30', 5.75), ca(R, S4, '06:45', '12:30', 5.75), ca(M, C1, '12:30', '17:30', 5), ca(K, C2, '12:30', '17:30', 5), ca(P, C3, '12:30', '17:30', 5),
      ca(P, T4, '17:30', '23:00', 5.5), ca(R, U1, '06:45', '12:30', 5.75), ca(M, U2, '12:30', '17:30', 5)];
    window.__BCH_TC = [{ employee_id: P.id, date: D, ca: [{ report_id: C3.id, shift: 'Chiều', branch_id: br('HS').id, branch: 'HS', in: '12:30', out: '17:30', gio: 5 }, { report_id: T4.id, shift: 'Tối', branch_id: br('LL').id, branch: 'LL', in: '17:30', out: '23:00', gio: 5.5 }] }];
    window.__BCH_XONG = {}; window.__BLN_CU = false; window.__BCH_KHOAN = [];
    // định biên: ngày D đủ người (như flow_bln_ngay) · ngày D2 LHP Chiều cần 2, có 1 (M) → thiếu 1
    window.__BLN_DB = [{ date: D, shift: 'Sáng', branch: 'LHP', need: 1 }, { date: D, shift: 'Sáng', branch: 'ĐK', need: 1 }, { date: D, shift: 'Chiều', branch: 'HS', need: 1 }, { date: D2, shift: 'Chiều', branch: 'LHP', need: 2 }];
    const { xlsx } = await import('../js/excel.js'); const XL = await xlsx(); const { HRM_CS, docLuongHrm } = await import('../js/bang_cong_hrm_tinh.js'); const { docTrang } = await import('../js/bang_cong_hrm.js');
    const dmy = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phụ cấp ca', 'Thực nhận'];
    const LA = { code: '99871', name: 'Người Lạ Thử' };   // mã chỉ có trên HRM (giả)
    const TEN = { 'Sáng': ['Ca Sáng', '06:45 - 12:30'], 'Chiều': ['Ca chiều', '12:30 - 17:30'], 'Tối': ['Ca tối', '17:30 - 23:00'] };
    const caH = (e, d, cs, c, vao, ra, gio) => [dmy(d), 'T2', e.name === LA.name ? LA.name : 'Hrm', '00' + e.code, 'Bán thời gian', 20000, 'Chính thức', 20000, HRM_CS[cs] || cs, 'Phục vụ', TEN[c][0], 'Ca thường', TEN[c][1], vao, ra, gio, Math.round(gio * 20000), 0, 0, 0, 0, Math.round(gio * 20000)];
    const dauNg = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Số ca', 'Giờ tính lương', 'Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận'];
    const wb = XL.utils.book_new();
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauCa, caH(H, D, 'LHP', 'Sáng', '06:45', '12:30', 5.75), caH(Q, D, 'ĐK', 'Sáng', '06:45', '12:30', 5.75), caH(R, D, 'LL', 'Sáng', '06:45', '12:30', 5.75),
      caH(M, D, 'LHP', 'Chiều', '15:00', '17:30', 2.5), caH(K, D, 'ĐK', 'Chiều', '14:00', '17:30', 3.5), caH(P, D, 'HS', 'Chiều', '12:30', '17:30', 5), caH(P, D, 'LL', 'Tối', '17:30', '23:00', 5.5),
      caH(A, ng(3), 'LHP', 'Sáng', '06:45', '12:30', 5.75), caH(B, ng(3), 'LHP', 'Sáng', '06:45', '12:30', 5.75), caH(N, ng(3), 'HS', 'Tối', '17:30', '23:00', 5.5),
      caH(Q, D2, 'ĐK', 'Sáng', '06:45', '12:30', 5.75), caH(M, D2, 'LHP', 'Chiều', '15:00', '17:30', 2.5), caH(LA, D2, 'HS', 'Sáng', '06:45', '12:30', 5.75)]), 'Lương theo ca');
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauNg]), 'Lương theo ngày');
    const L = docLuongHrm(await docTrang(new File([XL.write(wb, { type: 'array', bookType: 'xlsx' })], 'Bao-cao-luong.xlsx')));
    window.__BCH_FILE = { [month]: { luong: { data: L, ten: 'Bao-cao-luong.xlsx', n: 1, at: `${ng(14)} 08:39:00`, by: 'Máy' } } };
    // ngày 03 đã chốt (khớp) — dòng HRM của A, B, N ngày 03 không vào thẻ; mọi ngày khác chưa chốt
    window.__BLN = { ngay: { [ng(3)]: { chot: { luc: `${ng(4)} 09:00:00`, boi: 'Chủ thử', nguon: 'nut' }, da_chot: true, trang: 'khop' } }, so: {}, ls: {}, may: {}, khoa: {} };
    // ================= L1. mở thẻ: 8 nút đúng thứ tự, đúng số; mở nhóm đầu tiên còn việc (Ghép mã với HRM) =================
    await di(url, '#blo, #bln-loi');
    const nut = (k) => $(`#blo-nhom button[data-loai="${k}"]`), so = (k) => txt(nut(k)?.querySelector('.so'));
    const THU = ['Ghép mã với HRM', 'Ca thiếu trên HRM', 'Ca thiếu / sai trên web', 'Giờ', 'Nghỉ & x2', 'Phạt & phiếu', 'Định biên', 'Trả ngoài'];
    ok(!!$('#bln-loaiw #blo') && $('#bln-xem-loai')?.classList.contains('on') && !$('#bln-ngay') && $$('#bln-xem-ngay, #bln-xem-nv, #bln-xem-loai, #bln-xem-cuoi').map(txt).join('|') === 'Theo ngày|Theo nhân viên|Theo loại việc|Cuối tháng',
      `L1a. thẻ Theo loại việc mở, nằm giữa Theo nhân viên và Cuối tháng (${$$('.bln-xem button').map(txt).join('|')})`);
    const tenNut = (b) => { const c = b.cloneNode(true); c.querySelectorAll('.so, .truoc').forEach((x) => x.remove()); return txt(c); };
    ok($$('#blo-nhom button[data-loai]').map(tenNut).join('|') === THU.join('|'), `L1b. 8 nút nhóm đúng thứ tự (${$$('#blo-nhom button').map(txt).join(' | ')})`);
    const SO0 = { ghep: '1', ca_hrm: '1', ca_web: '1', gio: '2', nghi: '3', phat: '0 — xong', dinh: '1', tra: '0 — xong' };
    ok(Object.entries(SO0).every(([k, v]) => so(k) === v), `L1c. số trên nút đúng (${Object.keys(SO0).map((k) => `${k} ${so(k)}`).join(' · ')})`);
    ok($('#blo')?.dataset.k === 'ghep' && nut('ghep')?.classList.contains('on') && /nên làm trước/.test(txt(nut('ghep'))), `L1d. mở nhóm đầu tiên còn việc: Ghép mã với HRM, ghi "nên làm trước" (${$('#blo')?.dataset.k})`);
    ok(!$$('#blo tr.blo-dong').some((x) => x.dataset.d === ng(3)) && !$(`#blo section.blo-ngay[data-d="${ng(3)}"]`), 'L1e. ngày đã chốt (03) không vào thẻ');
    { const le = $('#blo-le'), ma = $$('#blo tr.blo-dong'), dg = ma.find((x) => x.dataset.d === D2);
      ok(!!$('#blo-ghep-het') && !!le && txt(le).includes(LA.code) && !!dg && /Mã chỉ có trên HRM/.test(txt($('#blo'))) && !!dg.querySelector('button[data-chon]'),
        `L1f. nhóm Ghép: không còn mã web phải ghép · bảng mã HRM chưa thuộc ai có ${LA.code} · dòng "mã chỉ có trên HRM" ngày ${dm(D2)} có nút chọn (${txt(dg?.querySelector('td.bln-xl'))})`); }
    tran('L8a');
    // ================= L2. bấm nhóm Giờ: danh sách theo ngày (D và D2), có "Mở ngày", địa chỉ trang nhớ nhóm =================
    nut('gio')?.click(); await wait(() => $('#blo')?.dataset.k === 'gio', 30); await sleep(200);
    const sec = (d) => $(`#blo section.blo-ngay[data-d="${d}"]`), dong = (d, e) => sec(d)?.querySelector(`tr.blo-dong[data-nv="${e.code}"]`), xl = (d, e) => dong(d, e)?.querySelector('td.bln-xl');
    ok($$('#blo section.blo-ngay').map((x) => x.dataset.d).join(',') === `${D},${D2}` && !!sec(D)?.querySelector(`a[data-den="${D}"]`) && /Mở ngày/.test(txt(sec(D2)?.querySelector(`a[data-den="${D2}"]`)))
      && !!dong(D, M) && !!dong(D2, M) && !dong(D, K), `L2a. nhóm Giờ: 2 ngày ${dm(D)}, ${dm(D2)}, mỗi ngày có "Mở ngày dd/mm"; dòng M lệch 2,5 giờ có, dòng K lệch 1,5 giờ không (${$$('#blo section.blo-ngay').map((x) => x.dataset.d).join(',')})`);
    ok(/[?&]xem=loai/.test(location.hash) && /[?&]loai=gio/.test(location.hash), `L2b. địa chỉ trang nhớ thẻ + nhóm (${location.hash})`);
    ok(/2 dòng còn phải chọn/.test(txt($('#blo-dau h3'))) && /2 ngày/.test(txt($('#blo-dau h3'))), `L2c. đầu nhóm: "Giờ · 2 dòng còn phải chọn · 2 ngày" (${txt($('#blo-dau h3'))})`);
    tran('L8b');
    // ================= L3. nút chọn ở dòng của ngày D2 (thẻ Theo ngày đang mở ngày D): khoá đúng ngày D2, dòng ở lại ✓ + Hoàn tác, số giảm; Hoàn tác trả lại =================
    { const ns = [...(xl(D2, M)?.querySelectorAll('button[data-chon]') || [])], b0 = ns.find((b) => /Theo HRM/.test(txt(b))), k = b0?.dataset.chon, n0 = goi('app_bc_hrm_xong').length;
      ok(!!b0 && /^bln:/.test(k || '') && k.includes(d8(D2)), `L3a. dòng M ngày ${dm(D2)} có nút "Theo HRM (Duyệt)", khoá chứa ngày ${dm(D2)} (${k})`);
      b0?.click(); await wait(() => /✓ Theo HRM/.test(txt(xl(D2, M))), 60); await sleep(200);
      const g = goi('app_bc_hrm_xong').slice(n0);
      ok(g.length === 1 && g[0].p_k === k && g[0].p_xong === true && g[0].p_month === month, `L3b. app_bc_hrm_xong nhận đúng khoá của ngày ${dm(D2)} (${JSON.stringify(g)})`);
      ok(!!dong(D2, M) && /✓ Theo HRM \(Duyệt\)/.test(txt(xl(D2, M))) && !!xl(D2, M)?.querySelector('button[data-hoan]') && !xl(D2, M)?.querySelector('button[data-chon]') && so('gio') === '1'
        && /1 dòng còn phải chọn · 1 đã chọn/.test(txt($('#blo-dau h3'))), `L3c. dòng ở lại: "✓ Theo HRM (Duyệt)" + Hoàn tác; nút Giờ còn 1 (${txt(xl(D2, M))} · ${so('gio')} · ${txt($('#blo-dau h3'))})`);
      const h0 = goi('app_bc_hrm_xong').length; xl(D2, M)?.querySelector('button[data-hoan]')?.click();
      await wait(() => xl(D2, M)?.querySelector('button[data-chon]'), 60); await sleep(200);
      const g2 = goi('app_bc_hrm_xong').slice(h0);
      ok(g2.length === 1 && g2[0].p_k === k && g2[0].p_xong === false && so('gio') === '2' && !/✓/.test(txt(xl(D2, M))), `L3d. Hoàn tác: bỏ khoá, nút chọn hiện lại, nút Giờ về 2 (${JSON.stringify(g2)} · ${so('gio')})`); }
    // ================= L4. lọc một người (M): số đổi, Định biên "không theo người", danh sách chỉ người đó; người không có việc ở nhóm → chữ trống; Bỏ lọc =================
    { const sel = $('#blo-ai'), opt = [...(sel?.options || [])], oM = opt.find((o) => o.textContent.includes(`${M.code} – ${M.name}`));
      ok(!!sel && opt[0]?.value === '' && /Tất cả nhân viên/.test(opt[0]?.textContent) && !!oM && /\(2 việc\)/.test(oM.textContent), `L4a. ô Nhân viên: "Tất cả nhân viên" + "mã – tên (n việc)" (${opt.map((o) => o.textContent).join(' | ').slice(0, 200)})`);
      sel.value = oM?.value || ''; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(() => $('#blo')?.dataset.ai === oM?.value, 30); await sleep(200);
      ok(so('gio') === '2' && so('ca_hrm') === '0 — xong' && so('nghi') === '0 — xong' && nut('dinh')?.disabled && /không theo người/.test(txt(nut('dinh'))) && !!$('#blo-dang-loc') && !!$('#blo-bo')
        && $$('#blo tr.blo-dong').every((x) => x.dataset.nv === M.code), `L4b. lọc M: Giờ 2, nhóm khác 0 — xong, Định biên "— không theo người", có Bỏ lọc (${Object.keys(SO0).map((k) => `${k} ${so(k)}`).join(' · ')})`);
      ok(new RegExp(`[?&]ai=${encodeURIComponent(oM?.value || '')}`).test(location.hash), `L4c. địa chỉ trang nhớ người đang lọc (${location.hash})`);
      nut('ca_hrm')?.click(); await wait(() => $('#blo')?.dataset.k === 'ca_hrm', 30); await sleep(200);
      ok(!!$('#blo-trong') && /Người này không có việc ở nhóm này/.test(txt($('#blo-trong'))) && !$$('#blo tr.blo-dong').length, `L4d. người không có việc ở nhóm đang xem: danh sách trống có chữ (${txt($('#blo-trong'))})`);
      tran('L8c');
      $('#blo-bo')?.click(); await wait(() => !$('#blo-bo'), 30); await sleep(200);
      ok($('#blo-ai')?.value === '' && so('ca_hrm') === '1' && so('dinh') === '1' && !nut('dinh')?.disabled && !!dong(D2, R), `L4e. Bỏ lọc: về tất cả nhân viên, số trở lại (${Object.keys(SO0).map((k) => `${k} ${so(k)}`).join(' · ')})`); }
    // ---- nhóm Định biên: ca thiếu có nút Đồng ý
    nut('dinh')?.click(); await wait(() => $('#blo')?.dataset.k === 'dinh', 30); await sleep(200);
    { const t = $(`#blo tr[data-db="${D2}|Chiều|LHP"]`);
      ok(!!t && /thiếu 1/.test(txt(t)) && !!t.querySelector('button[data-chon]') && $$('#blo tr[data-db]').length === 1, `L2d. nhóm Định biên: LHP Chiều ngày ${dm(D2)} thiếu 1, có nút chọn (${txt(t)})`); }
    // ================= L5. hộp "Cho máy sửa cả loạt" ở nhóm Nghỉ & x2 =================
    nut('nghi')?.click(); await wait(() => $('#blo')?.dataset.k === 'nghi', 30); await sleep(200);
    ok($$('#blo-sub button[data-sub]').map((b) => txt(b)).join('|') === 'Anh phải chọn 0|Máy làm sau khi Chốt ngày 3|Đã khớp / không phải làm 1', `L5a. Nghỉ & x2: ba phần (${$$('#blo-sub button').map(txt).join(' | ')})`);
    ok($('#blo-sub button[data-sub="may"]')?.classList.contains('on') && !$('#blo-sub button[data-sub="chon"]')?.classList.contains('on') && !$('#blo-trong'),
      `L5a2. "Anh phải chọn" 0 dòng → mở thẳng "Máy làm sau khi Chốt ngày", không để danh sách trống (${$('#blo-sub button.on') ? txt($('#blo-sub button.on')) : 'không nút nào'})`);
    $('#blo-sub button[data-sub="chon"]')?.click(); await wait(() => $('#blo-sub button[data-sub="chon"]')?.classList.contains('on'), 30); await sleep(200);
    ok(!!$('#blo-trong'), 'L5a3. vẫn bấm xem được "Anh phải chọn" (trống)');
    $('#blo-sub button[data-sub="may"]')?.click(); await wait(() => $('#blo-sub button[data-sub="may"]')?.classList.contains('on'), 30); await sleep(200);
    ok([H, A, B].every((e) => dong(D, e)) && !dong(D, N) && !!dong(D, A)?.querySelector('.blo-tim') && !dong(D, A)?.querySelector('input'), `L5b. phần "Máy làm sau khi Chốt ngày": H, A, B; ô tím chỉ xem, không ô tích (${$$('#blo tr.blo-dong').map((x) => x.dataset.nv).join(',')})`);
    tran('L8d');
    if (role !== 'chu') {
      ok(!$('#blo-may'), 'L5c. Quản lý tổng không có nút "Cho máy sửa cả loạt"');
      let chan = false; try { await rpc('app_bln_sua_som', { p_ngay: D, p_moi: [{ k: 'lich:1', nguon: 'phat', dong: 'x' }], p_khoa: [], p_lai: null }); } catch (e) { chan = /Chỉ Chủ/.test(e.message); }
      ok(chan, 'L5d. máy chủ chặn Quản lý tổng cho máy sửa cả loạt');
    } else {
      ok(!!$('#blo-may') && !$('#blo-may').disabled && /Cho máy sửa cả loạt \(3\)/.test(txt($('#blo-may'))), `L5c. Chủ thấy nút "Cho máy sửa cả loạt (3)" (${txt($('#blo-may'))})`);
      $('#blo-may').click(); await wait(() => $('dialog[open] #blo-hop-f'), 50);
      const f = $('dialog[open] #blo-hop-f'), cb = [...(f?.querySelectorAll('input[name=blo-dg]') || [])], nhan = (c) => txt(c.closest('label')), gui = () => $('dialog[open] #blo-gui');
      ok(cb.length === 3 && cb.every((c) => !c.checked) && gui()?.disabled && /Đã tích 0 \/ 3 dòng · 0 ngày/.test(txt($('dialog[open] #blo-hop-dem'))) && [H, A, B].every((e) => cb.some((c) => nhan(c).includes(`${e.code} –`))),
        `L5d. hộp: 3 dòng KHÔNG tích sẵn, nút Gửi mờ, "Đã tích 0 / 3 dòng" (${cb.map(nhan).join(' | ').slice(0, 220)})`);
      tran('L8e');
      const cA = cb.find((c) => nhan(c).includes(`${A.code} –`)); cA?.click(); await sleep(150);
      ok(!gui()?.disabled && /Gửi máy \(1\)/.test(txt(gui())) && /Đã tích 1 \/ 3 dòng · 1 ngày/.test(txt($('dialog[open] #blo-hop-dem'))), `L5e. tích 1 dòng: "Đã tích 1 / 3 dòng · 1 ngày", nút "Gửi máy (1)" sáng (${txt($('dialog[open] #blo-hop-dem'))})`);
      const n0 = goi('app_bln_sua_som').length; f?.requestSubmit();
      cb.find((c) => !c.checked)?.click();   // đang gửi mà tích thêm một dòng: nút Gửi không được sáng lại (không gửi hai lần)
      ok(gui()?.disabled === true, `L5e2. đang gửi: tích thêm dòng, nút Gửi vẫn mờ (${gui()?.disabled})`);
      await wait(() => goi('app_bln_sua_som').length > n0 && $('#blo-gui-kq'), 80); await sleep(400);
      const g = goi('app_bln_sua_som').slice(n0), moi = g[0]?.p_moi || [];
      ok(g.length === 1 && g[0].p_ngay === D && moi.length >= 1 && moi.every((v) => v.d === D && v.dong && Number(v.e) === A.id) && (g[0].p_khoa || []).length === 1 && g[0].p_lai == null,
        `L5f. máy chủ nhận đúng ngày ${dm(D)} + việc của dòng A, kèm khoá dòng (${JSON.stringify(g.map((x) => ({ d: x.p_ngay, k: (x.p_moi || []).map((v) => v.k), khoa: x.p_khoa })))})`);
      ok(!$('dialog[open]') && $('#blo-gui-kq')?.classList.contains('ok') && /Đã giao máy sửa 1 dòng của 1 ngày/.test(txt($('#blo-gui-kq'))) && /Máy đã nhận việc — dòng khoá/.test(txt(xl(D, A)))
        && /Cho máy sửa cả loạt \(2\)/.test(txt($('#blo-may'))), `L5g. gửi xong: hộp đóng, báo đã gửi, dòng A khoá, nút còn mời 2 dòng (${txt($('#blo-gui-kq'))} · ${txt(xl(D, A)).slice(0, 80)} · ${txt($('#blo-may'))})`);
      // ================= L6. số đổi giữa lúc mở hộp và lúc gửi (máy khác vừa giao máy sửa dòng B) → dừng, không gọi máy chủ =================
      $('#blo-may').click(); await wait(() => $('dialog[open] #blo-hop-f'), 50);
      const f2 = $('dialog[open] #blo-hop-f'), cb2 = [...(f2?.querySelectorAll('input[name=blo-dg]') || [])], cB = cb2.find((c) => nhan(c).includes(`${B.code} –`));
      ok(cb2.length === 2 && !cb2.some((c) => nhan(c).includes(`${A.code} –`)), `L6a. mở lại hộp: không mời lại dòng đã khoá (${cb2.map(nhan).join(' | ').slice(0, 160)})`);
      cB?.click(); await sleep(150);
      const dgB = dong(D, B)?.dataset.dong;
      (window.__BLN.khoa[D] ||= []).push({ dong: dgB, ks: [], luc: `${D} 23:59:00`, boi_ten: 'Máy khác' });   // người khác vừa giao máy sửa dòng B
      const n1 = goi('app_bln_sua_som').length; f2?.requestSubmit();
      await wait(() => $('#blo-gui-kq')?.classList.contains('warn'), 80); await sleep(300);
      ok(!!dgB && goi('app_bln_sua_som').length === n1 && !$('dialog[open]') && /Dừng ở ngày/.test(txt($('#blo-gui-kq'))) && /số liệu vừa đổi/.test(txt($('#blo-gui-kq'))) && /Máy đã nhận việc/.test(txt(xl(D, B))),
        `L6b. số đổi → không gửi, báo "Dừng ở ngày ${dm(D)}: số liệu vừa đổi", dòng B hiện khoá sau khi tải lại (${txt($('#blo-gui-kq')).slice(0, 140)})`);
    }
    // ================= L7. "Mở ngày dd/mm" sang thẻ Theo ngày đúng ngày =================
    nut('gio')?.click(); await wait(() => $('#blo')?.dataset.k === 'gio', 30); await sleep(200);
    sec(D2)?.querySelector(`a[data-den="${D2}"]`)?.click(); await wait(() => $('#bln-ngay')?.dataset.d === D2, 60); await sleep(300);
    ok($('#bln-ngay')?.dataset.d === D2 && $('#bln-xem-ngay')?.classList.contains('on') && !$('#blo') && !/[?&]xem=loai/.test(location.hash), `L7. "Mở ngày ${dm(D2)}": sang thẻ Theo ngày, đúng ngày (${$('#bln-ngay')?.dataset.d} · ${location.hash})`);
    // vào thẳng bằng địa chỉ có nhóm: mở đúng nhóm
    await di(`${url}&loai=dinh`, '#blo');
    ok($('#blo')?.dataset.k === 'dinh' && nut('dinh')?.classList.contains('on'), `L2e. địa chỉ có &loai=dinh: mở thẳng nhóm Định biên (${$('#blo')?.dataset.k})`);
    tran('L8f');
    // ================= L9. Ghép mã thử việc trong nhóm Ghép (rà soát 31/12): MỘT ô chọn mã (khung trên đầu không vẽ thêm), nút Ghép đọc đúng ô của dòng =================
    { const Z = E[9];
      if (!Z) ok(false, 'L9. dữ liệu thử thiếu nhân viên thứ 10');
      else { const caZ = { e: Z.id, code: Z.code, name: Z.name, d: D2, cs: 'LHP', ca: 'Chiều', in: '12:30', out: '17:30', r: 953190, gio: 5, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false };
        window.__BLN_CA.push(caZ); const nv = window.__BCH_FILE[month].luong.data.nv;
        nv['777'] = { ma: '777', ten: Z.name, email: '', luong: {}, ngay: {} }; nv['778'] = { ma: '778', ten: 'Tên Khác Thử', email: '', luong: {}, ngay: {} };   // 777 trùng tên (gợi ý sẵn), 778 khác tên
        const sel = () => $$(`select[data-ghepma="${Z.id}"]`);
        await di(url, '#blo');   // địa chỉ KHÔNG có &loai= → nhóm Ghép mở đầu tiên
        ok($('#blo')?.dataset.k === 'ghep' && sel().length === 1 && !!sel()[0]?.closest('#blo') && !$('#bln-ghepw select'),
          `L9a. vào thẳng thẻ (không &loai=): nhóm Ghép, MỘT ô chọn mã của ${Z.code}, nằm trong nhóm (${sel().length} ô · khung trên đầu ${$('#bln-ghepw select') ? 'có' : 'không'} ô chọn)`);
        await di(`#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${D}`, '#bln-ngay');   // trang mới ở thẻ Theo ngày rồi đổi sang Theo loại việc
        $('#bln-xem-loai')?.click(); await wait(() => $('#blo'), 60); await sleep(300);
        ok(/[?&]loai=ghep/.test(location.hash) && sel().length === 1, `L9b. đổi sang thẻ Theo loại việc: địa chỉ ghi nhóm vừa mở (&loai=ghep), một ô chọn mã (${location.hash} · ${sel().length} ô)`);
        const s0 = sel()[0]; ok(s0?.value === '777', `L9c. gợi ý sẵn mã HRM trùng tên 777 (${s0?.value})`);
        if (s0) { s0.value = '778'; s0.dispatchEvent(new Event('change', { bubbles: true })); }
        s0?.closest('tr')?.querySelector('button[data-ghepok]')?.click(); await wait(() => window.__GHEP?.[Z.id], 80); await sleep(500);
        ok(window.__GHEP?.[Z.id] === '778' && !$('#bln-ghep-loi'), `L9d. bấm Ghép: lưu đúng mã chọn trong nhóm (778, không phải gợi ý 777), không báo lỗi (${window.__GHEP?.[Z.id]} · ${txt($('#bln-ghep-loi'))})`);
        await wait(() => $(`[data-ghepda="${Z.id}"]`), 80); await sleep(200);
        ok($$(`[data-ghepda="${Z.id}"]`).length === 1 && !sel().length && $('#blo')?.dataset.k === 'ghep', `L9e. tải lại: một dòng "Đã ghép ${Z.code} → 778", không còn ô chọn (${$$(`[data-ghepda="${Z.id}"]`).length})`);
        tran('L8g');
        $(`button[data-ghepbo="${Z.id}"]`)?.click(); await wait(() => !window.__GHEP?.[Z.id], 80); await sleep(400);   // dọn: Bỏ ghép + bỏ ca giả
        window.__BLN_CA = window.__BLN_CA.filter((x) => x !== caZ); delete nv['777']; delete nv['778']; } }
    // ================= L10. ca Nghỉ hẳn chưa chọn tiền (rà soát 31/12): Nghỉ & x2 › Anh phải chọn, đúng khung + nút của trang ngày =================
    { const X = N, rp = rep(D2, 'HS', 'Tối', [[X, 0]], [{ absent_id: X.id, reason: 'nghi_han', helper_id: null, hours: 5.5 }]);   // X nghỉ hẳn ngày D2 HS Tối, đã duyệt
      await di(`${url}&loai=nghi`, '#blo');
      const khung = () => $(`#blo #blo-nh-${D2}`), dongNh = () => khung()?.querySelector('.bln-nh-dong'), subChon = () => $('#blo-sub button[data-sub="chon"]');
      ok(so('nghi') === '4' && subChon()?.classList.contains('on') && /Anh phải chọn 1/.test(txt(subChon())) && !!dongNh() && txt(dongNh()).includes(`${X.code} – ${X.name}`) && /1 ca nghỉ hẳn \(1 chưa chọn tiền\)/.test(txt($('#blo-dau h3'))),
        `L10a. ca nghỉ hẳn ${X.code} ngày ${dm(D2)}: Nghỉ & x2 4, mở sẵn "Anh phải chọn 1", khung Nghỉ hẳn của ngày (${so('nghi')} · ${txt($('#blo-sub'))} · ${txt($('#blo-dau h3'))})`);
      if (role === 'chu') {
        const b = dongNh()?.querySelector('button[data-nhchon="khong"]');
        ok(!!b && $$('button[data-nhchon]', dongNh()).length === 3, `L10b. Chủ: 3 nút Phạt 200.000đ · Trừ cả ca · Không trừ (${$$('button[data-nhchon]', dongNh()).map(txt).join(' · ')})`);
        const n0 = goi('app_cv_nghi_han_chon').length; b?.click(); await wait(() => /Đã chọn/.test(txt(dongNh())), 80); await sleep(300);
        const g = goi('app_cv_nghi_han_chon').slice(n0);
        ok(g.length === 1 && g[0].p_chon === 'khong' && /✓ Đã chọn: Không trừ/.test(txt(dongNh())) && so('nghi') === '3' && !!$('#bln-nh-ok') && $('#blo')?.dataset.k === 'nghi',
          `L10c. bấm Không trừ: lưu, dòng "✓ Đã chọn: Không trừ" ở lại, Nghỉ & x2 về 3 (${JSON.stringify(g)} · ${so('nghi')} · ${txt(dongNh())})`);
        dongNh()?.querySelector('button[data-nhdoi]')?.click(); await wait(() => dongNh()?.querySelector('button[data-nhchon]'), 40);
        ok($$('button[data-nhchon]', dongNh()).length === 3 && !!dongNh()?.querySelector('button[data-nhhuy]'), 'L10d. Đổi: hiện lại 3 nút + Huỷ');
        dongNh()?.querySelector('button[data-nhhuy]')?.click(); await wait(() => !dongNh()?.querySelector('button[data-nhchon]'), 40);
        ok(/✓ Đã chọn: Không trừ/.test(txt(dongNh())), 'L10e. Huỷ: về "✓ Đã chọn: Không trừ"');
      } else ok(!dongNh()?.querySelector('button[data-nhchon]') && /Chờ Chủ chọn/.test(txt(dongNh())), `L10b. Quản lý tổng: chỉ xem "Chờ Chủ chọn" (${txt(dongNh())})`);
      tran('L8h');
      T.shift_covers = T.shift_covers.filter((c) => c.report_id !== rp.id); T.shift_report_staff = T.shift_report_staff.filter((x) => x.report_id !== rp.id); T.shift_reports.splice(T.shift_reports.indexOf(rp), 1); }
  } catch (e) { ok(false, `lỗi bài thử: ${e.message}`); }
  xong();
};
