// Bài thử 01/12 (tệp 240): chuyển khoản chỉ gửi ô vừa sửa + nháp, file Fabi hỏng / trùng ca, Không tính bắt lý do, còn số sửa thì không Hoàn thành.
// Chạy: index.html?auto=1&confirm=1&script=flow_ds240&role=kt|chu|qlt|ql  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 150) => { for (let i = 0; i < n; i++) { if (typeof f === 'string' ? $(f) : f()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  const go = async (h, s) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await sleep(400); if (s) await wait(s); await sleep(500); };
  const go1 = (el, v) => { el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
  let hoi = []; let traLoi = true; window.confirm = (m) => { hoi.push(m); return traLoi; };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const role = new URLSearchParams(location.search).get('role');
    if (role === 'kt') {
      const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const ov = await rpc('app_ca_overview', { p_date: day }); const br = ov[0].branch_id; const sh = ov.filter((x) => x.branch_id === br).map((x) => x.shift);
      const id1 = await rpc('app_ca_open', { p_branch: br, p_date: day, p_shift: sh[0] }); const id2 = await rpc('app_ca_open', { p_branch: br, p_date: day, p_shift: sh[1] });
      const acc = await rpc('app_kt_account_save', { p_id: null, p_branch: br, p_bank: 'VCB', p_no: '1234567890', p_holder: 'Chủ', p_label: null, p_active: true }); const acc2 = await rpc('app_kt_account_save', { p_id: null, p_branch: br, p_bank: 'MB', p_no: '9876543210', p_holder: null, p_label: null, p_active: true });
      await rpc('app_kt_bank_save_accounts', { p_report: id1, p_rows: [{ account_id: acc, opening: 4000000, closing: 5000000, transfers_out: 0, note: null }] });
      const mo = () => go(`#/ke-toan/chuyen-khoan?cn=${br}&ngay=${day}`, '.ckw-c'); const c = (id, a = acc) => $(`.ckw-c[data-k="${id}|${a}"]`); const inp = (id, a) => $('.ckw-close', c(id, a)); const G = () => (window.__CKGOI || []); const sv = async (id, a = acc) => (await rpc('app_kt_bank_get', { p_report: id })).accounts.find((x) => x.account_id === a);
      await mo(); const g0 = G().length; go1(inp(id1), '5.2'); await sleep(1600);
      ok(G().length === g0 && (await sv(id1)).closing === 5000000, 'kt1. gõ dở rồi dừng: chưa ghi thật'); ok(/nháp 52/.test(txt(c(id1))), 'kt2. hiện chữ nháp, chưa ghi');
      const tn = () => txt($(`.ckw-t[data-r="${id1}"]`)); ok(/1\.000\.000/.test(tn()), 'kt3. nháp không tính vào Thực nhận');
      go1(inp(id1), '5.300.000'); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); await sleep(400); delete document.visibilityState;
      ok(G().length === g0, 'kt4. ẩn trang khi đang gõ: chỉ lưu nháp'); await mo(); ok(inp(id1).value === '5.300.000' && /nháp 5\.300\.000/.test(txt(c(id1))), 'kt5. mở lại trang thấy nháp');
      inp(id1).focus(); inp(id1).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await sleep(700); ok((await sv(id1)).closing === 5300000 && !/nháp/.test(txt(c(id1))), 'kt6. Enter: ghi thật, hết nháp');
      { const g = G()[G().length - 1].p_rows; ok(g.length === 1 && Object.keys(g[0]).sort().join() === 'account_id,closing,goc' && g[0].goc.closing === 5000000, `kt7. gói chỉ có ô vừa sửa (${JSON.stringify(g)})`); }
      inp(id1).blur(); go1(inp(id1, acc2), '100.000'); inp(id1, acc2).dispatchEvent(new Event('change', { bubbles: true })); await sleep(700); ok((await sv(id1)).closing === 5300000 && (await sv(id1, acc2)).closing === 100000, 'kt8. sửa tài khoản này không đụng tài khoản kia');
      hoi = []; traLoi = false; go1(inp(id1), ''); inp(id1).dispatchEvent(new Event('change', { bubbles: true })); await sleep(500); ok(hoi.length === 1 && inp(id1).value === '5.300.000' && (await sv(id1)).closing === 5300000, 'kt9. xoá trắng ô đang có số: hỏi lại, Không thì giữ số');
      traLoi = true; go1(inp(id1), ''); inp(id1).dispatchEvent(new Event('change', { bubbles: true })); await sleep(700); ok((await sv(id1)).closing === null, 'kt10. đồng ý thì xoá'); go1(inp(id1), '5.300.000'); inp(id1).dispatchEvent(new Event('change', { bubbles: true })); await sleep(700);
      await rpc('app_kt_bank_save_accounts', { p_report: id1, p_rows: [{ account_id: acc, closing: 5400000 }] }); go1(inp(id1), '5.500.000'); inp(id1).dispatchEvent(new Event('change', { bubbles: true })); await sleep(700);
      ok(/Vừa có người sửa/.test(txt($('#ck-sua'))) && (await sv(id1)).closing === 5400000, 'kt11. máy chủ đã khác lúc mở trang: báo, không ghi đè'); $('#ck-sua button').click(); await sleep(900); ok(inp(id1).value === '5.400.000', 'kt12. Tải lại thấy số mới');
      $('.ckw-more', c(id2)).click(); await sleep(300); { const f = $('dialog[open] form'); f.note.value = 'ghi chú'; f.requestSubmit(); await sleep(700); const g = G()[G().length - 1].p_rows; ok(g.length === 1 && Object.keys(g[0]).sort().join() === 'account_id,goc,note', `kt13. hộp ⋯ chỉ gửi ô vừa sửa (${JSON.stringify(g)})`); }
      const ti = inp(id2); ti.focus(); go1(ti, '7.000.000'); for (const v of ['1.5tr', '-500.000', '12,345,678.50']) { go1(ti, v); await sleep(50); ok(ti.value === '7.000.000' && !!$('.money-bao'), `kt14. dán "${v}": giữ số cũ và báo`); } go1(ti, '12,345,678.00'); ok(ti.value === '12.345.678', 'kt15. dán 12,345,678.00 đọc đúng'); tran('kt16 Chuyển khoản'); ti.blur(); await sleep(500);
      // file Fabi
      const X = await (await import('../js/excel.js')).xlsx(); const [y, m, d] = day.split('-'); const vn = `${d}/${m}/${y}`;
      const file = (ma, o = {}) => { const g = { mo: '06:50', dong: '12:05', tm: 300000, ck: 200000, net: 500000, pay: true, ...o }; const a = [['BÁO CÁO CA CHI TIẾT — Milano Coffee - Lê Hồng Phong'], [`Mã ca: ${ma}`, `Mở: ${vn} ${g.mo}`, `Đóng: ${vn} ${g.dong}`], [], ['Số dư đầu ca', 1000000], ['Số dư cuối ca', 1300000], ['Doanh thu (net)', g.net], ['Tổng số hoá đơn', 5], []];
        if (g.pay) a.push(['PHƯƠNG THỨC THANH TOÁN'], ['Tên', 'Tiền'], ['CHUYỂN KHOẢN', g.ck], ['Tiền mặt', g.tm], ['TỔNG', g.net], []); a.push(['THÔNG TIN TỜ TIỀN'], ['Mệnh giá', 'SL', 'Tổng'], [100000, 13, 1300000], []); const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(a), 'Báo cáo ca'); return new File([X.write(wb, { type: 'array', bookType: 'xlsx' })], `ca_${ma}.xlsx`); };
      const tai = async (...fs) => { await go(`#/ke-toan/fabi?ngay=${day}`, '#fb-file'); const dt = new DataTransfer(); fs.forEach((f) => dt.items.add(f)); const i = $('#fb-file'); i.files = dt.files; i.dispatchEvent(new Event('change')); await sleep(1500); };
      await tai(file('A1'), file('HONG', { pay: false }), file('CHU', { tm: '300.000' }), new File(['abc'], 'rac.xlsx')); const t = txt($('#fb-chan'));
      ok(/Không nhận 3 file/.test(t) && /ca_HONG\.xlsx — ca Sáng .*thiếu phần Phương thức thanh toán/.test(t) && /ca_CHU\.xlsx.*là chữ/.test(t) && /rac\.xlsx/.test(t), `kt17. báo từng file: tên, ca, thiếu gì (${t})`);
      const L = async () => (await rpc('app_fabi_list', { p_from: day, p_to: day })).files; ok((await L()).length === 1, 'kt18. file đúng trong lượt vẫn nhận'); tran('kt19');
      await tai(file('A2', { mo: '10:00', dong: '12:00' })); ok(!!$('#fb-hoi') && /Cộng hai file/.test(txt($('#fb-hoi'))) && /Thay file cũ/.test(txt($('#fb-hoi'))), 'kt20. tải tay file trùng ca: hỏi Cộng hay Thay'); tran('kt21');
      $('#fb-hoi [data-x]').click(); await wait('#fb-nhieu'); ok(/có 2 file Fabi/.test(txt($('#fb-nhieu'))) && /chưa tính/.test(txt($('#fb-nhieu'))), 'kt22. trả lời sau: nằm ở danh sách cần trả lời'); tran('kt23');
      $('#fb-nhieu [data-chon="cong"]').click(); await sleep(900); { const g = (window.__FB_CHON || []).pop(); ok(g && g.p_mas.length === 2, `kt24. bấm Cộng gửi đủ 2 file (${JSON.stringify(g)})`); } ok(!$('#fb-nhieu'), 'kt25. trả lời xong thì hết trong danh sách'); ok(/đổi cách tính/.test(txt($('#fb-day-detail'))), 'kt26. đổi lại được ở chi tiết ngày');
      await go('#/cai-dat/tai-khoan', '.ck-accf'); ok(!!$('.ck-accf [name=tu]'), 'kt27. thêm tài khoản có ô Dùng từ ngày'); tran('kt28'); return;
    }
    if (!['chu', 'qlt', 'ql'].includes(role)) return;
    const ST = await import('../js/so_thu_chi_tinh.js'); let x = null, sel = null;
    await go('#/quan-ly/so-thu-chi?tab=chi&cn=1&thang=2026-11', '#stc-page'); await sleep(500); $('.stc-all')?.click(); await sleep(600);
    const M = await rpc('app_stc_month', { p_branch: 1, p_month: '2026-11' });
    sel = $$('select[data-catx]').find((s) => { const i = M.items.find((y) => y.id === s.dataset.catx); return i && String(i.id).startsWith('m:') && !i.no_cost && i.meta === 'Phiếu ca'; });
    if (sel) x = M.items.find((y) => y.id === sel.dataset.catx);
    ok(!!sel, '1. ô chọn nhóm trên dòng chi');
    if (sel) {
      const chon = async () => { if (!$(`select[data-catx="${x.id}"]`)) { $('.stc-all')?.click(); await sleep(600); } sel = $(`select[data-catx="${x.id}"]`); sel.value = 'x'; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait('#ly-do', 30); };
      await chon(); ok(!!$('#ly-do'), '2. chọn Không tính: hỏi lý do'); tran('3'); $('#ly-do').requestSubmit(); await sleep(150); ok(/Ghi lý do/.test(txt($('.ly-do-err'))), '4. để trống thì không lưu');
      $('#ly-do [data-x]').click(); await sleep(700); ok((await rpc('app_stc_month', { p_branch: 1, p_month: '2026-11' })).items.find((i) => i.id === x.id).no_cost === !!x.no_cost, '5. bấm Thôi: không đổi gì');
      await chon(); $('#ly-do [name=ly_do]').value = 'tiền quản lý rút thử'; $('#ly-do').requestSubmit(); await sleep(1200);
      const M2 = await rpc('app_stc_month', { p_branch: 1, p_month: '2026-11' }); ok(M2.items.find((i) => i.id === x.id).no_cost && M2.khong_tinh[x.id].ly_do === 'tiền quản lý rút thử', '6. lưu kèm lý do');
      await go(`#/quan-ly/so-thu-chi?tab=chi&cn=1&thang=2026-11&pm=${x.pm}&loc=st:kt`, '#stc-page'); await sleep(500); $('.stc-all')?.click(); await sleep(600); const t = txt($('#stc-page')); ok(/Không tính/.test(t) && /Lý do: tiền quản lý rút thử/.test(t), '7. Sổ chi lọc Không tính thấy khoản và lý do'); tran('8');
    }
    const ca = { id: 7, ticks: [], fabi: { has: true }, nv: {}, recon_money_done: true };
    const kq = (fixes) => ST.dsChecks({ ...ca, fixes }).flat().find((k) => k.k === 'suaso'); ok(kq({ dt: { status: 'cho' } })?.ok === false && kq({ no: { status: 'tu_choi' } })?.ok === false && !kq({ dt: { status: 'duyet' } }) && !kq({}), '9. còn số sửa chờ / bị từ chối là mục chưa xong');
    const nhieu = (v) => ST.dsChecks({ ...ca, fabi_cho: v }).flat().find((k) => k.k === 'fabinhieu'); ok(nhieu(true)?.ok === false && !nhieu(false), '9b. còn file Fabi chờ chọn là mục chưa xong');
    ok(ST.filterItems([{ id: 1, book: 'thu', col: 'khac', ly_do: 'x' }, { id: 2, book: 'thu', col: 'khac' }], { st: 'kt' }).length === 1, '9c. lọc Không tính có khoản thu ghi lý do');
    const cat = (i) => ST.dsChecks(ca, { items: [{ ca_id: 7, book: 'chi', col: 'chi', amount: 5, ...i }] })[3].find((k) => k.k === 'cat').ok; ok(!cat({}) && cat({ no_cost: true }) && cat({ cat: 'A' }), '10. Trừ lương / Không tính coi là đã phân loại');
    const dt = (nv, done) => ST.caChecks({ id: 1, done, fabi: { has: true, opening: 0, revenue: 600, debt: 0 }, nv, fixes: { dt: { status: 'duyet', new: { tm: 300, ck: 150, total: nv.revenue } } }, cash_mode: 'ngay' }, null).find((k) => k.k === 'dt').st;
    ok(dt({ revenue: 500, debt: 50, opening: 0 }) === 'ok' && dt({ revenue: 450, debt: 50, opening: 0 }) === 'red' && dt({ revenue: 450, debt: 50, opening: 0 }, {}) === 'ok', '11. ô Doanh thu chỉ xanh khi tổng khớp, ca đã xong giữ như cũ');
  } catch (e) { r.push('LỖI ' + (e.stack || e.message)); }
  finally { const hong = r.filter((x) => !x.startsWith('ĐẠT')); out.push({ route: 'ds240', title: `${r.length - hong.length}/${r.length} — ` + (hong.length ? hong.join(' | ') : r.join(' · ')), errs: [...(window.__ERR || []), ...hong] }); }
};
