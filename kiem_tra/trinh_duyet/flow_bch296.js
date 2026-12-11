// ĐÃ THÔI CHẠY 11/12/2026: trang Đối soát lương HRM cũ đã bỏ (đường cũ tự chuyển sang Bảng lương theo ngày) — phần thay thế thử ở flow_bln304 ý 28.
// Bài thử 09/12 (tệp 296): Bảng công › thẻ ① "Việc cần làm trên HRM" — phiếu x2 / trừ / phạt / thông ca, tích đã làm, lọc, thẻ Tổng tháng, máy chủ cũ,
// Bước 1 "So ca với HRM" (tệp 297: so từng ca, để nguyên, khoá file phiếu khi còn lệch; đọc thêm Bảng chấm công để tách "quên chấm công") và Bước 2 "Xuất file nhập HRM" (file mẫu của HRM, tải từng file / cả gói .zip).
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bch296 (role=qlt, role=ql) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const an = (e) => !e || e.offsetHeight === 0;   // ẩn THẬT trên màn hình
  const buoc = (n) => $(`#bch-buoc a[data-b="${n}"]`)?.click();   // 10/12: mỗi bước một trang — bấm sang đúng bước như người dùng rồi mới xem dòng hiện / ẩn
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); if (!window.__GIU_NHO) window.__BCH_FILE = {};   // file HRM lưu trên máy chủ — mỗi lượt thử bắt đầu sạch
    location.hash = h; const x = await wait(w); await sleep(400); const b2 = $('#bch-b2'); if (b2) { window.__B2_DONG = !b2.open; b2.open = true; } return x; };   // Bước 2 mặc định gập — bài thử mở ra để dò
  const role = new URLSearchParams(location.search).get('role');
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js');
    const me = await rpc('app_me');
    // tự dựng một ca đã chốt: H đi làm, A và B có lịch nhưng nghỉ (như flow_tm233)
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), month = day.slice(0, 7);
    const E = T.employees.filter((e) => e.status === 'Đang làm' && !e.pay_cash && !e.is_outsider && e.id > 12 && e.id !== me.employee_id);
    const [H, A, B] = E;
    const rep = { id: 929601, branch_id: T.branches[0].id, work_date: day, shift: 'Sáng', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: day };
    T.shift_reports.push(rep);
    [[H, 1], [A, 0], [B, 0]].forEach(([e, w], i) => T.shift_report_staff.push({ id: 929650 + i, report_id: rep.id, employee_id: e.id, source: 'lich', worked: w, time_in: w ? '06:45' : null, time_out: w ? '12:30' : null, absent_reason: w ? null : 'nghỉ', cash_paid: null }));
    T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
    const C = (id, o) => T.shift_covers.push({ id, report_id: rep.id, helper_name: null, hours: 5, x2: false, deduct_hours: 0, fine: 0, resolved_at: null, ...o });
    C(929611, { absent_id: A.id, reason: 'nho_ql', helper_id: H.id, x2: true, deduct_hours: 5 });
    C(929612, { absent_id: B.id, reason: 'nho_ql', helper_id: H.id, x2: false, deduct_hours: 5 });
    C(929613, { absent_id: B.id, reason: 'bo_ca', helper_id: null, fine: 200000 });
    T.cover_reviews[rep.id] = { set_at: '2026-12-01 08:00:00', ok_at: '2026-12-01 08:00:00' };
    window.__BCH_TC = [{ employee_id: H.id, date: rep.work_date, ca: [{ report_id: rep.id, shift: 'Sáng', branch: 'LL', in: '06:45', out: '12:30', gio: 5.75 }, { report_id: rep.id + 1, shift: 'Tối', branch: 'ĐK', in: '18:00', out: '22:30', gio: 4.5 }] },
      { employee_id: A.id, date: rep.work_date, ca: [{ report_id: rep.id + 2, shift: 'Sáng', branch: 'LL', in: '06:45', out: '10:00', gio: 3.25 }, { report_id: rep.id + 3, shift: 'Tối', branch: 'ĐK', in: '18:00', out: '22:00', gio: 4 }] }];   // A: 7,25 giờ — chưa đủ 8 tiếng
    window.__BCH_XONG = {}; window.__BCH_LOI = null; window.__BCH_CU = false;
    const url = `#/quan-ly/chot-thang/hrm?thang=${month}`;   // 09/12: trang riêng ở menu Chốt tháng (trước là thẻ của Bảng công)
    await di(url, '#bch, #bc-m, .alert');
    if (/không có quyền vào trang này/.test(txt($('#root'))) || !$('#bc-m')) {
      r.push(`BỎ QUA vai ${role}: trang Bảng công không mở với vai giả lập (thiếu quyền bao_cao)`); out.push({ route: 'bch296 ' + role, title: r.join(' || '), len: 0, errs: [...window.__ERR] }); return; }
    const row = (k) => $(`#bch .bch-i[data-k="${k}"]`);
    ok($('#bch') && !$('.bc-the') && /Đối soát lương HRM tháng/.test(txt($('#root'))) && $('#bc-sang-tong a') && /Đối soát lương HRM/.test(txt($('.hub-tabs a.on'))) && document.querySelectorAll('.hub-tabs a.on').length === 1 && ($('.hub-tabs a.on').getAttribute('href') || '').startsWith('#/quan-ly/chot-thang/hrm'), '1. Đối soát lương HRM là trang riêng trong menu Chốt tháng (không còn là thẻ của Bảng công)');
    const ngayK = String(rep.work_date).replace(/-/g, ''), tcK = `tc:${H.id}:${ngayK}:${rep.id}`, tcK2 = `tc:${H.id}:${ngayK}:${rep.id + 1}`;
    ok($$('#bch-buoc a[data-b]').length === 5 && ['1', '2', '3', '4', '5'].every((n) => $(`#bch-s${n}`)) && /Bảng công theo ngày/.test(txt($('#bch-buoc a[data-b="4"]'))) && !/đợt sau/.test(txt($('#bch-buoc'))) && $('#bch-s1 #bch-fl') && $('#bch-s1 #bch-fc') && $('#bch-s3 #bch-fl2') && $('#bch-s5 #bch-fm') && $('#bch-s5 #bch-fl3') && $('#bch-nv'),
      '2. trang 5 bước (anh Tiến 10/12): thanh bước ①–⑤ (10/12: ④ Bảng công theo ngày, ⑤ Xuất phiếu & chốt); chọn file ở ①, tải lại ở cuối ③ và ở 5b, file mẫu ở 5a; ô lọc nhân viên chung');
    ok(/bước ① trước/.test(txt($('#bch-hp'))) && /bước ① trước/.test(txt($('#bch-cho'))) && !$('#bch-ds') && !$('#bch-kt') && !$('#bch-b2') && !$('#bch-dem'), '3. chưa có file: ② và ⑤ nhắc chọn file ở bước ①; không còn danh sách phiếu / khối nhập tay / Bước 2 gập kiểu cũ');
    ok($$('#bch-nv-ds option').some((o) => o.value === `${H.code} – ${H.name}`), '4. ô lọc nhân viên có danh sách gợi ý mã – tên'); tran('4');
    // thẻ Tổng tháng: bảng cũ
    await wait('#bch'); $('#bc-sang-tong a').click(); await wait(() => /Nhân viên dùng HRM/.test(txt($('#root')))); await sleep(300);
    ok(/Nhân viên dùng HRM/.test(txt($('#root'))) && /Nghỉ & làm thay trong tháng/.test(txt($('#root'))) && !$('#bch') && !$('.bc-the') && /bao-cao\?tab=bang-cong/.test(location.hash) && ($('#bc-sang-hrm a')?.getAttribute('href') || '').startsWith('#/quan-ly/chot-thang/hrm?thang='), '14. Bảng công (Chốt & báo cáo): chỉ còn bảng tổng tháng, có đường dẫn sang trang Đối soát lương HRM');
    tran('14');
    // máy chủ chưa có tệp 296
    window.__BCH_CU = true; await di(url, '#bch');
    ok($('#bch-cu') && $('#bch-buoc'), '15. máy chủ cũ: báo chưa cập nhật, trang vẫn mở'); window.__BCH_CU = false;
    tran('15');
    // ---------- Bước 1 So ca với HRM + Bước 2 Xuất file nhập HRM (so ca trước, còn lệch thì khoá file phiếu — anh Tiến chốt 09/12)
    await di(url, '#bch'); const { xlsx } = await import('../js/excel.js'); const XL = await xlsx(); const { HRM_CS } = await import('../js/bang_cong_hrm_tinh.js');
    const tep = (ten, sheets) => { const wb = XL.utils.book_new(); for (const [n, rows] of Object.entries(sheets)) XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), n); return new File([XL.write(wb, { type: 'array', bookType: 'xlsx' })], ten); };
    const dat = (sel, ...files) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); const i = $(sel); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); };
    const bat = [], goc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { bat.push({ ten: this.download, href: this.href }); return undefined; } return goc.call(this); };
    const dmyD = `${day.slice(8)}/${day.slice(5, 7)}/${day.slice(0, 4)}`, cs = T.branches[0].code, csHrm = HRM_CS[cs] || cs, maH = '00' + H.code;   // HRM ghi mã có số 0 đầu
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi'];
    const caH = (ngay, ra = '12:31') => [ngay, 'T2', 'Hrm H', maH, 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:50', ra, ra ? 5.68 : 0];
    // file Báo cáo lương: H có trên HRM (lương giờ 20.000), A có trên HRM (22.000, không có ca), B không có trên HRM; `ca` = các dòng "Lương theo ca"
    const luong = (ca, them = []) => tep('Bao-cao-luong.xlsx', { 'Lương theo ca': [dauCa, ...ca],
      'Lương tổng hợp theo chu kỳ': [['Kỳ lương', 'STT', 'Mã nhân viên', 'Nhân viên', 'Lương cơ bản'], ['x', 1, maH, 'Hrm H', 20000], ['x', 2, A.code, 'Hrm A', 22000]],
      'Phiếu cộng tiền, trừ tiền': [['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Loại', 'Phạm vi', 'Ngày áp dụng', 'Giá trị', 'Ghi chú'], ...them] });
    const caWeb = (o = {}) => ({ e: H.id, code: H.code, name: H.name, d: day, cs, ca: 'Sáng', in: '06:45', out: '12:30', r: rep.id, tm: false, ...o });
    window.__BCH_CA = [caWeb()]; window.__BCH_CA_LOI = null;
    const lc = (kieu) => $(`#bch-sc-ds .bch-i[data-kieu="${kieu}"]`), fo = (loai, c) => $(`#bch-fs .bch-f[data-loai="${loai}"][data-cs="${c}"]`), nutTai = () => $$('#bch-xkq button');
    window.__BCH_XONG[month] = ['dx2:929611']; await di(url, '#bch');   // đã tích đồng ý một phiếu x2 → 5a có file để thử khoá
    ok($('#bch-s1 #bch-fl') && !an($('#bch-fl')) && $('#bch-s1').compareDocumentPosition($('#bch-s3')) & 4 && $('#bch-s3').compareDocumentPosition($('#bch-s5')) & 4 && /bước ① trước/.test(txt($('#bch-cho'))) && !$('#bch-fs'),
      '16. bước ① chọn file đứng trước bước ③ so ca và bước ⑤ xuất phiếu; chưa chọn file thì chưa có gì để tải'); tran('16');
    dat('#bch-fl', tep('La.xlsx', { 'Trang lạ': [['a', 'b'], [1, 2]] })); await wait('#bch-xloi', 60);
    ok(/Báo cáo lương/.test(txt($('#bch-xloi'))) && !$('#bch-fs'), `17. chọn nhầm file khác: báo rõ, không làm file (${txt($('#bch-xloi'))})`);
    dat('#bch-fl', luong([caH('05/01/2020')])); await wait('#bch-lech', 60);
    ok(/tháng 01\/2020/.test(txt($('#bch-lech'))) && !$('#bch-fs') && !$('#bch-sc-ds'), `18. file lương của tháng khác: báo nhầm tháng, không so, không làm file (${txt($('#bch-lech'))})`);
    // máy chủ chưa trả được ca → chưa so được → khoá
    window.__BCH_CA_LOI = 'Thử lỗi 297'; dat('#bch-fl', luong([caH(dmyD)])); await wait('#bch-sc-loi', 60);
    ok(/Chưa so ca được/.test(txt($('#bch-sc-loi'))) && /chưa so ca được/.test(txt($('#bch-khoa'))) && nutTai().length > 0 && nutTai().every((b) => b.disabled), `18a. chưa so được ca (máy chủ lỗi): báo rõ và khoá mọi nút tải (${txt($('#bch-khoa'))})`); window.__BCH_CA_LOI = null;
    // web có đi làm, HRM không có ca → lệch → khoá
    dat('#bch-fl', luong([])); await wait('#bch-sc-con', 60);
    ok(/Còn 1 chỗ lệch ca/.test(txt($('#bch-sc-con'))) && new RegExp(`Thêm công trên HRM: ${cs} · ca Sáng 06:45–12:30`).test(txt(lc('thieu_hrm'))) && lc('thieu_hrm').closest('.bch-p').dataset.emp === String(H.id), `18b. web có đi làm, HRM chưa có ca: hiện đúng người, chi nhánh, ca, giờ (${txt(lc('thieu_hrm'))})`);
    ok(/còn 1 chỗ lệch ca/.test(txt($('#bch-khoa'))) && $('#bch-fs') && nutTai().every((b) => b.disabled), `18c. còn lệch ca: khoá file phiếu, nút tải mờ (${txt($('#bch-khoa'))})`);
    nutTai()[0].disabled = false; nutTai()[0].click(); await sleep(600); ok(bat.length === 0, '18d. dù bấm được nút thì khi còn lệch cũng không tải ra file'); tran('18');
    // HRM không có ca: KHÔNG tích tay — file HRM mới có ca thì web tự tích: dòng xanh "đã khớp", nhớ khoá kh: (anh Tiến 10/12)
    const kLc = lc('thieu_hrm').dataset.k, oTh = lc('thieu_hrm').querySelector('input');
    ok(oTh.disabled && !oTh.checked && /Tự tích khi file HRM mới có ca/.test(txt(lc('thieu_hrm'))) && /→ Sửa trên HRM/.test(txt(lc('thieu_hrm'))) && lc('thieu_hrm').dataset.viec === 'hrm' && /^lc:\d+:\d{8}:\d+$/.test(kLc),
      `18e. HRM không có ca: ô tích mờ, ghi "tự tích khi file HRM có ca", nhãn "→ Sửa trên HRM" (${kLc})`);
    dat('#bch-fl2', luong([caH(dmyD)])); await wait(() => $('#bch-tl-kq-ok') && !lc('thieu_hrm'), 60);
    { const cu = $(`#bch-sc-ds .bch-cu[data-k="${kLc}"]`);
      ok(cu && cu.dataset.tt === 'xanh' && /đã khớp trên file HRM mới/.test(txt(cu)) && (window.__BCH_XONG[month] || []).includes('kh:' + kLc.slice(3)) && $('#bch-sc-het') && !$('#bch-khoa') && /xanh thêm 1 dòng/.test(txt($('#bch-tl-kq-ok'))),
        `18f. tải lại file ở cuối bước ③, HRM đã có ca: dòng thành xanh "đã khớp" (không biến mất), web nhớ dòng này, hết khoá (${txt($('#bch-tl-kq-ok'))})`); tran('18f'); }
    await di(url, '#bch'); dat('#bch-fl', luong([caH(dmyD)])); await wait('#bch-sc-het', 60);
    ok($(`#bch-sc-ds .bch-cu[data-k="${kLc}"]`)?.dataset.tt === 'xanh', '18g. mở lại trang: dòng đã khớp vẫn hiện xanh');
    window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((k) => !k.startsWith('kh:'));
    // HRM thiếu giờ ra · khác chi nhánh · HRM có mà web không · ca tiền mặt
    dat('#bch-fl', luong([caH(dmyD, '')])); await wait(() => lc('thieu_ra'), 60);
    ok(/Bổ sung giờ ra trên HRM/.test(txt(lc('thieu_ra'))) && /06:50/.test(txt(lc('thieu_ra'))) && /Còn 1 chỗ lệch/.test(txt($('#bch-sc-con'))), `18i. HRM có giờ vào, chưa có giờ ra: báo bổ sung giờ ra (${txt(lc('thieu_ra'))})`);
    { lc('thieu_ra').querySelector('input').click(); await wait(() => lc('thieu_ra')?.dataset.tt === 'vang', 40);
      ok(lc('thieu_ra')?.dataset.tt === 'vang' && /Đã làm · chờ file HRM/.test(txt(lc('thieu_ra'))) && /chờ tải lại file HRM/.test(txt($('#bch-sc-het'))) && !$('#bch-khoa') && lc('thieu_ra').querySelector('input').checked,
        '18i2. tích "đã sửa trên HRM" dòng thiếu giờ ra: dòng vàng "chờ file", không khoá file phiếu, không báo "đã khớp"'); tran('18i2');
      const k = lc('thieu_ra').dataset.k; dat('#bch-fl2', luong([caH(dmyD)])); await wait(() => !lc('thieu_ra') && $(`#bch-sc-ds .bch-cu[data-k="${k}"]`), 60);
      ok($(`#bch-sc-ds .bch-cu[data-k="${k}"]`)?.dataset.tt === 'xanh' && /Thiếu giờ ra/.test(txt($(`#bch-sc-ds .bch-cu[data-k="${k}"]`))), '18i3. file mới đã có giờ ra: dòng vàng thành xanh "Thiếu giờ ra — đã khớp"');
      window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((x) => !/^(lc|kh):/.test(x)); }
    window.__BCH_CA = [caWeb({ cs: 'ĐK' }), caWeb({ ca: 'Tối', cs: 'LL', in: '17:30', out: '23:00', r: rep.id + 1 })]; await di(url, '#bch'); dat('#bch-fl', luong([caH(dmyD)])); await wait(() => lc('khac_cs'), 60);
    ok(/HRM chấm công ở .+ — lấy theo HRM: ca Sáng làm ở .+, web đang ghi ĐK/.test(txt(lc('khac_cs'))) && lc('khac_cs').dataset.viec === 'theo' && /Thêm công trên HRM: LL · ca Tối/.test(txt(lc('thieu_hrm'))) && /Còn 2 chỗ lệch/.test(txt($('#bch-sc-con'))), `18j. khác chi nhánh mà HRM có chấm công (10/12): một dòng "lấy theo HRM"; ca còn lại báo thêm công (${txt(lc('khac_cs'))})`);
    { const s2 = $('#bch-sc-kieu'); s2.value = 'khac_cs'; s2.dispatchEvent(new Event('change')); await sleep(200);
      buoc(3); ok(!an(lc('khac_cs')) && an(lc('thieu_hrm')), '18k. lọc theo kiểu lệch: chỉ còn dòng khác chi nhánh'); s2.value = ''; s2.dispatchEvent(new Event('change')); await sleep(200); }
    { window.__BCH_CA = [caWeb({ cs: 'ĐK' }), caWeb({ ca: 'Tối', cs: 'ĐK', in: '17:30', out: '23:00', r: rep.id + 1 })]; await di(url, '#bch');
      dat('#bch-fl', luong([caH(dmyD), [dmyD, 'T2', 'Hrm H', maH, 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca tối', 'Ca thường', '17:30 - 23:00', '17:31', '23:00', 5.5]]));
      await wait(() => $$('#bch-sc-ds .bch-i[data-kieu="khac_cs"]').length === 2, 60);
      const kh = `#bch-sc-ds .bch-p[data-emp="${H.id}"]`, ks = () => $$(`${kh} .bch-i[data-kieu="khac_cs"]`); $(`${kh} [data-lc-het]`)?.click(); await wait(() => ks().length === 2 && ks().every((i) => i.dataset.tt === 'xanh'), 60);
      const X0 = window.__BCH_XONG[month] || [];
      ok(ks().length === 2 && ks().every((i) => i.dataset.tt === 'xanh') && X0.filter((k) => k.startsWith('lc:')).length === 2 && !X0.some((k) => /^(x2x|ngx):/.test(k)) && X0.filter((k) => /^d/.test(k)).join() === 'dx2:929611' && !$('#bch-khoa') && an($(`${kh} [data-lc-het]`)),
        `18l. "Để nguyên cả người này": tích hết dòng lệch tích được của người đó (không đụng dòng phiếu), dòng "lấy theo HRM" thành xanh luôn (10/12), hết khoá (${X0.join(',')})`); tran('18l'); }
    window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((k) => !k.startsWith('lc:'));
    window.__BCH_CA = [caWeb({ tm: true })]; await di(url, '#bch'); dat('#bch-fl', luong([])); await wait('#bch-sc-het', 60);
    $('#bch-sc-rieng > summary')?.click(); await sleep(150);
    ok($('#bch-sc-het') && !$('#bch-sc-ds .bch-i:not(.bch-ngr):not(.bch-x2r):not(.bch-pl):not(.bch-cu)') && /1 ca thuộc diện trả tiền mặt/.test(txt($('#bch-sc-rieng'))), `18m. ca trả tiền mặt, HRM không có công: không tính là lệch, ghi ở phần để riêng (${txt($('#bch-sc-rieng'))})`);
    { buoc(3); const k = $('#bch-sc-tm'), f = () => $(`#bch-sc-tm .bch-ptm[data-tm-emp="${H.id}"]`);   // 10/12 anh Tiến: hiện rõ ca trả tiền mặt + làm hộ ai
      ok(k && !an(k) && f() && /Ca trả lương tiền mặt — không so với HRM \(1 người · 1 ca\)/.test(txt(k)) && new RegExp(`làm hộ ${A.name}, ${B.name}`).test(txt(f())) && /nhờ|Nhờ/.test(txt(f())), `18m2. bước ③ có khung "Ca trả lương tiền mặt": từng ca, ghi làm hộ ai (ca có hai người nghỉ thì ghi đủ hai) (${txt(k).slice(0, 260)})`); tran('18m2');
      const nv = $('#bch-nv'); nv.value = `${A.code} – ${A.name}`; nv.dispatchEvent(new Event('input')); await sleep(200);
      ok(f() && !f().hidden && !an(f()), '18m3. lọc tên người nghỉ: vẫn thấy ca người trả tiền mặt làm hộ người đó');
      nv.value = 'zzz không có ai'; nv.dispatchEvent(new Event('input')); await sleep(200); ok(an(k), '18m4. lọc người không liên quan: khung tiền mặt ẩn');
      nv.value = ''; nv.dispatchEvent(new Event('input')); await sleep(100); }
    window.__BCH_CA = []; await di(url, '#bch'); dat('#bch-fl', luong([caH(dmyD)])); await wait(() => lc('thua_hrm'), 60);
    ok(/Kiểm tra: HRM có công/.test(txt(lc('thua_hrm'))) && /web không ghi đi làm/.test(txt(lc('thua_hrm'))) && $('#bch-khoa'), `18n. HRM có công, web không ghi đi làm: báo kiểm tra, khoá (${txt(lc('thua_hrm'))})`);
    // ---------- Bảng chấm công (không bắt buộc — anh Tiến chọn 09/12): tách "HRM đã xếp ca, quên chấm công" khỏi "HRM chưa xếp ca"
    const dauCc = ['Ngày', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Trạng thái', 'Giờ check-in', 'Giờ check-out', 'Số giờ làm việc'];
    const ccH = (ngay, caTen, quen) => [ngay, 'Hrm H', maH, 'Bán thời gian', csHrm, 'Bộ phận Phục vụ', caTen, 'Ca thường', caTen === 'Ca Sáng' ? '06:45-12:30' : '17:30-23:00', quen ? 'Quên chấm công' : 'Đã chấm công', quen ? '-' : '06:50', quen ? '-' : '12:31', quen ? '-' : '05:41:00'];
    const chamCong = (...dong) => tep('Bang-cham-cong.xlsx', { 'Bảng Chấm Công': [['STT', 'Mã nhân viên']], 'Danh sách theo lịch làm việc': [dauCc, ...dong] });
    window.__BCH_CA = [caWeb()]; await di(url, '#bch'); dat('#bch-fl', luong([])); await wait(() => lc('thieu_hrm'), 60);
    const kTruoc = lc('thieu_hrm')?.dataset.k;
    ok($('#bch-s1 #bch-fc')?.multiple && /chọn thêm file Bảng chấm công/.test(txt($('#bch-sc-goi'))) && /Thêm công trên HRM/.test(txt(lc('thieu_hrm'))), '18p. Bước ① có ô chọn Bảng chấm công (không bắt buộc, nhiều file); chưa chọn thì báo như cũ kèm dòng gợi ý');
    dat('#bch-fc', tep('La.xlsx', { 'Trang lạ': [['a', 'b'], [1, 2]] })); await wait('#bch-cc-loi', 60);
    ok(/Bảng chấm công/.test(txt($('#bch-cc-loi'))) && /Thêm công trên HRM/.test(txt(lc('thieu_hrm'))), `18q. chọn nhầm file không phải Bảng chấm công: báo rõ, danh sách lệch giữ như cũ (${txt($('#bch-cc-loi'))})`);
    dat('#bch-fc', chamCong(ccH('05/01/2020', 'Ca Sáng', true))); await wait(() => /tháng 01\/2020/.test(txt($('#bch-cc-loi'))), 60);
    ok(/tháng 01\/2020/.test(txt($('#bch-cc-loi'))) && !$('#bch-cc-ok') && lc('thieu_hrm') && !lc('quen_cc'), `18r. Bảng chấm công của tháng khác: báo nhầm tháng, không dùng (${txt($('#bch-cc-loi'))})`);
    dat('#bch-fc', chamCong(ccH(dmyD, 'Ca Sáng', true), ccH(dmyD, 'Ca tối', true))); await wait(() => lc('quen_cc'), 60);
    ok(/Bổ sung chấm công trên HRM/.test(txt(lc('quen_cc'))) && /Quên chấm công/.test(txt(lc('quen_cc'))) && lc('quen_cc')?.dataset.k === kTruoc && !lc('thieu_hrm') && /2 dòng "Quên chấm công"/.test(txt($('#bch-cc-ok'))) && !$('#bch-sc-goi') && /Còn 1 chỗ lệch/.test(txt($('#bch-sc-con'))) && $('#bch-khoa'),
      `18s. HRM đã xếp ca nhưng quên chấm công: báo "Bổ sung chấm công", vẫn là 1 chỗ lệch cùng khoá cũ, vẫn khoá (${txt(lc('quen_cc'))})`);
    $('#bch-sc-rieng > summary')?.click(); await sleep(150);
    ok(lc('quen_phat') && /HRM đang phạt/.test(txt(lc('quen_phat'))) && /Ca tối/.test(txt(lc('quen_phat'))) && /không ghi đi làm/.test(txt(lc('quen_phat'))) && /HRM đang tự phạt 2 ca/.test(txt($('#bch-sc-phat'))) && !$('#bch-sc-rieng .bch-th[data-r="quen"]') && /Còn 1 chỗ lệch ca/.test(txt($('#bch-sc-con'))),
      `18t. ca HRM xếp mà không chấm công, web không đi làm (anh Tiến 09/12: HRM tự phạt → phải hiện): thành dòng "HRM đang phạt" trong khung người, đầu bảng đếm cả ca quên chấm công; không tính thêm vào số lệch ca đang khoá (${txt(lc('quen_phat'))} · ${txt($('#bch-sc-phat'))})`); tran('18t');
    dat('#bch-fl', luong([])); await wait(() => lc('quen_cc') && !/Đang đọc/.test(txt($('#bch-sc-kq'))), 60);
    ok(lc('quen_cc') && !lc('thieu_hrm'), '18u. chọn lại Báo cáo lương: Bảng chấm công đã chọn vẫn được dùng');
    dat('#bch-fc', chamCong(ccH('05/01/2020', 'Ca Sáng', true))); await wait(() => lc('thieu_hrm'), 60);
    ok($('#bch-cc-loi') && lc('thieu_hrm') && !lc('quen_cc') && /Thêm công trên HRM/.test(txt(lc('thieu_hrm'))), '18v. đổi sang file Bảng chấm công hỏng: bỏ file cũ, báo lại như khi chưa chọn');
    // xếp lịch quán này nhưng về quán khác làm (tệp 300, anh Tiến 09/12: "xếp làm lela nhưng về lhp làm cần ghi rõ hơn")
    { const q2 = cs === 'LL' ? ['LHP', 'Milano coffee LHP'] : ['LL', 'LeLa Cafe'], dq = ccH(dmyD, 'Ca Sáng', true); dq[4] = q2[1];
      window.__BCH_CA = [caWeb({ lich: q2[0] })]; await di(url, '#bch'); dat('#bch-fl', luong([])); await wait(() => lc('thieu_hrm'), 60);
      ok(new RegExp(`Lịch ở ${q2[0]}, về ${cs} làm`).test(txt(lc('thieu_hrm').querySelector('.bch-w'))), `18v1. chưa có Bảng chấm công: ô Web vẫn ghi "Lịch ở …, về … làm" (${txt(lc('thieu_hrm'))})`);
      dat('#bch-fc', chamCong(dq)); await wait(() => lc('doi_quan'), 60); const d = lc('doi_quan');
      ok(d && !lc('thieu_hrm') && /Đổi quán/.test(txt(d.querySelector('.bch-le'))) && new RegExp(`Lịch ở ${q2[0]}, về ${cs} làm`).test(txt(d.querySelector('.bch-w'))) && new RegExp(`${q2[0]} · Ca Sáng`).test(txt(d.querySelector('.bch-h'))) && /chưa chấm công/.test(txt(d.querySelector('.bch-h')))
        && new RegExp(`chuyển ca Sáng từ ${q2[0]} sang ${cs} rồi bổ sung chấm công`).test(txt(d)) && !/xếp nhầm/.test(txt(d)) && /Còn 1 chỗ lệch ca/.test(txt($('#bch-sc-con'))) && $('#bch-khoa'),
        `18v2. lịch quán này, về quán khác làm, HRM vẫn để ca ở quán cũ: nhãn "Đổi quán", hai bên ghi rõ, chỉ rõ chuyển ca; vẫn khoá file phiếu (${txt(d)})`); tran('18v2'); }
    // bảng hai cột Web | HRM + lệch giờ từ 30 phút (anh Tiến 09/12: "đối soát xem chấm công trên web và trên HRM lệch như nào để kiểm tra trước")
    window.__BCH_CA = [caWeb()]; await di(url, '#bch');
    ok(!$('#bch-b2') && $('#bch-s3').compareDocumentPosition($('#bch-s5')) & 4 && $('#bch-s5 #bch-xkq'), '18x0. phần xuất file phiếu nằm ở bước ⑤, sau bước ③ (bỏ Bước 2 gập kiểu cũ)');
    dat('#bch-fl', luong([[dmyD, 'T2', 'Hrm H', maH, 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '07:50', '12:31', 5]])); await wait(() => lc('gio_it'), 60);
    { const d = lc('gio_it'), w = d?.querySelector('.bch-w'), h = d?.querySelector('.bch-h'), le = d?.querySelector('.bch-le');
      ok(d && /Web/.test(txt(w)) && new RegExp(`${cs} · Sáng`).test(txt(w)) && /06:45–12:30/.test(txt(w)) && /HRM/.test(txt(h)) && /Ca Sáng/.test(txt(h)) && /vào 07:50 – ra 12:31/.test(txt(h)) && /HRM ít giờ hơn/.test(txt(le)) && /vào muộn hơn 1 giờ 5 phút/.test(txt(le)),
        `18x. mỗi ca đặt hai bên cạnh nhau: cột Web, cột HRM, cột lệch; giờ vào chênh 65 phút thì báo "HRM ít giờ hơn" (${txt(d)})`);
      ok($('#bch-sc-het') && !$('#bch-khoa') && /1 ca HRM ít giờ hơn web từ 1 tiếng/.test(txt($('#bch-sc-gio'))) && nutTai().every((b) => !b.disabled), `18y. lệch giờ không khoá file phiếu, có dòng đếm riêng (${txt($('#bch-sc-gio'))})`); tran('18y');
      d.querySelector('input').click(); await wait(() => !$('#bch-sc-gio'), 40);
      ok(!$('#bch-sc-gio') && lc('gio_it').dataset.tt === 'xanh' && (window.__BCH_XONG[month] || []).some((k) => k.startsWith('lc:')), '18z. tích "đã xem" dòng lệch giờ: lưu máy chủ, hết đếm'); window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((k) => !k.startsWith('lc:')); }
    // 09/12 đêm (anh Tiến: "gập lệch giờ đi"): HRM ít giờ hơn dưới 1 tiếng → không thành dòng, nằm trong khung gập cuối bảng
    dat('#bch-fl', luong([[dmyD, 'T2', 'Hrm H', maH, 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '07:20', '12:31', 5]])); await wait('#bch-sc-gio-nho', 60);
    ok(!lc('gio_it') && !lc('gio_nhieu') && !$('#bch-sc-gio') && $('#bch-sc-het') && /1 ca lệch giờ không đáng kể/.test(txt($('#bch-sc-gio-nho > summary'))) && /vào muộn hơn 35 phút/.test($('#bch-sc-gio-nho').textContent) && new RegExp(`${cs} · Sáng`).test($('#bch-sc-gio-nho').textContent),
      `18z0. lệch giờ dưới 1 tiếng: gập ở cuối bảng, không thành dòng, không đếm (${txt($('#bch-sc-gio-nho'))})`); tran('18z0');
    dat('#bch-fl', luong([])); await wait(() => lc('thieu_hrm'), 60);
    ok(/không có ca/.test(txt(lc('thieu_hrm').querySelector('.bch-h'))) && /06:45–12:30/.test(txt(lc('thieu_hrm').querySelector('.bch-w'))), '18z1. web có ca, HRM không có: cột HRM ghi "không có ca"');
    // file tải lên được LƯU TRÊN WEB, tải file mới thì thay file cũ (anh Tiến 09/12: "khi tải lên t muốn kết quả đối soát luôn lưu trên web, khi nào làm xong t tải lần nữa … xoá file cũ và dùng file mới cho đến khi đối soát giống nhau toàn bộ")
    dat('#bch-fc', chamCong(ccH(dmyD, 'Ca Sáng', true))); await wait(() => lc('quen_cc'), 60); await sleep(300);
    { const F = (window.__BCH_FILE || {})[month] || {};
      ok(F.luong?.ten === 'Bao-cao-luong.xlsx' && Array.isArray(F.luong.data?.ca) && F.cc?.n === 1 && F.cc.data?.length === 1, `18n0. chọn file xong là lưu lên máy chủ: Báo cáo lương + Bảng chấm công (${JSON.stringify({ l: F.luong?.ten, c: F.cc?.n })})`); }
    window.__GIU_NHO = true; await di(url, '#bch'); await wait(() => lc('quen_cc'), 60);
    ok(lc('quen_cc') && !$('#bch-fl').files.length && /đã lưu trên web/.test(txt($('#bch-nho-co'))) && /Bao-cao-luong\.xlsx/.test(txt($('#bch-nho-co'))) && /1 file Bảng chấm công/.test(txt($('#bch-nho-co'))) && /Người thử tải lên lúc 09:30 05\/11/.test(txt($('#bch-nho-co'))) && $('#bch-cc-ok'),
      `18n1. mở lại trang (máy nào cũng vậy) không cần chọn lại file: web dùng file đã lưu, ghi rõ tên file, ai tải lên, lúc nào (${txt($('#bch-nho'))})`); tran('18n1');
    // tải file mới: thay file cũ
    dat('#bch-fl', tep('Bao-cao-moi.xlsx', { 'Lương theo ca': [dauCa, [dmyD, 'T2', 'Hrm H', maH, 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:45', '12:31', 5]] })); await wait(() => /Bao-cao-moi/.test(txt($('#bch-nho-co'))), 60);
    ok(window.__BCH_FILE[month].luong.ten === 'Bao-cao-moi.xlsx' && /Bao-cao-moi\.xlsx/.test(txt($('#bch-nho-co'))) && !/Bao-cao-luong\.xlsx/.test(txt($('#bch-nho-co'))) && $('#bch-sc-het'), `18n1b. tải file mới lên: web bỏ file cũ, dùng file mới; hai bên khớp thì báo đã khớp (${txt($('#bch-nho-co'))})`);
    $('#bch-nho-xoa')?.click(); await wait(() => !$('#bch-nho-co'), 40);
    ok(!$('#bch-nho-co') && !$('#bch-sc-ds') && !$('#bch-sc-het') && !$('#bch-cc-ok') && $('#bch-cho') && !window.__BCH_FILE[month].luong && !window.__BCH_FILE[month].cc, '18n2. bấm "Xoá file đã lưu": máy chủ xoá, trang về như chưa chọn file');
    await di(url, '#bch'); await sleep(700);
    ok(!$('#bch-nho-co') && !$('#bch-sc-ds'), '18n3. đã xoá thì mở lại trang không còn file'); window.__GIU_NHO = false;
    // lưu hỏng thì vẫn so được trên máy này, có báo; máy chủ chưa có tệp 298 thì trang vẫn chạy như cũ
    window.__BCH_CA = [caWeb()]; window.__BCH_FILE_LOI = 'mất mạng'; await di(url, '#bch'); dat('#bch-fl', luong([])); await wait(() => lc('thieu_hrm'), 60);
    ok(lc('thieu_hrm') && /Chưa lưu được file lên web/.test(txt($('#bch-luu-loi'))) && !$('#bch-nho-co'), `18n4. lưu lên máy chủ hỏng: vẫn so ca trên máy này và báo rõ chưa lưu (${txt($('#bch-luu-loi'))})`); window.__BCH_FILE_LOI = null;
    window.__BCH_FILE_CU = true; await di(url, '#bch'); dat('#bch-fl', luong([])); await wait(() => lc('thieu_hrm'), 60);
    ok(lc('thieu_hrm') && !(window.__ERR || []).length, `18n5. máy chủ chưa có phần lưu file: trang vẫn mở và so ca được (${(window.__ERR || []).join('|')})`); window.__BCH_FILE_CU = false;
    // Nghỉ (trừ lương / phạt) và x2 nằm NGAY TRONG khung từng nhân viên của bảng đối soát (anh Tiến 09/12: "hiện thêm phần nghỉ nữa để đối soát",
    // "cái t quan tâm của nghỉ này chính là có trừ lương hoặc phạt k", "hiện ghi chú x2", "thêm vào cùng phần bên trên, kiểm tra từng nhân viên 1 là xong, k tách riêng ra")
    C(929614, { absent_id: A.id, reason: 'tu_tim', helper_id: H.id });
    { const ng = (id) => $(`#bch-sc-ds .bch-i[data-k="ngx:${id}"]`), x2 = (id) => $(`#bch-sc-ds .bch-i[data-k="x2x:${id}"]`), khung = (el) => el?.closest('.bch-p'), dau = (el) => txt(khung(el)?.querySelector('.bch-ph'));
      const caA = [dmyD, 'T2', 'Hrm A', A.code, 'Bán thời gian', 22000, 'Chính thức', 22000, csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:50', '12:31', 5.68];
      const phTru = (tien) => [A.code, 'Hrm A', 'Phiếu trừ tiền', 'Phạt', 'Tiền', csHrm, dmyD, tien, ''];
      window.__BCH_CA = [caWeb()]; await di(url, '#bch'); ok(!$('#bch-ng-so'), '18g0. chưa có file HRM thì chưa hiện phần nghỉ');
      dat('#bch-fl', luong([caH(dmyD)])); await wait(() => ng(929611), 60);
      ok(/Nhờ quản lý tìm/.test(txt(ng(929611)?.querySelector('.bch-w'))) && /Trừ 100\.000đ/.test(txt(ng(929611)?.querySelector('.bch-w'))) && new RegExp(A.name).test(dau(ng(929611))) && khung(ng(929611))?.dataset.emp === String(A.id) && /Chưa có phiếu trừ/.test(txt(ng(929611)?.querySelector('.bch-h'))) && /Thiếu phiếu/.test(txt(ng(929611)?.querySelector('.bch-le'))) && !$('#bch-ng') && !$('#bch-x2'),
        `18g1. ca nghỉ nằm trong khung của chính người nghỉ (không tách phần riêng): cột Web ghi lý do + trừ 100.000đ, cột HRM ghi chưa có phiếu trừ (${dau(ng(929611))} | ${txt(ng(929611))})`);
      ok(/Phạt 200\.000đ/.test(txt(ng(929613))) && /Trừ 150\.000đ/.test(txt(ng(929612))) && khung(ng(929613)) === khung(ng(929612)) && khung(ng(929613))?.dataset.emp === String(B.id) && /3 khoản HRM chưa có phiếu/.test(txt($('#bch-ng-so'))) && $('#bch-sc-het') && !$('#bch-khoa'),
        `18g2. hai khoản của cùng một người nằm chung một khung; dòng tổng đếm còn thiếu 3; không khoá file phiếu (${txt($('#bch-ng-so'))})`); tran('18g2');
      { const k = $(`#bch-sc-ds .bch-p[data-emp="${A.id}"] details.bch-pk`);
        ok(k && !k.open && k.querySelector('.bch-kr[data-id="929614"]') && /1 ca nghỉ không trừ, không phạt/.test(txt(k.querySelector('summary'))) && !ng(929614), `18g3. ca nghỉ không trừ không phạt nằm trong mục gập sẵn của chính người đó (${txt(k?.querySelector('summary'))})`); }
      { const v0 = txt(ng(929611)); ng(929611).querySelector('input').click(); await wait(() => ng(929611)?.dataset.tt === 'vang', 40);
        ok(/→ Lập phiếu trên HRM/.test(v0) && (window.__BCH_XONG[month] || []).includes('dtru:929611') && !(window.__BCH_XONG[month] || []).includes('ngx:929611') && ng(929611).dataset.tt === 'vang' && ng(929611).querySelector('.bch-pb[data-pk="tru:929611"]') && /Đã vào file nhập HRM/.test(txt(ng(929611).querySelector('.bch-pb'))) && nutTai().every((b) => !b.disabled),
          '18g3b. dòng nghỉ cần phiếu: "→ Lập phiếu trên HRM", phiếu trừ nằm ngay trên dòng; tích = đồng ý lập phiếu (khoá dtru:), dòng vàng "đã vào file · chờ tải file HRM"; không đụng khoá file phiếu'); }
      $('#bch-sc-chua').click(); await sleep(200); buoc(3); ok(an(ng(929611)) && !an(ng(929613)), '18g3c. "Chỉ hiện chưa xử lý" ẩn dòng nghỉ đã xem'); $('#bch-sc-chua').click(); await sleep(200);
      window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((k) => !/^(ngx|dtru|dphat):/.test(k));
      dat('#bch-fl', luong([caH(dmyD)], [phTru(100000)])); await wait(() => /Đã có phiếu trừ/.test(txt(ng(929611))), 60);
      ok(/Đã có phiếu trừ 100\.000đ/.test(txt(ng(929611)?.querySelector('.bch-h'))) && /khớp/.test(txt(ng(929611)?.querySelector('.bch-le'))) && /2 khoản HRM chưa có phiếu/.test(txt($('#bch-ng-so'))), `18g4. HRM đã có phiếu trừ đúng tiền: báo khớp, còn thiếu 2 (${txt($('#bch-ng-so'))})`);
      { const kA = $(`#bch-sc-ds details.bch-pxong[data-emp="${A.id}"]`);
        ok(ng(929611)?.dataset.tt === 'xanh' && ng(929611).querySelector('.bch-pb[data-trang="co"]') && kA && !kA.open && /✓/.test(txt(kA.querySelector('summary'))) && /1\/1 xong/.test(txt(kA.querySelector('summary'))),
          `18g4b. HRM đã có phiếu trừ: dòng xanh; mọi dòng của người đó xanh → khung người xanh, thu gọn "✓ mã – tên · 1/1 xong" (${txt(kA?.querySelector('summary'))})`); tran('18g4b'); }
      dat('#bch-fl', luong([caH(dmyD)], [phTru(70000)])); await wait(() => /khác số tiền/.test(txt(ng(929611))), 60);
      ok(/phiếu trừ cùng ngày 70\.000đ — khác số tiền/.test(txt(ng(929611)?.querySelector('.bch-h'))), `18g5. HRM có phiếu trừ cùng ngày nhưng khác tiền: ghi rõ (${txt(ng(929611)?.querySelector('.bch-h'))})`);
      dat('#bch-fl', luong([caH(dmyD), caA], [phTru(100000)])); await wait(() => /vẫn có công/i.test(txt(ng(929611))), 60);
      ok(/Vẫn có công/.test(txt(ng(929611)?.querySelector('.bch-h'))) && /06:50/.test(txt(ng(929611)?.querySelector('.bch-h'))) && /HRM vẫn có công/.test(txt(ng(929611)?.querySelector('.bch-le'))) && /2 ca web ghi nghỉ mà HRM vẫn có công/.test(txt($('#bch-ng-so'))) && ng(929614)?.dataset.kieu === 'nghi_cong' && khung(ng(929614))?.dataset.emp === String(A.id),
        `18g6. web ghi nghỉ mà HRM vẫn có công ca đó: báo lệch; ca không trừ mà HRM vẫn có công thành dòng cần xem (${txt($('#bch-ng-so'))})`); tran('18g6');
      // x2 của người làm thay: ghi chú ở dòng nghỉ + một dòng trong khung của NGƯỜI LÀM
      window.__BCH_CA = [caWeb()]; await di(url, '#bch'); dat('#bch-fl', luong([caH(dmyD)])); await wait(() => x2(929611), 60);
      ok(/x2 5 giờ/.test(txt(ng(929611)?.querySelector('.bch-w'))) && /trừ vào người nghỉ/.test(txt(ng(929611)?.querySelector('.bch-w'))) && ng(929612) && !ng(929612).querySelector('.bch-x2g'), `18h1. dòng nghỉ ghi người thay được x2 bao nhiêu giờ, ai chịu; người thay không x2 thì không ghi (${txt(ng(929611)?.querySelector('.bch-w'))})`);
      ok(khung(x2(929611))?.dataset.emp === String(H.id) && new RegExp(H.name).test(dau(x2(929611))) && /x2 5 giờ/.test(txt(x2(929611)?.querySelector('.bch-w'))) && /100\.000đ/.test(txt(x2(929611)?.querySelector('.bch-w'))) && /Làm thay/.test(txt(x2(929611)?.querySelector('.bch-w'))) && /Có công/.test(txt(x2(929611)?.querySelector('.bch-h'))) && /Chưa có phiếu cộng 100\.000đ/.test(txt(x2(929611)?.querySelector('.bch-h'))) && /Thiếu phiếu cộng/.test(txt(x2(929611)?.querySelector('.bch-le'))) && $$('#bch-sc-ds .bch-i[data-kieu="x2"]').length === 1,
        `18h2. ca được x2 nằm trong khung của người làm thay: giờ x2, tiền; HRM có công, chưa có phiếu cộng (${dau(x2(929611))} | ${txt(x2(929611))})`); tran('18h2');
      { const s = $('#bch-sc-kieu'); s.value = 'x2'; s.dispatchEvent(new Event('change')); await sleep(200);
        buoc(3); ok(!an(x2(929611)) && an(ng(929611)) && an(khung(ng(929613))), '18h2b. lọc "Được x2": chỉ còn dòng x2'); s.value = ''; s.dispatchEvent(new Event('change')); await sleep(200); }
      dat('#bch-fl', luong([], [[maH, 'Hrm H', 'Phiếu cộng tiền', 'x2', 'Tiền', csHrm, dmyD, 100000, '']])); await wait(() => /Đã có phiếu cộng/.test(txt(x2(929611))), 60);
      ok(/Đã có phiếu cộng 100\.000đ/.test(txt(x2(929611)?.querySelector('.bch-h'))) && /Không có công ca này/.test(txt(x2(929611)?.querySelector('.bch-h'))) && /HRM chưa có công/.test(txt(x2(929611)?.querySelector('.bch-le'))) && /1 ca HRM chưa có công/.test(txt($('#bch-ng-so'))),
        `18h3. HRM đã có phiếu cộng nhưng chưa có công ca đó: báo "HRM chưa có công" (${txt($('#bch-ng-so'))})`); }
    window.__BCH_CA = [caWeb()]; await di(url, '#bch'); dat('#bch-fl', luong([])); await wait(() => lc('thieu_hrm'), 60);
    // quên bấm giờ ra = HRM tính 0 giờ (anh Tiến 09/12): ca thiếu giờ ra của người web không có cũng phải hiện rõ từng ca
    window.__BCH_CA = [caWeb()]; await di(url, '#bch');
    dat('#bch-fl', luong([caH(dmyD), [dmyD, 'T2', 'Hrm Z', 'ZZ9', 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca tối', 'Ca thường', '17:30 - 23:00', '17:40', '', 0]])); await wait('#bch-sc-het', 60);
    buoc(3); ok($('#bch-sc-het') && !$('#bch-khoa') && !an($('#bch-sc-ra')) && /1 ca trên HRM có giờ vào nhưng chưa có giờ ra/.test(txt($('#bch-sc-ra'))) && /ZZ9 – Hrm Z/.test(txt($('#bch-sc-ra .bch-th[data-ra="ZZ9"]'))) && /vào 17:40/.test(txt($('#bch-sc-ra'))),
      `18w. mã chỉ có trên HRM mà thiếu giờ ra: hiện rõ từng ca ngay dưới danh sách (không khoá vì web không so được) (${txt($('#bch-sc-ra'))})`); tran('18w');
    // ---------- ② Phiếu trên HRM (anh Tiến 10/12: "khi tải file hrm lên sẽ thấy toàn bộ phiếu cộng và trừ tiền kèm nội dung của từng người từng ngày")
    window.__BCH_CA = [caWeb()]; window.__BCH_XONG[month] = []; await di(url, '#bch');
    { const f2 = tep('Bao-cao-luong.xlsx', { 'Lương theo ca': [[...dauCa, 'Phạt Không hoàn thành giao việc'], [...caH(dmyD), 100000]], 'Lương tổng hợp theo chu kỳ': [['Kỳ lương', 'STT', 'Mã nhân viên', 'Nhân viên', 'Lương cơ bản'], ['x', 1, maH, 'Hrm H', 20000], ['x', 2, A.code, 'Hrm A', 22000]],
        'Phiếu cộng tiền, trừ tiền': [['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Loại', 'Phạm vi', 'Ngày áp dụng', 'Giá trị', 'Ghi chú'], [A.code, 'Hrm A', 'Phiếu trừ tiền', 'Phiếu phạt', 'Tiền', csHrm, dmyD, 50000, 'đi trễ nhiều lần']] });
      dat('#bch-fl', f2); await wait(() => $('#bch-hp .bch-hpp') && $('#bch-sc-ds .bch-p'), 60);
      const pA = $('#bch-hp .bch-hpp[data-nv*="hrm a"]'), pH = $('#bch-hp .bch-hpp[data-nv*="hrm h"]');
      ok(/1 phiếu trên HRM mà web không lập/.test(txt($('#bch-hp-so'))) && /1 ca phạt Không hoàn thành giao việc — 100\.000đ/.test(txt($('#bch-hp-so'))) && pA && /Phiếu phạt/.test(txt(pA)) && /50\.000đ/.test(txt(pA)) && /ghi chú: đi trễ nhiều lần/.test(txt(pA)) && pH && /Phạt không hoàn thành giao việc/.test(txt(pH)) && /100\.000đ/.test(txt(pH)) && !$('#bch-hp-cu'),
        `36. ② hiện phiếu HRM theo người, ngày: tên phiếu, số tiền, ghi chú; phạt Không hoàn thành giao việc (${txt($('#bch-hp-so'))})`); tran('36');
      ok($('#bch-buoc a[data-b="1"]').dataset.xong === '1' && $('#bch-buoc a[data-b="2"]').dataset.xong === '1', '37. đã có file: bước ① ② có dấu ✓');
      const nv = $('#bch-nv'); nv.value = `${H.code} – ${H.name}`; nv.dispatchEvent(new Event('input')); await sleep(200);
      buoc(2); const o2 = !an(pH) && an(pA); buoc(3);
      ok(o2 && $$('#bch-sc-ds .bch-p').length > 1 && $$('#bch-sc-ds .bch-p').every((p) => (p.dataset.emp === String(H.id)) !== an(p)), '38. lọc nhân viên: ② và ③ chỉ còn người đó (ô lọc giữ khi chuyển bước)');
      nv.value = ''; nv.dispatchEvent(new Event('input')); await sleep(200);
      const sv = $('#bch-sc-viec'); sv.value = 'phieu'; sv.dispatchEvent(new Event('change')); await sleep(200);
      const thay = $$('#bch-sc-ds .bch-i').filter((i) => !an(i));
      ok(thay.length > 0 && thay.every((i) => i.dataset.viec === 'phieu') && /Lập phiếu trên HRM \(\d+\)/.test(txt(sv)), `39. lọc "Lập phiếu trên HRM": chỉ còn dòng cần lập phiếu (${thay.length})`);
      sv.value = ''; sv.dispatchEvent(new Event('change')); await sleep(200);
      window.__BCH_LOI = 'Thử lỗi tích'; $('#bch-sc-ds .bch-i[data-k="x2x:929611"] input').click(); await wait('#bch-sc-loi2', 40);
      ok(/Thử lỗi tích/.test(txt($('#bch-sc-loi2'))) && !$('#bch-sc-ds .bch-i[data-k="x2x:929611"] input').checked && !(window.__BCH_XONG[month] || []).includes('dx2:929611'), '40. lưu dấu tích lỗi: ô trả về như cũ, báo lỗi'); window.__BCH_LOI = null;
      delete window.__BCH_FILE[month].luong.data.docPhieu; window.__GIU_NHO = true; await di(url, '#bch'); await wait('#bch-hp-cu', 60);
      ok(/chọn lại file Báo cáo lương/.test(txt($('#bch-hp-cu'))), '41. file lưu trước 10/12: bước ② báo anh chọn lại file để xem đủ'); window.__GIU_NHO = false; }
    // ---------- ca khớp → làm file phiếu
    window.__BCH_CA = [caWeb()]; await di(url, '#bch');
    dat('#bch-fm', tep('Mau.xlsx', { 'Phiếu cộng tiền': [['Mã NV', 'Email NV', 'Họ tên NV'], [maH, 'h@thu.vn', 'Mẫu H']] })); await sleep(500);
    dat('#bch-fl', luong([caH(dmyD)])); await wait(() => $('#bch-sc-het') && $('#bch-sc-ds .bch-i[data-k="x2x:929611"]'), 60);
    ok(!$('#bch-fs') && /chưa tích/.test(txt($('#bch-xkq'))), `18o0. chưa tích phiếu nào: 5a chưa có file, nhắc tích ở bước ③ (${txt($('#bch-xkq'))})`);
    { const tichK = async (k) => { $(`#bch-sc-ds .bch-i[data-k="${k}"] input`).click(); await wait(() => $(`#bch-sc-ds .bch-i[data-k="${k}"]`)?.dataset.tt !== 'mo', 40); };
      await tichK('x2x:929611'); await tichK('ngx:929611'); await tichK('ngx:929613');
      const tc = $(`#bch-sc-ds details.bch-tc[data-tc="${H.id}"]`); tc.open = true; tc.querySelector('input[data-tca]').click(); await wait(() => $$(`#bch-sc-ds details.bch-tc[data-tc="${H.id}"] .bch-pl`).every((i) => i.dataset.tt === 'vang'), 40);
      ok(['dx2:929611', 'dtru:929611', 'dphat:929613', `d${tcK}`, `d${tcK2}`].every((k) => (window.__BCH_XONG[month] || []).includes(k)) && /2 phiếu, 25\.000đ/.test(txt(tc.querySelector('summary'))) && /đã ẩn vì nhiều/.test(txt(tc.querySelector('summary'))),
        `18o1. tích đồng ý phiếu x2, phiếu trừ, phiếu phạt; tiền ăn thông ca gập một dòng "2 phiếu, 25.000đ (đã ẩn vì nhiều)", "Tích cả" tích cả 2 (${(window.__BCH_XONG[month] || []).join(',')})`); tran('18o1'); }
    await wait('#bch-fs', 40);
    ok($('#bch-sc-het') && /khớp 1/.test(txt($('#bch-sc-so'))) && !$('#bch-sc-ds .bch-i:not(.bch-ngr):not(.bch-x2r):not(.bch-pl):not(.bch-cu)') && !$('#bch-khoa') && nutTai().every((b) => !b.disabled), `18o. ca hai bên khớp (mã HRM có số 0 đầu): báo đã khớp, không khoá (${txt($('#bch-sc-so'))})`);
    ok(/1 phiếu · 100\.000đ/.test(txt(fo('cong', cs))) && /1 phiếu · 12\.500đ/.test(txt(fo('cong', 'LL'))) && /1 phiếu · 12\.500đ/.test(txt(fo('cong', 'ĐK'))), `19. file cộng: x2 5 giờ × 20.000 = 100.000đ ở ${cs}; thông ca 12.500đ ở LL và ĐK (${txt(fo('cong', cs))})`);
    ok(/1 phiếu · 100\.000đ/.test(txt(fo('tru', cs))), `20. file trừ ${cs}: người nghỉ trừ đúng bằng tiền x2 của người thay (${txt(fo('tru', cs))})`);
    ok(/phiếu anh chưa tích ở bước ③/.test(txt($('#bch-bo'))), `21. phiếu chưa tích không đưa vào file (${txt($('#bch-bo'))})`);
    ok($(`#bch-thieu .bch-th[data-k="phat:929613"]`) && new RegExp(`không có mã ${B.code} trong file HRM`).test(txt($('#bch-thieu'))), '22. người không có mã trong file HRM: để riêng cho anh tự lập'); tran('22');
    fo('cong', cs).querySelector('button').click(); await wait(() => bat.length === 1, 80);
    { const wb = bat[0] ? XL.read(await (await fetch(bat[0].href)).arrayBuffer(), { type: 'array' }) : null, rows = wb ? XL.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }) : [];
      ok(/^Phieu-cong-tien--.+\.xlsx$/.test(bat[0]?.ten || '') && wb?.SheetNames[0] === 'Phiếu cộng tiền' && rows[0]?.join('|') === 'Mã NV|Email NV|Họ tên NV|Cộng tiền cho|Ngày cộng|Kỳ lương từ ngày|Kỳ lương đến ngày|Loại giá trị|Giá trị|Ghi chú'
        && rows[1]?.[0] === maH && rows[1][1] === 'h@thu.vn' && rows[1][2] === 'Mẫu H' && rows[1][3] === 'Ngày cụ thể' && rows[1][4] === dmyD && rows[1][7] === 'Cộng tiền' && rows[1][8] === 100000 && /x2 5 giờ/.test(rows[1][9]),
      `23. bấm Tải: file Excel đúng mẫu HRM — mã, email, ngày, số tiền (${bat[0]?.ten} · ${JSON.stringify(rows[1] || null)})`); }
    $('#bch-zip').click(); await wait(() => bat.length === 2, 120);
    { await wait(() => window.JSZip, 50); const z = bat[1] ? await window.JSZip.loadAsync(await (await fetch(bat[1].href)).blob()) : null, ten = z ? Object.keys(z.files) : [];
      ok(bat[1]?.ten === `Phieu-HRM-${month}.zip` && ten.length === $$('#bch-fs .bch-f').length && ten.some((x) => /^Phieu-tru-tien--/.test(x)) && ten.some((x) => /^Phieu-cong-tien--LeLa Cafe\.xlsx$/.test(x)), `24. tải cả gói .zip: đủ ${$$('#bch-fs .bch-f').length} file (${ten.join(', ')})`); }
    dat('#bch-fl', luong([caH(dmyD)], [[maH, 'Hrm H', 'Phiếu cộng tiền', 'Phiếu thưởng', 'Tiền', 'x', dmyD, 100000, '']])); await wait(() => /HRM đã có/.test(txt($('#bch-bo'))), 60);
    ok(/1 phiếu HRM đã có/.test(txt($('#bch-bo'))) && !fo('cong', cs), `25. xuất lại Báo cáo lương sau khi nhập: phiếu HRM đã có không làm trùng (${txt($('#bch-bo'))})`);
    ok(/HRM đã có 1\/5/.test(txt($('#bch-kt5-so'))) && /còn thiếu 4/.test(txt($('#bch-kt5-so'))) && $('#bch-sc-ds .bch-i[data-k="x2x:929611"]')?.dataset.tt === 'xanh', `25b. 5b: phiếu đã tích HRM đã có 1/5, còn thiếu 4; dòng x2 đã có phiếu thành xanh (${txt($('#bch-kt5-so'))})`);
    $('#bch-sc-ds .bch-i[data-k="ngx:929611"] input').click(); await wait(() => !fo('tru', cs), 40);
    ok(!fo('tru', cs) && !(window.__BCH_XONG[month] || []).includes('dtru:929611') && /chưa tích/.test(txt($('#bch-bo'))), `26. bỏ tích phiếu trừ ở bước ③: file 5a cập nhật ngay, phiếu đó ra khỏi file (${txt($('#bch-bo'))})`);
    HTMLAnchorElement.prototype.click = goc; tran('26');
    // ---------- tệp 299: phiếu cộng / trừ THÊM TAY ngay trong khung người (anh Tiến 10/12: "thêm phiếu cộng phiếu trừ trực tiếp ở đây luôn")
    window.__BCH_KHOAN = []; window.__BCH_KHOAN_ID = 900; window.__BCH_XONG[month] = []; window.__GIU_NHO = true; window.__BCH_CA = [caWeb()]; await di(url, '#bch');
    dat('#bch-fl', luong([caH(dmyD)])); await wait(() => $(`#bch-sc-ds .bch-p[data-emp="${H.id}"] [data-kt-nv]`), 60);
    const ktF = () => $('#bch-kt-f'), gui = () => ktF().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })), khH = () => $(`#bch-sc-ds .bch-p[data-emp="${H.id}"]`), kt1 = () => $('#bch-sc-ds .bch-pl[data-k="kt:901"]');
    ok(!$('#bch-kt') && khH().querySelector('[data-kt-nv][data-kt-cong="1"]') && khH().querySelector('[data-kt-nv][data-kt-cong="0"]'), '27. khung người có nút "+ Phiếu cộng" / "+ Phiếu trừ" (bỏ khối nhập tay riêng)');
    khH().querySelector('[data-kt-cong="1"]').click(); await wait(ktF, 30); gui(); await sleep(150);
    ok(ktF() && ktF().emp.value === String(H.id) && ktF().cong.value === '1' && /Thêm phiếu cộng/.test(txt(ktF())) && /Chọn cơ sở/.test(txt(ktF().querySelector('[data-err]'))) && ktF().ngay.value.startsWith(month),
      `28. bấm "+ Phiếu cộng": hộp nhập chọn sẵn người, cộng tiền; thiếu thì nhắc (${txt(ktF()?.querySelector('[data-err]'))})`); tran('28');
    { const f = ktF(); f.cs.value = 'LHP'; f.tien.value = '30000'; f.tien.dispatchEvent(new Event('input', { bubbles: true })); const gon = f.tien.value; f.ly_do.value = 'Mở cửa sớm'; gui();
      await wait(() => !ktF() && kt1(), 80); const i = kt1();
      ok(gon === '30.000' && i && i.closest('.bch-p')?.dataset.emp === String(H.id) && /Cộng 30\.000đ/.test(txt(i)) && /Mở cửa sớm/.test(txt(i)) && (window.__BCH_XONG[month] || []).includes('dkt:901') && i.dataset.tt === 'vang' && i.querySelector('input').checked,
        `29. lưu: phiếu thành một dòng trong khung người đó, tự tích (anh thêm là muốn lập) → vàng (${gon} · ${txt(i)})`); tran('29');
      ok(window.__BCH_KHOAN.length === 1 && window.__BCH_KHOAN[0].e === H.id && window.__BCH_KHOAN[0].cong === true && window.__BCH_KHOAN[0].tien === 30000, `30. máy chủ nhận đúng người, cộng, số tiền (${JSON.stringify(window.__BCH_KHOAN[0])})`); }
    await wait(() => fo('cong', 'LHP'), 40);
    ok(/30\.000đ/.test(txt(fo('cong', 'LHP'))), `31. phiếu thêm tay đã tích có trong file 5a (${txt(fo('cong', 'LHP'))})`);
    kt1().querySelector('[data-kt-sua]').click(); await wait(ktF, 30);
    { const f = ktF(), san = f.emp.value === String(H.id) && f.cs.value === 'LHP' && f.tien.value === '30.000' && f.ly_do.value === 'Mở cửa sớm' && f.cong.value === '1';
      f.querySelector('input[name=cong][value="0"]').checked = true; f.tien.value = '50000'; f.ly_do.value = 'Làm vỡ cốc'; gui(); await wait(() => !ktF() && /Trừ 50\.000đ/.test(txt(kt1())), 80);
      ok(san && /Làm vỡ cốc/.test(txt(kt1())) && !kt1().querySelector('input').checked === false, `32. Sửa: hộp nhập điền sẵn; đổi sang trừ 50.000đ thì dòng đổi theo (${txt(kt1())})`); }
    window.__BCH_KHOAN_LOI = 'Máy chủ bận'; khH().querySelector('[data-kt-cong="0"]').click(); await wait(ktF, 30);
    { const f = ktF(); f.cs.value = 'ĐK'; f.tien.value = '1000'; f.ly_do.value = 'x'; gui(); await sleep(300);
      ok(ktF() && ktF().cong.value === '0' && /Máy chủ bận/.test(txt(ktF().querySelector('[data-err]'))), '33. máy chủ lỗi: báo ngay trong hộp nhập, không mất chữ đã gõ'); ktF().querySelector('[data-x]').click(); await sleep(100); window.__BCH_KHOAN_LOI = ''; }
    kt1().querySelector('[data-kt-xoa]').click(); await wait(() => !kt1(), 80);
    ok(!kt1() && window.__BCH_KHOAN.length === 0, '34. Xoá: hỏi lại rồi xoá, mất khỏi khung người');
    window.__BCH_KHOAN_CU = true; await di(url, '#bch'); await wait(() => $('#bch-sc-ds .bch-p'), 60);
    ok($('#bch') && !$('[data-kt-nv]') && $('#bch-sc-ds .bch-p'), '35. máy chủ chưa có tệp 299: không có nút thêm phiếu, phần còn lại vẫn chạy'); window.__BCH_KHOAN_CU = false; window.__GIU_NHO = false; tran('35');
    // ---------- 10/12 (anh Tiến): ca có chấm công HRM → lấy theo HRM; nút "Sửa web theo HRM" mở khung Sửa ở bước ④, điền sẵn giờ HRM
    { window.__BCH_CA = [caWeb()]; window.__BCH_XONG[month] = []; await di(url, '#bch');
      dat('#bch-fl', luong([[dmyD, 'T2', 'Hrm H', maH, 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '07:50', '12:31', 5]])); await wait(() => lc('gio_it'), 60);
      const d = lc('gio_it'); ok(d?.dataset.viec === 'theo' && /Lấy theo HRM/.test(txt(d)) && /lấy theo giờ HRM/.test(txt(d)), `18z1. lệch giờ có chấm công HRM: việc "Lấy theo HRM" (${txt(d).slice(0, 160)})`);
      const nut = d?.querySelector('[data-suaw]'); ok(!!nut, '18z2. có nút "Sửa web theo HRM"');
      $('#bch-buoc a[data-b="3"]').click(); nut?.click(); await wait(() => $('#bch-pop .dbs'), 150); await sleep(500); const K = $('#bch-pop .dbs');
      ok(K && $('#bch-pop').open && $('[data-k="i"]', K)?.value === '07:50' && $('[data-k="o"]', K)?.value === '12:31' && !$('#bch-s3').hidden && $('#bch-s4').hidden && /chấm công HRM/.test($('[data-k="why"]', K)?.value || ''),
        `18z3. bấm: khung bật lên ngay ở bước ③ (không sang bước ④), mở khung Sửa của đúng người, điền sẵn giờ HRM 07:50–12:31 và lý do (${$('[data-k="i"]', K)?.value}–${$('[data-k="o"]', K)?.value} · ${$('[data-k="why"]', K)?.value})`); tran('18z3');
      $('[data-luu=""]', K)?.click(); await wait(() => !$('#bch-pop'), 120); await sleep(800);
      ok(!$('#bch-pop') && !$('#bch-s3').hidden && /Đã sửa web theo chấm công HRM/.test(txt($('#bch-suaw-ok'))), `18z3b. Lưu xong: khung tự đóng, vẫn ở bước ③, báo đã sửa (${txt($('#bch-suaw-ok'))})`); tran('18z3b');
      const s = (T.__eff(rep.id).staff || []).find((x) => Number(x.employee_id) === H.id);
      ok(s?.time_in === '07:50' && s?.time_out === '12:31', `18z4. bấm Lưu: giờ trên web đổi theo chấm công HRM (${s?.time_in}–${s?.time_out} · ${txt($('#bch-ng-bang .dbs-e')) || ''})`);
      const st = (T.__eff(rep.id).staff || []).map((x) => (Number(x.employee_id) === H.id ? { ...x, time_in: '06:45', time_out: '12:30' } : x)); await rpc('app_ca_recon_save', { p_id: rep.id, p: { staff: st }, p_reason: 'trả lại giờ cho bài thử' }).catch(() => {}); }
    // ---------- 10/12 (anh Tiến): HRM tự phạt quên chấm công + web cũng phạt bỏ ca → dòng ĐỎ "phạt hai lần", hai nút chọn
    { window.__BCH_CA = [caWeb()]; window.__BCH_XONG[month] = []; await di(url, '#bch'); dat('#bch-fl', luong([caH(dmyD)])); await wait(() => $('#bch-sc-ds .bch-p'), 60);
      dat('#bch-fc', chamCong([dmyD, 'Hrm B', '00' + B.code, 'Bán thời gian', csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45-12:30', 'Quên chấm công', '-', '-', '-']));
      const p2 = () => $(`#bch-sc-ds .bch-p[data-emp="${B.id}"] .bch-p2`), dongB = () => p2()?.closest('.bch-i'), phB = () => dongB()?.querySelector('[data-pk^="phat:"]'); await wait(p2, 80);
      ok(p2() && !p2().classList.contains('xong') && /Phạt hai lần/.test(txt(p2())) && dongB()?.dataset.tt === 'mo' && dongB()?.dataset.viec === 'phieu', `18z5. phạt hai lần: dòng đỏ, còn mở (${txt(p2())} · ${txt($(`#bch-sc-ds .bch-p[data-emp="${B.id}"]`)).slice(0, 200)})`); tran('18z5');
      p2()?.querySelector('[data-p2^="hrm:"]')?.click(); await wait(() => p2()?.classList.contains('xong'), 60);
      ok(/giữ phạt của HRM/.test(txt(p2())) && (window.__BCH_XONG[month] || []).some((k) => k.startsWith('phq:')) && phB()?.dataset.trang === 'co', `18z6. Giữ phạt của HRM: hết đỏ, phiếu phạt của web coi như đã có (không vào file) (${phB()?.dataset.trang})`);
      p2()?.querySelector('[data-p2^="web:"]')?.click(); await wait(() => /giữ phạt của web/.test(txt(p2())), 60); const X = window.__BCH_XONG[month] || [];
      ok(X.some((k) => k.startsWith('phw:')) && !X.some((k) => k.startsWith('phq:')) && phB() && phB().dataset.trang !== 'co', `18z7. đổi sang Giữ phạt của web: bỏ dấu kia, phiếu phạt của web phải lập (${X.join(',')} · ${phB()?.dataset.trang})`); tran('18z7');
      window.__BCH_XONG[month] = []; }
    // ---------- tệp 303 (đợt 2, 10/12): Bù vào web — HRM có ca, web không ghi đi làm
    { window.__BU = {}; window.__BCH_XONG[month] = []; const G = E[3], caG = [dmyD, 'T2', 'Hrm G', '00' + G.code, 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:50', '12:31', 5.68];
      const Z = T.employees.find((e) => e.status === 'Ngừng làm' && e.code), caZ = Z ? [dmyD, 'T2', 'Hrm Z', '00' + Z.code, 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:50', '12:31', 5.68] : null;   // người đã Ngừng làm
      window.__BCH_CA = []; await di(url, '#bch'); dat('#bch-fl', luong([caG, caH(dmyD), ...(caZ ? [caZ] : [])]));   // G cả tháng không có dòng nào ở Bảng công / ca web — trang vẫn nhận ra (danh sách nhân viên đang làm)
      const gG = () => $(`#bch-sc-ds .bch-p[data-emp="${G.id}"]`), tG = () => gG()?.querySelector('.bch-i[data-kieu="thua_hrm"]'), tH = () => $(`#bch-sc-ds .bch-p[data-emp="${H.id}"] .bch-i[data-kieu="thua_hrm"]`);
      await wait(() => tG() && tH(), 60);
      ok(tG() && (!$('[data-r="ngoai-web"]') || !/Hrm G/.test(txt($('[data-r="ngoai-web"]')))), `35b. người cả tháng chỉ có ca trên HRM (không có dòng Bảng công): vẫn có khung riêng, dòng "HRM có, web không", không kê vào "mã chỉ có trên HRM" (${txt(gG()).slice(0, 80)})`);
      { const tZ = Z && $(`#bch-sc-ds .bch-p[data-emp="${Z.id}"] .bch-i[data-kieu="thua_hrm"]`); ok(Z && tZ && (!$('[data-r="ngoai-web"]') || !/Hrm Z/.test(txt($('[data-r="ngoai-web"]')))) && (role === 'chu' || role === 'qlt' ? !!tZ.querySelector('[data-bu]') : true), `35c. người đã Ngừng làm có ca trên HRM: vẫn được so, có nút Bù (${Z ? txt(tZ) : 'giả lập không có người Ngừng làm'})`); }
      if (role !== 'chu' && role !== 'qlt') ok(tG() && !$('[data-bu]'), `36. quản lý cơ sở: không có nút Bù vào web (${txt(tG())})`);
      else {
        ok(tG()?.querySelector('[data-bu]') && tH()?.querySelector('[data-bu]'), `36. dòng HRM có công, web không ghi đi làm: có nút "Bù vào web" (${txt(tG())})`); tran('36');
        tH().querySelector('[data-bu]').click(); await wait('#bch-sc-loi2', 40);
        ok(/đã có trong nhân sự ca này/.test(txt($('#bch-sc-loi2'))) && !(window.__BU[month] || []).length, `37. người đã có trong ca: máy chủ từ chối, báo rõ (${txt($('#bch-sc-loi2'))})`);
        tG().querySelector('[data-bu]').click(); await wait('#bch-bu-ok', 60); await sleep(300);
        const s = (T.__eff(rep.id).staff || []).find((x) => Number(x.employee_id) === G.id), cv = T.shift_covers.find((c) => c.report_id === rep.id && c.helper_id === G.id && c.reason === 'thieu_lich'), cu = gG()?.querySelector('.bch-cu');
        ok(s?.worked && s.source === 'ho_tro' && s.time_in === '06:50' && s.time_out === '12:31' && cv && !cv.x2 && !cv.fine && !tG()?.querySelector('[data-bu]') && /Đã bù vào web/.test(txt(cu)) && cu?.querySelector('[data-bobu]'),
          `38. Bù: thêm người vào ca với giờ HRM, dòng làm thêm không x2 / phạt; dòng thành "Đã bù vào web" có nút Bỏ bù (${JSON.stringify(s)} · ${txt(cu)})`); tran('38');
        cu?.querySelector('[data-bobu]')?.click(); await wait(() => tG()?.querySelector('[data-bu]'), 60); await sleep(200);
        ok(!(T.__eff(rep.id).staff || []).some((x) => Number(x.employee_id) === G.id) && !T.shift_covers.some((c) => c.report_id === rep.id && c.helper_id === G.id && c.reason === 'thieu_lich') && !(window.__BU[month] || []).length && tG()?.querySelector('[data-bu]'),
          '39. Bỏ bù: bỏ người khỏi ca, bỏ dòng làm thêm, dòng HRM quay lại có nút Bù'); }
      // 10/12 anh Tiến "cho t nút thu gọn nhân viên"
      { const kH = () => $(`#bch-sc-ds details.bch-p[data-emp="${H.id}"]`), kG = () => $(`#bch-sc-ds details.bch-p[data-emp="${G.id}"]`);
        ok(kH()?.open && kG()?.open && /Thu gọn/.test(getComputedStyle(kH().querySelector('.bch-gon'), '::before').content) && $('#bch-gon-het') && $('#bch-mo-het'), '39a. khung người còn việc mặc định mở, đầu khung có "Thu gọn"; có nút Thu gọn tất cả / Mở tất cả');
        kH().querySelector('summary strong').click(); await sleep(200);
        ok(!kH().open && !kH().querySelector('.bch-i').checkVisibility() && /Mở/.test(getComputedStyle(kH().querySelector('.bch-gon'), '::before').content), '39b. bấm đầu khung: thu gọn người đó, các dòng ẩn'); tran('39b');
        const o = kG()?.querySelector('input[data-lc]'); o?.click(); await wait(() => (window.__BCH_XONG[month] || []).length, 40); await sleep(500);
        ok(o && (window.__BCH_XONG[month] || []).length && kH() && !kH().open, '39c. tích dòng của người khác (trang vẽ lại): người đã thu gọn vẫn gập');
        $('#bch-gon-het').click(); await sleep(200); ok($$('#bch-sc-ds details.bch-p').every((d) => !d.open), '39d. Thu gọn tất cả');
        $('#bch-mo-het').click(); await sleep(200); ok($$('#bch-sc-ds details.bch-p').every((d) => d.open), '39e. Mở tất cả'); tran('39e');
        window.__BCH_XONG[month] = []; }
      // 10/12 anh Tiến: mỗi bước một trang riêng
      { const thay = () => $$('#bch > .bch-s').filter((x) => !x.hidden).map((x) => x.id).join(',');
        $('#bch-buoc a[data-b="5"]').click(); await sleep(200);
        ok(thay() === 'bch-s5' && $('#bch-buoc a[data-b="5"]').getAttribute('aria-current') === 'step' && !an($('#bch-5c')) && an($('#bch-sc-ds')), `39f. bấm bước ⑤ ở trên: chỉ hiện trang bước ⑤ (${thay()})`); tran('39f');
        $('#bch-s5 [data-den="4"]').click(); await sleep(300); ok(thay() === 'bch-s4' && $('#bch-s4 [data-den="5"]') && $('#bch-s4 [data-den="3"]'), `39g. nút cuối trang "‹ Bước 4": sang bước ④, có nút bước trước / sau (${thay()})`);
        await di(url, '#bch'); await sleep(300); ok(thay() === 'bch-s4', `39h. mở lại trang: nhớ bước đang xem (${thay()})`);
        $('#bch-buoc a[data-b="1"]').click(); await sleep(200); ok(thay() === 'bch-s1' && !$('#bch-s1 [data-den="0"]') && $('#bch-s1 [data-den="2"]'), '39i. bước ①: chỉ có nút sang bước ②'); }
    }
    // ---------- bước ④ Bảng công theo ngày (đợt 2)
    { window.__BCH_CA = [caWeb()]; await di(url, '#bch'); dat('#bch-fl', luong([caH(dmyD)])); await sleep(600);
      const i = $('#bch-ngay'); i.value = day; i.dispatchEvent(new Event('change', { bubbles: true }));
      if (role === 'chu' || role === 'qlt') { await wait(() => $('#bch-ng-bang .x2p-board'), 120); await sleep(500);
        ok($('#bch-ng-bang .x2p-board') && $(`#bch-ng-bang .x2p-pp[data-emp="${H.id}"]`), `40. bước ④: chọn ngày → bảng ca theo cơ sở như Duyệt theo buổi (${txt($('#bch-ng-bang')).slice(0, 120)})`); tran('40');
        const c = $('#bch-ng-du'); ok(c && !c.disabled && !c.checked, '41. ô "Ngày này đã đủ người" bấm được'); c?.click(); await sleep(500);
        ok((window.__BCH_XONG[month] || []).includes(`ngay:${ngayK}`) && /Đã xem 1\//.test(txt($('#bch-ng-dem'))), `42. tích ngày: lưu máy chủ, đếm 1 ngày (${txt($('#bch-ng-dem'))})`);
        c?.click(); await sleep(500); ok(!(window.__BCH_XONG[month] || []).includes(`ngay:${ngayK}`), '43. bỏ tích ngày');
      } else { await wait('#bch-ng-quyen', 40); ok($('#bch-ng-quyen') && !$('#bch-ng-bang .x2p-board'), '40. quản lý cơ sở: bước ④ báo chỉ Chủ / Quản lý tổng xem'); }
    }
    // ---------- 5c Chốt bảng công tháng (tệp 302, đợt 3): nút ở đây thay cho Bảng công; bỏ tự khoá sau ngày 5
    { const tr = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 2, 1)).toISOString().slice(0, 7), u2 = `#/quan-ly/chot-thang/hrm?thang=${tr}`; window.__LUONG ||= {};
      await di(url, '#bch'); await wait('#bch-5c-kt', 40);
      ok($('#bch-5c-kt') && $('#bch-5c-chua') && !$('#bch-5c-chot-btn'), '44. tháng đang chạy: bảng kiểm nhắc việc, chưa có nút chốt');
      delete window.__LUONG[tr]; await di(u2, '#bch'); await wait('#bch-5c-kt', 40);
      if (role === 'chu') {
        ok($('#bch-5c-chot-btn') && /Chốt bảng công tháng/.test(txt($('#bch-5c-chot-btn'))), '45. Chủ, tháng đã qua: có nút Chốt bảng công tháng'); tran('45');
        $('#bch-5c-chot-btn')?.click(); await wait('#bch-5c-chot', 60);
        ok(window.__LUONG[tr]?.qua_han && !window.__LUONG[tr].mo && $('#bch-5c-chot') && $('#bch-5c-mo') && !$('#bch-5c-chot-btn'), `46. bấm Chốt: tháng khoá, hiện "đã chốt" và nút Mở lại (${txt($('#bch-5c'))})`); tran('46');
        $('#bch-5c-mo')?.click(); await wait('#bch-mo-f', 40); $('#bch-mo-f [type=submit]')?.click(); await sleep(300);
        ok(/lý do/.test(txt($('#bch-mo-f [data-err]'))) && !window.__LUONG[tr].mo, '47. Mở lại không ghi lý do: không mở');
        if ($('#bch-mo-f')) { $('#bch-mo-f [name=why]').value = 'sửa giờ một người'; $('#bch-mo-f [type=submit]').click(); } await wait('#bch-5c-dangmo', 60);
        ok(window.__LUONG[tr]?.mo && /sửa giờ một người/.test(txt($('#bch-5c-dangmo'))) && /Chốt lại/.test(txt($('#bch-5c-chot-btn'))) && !$('dialog[open]'), `48. Mở lại: dòng vàng kèm lý do, nút đổi thành Chốt lại (${txt($('#bch-5c'))})`); tran('48');
        $('#bch-5c-chot-btn')?.click(); await wait('#bch-5c-chot', 60); ok(window.__LUONG[tr]?.qua_han && !window.__LUONG[tr].mo && $('#bch-5c-chot'), '49. Chốt lại: khoá lại');
      } else {
        ok(!$('#bch-5c-chot-btn') && $('#bch-5c-chu'), '45. không phải Chủ: không có nút chốt, ghi chỉ Chủ chốt');
        window.__LUONG[tr] = { qua_han: true, mo: false }; await di(u2, '#bch'); await wait('#bch-5c-chot', 40);
        ok($('#bch-5c-chot') && !$('#bch-5c-mo'), '46. tháng đã chốt: không phải Chủ thì không có nút Mở lại');
        let n = 0; for (const [f, a] of [['app_luong_mo', { p_month: tr, p_reason: 'x' }], ['app_luong_khoa', { p_month: tr }]]) try { await rpc(f, a); } catch (_) { n++; } ok(n === 2, '47. máy chủ chặn Chốt / Mở lại của người không phải Chủ');
      }
      delete window.__LUONG[tr]; }
  } catch (e) { r.push('LỖI ngoại lệ: ' + e.message); }
  out.push({ route: 'bch296 ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
