// 15/12/2026 (anh Tiến): phiếu giao không hoá đơn đã có ảnh nhận (chưa nhận xong) → không còn nút Sửa / huỷ; Chủ thấy nút "Xoá phiếu giao…" (app_nh_delete).
//  role=chu: có nút, bấm → phiếu biến mất. role=qlt / kt / ql: không có nút. confirm=1, máy tính + --phone. Dữ liệu giả.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s);
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push(l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const ngang = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { DATA: T } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const role = me.role;
    const P0 = { ...me.perms }; const full = () => Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true }); const back = () => { for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0); };
    const asChu = async (f) => { full(); me.role = 'chu'; try { return await f(); } finally { me.role = role; back(); } };
    await asChu(() => rpc('app_nh_create', { p: { branch_id: 2, doc_no: 'K15X0', ship_at: day + ' 06:00', total: 60000, lines: [{ code: 'W1', name: 'GIẤY WC', unit: 'Cuộn', qty: 2, price: 30000, amount: 60000 }] } }));
    const pid = await asChu(() => rpc('app_hh_khd_save', { p_id: null, p: { branch_id: 1, work_date: day, note: 'thử xoá', lines: [{ key: 'W1', qty: 5 }] } }));
    // tạo trước: chưa có ảnh → nút Sửa / huỷ, không có nút Xoá
    await go('#/hang-hoa?id=' + pid, '#hh-head');
    check(!$('#hh-pg-xoa'), 'Chưa có ảnh: không hiện nút Xoá phiếu giao (dùng Sửa / huỷ)');
    // gắn 1 ảnh nhận hàng (nhân viên bắt đầu nhận rồi bỏ dở)
    T.delivery_receipt_photos.push({ id: 990001, invoice_id: pid, path: 'gh' + pid + '/thu.jpg', created_by: me.account_id || 1, created_at: day + ' 07:00:00' });
    await go('#/hang-hoa?id=' + pid, '#hh-head');
    check(!$('#hh-sua-phieu'), 'Có ảnh: không còn nút Sửa / huỷ');
    check(ngang(), 'Trang phiếu không tràn ngang');
    if (role === 'chu') {
      check(!!$('#hh-pg-xoa'), 'Chủ: có nút Xoá phiếu giao');
      $('#hh-pg-xoa')?.click(); await sleep(2000);
      check(!T.delivery_invoices.some((x) => x.id === pid), 'Chủ bấm Xoá: phiếu đã xoá');
      check(!/[?&]id=/.test(location.hash), 'Xoá xong: về danh sách Nhận hàng hoá');
    } else {
      check(!$('#hh-pg-xoa'), 'Không phải Chủ: không có nút Xoá phiếu giao');
      check(T.delivery_invoices.some((x) => x.id === pid), 'Phiếu vẫn còn');
    }
  } catch (e) { fails.push('Lỗi: ' + (e && e.stack || e)); }
  out.push({ route: 'pgxoa', title: seen.join(' · '), errs: fails });
};
