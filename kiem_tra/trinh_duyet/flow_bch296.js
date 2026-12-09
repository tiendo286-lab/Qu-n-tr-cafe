// Bài thử 09/12 (tệp 296): Bảng công › thẻ ① "Việc cần làm trên HRM" — phiếu x2 / trừ / phạt / thông ca, tích đã làm, lọc, thẻ Tổng tháng, máy chủ cũ,
// Bước 1 "So ca với HRM" (tệp 297: so từng ca, để nguyên, khoá file phiếu khi còn lệch; đọc thêm Bảng chấm công để tách "quên chấm công") và Bước 2 "Xuất file nhập HRM" (file mẫu của HRM, tải từng file / cả gói .zip).
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bch296 (role=qlt, role=ql) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const an = (e) => !e || e.offsetHeight === 0;   // ẩn THẬT trên màn hình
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
    ok(/Cộng x2/.test(txt(row('x2:929611'))) && /5 giờ/.test(txt(row('x2:929611'))) && /LHP/.test(txt(row('x2:929611'))) && row('x2:929611').closest('.bch-p').dataset.emp === String(H.id), '2. người làm thay: phiếu cộng x2, giờ, cơ sở');
    ok(/Trừ bằng tiền phiếu x2 của/.test(txt(row('tru:929611'))) && /lấy từ lương LHP/.test(txt(row('tru:929611'))), '3. người nghỉ nhờ QL tìm (có x2): trừ bằng tiền phiếu x2, lương cơ sở của ca');
    ok(/Trừ 150\.000đ/.test(txt(row('tru:929612'))), '4. nhờ QL tìm, người thay không x2: trừ 150.000đ');
    ok(/Phạt bỏ ca 200\.000đ/.test(txt(row('phat:929613'))), '5. phạt bỏ ca 200.000đ');
    const ngayK = String(rep.work_date).replace(/-/g, ''), tcK = `tc:${H.id}:${ngayK}:${rep.id}`, tcK2 = `tc:${H.id}:${ngayK}:${rep.id + 1}`;
    ok(/Phụ cấp thông ca 12\.500đ/.test(txt(row(tcK))) && /LL ca Sáng 06:45–12:30/.test(txt(row(tcK))) && /ĐK ca Tối/.test(txt(row(tcK))) && row(tcK).dataset.cs === 'LL' && /12\.500đ/.test(txt(row(tcK2))) && row(tcK2).dataset.cs === 'ĐK',
      '6. thông ca 2 chi nhánh đủ 8 tiếng: mỗi chi nhánh một phiếu 12.500đ');
    ok(!$(`#bch .bch-i[data-k^="tc:${A.id}:"]`), '6b. làm 2 chi nhánh nhưng chưa đủ 8 tiếng: không có phụ cấp thông ca');
    const tong = () => txt($('#bch-dem'));
    const t0 = tong(), n0 = Number(t0.split('/')[1]?.split(' ')[0]);
    ok(/^0\/\d+ đã làm$/.test(t0) && n0 >= 6, `7. đếm việc: ${t0}`);
    tran('7');
    // tích đã làm
    row('tru:929612').querySelector('input').click(); await sleep(400);
    ok((window.__BCH_XONG[month] || []).includes('tru:929612') && tong() === `1/${n0} đã làm` && row('tru:929612').dataset.xong === '1', `8. tích "đã làm": lưu máy chủ, đếm 1/${n0} (${tong()})`);
    await di(url, '#bch'); ok(row('tru:929612')?.querySelector('input').checked && tong() === `1/${n0} đã làm`, '9. mở lại trang: dấu tích còn');
    $('#bch-chua').click(); await sleep(200);
    ok(an(row('tru:929612')) && !an(row('tru:929611')), '10. "Chỉ hiện chưa làm" ẩn hẳn dòng đã làm'); $('#bch-chua').click(); await sleep(200);
    const s = $('#bch-cs'); s.value = 'ĐK'; s.dispatchEvent(new Event('change')); await sleep(200);
    ok(!an(row(tcK2)) && an(row(tcK)) && an(row('x2:929611')), '11. lọc cơ sở ĐK: còn phiếu thông ca của ĐK, ẩn hẳn phiếu của LL và LHP'); s.value = ''; s.dispatchEvent(new Event('change')); await sleep(200);
    const q = $('#bch-q'); q.value = A.name; q.dispatchEvent(new Event('input')); await sleep(200);
    ok(!an(row('tru:929611')) && an(row('x2:929611')), '12. tìm tên: chỉ còn người đó'); q.value = ''; q.dispatchEvent(new Event('input')); await sleep(200);
    // lỗi khi lưu: trả lại như cũ
    window.__BCH_LOI = 'Thử lỗi 296'; row('x2:929611').querySelector('input').click(); await sleep(1200);
    ok(!(window.__BCH_XONG[month] || []).includes('x2:929611') && /Thử lỗi 296/.test(txt(document.body)), '13. lưu lỗi: không tích, báo lỗi'); window.__BCH_LOI = null;
    // thẻ Tổng tháng: bảng cũ
    await wait('#bch'); $('#bc-sang-tong a').click(); await wait(() => /Nhân viên dùng HRM/.test(txt($('#root')))); await sleep(300);
    ok(/Nhân viên dùng HRM/.test(txt($('#root'))) && /Nghỉ & làm thay trong tháng/.test(txt($('#root'))) && !$('#bch') && !$('.bc-the') && /bao-cao\?tab=bang-cong/.test(location.hash) && ($('#bc-sang-hrm a')?.getAttribute('href') || '').startsWith('#/quan-ly/chot-thang/hrm?thang='), '14. Bảng công (Chốt & báo cáo): chỉ còn bảng tổng tháng, có đường dẫn sang trang Đối soát lương HRM');
    tran('14');
    // máy chủ chưa có tệp 296
    window.__BCH_CU = true; await di(url, '#bch');
    ok($('#bch-cu') && row('x2:929611') && row('x2:929611').querySelector('input').disabled && !row(tcK), '15. máy chủ cũ: vẫn có phiếu x2 / trừ / phạt, báo chưa có thông ca, chưa tích được'); window.__BCH_CU = false;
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
    ok($('#bch-sc #bch-fl') && !an($('#bch-fl')) && /Bước 1/.test(txt($('#bch-sc'))) && /Bước 2/.test(txt($('#bch'))) && $('#bch-sc').compareDocumentPosition($('#bch-x')) & 4 && /Bước 1 trước/.test(txt($('#bch-cho'))) && !$('#bch-fs'),
      '16. Bước 1 So ca đứng trước Bước 2 Phiếu; ô chọn file Báo cáo lương nằm ở Bước 1; chưa chọn file thì chưa có gì để tải'); tran('16');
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
    // tích "Đã xem, để nguyên" → mở khoá; bỏ tích → khoá lại
    const kLc = lc('thieu_hrm').dataset.k; lc('thieu_hrm').querySelector('input').click(); await wait('#bch-sc-het', 40);
    ok((window.__BCH_XONG[month] || []).includes(kLc) && /^lc:\d+:\d{8}:\d+$/.test(kLc) && $('#bch-sc-het') && !$('#bch-khoa') && nutTai().every((b) => !b.disabled) && lc('thieu_hrm').dataset.xong === '1', `18e. tích "để nguyên": lưu máy chủ, hết khoá, nút tải bấm được (${kLc})`);
    $('#bch-sc-chua').click(); await sleep(200); ok(an(lc('thieu_hrm')), '18f. "Chỉ hiện chưa xử lý" ẩn hẳn dòng đã để nguyên'); $('#bch-sc-chua').click(); await sleep(200);
    await di(url, '#bch'); dat('#bch-fl', luong([])); await wait('#bch-sc-het', 60);
    ok($('#bch-sc-het') && lc('thieu_hrm')?.querySelector('input').checked && !$('#bch-khoa'), '18g. mở lại trang, chọn lại file: dấu "để nguyên" còn');
    lc('thieu_hrm').querySelector('input').click(); await wait('#bch-sc-con', 40);
    ok(!(window.__BCH_XONG[month] || []).includes(kLc) && $('#bch-khoa') && nutTai().every((b) => b.disabled), '18h. bỏ tích: khoá lại');
    // HRM thiếu giờ ra · khác chi nhánh · HRM có mà web không · ca tiền mặt
    dat('#bch-fl', luong([caH(dmyD, '')])); await wait(() => lc('thieu_ra'), 60);
    ok(/Bổ sung giờ ra trên HRM/.test(txt(lc('thieu_ra'))) && /06:50/.test(txt(lc('thieu_ra'))) && /Còn 1 chỗ lệch/.test(txt($('#bch-sc-con'))), `18i. HRM có giờ vào, chưa có giờ ra: báo bổ sung giờ ra (${txt(lc('thieu_ra'))})`);
    window.__BCH_CA = [caWeb({ cs: 'ĐK' }), caWeb({ ca: 'Tối', cs: 'LL', in: '17:30', out: '23:00', r: rep.id + 1 })]; await di(url, '#bch'); dat('#bch-fl', luong([caH(dmyD)])); await wait(() => lc('khac_cs'), 60);
    ok(/Sửa chi nhánh trên HRM: ca Sáng làm ở ĐK, HRM đang ghi/.test(txt(lc('khac_cs'))) && /Thêm công trên HRM: LL · ca Tối/.test(txt(lc('thieu_hrm'))) && /Còn 2 chỗ lệch/.test(txt($('#bch-sc-con'))), `18j. khác chi nhánh: một dòng "sửa chi nhánh"; ca còn lại báo thêm công (${txt(lc('khac_cs'))})`);
    { const s2 = $('#bch-sc-kieu'); s2.value = 'khac_cs'; s2.dispatchEvent(new Event('change')); await sleep(200);
      ok(!an(lc('khac_cs')) && an(lc('thieu_hrm')), '18k. lọc theo kiểu lệch: chỉ còn dòng khác chi nhánh'); s2.value = ''; s2.dispatchEvent(new Event('change')); await sleep(200); }
    { const kh = `#bch-sc-ds .bch-p[data-emp="${H.id}"]`;   // khung của H nay có cả dòng x2 — nút tích hết mọi dòng của người đó
      $(`${kh} [data-lc-het]`).click(); await wait('#bch-sc-het', 60);
      ok($('#bch-sc-het') && $$(`${kh} input[data-lc]`).length >= 3 && $$(`${kh} input[data-lc]`).every((i) => i.checked) && (window.__BCH_XONG[month] || []).filter((k) => k.startsWith('lc:')).length === 2 && (window.__BCH_XONG[month] || []).some((k) => k.startsWith('x2x:')) && !$('#bch-khoa') && an($(`${kh} [data-lc-het]`)), '18l. "Để nguyên cả người này": tích hết các dòng của người đó (cả dòng x2), hết khoá'); tran('18l');
      window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((k) => !/^(x2x|ngx):/.test(k)); }
    window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((k) => !k.startsWith('lc:'));
    window.__BCH_CA = [caWeb({ tm: true })]; await di(url, '#bch'); dat('#bch-fl', luong([])); await wait('#bch-sc-het', 60);
    $('#bch-sc-rieng > summary')?.click(); await sleep(150);
    ok($('#bch-sc-het') && !$('#bch-sc-ds .bch-i:not(.bch-ngr):not(.bch-x2r)') && /1 ca thuộc diện trả tiền mặt/.test(txt($('#bch-sc-rieng'))), `18m. ca trả tiền mặt, HRM không có công: không tính là lệch, ghi ở phần để riêng (${txt($('#bch-sc-rieng'))})`);
    window.__BCH_CA = []; await di(url, '#bch'); dat('#bch-fl', luong([caH(dmyD)])); await wait(() => lc('thua_hrm'), 60);
    ok(/Kiểm tra: HRM có công/.test(txt(lc('thua_hrm'))) && /web không ghi đi làm/.test(txt(lc('thua_hrm'))) && $('#bch-khoa'), `18n. HRM có công, web không ghi đi làm: báo kiểm tra, khoá (${txt(lc('thua_hrm'))})`);
    // ---------- Bảng chấm công (không bắt buộc — anh Tiến chọn 09/12): tách "HRM đã xếp ca, quên chấm công" khỏi "HRM chưa xếp ca"
    const dauCc = ['Ngày', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Trạng thái', 'Giờ check-in', 'Giờ check-out', 'Số giờ làm việc'];
    const ccH = (ngay, caTen, quen) => [ngay, 'Hrm H', maH, 'Bán thời gian', csHrm, 'Bộ phận Phục vụ', caTen, 'Ca thường', caTen === 'Ca Sáng' ? '06:45-12:30' : '17:30-23:00', quen ? 'Quên chấm công' : 'Đã chấm công', quen ? '-' : '06:50', quen ? '-' : '12:31', quen ? '-' : '05:41:00'];
    const chamCong = (...dong) => tep('Bang-cham-cong.xlsx', { 'Bảng Chấm Công': [['STT', 'Mã nhân viên']], 'Danh sách theo lịch làm việc': [dauCc, ...dong] });
    window.__BCH_CA = [caWeb()]; await di(url, '#bch'); dat('#bch-fl', luong([])); await wait(() => lc('thieu_hrm'), 60);
    const kTruoc = lc('thieu_hrm')?.dataset.k;
    ok($('#bch-sc #bch-fc')?.multiple && /chọn thêm file Bảng chấm công/.test(txt($('#bch-sc-goi'))) && /Thêm công trên HRM/.test(txt(lc('thieu_hrm'))), '18p. Bước 1 có ô chọn Bảng chấm công (không bắt buộc, nhiều file); chưa chọn thì báo như cũ kèm dòng gợi ý');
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
    ok(window.__B2_DONG === true && /làm sau cùng/.test(txt($('#bch-b2 > summary'))) && $('#bch-b2 #bch-ds') && $('#bch-b2 #bch-x') && !$('#bch-b2 #bch-sc'), '18x0. Bước 2 (phiếu cộng / trừ tiền) mặc định gập lại, nằm sau phần chấm công');
    dat('#bch-fl', luong([[dmyD, 'T2', 'Hrm H', maH, 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '07:50', '12:31', 5]])); await wait(() => lc('gio_it'), 60);
    { const d = lc('gio_it'), w = d?.querySelector('.bch-w'), h = d?.querySelector('.bch-h'), le = d?.querySelector('.bch-le');
      ok(d && /Web/.test(txt(w)) && new RegExp(`${cs} · Sáng`).test(txt(w)) && /06:45–12:30/.test(txt(w)) && /HRM/.test(txt(h)) && /Ca Sáng/.test(txt(h)) && /vào 07:50 – ra 12:31/.test(txt(h)) && /HRM ít giờ hơn/.test(txt(le)) && /vào muộn hơn 1 giờ 5 phút/.test(txt(le)),
        `18x. mỗi ca đặt hai bên cạnh nhau: cột Web, cột HRM, cột lệch; giờ vào chênh 65 phút thì báo "HRM ít giờ hơn" (${txt(d)})`);
      ok($('#bch-sc-het') && !$('#bch-khoa') && /1 ca HRM ít giờ hơn web từ 1 tiếng/.test(txt($('#bch-sc-gio'))) && nutTai().every((b) => !b.disabled), `18y. lệch giờ không khoá file phiếu, có dòng đếm riêng (${txt($('#bch-sc-gio'))})`); tran('18y');
      d.querySelector('input').click(); await wait(() => !$('#bch-sc-gio'), 40);
      ok(!$('#bch-sc-gio') && lc('gio_it').dataset.xong === '1' && (window.__BCH_XONG[month] || []).some((k) => k.startsWith('lc:')), '18z. tích "đã xem" dòng lệch giờ: lưu máy chủ, hết đếm'); window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((k) => !k.startsWith('lc:')); }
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
      ng(929611).querySelector('input').click(); await wait(() => ng(929611).dataset.xong === '1', 40);
      ok((window.__BCH_XONG[month] || []).includes('ngx:929611') && ng(929611).dataset.xong === '1' && nutTai().every((b) => !b.disabled), '18g3b. tích "đã xem" dòng nghỉ: lưu máy chủ, không đụng khoá file phiếu');
      $('#bch-sc-chua').click(); await sleep(200); ok(an(ng(929611)) && !an(ng(929613)), '18g3c. "Chỉ hiện chưa xử lý" ẩn dòng nghỉ đã xem'); $('#bch-sc-chua').click(); await sleep(200);
      window.__BCH_XONG[month] = (window.__BCH_XONG[month] || []).filter((k) => !k.startsWith('ngx:'));
      dat('#bch-fl', luong([caH(dmyD)], [phTru(100000)])); await wait(() => /Đã có phiếu trừ/.test(txt(ng(929611))), 60);
      ok(/Đã có phiếu trừ 100\.000đ/.test(txt(ng(929611)?.querySelector('.bch-h'))) && /khớp/.test(txt(ng(929611)?.querySelector('.bch-le'))) && /2 khoản HRM chưa có phiếu/.test(txt($('#bch-ng-so'))), `18g4. HRM đã có phiếu trừ đúng tiền: báo khớp, còn thiếu 2 (${txt($('#bch-ng-so'))})`);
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
        ok(!an(x2(929611)) && an(ng(929611)) && an(khung(ng(929613))), '18h2b. lọc "Được x2": chỉ còn dòng x2'); s.value = ''; s.dispatchEvent(new Event('change')); await sleep(200); }
      dat('#bch-fl', luong([], [[maH, 'Hrm H', 'Phiếu cộng tiền', 'x2', 'Tiền', csHrm, dmyD, 100000, '']])); await wait(() => /Đã có phiếu cộng/.test(txt(x2(929611))), 60);
      ok(/Đã có phiếu cộng 100\.000đ/.test(txt(x2(929611)?.querySelector('.bch-h'))) && /Không có công ca này/.test(txt(x2(929611)?.querySelector('.bch-h'))) && /HRM chưa có công/.test(txt(x2(929611)?.querySelector('.bch-le'))) && /1 ca HRM chưa có công/.test(txt($('#bch-ng-so'))),
        `18h3. HRM đã có phiếu cộng nhưng chưa có công ca đó: báo "HRM chưa có công" (${txt($('#bch-ng-so'))})`); }
    window.__BCH_CA = [caWeb()]; await di(url, '#bch'); dat('#bch-fl', luong([])); await wait(() => lc('thieu_hrm'), 60);
    // quên bấm giờ ra = HRM tính 0 giờ (anh Tiến 09/12): ca thiếu giờ ra của người web không có cũng phải hiện rõ từng ca
    window.__BCH_CA = [caWeb()]; await di(url, '#bch');
    dat('#bch-fl', luong([caH(dmyD), [dmyD, 'T2', 'Hrm Z', 'ZZ9', 'Bán thời gian', 20000, 'Chính thức', 20000, csHrm, 'Bộ phận Phục vụ', 'Ca tối', 'Ca thường', '17:30 - 23:00', '17:40', '', 0]])); await wait('#bch-sc-het', 60);
    ok($('#bch-sc-het') && !$('#bch-khoa') && !an($('#bch-sc-ra')) && /1 ca trên HRM có giờ vào nhưng chưa có giờ ra/.test(txt($('#bch-sc-ra'))) && /ZZ9 – Hrm Z/.test(txt($('#bch-sc-ra .bch-th[data-ra="ZZ9"]'))) && /vào 17:40/.test(txt($('#bch-sc-ra'))),
      `18w. mã chỉ có trên HRM mà thiếu giờ ra: hiện rõ từng ca ngay dưới danh sách (không khoá vì web không so được) (${txt($('#bch-sc-ra'))})`); tran('18w');
    // ---------- ca khớp → làm file phiếu
    window.__BCH_CA = [caWeb()]; await di(url, '#bch');
    $('#bch-x > summary').click(); await sleep(200);
    dat('#bch-fm', tep('Mau.xlsx', { 'Phiếu cộng tiền': [['Mã NV', 'Email NV', 'Họ tên NV'], [maH, 'h@thu.vn', 'Mẫu H']] })); await sleep(500);
    dat('#bch-fl', luong([caH(dmyD)])); await wait(() => $('#bch-fs') && $('#bch-sc-het'), 60);
    ok($('#bch-sc-het') && /khớp 1/.test(txt($('#bch-sc-so'))) && !$('#bch-sc-ds .bch-i:not(.bch-ngr):not(.bch-x2r)') && !$('#bch-khoa') && nutTai().every((b) => !b.disabled), `18o. ca hai bên khớp (mã HRM có số 0 đầu): báo đã khớp, không khoá (${txt($('#bch-sc-so'))})`);
    ok(/1 phiếu · 100\.000đ/.test(txt(fo('cong', cs))) && /1 phiếu · 12\.500đ/.test(txt(fo('cong', 'LL'))) && /1 phiếu · 12\.500đ/.test(txt(fo('cong', 'ĐK'))), `19. file cộng: x2 5 giờ × 20.000 = 100.000đ ở ${cs}; thông ca 12.500đ ở LL và ĐK (${txt(fo('cong', cs))})`);
    ok(/1 phiếu · 100\.000đ/.test(txt(fo('tru', cs))), `20. file trừ ${cs}: người nghỉ trừ đúng bằng tiền x2 của người thay (${txt(fo('tru', cs))})`);
    ok(/1 phiếu anh đã tích/.test(txt($('#bch-bo'))), `21. phiếu đã tích "đã làm" không đưa vào file (${txt($('#bch-bo'))})`);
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
    row('tru:929611').querySelector('input').click(); await wait(() => /2 phiếu anh đã tích/.test(txt($('#bch-bo'))), 40);
    ok(/2 phiếu anh đã tích/.test(txt($('#bch-bo'))) && !fo('tru', cs), `26. tích thêm "đã làm": danh sách file cập nhật ngay (${txt($('#bch-bo'))})`);
    HTMLAnchorElement.prototype.click = goc; tran('26');
    // ---------- tệp 299: khoản cộng / trừ NHẬP TAY (anh Tiến 09/12: "thêm 1 khoản … nhanh vào trang này, ví dụ tiền mở cửa sớm")
    window.__BCH_KHOAN = []; window.__BCH_KHOAN_ID = 900; await di(url, '#bch');
    const ktF = () => $('#bch-kt-f'), ktI = () => $$('#bch-kt .bch-kt-i'), gui = () => ktF().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    ok($('#bch-kt') && $('#bch-kt-them') && ktI().length === 0 && /\(0\)/.test(txt($('#bch-kt-so'))), '27. có khối "Khoản cộng / trừ nhập tay" với nút Thêm khoản, chưa có khoản nào');
    $('#bch-kt-them').click(); await wait(ktF, 30); gui(); await sleep(150);
    ok(ktF() && /Chọn nhân viên/.test(txt(ktF().querySelector('[data-err]'))) && ktF().ngay.value.startsWith(month), `28. bấm Thêm khoản: mở hộp nhập, ngày nằm trong tháng; bỏ trống thì nhắc (${txt(ktF()?.querySelector('[data-err]'))})`); tran('28');
    { const f = ktF(); f.emp.value = String(H.id); f.cs.value = 'LHP'; f.tien.value = '30000'; f.tien.dispatchEvent(new Event('input', { bubbles: true })); const gon = f.tien.value; f.ly_do.value = 'Mở cửa sớm'; gui();
      await wait(() => ktI().length === 1 && !ktF(), 60); const i = ktI()[0];
      ok(gon === '30.000' && i && /Cộng/.test(txt(i)) && /30\.000đ/.test(txt(i)) && /Mở cửa sớm/.test(txt(i)) && /LHP/.test(txt(i)) && txt(i).includes(H.code) && /\(1\)/.test(txt($('#bch-kt-so'))),
        `29. nhập khoản cộng 30.000đ "Mở cửa sớm" cho LHP: lưu xong hiện ngay trong khối, số tiền tự chấm phân cách (${gon} · ${txt(i)})`);
      ok(row('kt:901') && /Cộng nhập tay/.test(txt(row('kt:901'))) && /Mở cửa sớm/.test(txt(row('kt:901'))) && /1 khoản nhập tay/.test(txt($('#bch-loai'))), `30. khoản nhập tay tự vào danh sách phiếu ở Bước 2 (${txt(row('kt:901'))})`); tran('30'); }
    dat('#bch-fl', luong([caH(dmyD)])); await wait(() => $('#bch-xkq #bch-fs') || $('#bch-xkq #bch-het') || $('#bch-khoa'), 80);
    ok(window.__BCH_KHOAN.length === 1 && window.__BCH_KHOAN[0].e === H.id && window.__BCH_KHOAN[0].cong === true && window.__BCH_KHOAN[0].tien === 30000, `31. máy chủ nhận đúng người, cộng, số tiền (${JSON.stringify(window.__BCH_KHOAN[0])})`);
    { await wait(() => $('#bch-sc-ds .bch-i[data-k="kt:901"]'), 60); const kr = $('#bch-sc-ds .bch-i[data-k="kt:901"]'), kh = kr?.closest('.bch-p');
      ok(kr && kr.dataset.kieu === 'khoan' && kh?.dataset.emp === String(H.id) && /Cộng 30\.000đ/.test(txt(kr)) && /Mở cửa sớm/.test(txt(kr)) && /Chưa có phiếu cộng/.test(txt(kr)) && /khoản/.test(txt(kh.querySelector('[data-dem]'))),
        `31b. khoản nhập tay hiện ngay trong khung của người đó ở bảng đối soát (anh Tiến 09/12), cột HRM báo chưa có phiếu (${txt(kr)})`); tran('31b');
      kr.querySelector('input').click(); await wait(() => $('#bch-ds .bch-i[data-k="kt:901"]')?.dataset.xong === '1', 40);
      ok($('#bch-ds .bch-i[data-k="kt:901"]')?.dataset.xong === '1' && $('#bch-ds .bch-i[data-k="kt:901"]').querySelector('input').checked && kr.dataset.xong === '1', '31c. tích "đã làm" khoản trong khung người: dòng phiếu ở Bước 2 tích theo');
      $('#bch-ds .bch-i[data-k="kt:901"]').querySelector('input').click(); await wait(() => $('#bch-sc-ds .bch-i[data-k="kt:901"]')?.dataset.xong === '0', 40);
      ok($('#bch-sc-ds .bch-i[data-k="kt:901"]')?.dataset.xong === '0' && !$('#bch-sc-ds .bch-i[data-k="kt:901"] input').checked, '31d. bỏ tích ở Bước 2: dòng trong khung người bỏ theo');
      const nut = kh.querySelector('[data-kt-nv]'); nut?.click(); await wait(ktF, 30);
      ok(nut && ktF() && ktF().emp.value === String(H.id), '31e. nút "+ Khoản" ở đầu khung một người: mở hộp nhập đã chọn sẵn người đó'); ktF()?.querySelector('[data-x]').click(); await sleep(100); }
    ktI()[0].querySelector('[data-kt-sua]').click(); await wait(ktF, 30);
    { const f = ktF(), san = f.emp.value === String(H.id) && f.cs.value === 'LHP' && f.tien.value === '30.000' && f.ly_do.value === 'Mở cửa sớm' && f.cong.value === '1';
      f.querySelector('input[name=cong][value="0"]').checked = true; f.tien.value = '50000'; f.ly_do.value = 'Làm vỡ cốc'; gui(); await wait(() => !ktF() && /Trừ/.test(txt(ktI()[0])), 60);
      ok(san && ktI().length === 1 && /Trừ/.test(txt(ktI()[0])) && /50\.000đ/.test(txt(ktI()[0])) && /Làm vỡ cốc/.test(txt(ktI()[0])) && /Trừ nhập tay/.test(txt($('#bch-ds .bch-i[data-k="kt:901"]'))), `32. Sửa: hộp nhập điền sẵn khoản cũ; đổi sang trừ 50.000đ thì khối và Bước 2 đổi theo (${txt(ktI()[0])})`); }
    window.__BCH_KHOAN_LOI = 'Máy chủ bận'; $('#bch-kt-them').click(); await wait(ktF, 30);
    { const f = ktF(); f.emp.value = String(H.id); f.cs.value = 'ĐK'; f.tien.value = '1000'; f.ly_do.value = 'x'; gui(); await sleep(300);
      ok(ktF() && /Máy chủ bận/.test(txt(ktF().querySelector('[data-err]'))) && ktI().length === 1, '33. máy chủ lỗi: báo ngay trong hộp nhập, không mất chữ đã gõ'); ktF().querySelector('[data-x]').click(); await sleep(100); window.__BCH_KHOAN_LOI = ''; }
    ktI()[0].querySelector('[data-kt-xoa]').click(); await wait(() => ktI().length === 0, 60);
    ok(ktI().length === 0 && !row('kt:901') && window.__BCH_KHOAN.length === 0 && /\(0\)/.test(txt($('#bch-kt-so'))), '34. Xoá: hỏi lại rồi xoá, mất khỏi khối và khỏi Bước 2');
    window.__BCH_KHOAN_CU = true; await di(url, '#bch');
    ok($('#bch') && !$('#bch-kt') && $('#bch-fl'), '35. máy chủ chưa có tệp 299: ẩn khối nhập tay, phần còn lại của trang vẫn chạy'); window.__BCH_KHOAN_CU = false; tran('35');
  } catch (e) { r.push('LỖI ngoại lệ: ' + e.message); }
  out.push({ route: 'bch296 ' + role, title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt · ` + r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
