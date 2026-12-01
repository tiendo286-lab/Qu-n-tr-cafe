// Bài thử 02/12 (tệp 254): người lưu sau bị chặn (Duyệt theo buổi, khung Sửa, nhân sự ở trang đối soát ca), phiếu rút chờ chặn chốt tháng, xoá ghi lý do, khôi phục khoản Không tính.
// Chạy: index.html?auto=1&cd=1&confirm=1&role=chu&script=flow_tl254  (role=qlt)  và  test/phone.html?...
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`), tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang`);
  window.__ERR = window.__ERR || []; window.__QT = true; window.__KT_XONG = true; window.confirm = () => true; const SUA = /Có người vừa sửa lúc 10:15 — tải lại trang rồi sửa tiếp/;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js'); const role = new URLSearchParams(location.search).get('role');
    const { mergeRecon } = await import('../js/doi_soat_moi_tinh.js'); const { cvKem } = await import('../js/nghi_thay.js'); const { kemVer } = await import('../js/sua_nhan_su.js');
    ok(cvKem([{ a: 1 }], null)[0]._ver === undefined && cvKem([], 'v')[0]._ver === 'v' && cvKem([{ a: 1 }, { b: 2 }], 'v')[1]._ver === undefined && cvKem({ a: 1 }, 'v')._ver === 'v', '1. máy chủ bản cũ không trả dấu thì gửi như cũ');
    ok(!('_ver' in kemVer([{}], null).staff[0]) && Object.keys(kemVer([{}, {}], { staff: 'x' })).join() === 'staff' && kemVer([{}, {}], { staff: 'x' }).staff[0]._ver === 'x' && mergeRecon({ staff: [] }, { work: { has: false, ver: { staff: 'x' } } }).recon_ver.staff === 'x' && mergeRecon({}, { data: {} }).recon_ver === null, '2. dấu đi theo bản đối soát');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), thang = day.slice(0, 7), B = DATA.branches.slice(0, 3), E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 20);
    let id = 88000, sid = 98000; DATA.shift_reports = DATA.shift_reports.filter((x) => !(x.work_date === day)); DATA.shift_covers = []; DATA.cover_reviews = {};
    const mk = (b, shift, staff, st = 'chua') => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: day, shift, status: 'hoan_thanh', recon_status: st, created_by: 1, updated_at: day });
      staff.forEach(([i, source, w, a, z]) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: E[i].id, source, worked: w, time_in: a || null, time_out: z || null, absent_reason: w ? null : 'nghỉ' })); return n; };
    const LOG = (n) => window.__LOG.filter((x) => x[1] === n);
    const a0 = mk(0, 'Chiều', [[1, 'lich', 0], [2, 'ho_tro', 1, '12:30', '17:30'], [3, 'lich', 1, '12:30', '17:30']]);
    const P = '#db-x2', K = () => $(`${P} .dbs`), col = () => $(`${P} .x2p-col[data-col="${B[0].id}"]`), row = (i) => $(`.x2p-pp[data-emp="${E[i].id}"]`, col());
    const buoi = async () => { location.hash = '#/__tam'; await sleep(300); location.hash = `#/quan-ly/duyet-buoi?ca=${encodeURIComponent(`${day}|Chiều`)}`; await wait(`${P} .x2p-board`, 250); await sleep(900); };
    const khac = async (reason) => { DATA.shift_covers = []; DATA.cover_reviews = {}; await rpc('app_cv_approve', { p_id: a0, p_items: [{ absent_id: E[1].id, reason, helper_id: E[2].id, x2: true, hours: 5 }], p_note: '' }); };
    // A. Duyệt ca ở bảng
    await buoi(); ok(!!col(), '3. mở buổi'); $(`[data-rs="tu_tim"]`, col())?.click(); await sleep(300); await khac('nho_ql');
    { const nut = $('[data-one]', col()); nut?.click(); await wait(() => SUA.test(txt($('.x2p-err', col()))), 60); ok(SUA.test(txt($('.x2p-err', col()))), `4. Duyệt ca: báo có người vừa sửa (${txt($('.x2p-err', col()))})`); }
    ok($('.cv-a .cv-reason', col())?.value === 'tu_tim', '5. lựa chọn đang điền còn trên màn'); ok((await rpc('app_cv_get', { p_id: a0 })).rows[0].reason === 'nho_ql', '6. không đè kết quả người trước'); tran('7');
    DATA.shift_covers = []; DATA.cover_reviews = {}; await buoi(); $(`[data-rs="tu_tim"]`, col())?.click(); await sleep(300); $('[data-one]', col())?.click(); await sleep(1500);
    ok((await rpc('app_cv_get', { p_id: a0 })).rows[0]?.reason === 'tu_tim', '8. tải lại rồi duyệt được');
    // B. Khung Sửa
    const dien = async (k, v) => { const x = $(`[data-k="${k}"]`, K()); x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); };
    DATA.shift_covers = []; DATA.cover_reviews = {}; await buoi(); row(3).querySelector('[data-st]').click(); await wait(K, 60); await sleep(300);
    const R0 = await rpc('app_ca_recon', { p_id: a0 }); await rpc('app_ca_recon_save', { p_id: a0, p: { staff: R0.data.staff.map((x) => (x.employee_id === E[2].id ? { ...x, time_out: '17:00' } : x)) }, p_reason: 'người khác sửa' });
    await dien('o', '16:30'); await dien('why', 'sửa giờ về'); const n0 = LOG('app_ca_recon_save').length; $('[data-luu=""]', K()).click(); await wait(() => SUA.test(txt($('.dbs-e:not([hidden])', K() || document))), 60);
    ok(K() && SUA.test(txt($('.dbs-e:not([hidden])', K()))), `9. khung Sửa: báo có người vừa sửa (${txt($('.dbs-e', K() || document))})`); ok($('[data-k="o"]', K())?.value === '16:30' && $('[data-k="why"]', K())?.value === 'sửa giờ về', '10. giờ và lý do đang gõ còn nguyên');
    ok(LOG('app_ca_recon_save').length === n0, '11. chưa gửi lệnh lưu nào'); { const s = (await rpc('app_ca_recon', { p_id: a0 })).data.staff; ok(s.find((x) => x.employee_id === E[2].id).time_out === '17:00' && s.find((x) => x.employee_id === E[3].id).time_out === '17:30', '12. chỗ người trước sửa còn nguyên'); } tran('13');
    // C. Trang đối soát ca
    try { await rpc('app__test_ca_staff', { p_id: 182, p_n: 2 }); } catch (_) { /* không có */ }
    location.hash = '#/__tam'; await sleep(300); location.hash = '#/ca/doi-soat?id=182&tab=viec';
    if (await wait('[data-dsmst="0"]', 150)) { await sleep(400); $('[data-dsmst="0"]').click(); await wait('form [name=out]', 30); const f = $('form [name=out]').closest('form'); f.elements.out.value = '13:15'; f.reason.value = 'sửa thử';
      const Q = await rpc('app_ca_recon', { p_id: 182 }), st = Q.data.staff; await rpc('app_ca_recon_save', { p_id: 182, p: { staff: st.map((x, i) => (i === 1 ? { ...x, note: 'người khác ghi' } : x)) }, p_reason: 'máy khác' });
      const n1 = LOG('app_ca_recon_save').length, c1 = LOG('app_ca_check').length; f.requestSubmit(); await wait(() => SUA.test(txt($('.dsm-err2', f))), 60);
      ok(SUA.test(txt($('.dsm-err2', f))) && f.elements.out.value === '13:15' && f.reason.value === 'sửa thử', `14. trang đối soát ca: báo lỗi trong hộp, chữ đang gõ còn (${txt($('.dsm-err2', f))})`);
      ok(LOG('app_ca_recon_save').length === n1 && LOG('app_ca_check').length === c1, '15. không lưu, không bỏ duyệt Nhân sự'); ok(!!$('form [name=out]')?.closest('dialog')?.open, '16. hộp sửa vẫn mở'); tran('17'); $('[data-x]', f).click(); }
    else ok(false, '14. không mở được phần người làm của ca 182');
    // D. Chốt tháng: phiếu rút chờ; xoá khoản phải có lý do
    if (window.__P5 && ['chu', 'qlt'].includes(role)) {
      window.__RUT254 = [{ id: 1, date: thang + '-01', method: 'tien_mat', amount: 70000, by: 'QL' }]; const cn = (await rpc('app_fin_branches')).branches[0].id;
      location.hash = '#/__tam'; await sleep(300); location.hash = `#/quan-ly/chot-thang?cn=${cn}&thang=${thang}`; await wait('#ct-miss', 250); await sleep(500);
      ok(/1 phiếu rút quỹ chờ Chủ xác nhận đã nhận: 01\/\d\d tiền mặt 70\.000/.test(txt($('.ct-rut'))), `18. khung Còn thiếu nêu phiếu rút (${txt($('.ct-rut'))})`); tran('19');
      const cat = (await rpc('app_fin_types')).cats.find((c) => c.kind === 'chi').id; await rpc('app_fin_entry_save', { p_id: null, p: { branch_id: cn, entry_date: day, kind: 'chi', category_id: cat, amount: 41000, note: 'Xoá thử', pay_method: 'tien_mat' } });
      location.hash = '#/__tam'; await sleep(300); location.hash = `#/quan-ly/chot-thang?cn=${cn}&thang=${thang}`; await wait('.ct-del', 250); await sleep(400);
      const goc = window.prompt; let hoi = ''; const n2 = LOG('app_fin_entry_delete').length;
      window.prompt = (m) => { hoi = m; return null; }; $('.ct-del').click(); await sleep(300); ok(/lý do/i.test(hoi) && LOG('app_fin_entry_delete').length === n2, '20. xoá khoản hỏi lý do; bấm Huỷ thì không xoá');
      window.prompt = () => '  '; $('.ct-del').click(); await sleep(300); ok(LOG('app_fin_entry_delete').length === n2, '21. để trống lý do thì không xoá');
      window.prompt = () => 'ghi nhầm cơ sở'; $('.ct-del').click(); await sleep(800); ok(LOG('app_fin_entry_delete').at(-1)?.[2]?.p_reason === 'ghi nhầm cơ sở', '22. lý do gửi lên máy chủ'); window.prompt = goc; }
  } catch (e) { r.push('LỖI ' + (e.stack || e).toString().slice(0, 400)); }
  out.push({ route: 'tệp 254', title: `${r.filter((x) => x.startsWith('ĐẠT')).length}/${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
