// Rà soát giao hàng 22/12/2026 — dọn kỹ thuật: máy chủ giả (nh_gia.js) chặn đúng như máy chủ thật tệp 330, để các bài thử giao diện không đạt nhờ máy giả dễ dãi hơn.
// role = ql | kt | chu (máy tính + --phone). Dữ liệu dựng trong bài, gọi thẳng hàm của máy giả.
//  ① quản lý (ql) chỉ ở cơ sở được giao: nhận hàng giao bù / Bỏ soát ở cơ sở khác bị chặn (app__gh_branch_ok, app_nh_uncheck); Chủ, kế toán không bị chặn vì cơ sở
//  ② Mở lại đối soát / Bỏ ghép không làm mất hàng giao bù (app__gh_bu_giu): món thiếu đang được tính bù ở lần nhận khác; dòng đang là hàng bù cho phiếu khác
//  ③ Gộp tên (app_gh_ghep_ten tệp 330): món thiếu đã huỷ ở Kiểm soát / kế toán đã chọn số / món thiếu đã có lần nhận bù → chặn; phiếu sạch → gộp được
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s);
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(1500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me'); const P = me.perms || {}; const ql = me.role === 'ql';
    if (!P.doi_soat && !P.ke_toan) { out.push({ route: 'flow_gia330', title: 'bỏ qua (vai không có phần hàng hoá)', errs: [] }); return; }
    const err = async (fn, a) => { try { await rpc(fn, a); return ''; } catch (e) { return String(e?.message || e); } };
    const act = T.branches.filter((b) => b.status === 'Đang hoạt động'); const b1 = act[0], b2 = act[1];
    for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_followups', 'delivery_bu_items', 'delivery_bu_photos', 'delivery_bu_links', 'delivery_events', 'hh_ticks', 'employee_branches']) T[t] = T[t] || [];
    if (ql) { if (!me.employee_id) throw new Error('vai ql không có employee_id'); T.employee_branches = T.employee_branches.filter((e) => e.employee_id !== me.employee_id); T.employee_branches.push({ employee_id: me.employee_id, branch_id: b1.id }); }
    const d = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const id0 = Math.max(0, ...T.delivery_invoices.map((i) => i.id), ...T.delivery_followups.map((f) => f.id), ...T.delivery_bu_items.map((x) => x.id), ...T.delivery_bu_links.map((x) => x.id)) + 700;
    let lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 7000;
    const inv = (k, br, doc, o = {}) => { const x = { id: id0 + k, branch_id: br.id, work_date: d, kind: 'hoa_don', state: 'da_nhan', doc_no: doc, matched_at: doc ? d + ' 08:30:00' : null, total: 100000,
      received_at: d + ' 09:00:00', received_date: d, deliv_path: `gh${id0 + k}/hd.jpg`, recon_at: null, kt_at: null, created_at: d + ' 08:00:00', ...o }; T.delivery_invoices.push(x); return x; };
    const mon = (x, name, qi, qr, o = {}) => { lid += 1; const l = { id: lid, invoice_id: x.id, sort: lid, code: null, name, unit: 'Kg', qty_invoice: qi, qty_received: qr, qty_checked: qr,
      checked_at: d + ' 09:30:00', checked_by: me.account_id, price: qi == null ? null : 1000, amount: qi == null ? null : qi * 1000, ...o }; T.delivery_lines.push(l); return l; };
    const fu = (k, x, l, o = {}) => { const qty = Number(l.qty_invoice) - Number(l.qty_received); const f = { id: id0 + k, invoice_id: x.id, branch_id: x.branch_id, line_id: l.id, kind: 'bu', name: l.name, unit: l.unit,
      qty, price: 1000, amount: qty * 1000, status: 'cho', created_at: d + ' 10:00:00', ...o }; T.delivery_followups.push(f); return f; };

    // ① cơ sở
    const A = inv(1, b2, null); const LA = mon(A, 'Táo thử 330', null, 2);
    const e1 = await err('app_gh_bu_receive', { p_branch: b2.id, p_path: `gb${b2.id}/thu330.jpg`, p_items: [] });
    if (ql) check(/không làm ở cơ sở này/.test(e1), `Quản lý nhận hàng giao bù ở cơ sở khác (${b2.code}) → bị chặn [${e1}]`);
    else check(!/cơ sở/.test(e1), `${me.role} nhận hàng giao bù ở ${b2.code} không bị chặn vì cơ sở [${e1}]`);
    const e1b = await err('app_gh_bu_receive', { p_branch: b1.id, p_path: `gb${b1.id}/thu330.jpg`, p_items: [] });
    check(!/cơ sở/.test(e1b), `Nhận hàng giao bù ở cơ sở được giao (${b1.code}) không bị chặn vì cơ sở [${e1b}]`);
    if (P.doi_soat) {
      const e2 = await err('app_nh_uncheck', { p_line: LA.id });
      if (ql) check(/cơ sở khác/.test(e2) && LA.checked_at, `Quản lý Bỏ soát món của cơ sở khác → bị chặn, món giữ dấu soát [${e2}]`);
      else check(!/cơ sở khác/.test(e2), `${me.role} Bỏ soát ở ${b2.code} không bị chặn vì cơ sở [${e2}]`);
    } else check(/quyền/.test(await err('app_nh_uncheck', { p_line: LA.id })), 'Không có quyền Đối soát → không Bỏ soát được');

    // ② Mở lại đối soát / Bỏ ghép giữ hàng giao bù
    const M = inv(10, b1, 'PG330M', { recon_at: d + ' 10:00:00' }); const LM = mon(M, 'Cam thử 330', 10, 6); const FM = fu(10, M, LM);
    const N = inv(11, b1, 'PG330N', { recon_at: d + ' 10:00:00', kt_at: d + ' 11:00:00' }); const LN = mon(N, 'Cam thử 330', 2, 6);
    T.delivery_bu_links.push({ id: id0 + 20, line_id: LN.id, followup_id: FM.id, qty: 4, bu_item_id: null, created_by: me.account_id, created_at: d + ' 10:30:00' });
    const giu1 = /đang được tính là hàng giao bù ở lần nhận PG330N/;
    if (P.doi_soat) { const e = await err('app_gh_recon_reopen', { p_id: M.id }); check(giu1.test(e) && M.recon_at, `Mở lại đối soát phiếu có món thiếu đang tính bù ở lần nhận khác → bị chặn [${e}]`); }
    if (P.ke_toan) { const e = await err('app_gh_unmatch', { p_id: M.id, p_reason: 'thử bỏ ghép phiếu' }); check(giu1.test(e) && M.doc_no === 'PG330M', `Bỏ ghép phiếu có món thiếu đang tính bù ở lần nhận khác → bị chặn [${e}]`); }
    const Q = inv(12, b1, 'PG330Q', { recon_at: d + ' 10:00:00' }); const LQ = mon(Q, 'Bưởi thử 330', 3, 0); const FQ = fu(12, Q, LQ, { status: 'xong', resolved_invoice_id: id0 + 13 });
    const R = inv(13, b1, 'PG330R', { recon_at: d + ' 10:00:00' }); mon(R, 'Bưởi thử 330', null, 3, { bu_followup_id: FQ.id });
    const giu2 = /đang là hàng giao bù cho món thiếu Bưởi thử 330 của phiếu PG330Q/;
    if (P.doi_soat) { const e = await err('app_gh_recon_reopen', { p_id: R.id }); check(giu2.test(e) && R.recon_at, `Mở lại đối soát lần nhận có dòng đang là hàng bù cho phiếu khác → bị chặn [${e}]`); }
    if (P.ke_toan) { const e = await err('app_gh_unmatch', { p_id: R.id, p_reason: 'thử bỏ ghép phiếu' }); check(giu2.test(e) && R.doc_no === 'PG330R', `Bỏ ghép lần nhận có dòng đang là hàng bù → bị chặn [${e}]`); }

    // ③ Gộp tên
    const K = inv(30, b1, 'PG330K'); const t = mon(K, 'Lê thử 330', 5, 3); const l = mon(K, 'Lê ghi tay 330', null, 2);
    const fk = fu(30, K, t, { status: 'huy', note: 'thử huỷ món thiếu' });
    let e = await err('app_gh_ghep_ten', { p_line: l.id, p_target: t.id });
    check(/đã xử lý ở Kiểm soát/.test(e) && T.delivery_lines.includes(l), `Gộp tên khi món thiếu đã huỷ ở Kiểm soát → bị chặn [${e}]`);
    T.delivery_followups = T.delivery_followups.filter((f) => f !== fk);
    t.kt_qty = 3; e = await err('app_gh_ghep_ten', { p_line: l.id, p_target: t.id });
    check(/đã chọn số cho món Lê thử 330/.test(e) && T.delivery_lines.includes(l), `Gộp tên khi kế toán đã chọn số → bị chặn [${e}]`);
    delete t.kt_qty;
    const fk2 = fu(31, K, t); T.delivery_bu_items.push({ id: id0 + 40, photo_id: null, followup_id: fk2.id, invoice_id: K.id, line_id: t.id, qty: 1, received_by: me.account_id, received_at: d + ' 12:00:00', received_date: d });
    e = await err('app_gh_ghep_ten', { p_line: l.id, p_target: t.id });
    check(/đã có hàng giao bù/.test(e) && T.delivery_lines.includes(l), `Gộp tên khi món thiếu đã có lần nhận bù → bị chặn [${e}]`);
    T.delivery_bu_items = T.delivery_bu_items.filter((x) => x.id !== id0 + 40); T.delivery_followups = T.delivery_followups.filter((f) => f !== fk2);
    e = await err('app_gh_ghep_ten', { p_line: l.id, p_target: t.id });
    check(!e && !T.delivery_lines.includes(l) && Number(t.qty_received) === 5, `Phiếu sạch → gộp tên được (Lê thử 330 nhận 5) [${e}]`);
  } catch (x) { fails.push('LỖI ' + (x.stack || x)); }
  out.push({ route: 'flow_gia330', title: seen.join(' · '), errs: fails });
};
