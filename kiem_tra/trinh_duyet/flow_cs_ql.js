// 22/12/2026 (rà soát giao hàng, việc nhỏ — anh Tiến "ok làm luôn 3 việc nhỏ đi"): quản lý cơ sở (ql) chỉ thấy quán được giao việc hàng ở ô chọn cơ sở.
//  ① trang Hàng hoá: thẻ cơ sở chỉ còn "Tất cả" + quán được giao (danh sách phiếu vốn đã lọc như vậy — đợt 1)
//  ② Nhận hàng không hoá đơn: đường dẫn mang quán không được giao → tự về quán của mình; quán nhân viên của quản lý vẫn được (máy chủ cho nhận ở quán mình)
//  ③ Hàng giao bù: thẻ cơ sở chỉ quán được giao + quán của mình
//  ④ Tạo phiếu giao không hoá đơn: ô "Giao tới cơ sở" vẫn đủ mọi quán (Chủ có thể mở cho quản lý tạo phiếu mọi cơ sở — tệp 288; web không biết ai được mở, máy chủ tự chặn)
//  Chủ / Quản lý tổng / kế toán: thấy mọi quán như cũ. role = ql | chu | qlt | kt, máy tính + --phone. Dữ liệu dựng trong bài, không dùng dữ liệu thật.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me'); const ql = me.role === 'ql';
    if (!me.perms.doi_soat && !me.perms.ke_toan) { out.push({ route: 'flow_cs_ql', title: 'bỏ qua (vai không có trang này)', errs: [] }); return; }
    const brs = T.branches.filter((b) => b.status === 'Đang hoạt động'); const [b1, b2, b3] = brs;
    if (!b3) throw new Error('dữ liệu giả cần ít nhất 3 cơ sở');
    const code = (b) => b.display_code || b.code; const ten = (xs) => xs.map(code).join(', ');
    // quản lý: nhân viên của cơ sở 1, được giao việc hàng ở cơ sở 2; không được giao mọi cơ sở còn lại (cả cơ sở 1)
    if (ql) {
      if (!me.employee_id) throw new Error('tài khoản ql giả chưa gắn nhân viên');
      T.employee_branches = (T.employee_branches || []).filter((e) => e.employee_id !== me.employee_id); T.employee_branches.push({ employee_id: me.employee_id, branch_id: b1.id });
      window.__HH_CS_KHAC = T.branches.filter((b) => b.id !== b2.id).map((b) => b.id);
    }
    const tab = (a) => txt(a).replace(/\s*\d+$/, '');   // bỏ số đếm cạnh tên quán
    // ① trang Hàng hoá
    await go('#/hang-hoa', '#ivt-cs');
    const t1 = all('#ivt-cs a').map(tab); const w1 = ['Tất cả', ...(ql ? [b2] : brs).map(code)];
    check(t1.join('|') === w1.join('|'), `Hàng hoá: thẻ cơ sở = ${w1.join(', ')} (đang: ${t1.join(', ')})`);
    if (window.innerWidth <= 400) check(noOverflow(), 'Hàng hoá: không tràn ngang');
    // ② Nhận hàng không hoá đơn — đường dẫn mang cơ sở 3
    await go(`#/hang-hoa/nhan?nhan=moi&cn=${b3.id}`, '.gh-wrap .page-head');
    const sub = txt($('.gh-wrap .page-head .sub'));
    if (me.perms.chot_ca) check(sub.startsWith(code(ql ? b1 : b3) + ' ·'), `Nhận hàng không hoá đơn (đường dẫn cơ sở ${code(b3)}): nhận ở ${code(ql ? b1 : b3)} (đang: ${sub.slice(0, 60)})`);
    // ③ Hàng giao bù
    await go('#/hang-hoa/giao-bu', '#gb-page');
    if ($('#gb-page')) {
      const t3 = all('#gb-page .branch-tabs a').map(tab); const w3 = (ql ? [b1, b2] : brs).map(code);
      check(t3.join('|') === w3.join('|'), `Hàng giao bù: thẻ cơ sở = ${w3.join(', ')} (đang: ${t3.join(', ')})`);
      if (window.innerWidth <= 400) check(noOverflow(), 'Hàng giao bù: không tràn ngang');
    } else check(!ql, 'Quản lý mở được trang Hàng giao bù');
    // ④ Tạo phiếu giao không hoá đơn
    await go('#/hang-hoa/phieu-giao?tao=1', '#pg-cs');
    if ($('#pg-cs')) {
      const t4 = all('#pg-cs option').filter((o) => o.value).map((o) => txt(o)); const w4 = brs;
      check(t4.length === w4.length && w4.every((b, i) => t4[i].startsWith(code(b))), `Tạo phiếu giao: ô cơ sở vẫn đủ mọi quán = ${ten(w4)} (đang: ${t4.join(', ')})`);
    } else check(!ql, 'Quản lý mở được trang Tạo phiếu giao');
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.message || e)); }
  window.__HH_CS_KHAC = null;
  out.push({ route: 'flow_cs_ql', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails, ok: seen });
};
