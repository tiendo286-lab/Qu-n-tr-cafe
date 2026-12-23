// Tệp 356 (anh Tiến 23/12/2026): quản lý cơ sở / nhân viên chỉ xem hàng hoá, tiền hàng của quán mình. confirm=1, index.html + test/phone.html. Dữ liệu giả.
//  dựng: phiếu đang tới ở LHP (1) và ĐK (2).
//  role=chu / qlt / kt: danh sách hàng tới thấy cả 2 quán; Kiểm soát mở được ĐK.
//  role=ql (chỉ được giao LHP): danh sách hàng tới chỉ LHP; Kiểm soát ĐK, lịch sử phiếu ĐK, giao bù phiếu ĐK → chặn; trang Kiểm soát cũ chỉ còn thẻ LHP; bảng tiền tháng chỉ LHP.
//  role=nv (có ca ở LHP hôm nay): danh sách hàng tới chỉ LHP; giao bù phiếu ĐK → chặn.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const ngang = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  const chan = async (fn, args) => { try { await (await import('../js/sb.js')).rpc(fn, args); return ''; } catch (e) { return e.message || 'lỗi'; } };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js'); const { DATA } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const role = me.role;
    if (role === 'ql') { DATA.employee_branches = (DATA.employee_branches || []).filter((e) => e.employee_id !== me.employee_id); DATA.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 }); window.__HH_CS_KHAC = (DATA.branches || []).map((b) => b.id).filter((id) => id !== 1); }
    if (role === 'nv') window.__QM_CA = [1];
    // dựng 2 phiếu đang tới (mượn quyền để dựng, trả lại ngay)
    const P0 = { ...me.perms }; Object.assign(me.perms, { ke_toan: true, doi_soat: true, chot_ca: true }); const r0 = me.role; me.role = 'chu';
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXQM1', ship_at: day + ' 08:00', total: 1000, lines: [{ code: 'Q1', name: 'Hàng thử LHP', unit: 'Kg', qty: 1, price: 1000, amount: 1000 }] } });
    await rpc('app_nh_create', { p: { branch_id: 2, doc_no: 'PXQM2', ship_at: day + ' 08:00', total: 2000, lines: [{ code: 'Q2', name: 'Hàng thử ĐK', unit: 'Kg', qty: 1, price: 2000, amount: 2000 }] } });
    me.role = r0; for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0);
    const dk = DATA.delivery_invoices.find((i) => i.doc_no === 'PXQM2');

    const G = await rpc('app_gh_inbox', { p_branch: null });
    const docs = (G.rows || []).map((r) => r.doc_no);
    if (role !== 'ql' && role !== 'nv') {
      check(docs.includes('PXQM1') && docs.includes('PXQM2'), `${role}: hàng đang tới thấy cả LHP và ĐK (${docs.join(',')})`);
      if (me.perms.doi_soat || me.perms.ke_toan) check(!(await chan('app_gh_control', { p_branch: 2, p_month: day.slice(0, 7) })), `${role}: Kiểm soát mở được ĐK`);
    }
    if (role === 'ql') {
      check(docs.includes('PXQM1') && !docs.includes('PXQM2'), `Quản lý LHP: hàng đang tới chỉ LHP (${docs.join(',')})`);
      check(/cơ sở khác/.test(await chan('app_gh_control', { p_branch: 2, p_month: day.slice(0, 7) })), 'Quản lý LHP: Kiểm soát ĐK bị chặn');
      check(/cơ sở khác/.test(await chan('app_gh_history', { p_id: dk.id })), 'Quản lý LHP: lịch sử phiếu ĐK bị chặn');
      check(/cơ sở mình/.test(await chan('app_gh_bu_of', { p_invoice: dk.id })), 'Quản lý LHP: giao bù phiếu ĐK bị chặn');
      check(/cơ sở khác/.test(await chan('app_gh_bu_cands', { p_inv: dk.id })), 'Quản lý LHP: hàng dư ghép giao bù phiếu ĐK bị chặn');
      const M = await rpc('app_hh_month', { p_month: day.slice(0, 7) });
      check((M.rows || []).every((x) => x.branch_id === 1), `Quản lý LHP: bảng tiền tháng chỉ LHP (${(M.rows || []).map((x) => x.code).join(',')})`);
      await go('#/hang-hoa/kiem-soat?cn=2', '.ks-wrap');
      const tabs = all('.ks-wrap .branch-tabs a, .ks-wrap nav a').map((a) => txt(a));
      check(!tabs.some((t) => /ĐK|HS|LL/.test(t)), `Trang Kiểm soát cũ: không còn thẻ quán khác (${tabs.join(' | ')})`);
      check(!/Không đọc được|lỗi/i.test(txt($('.ks-wrap .alert.error'))), 'Trang Kiểm soát cũ mở bình thường (gõ thẳng cn=ĐK tự về LHP)');
      check(ngang(), 'Trang Kiểm soát cũ không tràn ngang');
    }
    if (role === 'nv') {
      check(docs.includes('PXQM1') && !docs.includes('PXQM2'), `Nhân viên có ca LHP: hàng đang tới chỉ LHP (${docs.join(',')})`);
      check(/cơ sở mình/.test(await chan('app_gh_bu_of', { p_invoice: dk.id })), 'Nhân viên: giao bù phiếu ĐK bị chặn');
    }
  } catch (e) { fails.push('✗ lỗi: ' + (e && e.message)); }
  if (!seen.length && !fails.length) fails.push('✗ không chạy phép kiểm nào');
  out.push({ route: 'flow_qm356', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
