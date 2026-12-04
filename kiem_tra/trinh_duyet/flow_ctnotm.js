// 04/12/2026 — Chốt tháng: khoản mượn TIỀN MẶT của ca sửa được như mượn chuyển khoản (anh Tiến: "sao có khoản k sửa được có khoản lại sửa đc" → "cách 2").
// role=chu | qlt | ql · máy tính + --phone · confirm=1. Máy chủ giả: rct_gia.js (window.__RCT: no282, stc281, cnBook, log).
// Kiểm: nợ TM của ca có Sửa · Thành khoản chi · × và gửi app_fin_ca_sua op no_sua đúng id nợ; dòng "Khách mượn – tên" không hiện lặp ở "Dòng nợ khác";
// nợ ngoài ca chỉ ghi để nhớ: sửa được (can_fix) → Sửa · × gọi app_cn_debt_fix, không sửa được → chữ nói vì sao; nợ đã thu → chữ "Bỏ thu nợ trước"; không tràn ngang.
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const txt = (el) => ((typeof el === 'string' ? $(el) : el)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const tran = (o) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${o} ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(700); tran(h); };
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const dlg = () => [...document.querySelectorAll('dialog[open]')].pop() || null;
  const hetDlg = async () => { for (let i = 0; i < 60 && dlg(); i++) await sleep(100); };
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  window.confirm = () => true;
  const R = window.__RCT;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
    const goi = (ten) => R.log.filter((x) => x[0] === ten);
    const M = '2026-11'; const cn = 1; const url = `#/quan-ly/chot-thang?cn=${cn}&thang=${M}`;
    if (role === 'ql') R.giao(cn);
    Object.assign(R, { kho: [], kho_ok: null, chot: {}, caCho: [], lech: {}, xl: {}, bu: {}, dk: null, dups: [], b282: true, trung282: false, tm_con: 0, log: [] }); R.slips = { tm: [], ck: [] };
    const { DATA } = await import('../test/data.js');
    const c0 = DATA.shift_reports.find((r) => r.branch_id === cn && r.work_date.startsWith(M) && r.status === 'hoan_thanh');
    if (!c0) throw new Error('dữ liệu mẫu thiếu ca đã Hoàn thành của tháng');
    const it = (id, book, pm, col, amount, o = {}) => ({ id, book, pm, col, amount, date: c0.work_date, src: 'x', ...o });
    R.stc281 = { items: [it(`m:${c0.id}:tm#1`, 'chi', 'tm', 'no', 555000, { ca_id: c0.id, title: 'Khách mượn – Khách TM thử', meta: 'Khách mượn tiền két (Nợ TM)' }),
      it('dc:804', 'thu', 'tm', 'no', 70000, { ca_id: c0.id, title: 'Khách trả thử' })],
      cas: [{ id: c0.id, date: c0.work_date, shift: c0.shift, done: { by: 'x', at: 'x' }, recon_money_done: true, nv_raw: { revenue: 1000000 } }], open_debts: [] };
    const no = (id, name, amount, o = {}) => ({ id, name, amount, grp: 'khach', date: c0.work_date, shift: c0.shift, report_id: c0.id, kind: 'muon', fund_out: 0, closed_at: null, collect_kind: null, close_note: null, cu: false, ...o });
    const ngoai = { report_id: null, shift: null };
    R.no282 = [no(801, 'Khách TM thử', 555000), no(802, 'Khách ngoài thử', 894000, { ...ngoai, kind: 'ck' }), no(803, 'Khách vay cũ thử', 300000, ngoai),
      no(804, 'Khách đã trả thử', 70000, { closed_at: c0.work_date + ' 20:00:00', collect_kind: 'tien_mat' })];
    R.cnBook = { rows: [{ id: 802, can_fix: true }, { id: 803, can_fix: false }] };
    await go(url, '#ct-s-kn');
    const row = (id) => $(`#ct-s-kn [data-nid="${id}"]`);

    // ----- 1. nợ TM của ca: đủ ba nút như nợ CK, không hiện lặp ở "Dòng nợ khác"
    chk(row(801)?.querySelector('.ct4-nosua') && row(801)?.querySelector('.ct4-nochi') && row(801)?.querySelector('.ct4-noxoa'), 'nợ tiền mặt của ca thiếu Sửa / Thành khoản chi / ×');
    const lap = [...document.querySelectorAll('#ct-s-nb [data-n4]')].map((e) => e.dataset.n4);
    chk(!lap.includes(`m:${c0.id}:tm#1`), 'dòng "Khách mượn" của két còn hiện lặp ở Dòng nợ khác: ' + lap.join(' '));
    row(801).querySelector('.ct4-nosua').click();
    let f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form;
    chk(f && f.amt && /555/.test(f.amt.value) && f.querySelector('[name=pay][value=tien_mat]')?.checked, 'hộp Sửa nợ TM không điền sẵn số / tiền mặt');
    if (f) { set(f.amt, '500.000'); set(f.ly_do, 'ghi nhầm số'); await sleep(700); f.requestSubmit(); await hetDlg(); await sleep(800); }
    const s = goi('app_fin_ca_sua').filter((x) => !x[5]).pop();
    chk(s && s[1] === c0.id && s[2] === 'no_sua' && s[3].debt === 801 && s[3].kind === 'muon' && s[3].amount === '500000' && s[4] === 'ghi nhầm số', 'Sửa nợ TM không gửi đúng lệnh: ' + JSON.stringify(s));
    await go(url, '#ct-s-kn');
    row(801).querySelector('.ct4-nochi').click(); f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form;
    if (f) { set(f.ly_do, 'không phải nợ'); await sleep(700); f.requestSubmit(); await hetDlg(); await sleep(800); }
    chk(goi('app_fin_ca_sua').some((x) => !x[5] && x[2] === 'no_chi' && x[3].debt === 801), 'Thành khoản chi nợ TM không gửi đúng lệnh');
    await go(url, '#ct-s-kn');

    // ----- 2. nợ ngoài ca chỉ ghi để nhớ
    const n802 = await wait(() => row(802)?.querySelector('.ctn-cnsua'), 50);
    chk(n802 && row(802).querySelector('.ctn-cnxoa'), 'nợ ngoài ca sửa được mà không có Sửa / ×');
    if (n802) { n802.click(); f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form;
      if (f) { set(f.amt, '900.000'); set(f.ly_do, 'gõ nhầm'); f.requestSubmit(); await hetDlg(); await sleep(800); }
      chk(goi('app_cn_debt_fix').some((x) => x[1] === 802 && x[2] === 900000 && x[3] === 'gõ nhầm'), 'Sửa nợ ngoài ca không gọi app_cn_debt_fix đúng số');
      await go(url, '#ct-s-kn'); const x = await wait(() => row(802)?.querySelector('.ctn-cnxoa'), 50);
      if (x) { x.click(); f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form; if (f) { set(f.ly_do, 'ghi trùng'); f.requestSubmit(); await hetDlg(); await sleep(800); } }
      chk(goi('app_cn_debt_fix').some((y) => y[1] === 802 && y[2] === null), '× nợ ngoài ca không gửi xoá');
      await go(url, '#ct-s-kn'); }
    await sleep(600);
    chk(row(803) && !row(803).querySelector('.ctn-cnsua') && /không sửa ở đây/i.test(txt(row(803))), 'nợ ngoài ca không sửa được mà không nói vì sao');

    // ----- 3. nợ đã thu: chữ nhắc Bỏ thu nợ trước (từ web 2026.12.04.3 khoản đã trả nằm trong khung thu gọn — mở ra rồi mới đọc chữ)
    { const g = row(804)?.closest('details'); if (g && !g.open) { g.open = true; await sleep(200); } }
    chk(/Bỏ thu nợ trước/i.test(txt(row(804))) && row(804).querySelector('.ct4-bothu'), 'nợ đã thu không nhắc "Bỏ thu nợ trước"');
    tran('cuối trang');
  } catch (e) { fails.push('LỖI: ' + (e && e.message)); }
  if (R) Object.assign(R, { b282: false, no282: null, tm_con: undefined, stc281: null, cnBook: null, dups: [], dk: null, chot: {}, caCho: [] });
  out.push({ route: `flow_ctnotm ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
