// Tệp 281 (anh Tiến chọn 03/12): Chốt tháng SỬA HẾT thu chi — nút trên từng dòng (Thành nợ · Luân chuyển · phiếu chi CK cũ Sửa / ×),
// khoản ngoài ca Thành nợ / Luân chuyển, khung ④ Nợ · Thu nợ · Luân chuyển (Sửa / Thành khoản chi / × / Bỏ thu nợ), + Thêm vào ca, + Ngoài ca;
// mọi hộp trong ca gọi app_fin_ca_sua (xem trước p_xem + lý do bắt buộc); quản lý sau Chốt tiền không còn nút. role=chu|qlt|ql · máy tính + --phone.
// Máy chủ giả: rct_gia.js (window.__RCT: stc281, fin281, log).
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)]; const txt = (el) => ((typeof el === 'string' ? $(el) : el)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const tran = (o) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${o} ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(600); tran(h); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dlg = () => [...document.querySelectorAll('dialog[open]')].pop() || null;
  const hetDlg = async () => { for (let i = 0; i < 60 && dlg(); i++) await sleep(100); };
  const role = new URLSearchParams(location.search).get('role') || 'chu'; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const R = window.__RCT; const goi = (op, xem) => R.log.filter((x) => x[0] === 'app_fin_ca_sua' && x[2] === op && x[5] === xem);
    const M = '2026-11'; const cn = 1; const url = `#/quan-ly/chot-thang?cn=${cn}&thang=${M}`;
    if (role === 'ql') R.giao(cn);
    R.kho = []; R.kho_ok = null; R.chot = {}; R.caCho = []; R.lech = {}; R.xl = {}; R.bu = {};
    const { DATA } = await import('../test/data.js'); DATA.shift_report_moves = DATA.shift_report_moves || []; DATA.fin_move_cats = DATA.fin_move_cats || []; DATA.fin_entries = DATA.fin_entries || [];
    const caXong = DATA.shift_reports.filter((r) => r.branch_id === cn && r.work_date.startsWith(M) && r.status === 'hoan_thanh').slice(0, 2);
    if (caXong.length < 2) throw new Error('dữ liệu mẫu thiếu ca đã Hoàn thành của tháng');
    const [c0, c1] = caXong;
    caXong.forEach((r, i) => { DATA.shift_report_moves = DATA.shift_report_moves.filter((x) => x.report_id !== r.id);
      DATA.shift_report_moves.push({ id: 98100 + i * 3, report_id: r.id, kind: 'tien_mat', amount: -555000 - i * 1000, note: 'Tiền sữa chua thử' + i }, { id: 98101 + i * 3, report_id: r.id, kind: 'chuyen_khoan', amount: 48000, note: 'Thu vỏ thử' + i }); });
    const chiCat = (DATA.fin_categories || []).find((c) => c.kind === 'chi' && c.active !== 0 && !/kho tổng/i.test(c.name));
    DATA.fin_entries = DATA.fin_entries.filter((e) => e.id < 98800);
    DATA.fin_entries.push({ id: 98801, branch_id: cn, entry_date: M + '-15', kind: 'chi', category_id: chiCat?.id ?? null, note: 'Mua ghế thử', amount: 175000, pay_method: 'tien_mat' },
      { id: 98802, branch_id: cn, entry_date: c0.work_date, kind: 'chi', category_id: chiCat?.id ?? null, note: 'Tạp dề thử', amount: 2550000, pay_method: 'chuyen_khoan' });
    R.fin281 = { entries: [], bank_ca: { 'e:98802': { id: c0.id, shift: c0.shift, date: c0.work_date, out: 77, amount: 2550000 } } };
    const it = (id, book, pm, col, amount, o = {}) => ({ id, book, pm, col, amount, date: c0.work_date, src: 'x', ...o });
    R.stc281 = { items: [
      it('dn:501', 'chi', 'ck', 'no', 50000, { ca_id: c0.id, title: 'Nợ CK – Kho tổng thử', meta: 'Phiếu ca' }),
      it('dc:502', 'thu', 'tm', 'no', 30000, { ca_id: c1.id, title: 'Khách thử trả' }),
      it(`m:${c0.id}:lc#1`, 'chi', 'tm', 'lc', 100000, { ca_id: c0.id, title: 'Khách CK lấy tiền mặt thử' }), it(`m:${c0.id}:lc#2`, 'thu', 'ck', 'lc', 100000, { ca_id: c0.id, title: 'Khách CK lấy tiền mặt thử' }),
      it('t:503:chi', 'chi', 'tm', 'lc', 2500000, { title: 'Luân chuyển quỹ thử' }), it('t:503:thu', 'thu', 'ck', 'lc', 2500000, { title: 'Luân chuyển quỹ thử' }),
      it('dn:504', 'chi', 'tm', 'no', 7000, { title: 'Nợ TM: Bàn thử' }), it('dc:505', 'thu', 'tm', 'no', 9000, { title: 'Bàn thử trả' })],
      cas: caXong.map((r) => ({ id: r.id, date: r.work_date, shift: r.shift, done: { by: 'x', at: 'x' }, recon_money_done: true })),
      open_debts: [{ id: 'd:600', who: 'Khách nợ thử', kind: 'muon', amount: 50000, left: 50000, date: M + '-01', from: 'quản lý ghi' }] };
    await go(url, '#ct-s4');
    $$('#ct-s4 details.ct-hm, #ct-s-thu details.ct-hm').forEach((x) => { x.open = true; }); await sleep(200);   // tệp 282: khoản thu nằm ở Bảng thu theo ngày
    // ----- 1. khoản chi của ca: Thành nợ (xem trước + lý do), Luân chuyển
    const bNo = $('#ct-s4 .ct-mvno'); chk(!!bNo, 'khoản chi trong ca không có nút Thành nợ');
    chk($$('#ct-s4 .ct-mvlc').length >= 2, 'khoản trong ca không có nút Luân chuyển');
    const thuRow = $$('#ct-s4 .ct-row, #ct-s-thu .ct-row, #ct-s-khong .ct-row').find((r) => /Thu vỏ thử/.test(r.textContent));
    chk(thuRow && !thuRow.querySelector('.ct-mvno') && thuRow.querySelector('.ct-mvlc') && thuRow.querySelector('.ct-mvthuno'), 'khoản thu: có Thành nợ hoặc thiếu Luân chuyển / Thu nợ (tệp 291)');
    if (bNo) {
      bNo.click(); await wait(() => dlg()?.querySelector('[name=nguoi]'), 60);
      const f = dlg()?.querySelector('form'); chk(f && /Đổi khoản chi thành nợ/.test(f.textContent) && /không cần mở lại ca/.test(f.textContent), 'không mở hộp Thành nợ: ' + (f?.textContent || '').slice(0, 200));
      tran('hộp Thành nợ');
      if (f) {
        await wait(() => /Chọn người nợ/.test(txt(f.querySelector('.ct-stx'))), 30);
        chk(/Chọn người nợ/.test(txt(f.querySelector('.ct-stx'))), 'chưa chọn người mà không nhắc: ' + txt(f.querySelector('.ct-stx')));
        const op = [...f.nguoi.options].find((o) => o.value); set(f.nguoi, op?.value || '');
        await wait(() => goi('mv_no', true).length, 40);
        chk(goi('mv_no', true).length >= 1 && goi('mv_no', false).length === 0, 'không xem trước (p_xem) khi chọn người');
        await wait(() => /không đổi/.test(txt(f.querySelector('.ct-stx'))), 30);
        chk(/không đổi/.test(txt(f.querySelector('.ct-stx'))), 'xem trước sai: ' + txt(f.querySelector('.ct-stx')));
        f.requestSubmit(); await sleep(400);
        chk(dlg() && /Ghi lý do/.test(txt(dlg().querySelector('.ct-err'))) && goi('mv_no', false).length === 0, 'không bắt ghi lý do');
        set(f.ly_do, 'quán trả hộ kho'); f.requestSubmit(); await hetDlg(); await sleep(900);
        const g = goi('mv_no', false).pop();
        chk(!dlg() && g && g[3].mkey && g[3].person_id && g[3].grp && g[4] === 'quán trả hộ kho', 'gửi Thành nợ sai: ' + JSON.stringify(g));
      }
    }
    $$('#ct-s4 details.ct-hm').forEach((x) => { x.open = true; }); await sleep(200);
    const bLc = $('#ct-s4 .ct-mvlc');
    if (bLc) {
      bLc.click(); await wait(() => dlg()?.querySelector('.ct-stx'), 40); const f = dlg().querySelector('form');
      chk(/Luân chuyển TM – CK/.test(f.textContent), 'không mở hộp Luân chuyển: ' + f.textContent.slice(0, 200)); set(f.ly_do, 'khách CK lấy tiền mặt'); await sleep(600); f.requestSubmit(); await hetDlg(); await sleep(800);
      chk(goi('mv_lc', false).length === 1 && goi('mv_lc', false)[0][3].mkey, 'gửi Luân chuyển sai');
    }
    // ----- 1b. (tệp 291) khoản thu của ca → Thu nợ: chọn khoản nợ, xem trước + lý do, gửi mv_thu_no đúng khoản
    $$('#ct-s4 details.ct-hm, #ct-s-thu details.ct-hm').forEach((x) => { x.open = true; }); await sleep(200);
    const bTn = $$('.ct-mvthuno').find((b) => /Thu vỏ thử/.test(b.closest('.ct-row')?.textContent || ''));
    if (bTn) {
      bTn.click(); await wait(() => dlg()?.querySelector('[name=no]'), 40); const f = dlg().querySelector('form');
      chk(/Đổi khoản thu thành thu nợ/.test(f.textContent) && /không cần mở lại ca/.test(f.textContent) && f.no.querySelector('option[value="600"]'), 'không mở hộp Thu nợ / thiếu khoản nợ để chọn: ' + f.textContent.slice(0, 200));
      tran('hộp Thu nợ');
      set(f.ly_do, 'khách trả nợ ca trước'); f.requestSubmit(); await sleep(400);
      chk(dlg() && /Chọn khoản nợ/.test(txt(dlg().querySelector('.ct-err'))) && goi('mv_thu_no', false).length === 0, 'chưa chọn khoản nợ mà vẫn gửi');
      f.no.value = '600'; f.no.dispatchEvent(new Event('change', { bubbles: true })); await wait(() => goi('mv_thu_no', true).length, 40);
      f.requestSubmit(); await hetDlg(); await sleep(800);
      const g = goi('mv_thu_no', false).pop();
      chk(!dlg() && g && g[3].mkey && g[3].debt === 600 && g[4] === 'khách trả nợ ca trước', 'gửi Thu nợ sai: ' + JSON.stringify(g));
    } else chk(false, 'không có nút Thu nợ trên khoản thu của ca');
    // ----- 2. phiếu chi chuyển khoản cũ: Sửa (3 loại) / × — không còn khoá "Mở ca để sửa"
    $$('#ct-s4 details.ct-hm').forEach((x) => { x.open = true; }); await sleep(200);
    const ckRow = $$('#ct-s4 .ct-row').find((r) => /Tạp dề thử/.test(r.textContent));
    chk(ckRow && ckRow.querySelector('.ct-ckdoi') && ckRow.querySelector('.ct-ckdel') && !/🔒/.test(ckRow.textContent), 'phiếu chi CK cũ: chưa có Sửa / × hoặc còn khoá');
    if (ckRow?.querySelector('.ct-ckdoi')) {
      ckRow.querySelector('.ct-ckdoi').click(); await wait(() => dlg()?.querySelector('[name=loai]'), 40); const f = dlg().querySelector('form');
      chk(f.querySelectorAll('[name=loai]').length === 3, 'hộp phiếu CK cũ không đủ 3 loại');
      f.querySelector('[name=loai][value=kho]').click(); set(f.ly_do, 'trả hộ kho tổng'); await sleep(600);
      chk(f.querySelector('[data-l=chi]').style.display === 'none', 'loại Trả hộ Kho tổng vẫn hiện ô Hạng mục');
      f.requestSubmit(); await hetDlg(); await sleep(800);
      const g = goi('ck_doi', false).pop(); chk(g && g[3].out === 77 && g[3].loai === 'kho' && g[3].amount === 2550000, 'gửi sửa phiếu CK cũ sai: ' + JSON.stringify(g));
    }
    $$('#ct-s4 details.ct-hm').forEach((x) => { x.open = true; }); await sleep(200);
    const ckDel = $$('#ct-s4 .ct-row').find((r) => /Tạp dề thử/.test(r.textContent))?.querySelector('.ct-ckdel');
    if (ckDel) { ckDel.click(); await wait(() => dlg()?.querySelector('.ct-stx'), 40); const f = dlg().querySelector('form'); set(f.ly_do, 'ghi trùng'); await sleep(600); f.requestSubmit(); await hetDlg(); await sleep(800);
      chk(goi('ck_xoa', false).length === 1 && goi('ck_xoa', false)[0][3].out === 77, 'gửi xoá phiếu CK cũ sai'); }
    // ----- 3. khoản ngoài ca: Thành nợ / Luân chuyển
    $$('#ct-s4 details.ct-hm').forEach((x) => { x.open = true; }); await sleep(200);
    const enRow = () => $$('#ct-s4 .ct-row').find((r) => /Mua ghế thử/.test(r.textContent));
    chk(enRow()?.querySelector('.ct-enno') && enRow()?.querySelector('.ct-enlc'), 'khoản ngoài ca không có Thành nợ / Luân chuyển');
    if (enRow()?.querySelector('.ct-enno')) {
      enRow().querySelector('.ct-enno').click(); await wait(() => dlg()?.querySelector('[name=nguoi]'), 60); const f = dlg().querySelector('form');
      const op = [...f.nguoi.options].find((o) => o.value); set(f.nguoi, op?.value || ''); set(f.ly_do, 'cho kho mượn'); f.requestSubmit(); await hetDlg(); await sleep(800);
      const g = R.log.filter((x) => x[0] === 'app_fin_ngoai_doi' && x[2] === 'no').pop(); chk(g && g[1] === 98801 && g[3].name && g[3].grp, 'gửi Thành nợ ngoài ca sai: ' + JSON.stringify(g));
    }
    $$('#ct-s4 details.ct-hm').forEach((x) => { x.open = true; }); await sleep(200);
    if (enRow()?.querySelector('.ct-enlc')) {
      enRow().querySelector('.ct-enlc').click(); await wait(() => dlg()?.querySelector('[name=ly_do]'), 40); const f = dlg().querySelector('form');
      set(f.ly_do, 'chuyển quỹ'); f.requestSubmit(); await hetDlg(); await sleep(800);
      chk(R.log.some((x) => x[0] === 'app_fin_ngoai_doi' && x[2] === 'lc' && x[1] === 98801), 'gửi Luân chuyển ngoài ca sai');
    }
    // ----- 4. khung ④ Nợ · Thu nợ · Luân chuyển
    const S4 = $('#ct-s-nolc'); chk(!!S4, 'không có khung ④ Nợ · Thu nợ · Luân chuyển');
    if (S4) {
      chk(['dn:501', 'dc:502', `m:${c0.id}:lc#1`, 't:503:chi', 'dn:504', 'dc:505'].every((id) => $(`#ct-s-nolc [data-n4="${id}"]`)) && !$('#ct-s-nolc [data-n4="t:503:thu"]'), 'khung ④ thiếu dòng / luân chuyển hiện 2 vế');
      const row = (id) => $(`#ct-s-nolc [data-n4="${id}"]`);
      chk(row('dn:501')?.querySelector('.ct4-nosua') && row('dn:501')?.querySelector('.ct4-nochi') && row('dn:501')?.querySelector('.ct4-noxoa'), 'nợ trong ca thiếu Sửa / Thành khoản chi / ×');
      chk(row('dc:502')?.querySelector('.ct4-bothu') && row(`m:${c0.id}:lc#1`)?.querySelector('.ct4-lcxoa') && !row(`m:${c0.id}:lc#2`), 'thu nợ / luân chuyển trong ca thiếu nút hoặc luân chuyển hiện 2 dòng');
      chk(row('t:503:chi')?.querySelector('.ct4-stc') && row('dn:504')?.querySelector('.ct4-stc') && row('dc:505')?.querySelector('.ct4-bothu'), 'dòng ngoài ca thiếu nút');
      const lam = async (sel, ly, op, kiem) => { const b = $(sel); if (!b) { fails.push('không có nút ' + sel); return; }
        b.click(); await wait(() => dlg()?.querySelector('[name=ly_do]'), 40); const f = dlg().querySelector('form'); if (kiem) kiem(f);
        set(f.ly_do, ly); await sleep(600); f.requestSubmit(); await hetDlg(); await sleep(800);
        chk(goi(op, false).length >= 1, `khung ④: không gửi ${op}`); return goi(op, false).pop(); };
      let g = await lam('#ct-s-nolc [data-n4="dn:501"] .ct4-nosua', 'nhầm số', 'no_sua', (f) => set(f.amt, '60.000'));
      chk(g && g[3].debt === 501 && g[3].amount === '60000' && g[3].kind === 'ck', 'Sửa nợ trong ca gửi sai: ' + JSON.stringify(g));
      g = await lam('#ct-s-nolc [data-n4="dn:501"] .ct4-nochi', 'là chi phí', 'no_chi'); chk(g && g[3].debt === 501, 'Thành khoản chi gửi sai');
      g = await lam('#ct-s-nolc [data-n4="dn:501"] .ct4-noxoa', 'ghi nhầm', 'no_xoa'); chk(g && g[3].debt === 501, 'Xoá nợ gửi sai');
      g = await lam('#ct-s-nolc [data-n4="dc:502"] .ct4-bothu', 'chưa trả', 'bo_thu_no'); chk(g && g[1] === c1.id && g[3].debt === 502, 'Bỏ thu nợ gửi sai');
      g = await lam(`#ct-s-nolc [data-n4="m:${c0.id}:lc#1"] .ct4-lcxoa`, 'ghi nhầm', 'lc_xoa'); chk(g && g[3].mkey === 'lc#1', 'Xoá luân chuyển gửi sai');
      // + Thêm vào ca → Thu nợ (điền sẵn số), Luân chuyển
      const them = async (loai) => { $('#ct4-them').click(); await wait(() => dlg()?.querySelector('[name=ca]'), 40); const f = dlg().querySelector('form');
        set(f.ca, String(c1.id)); f.querySelector(`[name=loai][value=${loai}]`).click(); f.requestSubmit(); await wait(() => dlg()?.querySelector('[name=ly_do]'), 60); return dlg().querySelector('form'); };
      chk(!!$('#ct4-them') && !$('#ct4-ngoai') && $$('.ct4-moi').length >= 1, 'thiếu nút Thêm (tệp 282: MỘT hộp, ô Ca tuỳ chọn — không còn nút + Ngoài ca riêng)');
      if ($('#ct4-them')) {
        let f = await them('thu_no'); chk(f && f.no && f.no.options.length === 2, 'Thu nợ: danh sách nợ sai');
        set(f.no, '600'); await sleep(200); chk(f.amt.value === '50.000', 'Thu nợ không điền sẵn số nợ: ' + f.amt.value);
        set(f.ly_do, 'khách trả, nhân viên quên ghi'); await sleep(700);
        chk(/thiếu 50\.000/.test(txt(f.querySelector('.ct-stx'))), 'Thu nợ: xem trước không báo ca thiếu thêm: ' + txt(f.querySelector('.ct-stx')));
        f.requestSubmit(); await hetDlg(); await sleep(800);
        g = goi('thu_no', false).pop(); chk(g && g[1] === c1.id && g[3].debt === 600 && g[3].amount === 50000 && g[3].kind === 'tien_mat', 'Thu nợ gửi sai: ' + JSON.stringify(g));
        f = await them('lc'); set(f.amt, '200.000'); set(f.ly_do, 'khách CK lấy tiền mặt'); await sleep(600); f.requestSubmit(); await hetDlg(); await sleep(800);
        g = goi('lc_them', false).pop(); chk(g && g[3].out_kind === 'tien_mat' && g[3].amount === 200000, 'Thêm luân chuyển gửi sai: ' + JSON.stringify(g));
        f = await them('chi'); set(f.note, 'Mua đá quên ghi'); set(f.amt, '20.000'); set(f.ly_do, 'quên ghi'); await sleep(600); f.requestSubmit(); await hetDlg(); await sleep(800);
        g = goi('move', false).pop(); chk(g && g[3].amount === -20000 && g[3].note === 'Mua đá quên ghi' && !g[3].mkey, 'Thêm khoản chi vào ca gửi sai: ' + JSON.stringify(g));
        tran('khung ④');
      }
      if ($('#ct4-them')) { $('#ct4-them').click(); await wait(() => dlg()?.querySelector('[name=ca]'), 60); const f0 = dlg().querySelector('form');   // tệp 282: không chọn ca = ngoài ca (mặc định)
        chk(f0.ca.value === '' && /Ngoài ca/.test(f0.ca.options[0].textContent), 'hộp Thêm: mặc định phải là Ngoài ca');
        f0.querySelector('[name=loai][value=no]').click(); f0.requestSubmit(); await wait(() => dlg()?.querySelector('[name=ngay]'), 60); const f = dlg()?.querySelector('form');
        chk(f && f.querySelectorAll('[name=loai]').length === 3, 'hộp + Ngoài ca thiếu loại');
        if (f) { f.querySelector('[name=loai][value=lc]').click(); await sleep(150); chk(f.querySelector('[data-l=lc]').style.display !== 'none' && f.querySelector('[data-l=thu]').style.display === 'none', '+ Ngoài ca: ô theo loại không ẩn / hiện đúng'); }
        tran('hộp + Ngoài ca'); dlg()?.querySelector('[data-x]')?.click(); await hetDlg(); }
    }
    // ----- 5. quản lý sau Chốt tiền: không còn nút; Chủ vẫn còn
    R.chot[cn + M] = { by: 'Quản lý thử', at: '2026-12-02 10:00:00', note: null };
    await go(url, '#ct-s4');
    const con = !!($('#ct-s4 .ct-mvno') || $('#ct4-them') || $('#ct-s-nolc .ct4-nosua'));
    if (role === 'chu') chk(con, 'Chủ: sau Chốt tiền mất nút sửa'); else chk(!con, 'quản lý: sau Chốt tiền còn nút sửa');
    R.chot = {};
  } catch (e) { fails.push('LỖI: ' + (e && e.message)); }
  R_DON: { const R = window.__RCT; if (R) { R.stc281 = null; R.fin281 = null; } }
  out.push({ route: `flow_ct281 ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
