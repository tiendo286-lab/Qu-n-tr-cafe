// Bài thử 02/12 (tệp 258): ô sửa / bỏ phạt 200.000đ ở khung xử lý khiếu nại (Bảng công) · khung "Khiếu nại của dòng đã đổi" · Công của tôi thấy khiếu nại đã chuyển.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_kn258 (role=qlt; role=ql: không thấy nút; role=nv: Công của tôi) và test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 150) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  window.__ERR = window.__ERR || []; window.confirm = () => true;
  const di = async (h, w) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; const x = await wait(w); await sleep(400); return x; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(800);
    const { DATA: T } = await import('../test/data.js'); const { rpc } = await import('../js/sb.js'); const role = new URLSearchParams(location.search).get('role');
    const me = await rpc('app_me');
    // ca đã chốt có một người trong lịch không đi làm (người nghỉ thật — như máy chủ: dòng nghỉ chỉ tính khi người đó nghỉ ở ca)
    const nghi = (x) => (T.__eff(x.id).staff || []).find((z) => !z.worked && z.employee_id !== me.employee_id);
    let rep = T.shift_reports.filter((x) => x.status === 'hoan_thanh' && nghi(x)).sort((a, b) => String(b.work_date).localeCompare(a.work_date))[0];
    if (!rep) {   // dữ liệu thử không có ai nghỉ: thêm một người trong lịch không đi làm vào ca đã chốt gần nhất
      rep = T.shift_reports.filter((x) => x.status === 'hoan_thanh').sort((a, b) => String(b.work_date).localeCompare(a.work_date))[0];
      const e = T.employees.find((z) => z.status === 'Đang làm' && z.id !== me.employee_id && !T.shift_report_staff.some((y) => y.report_id === rep.id && y.employee_id === z.id));
      T.shift_report_staff.push({ id: 925899, report_id: rep.id, employee_id: e.id, source: 'lich', worked: 0, time_in: null, time_out: null, absent_reason: 'Nghỉ' });
    }
    const month = String(rep.work_date).slice(0, 7);
    const ab = T.employees.find((e) => e.id === nghi(rep).employee_id);
    T.shift_covers = T.shift_covers || []; T.cover_reviews = T.cover_reviews || {};
    const id = 925801; T.shift_covers.push({ id, report_id: rep.id, absent_id: ab.id, reason: 'bo_ca', helper_id: null, helper_name: null, hours: 0, x2: false, deduct_hours: 0, fine: 200000,
      complaint_absent: 'KN thử 258: em có báo trước', complaint_absent_at: '2026-12-01 09:00:00', resolved_at: null });
    T.cover_reviews[rep.id] = { set_at: '2026-12-01 08:00:00', ok_at: '2026-12-01 08:00:00' };
    window.__KG258 = [{ id: 7, date: rep.work_date, shift: rep.shift, branch: 'LHP', who: `${ab.code} – ${ab.name}`, vai: 'nghi', text: 'KN thử 258 giữ lại', why: 'Đổi thành chuyển quán', resolved_at: null }];
    window.__KNK258 = [{ date: rep.work_date, shift: rep.shift, branch: 'LHP', text: 'KN thử 258 giữ lại', why: 'Đổi thành chuyển quán', state: 'cho', note: null }];
    if (role === 'nv') {
      await di('#/cua-toi/cong?thang=' + month, '.cg-k');
      ok(/Khiếu nại của bạn ở dòng đã được đổi/.test(txt($('#root'))) && $('#cg-kn-khac') && /KN thử 258 giữ lại/.test(txt($('#cg-kn-khac'))) && /Chờ quản lý tổng/.test(txt($('#cg-kn-khac'))), '1. Công của tôi: thấy khiếu nại của dòng đã đổi, đang chờ');
      tran('1');
      out.push({ route: 'kn258 ' + role, title: r.join(' || '), len: 0, errs: [...window.__ERR] }); return;
    }
    await di(`#/quan-ly/bao-cao?tab=bang-cong&thang=${month}&the=tong`, '#bc-m, .alert');
    const row = () => $$('tr').find((tr) => tr.dataset.id === String(id));
    if (/không có quyền vào trang này/.test(txt($('#root')))) {   // giả lập: vai này chưa có quyền bao_cao
      r.push(`BỎ QUA vai ${role}: trang Bảng công không mở với vai giả lập (thiếu quyền bao_cao)`); out.push({ route: 'kn258 ' + role, title: r.join(' || '), len: 0, errs: [...window.__ERR] }); return; }
    if (role === 'ql') {
      ok(!row()?.querySelector('.bc-fix'), '1. Quản lý: không có nút xử lý khiếu nại');
      ok(!$('.bc-kg-xong'), '2. Quản lý: không có khung khiếu nại giữ lại / nút Đã xem');
      tran('2');
      out.push({ route: 'kn258 ' + role, title: r.join(' || '), len: 0, errs: [...window.__ERR] }); return;
    }
    ok(!!row(), '1. dòng Bỏ ca có khiếu nại hiện trong bảng Nghỉ & làm thay' + (row() ? '' : ' [' + location.hash + ' ' + txt($('#root')).slice(0, 300) + ']'));
    row()?.querySelector('.bc-fix')?.click(); await wait('dialog[open] form');
    let d = $('dialog[open]'); const cb = d?.querySelector('[name=fine]');
    ok(cb && cb.checked && /Phạt bỏ ca 200\.000đ/.test(txt(d)), '2. khung xử lý có ô phạt 200.000đ, đang tích');
    tran('2');
    cb.checked = false; d.querySelector('[name=note]').value = 'Bỏ phạt vì có báo trước'; d.querySelector('[type=submit]').click();
    await wait(() => !$('dialog[open]')); await sleep(600);
    const c = T.shift_covers.find((x) => x.id === id);
    ok(c.fine === 0 && c.resolved_at && (window.__FINE258 || []).some((x) => x.id === id && x.fine === 0), '3. bỏ tích → gửi p_fine = 0, dòng còn 0đ, đã xử lý');
    await wait(() => row()); row()?.querySelector('.bc-fix')?.click(); await wait('dialog[open] form'); d = $('dialog[open]');
    ok(d?.querySelector('[name=fine]') && !d.querySelector('[name=fine]').checked, '4. mở lại: ô phạt không tích');
    d.querySelector('[name=fine]').checked = true; d.querySelector('[type=submit]').click(); await wait(() => !$('dialog[open]')); await sleep(600);
    ok(T.shift_covers.find((x) => x.id === id).fine === 200000, '5. tích lại → phạt 200.000đ');
    // dòng không phải Bỏ ca: không có ô phạt
    T.shift_covers.find((x) => x.id === id).reason = 'nho_ql'; await di(`#/quan-ly/bao-cao?tab=bang-cong&thang=${month}&the=tong`, '#bc-m');
    row()?.querySelector('.bc-fix')?.click(); await wait('dialog[open] form'); d = $('dialog[open]');
    ok(d && !d.querySelector('[name=fine]'), '6. dòng Nhờ quản lý tìm: không có ô phạt'); d?.querySelector('[data-x]')?.click(); await sleep(300);
    // khung khiếu nại giữ lại
    ok($('#bc-kg') && /KN thử 258 giữ lại/.test(txt($('#bc-kg'))) && $('#bc-kg-nhac'), '7. khung "Khiếu nại của dòng đã đổi" + dòng nhắc');
    tran('7');
    $('.bc-kg-xong')?.click(); await wait('dialog[open] form'); d = $('dialog[open]');
    d.querySelector('[name=note]').value = 'Đã xem'; d.querySelector('[type=submit]').click(); await wait(() => !$('dialog[open]')); await sleep(800);
    ok(window.__KG258[0].resolved_at && !$('.bc-kg-xong') && /Đã xem/.test(txt($('#bc-kg'))) && !$('#bc-kg-nhac'), '8. bấm Đã xem: hết nút, hết nhắc');
    tran('8');
  } catch (e) { r.push('LỖI chạy: ' + e.message); }
  out.push({ route: 'kn258 ' + new URLSearchParams(location.search).get('role'), title: r.join(' || '), len: 0, errs: [...window.__ERR] });
};
