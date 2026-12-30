// Bài thử 30/12 (tệp 367): Quản lý tổng trả ngoài — nút ở mọi dòng "Người chưa có phiếu chi", khung ảnh chuyển khoản + số tiền từng ca, lưu / sửa / xoá, khung tổng, tháng khoá.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_tmq367  (role=qlt, ql)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  const xong = () => out.push({ route: 'quản lý trả ngoài', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
  window.__ERR = window.__ERR || []; window.__KT_XONG = true; const hoi = []; window.confirm = (t) => { hoi.push(t); return true; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    const role = new URLSearchParams(location.search).get('role');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), cong = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, qua = cong(day, -1);
    const B = DATA.branches.slice(0, 2), bc = (b) => B[b].display_code || B[b].code, dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`, E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 6); let id = 96000, sid = 960000;
    const nv = (i, name, o) => { const e = { id: 9600 + i, code: `Q${i}`, name, rank: 'Cấp 1', status: 'Ngừng làm', stopped_at: '2026-01-01 08:00:00', ...o }; DATA.employees.push(e); return e; };
    const NG = nv(1, 'Khang Vĩnh Thử', { is_outsider: true, rank: 'Người ngoài' }), HA = nv(2, 'Trần Lam Thử');
    DATA.shift_reports = DATA.shift_reports.filter((x) => x.work_date < cong(day, -20)); DATA.fin_entries = (DATA.fin_entries || []).filter((x) => x.entry_date < cong(day, -20)); DATA.shift_covers = DATA.shift_covers || []; DATA.cover_reviews = DATA.cover_reviews || {}; DATA.shift_report_moves = DATA.shift_report_moves || [];
    const S = ['06:45', '12:30'], T = ['17:30', '23:00'];
    const mk = (b, d, shift, staff) => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: d, shift, status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: day });
      staff.forEach(([e, source, a, z]) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: e.id, source, worked: 1, time_in: a, time_out: z, absent_reason: null, cash_paid: null })); return n; };
    const s0 = mk(0, day, 'Sáng', [[E[0], 'lich', ...S], [NG, 'ho_tro', ...S]]), t1 = mk(1, day, 'Tối', [[E[1], 'lich', ...T], [NG, 'ho_tro', ...T]]), q0 = mk(0, qua, 'Tối', [[E[2], 'lich', ...T], [HA, 'ho_tro', ...T]]);
    const thang = day.slice(0, 7), LOG = (n) => window.__LOG.filter((x) => x[1] === n), UP = () => window.__LOG.filter((x) => x[0] === 'upload'), RM = () => window.__LOG.filter((x) => x[0] === 'remove').flatMap((x) => x[1]);
    const P = '#db-x2', mo = async (q, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi' + q; await wait(sel, 250); await sleep(800); };
    const N = (n, e) => $(`.tm-r[data-n="${n}:${e.id}"]`, $('#tm-page')), Q = () => $(`${P} .dbs.tmq`), err = () => (Q() ? txt($('.dbs-e:not([hidden])', Q())) : `(khung đã đóng; ${txt($(`${P} #tm-msg`))})`), msg = () => txt($(`${P} #tm-msg`)), dg = () => $$('.dbs-h', Q()), chua = () => $$('#tm-chua .tm-r[data-n]');
    const go = async (sel, v, ev = 'input') => { const x = $(sel, Q()); x.value = String(v); x.dispatchEvent(new Event(ev, { bubbles: true })); await sleep(150); };
    const bam = async (sel, ms = 300) => { $(sel, Q()).click(); await sleep(ms); };
    const anh = async () => { const c = document.createElement('canvas'); c.width = 60; c.height = 90; const g = c.getContext('2d'); g.fillStyle = '#3a7'; g.fillRect(0, 0, 60, 90); const b = await new Promise((k) => c.toBlob(k, 'image/png'));
      const dt = new DataTransfer(); dt.items.add(new File([b], 'ck.png', { type: 'image/png' })); const i = $('[data-qfile]', Q()); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); await wait(() => Q() && $('img[data-qxem]', Q()), 60); await sleep(200); };
    const TT = (n, e) => (DATA.cv_tra_tien || []).filter((x) => x.report_id === n && x.employee_id === e.id);

    if (role === 'ql') {
      await mo('?xem=tien', '#root .card, #root h1'); ok(!$('#tm-page'), 'q1. quản lý cơ sở không vào được thẻ Trả tiền mặt');
      let n = 0; for (const [f, a] of [['app_tm_qlt_luu', { p_id: null, p_ngay: day, p_amount: 100000, p_anh: 'qlt/x.jpg', p_dong: [{ report_id: s0, employee_id: NG.id, amount: 100000 }], p_da_thay: [] }], ['app_tm_qlt_xoa', { p_id: 1, p_da_thay: [] }]]) try { await rpc(f, a); } catch (_) { n++; }
      ok(n === 2 && !(DATA.tm_qlt || []).length && !TT(s0, NG).length, 'q2. hai hàm Quản lý tổng trả ngoài đều bị chặn');
      xong(); return;
    }

    // ---- danh sách: nút ở mọi dòng, kể cả dòng không có phiếu chi
    await mo('?xem=tien', '#tm-page');
    ok(chua().length === 3 && chua().every((x) => $('[data-qlt]', x) && /Quản lý trả ngoài/.test(txt($('[data-qlt]', x)))), `1. nút "Quản lý trả ngoài" ở cả 3 dòng chưa có phiếu (${chua().length})`);
    ok(/Quản lý tổng trả ngoài \(ảnh chuyển khoản \+ số tiền\)/.test(txt($('#tm-page'))) && /chưa Chốt bảng công tháng/.test(txt($('#tm-page'))) && !$('#tmq-tong'), '2. câu giới thiệu có hai nơi trả; chưa có khung tổng'); tran('2b');
    // ---- mở khung, chặn khi thiếu
    $('[data-qlt]', N(s0, NG)).click(); await wait(() => Q(), 40); await sleep(200);
    ok(Q() && Q().previousElementSibling === N(s0, NG) && /Quản lý trả ngoài/.test(txt($('h4', Q()))) && /tiền riêng/.test(txt(Q())) && /Sổ thu chi của quán không đổi/.test(txt(Q())) && !$('[data-qxoa]', Q()) && dg().length === 1, `3. khung mở ngay dưới dòng, một ca, chưa có Xoá (${txt(Q()).slice(0, 120)})`);
    ok($('[data-qngay]', Q()).value === day && /Ảnh hoá đơn chuyển khoản \(bắt buộc\)/.test(txt(Q())), '4. ngày chuyển mặc định hôm nay, ảnh bắt buộc'); tran('4b');
    { const n0 = LOG('app_tm_qlt_luu').length; await bam('[data-qluu]'); ok(/Tải ảnh hoá đơn chuyển khoản/.test(err()) && LOG('app_tm_qlt_luu').length === n0, `5. chưa có ảnh → chặn, chưa gọi máy chủ (${err()})`); }
    await anh(); const a1 = UP().at(-1)?.[1]; ok(/^qlt\/.+\.jpg$/.test(a1 || '') && $('img[data-qxem]', Q()) && !err(), `6. tải ảnh vào kho riêng, có ảnh nhỏ (${a1})`);
    await go('[data-qtien]', '300000'); ok($('[data-qso="0"]', Q()).value === '300.000' && /Đã chia 300\.000 \/ 300\.000đ/.test(txt($('[data-qtong]', Q()))), `7. một ca: số tiền chia hết cho ca đó (${$('[data-qso="0"]', Q()).value})`);
    await bam('[data-qthemmo]'); { const s = $('[data-qthem]', Q()); ok(s && $$('option', s).some((o) => o.value === `${t1}:${NG.id}`) && !$$('option', s).some((o) => o.value === `${s0}:${NG.id}`), '8. thêm ca: danh sách có ca khác, không có ca đang chọn'); await go('[data-qthem]', `${t1}:${NG.id}`, 'change'); }
    { const v = dg().map((x) => Number($('[data-qso]', x).value.replace(/\./g, ''))); ok(dg().length === 2 && v[0] + v[1] === 300000 && v[0] > v[1] && /chia sẵn theo giờ/.test(txt($('[data-qtong]', Q()))), `9. hai ca chia sẵn theo giờ, đủ 300.000 (${v.join(' + ')})`); }
    await go('[data-qso="0"]', '100000'); ok(/Còn .*đ chưa chia/.test(txt($('[data-qtong]', Q()))), `10. sửa tay: báo còn chưa chia (${txt($('[data-qtong]', Q()))})`);
    { const n0 = LOG('app_tm_qlt_luu').length; await bam('[data-qluu]'); ok(/Phải chia đủ đúng số tiền chuyển/.test(err()) && LOG('app_tm_qlt_luu').length === n0, `11. chia thiếu → chặn (${err()})`); }
    await go('[data-qso="1"]', '200000'); await go('[data-qngay]', cong(day, 1)); { const n0 = LOG('app_tm_qlt_luu').length; await bam('[data-qluu]'); ok(/không được sau hôm nay/.test(err()) && LOG('app_tm_qlt_luu').length === n0, '12. ngày chuyển sau hôm nay → chặn'); }
    await go('[data-qngay]', qua); { const n0 = LOG('app_tm_qlt_luu').length; await bam('[data-qluu]'); ok(/trước ngày làm của Khang Vĩnh Thử/.test(err()) && LOG('app_tm_qlt_luu').length === n0, `13. ngày chuyển trước ngày làm → chặn (${err()})`); }
    await go('[data-qngay]', day); tran('13b');
    { const n0 = LOG('app_tm_qlt_luu').length, b = $('[data-qluu]', Q()); b.click(); b.click(); await wait(() => !Q(), 80); await sleep(700); const g = LOG('app_tm_qlt_luu').slice(n0), a = g[0]?.[2] || {};
      ok(g.length === 1 && a.p_id == null && a.p_amount === 300000 && a.p_anh === a1 && a.p_ngay === day && a.p_dong.length === 2 && a.p_dong.find((x) => x.report_id === t1).amount === 200000 && !(a.p_da_thay || []).length, `14. bấm đúp chỉ lưu một lần, đủ thông tin (${JSON.stringify(a).slice(0, 200)})`); }
    ok(/Đã ghi Quản lý tổng chuyển khoản/.test(msg()) && TT(s0, NG)[0]?.pay_report_id === -1 && TT(t1, NG)[0]?.amount === 200000 && !RM().includes(a1), `15. lưu xong: báo, đã ghi hai ca, ảnh giữ lại (${msg()})`);
    ok(chua().length === 1 && N(q0, HA) && $('#tmq-tong') && /Quản lý tổng trả ngoài \(1 lần · 2 ca\)/.test(txt($('#tmq-tong'))) && /300\.000đ/.test(txt($('#tmq-tong'))) && new RegExp(`${bc(0)} 100\\.000đ · ${bc(1)} 200\\.000đ`).test(txt($('#tmq-tong'))), `16. hai ca rời danh sách; khung tổng ghi đủ, theo quán (${chua().length} | ${bc(0)} ${bc(1)} | ${txt($('#tmq-tong')).slice(0, 200)})`);
    ok(new RegExp(`Đã trả \\(2 ca · 300\\.000đ\\)`).test(txt($('#tm-page'))) && new RegExp(`Trả: Quản lý tổng chuyển khoản ${dm(day)}`).test(txt($('#tm-page details'))), '17. mục Đã trả ghi "Trả: Quản lý tổng chuyển khoản"'); tran('17b');
    // ---- xem ảnh, xem từ dòng Đã trả
    $('[data-qanh]', $('#tmq-tong')).click(); await wait(() => $('dialog.tmq-view[open] img'), 40); ok($('dialog.tmq-view[open] img'), '18. Xem ảnh mở ảnh hoá đơn'); $('dialog.tmq-view[open] [data-x]')?.click(); await sleep(200);
    { const d = $$('details .tm-r[data-n]', $('#tm-page')).find((x) => x.dataset.n === `${s0}:${NG.id}`); $('details', $('#tm-page')).open = true; $('[data-mon]', d).click(); const K = () => $(`${P} .dbs.tmk:not(.tmq)`); await wait(() => K(), 60); await sleep(300);
      ok(K() && /Quản lý tổng chuyển khoản/.test(txt(K())) && /trả ca này 100\.000đ/.test(txt(K())) && !$('[data-sua], [data-bog]', K()), `19. Xem ở Đã trả: ghi Quản lý tổng, không có Sửa / Bỏ ghép (${txt(K()).slice(0, 160)})`); $('[data-dong]', K())?.click(); await sleep(200); }
    // ---- sửa: bỏ một ca, đổi ảnh
    $('[data-qsua]', $('#tmq-tong')).click(); await wait(() => Q(), 40); await sleep(300);
    ok(dg().length === 2 && $('[data-qso="0"]', Q()).value === '100.000' && $('[data-qtien]', Q()).value === '300.000' && $('[data-qxoa]', Q()) && $('img[data-qxem]', Q()), '20. Sửa: khung có sẵn hai ca, số cũ, ảnh cũ, nút Xoá');
    await bam('[data-qbo="1"]'); await go('[data-qtien]', '100000'); await anh(); const a2 = UP().at(-1)?.[1]; ok(a2 && a2 !== a1, '21. chọn ảnh khác');
    { const n0 = LOG('app_tm_qlt_luu').length; await bam('[data-qluu]', 1000); const a = LOG('app_tm_qlt_luu').slice(n0)[0]?.[2] || {};
      ok(a.p_id === DATA.tm_qlt[0].id && a.p_da_thay.length === 2 && a.p_dong.length === 1 && a.p_anh === a2 && !Q(), `22. lưu sửa: gửi số cũ để kiểm, một ca (${err()})`); }
    ok(RM().includes(a1) && !RM().includes(a2), '23. đổi ảnh xong: xoá ảnh cũ trong kho');
    ok(N(t1, NG) && chua().length === 2 && /\(1 lần · 1 ca\)/.test(txt($('#tmq-tong'))) && !TT(t1, NG).length, '24. ca bị bỏ quay về "Người chưa có phiếu chi"');
    // ---- đóng khi chưa lưu: ảnh vừa tải bị xoá
    $('[data-qlt]', N(q0, HA)).click(); await wait(() => Q(), 40); await anh(); const a3 = UP().at(-1)?.[1]; await bam('[data-qdong]'); await sleep(300); ok(!Q() && RM().includes(a3), '25. đóng khung chưa lưu: ảnh vừa tải không bị bỏ sót trong kho');
    // ---- máy chủ từ chối: khung ở lại
    $('[data-qlt]', N(q0, HA)).click(); await wait(() => Q(), 40); await anh(); await go('[data-qtien]', '150000');
    window.__TMKHOA = true; await bam('[data-qluu]', 900); window.__TMKHOA = false;
    ok(Q() && /đã chốt bảng công/.test(err()) && !$('[data-qluu]', Q()).disabled, `26. máy chủ từ chối: khung ở lại, báo đỏ (${err()})`); await bam('[data-qdong]');
    // ---- xoá lần chuyển
    $('[data-qsua]', $('#tmq-tong')).click(); await wait(() => Q(), 40); await sleep(200); hoi.length = 0;
    { const n0 = LOG('app_tm_qlt_xoa').length; await bam('[data-qxoa]', 1000); const a = LOG('app_tm_qlt_xoa').slice(n0)[0]?.[2] || {};
      ok(hoi.length === 1 && /Xoá lần Quản lý tổng chuyển khoản/.test(hoi[0]) && a.p_da_thay?.length === 1 && !Q() && !$('#tmq-tong') && chua().length === 3 && !(DATA.tm_qlt || []).length && RM().includes(a2), `27. Xoá: hỏi lại, các ca quay về danh sách, ảnh bị xoá (${msg()})`); }
    // ---- tháng khoá
    await rpc('app_tm_qlt_luu', { p_id: null, p_ngay: day, p_amount: 50000, p_anh: 'qlt/thu.jpg', p_dong: [{ report_id: q0, employee_id: HA.id, amount: 50000 }], p_da_thay: [] });
    window.__TMKHOA = true; await mo('?xem=tien', '#tm-page'); ok(!$('[data-qlt]', $('#tm-page')) && $('#tmq-tong') && !$('[data-qsua]', $('#tmq-tong')) && $('[data-qanh]', $('#tmq-tong')), '28. tháng khoá: không có nút trả ngoài / Sửa, vẫn Xem ảnh'); window.__TMKHOA = false;
    { let m = ''; try { await rpc('app_tm_ghep', { p_pay_report: -1, p_mkey: 'qlt:' + DATA.tm_qlt[0].id, p_dong: [], p_da_thay: [] }); } catch (e) { m = e.message; } ok(/sửa ở khung Quản lý tổng trả ngoài/.test(m), '29. khung Ghép không sửa được lần Quản lý tổng'); }
    await mo(`?xem=tien&cs=${B[1].id}`, '#tm-page'); ok(!$('#tmq-tong'), '30. lọc quán khác: không hiện lần trả của quán kia');
    await mo('?xem=tien', '#tm-page'); $('[data-qlt]', N(s0, NG)).click(); await wait(() => Q(), 40); tran('31. khung mở');
    xong();
  } catch (e) { ok(false, 'ngoại lệ: ' + (e.stack || e.message)); xong(); }
};
