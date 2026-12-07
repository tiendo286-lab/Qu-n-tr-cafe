// Tệp 287 (anh Tiến 07/12/2026): ngay dưới mỗi phiếu tiền có dòng nhỏ "Ca … / Ngoài ca … · ai ghi · giờ ghi · Tiền mặt / Chuyển khoản".
// Chỉ tiền dùng ngoài ca mới ghi "Ngoài ca"; khoản của ca ghi rõ ca (bấm vào mở ca). Chỉ để hiện — không đổi số.
// A: Sổ thu chi (sổ theo ngày, xem theo loại, Cho nợ) + khung Ai còn nợ. B: Chốt tháng (Khách nợ, Luân chuyển). C: lịch Chốt ca, trang đối soát ca bước ② Tiền. role=chu|qlt|ql · máy tính + --phone. Máy chủ giả: stc_gia.js + fin_gia.js.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const wait = async (f, n = 80) => { for (let i = 0; i < n; i++) { try { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; } catch (_) { /* chờ */ } await sleep(100); } return null; };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await sleep(500); if (sel) await wait(sel); await sleep(400); };
  const fits = (o) => ok(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `không tràn ngang (${o}) ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const tx = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const U = '#/quan-ly/so-thu-chi?cn=1&thang=2026-11';
  const NOI = /^(Ca \S+ \d{2}\/\d{2}|Ngoài ca \d{2}\/\d{2})( · |$)/;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    // khoản kiểu nợ 83: nợ ghi ở ca Chiều 14/11 bằng nút "Thành nợ" (ca_id trống, máy chủ vẫn tìm ra ca)
    window.__NOI_THEM = [{ id: 'dn:83', date: '2026-11-14', ca_id: null, book: 'chi', pm: 'tm', col: 'no', amount: 52000, title: 'Khách mượn – Anh Thử', meta: 'Đã thành nợ', cat: null,
      checked: true, src: 'debt', from: null, who: 'Anh Thử', can_edit: false, noi: 'Ca Chiều 14/11', noi_ca: 202, ai: 'Chủ ghi (Chủ thử)', luc: '2026-11-14 17:48', luc_kieu: 'ghi', sua_luc: null }];

    // ---------- A1. sổ theo ngày: mọi khoản có dòng dưới, bắt đầu bằng nơi
    await go(`${U}&tab=chi`, '.stc-day');
    const its = $$('#stc-book .stc-day.open .stc-it:not(.add)').filter((i) => !i.classList.contains('void'));
    const dd = its.map((i) => tx(i.querySelector('.nt-duoi')));
    ok(its.length > 3 && dd.every((t) => NOI.test(t)), `A1. mỗi khoản Sổ chi có dòng dưới "Ca … / Ngoài ca …" (${its.length} khoản · ${dd.filter((t) => !NOI.test(t)).slice(0, 2).join(' | ')})`);
    ok(!$$('#stc-book .stc-it .stc-info').length && !$$('#stc-book .stc-it .stc-who').length, 'A1. bỏ dòng ngày · ca cũ và nhãn ai ghi cũ (không lặp ý)');
    const nv = its.find((i) => /gửi phiếu/.test(tx(i.querySelector('.nt-duoi'))));
    ok(!!nv && /^Ca \S+ \d{2}\/\d{2} · Nhân viên ghi \(.+\) · gửi phiếu \d{2}:\d{2} \d{2}\/\d{2}/.test(tx(nv.querySelector('.nt-duoi'))), `A1. khoản phiếu ca: Ca … · Nhân viên ghi (…) · gửi phiếu giờ (${tx(nv?.querySelector('.nt-duoi'))})`);
    const dien = its.find((i) => /tiền điện tháng 10/i.test(tx(i.querySelector('.stc-itt'))));
    ok(!!dien && /^Ngoài ca 18\/11 · Quản lý ghi/.test(tx(dien.querySelector('.nt-duoi'))) && !dien.querySelector('.nt-duoi a'), `A1. khoản quản lý ghi ngoài ca: "Ngoài ca 18/11", không có đường mở ca (${tx(dien?.querySelector('.nt-duoi'))})`);
    const n83 = its.find((i) => /anh thử/i.test(tx(i.querySelector('.stc-itt'))));
    const n83d = n83?.querySelector('.nt-duoi');
    ok(!!n83d && /^Ca Chiều 14\/11 · Chủ ghi \(Chủ thử\), Đã thành nợ · 17:48 14\/11 · Tiền mặt · Người nợ: Anh Thử$/.test(tx(n83d)), `A1. nợ ghi ở ca (kiểu nợ 83): đủ 4 ý + người nợ, không "Ngoài ca" (${tx(n83d)})`);
    ok(n83d?.querySelector('a')?.getAttribute('href') === '#/ca/phieu?id=202', `A1. chữ "Ca Chiều 14/11" bấm được, mở đúng ca (${n83d?.querySelector('a')?.getAttribute('href')})`);
    ok(its.every((i) => !/gửi phiếu/.test(tx(i.querySelector('.nt-duoi'))) || /^Ca /.test(tx(i.querySelector('.nt-duoi')))), 'A1. "gửi phiếu" chỉ ở khoản của ca');
    fits('Sổ chi theo ngày');

    // ---------- A2. Sổ thu: doanh thu là web tự ghi
    await go(`${U}&tab=thu`, '.stc-day');
    const dt = $$('#stc-book .stc-day.open .stc-it').find((i) => /doanh thu/i.test(tx(i.querySelector('.stc-itt'))));
    ok(!!dt && /^Ca \S+ \d{2}\/\d{2} · Web tự ghi/.test(tx(dt.querySelector('.nt-duoi'))), `A2. doanh thu: Ca … · Web tự ghi (${tx(dt?.querySelector('.nt-duoi'))})`);

    // ---------- A3. xem theo loại (Cho nợ): dòng dưới thay dòng đầu cũ
    await go(`${U}&tab=chi&cot=no`, '.stc-tabs'); await sleep(300);
    const fr = $$('#stc-book .stc-fr');
    ok(fr.length > 0 && fr.every((r) => NOI.test(tx(r.querySelector('.nt-duoi')))) && !$$('#stc-book .stc-frh').length, `A3. xem Cho nợ: mỗi khoản có dòng dưới, bỏ dòng đầu cũ (${fr.length} · ${$$('#stc-book .stc-frh').length})`);
    ok(fr.some((r) => /^Ca Chiều 14\/11/.test(tx(r.querySelector('.nt-duoi')))), 'A3. nợ kiểu nợ 83 hiện "Ca Chiều 14/11"');
    fits('xem theo loại');

    // ---------- A4. khung Ai còn nợ. Dữ liệu: 1 khoản nợ của ca (kiểu nợ 83) + 1 khoản ngoài ca + 1 khoản đã trả
    const { rpc } = await import('../js/sb.js');
    const tdy = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const ago = (n) => new Date(Date.parse(tdy) - n * 864e5).toISOString().slice(0, 10);
    await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: 1, grp: 'khach', name: 'Bàn Thử Ca', phone: '', kind: 'muon', amount: 52000, date: ago(3), note: '' } });
    await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: 1, grp: 'khach', name: 'Bàn Thử Ngoài', phone: '', kind: 'bill', amount: 30000, date: ago(2), note: '' } });
    const idTra = await rpc('app_cn_debt_save', { p_id: null, p: { branch_id: 1, grp: 'khach', name: 'Bàn Thử Trả', phone: '', kind: 'bill', amount: 20000, date: ago(2), note: '' } });
    await rpc('app_cn_collect_many', { p_ids: [idTra], p_date: tdy, p_kind: 'tien_mat', p_amount: 20000, p_note: '' });
    window.__CN_NOI = { 'Bàn Thử Ca': { noi: 'Ca Chiều 14/11', noi_ca: 202, ai: 'Chủ ghi (Chủ thử)', luc: '2026-11-14 17:48', luc_kieu: 'ghi' } };
    await go(`${U}&tab=tong&xem=no`, '#stc-no'); await sleep(300);
    const kr = $$('#stc-no .cn-g .cn-r:not(.paid):not(.cn-ph)');
    ok(kr.length > 0 && kr.every((r) => NOI.test(tx(r.querySelector('.nt-duoi')))), `A4. mỗi khoản khách nợ có dòng dưới (${kr.length} · ${kr.map((r) => tx(r.querySelector('.nt-duoi'))).slice(0, 2).join(' | ')})`);
    ok(!kr.some((r) => /QL ghi|quản lý ghi ·|ghi ở đối soát ca|từ thu chi ca/.test(tx(r.querySelector('.who small')))), 'A4. bỏ chữ nơi kiểu cũ (QL ghi / từ thu chi ca …)');
    const rCa = kr.find((r) => /bàn thử ca/i.test(tx(r))), rNg = kr.find((r) => /bàn thử ngoài/i.test(tx(r)));
    ok(/^Ca Chiều 14\/11 · Chủ ghi \(Chủ thử\) · 17:48 14\/11 · Tiền mặt$/.test(tx(rCa?.querySelector('.nt-duoi'))), `A4. nợ ghi ở ca: "Ca Chiều 14/11 · Chủ ghi · giờ · Tiền mặt" (${tx(rCa?.querySelector('.nt-duoi'))})`);
    ok(/^Ngoài ca \d{2}\/\d{2} · Quản lý ghi/.test(tx(rNg?.querySelector('.nt-duoi'))) && !rNg.querySelector('.nt-duoi a'), `A4. nợ quản lý ghi ngoài ca: "Ngoài ca …", không có đường (${tx(rNg?.querySelector('.nt-duoi'))})`);
    const lk = rCa?.querySelector('.nt-duoi a');
    ok(!!lk && /^#\/ca\/phieu\?id=\d+$/.test(lk.getAttribute('href')) && /^Ca /.test(tx(lk)), `A4. khoản nợ của ca: chữ "Ca …" mở ca (${lk?.getAttribute('href')})`);
    const pd = $$('#stc-no .cn-r.paid').filter((r) => r.querySelector('.cn-ok'));
    const tc = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();   // mục Đã trả đang gập → đọc textContent
    ok(pd.length > 0 && pd.every((r) => /✓ Trả (Ca \S+ \d{2}\/\d{2}|Ngoài ca \d{2}\/\d{2}) · .* · (Tiền mặt|Chuyển khoản)/.test(tc(r))), `A4. đã trả: "Trả Ca … / Ngoài ca … · ai thu · giờ · loại tiền" (${pd.length} · ${tc(pd[0])})`);
    fits('Ai còn nợ');
    window.__NOI_THEM = null; window.__CN_NOI = null;

    // ---------- B. Chốt tháng: khung Khách nợ (nợ của ca / nợ đã thu) và Luân chuyển. Máy chủ giả rct_gia.js (R.no282, R.stc281)
    const R = window.__RCT;
    if (role === 'ql') R.giao(1);
    Object.assign(R, { kho: [], kho_ok: null, chot: {}, caCho: [], lech: {}, xl: {}, bu: {}, dk: null, dups: [], b282: true, trung282: false, tm_con: 2, log: [] }); R.slips = { tm: [], ck: [] };
    const { DATA } = await import('../test/data.js');
    const c0 = DATA.shift_reports.find((r) => r.branch_id === 1 && r.work_date.startsWith('2026-11') && r.status === 'hoan_thanh');
    const d2 = (t) => `${t.slice(8, 10)}/${t.slice(5, 7)}`;
    const NC = { noi: `Ca ${c0.shift} ${d2(c0.work_date)}`, noi_ca: c0.id, ai: 'Nhân viên ghi (Nhân viên thử)', luc: c0.work_date + ' 22:05', luc_kieu: 'gui_phieu' };
    const N83 = { noi: 'Ca Chiều 14/11', noi_ca: 202, ai: 'Chủ ghi (Chủ thử)', luc: '2026-11-14 17:48', luc_kieu: 'ghi' };
    const itB = (id, book, pm, col, amount, o = {}) => ({ id, book, pm, col, amount, date: c0.work_date, src: 'x', ...o });
    R.stc281 = { items: [itB('dn:8301', 'chi', 'tm', 'no', 52000, { ca_id: null, date: '2026-11-14', title: 'Nợ TM: Bàn thử 83', ...N83 }),
      itB(`m:${c0.id}:lc#1`, 'chi', 'tm', 'lc', 100000, { ca_id: c0.id, title: 'Khách CK lấy tiền mặt thử', ...NC }), itB(`m:${c0.id}:lc#2`, 'thu', 'ck', 'lc', 100000, { ca_id: c0.id, title: 'Khách CK lấy tiền mặt thử', ...NC })] };
    const noB = (id, name, amount, o = {}) => ({ id, name, amount, grp: 'khach', date: c0.work_date, shift: c0.shift, report_id: c0.id, kind: 'muon', fund_out: 0, closed_at: null, collect_kind: null, close_note: null, cu: false, ...o });
    R.no282 = [noB(8301, 'Bàn thử 83', 52000, { date: '2026-11-14', shift: null, report_id: null, ...N83 }),
      noB(8302, 'Khách thử trả', 40000, { kind: 'bill', closed_at: '2026-11-20 20:00:00', collect_kind: 'tien_mat', ...NC, thu_noi: 'Ngoài ca 20/11', thu_ai: 'Quản lý ghi (Quản lý thử)', thu_luc: '2026-11-20 20:00' })];
    await go('#/quan-ly/chot-thang?cn=1&thang=2026-11', '#ct-s-kn'); await sleep(400);
    const k83 = $('#ct-s-kn .ct-no[data-nid="8301"]');
    ok(/^Ca Chiều 14\/11 · Chủ ghi \(Chủ thử\) · 17:48 14\/11 · Tiền mặt$/.test(tc(k83?.querySelector('.nt-duoi'))), `B1. Chốt tháng › Khách nợ: nợ 83 "Ca Chiều 14/11 · Chủ ghi · giờ · Tiền mặt" (${tc(k83?.querySelector('.nt-duoi'))})`);
    ok(!!k83 && !/ngoài ca/i.test(tc(k83)) && k83.querySelector('.nt-duoi a')?.getAttribute('href') === '#/ca/phieu?id=202', `B1. nợ 83 không còn chữ "ngoài ca", chữ ca mở đúng ca (${tc(k83?.querySelector('.st-meta'))})`);
    const k2 = $('#ct-s-kn .ct-no[data-nid="8302"]'); const k2d = k2 ? [...k2.querySelectorAll('.nt-duoi')].map(tc) : [];
    ok(k2d.length === 2 && k2d[0].startsWith(`Ghi nợ: ${NC.noi} · Nhân viên ghi (Nhân viên thử) · gửi phiếu`) && /^Thu nợ: Ngoài ca 20\/11 · Quản lý ghi \(Quản lý thử\) · 20:00 20\/11 · Tiền mặt$/.test(k2d[1]), `B2. nợ đã thu: hai dòng Ghi nợ / Thu nợ đủ nơi · ai · giờ (${k2d.join(' | ')})`);
    const lc = [...document.querySelectorAll('#ct-s-lc .nt-duoi')].map(tc);
    ok(lc.length > 0 && lc.every((t) => NOI.test(t)) && lc.some((t) => t.startsWith(NC.noi + ' · Nhân viên ghi')), `B3. Luân chuyển: mỗi dòng có nơi, dòng của ca ghi đúng ca (${lc.length} · ${lc.slice(0, 2).join(' | ')})`);
    fits('Chốt tháng');
    R.stc281 = null; R.no282 = null;

    // ---------- C. Chốt ca: lịch nợ trong ô ca (debtLines) + trang đối soát ca bước ② Tiền
    const { debtLines } = await import('../js/pages/chot_ca.js');
    const { str } = await import('../js/ui.js');
    const box = document.createElement('div'); box.innerHTML = str(debtLines({ tao: [{ name: 'Bàn thử', amount: 30000, kind: 'bill', paid: true, collect_kind: 'tien_mat', paid_shift: 'Tối', paid_date: '2026-11-15', thu_noi: 'Ngoài ca 20/11', thu_ai: 'Quản lý ghi (Quản lý thử)' }],
      thu: [{ name: 'Anh Thử', amount: 52000, kind: 'muon', collect_kind: 'tien_mat', from_shift: null, from_date: '2026-11-14', ...N83 }] }));
    const nl = [...box.querySelectorAll('.nl')].map(tc);
    ok(/đã trả TM Ngoài ca 20\/11/.test(nl[0] || '') && /nợ Ca Chiều 14\/11\)/.test(nl[1] || '') && !/QL ghi/.test(nl.join(' ')), `C1. lịch Chốt ca: nợ ghi ở ca hiện "nợ Ca Chiều 14/11", lần trả hiện nơi trả (${nl.join(' | ')})`);
    try { await rpc('app__test_ca_staff', { p_id: 182, p_n: 2 }); } catch (_) { /* hook cũ */ }
    await rpc('app_ds2_work_ok', { p_report: 182, p_parts: ['nhan_su', 'ban_giao', 'nhap_hang'] });
    await go('#/ca/doi-soat-moi?id=182&tab=tien', '#dsm'); await wait('[data-dsm-pane="tien"] .dsm-it'); await sleep(300);
    const wh = [...document.querySelectorAll('[data-dsm-pane="tien"] .dsm-it .dsm-who')].map(tc);
    ok(wh.length > 0 && wh.every((t) => /^Ca \S+ 18\/11 · /.test(t)), `C2. trang đối soát ca: mỗi khoản ghi "Ca … 18/11 · ai ghi · giờ" (${wh.length} · ${wh.slice(0, 2).join(' | ')})`);
    ok(wh.some((t) => /Nhân viên ghi \(.+\) · gửi phiếu \d{2}:\d{2} 18\/11/.test(t)), 'C2. khoản phiếu ca ghi "Nhân viên ghi (…) · gửi phiếu giờ"');
    fits('trang đối soát ca');
    ok(!(window.__ERR || []).length, 'lỗi trang: ' + (window.__ERR || []).join(' | ').slice(0, 300));
    if (lk) { lk.click(); await sleep(900); ok(/^#\/ca\/phieu\?id=202$/.test(location.hash), `A4. bấm chữ ca thì mở đúng ca (${location.hash})`); }   // ca 202 không có trong dữ liệu giả — chỉ xem đường
  } catch (x) { bad.push('vấp: ' + (x.stack || x.message).slice(0, 400)); }
  out.push({ route: `flow_noi287 ${role}`, title: `${good.length} đạt · ${bad.length} hỏng`, len: 0, errs: bad });
};
