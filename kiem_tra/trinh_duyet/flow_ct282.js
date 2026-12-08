// Tệp 282 — Chốt tháng MỘT TRANG (mẫu anh Tiến duyệt 03–04/12/2026). role=chu | qlt | ql · máy tính + --phone · thêm confirm=1.
// Kiểm: thứ tự khung (việc → rút tiền → Khách nợ → Nợ nội bộ → Luân chuyển → Bảng chi → Bảng thu theo ngày → Chốt ở cuối (tệp 290: bỏ khung Không tính));
// Khách nợ (Đã thu chọn ngày + loại tiền + ca tuỳ chọn, Trừ lương, Quán chịu chỉ Chủ, Huỷ); Nợ nội bộ không chặn; một hộp Thêm (không chọn ca = ngoài ca);
// thêm vào ca nói rõ "ca tự Mở lại" + hỏi lại khi nghi trùng; khoản trong ca chưa chọn mục hiện riêng; việc ghép lương chặn Chốt tháng; Chủ xoá phiếu rút đã nhận.
// Máy chủ giả: rct_gia.js (window.__RCT: b282, no282, tm_con, trung282, stc281, log).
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

    // ----- 1. một trang, đúng thứ tự; nút chốt ở cuối
    const thuTu = ['#ct-tien', '#ct-s-rut', '#ct-s-kn', '#ct-s-nb', '#ct-s-lc', '#ct-s4', '#ct-s-thu', '#ct-s6', '#ct-chi-tiet'];
    chk(thuTu.every((s) => $(s)), 'thiếu khung: ' + thuTu.filter((s) => !$(s)).join(' '));
    chk(thuTu.every((s, i) => !i || sau($(thuTu[i - 1]), $(s))), 'thứ tự khung sai');
    chk($('#ct-s6 #ct-tien-go') && !$('#ct-tien #ct-tien-go'), 'nút Chốt tiền phải nằm ở khung cuối trang');
    chk($('#ct-tien-go')?.disabled === true && /Còn 2 việc/.test(txt('#ct-vf')), 'còn việc mà nút Chốt tiền không khoá / không nói còn mấy việc');
    chk(!!$('#ct-han') && sau($('#ct-han'), $('#ct-s-rut')), 'dòng hạn Chốt tiền phải ở đầu trang');
    chk(!$('#ct-chi-tiet').open && $('#ct-chi-tiet').querySelectorAll('.ct-sec').length === 3, 'số liệu chi tiết phải gập lại, đủ 3 khung (08/12 anh Tiến bỏ khung Chuyển khoản)');
    chk(!/①|②|③|④/.test(txt('#root')), 'còn số khung ① ② ③ ④ của bố cục cũ');

    // ----- 2. danh sách việc: khoản trong ca chưa xếp, ghép lương, nghi trùng nợ
    const vX = $('#ct-tien li[data-k=xep]'); vX.querySelector('details').open = true; await sleep(150);
    chk(/Khách đền thử/.test(txt(vX.querySelector('.ct-vl'))) && new RegExp(`ca ${c0.shift}`).test(txt(vX.querySelector('.ct-vl'))) && !/ngoài ca/.test(txt(vX.querySelector('.ct-vl'))), 'việc Xếp hạng mục không liệt kê khoản TRONG CA: ' + txt(vX.querySelector('.ct-vl')));
    chk(vX.querySelector('.ct-go-btn')?.dataset.go === 'ct-s-thu', 'nút Xử lý của Xếp hạng mục (chỉ có khoản thu) phải tới Bảng thu');
    const vG = $('#ct-tien li[data-k=ghep_luong]'); chk(vG && /Còn 2 lượt/.test(txt(vG)) && vG.classList.contains('cho'), 'thiếu việc Ghép phiếu chi lương tiền mặt (của Chủ)');
    const vT = $('#ct-tien li[data-k=trung]'); chk(vT && /2 cặp/.test(txt(vT)) && /nợ ngoài ca trùng nợ trong ca/.test(txt(vT)), 'việc nghi ghi trùng không đếm cặp nợ ngoài ca ↔ trong ca: ' + txt(vT));
    $('.ct-dup').open = true; await sleep(100); chk($$('#ct-dup-noca .ct-row').length === 1 && /Kho tổng thử/.test(txt('#ct-dup-noca')), 'khung nghi trùng thiếu nhóm nợ ngoài ca trùng nợ trong ca');
    chk($('#ct-tien li[data-k=no_khach] .ct-go-btn')?.dataset.go === 'ct-s-kn', 'nút Xử lý của Nợ khách phải tới khung Khách nợ');

    // ----- 3. (tệp 290) không còn khung Khoản không tính; khoản thu trong ca chưa chọn mục nằm ở Bảng thu › Chưa phân nhóm, có ô chọn mục
    chk(!$('#ct-s-khong') && !$('#ct-can-list'), 'còn khung Khoản không tính');
    { const hm = $$('#ct-s-thu details.ct-hm').find((d) => /Chưa phân nhóm/.test(txt(d.querySelector('summary')))); if (hm) { hm.open = true; await sleep(150); }
      chk(hm && /Khách đền thử/.test(txt(hm)) && !!hm.querySelector('select.ct-mv') && !hm.querySelector('select.ct-mv option[value="x"]'), 'khoản thu chưa chọn mục không ở Bảng thu › Chưa phân nhóm (có ô chọn mục, không còn "Không tính")'); }

    // ----- 4. Bảng thu theo ngày
    const ng = $$('#ct-s-thu details.ct-ng'); chk(ng.length >= 1 && /Doanh thu/.test(txt('#ct-s-thu .ct-ngh')), 'bảng thu theo ngày trống');
    const n1 = ng.find((x) => x.dataset.ng === c1.work_date); if (n1) { n1.open = true; await sleep(150); }
    chk(n1 && /Bán vỏ thử/.test(txt(n1)) && new RegExp(`Ca ${c1.shift}`).test(txt(n1)), 'bấm ngày không thấy từng ca + khoản thu khác');
    chk(/Cả tháng/.test(txt('#ct-s-thu .ct-ngf')) && $('#ct-add-thu') && $('#ct-add') && sau($('#ct-add'), $('#ct-add-thu')), 'bảng thu / bảng chi phải có nút thêm riêng');
    chk(/Khách đền thử/.test(txt('#ct-s-thu .ct-ngt')), 'tệp 290: khoản thu chưa chọn mục vẫn là tiền thu (không còn mặc định Không tính) — phải hiện trong bảng thu theo ngày');
    tran('bảng thu');
    // ----- 4b. (07/12) dải màu đầu khung + dòng còn việc màu đỏ
    { const bg = (e) => (e ? getComputedStyle(e).backgroundColor : ''); const trang = (c) => !c || /rgba\(0, 0, 0, 0\)|rgb\(255, 255, 255\)/.test(c);
      chk($('#ct-s-kn .ct-mk[data-m=do]') && /3 khoản/.test(txt('#ct-s-kn .ct-mkn')), 'khung Khách nợ còn nợ mà dải đầu khung không đỏ / không ghi số khoản: ' + txt('#ct-s-kn .ct-mk'));
      chk(['do', 'vang', 'xanh'].includes($('#ct-s4 .ct-mk')?.dataset.m) && $('#ct-s-rut .ct-mk') && $('#ct-s-thu .ct-mk') && $('#ct-s-nb .ct-mk[data-m=xam]') && $('#ct-s-lc .ct-mk') && $('#ct-s-phep .ct-mk[data-m=xam]'), 'thiếu dải màu đầu khung');
      const todo = $('#ct-s4 details.ct-hm.todo'); chk(!todo || !trang(bg(todo)), 'dòng Chưa phân nhóm không có nền đỏ');
      chk(!trang(bg($('#ct-s-kn .ct-no.con'))), 'dòng khách còn nợ không có nền đỏ');
      const ngDo = $$('#ct-s-thu details.ct-ng.do'); chk(ngDo.length ? $('#ct-s-thu .ct-mk[data-m=do]') && /●/.test(txt(ngDo[0].querySelector('summary'))) : $('#ct-s-thu .ct-mk[data-m=xanh]'), 'ngày có ca chưa Hoàn thành không đỏ / dải đầu khung sai');
      chk(document.documentElement.scrollWidth <= innerWidth + 1, 'trang tràn ngang: ' + document.documentElement.scrollWidth); }

    // ----- 5. Khách nợ: mỗi khoản một dòng, trạng thái, nút
    const kn = (id) => $(`#ct-s-kn [data-nid="${id}"]`);
    chk($$('#ct-s-kn .ct-no').length === 4 && /Còn 3 khoản/.test(txt('#ct-kn-con')), 'khung Khách nợ sai số dòng / số còn nợ: ' + txt('#ct-kn-con'));
    { const xg = $('#ct-s-kn details.ct-kn-xong'), thay = $$('#ct-s-kn .ct-no').filter((x) => x.checkVisibility());   // anh Tiến 04/12: khách đã trả thu gọn, còn nợ hiện
      chk(xg && !xg.open && xg.contains(kn(702)) && !xg.contains(kn(701)) && thay.length === 3 && !thay.includes(kn(702)) && /1 khoản/.test(txt(xg.querySelector('.ct-hmp'))), 'khung Khách nợ: khoản đã trả phải thu gọn, khoản còn nợ hiện: ' + thay.length + ' dòng thấy · ' + (xg ? txt(xg.querySelector('summary')) : 'không có phần thu gọn'));
      xg.querySelector('summary').click(); await sleep(150); chk(xg.open && kn(702).checkVisibility(), 'bấm phần thu gọn không mở ra khoản đã trả'); }   // để mở: các ý sau đọc chữ khoản đã xử lý (trang nhớ phần đang mở khi vẽ lại)
    chk(/đã thu/iu.test(txt(kn(702))) && kn(702).querySelector('.ct4-bothu') && !kn(702).querySelector('.ctn-thu'), 'khoản đã thu: phải ghi Đã thu + nút Bỏ thu nợ');
    chk(!!kn(701).querySelector('.ctn-thu') && !!kn(701).querySelector('.ctn-tl') && !!kn(701).querySelector('.ct4-nosua'), 'khoản còn nợ thiếu nút Đã thu / Trừ lương / Sửa');
    chk(!kn(704).querySelector('.ctn-tl'), 'nợ ngoài ca không có người làm ca để trừ lương — không hiện nút Trừ lương');
    chk(!!kn(701).querySelector('.ctn-qc') === laChu, laChu ? 'Chủ thiếu nút Quán chịu' : 'quản lý không được có nút Quán chịu');
    // Đã thu ngoài ca: ngày + loại tiền, lý do bắt buộc
    kn(704).querySelector('.ctn-thu').click(); let f = (await wait(() => dlg()?.querySelector('[name=ngay]'), 60))?.form;
    chk(f && f.ca.value === '' && f.amt.value === '30.000' && f.querySelector('[data-l=ngay]').style.display !== 'none', 'hộp Đã thu: mặc định ngoài ca, điền sẵn số, có ô ngày');
    if (f) { set(f.ngay, c0.work_date); f.querySelector('[name=pay][value=chuyen_khoan]').click(); f.requestSubmit(); await sleep(300);
      chk(/Ghi lý do/.test(txt(dlg())) && !goi('app_stc_collect').length, 'Đã thu không lý do mà vẫn gửi');
      set(f.ly_do, 'khách chuyển khoản trả'); f.requestSubmit(); await hetDlg(); await sleep(800);
      const g = goi('app_stc_collect').pop(); chk(g && g[1] === 704 && g[2].date === c0.work_date && g[2].kind === 'chuyen_khoan' && g[2].amount === 30000 && /khách chuyển khoản/.test(g[3]), 'Đã thu ngoài ca gửi sai: ' + JSON.stringify(g));
      chk(/đã thu/iu.test(txt(kn(704))) && !kn(704).querySelector('.ctn-thu'), 'thu xong dòng không đổi sang Đã thu: ' + txt(kn(704))); }
    // Đã thu ghi vào ca: báo ca tự mở lại, gửi thu_no
    kn(701).querySelector('.ctn-thu').click(); f = (await wait(() => dlg()?.querySelector('[name=ngay]'), 60))?.form;
    if (f) { chk([...f.ca.options].some((o) => o.value === String(c1.id)), 'hộp Đã thu: không chọn được ca sau ca ghi nợ');
      set(f.ca, String(c1.id)); await sleep(150);
      chk(f.querySelector('[data-l=ngay]').style.display === 'none' && f.querySelector('[data-l=ca]').style.display !== 'none' && /tự Mở lại/.test(txt(f.querySelector('[data-l=ca]'))), 'chọn ca mà không báo "ca tự Mở lại"');
      set(f.ly_do, 'nhân viên quên ghi'); f.requestSubmit(); await hetDlg(); await sleep(800);
      const g = goi('app_fin_ca_sua').filter((x) => x[2] === 'thu_no' && !x[5]).pop(); chk(g && g[1] === c1.id && g[3].debt === 701 && g[3].amount === 60000 && g[3].kind === 'tien_mat', 'Đã thu vào ca gửi sai: ' + JSON.stringify(g)); }
    // Trừ lương: hộp chọn người chịu
    if (kn(703)?.querySelector('.ctn-tl')) { kn(703).querySelector('.ctn-tl').click(); const d = await wait(() => (dlg()?.querySelector('.stc-tkp') ? dlg() : null), 80);
      chk(d && /khách không trả → trừ lương/iu.test(txt(d)) && d.querySelectorAll('[data-tlc]').length === 2, 'hộp Trừ lương không có người làm ca để chọn: ' + (d ? d.querySelectorAll('[data-tlc]').length + ' · ' + txt(d).slice(0, 160) : 'không mở') + ' · ' + txt('#saved-indicator'));
      if (d) { d.querySelector('[data-tlc="901"]').click(); await sleep(200); set(d.querySelector('[name=why]'), 'khách quỵt'); d.querySelector('form').requestSubmit(); await hetDlg(); await sleep(800);
        const g = goi('app_cn_tl').pop(); chk(g && g[1] === 703 && g[2].length === 1 && g[2][0].employee_id === 901 && g[2][0].amount === 70000, 'Trừ lương gửi sai: ' + JSON.stringify(g));
        chk(/trừ lương/i.test(txt(kn(703))), 'trừ lương xong dòng không đổi trạng thái'); } }
    // Quán chịu (chỉ Chủ) + Huỷ
    R.no282.push(no(707, 'Khách thử E', 80000, 'khach')); await go(url, '#ct-s-kn');
    if (laChu) { kn(707).querySelector('.ctn-qc').click(); f = (await wait(() => dlg()?.querySelector('[name=cat]'), 60))?.form;
      chk(f && /tính vào chi phí của tháng/.test(txt(dlg())), 'hộp Quán chịu không giải thích tính vào chi phí');
      if (f) { set(f.ly_do, 'khách đi mất'); f.requestSubmit(); await sleep(300); chk(/Chọn hạng mục/.test(txt(dlg())) && !goi('app_cn_quan_chiu').length, 'Quán chịu chưa chọn hạng mục mà vẫn gửi');
        set(f.cat, String(chiCat.id)); f.requestSubmit(); await hetDlg(); await sleep(800);
        const g = goi('app_cn_quan_chiu').pop(); chk(g && g[1] === 707 && g[2] === chiCat.id && g[3] === 'khách đi mất', 'Quán chịu gửi sai: ' + JSON.stringify(g));
        chk(/quán chịu/iu.test(txt(kn(707))) && !!kn(707).querySelector('.ctn-qchuy') && !kn(707).querySelector('.ctn-thu'), 'Quán chịu xong không có nút Huỷ Quán chịu: ' + txt(kn(707)));
        kn(707).querySelector('.ctn-qchuy').click(); f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form; set(f.ly_do, 'khách quay lại'); f.requestSubmit(); await hetDlg(); await sleep(800);
        chk(goi('app_cn_quan_chiu_huy').length === 1 && /còn nợ/iu.test(txt(kn(707))) && !!kn(707).querySelector('.ctn-thu'), 'Huỷ Quán chịu không mở lại khoản nợ: ' + txt(kn(707))); } }
    else { let loi = ''; try { await (await import('../js/sb.js')).rpc('app_cn_quan_chiu', { p_debt: 707, p_category: chiCat.id, p_reason: 'thử' }); } catch (e) { loi = e.message; } chk(/Chỉ Chủ/.test(loi), 'quản lý gọi thẳng Quán chịu mà không bị chặn'); }
    tran('khung Khách nợ');

    // ----- 6. Nợ nội bộ: theo người, không chặn; Luân chuyển
    chk($$('#ct-s-nb details.ct-nb').length === 2 && /Kho tổng thử/.test(txt('#ct-s-nb')) && /Người quen thử/.test(txt('#ct-s-nb')) && /không chặn chốt/.test(txt('#ct-s-nb')), 'khung Nợ nội bộ sai');
    chk(!/Người quen thử/.test(txt('#ct-s-kn')), 'người quen không được nằm ở Khách nợ');
    const kho = $$('#ct-s-nb details.ct-nb').find((x) => /Kho tổng thử/.test(x.textContent)); kho.open = true; await sleep(150);
    chk(!!kho.querySelector('.ctn-thu') && !!kho.querySelector('.ct4-stc') && !kho.querySelector('.ctn-qc') && !kho.querySelector('.ctn-tl'), 'nợ nội bộ: phải có Đã thu + Sửa, không có Quán chịu / Trừ lương');
    const lcR = $(`#ct-s-lc [data-n4="m:${c0.id}:lc#1"]`); chk(lcR && !$(`#ct-s-lc [data-n4="m:${c0.id}:lc#2"]`) && (!!lcR.querySelector('.ct4-lcxoa') || !!lcR.querySelector('a[href*="doi-soat"]')) && !!$('#ct-s-lc .ct4-moi[data-loai=lc]'), 'khung Luân chuyển thiếu dòng (mỗi phiếu một dòng) / nút xoá / nút thêm');
    const lcD = $$('#ct-s-lc details.ct-lcd'); const lcN = $$('#ct-s-lc [data-n4]').length;
    chk(lcR && lcR.closest('details.ct-lcd') && !lcR.closest('details.ct-lcd').open && lcD.length >= 1 && lcD.length <= lcN && lcD.every((x) => /\d{2}\/\d{2}/.test(x.querySelector('summary').textContent) && /\d+ lần/i.test(x.querySelector('summary').textContent))
      && new RegExp(`Cả tháng: ${lcN} lần`, 'i').test(txt('#ct-lc-tong')), 'khung Luân chuyển phải gộp theo ngày (dòng ngày thu gọn + tổng cả tháng): ' + $$('#ct-s-lc details.ct-lcd').length + ' · ' + txt('#ct-lc-tong') + ' · ' + $$('#ct-s-lc details.ct-lcd summary').map((x) => x.textContent.replace(/\s+/g, ' ')).join(' | '));

    // ----- 7. một hộp Thêm: không chọn ca = ngoài ca; chọn ca → báo tự mở lại + hỏi khi nghi trùng
    $('#ct-s-lc .ct4-moi').click(); f = (await wait(() => dlg()?.querySelector('#ct4-hop'), 60));
    chk(f && f.ca.value === '' && f.querySelector('[name=loai]:checked').value === 'lc' && /Ngoài ca/.test(txt(f.querySelector('#ct4-hop-gt'))), 'hộp Thêm: mặc định phải Ngoài ca + đúng loại của nút');
    if (f) { f.querySelector('[name=loai][value=chi]').click(); set(f.ca, String(c0.id)); await sleep(150); chk(/tự Mở lại/.test(txt(f.querySelector('#ct4-hop-gt'))), 'chọn ca mà hộp Thêm không báo ca tự Mở lại');
      f.requestSubmit(); f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form;
      chk(f && !!dlg().querySelector('.ct-molai') && /ca tự Mở lại/.test(txt(dlg().querySelector('.ct-molai'))), 'hộp thêm khoản vào ca không nói rõ ca tự Mở lại');
      if (f) { set(f.note, 'Mua cốc thử'); set(f.amt, '50.000'); await sleep(900);
        chk(/TỰ MỞ LẠI/.test(txt(f.querySelector('.ct-stx'))), 'khung xem trước không báo ca TỰ MỞ LẠI: ' + txt(f.querySelector('.ct-stx')));
        R.trung282 = true; hoi.length = 0; set(f.ly_do, 'quên ghi'); f.requestSubmit(); await hetDlg(); await sleep(900); R.trung282 = false;
        chk(hoi.some((m) => /đã có khoản giống/.test(m)), 'máy chủ nghi trùng mà web không hỏi lại');
        const g = goi('app_fin_ca_sua').filter((x) => x[2] === 'move' && !x[5]).pop(); chk(g && g[3].amount === -50000 && g[3].xac_nhan === true && g[1] === c0.id, 'đồng ý ghi trùng mà không gửi lại kèm xác nhận: ' + JSON.stringify(g));
        chk(R.caCho.includes(c0.id), 'thêm khoản xong ca không thành "chờ đối soát" (máy chủ giả)'); } }
    await go(url, '#ct-s4'); $$('#ct-s4 details.ct-hm').forEach((x) => { x.open = true; }); await sleep(200);
    const mvCa = $$('#ct-s4 .ct-row').find((r) => /Mua đá thử/.test(r.textContent));
    chk(mvCa && !!mvCa.querySelector('.ct-mvca') && !mvCa.querySelector('.ct-mved'), 'ca vừa tự mở lại: khoản của ca phải thành "Mở ca để sửa"');
    // hộp thêm khoản chi ngoài ca có lối sang "ghi vào ca"
    $('#ct-add').click(); f = (await wait(() => dlg()?.querySelector('#ct-vao-ca'), 60)); chk(!!f && /ngoài ca/.test(txt(dlg().querySelector('#ct-ngoai-gt'))), 'hộp Thêm khoản chi không nói ghi ngoài ca / không có lối ghi vào ca');
    if (f) { f.click(); const h = await wait(() => dlg()?.querySelector('#ct4-hop'), 60); chk(h && h.querySelector('[name=loai]:checked').value === 'chi', 'lối "ghi vào ca" không mở hộp Thêm đúng loại'); dlg()?.querySelector('[data-x]')?.click(); await hetDlg(); }
    tran('hộp Thêm');

    // ----- 8. ghép lương chặn Chốt tháng; Chủ xoá phiếu rút đã nhận
    R.dk = null; R.caCho = []; R.no282 = R.no282.filter((x) => x.grp !== 'khach'); R.chot[cn + M] = { by: 'Quản lý thử', at: '2026-12-02 10:00:00', note: null };
    R.slips.tm = [{ id: 9001, amount: 100000, status: 'da_nhan', note: '', by: 'Quản lý thử', at: '2026-12-01 09:00:00', received_by: 'Chủ', received_at: '2026-12-01 10:00:00', ca: null }]; R.slips.ck = [{ id: 9501, amount: 0, status: 'cho_nhan', note: '', by: 'Quản lý thử', at: '2026-12-01 09:00:00', ca: null }];
    await go(url, '#ct-s6');
    if (laChu) {
      chk($('#ct-close')?.disabled === true && /Còn 2 lượt/.test(txt('#ct-cho-ghep')), 'ghép lương chưa xong mà nút Chốt tháng không khoá');
      const x = $('.ct-rdel[data-nhan]'); chk(!!x, 'Chủ không có nút xoá phiếu rút đã nhận');
      if (x) { traLoi = '  '; nhap.length = 0; x.click(); await sleep(500); chk(/ĐÃ NHẬN/.test(nhap[0] || '') && R.slips.tm.length === 1, 'xoá phiếu đã nhận không lý do mà vẫn xoá');
        traLoi = 'nhận nhầm phiếu'; $('.ct-rdel[data-nhan]').click(); await sleep(900); chk(R.slips.tm.length === 0 && R.log.some((l) => l[0] === 'xoa_da_nhan' && l[2] === 'nhận nhầm phiếu'), 'Chủ ghi lý do mà không xoá được phiếu đã nhận'); }
      R.tm_con = 0; await go(url, '#ct-s6'); chk(!$('#ct-cho-ghep') && $('#ct-close') && !$('#ct-close').disabled, 'ghép lương xong mà nút Chốt tháng vẫn khoá');
    } else {
      chk(!$('#ct-close') && !$('.ct-rdel[data-nhan]') && !$('.ct4-moi') && !$('.ctn-thu') && !$('#ct-add') && !$('#ct-add-thu'), 'quản lý sau Chốt tiền còn nút sửa / xoá phiếu đã nhận');
    }
    tran('cuối trang');
  } catch (e) { fails.push('LỖI: ' + (e && e.message)); }
  if (R) Object.assign(R, { b282: false, no282: null, tm_con: undefined, trung282: false, stc281: null, dups: [], dk: null, chot: {}, caCho: [] });
  out.push({ route: `flow_ct282 ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
