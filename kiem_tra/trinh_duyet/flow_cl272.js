// Tệp 272 (anh Tiến 03/12: "phiếu nào sai mở ra làm lại" → chọn lại món đúng; Kế toán, Chủ / QLT, Quản lý quán). confirm=1, index.html + test/phone.html. Dữ liệu giả.
//  Dựng: hoá đơn kho cơ sở 2 (nguồn Danh sách hàng hoá: NƯỚC CỐT SẢ, SỮA TƯƠI VINAMILK); lần nhận không hoá đơn kiểu cũ cơ sở 1: Cam thử 3 Kg, "cốt xả" 2 hộp, "sữa tươi" 2 hộp, quản lý đã đối soát.
//  role=chu / qlt / kt / ql: khung "Chọn lại món đúng" 3 món, gợi ý ("sữa tươi" → SỮA TƯƠI VINAMILK), chưa chọn thì báo; chọn → đổi tên, số giữ nguyên, lịch sử ghi;
//                           chọn trùng món đã có → báo; kế toán ghép hoá đơn kho → khớp hết, không tách hàng thừa; không tràn ngang.
//  role=nv: không có khung, gọi thẳng bị chặn.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push(l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const ngang = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  const pick = (sel, re) => { const o = [...sel.options].find((x) => x.value && re.test(x.textContent)); if (o) { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); } return !!o; };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    globalThis.__KHD_CU = true;   // dựng lần nhận không hoá đơn kiểu cũ như dữ liệu tháng 11
    const { rpc } = await import('../js/sb.js'); const { DATA: T } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const role = me.role;
    T.employee_branches = T.employee_branches || [];
    if (me.employee_id && !T.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) T.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 });
    const P0 = { ...me.perms }; const r0 = me.role;
    const asChu = async (f) => { Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true }); me.role = 'chu'; try { return await f(); } finally { me.role = r0; for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0); } };
    const ls = (id) => T.delivery_lines.filter((l) => l.invoice_id === id);
    const id = await asChu(async () => {
      await rpc('app_nh_create', { p: { branch_id: 2, doc_no: 'K272DS', ship_at: day + ' 06:00', total: 50000, lines: [
        { code: 'S1', name: 'NƯỚC CỐT SẢ', unit: 'Chai', qty: 1, price: 30000, amount: 30000 }, { code: 'V1', name: 'SỮA TƯƠI VINAMILK', unit: 'Hộp', qty: 1, price: 20000, amount: 20000 }] } });
      const r = await rpc('app_gh_receipt_save', { p_id: null, p_branch: 1, p_lines: [{ name: 'Cam thử', unit: 'Kg', qty: 3 }, { name: 'cốt xả', unit: 'hộp', qty: 2 }, { name: 'sữa tươi', unit: 'hộp', qty: 2 }], p_note: null });
      await rpc('app_gh_photo_add', { p_id: r, p_path: 'gh' + r + '/a.jpg', p_lines: ls(r).map((l) => l.id) }); await rpc('app_gh_deliv', { p_id: r, p_path: 'gh' + r + '/hd.jpg', p_note: null });
      for (const l of ls(r)) await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null }); await rpc('app_gh_recon_done', { p_id: r }); return r; });
    const lineOf = (re) => ls(id).find((l) => re.test(l.name));

    if (role === 'nv') {
      await go('#/hang-hoa?id=' + id, '#root .page-head');
      check(!$('#hh-chon'), 'Nhân viên: không có khung "Chọn lại món đúng"');
      let chan = false; try { await rpc('app_gh_chon_lai', { p_line: lineOf(/cốt xả/).id, p_key: 'S1' }); } catch (e) { chan = true; }
      check(chan && lineOf(/cốt xả/), 'Nhân viên gọi thẳng: bị chặn, món giữ nguyên');
    } else {
      await go('#/hang-hoa?id=' + id, '#hh-head'); await wait('#hh-chon', 30);
      check(!!$('#hh-chon') && all('#hh-chon .hh-ten-r').length === 3, 'Trang lần nhận cũ: khung "Chọn lại món đúng" có 3 món');
      const row = (re) => all('#hh-chon .hh-ten-r').find((x) => re.test(txt(x.querySelector('b'))));
      const g = row(/sữa tươi/)?.querySelector('optgroup[label="Gợi ý"]');
      check(!!g && /SỮA TƯƠI VINAMILK/.test(g.textContent), 'Gợi ý: "sữa tươi" → SỮA TƯƠI VINAMILK');
      row(/cốt xả/).querySelector('.hh-chon-ok').click(); await sleep(400);
      check(!$('#hh-chon-err').hidden && /Chọn/.test(txt($('#hh-chon-err'))), 'Bấm Lưu khi chưa chọn: báo chọn món');
      check(ngang(), 'Khung chọn lại không tràn ngang');
      pick(row(/cốt xả/).querySelector('select'), /NƯỚC CỐT SẢ/); row(/cốt xả/).querySelector('.hh-chon-ok').click(); await sleep(1800); await wait('#hh-chon', 30);
      const l1 = ls(id).find((l) => l.code === 'S1');
      check(!!l1 && l1.name === 'NƯỚC CỐT SẢ' && l1.unit === 'Chai' && Number(l1.qty_received) === 2 && !lineOf(/^cốt xả$/), '"cốt xả" đổi thành NƯỚC CỐT SẢ, số giữ nguyên 2');
      check(/đúng tên trong danh sách/i.test(txt(row(/NƯỚC CỐT SẢ/))), 'Món vừa chọn hiện "đúng tên trong danh sách"');
      pick(row(/sữa tươi/).querySelector('select'), /NƯỚC CỐT SẢ/); row(/sữa tươi/).querySelector('.hh-chon-ok').click(); await sleep(1500);
      check(/đã có món/.test(txt($('#hh-chon-err'))), 'Chọn trùng món đã có: báo, không đổi');
      pick(row(/sữa tươi/).querySelector('select'), /SỮA TƯƠI VINAMILK/); row(/sữa tươi/).querySelector('.hh-chon-ok').click(); await sleep(1800); await wait('#hh-head', 30);
      check(ls(id).some((l) => l.code === 'V1' && l.name === 'SỮA TƯƠI VINAMILK'), '"sữa tươi" đổi thành SỮA TƯƠI VINAMILK');
      check(T.delivery_events.filter((e) => e.invoice_id === id && e.kind === 'ghep_ten' && e.data.luc === 'chon_lai').length === 2, 'Lịch sử phiếu ghi 2 lần chọn lại');
      $('#gh-his summary')?.click(); await sleep(1500); check(/Chọn lại món đúng: "cốt xả"/i.test(txt($('#gh-his'))), 'Lịch sử phiếu hiện dòng "Chọn lại món đúng"');
      // kế toán ghép hoá đơn kho → khớp hết
      await asChu(() => rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'K272A', ship_at: day + ' 07:00', total: 170000, merge_id: id, lines: [
        { code: 'C1', name: 'Cam thử', unit: 'Kg', qty: 3, price: 30000, amount: 90000 }, { code: 'S1', name: 'NƯỚC CỐT SẢ', unit: 'Chai', qty: 2, price: 20000, amount: 40000 }, { code: 'V1', name: 'SỮA TƯƠI VINAMILK', unit: 'Hộp', qty: 2, price: 20000, amount: 40000 }] } }));
      check(ls(id).every((l) => l.qty_invoice != null && Number(l.qty_invoice) === Number(l.qty_received)) && !T.delivery_invoices.some((x) => x.split_from === id), 'Ghép hoá đơn kho: 3 món khớp, không tách hàng thừa');
      await go('#/hang-hoa?id=' + id, '#hh-head'); check(!$('#hh-chon'), 'Đã ghép hoá đơn: khung chọn lại biến mất');
    }
  } catch (e) { fails.push('LỖI ' + (e && e.stack || e)); }
  out.push({ route: 'cl272', title: seen.join(' · '), errs: fails });
};
