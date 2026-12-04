// 04/12/2026 — tệp 284: Chốt tháng sửa / xoá được khoản nợ sinh từ phiếu "cho vay" cũ + khoản chi "Thành nợ" cũ; dòng nợ hiện đủ nội dung ngay trên dòng
// (anh Tiến: "t muốn sửa được phiếu này nữa", "dòng còn rất rộng nên hiện đủ thông tin luôn k cần phải mở mới xem đc").
// role=chu | qlt | ql · máy tính + --phone · confirm=1. Máy chủ giả: rct_gia.js (window.__RCT: no282, noThem, cnBook, log).
// Kiểm: dòng có nội dung · tiền mặt · nguồn · người ghi (không phải bấm mở); vay ngoài ca Sửa đủ số / ngày / loại tiền / nội dung → app_ct_vay_cu_sua;
// × gửi p = null; vay gắn ca chỉ sửa nội dung; Thành nợ cũ chỉ có × → app_cn_debt_fix(null); khoản máy chủ không cho sửa nói vì sao; không tràn ngang.
export default async ({ sleep, out }) => {
  const fails = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else fails.push(m); };
  const $ = (s) => document.querySelector(s); const txt = (el) => ((typeof el === 'string' ? $(el) : el)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (f, n = 100) => { for (let i = 0; i < n; i++) { const v = typeof f === 'string' ? $(f) : f(); if (v) return v; await sleep(100); } return null; };
  const tran = (o) => chk(document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, `tràn ngang ${o} ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(250); location.hash = h; await wait(sel, 300); await sleep(900); tran(h); };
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
    R.stc281 = { items: [], cas: [{ id: c0.id, date: c0.work_date, shift: c0.shift, done: { by: 'x', at: 'x' }, recon_money_done: true, nv_raw: { revenue: 1000000 } }], open_debts: [] };
    const no = (id, name, amount, grp, o = {}) => ({ id, name, amount, grp, date: '2026-11-02', shift: null, report_id: null, kind: 'muon', fund_out: 0, closed_at: null, collect_kind: null, close_note: null, cu: false, ...o });
    R.no282 = [no(901, 'Kho Tổng', 925000, 'kho'), no(902, 'Khách vay cũ thử', 325000, 'khach'), no(903, 'Người nhà thử', 100000, 'chu', { date: '2026-11-03' }),
      no(904, 'Khách thành nợ thử', 52000, 'khach', { date: '2026-11-14' }), no(905, 'Khách vay đã trả thử', 60000, 'khach')];
    const at = '2026-11-13 10:04:31';
    R.noThem = [
      { id: 901, note: 'Nhập hàng thử', by: 'Chủ', at, method: 'tien_mat', nguon: 'vay_ngoai', ca: null, ca_ten: null, sua: true, xoa: true },
      { id: 902, note: 'Đơn thử', by: 'Chủ', at, method: 'tien_mat', nguon: 'vay_ngoai', ca: null, ca_ten: null, sua: true, xoa: true },
      { id: 903, note: 'Mỳ thử', by: 'Chủ', at, method: 'tien_mat', nguon: 'vay_ca', ca: c0.id, ca_ten: 'Tối 03/11', sua: true, xoa: true },
      { id: 904, note: 'Mua nước thử', by: 'Quản lý thử', at, method: 'tien_mat', nguon: 'thanh_no', ca: c0.id, ca_ten: 'Chiều 14/11', sua: false, xoa: true },
      { id: 905, note: 'Vay đã trả', by: 'Chủ', at, method: 'tien_mat', nguon: 'vay_ngoai', ca: null, ca_ten: null, sua: false, xoa: false }];
    R.cnBook = { rows: [] };
    await go(url, '#ct-s-nb');
    const row = (id) => $(`[data-nid="${id}"]`);
    const moTen = () => document.querySelectorAll('#ct-s-nb details').forEach((d) => { d.open = true; });
    moTen(); await sleep(300);

    // ----- 1. hiện đủ nội dung ngay trên dòng (khách nợ thì dòng nằm thẳng trong khung, không phải bấm mở)
    const i902 = await wait(() => { const e = row(902)?.querySelector('.ctn-info'); return e && !e.hidden ? e : null; }, 50);
    chk(i902 && /Đơn thử/.test(txt(i902)) && /tiền mặt/.test(txt(i902)) && /phiếu cho vay cũ/.test(txt(i902)) && /ghi bởi Chủ lúc 13\/11 10:04/.test(txt(i902)), 'dòng khách vay cũ không hiện đủ nội dung: ' + txt(i902));
    chk(!row(902)?.closest('details'), 'dòng khách còn nợ lại nằm trong khung phải bấm mở');
    chk(/ca Tối 03\/11/.test(txt(row(903)?.querySelector('.ctn-info'))), 'dòng vay gắn ca không nói ca nào');
    chk(/khoản chi bấm Thành nợ · ca Chiều 14\/11/.test(txt(row(904)?.querySelector('.ctn-info'))), 'dòng Thành nợ cũ không nói nguồn / ca');

    // ----- 2. vay ngoài ca: Sửa đủ 4 ô, gửi đúng lệnh
    const s901 = await wait(() => row(901)?.querySelector('.ctn-vsua'), 50);
    chk(s901 && row(901).querySelector('.ctn-vxoa'), 'phiếu vay ngoài ca thiếu Sửa / ×');
    chk(!/không sửa ở đây/.test(txt(row(901))), 'phiếu vay ngoài ca vẫn ghi "không sửa ở đây"');
    if (s901) {
      s901.click(); let f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form;
      chk(f && /925/.test(f.amt?.value) && f.ngay?.value === '2026-11-02' && f.querySelector('[name=pay][value=tien_mat]')?.checked && f.note?.value === 'Nhập hàng thử', 'hộp Sửa phiếu vay không điền sẵn số / ngày / tiền mặt / nội dung');
      if (f) { set(f.amt, '900.000'); f.querySelector('[name=pay][value=chuyen_khoan]').click(); set(f.ly_do, 'gõ nhầm số'); await sleep(500); f.requestSubmit(); await hetDlg(); await sleep(800); }
      const g = goi('app_ct_vay_cu_sua').pop();
      chk(g && g[1] === 901 && Number(g[2]?.amount) === 900000 && g[2]?.date === '2026-11-02' && g[2]?.method === 'chuyen_khoan' && g[2]?.note === 'Nhập hàng thử' && g[3] === 'gõ nhầm số', 'Sửa phiếu vay gửi sai: ' + JSON.stringify(g));
      // thiếu lý do: không gửi
      await go(url, '#ct-s-nb'); moTen(); await sleep(300);
      (await wait(() => row(901)?.querySelector('.ctn-vsua'), 50))?.click(); f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form;
      const n0 = goi('app_ct_vay_cu_sua').length;
      if (f) { f.requestSubmit(); await sleep(500); }
      chk(dlg() && /Ghi lý do/.test(txt(dlg().querySelector('.ct-err'))) && goi('app_ct_vay_cu_sua').length === n0, 'thiếu lý do vẫn gửi / không báo');
      dlg()?.querySelector('[data-x]')?.click(); await hetDlg();
    }
    // × phiếu vay ngoài ca
    await go(url, '#ct-s-nb'); moTen(); await sleep(300);
    const x902 = await wait(() => row(902)?.querySelector('.ctn-vxoa'), 50);
    if (x902) { x902.click(); const f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form;
      chk(/xoá cả phiếu cho vay/.test(txt(dlg())), 'hộp xoá phiếu vay không nói rõ hậu quả');
      if (f) { set(f.ly_do, 'ghi nhầm'); f.requestSubmit(); await hetDlg(); await sleep(800); } }
    chk(goi('app_ct_vay_cu_sua').some((g) => g[1] === 902 && g[2] === null && g[3] === 'ghi nhầm'), '× phiếu vay ngoài ca không gửi xoá');

    // ----- 3. vay gắn ca: Sửa chỉ có nội dung
    await go(url, '#ct-s-nb'); moTen(); await sleep(300);
    const s903 = await wait(() => row(903)?.querySelector('.ctn-vsua'), 50);
    if (s903) { s903.click(); const f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form;
      chk(f && !f.amt && !f.ngay && !f.querySelector('[name=pay]') && f.note?.value === 'Mỳ thử', 'Sửa phiếu vay gắn ca không chỉ có ô nội dung');
      if (f) { set(f.note, 'Mỳ tôm'); set(f.ly_do, 'ghi rõ'); f.requestSubmit(); await hetDlg(); await sleep(800); } }
    else chk(false, 'phiếu vay gắn ca thiếu Sửa');
    chk(goi('app_ct_vay_cu_sua').some((g) => g[1] === 903 && g[2] && g[2].note === 'Mỳ tôm' && !('amount' in g[2])), 'Sửa nội dung phiếu vay gắn ca gửi sai');

    // ----- 4. Thành nợ cũ: chỉ ×, gửi app_cn_debt_fix(null)
    await go(url, '#ct-s-nb'); moTen(); await sleep(300);
    const x904 = await wait(() => row(904)?.querySelector('.ctn-vxoa'), 50);
    chk(x904 && !row(904).querySelector('.ctn-vsua'), 'Thành nợ cũ không phải chỉ có ×');
    if (x904) { x904.click(); const f = (await wait(() => dlg()?.querySelector('[name=ly_do]'), 60))?.form;
      chk(/trở lại thành khoản chi của ca Chiều 14\/11/.test(txt(dlg())), 'hộp xoá Thành nợ cũ không nói khoản trở về khoản chi');
      if (f) { set(f.ly_do, 'không phải nợ'); f.requestSubmit(); await hetDlg(); await sleep(800); } }
    chk(goi('app_cn_debt_fix').some((g) => g[1] === 904 && g[2] === null && g[3] === 'không phải nợ'), '× Thành nợ cũ không gọi app_cn_debt_fix xoá');

    // ----- 5. máy chủ không cho sửa → không nút, có chữ vì sao
    await go(url, '#ct-s-nb'); moTen(); await sleep(600);
    chk(row(905) && !row(905).querySelector('.ctn-vsua, .ctn-vxoa') && /đã có lần trả hoặc tháng đã chốt/.test(txt(row(905))), 'phiếu vay máy chủ không cho sửa mà không nói vì sao: ' + txt(row(905)));
    tran('cuối trang');
  } catch (e) { fails.push('LỖI: ' + (e && e.message)); }
  if (R) Object.assign(R, { b282: false, no282: null, noThem: null, tm_con: undefined, stc281: null, cnBook: null, dups: [], dk: null, chot: {}, caCho: [] });
  out.push({ route: `flow_vaycu ${role}`, title: `${ok} ĐẠT · ${fails.length} HỎNG`, len: 0, errs: fails });
};
