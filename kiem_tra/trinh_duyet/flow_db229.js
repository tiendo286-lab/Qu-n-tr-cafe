// Bài thử 30/11 (tệp 229): tab Duyệt theo buổi ba nút — khung Sửa đủ tính năng, Đổi cơ sở, gợi ý, nhãn người sửa, định biên tổng, Tổng quan, Lịch sử.
// Chạy: index.html?auto=1&cd=1&role=chu&script=flow_db229  (role=qlt, ql)  và  test/phone.html?...
import { dangXem } from './chon_buoi.js';   // 30/11: chọn buổi bằng thanh chọn ngày
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (e) => (e?.innerText || e?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 200) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  const tran = (m) => ok(document.documentElement.scrollWidth <= innerWidth + 1, `${m}: không tràn ngang (${document.documentElement.scrollWidth}/${innerWidth})`);
  window.__ERR = window.__ERR || []; window.__QT = true; window.__KT_XONG = true; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js'); const { tinhDB } = await import('../js/dinh_bien_tinh.js'); const { soSanh } = await import('../js/pages/duyet_buoi_ls.js');
    const role = new URLSearchParams(location.search).get('role');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), B = DATA.branches.slice(0, 3), bc = (i) => B[i].display_code || B[i].code;
    const E = DATA.employees.filter((e) => e.status === 'Đang làm' && e.id > 12).slice(0, 40); let id = 99000, sid = 990000;
    DATA.shift_reports = DATA.shift_reports.filter((x) => x.work_date !== day); const C = ['12:30', '17:30'], T = ['17:30', '23:00'];
    const mk = (b, shift, staff, st = 'chua') => { const n = ++id; DATA.shift_reports.push({ id: n, branch_id: B[b].id, work_date: day, shift, status: 'hoan_thanh', recon_status: st, created_by: 1, updated_at: day });
      staff.forEach(([i, source, worked, a, z, cash]) => DATA.shift_report_staff.push({ id: ++sid, report_id: n, employee_id: E[i].id, source, worked: worked ? 1 : 0, time_in: a || null, time_out: z || null, absent_reason: worked ? null : 'nghỉ', cash_paid: cash || null })); return n; };
    const L = (i, t = C) => [i, 'lich', 1, ...t], N = (i) => [i, 'lich', 0], H = (i, t = C) => [i, 'ho_tro', 1, ...t];
    // CHIỀU: quán 0 có 0 1 làm, 2 nghỉ, 3 ngoài lịch · quán 1 có 4 5 làm, 6 nghỉ · quán 2 có 7 8 làm (8 đã nhận lương tiền mặt)
    const a0 = mk(0, 'Chiều', [L(0), L(1), N(2), H(3)]), a1 = mk(1, 'Chiều', [L(4), L(5), N(6)]), a2 = mk(2, 'Chiều', [L(7), [8, 'lich', 1, ...C, 200000]]);
    // TỐI: 9 ghi có làm ở cả quán 0 (lịch) và quán 1 (ngoài lịch) · quán 2 chưa chốt · 10 nghỉ ở quán 0, làm ngoài lịch ca Chiều quán 2
    const t0 = mk(0, 'Tối', [L(9, T), N(10), L(11, T)]), t1 = mk(1, 'Tối', [L(12, T), H(9, T), N(13)]);
    DATA.shift_report_staff.push({ id: ++sid, report_id: a2, employee_id: E[10].id, source: 'ho_tro', worked: 1, time_in: C[0], time_out: C[1] });
    // SÁNG (đã duyệt): quán 0 — 15 BỎ CA, 16 ngoài lịch nhận ca, x2 · quán 1 — 18 nghỉ, 17 (trong lịch) nhận ca, không x2 · 19 làm thêm không thay ai
    const S1 = ['06:45', '12:30'], m0 = mk(0, 'Sáng', [L(14, S1), N(15), H(16, S1)], 'hoan_thanh'), m1 = mk(1, 'Sáng', [L(17, S1), N(18), H(19, S1)], 'hoan_thanh');
    DATA.shift_covers.push({ id: 96001, report_id: m0, absent_id: E[15].id, helper_id: E[16].id, helper_name: null, reason: 'bo_ca', hours: 5.75, x2: true, fine: 200000, deduct_hours: 0 }, { id: 96002, report_id: m1, absent_id: E[18].id, helper_id: E[17].id, helper_name: null, reason: 'tu_tim', hours: 5.75, x2: false, fine: 0, deduct_hours: 0 }, { id: 96003, report_id: m1, absent_id: null, helper_id: E[19].id, helper_name: null, reason: 'thieu_lich', hours: 5.75, x2: true, fine: 0, deduct_hours: 0 });
    DATA.cover_reviews[m0] = { set_at: day, ok_at: day }; DATA.cover_reviews[m1] = { set_at: day, ok_at: day };
    const wd = (new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7; DATA.staffing_requirements = (DATA.staffing_requirements || []).filter((x) => !B.some((b) => b.id === x.branch_id)).concat([[0, 'Chiều', 4], [1, 'Chiều', 2], [2, 'Chiều', 3], [0, 'Tối', 2], [1, 'Tối', 3]].map(([b, s, n], i) => ({ id: 9000 + i, branch_id: B[b].id, weekday: wd, shift: s, role: 'Pha chế', required_count: n })));
    const st = async (x) => (await rpc('app_cv_get', { p_id: x })).state, LOG = (n) => window.__LOG.filter((x) => x[1] === n);
    const P = '#db-x2', mo = async (q, sel) => { location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/duyet-buoi' + q; await wait(sel, 250); await sleep(700); };
    const buoi = (sh) => mo(`?ca=${encodeURIComponent(`${day}|${sh}`)}`, `${P} .x2p-board`);
    const col = (b) => $(`${P} .x2p-col[data-col="${B[b].id}"]`), row = (b, i) => $(`.x2p-pp[data-emp="${E[i].id}"]`, col(b)), K = () => $(`${P} .dbs`);
    const sua = async (b, i) => { row(b, i).querySelector('[data-st]').click(); await wait(() => K(), 60); await sleep(250); };
    const dien = async (k, v, n = 0) => {   // 30/12 (anh Tiến chốt khung Đổi cơ sở gọn): ô Đổi với ai mở bằng nút, không còn ô Lý do sửa (web tự ghi "Quản lý sửa lịch")
      if (k === 'voi' && !$('[data-k="voi"]', K()) && $('[data-voimo]', K())) { $('[data-voimo]', K()).click(); await sleep(150); }
      if (k === 'why' && !$('[data-k="why"]', K()) && $('[data-w="2"][aria-pressed="true"]', K())) return;
      const x = $$(`[data-k="${k}"]`, K())[n]; if (x.type === 'checkbox') { if (x.checked !== v) x.click(); } else { x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); } await sleep(120); };
    const bam = async (sel, ms = 150) => { $(sel, K()).click(); await sleep(ms); }, err = () => txt($('.dbs-e:not([hidden])', K())), msg = () => txt($(`${P} #x2p-msg`));
    const eff = (rid, i) => DATA.shift_report_staff.some((x) => x.report_id === rid) && (rpc('app_ca_recon', { p_id: rid }).then((R) => ((R?.data?.staff) || DATA.shift_report_staff.filter((x) => x.report_id === rid)).find((x) => Number(x.employee_id) === E[i].id)));
    const cvs = (rid) => DATA.shift_covers.filter((x) => x.report_id === rid);

    if (role === 'ql') {
      await mo('', '#root .card, #root h1'); ok(!$('#db-page'), 'q1. quản lý cơ sở không vào được tab');
      let n = 0; for (const [f, a] of [['app_cv_thang', { p_month: day.slice(0, 7) }], ['app_cv_buoi', { p_date: day }], ['app_cv_lich_su', { p_month: day.slice(0, 7) }]]) try { await rpc(f, a); } catch (_) { n++; } ok(n === 3, 'q2. ba hàm xem bị chặn');
      location.hash = `#/quan-ly/nghi-lam-thay?tab=cho&ca=${encodeURIComponent(`${day}|Chiều`)}`; await sleep(2500); ok(!/nghi-lam-thay/.test(location.hash) && !$('.x2p-board') && !$('.dbx') && !$('.x2p-nhan'), 'q3. tab cũ đã bỏ với quản lý cơ sở: không bảng, không định biên, không nhãn');
      out.push({ route: 'duyệt theo buổi ba nút', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] }); return;
    }
    // ---- phần tính
    const D = (need, co) => tinhDB({ need, ca_in: '12:30', ca_out: '17:30', co: co.map(([i, o], k) => [k, i, o]) }), full = ['12:30', '17:30'];
    ok(D(2, [full, full]).st === 'du' && D(2, [full]).st === 'thieu' && D(1, [full, full]).st === 'thua', 't1. định biên: đủ, thiếu, thừa');
    { const x = D(2, [full, ['12:30', '17:00']]), y = D(2, [full, ['12:30', '16:59']]), z = D(2, [['12:30', '17:00'], ['12:30', '16:45']]); ok(x.st === 'du' && !x.segs.length && y.st === 'lech' && y.segs.length === 1 && y.segs[0].n === -1 && y.segs[0].from === 1019, 't2. lệch tới 30 phút bỏ qua, 31 phút thì báo vàng');
      ok(z.st === 'lech' && z.segs.map((g) => g.n).join() === '-1,-2', 't2b. thiếu 1 rồi thiếu 2 liền nhau, cộng 45 phút: vẫn báo, không bỏ từng đoạn ngắn'); }
    ok(D(1, [['15:00', '23:00']]).segs[0]?.to === 900 && tinhDB({ need: 1, ca_in: '17:30', ca_out: '23:00', co: [[1, '17:30', '00:30']] }).st === 'du' && tinhDB({ need: 0, co: [] }).st === 'du', 't3. FULL TIME phủ một phần, ca Tối về sau nửa đêm, chưa có giờ ca');
    ok(tinhDB({ need: 1, ca_in: '17:30', ca_out: '23:00', co: [[1, '18:30', '23:00']], phu: [[2, '12:00', '18:30']] }).st === 'du' && tinhDB({ need: 1, ca_in: '17:30', ca_out: '23:00', co: [[1, '18:30', '23:00']] }).st === 'lech' && tinhDB({ need: 1, ca_in: '17:30', ca_out: '23:00', co: [[1, '17:30', '23:00']], phu: [[2, '12:00', '18:00']] }).segs.length === 0, 't3b. giao ca: người ca trước còn ở lại thì không báo thiếu, cũng không báo thừa');
    ok(soSanh([{ absent_id: 1, reason: 'tu_tim', helper_id: 2, hours: 5, x2: true, deduct_hours: 0, fine: 0 }], [{ absent_id: 1, reason: 'nho_ql', helper_id: 2, hours: 5, x2: false, deduct_hours: 5, fine: 0 }], { 1: 'A', 2: 'B' }).join() === 'A: lý do: Tự tìm người thay → Nhờ QL tìm; người thay: B 5 giờ x2 → B 5 giờ; trừ giờ: 0 → 5', 't4. lịch sử: câu trước → sau');

    // ---- ba nút, chọn quán
    await buoi('Chiều');
    ok($$('#db-bar [data-xem]').map(txt).join('|').match(/^Cần duyệt \d+\|Tổng quan\|Lịch sử đã duyệt\|Trả tiền mặt( \d+)?$/) && $$('#db-bar [data-cs]').length >= 4, `1. bốn nút (Trả tiền mặt: tệp 233; Chốt tuần chuyển sang Đối soát lương HRM 16/12) và hàng chọn quán (${$$('#db-bar [data-xem]').map(txt).join('|')})`); tran('1b');
    ok(!$(`${P} [data-dc]`) && !$$(`${P} .cv-reason option`).some((o) => o.value === 'doi_ca') && col(0).querySelector('[data-dcs]'), '2. không còn Đổi ca, có nút Đổi cơ sở');
    ok(/^4 ?\/? ?/.test('4 / 4') && /3 \/ 4 người · thiếu 1/.test(txt($('.dbx', col(0)))) && /2 \/ 2 người · đủ định biên/.test(txt($('.dbx', col(1)))) && /3 \/ 3 người/.test(txt($('.dbx', col(2)))), `3. ô định biên từng quán (${[0, 1, 2].map((b) => txt($('.dbx', col(b)))).join(' | ')})`);
    ok(row(0, 3).matches('.nl') && /NGOÀI LỊCH/.test(txt(row(0, 3))) && !row(0, 0).querySelector('.x2p-nhan'), '4. người ngoài lịch từ phiếu có nhãn xanh ngọc, người thường không nhãn');
    row(0, 3).querySelector('[data-nhan]').click(); await sleep(100); ok(/Không có trong lịch tuần/.test(txt($('.x2p-nct', row(0, 3)))) && !$('.x2p-nct', row(0, 3)).hidden && !K(), '5. bấm nhãn mở chi tiết, không mở khung Sửa');

    // ---- khung Sửa: Đi làm
    await sua(0, 0); ok($$('.dbs [data-w]').map(txt).join('|') === '✓ Đi làm|✗ Nghỉ làm|⇄ Đổi cơ sở' && !$('[data-bo]', K()) && K().previousElementSibling === row(0, 0), '6. khung mở ngay dưới tên, ba nút; người trong lịch không có Bỏ khỏi ca'); tran('6b');
    await bam('[data-luu=""]', 300); ok(/Chưa đổi gì/.test(err()), '7. chưa đổi gì thì không lưu');
    await dien('o', '12:00'); await dien('why', 'thử'); await bam('[data-luu=""]', 300); ok(/Giờ về phải sau/.test(err()) && !LOG('app_ca_recon_save').length, '8. giờ về trước giờ đến → chặn');
    await dien('o', '17:00'); await dien('why', ''); await bam('[data-luu=""]', 300); ok(/Ghi lý do sửa/.test(err()), '9. đổi nhân sự mà thiếu lý do → chặn');
    await dien('why', 'về sớm'); await bam('[data-luu=""]', 1800); { const x = await eff(a0, 0); ok(!K() && x.time_out === '17:00' && /CHỦ SỬA/.test(txt(row(0, 0))) && row(0, 0).matches('.ql') && /Thiếu 1: 12:30–17:00 · Thiếu 2: 17:00–17:30/.test(txt($('.dbx', col(0)))), `10. đổi giờ: lưu, nhãn CHỦ SỬA, định biên đổi theo (${txt($('.dbx', col(0)))})`); }
    row(0, 0).querySelector('[data-nhan]').click(); await sleep(80); ok(/Lúc chốt ca: có làm 12:30–17:30/.test(txt($('.x2p-nct', row(0, 0)))), '11. nhãn tím ghi trước và sau');
    // Nghỉ làm, hai người thay (một đang làm, một thêm mới), x2, Lưu và duyệt
    await sua(0, 1); await bam('[data-w="0"]'); await bam('[data-luu=""]', 250); ok(/Chọn lý do nghỉ/.test(err()), '12. nghỉ mà chưa chọn lý do → chặn');
    await bam('[data-ly="nho_ql"]'); ok(/Trừ 5 giờ, cả ca theo lịch/.test(txt(K())), '13. Nhờ QL tìm báo trừ cả ca');
    await dien('hv', E[3].id); await bam('[data-hthem]'); await dien('hv', E[3].id, 1); await dien('why', 'báo ốm'); await bam('[data-luu=""]', 250); ok(/hai lần/.test(err()), '14. một người thay chọn hai lần → chặn');
    await dien('hv', E[20].id, 1); await dien('hi', '15:00'); await dien('hx', true, 1); await dien('hg', 2.5); tran('14b');
    await bam('[data-luu="duyet"]', 2500); { const c = cvs(a0); ok(/CHƯA duyệt/.test(msg()) && c.filter((x) => x.absent_id === E[1].id).length === 2 && c.find((x) => x.helper_id === E[20].id)?.x2 && c.reduce((n, x) => n + x.deduct_hours, 0) === 5 && await st(a0) === 'chua_phan_loai', `15. Lưu và duyệt khi ca còn người chưa có lý do: lưu đủ, nói CHƯA duyệt (${msg()})`); }
    ok(/CHỦ THÊM/.test(txt(row(0, 20))) && (await eff(a0, 20)).time_in === '15:00', '16. người thay mới được thêm vào ca, nhãn CHỦ THÊM');
    await sua(0, 2); ok($('[data-w="0"]', K()).getAttribute('aria-pressed') === 'true', '17. người đang nghỉ mở sẵn Nghỉ làm'); await bam('[data-ly="bo_ca"]'); ok(/Phạt 200\.000đ/.test(txt(K())) && !!$('[data-k="hv"]', K()), '18. Bỏ ca: báo phạt, VẪN chọn được người thay');
    await bam('[data-ly="tu_tim"]'); const s0 = LOG('app_ca_recon_save').length; await bam('[data-luu="duyet"]', 2500); ok(await st(a0) === 'da_duyet' && /Đã duyệt ca/.test(msg()) && LOG('app_ca_recon_save').length === s0, `19. chỉ chọn lý do: không lưu lại nhân sự, không bắt lý do sửa, duyệt xong (${msg()})`);
    { await buoi('Chiều'); const n0 = window.__LOG.length; await sua(0, 2); await bam('[data-luu="duyet"]', 2200); const g = window.__LOG.slice(n0).map((x) => x[1]).filter((x) => /save|approve|direct/.test(x)); ok(/Không có gì thay đổi, ca đã duyệt từ trước/.test(msg()) && !g.length, `19b. Lưu và duyệt mà không đổi gì: nói rõ không đổi, không ghi gì (${msg()} ${g})`); }
    // sửa ca đã duyệt: đổi lý do → duyệt lại đủ dòng
    await buoi('Chiều'); await sua(0, 2); await bam('[data-ly="ma_chay"]'); await bam('[data-luu=""]', 2200); { const c = cvs(a0); ok(await st(a0) === 'da_duyet' && c.find((x) => x.absent_id === E[2].id).reason === 'ma_chay' && c.filter((x) => x.absent_id === E[1].id).length === 2, '20. sửa ca đã duyệt: duyệt lại, dòng người khác giữ nguyên'); }
    // Thêm người + thay ai + x2 (quán 1)
    col(1).querySelector('.cv-a [data-rs="ma_chay"]').click(); await sleep(100); col(1).querySelector('[data-stadd]').click(); await wait(() => K(), 60); await sleep(300);
    { const f = $('[data-pick]', K()); ok(f && [...f.elements.emp.options].length > 1, '21. Thêm người mở cùng khung'); f.elements.emp.value = String(E[7].id); f.elements.emp.dispatchEvent(new Event('change', { bubbles: true })); await dien('why', 'quên ghi'); await bam('[data-luu=""]', 400); ok(/Trùng giờ/.test(err()), `22. thêm người đang làm quán khác → chặn trùng giờ (${err()})`);
      $('[data-pick]', K()).elements.emp.value = String(E[21].id); await bam('[data-luu=""]', 2000); ok((await eff(a1, 21))?.source === 'ho_tro' && !K(), '23. thêm người: vào ca là người ngoài lịch'); }
    await sua(1, 21); ok($('[data-bo]', K()) && !$('[data-w="2"]', K()), '24. người ngoài lịch có Bỏ khỏi ca, không có Đổi cơ sở'); await dien('cho', E[6].id); await bam('[data-luu=""]', 400); ok(/chưa có lý do/.test(err()), '25. thay người chưa có lý do nghỉ → nói rõ');
    await bam('[data-dong]'); ok(!K(), '25b. Đóng'); await sua(1, 6); await bam('[data-ly="tu_tim"]'); await bam('[data-luu=""]', 1800); await sua(1, 21); await dien('cho', E[6].id); await dien('x2', true); await bam('[data-luu=""]', 1800);
    { const c = cvs(a1); ok(c.length === 1 && c[0].absent_id === E[6].id && c[0].helper_id === E[21].id && c[0].x2 && c[0].reason === 'tu_tim', `26. chọn thay ai + x2 cho người ngoài lịch (${JSON.stringify(c.map((x) => [x.absent_id === E[6].id, x.helper_id === E[21].id, x.x2]))})`); }
    await sua(1, 21); await dien('why', 'nhầm ca'); await bam('[data-bo]', 2000); ok(!(await eff(a1, 21)) && !row(1, 21), '27. Bỏ khỏi ca');

    // ---- Đổi cơ sở
    await sua(2, 8); await bam('[data-w="2"]'); ok($$('[data-toi]', K()).length === 2, '28. chỉ chọn được quán đã chốt ca này'); await bam(`[data-toi="${B[0].id}"]`); await dien('why', 'x'); await bam('[data-luu=""]', 700); ok(/lương tiền mặt/.test(err()) && !(await eff(a0, 8)), '29. đã nhận lương tiền mặt → không đổi cơ sở được'); await bam('[data-dong]');
    await sua(2, 7); await bam('[data-w="2"]'); await bam(`[data-toi="${B[1].id}"]`); ok(/Không tính nghỉ, không trừ giờ, không x2, khỏi duyệt/.test(txt(K())), '30. nói rõ đổi cơ sở không tính nghỉ'); await dien('voi', E[4].id); ok(!$('[data-k="why"]', K()), '31. khung Đổi cơ sở gọn (anh Tiến 30/12): không còn ô Lý do sửa, web tự ghi'); await dien('why', 'hai bạn đổi quán'); tran('31b');
    { const n0 = LOG('app_ca_recon_save').length, n1 = LOG('app_cv_doi_lam').length; await bam('[data-luu=""]', 3000); const x = [await eff(a2, 7), await eff(a1, 7), await eff(a1, 4), await eff(a2, 4)]; ok(!K() && !x[0].worked && x[1].worked && !x[2].worked && x[3].worked && LOG('app_cv_doi_lam').length === n1 + 1 && LOG('app_ca_recon_save').length === n0, `32. hai người đổi cho nhau: một lần lưu, hai quán (${x.map((z) => !!z?.worked).join()} · ${msg()})`); }
    ok(row(2, 7)?.dataset.mv === 'ra' && row(1, 7)?.dataset.mv === 'vao' && row(1, 4)?.dataset.mv === 'ra' && /đổi cơ sở → sang/.test(txt(row(2, 7))) && /xong ở cả/.test(msg()), '33. cả bốn dòng thành đổi cơ sở');
    // dòng nghỉ đã duyệt được bỏ khi đổi cơ sở
    { const c1 = cvs(a0).find((x) => x.absent_id === E[2].id); await sua(0, 2); await bam('[data-w="2"]'); await bam(`[data-toi="${B[2].id}"]`, 500); ok($('[data-o="nghi"]', K()).getAttribute('aria-pressed') === 'true', '33b. người đang nghỉ: Đổi cơ sở chọn sẵn Vẫn nghỉ (tệp 232)'); await bam('[data-o="lam"]'); await dien('why', 'sang quán kia'); await bam('[data-luu=""]', 3000); ok(c1 && !cvs(a0).some((x) => x.absent_id === E[2].id) && (await eff(a2, 2))?.worked, '34. người đã duyệt là nghỉ → đổi cơ sở thì bỏ dòng nghỉ'); }
    // bước sau hỏng → nói rõ
    await sua(1, 5); await bam('[data-w="0"]'); await bam('[data-ly="ma_chay"]'); await dien('why', 'thử hỏng');
    { const cu = window.__RPC_HOOK; window.__RPC_HOOK = (n) => { if (n === 'app_cv_save_one') throw new Error('mất mạng giả'); return cu?.(n); }; await bam('[data-luu=""]', 2500); window.__RPC_HOOK = cu; const x = await eff(a1, 5);
      ok(!x.worked && /Đã lưu nhân sự\. PHẦN CÒN LẠI CHƯA LƯU: mất mạng giả/.test(msg()), `35. lưu nhân sự xong mà lý do hỏng → nói rõ phần nào đã lưu (${msg()})`); }

    // ---- ca đã duyệt: ai nhận ca của ai (anh Tiến 30/11: "t muốn hiện cường x2 nhận từ hằng bỏ ca")
    await buoi('Sáng'); { const t16 = txt(row(0, 16)), t15 = txt(row(0, 15)), t17 = txt(row(1, 17)), t19 = txt(row(1, 19));
      ok(t16.includes(`x2 · nhận ca từ ${E[15].name} (bỏ ca)`) && /5,75 giờ/.test(t16) && row(0, 16).matches('.c-x2'), `57. người thay ghi rõ x2, nhận ca từ ai, vì sao (${t16})`);
      ok(/Bỏ ca/.test(t15) && t15.includes(`${E[16].name} nhận ca, x2`), `58. người bỏ ca ghi rõ ai nhận ca (${t15})`);
      ok(t17.includes(`nhận ca từ ${E[18].name} (tự tìm người thay)`) && !/x2/.test(t17), `59. người trong lịch nhận ca cũng ghi rõ, không x2 thì không ghi x2 (${t17})`);
      ok(/x2/.test(t19) && !/nhận ca/.test(t19), `60. làm thêm không thay ai: không ghi nhận ca (${t19})`); tran('60b'); }
    // sửa người BỎ CA đã duyệt: người thay + x2 + phạt phải còn nguyên
    await sua(0, 15); ok($('[data-k="hv"]', K())?.value === String(E[16].id) && $('[data-k="hx"]', K())?.checked, '61. mở Sửa người bỏ ca: điền sẵn người thay và x2');
    if ($('[data-k="hg"]', K())) await dien('hg', 5); else await bam('[data-ly="bo_ca"]'); if (!$('[data-k="hg"]', K())) await bam('[data-ly="bo_ca"]'); await dien('abs', 'bỏ ca thử'); await dien('why', 'thử'); await bam('[data-luu=""]', 2400);
    { const c = cvs(m0); ok(c.length === 1 && c[0].absent_id === E[15].id && c[0].helper_id === E[16].id && c[0].x2 && c[0].reason === 'bo_ca' && Number(c[0].fine) === 200000 && Number(c[0].hours) === 5 && await st(m0) === 'da_duyet', `62. lưu xong: còn bỏ ca, người thay, x2, phạt (${JSON.stringify(c.map((x) => [x.reason, x.helper_id === E[16].id, x.x2, x.fine, x.hours]))})`); }
    // đổi một người đang làm thành bỏ ca, có người thay x2
    await sua(0, 14); await bam('[data-w="0"]'); await bam('[data-ly="bo_ca"]'); if ($('[data-k="hv"]', K())) { await dien('hv', E[22].id); await dien('hx', true); } await dien('why', 'bỏ ca'); await bam('[data-luu="duyet"]', 3000);
    { const c = cvs(m0).find((x) => x.absent_id === E[14].id); ok(c && c.reason === 'bo_ca' && c.helper_id === E[22].id && c.x2 && c.fine === 200000 && cvs(m0).some((x) => x.absent_id === E[15].id && x.helper_id === E[16].id && x.x2), '63. ghi mới bỏ ca kèm người thay x2; dòng bỏ ca cũ giữ nguyên'); }

    // ---- gợi ý (TỐI)
    await buoi('Tối'); ok(/Ghi có làm cả ở đây và ở/.test(txt($('[data-hai]', col(0)))) && !$('[data-hai]', col(1)), '36. làm hai quán cùng buổi → gợi ý đổi cơ sở, chỉ ở quán có lịch');
    ok(/Cùng ngày có làm ngoài lịch ca Chiều/.test(txt(col(0))) && new RegExp(`${bc(2)} chưa chốt ca này`).test(txt(col(1))), `37. gợi ý đổi ca buổi khác; nhắc quán chưa chốt (${txt($('.x2p-gy2', col(1)))})`); tran('37b');
    $('[data-gyt]', col(0)).click(); await sleep(200); ok($(`.cv-a[data-absent="${E[10].id}"] .cv-reason`, col(0)).value === 'tu_tim' && !$('[data-gyt]', col(0)), '38. bấm gợi ý: chọn sẵn Tự tìm người thay, chưa lưu'); ok(!cvs(t0).length, '38b. chưa lưu gì');
    $('[data-hai] [data-dcs]', col(0)).click(); await wait(() => K(), 60); await sleep(250); ok($('[data-w="2"]', K()).getAttribute('aria-pressed') === 'true' && $(`[data-toi="${B[1].id}"]`, K()).matches('.on') && (await eff(t0, 9)).worked, '39. bấm gợi ý đổi cơ sở: mở khung điền sẵn, chưa đổi gì');
    await dien('why', 'theo gợi ý'); await bam('[data-luu=""]', 2500); ok(!(await eff(t0, 9)).worked && row(0, 9).dataset.mv === 'ra' && !$('[data-hai]', col(0)), '40. lưu: hết trùng, thành đổi cơ sở');

    // ---- lọc quán
    await mo(`?ca=${encodeURIComponent(`${day}|Tối`)}&cs=${B[1].id}`, `${P} .x2p-board`); ok($$(`${P} .x2p-col`).length === 1 && col(1) && !$('#x2p-buoi') && $(`#db-bar [data-cs="${B[1].id}"]`).getAttribute('aria-pressed') === 'true', '41. chọn một quán: chỉ một cột, không có Duyệt cả buổi');

    // ---- Tổng quan
    await mo('?xem=tong', '#dbt-thang'); const oT = $$('#dbt-thang [data-d]').filter((b) => b.dataset.d === day); ok(oT.length === 7 && oT.some((b) => /còn chờ/.test(b.getAttribute('aria-label'))) && oT.some((b) => b.querySelector('.dbmk')), `42. Cả tháng: đủ 7 ca của ngày, có ô còn chờ và dấu định biên (${oT.map((b) => b.getAttribute('aria-label')).join(' | ')})`); tran('42b');
    oT[0].click(); await wait('#db-ngay [data-buoi]', 200); await sleep(800); ok($$('#db-ngay [data-buoi]').length === 3 && $$('#db-ngay .x2p-col').length === 7 && !$('#db-ngay .x2p-ca') && !$('#db-ngay [data-redo]') && $('#db-ngay [data-mo]'), '43. Theo ngày: ba bảng, không có thẻ duyệt, có Mở để duyệt'); tran('43b');
    { const p = $(`#db-ngay [data-buoi="Tối"] .x2p-pp[data-emp="${E[12].id}"]`); p.querySelector('[data-st]').click(); await wait(() => $('#db-ngay .dbs'), 60); await sleep(200); await dien('o', '22:30'); await dien('why', 'về sớm'); await bam('[data-luu=""]', 2000); ok((await eff(t1, 12)).time_out === '22:30' && /SỬA/.test(txt($(`#db-ngay [data-buoi="Tối"] .x2p-pp[data-emp="${E[12].id}"]`))) && $$('#db-ngay [data-buoi]').length === 3, '44. Theo ngày: sửa được ngay tại chỗ'); }
    { const m = $('#db-ngay [data-mo]'), k = m.dataset.mo; m.click(); await wait(`${P} .x2p-ca`, 200); await sleep(500); ok(dangXem(P) === k && location.hash.includes('ca='), '45. Mở để duyệt → sang Cần duyệt đúng buổi'); }
    await mo('?xem=tong&kieu=db', '#dbt-db'); ok($$('#dbt-db [data-loc]').length === 4 && $$('#dbt-db .dbx').length > 0 && !/Pha chế|Chạy bàn/.test(txt($('#dbt-db'))), '46. Định biên: bốn nhóm, không chia Pha chế / Chạy bàn'); tran('46b');
    { $('[data-loc="lech"]').click(); await sleep(150); const n = Number(txt($('[data-loc="lech"]')).match(/\d+$/)[0]); ok($$('#dbt-db .dbx').length === n, '47. bấm nhóm lọc đúng số ca'); }
    await mo('?xem=tong&kieu=nguoi', '#dbt-nguoi'); { const bcg = await rpc('app_bang_cong', { p_month: day.slice(0, 7) }), tr = $(`#dbt-nguoi tr[data-emp="${E[1].id}"]`), o = [...tr.children].map(txt); ok(o[1] === '1' && o[3] === '1' && Number(o[6].replace(',', '.')) === Number(bcg.rows.find((x) => x.employee_id === E[1].id).deduct_hours), `48. Theo người: hai người thay vẫn là một lần nghỉ, giờ trừ khớp Bảng công (${o.join(' | ')})`); tran('48b');
      tr.querySelector('[data-nv]').click(); await wait('#dbt-nv', 150); await sleep(300); ok(/1 ca nghỉ/.test(txt($('#dbt-nv'))) && $$('#dbt-nv .dbt-row').length >= 1, '49. bấm tên → từng lần của người đó'); tran('49b'); }

    // ---- Lịch sử
    await mo('?xem=lichsu', '#dbl'); ok($$('#dbl .dbl').length >= 2 && /Duyệt lại/.test(txt($('#dbl'))) && /lý do: Tự tìm người thay → QL cho nghỉ/.test(txt($('#dbl'))), '50. Lịch sử: lần duyệt lại ghi trước → sau'); tran('50b');
    ok(/Sửa sau duyệt/.test(txt($('#dbl'))) && /bỏ dòng nghỉ/.test(txt($('#dbl'))), '51. Lịch sử: bỏ dòng nghỉ khi đổi cơ sở cũng được ghi');
    $('[data-sua]').click(); await sleep(150); ok($$('#dbl .dbl').length >= 1 && $$('#dbl .dbl').every((x) => /Duyệt lại|Sửa sau duyệt/.test(txt(x))), '52. lọc chỉ lần sửa lại'); $('[data-sua]').click(); await sleep(100);
    { const s = $('#dbl-nv'); s.value = String(E[20].id); s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150); ok($$('#dbl .dbl').length >= 1 && $$('#dbl .dbl').every((x) => txt(x).includes(E[20].name)), '53. lọc theo nhân viên'); }
    $('#dbl [data-ca]').click(); await wait(`${P} .x2p-board`, 150); await sleep(400); ok($('#db-bar [data-xem="can"]').getAttribute('aria-pressed') === 'true', '54. Mở buổi để sửa lại → sang Cần duyệt');

    // ---- máy chủ chưa có tệp 229 → tab vẫn chạy
    window.__KO229 = true; await buoi('Chiều'); ok($(`${P} .x2p-board`) && !$('.dbx') && !$('.x2p-nhan') && $(`${P} [data-st]`), '55. máy chủ chưa có tệp 229: bảng vẫn chạy, chỉ thiếu định biên và nhãn'); window.__KO229 = false;
    // ---- bỏ tab cũ (anh Tiến 30/11): menu, đường dẫn cũ, thẻ Yêu cầu duyệt, trang đối soát ca
    ok(!$$('a').some((a) => (a.getAttribute('href') || '').startsWith('#/quan-ly/nghi-lam-thay')), '56. không còn đường nào trên màn hình dẫn tới tab cũ');
    location.hash = `#/quan-ly/nghi-lam-thay?tab=cho&ca=${encodeURIComponent(`${day}|Tối`)}`; await wait(`${P} .x2p-board`, 200); await sleep(500); ok(/^#\/quan-ly\/duyet-buoi/.test(location.hash) && dangXem(P) === `${day}|Tối`, `64. đường cũ kèm buổi → đúng buổi ở tab mới (${location.hash})`);
    location.hash = `#/quan-ly/nghi-lam-thay?tab=xong&thang=${day.slice(0, 7)}`; await wait('#dbl', 200); ok($('#dbl') && /xem=lichsu/.test(location.hash), '65. đường cũ thẻ Đã duyệt → Lịch sử đã duyệt');
    { const c = DATA.shift_covers.find((x) => x.report_id === m0 && x.absent_id === E[15].id); c.complaint_absent = 'Em có báo nghỉ trước'; await mo('?xem=lichsu', '#dbl-kn'); const t = txt($('#dbl-kn'));
      ok(/1 khiếu nại chưa xem/i.test(t) && t.includes('Em có báo nghỉ trước') && t.includes(E[15].name) && $(`#dbl-kn a[href^="#/quan-ly/bao-cao?tab=bang-cong"]`), `66. Lịch sử: khiếu nại chưa xem hiện trên cùng, có đường sang Bảng công (${t})`); tran('66b');
      c.resolved_at = day; await mo('?xem=lichsu', '#dbl'); ok(!$('#dbl-kn'), '67. khiếu nại đã xem thì hết hiện'); delete c.complaint_absent; delete c.resolved_at; }
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/quan-ly/cho-duyet'; await wait('#cd-x2 .x2p-board', 250); await sleep(700); ok($('#cd-x2 [data-dcs], #cd-x2 [data-st]') && !$('#cd-x2 [data-dc]') && $('#cd-x2 .dbx'), '68. thẻ Yêu cầu duyệt dùng bảng mới (Đổi cơ sở, định biên), không còn Đổi ca'); tran('68b');
    { const N = await import('../js/nghi_thay.js'); const h = document.createElement('div'); document.body.append(h); await N.mountCover(h, { id: t0, work_date: day, shift: 'Tối' }, {}); const o = [...h.querySelectorAll('.cv-reason option')].map((x) => x.value);
      ok(o.length && !o.includes('doi_ca') && o.includes('bo_ca') && /Đổi cơ sở/.test(txt(h)) && h.querySelector('a[href^="#/quan-ly/duyet-buoi?ca="]'), `69. trang đối soát ca: không còn Đổi ca, chỉ đường sang Đổi cơ sở (${o.join()})`); h.remove(); }
  } catch (x) { r.push('LỖI ' + x.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (x.message || x)); }
  out.push({ route: 'duyệt theo buổi ba nút', title: r.filter((x) => x.startsWith('LỖI')).join(' || ') || `${r.length} ý đạt`, len: 0, errs: [...window.__ERR, ...r.filter((x) => x.startsWith('LỖI'))] });
};
