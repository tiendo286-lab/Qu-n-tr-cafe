// Rà soát giao hàng đợt 4 (22/12/2026): trang Hàng hoá — phiếu nhận KHÔNG có hoá đơn. role = chu | qlt | ql | kt, máy tính + --phone. Dữ liệu dựng trong bài, không dùng dữ liệu thật.
//  ① quản lý bấm "✓ Đúng cả ảnh" ở phiếu không hoá đơn → soát hết món trong ảnh (trước đây bấm không ăn: so với số phiếu trống = 0)
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me');
    if (!me.perms.doi_soat) { out.push({ route: 'flow_ivt_d4', title: 'bỏ qua (vai không soát hàng)', errs: [] }); return; }
    const b1 = T.branches.filter((b) => b.status === 'Đang hoạt động')[0];
    if (me.role === 'ql') { T.employee_branches = (T.employee_branches || []).filter((e) => e.employee_id !== me.employee_id); if (me.employee_id) T.employee_branches.push({ employee_id: me.employee_id, branch_id: b1.id }); window.__HH_CS_KHAC = []; }
    for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_receipt_photos', 'delivery_photo_lines', 'delivery_followups', 'hh_ticks']) T[t] = T[t] || [];
    const id = Math.max(0, ...T.delivery_invoices.map((i) => i.id)) + 700; let lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 7000;
    const d = '2026-11-12';
    T.delivery_invoices.push({ id, branch_id: b1.id, work_date: d, kind: 'khong_hd', state: 'cho_hoa_don', doc_no: null, total: null, received_at: d + ' 09:00:00', received_date: d, deliv_path: 'gh' + id + '/hd.jpg', recon_at: null, kt_at: null, created_at: d + ' 08:00:00' });
    const pid = 770000 + id; T.delivery_receipt_photos.push({ id: pid, invoice_id: id, path: 'gh' + id + '/a.jpg', created_at: d + ' 09:00:00' });
    const L = [['Chanh d4', 3], ['Ổi d4', 2]].map(([name, q], k) => { lid += 1; const l = { id: lid, invoice_id: id, sort: k, name, unit: 'Kg', qty_invoice: null, qty_received: q, qty_checked: null, checked_at: null, price: null, amount: null };
      T.delivery_lines.push(l); T.delivery_photo_lines.push({ photo_id: pid, line_id: lid }); return l; });
    await go('#/hang-hoa?thang=2026-11', '#ivt-page');
    const r = $(`.ivt-row[data-id="${id}"]`);
    check(!!r, 'Phiếu không hoá đơn có trong danh sách');
    if (r) {
      r.querySelector('.ivt-b[data-b="ql"]').click(); await sleep(400); const p3 = r.querySelector('.ivt-p[data-p="ql"]');
      const nut = p3?.querySelector('.ql-anh');
      check(!!nut && /2 món/.test(txt(nut)), `Có nút "✓ Đúng cả ảnh (2 món)" (${txt(nut)})`);
      if (nut) { nut.click(); await sleep(1500); }
      check(L.every((l) => !!l.checked_at), `Bấm "✓ Đúng cả ảnh": cả 2 món đã soát (${L.map((l) => l.name + ':' + (l.checked_at ? 'đã' : 'chưa')).join(', ')})`);
      if (window.innerWidth <= 400) check(document.documentElement.scrollWidth <= window.innerWidth + 1, 'Không tràn ngang');
    }
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.message || e)); }
  window.__HH_CS_KHAC = null;
  out.push({ route: 'flow_ivt_d4', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails, ok: seen });
};
