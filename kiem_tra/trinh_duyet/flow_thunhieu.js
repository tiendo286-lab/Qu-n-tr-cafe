// 08/12/2026 — Chốt tháng: nút Thu nợ nhiều khoản (anh Tiến: tích cả Khách nợ + Nợ nội bộ, ngoài ca, một ngày, thu đủ từng khoản).
// role=chu | qlt | ql · máy tính + --phone · thêm confirm=1. Dựng dữ liệu giống flow_ct282 (máy chủ giả rct_gia.js).
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)]; const txt = (el) => ((typeof el === 'string' ? $(el) : el)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const tran = (o) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${o} ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(700); tran(h); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dlg = () => [...document.querySelectorAll('dialog[open]')].pop() || null;
  const hetDlg = async () => { for (let i = 0; i < 60 && dlg(); i++) await sleep(100); };
  const sau = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & 4));
  const role = new URLSearchParams(location.search).get('role') || 'chu'; const laChu = role === 'chu';
  const hoi = []; window.confirm = (m) => { hoi.push(String(m)); return true; }; const nhap = []; let traLoi = 'lý do thử'; window.prompt = (m) => { nhap.push(String(m)); return traLoi; };
  const R = window.__RCT;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const goi = (ten) => R.log.filter((x) => x[0] === ten);
    const M = '2026-11'; const cn = 1; const url = `#/quan-ly/chot-thang?cn=${cn}&thang=${M}`;
    if (role === 'ql') R.giao(cn);
    Object.assign(R, { kho: [], kho_ok: null, chot: {}, caCho: [], lech: {}, xl: {}, bu: {}, dk: null, dups: [], b282: true, trung282: false, tm_con: 2, log: [] }); R.slips = { tm: [], ck: [] };
    const { DATA } = await import('../test/data.js'); DATA.shift_report_moves = DATA.shift_report_moves || []; DATA.fin_move_cats = DATA.fin_move_cats || []; DATA.fin_entries = DATA.fin_entries || [];
    const caXong = DATA.shift_reports.filter((r) => r.branch_id === cn && r.work_date.startsWith(M) && r.status === 'hoan_thanh').slice(0, 2);
    if (caXong.length < 2) throw new Error('dữ liệu mẫu thiếu ca đã Hoàn thành của tháng');
    const [c0, c1] = caXong;
    const chiCat = (DATA.fin_categories || []).find((c) => c.kind === 'chi' && c.active !== 0 && !/kho tổng/i.test(c.name));
    const thuCat = (DATA.fin_categories || []).find((c) => c.kind === 'thu' && c.active !== 0);
    DATA.shift_report_moves = DATA.shift_report_moves.filter((x) => !caXong.some((r) => r.id === x.report_id));
    DATA.fin_move_cats = DATA.fin_move_cats.filter((x) => !caXong.some((r) => r.id === x.report_id));
    DATA.shift_report_moves.push({ id: 98201, report_id: c0.id, kind: 'tien_mat', amount: -40000, note: 'Mua đá thử' }, { id: 98202, report_id: c0.id, kind: 'tien_mat', amount: 200000, note: 'Khách đền thử' },
      { id: 98203, report_id: c1.id, kind: 'tien_mat', amount: 90000, note: 'Bán vỏ thử' });
    DATA.fin_move_cats.push({ report_id: c0.id, mkey: 'tien_mat|-40000|Mua đá thử#1', category_id: chiCat?.id ?? null, excluded: 0, checked: 1 });
    if (thuCat) DATA.fin_move_cats.push({ report_id: c1.id, mkey: 'tien_mat|90000|Bán vỏ thử#1', category_id: thuCat.id, excluded: 0, checked: 1 });
    DATA.fin_entries = DATA.fin_entries.filter((e) => e.id < 98800);
    const it = (id, book, pm, col, amount, o = {}) => ({ id, book, pm, col, amount, date: c0.work_date, src: 'x', ...o });
    R.stc281 = { items: [it('dn:701', 'chi', 'tm', 'no', 60000, { ca_id: c0.id, title: 'Nợ TM – Bàn thử 5' }), it('dc:702', 'thu', 'tm', 'no', 40000, { ca_id: c1.id, title: 'Khách thử B trả' }),
      it('dn:705', 'chi', 'ck', 'no', 555000, { title: 'Nợ CK: Kho tổng thử' }),
      it(`m:${c0.id}:lc#1`, 'chi', 'tm', 'lc', 100000, { ca_id: c0.id, title: 'Khách CK lấy tiền mặt thử' }), it(`m:${c0.id}:lc#2`, 'thu', 'ck', 'lc', 100000, { ca_id: c0.id, title: 'Khách CK lấy tiền mặt thử' })],
      cas: caXong.map((r, i) => ({ id: r.id, date: r.work_date, shift: r.shift, done: { by: 'x', at: 'x' }, recon_money_done: true, nv_raw: { revenue: 1000000 + i * 500000 } })),
      open_debts: [{ id: 'd:701', who: 'Bàn thử 5', kind: 'muon', amount: 60000, left: 60000, date: c0.work_date, from: 'ca' }] };
    const no = (id, name, amount, grp, o = {}) => ({ id, name, amount, grp, date: c0.work_date, shift: c0.shift, report_id: c0.id, kind: 'muon', fund_out: 0, closed_at: null, collect_kind: null, close_note: null, cu: false, ...o });
    R.no282 = [no(701, 'Bàn thử 5', 60000, 'khach'), no(702, 'Khách thử B', 40000, 'khach', { closed_at: c1.work_date + ' 20:00:00', collect_kind: 'tien_mat' }),
      no(703, 'Khách thử C', 70000, 'khach'), no(704, 'Khách thử D', 30000, 'khach', { report_id: null, shift: null }),
      no(705, 'Kho tổng thử', 555000, 'kho', { report_id: null, shift: null, kind: 'ck' }), no(706, 'Người quen thử', 200000, 'khac', { report_id: null, shift: null })];
    R.dups = [{ date: c0.work_date, pm: 'tien_mat', amount: 555000, chi: 'Trả kho thử', no: 'Kho tổng thử' }, { date: c0.work_date, pm: 'chuyen_khoan', amount: 555000, no: 'Kho tổng thử', no_ca: { debt_id: 9, report_id: c0.id, shift: c0.shift } }];
    R.dk = { ok: false, items: [{ k: 'phieu', ten: 'Phiếu chốt ca', ok: true, n: 0, text: 'đủ', list: [] }, { k: 'ca', ten: 'Đối soát ca', ok: true, n: 0, text: 'đủ', list: [] },
      { k: 'no_khach', ten: 'Nợ khách', ok: false, n: 3, text: '3 khoản nợ khách chưa thu / chưa trừ lương', list: [{ id: 701, name: 'Bàn thử 5', amount: 60000, date: c0.work_date, shift: c0.shift }] },
      { k: 'xep', ten: 'Xếp hạng mục', ok: false, n: 1, text: '1 khoản chưa xếp', list: [{ report_id: c0.id, mkey: 'tien_mat|200000|Khách đền thử#1', date: c0.work_date, shift: c0.shift, amount: 200000, note: 'Khách đền thử' }] },
      { k: 'ngan_hang', ten: 'Tài khoản khớp ngân hàng', ok: true, n: 0, text: 'khớp', list: [] }, { k: 'lech', ten: 'Chênh lệch ca', ok: true, n: 0, text: 'không còn' }, { k: 'het', ten: 'Hết tháng', ok: true, n: 0, text: 'Tháng đã kết thúc' }] };
    await go(url, '#ct-s6');

    const kn = (id) => document.querySelector(`#ct-s-kn [data-nid="${id}"]`);
    // 08/12: phần Số liệu chi tiết bỏ khung Chuyển khoản (báo thiếu giả) + dòng đếm tiền cuối ngày
    { const ct = $('#ct-chi-tiet'); chk(ct && /Doanh thu/.test(ct.textContent) && /Khoản âm/.test(ct.textContent) && !/Chuyển khoản thực nhận|Thực nhận \(kế toán|đếm cuối ngày|ngày chưa đếm|QL đếm|Nợ phát sinh \(chưa thu\)/.test(ct.textContent), 'Số liệu chi tiết còn khung Chuyển khoản / dòng đếm cuối ngày: ' + (ct ? ct.textContent.slice(0, 200) : 'không có')); }
    const nut = () => $('#ctn-nhieu'); const chu_ = (id) => (kn(id)?.textContent || '').replace(/\s+/g, ' ');   // khoản đã thu nằm trong phần thu gọn → đọc textContent
    // ----- 1. nút ở khung Khách nợ, đếm cả nợ nội bộ còn nợ (701, 703, 704 khách + 705 kho + 706 người quen)
    chk(nut() && /\(5\)/.test(txt(nut())) && $('#ct-s-kn').contains(nut()), 'thiếu nút Thu nợ nhiều khoản (5) ở khung Khách nợ: ' + txt(nut()));
    nut().click(); let f = (await wait(() => dlg()?.querySelector('#ctn-nh-hop'), 60));
    const o = () => [...f.querySelectorAll('input[name=d]')]; const oId = (id) => o().find((x) => x.value === String(id));
    chk(f && o().length === 5 && o().every((x) => !x.checked) && /KHÁCH NỢ \(3\)/i.test(txt(f)) && /NỢ NỘI BỘ \(2\)/i.test(txt(f)) && !oId(702), 'hộp: phải có 5 khoản còn nợ, chưa tích, chia Khách nợ / Nợ nội bộ, không có khoản đã thu');
    chk(/Kho tổng/.test(txt(oId(705).closest('label'))) && /ngoài ca/i.test(txt(f)), 'dòng nợ nội bộ thiếu nhóm / hộp không nói ghi ngoài ca');
    { const hn = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10); const ky = hn.startsWith(M) ? hn : hn > `${M}-30` ? `${M}-30` : '';
      chk(f.ngay.value === ky && /Phải rút về/.test(txt('#ctn-nh-thang')), 'ngày thu mặc định phải là ngày cuối tháng đang chốt (tháng đã qua) + có dòng nhắc: ' + f.ngay.value); }
    tran('hộp Thu nợ nhiều khoản');
    f.requestSubmit(); await sleep(300); chk(/Tích ít nhất/.test(txt(dlg())) && !goi('app_stc_collect').length, 'chưa tích khoản nào mà vẫn gửi');
    // ----- 2. Chọn tất cả → tổng; bỏ một khoản → ô Chọn tất cả lưng chừng
    f.all.click(); await sleep(100);
    chk(o().every((x) => x.checked) && /5 khoản/.test(txt('#ctn-nh-tong')) && /915\.000/.test(txt('#ctn-nh-tong')), 'Chọn tất cả không tích hết / tổng sai: ' + txt('#ctn-nh-tong'));
    oId(703).click(); oId(706).click(); await sleep(100);
    chk(!f.all.checked && f.all.indeterminate && /3 khoản/.test(txt('#ctn-nh-tong')) && /645\.000/.test(txt('#ctn-nh-tong')), 'bỏ tích 2 khoản: tổng / ô Chọn tất cả sai: ' + txt('#ctn-nh-tong'));
    // ----- 3. ngày trước ngày ghi nợ bị chặn; thiếu lý do bị chặn
    const truoc = new Date(new Date(c0.work_date + 'T00:00:00Z').getTime() - 86400000).toISOString().slice(0, 10);
    set(f.ngay, truoc); set(f.ly_do, 'khách trả cuối tháng'); f.requestSubmit(); await sleep(300);
    chk(/sớm hơn ngày ghi nợ/.test(txt(dlg())) && !goi('app_stc_collect').length, 'ngày thu trước ngày ghi nợ mà vẫn gửi');
    set(f.ngay, c0.work_date); set(f.ly_do, ''); f.querySelector('[name=pay][value=chuyen_khoan]').click(); f.requestSubmit(); await sleep(300);
    chk(/Ghi lý do/.test(txt(dlg())) && !goi('app_stc_collect').length, 'thiếu lý do mà vẫn gửi');
    // ----- 4. gửi: mỗi khoản một lệnh Đã thu ngoài ca, đủ số, cùng ngày / loại tiền / lý do
    set(f.ly_do, 'khách trả cuối tháng'); f.requestSubmit(); await hetDlg(); await sleep(900);
    let g = goi('app_stc_collect');
    chk(g.length === 3 && g.map((x) => x[1]).sort().join() === '701,704,705' && g.every((x) => x[2].date === c0.work_date && x[2].kind === 'chuyen_khoan' && x[3] === 'khách trả cuối tháng')
      && g.find((x) => x[1] === 705)[2].amount === 555000 && g.find((x) => x[1] === 701)[2].amount === 60000, 'gửi sai: ' + JSON.stringify(g));
    chk(/đã thu/iu.test(chu_(701)) && /đã thu/iu.test(chu_(704)) && /còn nợ/iu.test(chu_(703)) && nut() && /\(2\)/.test(txt(nut())), 'thu xong trang không cập nhật: ' + txt(nut()));
    chk(/Đã ghi thu 3 khoản/.test(document.body.innerText), 'không báo đã ghi thu 3 khoản');
    // ----- 5. một khoản máy chủ từ chối: khoản kia vẫn ghi, báo tên khoản hỏng
    Object.freeze(R.no282.find((x) => x.id === 706)); R.log.length = 0;
    nut().click(); f = (await wait(() => dlg()?.querySelector('#ctn-nh-hop'), 60));
    f.all.click(); set(f.ngay, c0.work_date); set(f.ly_do, 'thu nốt'); f.requestSubmit(); await hetDlg(); await sleep(900);
    g = goi('app_stc_collect'); chk(g.length === 2 && /đã thu/iu.test(chu_(703)), 'lần 2: khoản 703 không được ghi khi khoản khác hỏng: ' + JSON.stringify(g));
    chk(/Đã thu 1\/2 khoản/.test(document.body.innerText) && /Chưa ghi được: Người quen thử/.test(document.body.innerText), 'không báo khoản chưa ghi được');
    chk(nut() && /\(1\)/.test(txt(nut())), 'còn 1 khoản mà nút không đếm đúng');
    tran('sau khi thu');
  } catch (e) { fails.push('LỖI: ' + (e && e.message)); }
  if (R) Object.assign(R, { b282: false, no282: null, tm_con: undefined, trung282: false, stc281: null, dups: [], dk: null, chot: {}, caCho: [] });
  out.push({ route: `flow_thunhieu ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
