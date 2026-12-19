// Bài thử 19/12/2026 — Chốt tháng › Đối soát lương HRM: thẻ THEO NHÂN VIÊN, mỗi lần một người cả tháng (kế hoạch chốt lương theo ngày, phần việc 13 —
// bản thiết kế mục 7 "Theo nhân viên"). Dựng: ngày D đã chốt (H làm LHP, M làm HS, X làm ĐK, khớp) · ngày D2 chưa chốt, sẵn sàng: H làm LHP (khớp), X chỉ có công
// trên HRM (không có ca trên web → cam; X có ca web ngày D nên web biết mã X — dòng HRM ngày D2 gom đúng vào X). Kiểm: N1 mở thẻ hiện người còn việc đầu tiên (X) · N2 gõ mã → đúng người · N3 "Người còn việc kế tiếp ›" · N4 bấm ngày ở
// bảng từng ca → trang ngày đó; bấm ô dải ngày → xuống dòng ca của ngày đó · N5 không nút chọn, không Chốt · N6 không tràn ngang.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bln_nguoi (role=qlt như Chủ — thẻ chỉ xem; role=ql: không vào được) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => { const rong = $$('#root *').filter((x) => x.getBoundingClientRect().right > innerWidth + 1 && !x.closest('.bln-cuon')).slice(0, 4).map((x) => `${x.tagName.toLowerCase()}${x.id ? '#' + x.id : ''}.${[...x.classList].join('.')}`).join(' ');
    ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth}${rong ? ' · rộng: ' + rong : ''})`); };
  window.__ERR = window.__ERR || [];
  const role = new URLSearchParams(location.search).get('role');
  const xong = () => out.push({ route: 'bln_nguoi ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w, 250); await sleep(600); return x; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const nay = new Date(Date.now() + 7 * 3600e3), month = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
    const soNgay = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate();
    const ng = (n) => `${month}-${String(n).padStart(2, '0')}`, D = ng(10), D2 = ng(12), dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
    const url = `#/quan-ly/chot-thang/luong-ngay?thang=${month}&xem=nv`;
    if (role === 'ql') {
      await di(url, '#bln, #bln-chu, .card');
      ok(!$('#bnv') && !$('#bln'), 'N0. Quản lý cơ sở: không mở được thẻ Theo nhân viên');
      tran('N6'); xong(); return; }
    // ---- dữ liệu: D đã chốt — LHP Sáng: H · HS Sáng: M · ĐK Sáng: X (khớp) · D2 chưa chốt — LHP Sáng: H (khớp); X có công trên HRM ở LHP Sáng mà web không có ca
    const me = await rpc('app_me');
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id);
    const [H, M, X] = E, br = (c) => T.branches.find((b) => b.code === c);
    let rid = 952100;
    const rep = (d, cs, ca, staff) => { const x = { id: ++rid, branch_id: br(cs).id, work_date: d, shift: ca, status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: d }; T.shift_reports.push(x);
      staff.forEach(([e, vao, ra], i) => T.shift_report_staff.push({ id: x.id * 10 + i, report_id: x.id, employee_id: e.id, source: 'lich', worked: 1, time_in: vao, time_out: ra, absent_reason: null, cash_paid: null, role: null, note: null }));
      return x; };
    const S1 = rep(D, 'LHP', 'Sáng', [[H, '06:45', '12:30']]), S2 = rep(D, 'HS', 'Sáng', [[M, '06:45', '12:30']]), S3 = rep(D2, 'LHP', 'Sáng', [[H, '06:45', '12:30']]), S4 = rep(D, 'ĐK', 'Sáng', [[X, '06:45', '12:30']]);
    const ca = (e, rp) => ({ e: e.id, code: e.code, name: e.name, d: rp.work_date, cs: T.branches.find((b) => b.id === rp.branch_id).code, ca: rp.shift, in: '06:45', out: '12:30', r: rp.id, gio: 5.75, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false });
    window.__BLN_CA = [ca(H, S1), ca(M, S2), ca(H, S3), ca(X, S4)]; window.__BCH_TC = []; window.__BLN_CU = false; window.__BLN_DB = [];
    window.__BCH_KHOAN = []; window.__BCH_XONG = { [month]: [] };
    window.__BLN = { ngay: { [D]: { chot: { luc: `${ng(11)} 09:00:00`, boi: 'Chủ thử', nguon: 'nut' }, da_chot: true, trang: 'khop' } }, so: {}, ls: {}, may: {} };
    delete (window.__LUONG || {})[month];
    const { xlsx } = await import('../js/excel.js'); const XL = await xlsx(); const { HRM_CS, docLuongHrm } = await import('../js/bang_cong_hrm_tinh.js'); const { docTrang } = await import('../js/bang_cong_hrm.js');
    const dmy = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phụ cấp ca', 'Thực nhận'];
    const caH = (e, cs, d) => [dmy(d), 'T2', 'Hrm', '00' + e.code, 'Bán thời gian', 20000, 'Chính thức', 20000, HRM_CS[cs] || cs, 'Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:45', '12:30', 5.75, 115000, 0, 0, 0, 0, 115000];
    const dauNg = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Số ca', 'Giờ tính lương', 'Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận'];
    const wb = XL.utils.book_new();
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauCa, caH(H, 'LHP', D), caH(M, 'HS', D), caH(X, 'ĐK', D), caH(H, 'LHP', D2), caH(X, 'LHP', D2)]), 'Lương theo ca');
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([dauNg]), 'Lương theo ngày');
    const L = docLuongHrm(await docTrang(new File([XL.write(wb, { type: 'array', bookType: 'xlsx' })], 'Bao-cao-luong.xlsx')));
    window.__BCH_FILE = { [month]: { luong: { data: L, ten: 'Bao-cao-luong.xlsx', n: 1, at: `${ng(22)} 08:31:00`, by: 'Máy' } } };
    const ten = () => txt($('#bnv-ten')), la = (e) => ten().startsWith(`${e.code} – ${e.name}`);
    // ================= N1. mở thẻ → người còn việc đầu tiên (X); dòng đếm người; khung người, bảng tháng, dải ngày, từng ca =================
    await di(url, '#bnv-nguoi');
    ok(!!$('#bln-nvw #bnv') && $('#bln-xem-nv')?.classList.contains('on') && !$('#bln-ngay') && la(X), `N1a. thẻ Theo nhân viên mở người còn việc đầu tiên (${ten()})`);
    ok(txt($('#bnv-dem')) === '3 người · 1 người còn việc', `N1b. dòng đếm (${txt($('#bnv-dem'))})`);
    { const v = $$('#bnv-viec li'); ok(v.length === 1 && v[0].dataset.mau === 'cam' && v[0].dataset.d === D2 && !!v[0].querySelector(`a[data-den="${D2}"]`) && /không có ca trên web/.test(txt(v[0])),
      `N1c. Còn việc: một dòng cam ngày ${dm(D2)} có đường sang trang ngày (${v.map(txt).join(' | ')})`); }
    ok($$('#bnv-dai [data-dai]').length === soNgay && $(`#bnv-dai [data-dai="${D2}"]`)?.dataset.o === 'cam' && $(`#bnv-dai [data-dai="${ng(1)}"]`)?.dataset.o === '—', `N1d. dải ${soNgay} ngày: ${dm(D2)} cam, ngày không có ca "—"`);
    ok(['web', 'hrm', 'chenh'].every((k) => !!$(`#bnv-thang tr[data-ben="${k}"]`)) && ['Số ca', 'Giờ', 'Lương', 'Phạt', 'Cộng', 'Trừ', 'Tiền ăn thông ca', 'Thực nhận'].every((t) => $$('#bnv-thang th').some((th) => txt(th) === t))
      && /Thiếu check in \/ check out/.test(txt($('#bnv-thang thead'))), `N1e. bảng tháng hai dòng Web | HRM + dòng Chênh, đủ cột (${$$('#bnv-thang th').map(txt).join(' | ')})`);
    // ================= N2. gõ mã → đúng người =================
    { const q = $('#bnv-q'); q.value = String(H.code); q.dispatchEvent(new Event('input', { bubbles: true })); q.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(() => la(H), 30);
      ok(la(H) && $('#bnv-q') === q, `N2a. gõ mã ${H.code} → hiện ${H.code} – ${H.name}, ô tìm giữ nguyên (${ten()})`);
      ok(/Ngày đã chốt 1 \/ 2/.test(txt($('#bnv-chot'))) && txt($('#bnv-chot')).includes(`còn ${dm(D2)}`) && !!$('#bnv-het') && /✓ Không còn việc/.test(txt($('#bnv-het'))),
        `N2b. H: Ngày đã chốt 1 / 2 (còn ${dm(D2)}), ✓ Không còn việc (${txt($('#bnv-chot'))} · ${txt($('#bnv-viec'))})`);
      ok($$('#bnv-ca tr[data-d]').map((x) => x.dataset.d).join() === `${D},${D2}` && /đã chốt/.test(txt($(`#bnv-ca tr[data-d="${D}"]`))) && /chưa chốt/.test(txt($(`#bnv-ca tr[data-d="${D2}"]`)))
        && !!$('#bnv-ca tr.tg'), `N2c. từng ca: hai ca, cột Chốt (đã chốt / chưa chốt), dòng Cộng tháng (${$$('#bnv-ca tr[data-d]').map(txt).join(' | ')})`);
      q.value = String(M.name).toLowerCase(); q.dispatchEvent(new Event('change', { bubbles: true })); await wait(() => la(M), 30);
      ok(la(M), `N2d. gõ tên (chữ thường) rồi Enter → đúng người khi chỉ một người khớp (${ten()})`);
      q.value = String(H.code); q.dispatchEvent(new Event('change', { bubbles: true })); await wait(() => la(H), 30); }
    // ================= N3. Người còn việc kế tiếp › · ‹ Người trước / Người sau › =================
    $('#bnv-ke')?.click(); await wait(() => la(X), 30);
    ok(la(X) && $('#bnv-q').value.includes(String(X.code)), `N3a. "Người còn việc kế tiếp ›" từ H → X (${ten()})`);
    $('#bnv-sau')?.click(); await sleep(250); const sau1 = ten(); $('#bnv-truoc')?.click(); await sleep(250);
    ok(sau1 && !sau1.startsWith(`${X.code} –`) && la(X), `N3b. Người sau › rồi ‹ Người trước quay lại X (${sau1} → ${ten()})`);
    ok(location.hash.includes('xem=nv') && location.hash.includes(`nv=`), `N3c. địa chỉ trang nhớ người đang xem (${location.hash})`);
    // ================= N5. thẻ chỉ xem: không nút chọn, không ô tích, không Chốt =================
    ok(!$('#bln [data-chon], #bln [data-hoan], #bln input[data-tich], #bln-chot, #bln-chot-het, #bln-mo, #bnv button.bln-nut'), 'N5. thẻ Theo nhân viên chỉ xem: không nút chọn / Hoàn tác, không ô tích, không Chốt ngày');
    tran('N6a. thẻ Theo nhân viên (X)');
    // ================= N4. bấm ô dải ngày → xuống dòng ca của ngày đó · bấm ngày ở bảng từng ca → trang ngày đó =================
    $(`#bnv-dai [data-dai="${D2}"]`)?.click(); await sleep(300);
    ok(!!$(`#bnv-ca tr[data-d="${D2}"].sang`) && !!$('#bnv') && location.hash.includes('xem=nv'), 'N4a. bấm ô dải ngày: đánh dấu dòng ca của ngày đó, vẫn ở thẻ Theo nhân viên');
    $(`#bnv-ca tr[data-d="${D2}"] a[data-den="${D2}"]`)?.click(); await wait('#bln-ngay', 40); await sleep(200);
    ok($('#bln-ngay')?.dataset.d === D2 && !$('#bnv') && !location.hash.includes('xem=') && $('#bln-xem-ngay')?.classList.contains('on'), `N4b. bấm ngày ${dm(D2)} ở bảng từng ca → trang ngày đó (Theo ngày)`);
    // ================= N6. điện thoại / máy tính: không tràn ngang (người H có ca đã chốt) =================
    await di(`${url}&nv=${encodeURIComponent(String(H.code).replace(/^0+/, ''))}`, '#bnv-nguoi');
    ok(la(H), `N6b. địa chỉ &nv=<mã> mở đúng người (${ten()})`);
    tran('N6c. thẻ Theo nhân viên (H)');
  } catch (e) { ok(false, 'lỗi chạy bài: ' + (e?.stack || e)); }
  xong();
};
