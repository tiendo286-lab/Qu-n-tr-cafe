// Rà soát giao hàng 22/12/2026 — đợt 6 (tệp 338, không đụng tiền). role = chu | kt | ql | nv, máy tính + --phone. Dữ liệu dựng trong bài.
//  A (ai tạo được phiếu giao): phiếu giao không hoá đơn hẹn THÁNG SAU mở được trang sửa + trang chi tiết; món đã Ngừng dùng vẫn nằm trong phiếu, lưu không mất
//  B (ai nhận hàng được): số đếm dở của máy khác (nháp trên máy chủ) hiện lại + báo "Đang tiếp số đếm dở"; ghi số → nháp lên máy chủ;
//    nháp cũ (làm trước khi có người gửi) không đè số đã gửi
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  window.confirm = () => true;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me');
    for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_receipt_photos', 'delivery_photo_lines', 'delivery_nv_nhap', 'hh_items']) T[t] = T[t] || [];
    const act = T.branches.filter((b) => b.status === 'Đang hoạt động');
    const br = ((T.employee_branches || []).find((e) => e.employee_id === me.employee_id && act.some((b) => b.id === e.branch_id)) || {}).branch_id || act[0].id;
    const hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const sau = new Date(Date.parse(hom) + 40 * 864e5).toISOString().slice(0, 10);
    let lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 9600; const id0 = Math.max(0, ...T.delivery_invoices.map((i) => i.id)) + 960;
    let lam = 0;
    // ---- A: phiếu giao không hoá đơn
    if (me.perms.doi_soat || me.perms.ke_toan) {
      lam += 1;
      T.hh_items.push({ key: 'THU338A', code: 'THU338A', name: 'SIRO THỬ 338', unit: 'Chai', tay: true, off: false, at: hom + ' 08:00:00' },
        { key: 'THU338B', code: 'THU338B', name: 'BỘT THỬ 338', unit: 'Gói', tay: true, off: false, at: hom + ' 08:00:00' });
      const pid = await rpc('app_hh_khd_save', { p_id: null, p: { branch_id: br, work_date: sau, note: 'thử 338', lines: [{ key: 'THU338A', qty: 2 }, { key: 'THU338B', qty: 3 }] } });
      T.hh_items.find((x) => x.key === 'THU338B').off = true;   // món 2 nay Ngừng dùng
      await go('#/hang-hoa/phieu-giao?sua=' + pid, '#pg-form, .pg-wrap .alert');
      check(!!$('#pg-form'), `Phiếu hẹn tháng sau mở được trang sửa (trước báo "Không tìm thấy") (${txt($('.pg-wrap .alert'))})`);
      const rows = $$('#pg-lines .pg-it');
      check(rows.length === 2 && rows.some((r) => /BỘT THỬ 338/.test(txt(r)) && /Ngừng dùng/.test(txt(r)) && /vẫn giữ/.test(txt(r))), `Món Ngừng dùng vẫn nằm trong phiếu khi sửa, có nhãn "Ngừng dùng" (${rows.map(txt).join(' | ')})`);
      const q0 = rows.find((r) => /SIRO THỬ 338/.test(txt(r)))?.querySelector('.pg-qty');
      if (q0) { q0.value = '5'; q0.dispatchEvent(new Event('input', { bubbles: true })); }
      $('#pg-save')?.click(); await sleep(1500);
      const Ls = T.delivery_lines.filter((l) => l.invoice_id === pid);
      check(Ls.length === 2 && Ls.some((l) => l.name === 'BỘT THỬ 338' && Number(l.qty_plan) === 3) && Ls.some((l) => l.name === 'SIRO THỬ 338' && Number(l.qty_plan) === 5),
        `Lưu xong phiếu vẫn đủ 2 món, món Ngừng dùng giữ số 3 (${Ls.map((l) => l.name + '=' + l.qty_plan).join(', ')} · ${txt($('#pg-err'))})`);
      check(noOverflow(), 'Trang sửa phiếu giao không tràn ngang');
      await go('#/hang-hoa?id=' + pid, '.hh-wrap .page-head');
      check(!/Không tìm thấy lần nhận này/.test(txt($('.hh-wrap'))) && !!$('#hh-sua-phieu'), `Trang chi tiết phiếu hẹn tháng sau mở được, có nút "Sửa / huỷ phiếu giao" (${txt($('.hh-wrap')).slice(0, 120)})`);
    }
    // ---- B: nháp số đếm trên máy chủ
    if (me.perms.chot_ca) {
      lam += 1;
      const V = { id: id0 + 1, branch_id: br, work_date: hom, kind: 'hoa_don', state: 'dang_chuyen', doc_no: 'PGH338V', total: 7000, created_at: hom + ' 07:00:00' }; T.delivery_invoices.push(V);
      const mk = (name, qi) => { lid += 1; const l = { id: lid, invoice_id: V.id, sort: lid, code: null, name, unit: 'Kg', qty_invoice: qi, price: 1000, amount: qi * 1000 }; T.delivery_lines.push(l); return l; };
      const l1 = mk('Cam thử 338', 5); const l2 = mk('Quất thử 338', 2);
      T.delivery_nv_nhap.push({ invoice_id: V.id, nhap: { q: { [l1.id]: 3 }, n: { [l1.id]: 'thiếu 2' }, p: 0, s: '' }, by: 'TK 77', by_account: 77, at: hom + ' 10:12:00' });   // máy khác đã đếm dở
      try { localStorage.setItem('nhd:' + V.id, '{}'); } catch (_) { /* bỏ qua */ }
      await go('#/hang-hoa/nhan?nhan=' + V.id, '#gh-recv .gh-steps');
      check(/Đang tiếp số đếm dở của TK 77 \(lưu lúc 10:12\)/.test(txt($('#gh-tiep'))), `Mở trên máy khác: báo "Đang tiếp số đếm dở của … (lưu lúc 10:12)" (${txt($('#gh-tiep'))})`);
      const li1 = $$('#gh-recv .gh-li').find((r) => /Cam thử 338/.test(txt(r)));
      check(/đã đếm, chưa có ảnh/.test(txt(li1)), `Số máy kia đếm hiện lại: Cam "đã đếm, chưa có ảnh" (${txt(li1)})`);
      $(`.gh-none[data-l="${l2.id}"]`)?.click(); await sleep(400);
      const f = $$('dialog[open] form').pop(); if (f) { f.nt.value = 'không có trong thùng'; f.requestSubmit(); } await sleep(1500);
      const r = T.delivery_nv_nhap.find((x) => x.invoice_id === V.id);
      check(r && r.nhap.q[l2.id] === 0 && r.nhap.q[l1.id] === 3 && r.nhap.s === '' && r.nhap.n[l2.id] === 'không có trong thùng', `Ghi số → nháp lên máy chủ (giữ số máy kia + số mới) (${JSON.stringify(r && r.nhap)})`);
      let loc = {}; try { loc = JSON.parse(localStorage.getItem('nhd:' + V.id) || '{}'); } catch (_) { /* bỏ qua */ }
      check(loc.u === 0 && loc.q && loc.q[l2.id] === 0, `Nháp trên máy đánh dấu đã lên máy chủ (${JSON.stringify(loc)})`);
      check(noOverflow(), 'Trang nhận hàng không tràn ngang');
      // nháp cũ (làm lúc chưa ai gửi) — sau đó người khác đã gửi số 4 → mở lại không được đè
      Object.assign(V, { state: 'da_nhan', received_at: hom + ' 11:00:00', received_date: hom, received_by: 9999, deliv_path: `gh${V.id}/hd.jpg` }); l1.qty_received = 4; l2.qty_received = 2;
      const ph = id0 + 50; T.delivery_receipt_photos.push({ id: ph, invoice_id: V.id, path: `gh${V.id}/a.jpg`, created_by: 9999, created_at: hom + ' 10:59:00' });
      T.delivery_photo_lines.push({ photo_id: ph, line_id: l1.id }, { photo_id: ph, line_id: l2.id });
      try { localStorage.setItem('nhd:' + V.id, JSON.stringify({ q: { [l1.id]: 9 }, n: {}, p: 0, s: '', u: 1 })); } catch (_) { /* bỏ qua */ }
      await go('#/hang-hoa/nhan?nhan=' + V.id, '#gh-recv .gh-steps');
      check(!$('#gh-tiep'), 'Lần nhận đã có người gửi sau lúc làm nháp: không báo "tiếp số đếm dở"');
      $('#gh-recv .gh-th')?.click(); await sleep(600);
      const v1 = $(`dialog[open] .gh-sel[data-l="${l1.id}"] .gh-q`)?.value;
      check(v1 === '4', `Nháp cũ không đè số đã gửi: ô số Cam = 4, không phải 9 (${v1})`);
      $('dialog[open] [data-x]')?.click(); await sleep(200);
    }
    if (!lam) { out.push({ route: 'flow_gh_d6', title: 'bỏ qua (vai không có phần này)', errs: [] }); return; }
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'flow_gh_d6', title: seen.join(' · '), errs: fails });
};
