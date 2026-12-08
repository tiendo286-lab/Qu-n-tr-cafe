// Bài thử 01/12 (tệp 237): khoá / mở khoá lương ở Bảng công, dòng không còn khớp, giờ x2 điền sẵn của FULL TIME, đổi cơ sở lưu một lần, câu báo xoá nhân viên.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_l237  (role=qlt, ql)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  window.__ERR = window.__ERR || []; window.__QT = true; window.__KT_XONG = true; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js'); const role = new URLSearchParams(location.search).get('role');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), thang = day.slice(0, 7), B = DATA.branches.slice(0, 3), E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 20); let id = 99000, sid = 990000;
    DATA.shift_reports = DATA.shift_reports.filter((x) => !x.work_date.startsWith(thang)); DATA.shift_covers = []; DATA.cover_reviews = {};
    const mk = (b, shift, staff, st = 'chua') => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: day, shift, status: 'hoan_thanh', recon_status: st, created_by: 1, updated_at: day });
      staff.forEach(([i, source, w, a, z]) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: E[i].id, source, worked: w, time_in: a || null, time_out: z || null, absent_reason: w ? null : 'nghỉ', cash_paid: null })); return n; };
    const LOG = (n) => window.__LOG.filter((x) => x[1] === n), eff = async (rid, i) => ((await rpc('app_ca_recon', { p_id: rid }).catch(() => null))?.data?.staff || DATA.shift_report_staff.filter((x) => x.report_id === rid)).find((x) => Number(x.employee_id) === E[i].id);
    if (role === 'ql') { location.hash = `#/quan-ly/bao-cao?tab=bang-cong&thang=${thang}&the=tong`; await sleep(2500); ok(!$('#bc-mo-khoa') && !$('#bc-khoa-lai'), 'q1. quản lý cơ sở không có nút mở khoá');
      let n = 0; for (const [f, a] of [['app_luong_mo', { p_month: thang, p_reason: 'x' }], ['app_luong_khoa', { p_month: thang }]]) try { await rpc(f, a); } catch (_) { n++; } ok(n === 2, 'q2. máy chủ chặn'); return; }
    // ca Sáng: 0 đã duyệt bỏ ca nhưng nay có làm · 1 làm thay đã duyệt x2 nhưng nay không còn trong ca · 2 vẫn nghỉ
    const s0 = mk(0, 'Sáng', [[0, 'lich', 1, '06:45', '12:30'], [2, 'lich', 0]]);
    DATA.shift_covers.push({ id: 97001, report_id: s0, absent_id: E[0].id, helper_id: E[1].id, helper_name: null, reason: 'bo_ca', hours: 5.75, x2: true, fine: 200000, deduct_hours: 0 }, { id: 97002, report_id: s0, absent_id: E[2].id, helper_id: null, helper_name: null, reason: 'nho_ql', hours: 0, x2: false, fine: 0, deduct_hours: 5.75 }); DATA.cover_reviews[s0] = { set_at: day, ok_at: day };
    const bang = async () => { location.hash = '#/__tam'; await sleep(300); location.hash = `#/quan-ly/bao-cao?tab=bang-cong&thang=${thang}&the=tong`; if (role === 'qlt') { await sleep(1500); if (!$('#bc-m')) { const { renderBangCong } = await import('../js/bang_cong.js'), { str } = await import('../js/ui.js'); $('#root').innerHTML = str((await renderBangCong({ thang, the: 'tong' }, '')).html); } } await wait('#bc-m', 200); await sleep(500); };
    await bang();
    ok(!$('#bc-mo') && !$('#bc-khoa'), '1. tháng còn hạn: không có dòng khoá');
    { const t = $('tr[data-id="97001"] [data-lech]'); ok(t && /không tính nghỉ/.test(txt(t)) && /không tính làm thay/.test(txt(t)) && !$('tr[data-id="97002"] [data-lech]'), `2. dòng không còn khớp ghi rõ, dòng còn khớp không ghi (${txt(t)})`); }
    { const t = $$('tbody tr').find((x) => txt(x).startsWith(`${E[0].code} – `) && !x.dataset.id); ok(t && !/Bỏ ca|bỏ ca|200\.000/.test(txt(t)), `3. ghi chú của người nay đi làm không còn phạt (${txt(t)})`); }
    tran('4');
    { const thu = mk(1, 'Sáng', [[9, 'lich', 1, '06:45', '12:30'], [10, 'lich', 1, '06:45', '12:30']]), th2 = mk(2, 'Sáng', [[9, 'ho_tro', 1, '06:45', '12:30']]), o = DATA.shift_report_staff.filter((x) => [thu, th2].includes(x.report_id) && x.employee_id === E[9].id); o[0].cash_paid = 90000; o[1].cash_paid = 30000; await bang();
      const n = $(`[data-thu="${E[9].id}"]`); ok(n && /Cần thu lại 120\.000đ/.test(txt(n)) && !n.open && !$(`[data-thu="${E[10].id}"]`), `4b. nhãn đỏ Cần thu lại, chỉ người có ô (${txt(n)})`);
      n?.querySelector('summary').click(); await sleep(200); const A = n ? $$('a', n) : []; ok(n?.open && A.length === 2 && A.every((x) => x.getBoundingClientRect().height > 0) && A[0].getAttribute('href') === `#/ca/doi-soat?id=${thu}` && /ca Sáng/.test(txt(A[0])) && /90\.000đ/.test(txt(n)) && /30\.000đ/.test(txt(n)), '4c. bấm ra từng ca, có liên kết tới ca'); tran('4d');
      o[0].cash_paid = null; await bang(); ok(/Cần thu lại 30\.000đ/.test(txt($(`[data-thu="${E[9].id}"]`))), '4e. xoá ô một ca: chỉ còn ca kia'); o[1].cash_paid = null; await bang(); ok(!$('[data-thu]'), '4f. xoá hết ô: nhãn tự hết');
      DATA.shift_reports = DATA.shift_reports.filter((x) => ![thu, th2].includes(x.id)); }
    (window.__LUONG ||= {})[thang] = { qua_han: true, mo: false }; await bang();
    ok(/đã khoá/.test(txt($('#bc-khoa'))) && !!$('#bc-mo-khoa') === (role === 'chu'), '5. tháng quá hạn: ghi đã khoá, nút Mở khoá lương chỉ Chủ có'); tran('6');
    if (role === 'chu') {
      $('#bc-mo-khoa').click(); await wait('#bc-mo-f', 40); $('#bc-mo-f [type=submit]').click(); await sleep(300); ok(/lý do/.test(txt($('#bc-mo-f [data-err]'))) && !LOG('app_luong_mo').length, '7. không ghi lý do: không mở'); tran('8');
      $('#bc-mo-f [name=why]').value = 'sửa giờ một người'; $('#bc-mo-f [type=submit]').click(); await wait('#bc-mo', 100); await sleep(300);
      ok(LOG('app_luong_mo')[0]?.[2]?.p_reason === 'sửa giờ một người' && /đang MỞ KHOÁ/.test(txt($('#bc-mo'))) && /sửa giờ một người/.test(txt($('#bc-mo'))) && $('#bc-mo').classList.contains('error') && !$('dialog[open]'), `9. mở xong: dòng đỏ kèm lý do (${txt($('#bc-mo'))})`); tran('10');
      $('#bc-khoa-lai').click(); await wait('#bc-khoa', 100); ok(LOG('app_luong_khoa').length === 1 && !$('#bc-mo'), '11. Khoá lại: hết dòng đỏ');
    } else { window.__LUONG[thang] = { qua_han: true, mo: true, ly_do: 'abc', boi: 'Chủ', luc: day + ' 09:00:00' }; await bang(); ok(/MỞ KHOÁ/.test(txt($('#bc-mo'))) && !$('#bc-khoa-lai'), '7. Quản lý tổng thấy dòng đỏ, không có nút Khoá lại'); tran('8'); }
    // khung Sửa
    const c0 = mk(0, 'Chiều', [[3, 'lich', 0], [4, 'ho_tro', 1, '15:00', '23:00'], [5, 'lich', 1, '12:30', '17:30']], 'hoan_thanh'), t0 = mk(0, 'Tối', [[4, 'ho_tro', 1, '15:00', '23:00'], [3, 'lich', 0]]), c1 = mk(1, 'Chiều', [[6, 'lich', 1, '12:30', '17:30']], 'hoan_thanh'); void t0;
    const P = '#db-x2', K = () => $(`${P} .dbs`), row = (b, i) => $(`${P} .x2p-col[data-col="${B[b].id}"] .x2p-pp[data-emp="${E[i].id}"]`);
    const buoi = async (sh) => { location.hash = '#/__tam'; await sleep(300); location.hash = `#/quan-ly/duyet-buoi?ca=${encodeURIComponent(`${day}|${sh}`)}`; await wait(`${P} .x2p-board`, 250); await sleep(900); };
    const sua = async (b, i) => { row(b, i).querySelector('[data-st]').click(); await wait(K, 60); await sleep(300); };
    const dien = async (k, v) => { const x = $(`[data-k="${k}"]`, K()); x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); }, bam = async (s, ms = 300) => { $(s, K()).click(); await sleep(ms); };
    for (const [sh, g] of [['Chiều', 2.5], ['Tối', 5.5]]) { await buoi(sh); await sua(0, 3); await dien('hv', E[4].id); ok(Number($('[data-k="hg"]', K())?.value) === g, `12. FULL TIME ca ${sh}: điền sẵn ${g} giờ (${$('[data-k="hg"]', K())?.value})`); await bam('[data-dong]'); }
    await buoi('Chiều'); await sua(0, 5); await bam('[data-w="2"]'); await bam(`[data-toi="${B[1].id}"]`, 500); if ($('[data-o="lam"]', K())) await bam('[data-o="lam"]'); await dien('why', 'sang quán kia');
    window.__CHAN237 = 'Chưa lưu: sửa như vậy thì giờ sai.'; const n0 = LOG('app_cv_doi_lam').length; await bam('[data-luu=""]', 1500);
    ok(LOG('app_cv_doi_lam').length === n0 + 1 && /giờ sai/.test(txt($('.dbs-e:not([hidden])', K()))) && (await eff(c0, 5))?.worked && !(await eff(c1, 5)), '13. máy chủ từ chối: khung báo lỗi, không quán nào đổi'); tran('14');
    window.__CHAN237 = null; await bam('[data-luu=""]', 2500); const q = LOG('app_cv_doi_lam').at(-1)?.[2];
    ok(!K() && q?.p_ca?.length === 2 && q.p_di?.[0]?.employee_id === E[5].id && !(await eff(c0, 5))?.worked && (await eff(c1, 5))?.worked && !LOG('app_ca_recon_direct').length, '15. Vẫn đi làm, hai ca đã Hoàn thành: một lần gọi, xong cả hai quán');
    // Tổng quan theo người: dòng không còn khớp không đếm
    location.hash = '#/__tam'; await sleep(300); location.hash = `#/quan-ly/duyet-buoi?xem=tong&kieu=nguoi`; await wait('#dbt-nguoi', 200); await sleep(500);
    ok(!$(`#dbt-nguoi tr[data-emp="${E[0].id}"]`) && !$(`#dbt-nguoi tr[data-emp="${E[1].id}"]`) && $(`#dbt-nguoi tr[data-emp="${E[2].id}"]`), '16. Tổng quan theo người: bỏ dòng không còn khớp'); tran('17');
  } catch (e) { r.push(`LỖI ${e.stack || e}`); } finally { out.push({ route: 'lương phần 1 (237)', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] }); }
};
