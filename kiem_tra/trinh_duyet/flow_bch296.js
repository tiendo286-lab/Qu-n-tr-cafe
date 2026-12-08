// Bài thử 09/12 (tệp 296): Bảng công › thẻ ① "Việc cần làm trên HRM" — phiếu x2 / trừ / phạt / thông ca, tích đã làm, lọc, thẻ Tổng tháng, máy chủ cũ,
// và khung "Xuất file nhập HRM" (đọc file Báo cáo lương + file mẫu của HRM, tải từng file / cả gói .zip).
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bch296 (role=qlt, role=ql) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w); await sleep(400); return x; };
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
    const url = `#/quan-ly/bao-cao?tab=bang-cong&thang=${month}`;
    await di(url, '#bch, #bc-m, .alert');
    if (/không có quyền vào trang này/.test(txt($('#root'))) || !$('#bc-m')) {
      r.push(`BỎ QUA vai ${role}: trang Bảng công không mở với vai giả lập (thiếu quyền bao_cao)`); out.push({ route: 'bch296 ' + role, title: r.join(' || '), len: 0, errs: [...window.__ERR] }); return; }
    const row = (k) => $(`#bch .bch-i[data-k="${k}"]`);
    ok($('.bc-the a.on')?.dataset.the === 'hrm' && $('#bch'), '1. mở Bảng công: thẻ "Việc cần làm trên HRM" mở trước');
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
    ok(row('tru:929612').hidden && !row('tru:929611').hidden, '10. "Chỉ hiện chưa làm" ẩn dòng đã làm'); $('#bch-chua').click(); await sleep(200);
    const s = $('#bch-cs'); s.value = 'ĐK'; s.dispatchEvent(new Event('change')); await sleep(200);
    ok(!row(tcK2).hidden && row(tcK).hidden && row('x2:929611').hidden, '11. lọc cơ sở ĐK: còn phiếu thông ca của ĐK, ẩn phiếu của LL và LHP'); s.value = ''; s.dispatchEvent(new Event('change')); await sleep(200);
    const q = $('#bch-q'); q.value = A.name; q.dispatchEvent(new Event('input')); await sleep(200);
    ok(!row('tru:929611').hidden && row('x2:929611').hidden, '12. tìm tên: chỉ còn người đó'); q.value = ''; q.dispatchEvent(new Event('input')); await sleep(200);
    // lỗi khi lưu: trả lại như cũ
    window.__BCH_LOI = 'Thử lỗi 296'; row('x2:929611').querySelector('input').click(); await sleep(1200);
    ok(!(window.__BCH_XONG[month] || []).includes('x2:929611') && /Thử lỗi 296/.test(txt(document.body)), '13. lưu lỗi: không tích, báo lỗi'); window.__BCH_LOI = null;
    // thẻ Tổng tháng: bảng cũ
    await wait('#bch'); $('.bc-the a[data-the="tong"]').click(); await wait(() => /Nhân viên dùng HRM/.test(txt($('#root')))); await sleep(300);
    ok(/Nhân viên dùng HRM/.test(txt($('#root'))) && /Nghỉ & làm thay trong tháng/.test(txt($('#root'))) && !$('#bch') && $('.bc-the a.on')?.dataset.the === 'tong', '14. thẻ Tổng tháng: bảng cũ, không còn danh sách HRM');
    tran('14');
    // máy chủ chưa có tệp 296
    window.__BCH_CU = true; await di(url, '#bch');
    ok($('#bch-cu') && row('x2:929611') && row('x2:929611').querySelector('input').disabled && !row(tcK), '15. máy chủ cũ: vẫn có phiếu x2 / trừ / phạt, báo chưa có thông ca, chưa tích được'); window.__BCH_CU = false;
    tran('15');
    // ---------- Xuất file nhập HRM
    await di(url, '#bch'); const { xlsx } = await import('../js/excel.js'); const XL = await xlsx();
    const tep = (ten, sheets) => { const wb = XL.utils.book_new(); for (const [n, rows] of Object.entries(sheets)) XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), n); return new File([XL.write(wb, { type: 'array', bookType: 'xlsx' })], ten); };
    const dat = (sel, ...files) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); const i = $(sel); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); };
    const bat = [], goc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { bat.push({ ten: this.download, href: this.href }); return undefined; } return goc.call(this); };
    const dmyD = `${day.slice(8)}/${day.slice(5, 7)}/${day.slice(0, 4)}`, cs = T.branches[0].code, maH = '00' + H.code;   // HRM ghi mã có số 0 đầu
    const dauCa = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh'];
    const luong = (ngay, them = []) => tep('Bao-cao-luong.xlsx', { 'Lương theo ca': [dauCa, [ngay, 'T2', 'Hrm H', maH, 'Bán thời gian', 20000, 'Chính thức', 20000, 'x'], [ngay, 'T2', 'Hrm A', A.code, 'Bán thời gian', 22000, 'Chính thức', 22000, 'x']],
      'Phiếu cộng tiền, trừ tiền': [['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Loại', 'Phạm vi', 'Ngày áp dụng', 'Giá trị', 'Ghi chú'], ...them] });
    $('#bch-x > summary').click(); await sleep(200);
    ok($('#bch-x').open && $('#bch-fl') && $('#bch-fm') && !$('#bch-fs'), '16. mở khung Xuất file nhập HRM: hai ô chọn file, chưa có gì để tải'); tran('16');
    dat('#bch-fl', tep('La.xlsx', { 'Trang lạ': [['a', 'b'], [1, 2]] })); await wait('#bch-xloi', 60);
    ok(/Báo cáo lương/.test(txt($('#bch-xloi'))) && !$('#bch-fs'), `17. chọn nhầm file khác: báo rõ, không làm file (${txt($('#bch-xloi'))})`);
    dat('#bch-fl', luong('05/01/2020')); await wait('#bch-lech', 60);
    ok(/tháng 01\/2020/.test(txt($('#bch-lech'))), `18. file lương của tháng khác: báo nhầm tháng (${txt($('#bch-lech'))})`);
    dat('#bch-fm', tep('Mau.xlsx', { 'Phiếu cộng tiền': [['Mã NV', 'Email NV', 'Họ tên NV'], [maH, 'h@thu.vn', 'Mẫu H']] })); await sleep(500);
    dat('#bch-fl', luong(dmyD)); await wait(() => $('#bch-fs') && !$('#bch-lech'), 60);
    const fo = (loai, c) => $(`#bch-fs .bch-f[data-loai="${loai}"][data-cs="${c}"]`);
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
    dat('#bch-fl', luong(dmyD, [[maH, 'Hrm H', 'Phiếu cộng tiền', 'Phiếu thưởng', 'Tiền', 'x', dmyD, 100000, '']])); await wait(() => /HRM đã có/.test(txt($('#bch-bo'))), 60);
    ok(/1 phiếu HRM đã có/.test(txt($('#bch-bo'))) && !fo('cong', cs), `25. xuất lại Báo cáo lương sau khi nhập: phiếu HRM đã có không làm trùng (${txt($('#bch-bo'))})`);
    row('tru:929611').querySelector('input').click(); await wait(() => /2 phiếu anh đã tích/.test(txt($('#bch-bo'))), 40);
    ok(/2 phiếu anh đã tích/.test(txt($('#bch-bo'))) && !fo('tru', cs), `26. tích thêm "đã làm": danh sách file cập nhật ngay (${txt($('#bch-bo'))})`);
    HTMLAnchorElement.prototype.click = goc; tran('26');
  } catch (e) { r.push('LỖI ngoại lệ: ' + e.message); }
  out.push({ route: 'bch296 ' + role, title: r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
