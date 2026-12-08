// Bài thử 01/12 (tệp 238): hộp trừ lương không tích sẵn ai + vai trò / cấp / người chốt ca, bỏ "Đã nộp bù", khối "đã xử lý nhiều hơn số lệch" có Huỷ (trang ca, bảng Chênh lệch), cột Trừ âm tiền, tải Fabi bị chặn, phiếu quản lý tự chốt.
// Chạy: index.html?auto=1&confirm=1&script=flow_tl238&role=chu|qlt|ql|kt  và  test/phone.html?... (máy chủ thật: lech_da_xu_ly_238_cuc_bo.py)
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 120) => { for (let i = 0; i < n; i++) { if (typeof f === 'string' ? $(f) : f()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  const go = async (h, s) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await sleep(400); if (s) await wait(s); await sleep(400); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const LOG = (n) => (window.__LOG || []).filter((x) => x[1] === n); const dong = () => $$('dialog[open]').forEach((d) => d.close());
  window.confirm = () => true; window.__TRUAM = {};
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const role = new URLSearchParams(location.search).get('role'), ql = ['chu', 'qlt', 'ql'].includes(role);
    const { downloadXlsx } = await import('../js/excel.js').catch(() => ({})); void downloadXlsx;
    if (role === 'kt') {
      await go('#/ke-toan/fabi', '#fb-msg'); if (!$('#fb-msg')) { const a = $$('a[href*="fabi"]')[0]; if (a) { a.click(); await wait('#fb-msg'); } }
      ok(!!$('#fb-msg'), 'kt1. kế toán mở được trang Fabi');
      const m = await rpc('app_stc_month', { p_branch: 1, p_month: '2026-11' }).then(() => 'xem', () => 'chặn'); ok(m === 'chặn', 'kt2. kế toán không xem được sổ tháng (tên, số tiền trừ)');
      window.__BICHAN = { X1: 'Ca Sáng 10/11 LHP đã xử lý chênh lệch — quản lý Huỷ xử lý trước rồi sửa.' };
      const e1 = await rpc('app_fabi_upload', { p_rows: [{ ma_ca: 'X1' }] }).then(() => '', (e) => e.message); ok(/Huỷ xử lý trước/.test(e1), 'kt3. tải một file của ca đã xử lý: báo lỗi thẳng');
      await go('#/quan-ly/chenh-lech?thang=2026-11'); ok(!$('#stc-lech') && !$('.gap-du'), 'kt4. kế toán không vào được bảng Chênh lệch');
      tran('kt5'); return;
    }
    if (!ql) return;
    // 1–4: hộp Phiếu chênh lệch
    const M = await rpc('app_stc_month', { p_branch: 1, p_month: '2026-11' }); const x = M.items.find((i) => !i.void && i.col === 'lech' && i.gap?.kind === 'thieu' && i.gap.avail > 0 && i.gap.people.length > 1);
    await go('#/quan-ly/so-thu-chi?tab=chi&cn=1&thang=2026-11', '#stc-page'); const Z = await import('../js/pages/so_thu_chi.js'); const D0 = await Z.stcLoadFor(1, '2026-11'); Z.stcGapOpen(D0, x.id, '2026-11', null); await wait('dialog[open] .stc-tkp', 40);
    { const d = $('dialog[open]'); const C = $$('[data-tlc]', d); ok(C.length > 1 && C.every((c) => !c.checked), `1. hộp trừ lương không tích sẵn ai (${C.length} người)`);
      ok(/Pha chế · Cấp 1 · người chốt ca/.test(txt(d)) && /Phục vụ · Cấp 2/.test(txt(d)), '2. cạnh tên có vai trò, cấp bậc, người chốt ca');
      C[0].click(); await sleep(100); const I = $$('.stc-tkr input.input', d); const so = (e) => Number(e.value.replace(/\D/g, '')); ok(so(I[0]) === x.gap.avail && I[1].disabled, '3. tích một người: chịu cả số thiếu');
      C[1].click(); await sleep(100); ok(so(I[0]) + so(I[1]) === x.gap.avail && so(I[1]) === Math.floor(x.gap.avail / 2), '4. tích hai người: chia đều tới từng đồng (anh Tiến 02/12, a1.22), đủ tổng'); tran('5. hộp trừ lương'); dong(); }
    // 6: sửa phiếu không còn Đã nộp bù
    await go('#/quan-ly/so-thu-chi?tab=chi&cn=1&thang=2026-11', '#stc-page'); const b0 = $('[data-ka-ed],[data-kaed]'); 
    { const src = await (await fetch('../js/pages/so_thu_chi.js')).text().catch(() => ''), s2 = src.includes('kaEditDialog') ? src : await (await fetch('js/pages/so_thu_chi.js')).text(); ok(s2.includes("'mien', 'Miễn (ghi lý do)'") && !s2.includes("['da_bu', 'Đã nộp bù']"), `6. hộp Sửa phiếu không còn lựa chọn Đã nộp bù${b0 ? ' ·' : ''}`); }
    { const k = M.shortfalls?.[0]; if (k) { const e = await rpc('app_ka_edit', { p_id: k.id, p_employee: k.employee_id, p_amount: 1000, p_status: 'da_bu', p_note: 'x' }).then(() => '', (z) => z.message); ok(!!e, '7. máy chủ từ chối ghi Đã nộp bù'); } }
    // 8–13: khối đã xử lý nhiều hơn số lệch
    const ca = M.cas.find((c) => c.id === 181) ? 181 : M.cas[0].id; const du = () => [{ ca_id: ca, date: '2026-11-18', shift: 'Sáng', pm: 'tm', item: 'tien_mat', lech: 0, done: 130000, tl: [{ id: 88001, name: 'Người thử', amount: 100000, status: 'tru_luong' }], decisions: [{ id: 88002, kind: 'quan_chiu', amount: 30000 }], matches: null, qc_wait: null }];
    window.__GAPDU = du(); await go('#/quan-ly/so-thu-chi?cn=1&thang=2026-10', '#stc-page'); await go('#/quan-ly/chenh-lech?thang=2026-11&cn=1', '#stc-lech');   // 04/12: bảng Chênh lệch nay là khung ở tab Tổng của Sổ thu chi (đổi tháng trước để bỏ sổ nhớ 60 giây)
    { const g = $('.gap-du'); ok(g && /đã xử lý 130\.000/.test(txt(g)) && /số lệch nay là 0/.test(txt(g)) && $$('[data-duundo]', g).length === 2, `8. bảng Chênh lệch: hiện khối, đủ hai nút Huỷ kể cả lệch 0 (${txt(g).slice(0, 90)})`); tran('9. bảng Chênh lệch');
      $$('[data-duundo]', g)[0]?.click(); await wait('dialog[open] [name=reason]', 30); const f = $('dialog[open] form'); f?.requestSubmit(); await sleep(300); ok(/lý do/i.test(txt($('dialog[open]'))) && !LOG('app_stc_gap_undo').length, '10. không ghi lý do: không huỷ');
      if (f) { $('[name=reason]', f).value = 'thử'; f.requestSubmit(); } await wait(() => LOG('app_stc_gap_undo').length, 40); await sleep(1200); ok(LOG('app_stc_gap_undo')[0]?.[2]?.p_kind === 'tl' && LOG('app_stc_gap_undo')[0][2].p_id === 88001 && $$('[data-duundo]').length === 1, `11. Huỷ: gọi đúng phiếu, khối còn một dòng (${$$('[data-duundo]').length})`); dong(); }
    window.__GAPDU = du(); await go(`#/ca/doi-soat?id=${ca}&tab=tien`, '#dsm'); await wait('.gap-du', 60);
    { const g = $('.gap-du'); ok(g && $$('[data-duundo]', g).length === 2, '12. trang đối soát ca: hiện khối có Huỷ'); tran('13. trang ca'); const n = LOG('app_stc_gap_undo').length; $$('[data-duundo]', g || document)[1]?.click(); await wait('dialog[open] [name=reason]', 30); const f = $('dialog[open] form'); if (f) { $('[name=reason]', f).value = 'thử'; f.requestSubmit(); }
      await wait(() => LOG('app_stc_gap_undo').length > n, 40); await sleep(1500); ok(LOG('app_stc_gap_undo').length === n + 1 && LOG('app_stc_gap_undo')[n][2].p_kind === 'decision' && $('.gap-du').querySelectorAll('[data-duundo]').length === 1, `14. Huỷ quán chịu ở trang ca: một lần gọi, vẽ lại (${LOG('app_stc_gap_undo').length - n}, ${$$('.gap-du [data-duundo]').length})`); dong(); }
    window.__GAPDU = []; await go(`#/ca/doi-soat?id=${ca}&tab=tien`, '#dsm'); ok(!$('.gap-du'), '15. không thừa: không có khối');
    // 16–19: Bảng công
    const { renderBangCong } = await import('../js/bang_cong.js'); const thang = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7); const { DATA } = await import('../test/data.js'); { const E1 = DATA.employees.find((e) => e.status === 'Đang làm' && e.id > 12); DATA.shift_reports.push({ id: 98801, branch_id: DATA.branches[0].id, work_date: thang + '-02', shift: 'Sáng', status: 'hoan_thanh', recon_status: 'chua', created_by: 1, updated_at: thang }); DATA.shift_report_staff.push({ id: 988011, report_id: 98801, employee_id: E1.id, source: 'lich', worked: 1, time_in: '06:45', time_out: '12:30', cash_paid: null }); }
    let B = await rpc('app_bang_cong', { p_month: thang }).catch(() => null); if (B && !B.rows.length) B = await rpc('app_bang_cong', { p_month: '2026-11' });
    if (B?.rows.length) { const e = B.rows[0]; window.__TRUAM = { [e.employee_id]: { tru_am: 150000, am: [{ report_id: 181, date: '2026-11-10', shift: 'Sáng', branch: 'LHP', item: 'Tiền mặt', tien: 100000 }, { report_id: 182, date: '2026-11-11', shift: 'Tối', branch: 'HS', item: 'Chuyển khoản', tien: 50000 }] } };
      const v = await renderBangCong({ thang: B.month, the: 'tong' }, ''); $('#root main, #main, main')?.setAttribute('data-x', '1'); const box = $('#root main') || $('main') || $('#root'); box.innerHTML = (await import('../js/ui.js')).str(v.html); await sleep(300);
      const d = $(`[data-am="${e.employee_id}"]`); ok(d && /−150\.000đ/.test(txt(d)) && !d.open, `16. Bảng công có cột Trừ âm tiền (${txt($('summary', d || document))})`); d?.querySelector('summary').click(); await sleep(150);
      const A = d ? $$('a', d) : []; ok(A.length === 2 && A[0].getAttribute('href') === '#/ca/doi-soat?id=181' && /LHP/.test(txt(A[0])) && /Tối/.test(txt(A[1])) && /100\.000đ/.test(txt(d)), '17. bấm mở: từng ca có ngày, quán, ca, số tiền, liên kết'); tran('18. Bảng công');
      const s3 = renderBangCong.toString(); ok(/'TRỪ ÂM TIỀN'/.test(s3), '19. bản Excel có cột Trừ âm tiền'); } else ok(role === 'ql', '16. người không xem được Bảng công thì không có cột');
    // 20–25: phiếu quản lý tự chốt
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), ov = await rpc('app_ca_overview', { p_date: day }), o = ov.find((z) => !z.id) || ov[0]; const id = await rpc('app_ca_open', { p_branch: o.branch_id, p_date: day, p_shift: o.shift });
    const { sb } = await import('../js/sb.js'); const gia = await rpc('app__test_ca_staff', { p_id: 999999, p_n: 2 }); await sb.from('shift_report_staff').insert(gia.map((e) => ({ report_id: id, employee_id: e, source: 'lich', role: 'Pha chế', worked: 1 })));
    await go('#/ca/phieu?id=' + id, '.cm-col'); dong(); $('#cm-claim')?.click(); await wait('.cm-person, #cm-helper'); await sleep(900); dong();
    $$('[data-t]').forEach((i) => { if (!i.value) set(i, i.dataset.k === 'time_in' ? '06:45' : '12:30'); }); const next = async () => { $('#cm-next').click(); await sleep(1000); dong(); }; await next(); for (let i = 0; i < 2 && !$('#cm-photo'); i++) { $$('[data-gio-ok]:not(:checked)').forEach((c) => c.click()); await next(); }
    { const cv = document.createElement('canvas'); cv.width = 40; cv.height = 60; cv.getContext('2d').fillRect(0, 0, 40, 60); const bl = await new Promise((z) => cv.toBlob(z, 'image/jpeg')); const dt = new DataTransfer(); dt.items.add(new File([bl], 'p.jpg', { type: 'image/jpeg' })); const i = $('#cm-photo'); if (i) { i.files = dt.files; i.dispatchEvent(new Event('change')); await wait('.cm-photos figure', 60); await sleep(500); } }
    const num = (k, v) => { const i = $(`.cm-num[data-f="${k}"]`); if (i) set(i, v); }; if ($('#cm-open') && !$('#cm-open').readOnly) set($('#cm-open'), day + 'T06:40'); if ($('#cm-close')) set($('#cm-close'), day + 'T12:39');
    num('ipos_opening', '1000000'); num('total_revenue', '5000000'); num('pos_transfer', '3000000'); num('pos_cash', '2000000'); num('pos_debt', '0'); num('cash_counted', '2900000'); num('pos_diff', '100000'); const neg = $('[data-sign="-1"],#cm-sign'); if (neg) { neg.click(); await sleep(200); } if ($('#cm-hot')) set($('#cm-hot'), '3000000');
    if ($('#cm-nomoves') && !$('#cm-nomoves').checked) { $('#cm-nomoves').checked = true; $('#cm-nomoves').dispatchEvent(new Event('change', { bubbles: true })); } await sleep(400);
    if (!$('[data-gap-action]')) { await next(); }
    const sl = $('[data-gap-action="tien_mat"]'); ok(!!sl, `20. quản lý tự chốt, thiếu tiền: có khung Xử lý lệch (${txt($('#cm-err')).slice(0, 120)})`);
    if (sl) { sl.value = 'chia'; sl.dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); const C = () => $$('[data-gap-p="tien_mat"]'), A = () => $$('[data-gap-a="tien_mat"]'); ok(C().length >= 2 && C().every((c) => !c.checked), `21. không tích sẵn ai (${C().length})`); ok(/Pha chế/.test(txt($('[data-gap-box]'))), '22. cạnh tên có vai trò');
      C()[0].click(); await sleep(200); C()[1].click(); await sleep(200); const so = () => A().filter((i) => !i.disabled).map((i) => Number(i.value.replace(/\D/g, ''))); ok(so().length === 2 && so()[0] + so()[1] === 100000 && so()[1] === 50000, `23. chia đều cho hai người đã tích (${so()})`); tran('24. khung tự chốt');
      set(A().find((i) => !i.disabled), '40000'); await sleep(150); ok(/90\.000đ \/ 100\.000đ/.test(txt($('[data-gap-sum="tien_mat"]'))), `25. sửa số: báo chưa đủ (${txt($('[data-gap-sum="tien_mat"]'))})`); }
  } catch (e) { r.push('LỖI dừng giữa chừng: ' + (e.stack || e.message || e)); } finally { out.push({ tl238: { ok: r.filter((x) => x.startsWith('ĐẠT')), fail: r.filter((x) => x.startsWith('LỖI')) } }); }
};
