// Bài thử 09/12 (tệp 296): Bảng công › thẻ ① "Việc cần làm trên HRM" — phiếu x2 / trừ / phạt / thông ca, tích đã làm, lọc, thẻ Tổng tháng, máy chủ cũ.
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
    window.__BCH_TC = [{ employee_id: H.id, date: rep.work_date, ca: [{ report_id: rep.id, shift: 'Sáng', branch: 'LL', in: '06:45', out: '12:30' }, { report_id: rep.id + 1, shift: 'Tối', branch: 'ĐK', in: '18:00', out: '22:30' }] }];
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
    const tcK = `tc:${H.id}:${String(rep.work_date).replace(/-/g, '')}`;
    ok(/Phụ cấp thông ca/.test(txt(row(tcK))) && /LL ca Sáng 06:45–12:30/.test(txt(row(tcK))) && /ĐK ca Tối/.test(txt(row(tcK))), '6. phụ cấp thông ca khác chi nhánh: hai cơ sở, giờ');
    const tong = () => txt($('#bch-dem'));
    const t0 = tong(), n0 = Number(t0.split('/')[1]?.split(' ')[0]);
    ok(/^0\/\d+ đã làm$/.test(t0) && n0 >= 5, `7. đếm việc: ${t0}`);
    tran('7');
    // tích đã làm
    row('tru:929612').querySelector('input').click(); await sleep(400);
    ok((window.__BCH_XONG[month] || []).includes('tru:929612') && tong() === `1/${n0} đã làm` && row('tru:929612').dataset.xong === '1', `8. tích "đã làm": lưu máy chủ, đếm 1/${n0} (${tong()})`);
    await di(url, '#bch'); ok(row('tru:929612')?.querySelector('input').checked && tong() === `1/${n0} đã làm`, '9. mở lại trang: dấu tích còn');
    $('#bch-chua').click(); await sleep(200);
    ok(row('tru:929612').hidden && !row('tru:929611').hidden, '10. "Chỉ hiện chưa làm" ẩn dòng đã làm'); $('#bch-chua').click(); await sleep(200);
    const s = $('#bch-cs'); s.value = 'ĐK'; s.dispatchEvent(new Event('change')); await sleep(200);
    ok(!row(tcK).hidden && row('x2:929611').hidden, '11. lọc cơ sở ĐK: còn dòng thông ca có ĐK, ẩn dòng LHP'); s.value = ''; s.dispatchEvent(new Event('change')); await sleep(200);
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
  } catch (e) { r.push('LỖI ngoại lệ: ' + e.message); }
  out.push({ route: 'bch296 ' + role, title: r.join(' || '), len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
