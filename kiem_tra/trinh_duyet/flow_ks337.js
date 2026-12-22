// Rà soát giao hàng 22/12/2026 — đợt 5 (tệp 337): giao bù một phần → kế toán "Huỷ phần còn lại". role = kt | chu | ql, máy tính + --phone. Dữ liệu dựng trong bài.
//  ① kho mang bù 6/10, kế toán đã chốt, không ai chờ xác nhận → món có nút "Huỷ phần còn lại…"; món còn lần nhận bù chờ quản lý → không có nút
//  ② hộp ghi "Còn thiếu 4 … (đã nhận bù 6/10)"; lý do 1–2 chữ bị chặn; lý do đủ → dòng "Đã huỷ" 4 Kg riêng + món gốc thành "Đã giao bù"
//  ③ Hoàn tác dòng huỷ → gộp lại, món gốc về chờ giao bù 10 (lại có nút); chữ lịch sử đúng
//  ④ quản lý (ql) không có nút; không tràn ngang
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s);
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  const dlgOk = () => { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (!d) return false; const r = d.getBoundingClientRect();   // đo chính hộp thoại (đo trang không bao giờ hỏng)
    const lo = [...d.querySelectorAll('*')].find((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && (q.right > r.right + 1 || q.left < r.left - 1); });
    return r.left >= -1 && r.right <= window.innerWidth + 1 && d.scrollWidth <= d.clientWidth + 1 && !lo; };
  window.confirm = () => true;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { hisText } = await import('../js/hang_lich_su.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me'); const kt = !!me.perms.ke_toan;
    if (!me.perms.doi_soat && !kt) { out.push({ route: 'flow_ks337', title: 'bỏ qua (vai không có trang này)', errs: [] }); return; }
    const b1 = T.branches.filter((b) => b.status === 'Đang hoạt động')[0];
    for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_followups', 'delivery_bu_items', 'delivery_bu_photos', 'delivery_bu_links', 'delivery_events', 'hh_ticks']) T[t] = T[t] || [];
    const d = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const id0 = Math.max(0, ...T.delivery_invoices.map((i) => i.id), ...T.delivery_followups.map((f) => f.id)) + 900; let lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 9000;
    const inv = (k, doc) => { const x = { id: id0 + k, branch_id: b1.id, work_date: d, kind: 'hoa_don', state: 'da_nhan', doc_no: doc, total: 100000, received_at: d + ' 09:00:00', received_date: d,
      deliv_path: `gh${id0 + k}/hd.jpg`, recon_at: d + ' 10:00:00', kt_at: d + ' 11:00:00', created_at: d + ' 08:00:00' }; T.delivery_invoices.push(x); return x; };
    const mon = (x, name, qi, qr) => { lid += 1; const l = { id: lid, invoice_id: x.id, sort: lid, code: null, name, unit: 'Kg', qty_invoice: qi, qty_received: qr, qty_checked: qr, checked_at: x.recon_at, price: 1000, amount: qi * 1000 }; T.delivery_lines.push(l); return l; };
    const fu = (k, x, l) => { const qty = l.qty_invoice - l.qty_received; const f = { id: id0 + k, invoice_id: x.id, branch_id: x.branch_id, line_id: l.id, kind: 'bu', name: l.name, unit: l.unit, qty, price: 1000, amount: qty * 1000, status: 'cho', created_at: x.recon_at }; T.delivery_followups.push(f); return f; };
    const pid = id0 + 50; T.delivery_bu_photos.push({ id: pid, branch_id: b1.id, path: `gb${b1.id}/thu337.jpg`, created_by: me.account_id, created_at: d + ' 12:00:00' });
    const nhan = (k, f, q, o = {}) => T.delivery_bu_items.push({ id: id0 + 60 + k, photo_id: pid, followup_id: f.id, invoice_id: f.invoice_id, line_id: f.line_id, qty: q, received_by: me.account_id, received_at: d + ' 12:00:00', received_date: d, ...o });
    // A: cam phiếu 10 nhận 0 → kho mang bù 6, quản lý xác nhận, kế toán chốt 6
    const A = inv(1, 'PKS337A'); const F = fu(1, A, mon(A, 'Cam thử 337', 10, 0));
    nhan(1, F, 6, { qty_checked: 6, checked_by: me.account_id, checked_at: d + ' 12:30:00', kt_qty: 6, kt_by: me.account_id, kt_at: d + ' 13:00:00' });
    // B: quất phiếu 5 nhận 0 → kho mang bù 2, quản lý CHƯA xác nhận
    const B = inv(2, 'PKS337B'); const F2 = fu(2, B, mon(B, 'Quất thử 337', 5, 0)); nhan(2, F2, 2);
    // C: ổi phiếu 4 nhận 0 → kho mang bù 1, quản lý đã xác nhận, kế toán CHƯA chốt
    const C = inv(3, 'PKS337C'); const F3 = fu(3, C, mon(C, 'Ổi thử 337', 4, 0)); nhan(3, F3, 1, { qty_checked: 1, checked_by: me.account_id, checked_at: d + ' 12:40:00' });

    const ks = () => go(`#/hang-hoa/kiem-soat?cn=${b1.id}`, '.ks-wrap');
    const open = (f) => $(`.ks-row:not(.ks-done)[data-f="${f.id}"]`); const done = (id) => $(`.ks-done[data-f="${id}"]`);
    const nut = (f) => [...(open(f)?.querySelectorAll('.ks-cancel') || [])].find((b) => /Huỷ phần còn lại/.test(txt(b)));
    await ks();
    check(!!open(F) && !!open(F2), `Kiểm soát có 2 món giao bù dở (${!!open(F)}, ${!!open(F2)})`);
    check(/đã nhận bù 6\/10/.test(txt(open(F))), `Món A ghi "đã nhận bù 6/10" (${txt(open(F)).slice(0, 160)})`);
    check(!open(F2)?.querySelector('.ks-cancel'), 'Món còn lần nhận bù chờ quản lý: không có nút Huỷ');
    check(!!open(F3) && !open(F3).querySelector('.ks-cancel'), 'Món còn lần nhận bù chờ kế toán chốt: không có nút Huỷ');
    if (!kt) {
      check(!nut(F), 'Không phải kế toán: không có nút "Huỷ phần còn lại"');
    } else {
      check(!!nut(F), 'Kế toán: món A có nút "Huỷ phần còn lại…"');
      nut(F).click(); await wait('dialog[open] form', 30); await sleep(200);
      const dl = $('dialog[open]');
      check(/Huỷ phần còn lại · Cam thử 337/.test(txt(dl?.querySelector('h2'))) && /Còn thiếu 4 Kg/.test(txt(dl?.querySelector('.ks-huy'))) && /đã nhận bù 6\/10/.test(txt(dl?.querySelector('.ks-huy'))),
        `Hộp ghi còn thiếu 4 Kg, đã nhận bù 6/10 (${txt(dl?.querySelector('h2'))} | ${txt(dl?.querySelector('.ks-huy'))})`);
      dl.querySelector('[name=rs]').value = 'ok'; dl.querySelector('button[type=submit]').click(); await sleep(600);
      check(!!$('dialog[open] .ks-err .alert'), 'Lý do 1 chữ → bị chặn');
      check(dlgOk(), 'Hộp "Huỷ phần còn lại" không tràn ngang (đo chính hộp thoại)');
      dl.querySelector('[name=rs]').value = 'kho trừ tiền phần còn lại'; dl.querySelector('button[type=submit]').click(); await sleep(1500);
      await ks();
      const h = T.delivery_followups.find((x) => x.tach_tu === F.id);
      check(!!h && !!done(h.id) && /Đã huỷ/.test(txt(done(h.id))) && /4 Kg/.test(txt(done(h.id))) && /kho trừ tiền phần còn lại/.test(txt(done(h.id))),
        `Dòng "Đã huỷ" 4 Kg riêng, có lý do (${h ? txt(done(h.id)).slice(0, 160) : 'không thấy dòng tách'})`);
      check(!!done(F.id) && /Đã giao bù/.test(txt(done(F.id))) && !open(F), `Món gốc còn 6, thành "Đã giao bù" (${txt(done(F.id)).slice(0, 120)})`);
      check(T.delivery_events.some((e) => e.invoice_id === A.id && e.kind === 'bu_huy_con') && !T.delivery_events.some((e) => e.invoice_id === A.id && e.kind === 'fu_tao' && Number(e.data?.sl) === 4),
        'Lịch sử: có dòng huỷ phần còn lại, không có dòng thừa "chờ giao bù 4"');
      check(noOverflow(), 'Không tràn ngang (sau khi huỷ)');
      done(h.id)?.querySelector('.ks-undo')?.click(); await sleep(1500); await ks();
      check(!!open(F) && /đã nhận bù 6\/10/.test(txt(open(F))) && !T.delivery_followups.some((x) => x.tach_tu === F.id) && !!nut(F),
        `Hoàn tác → gộp lại 10, món về chờ giao bù, lại có nút (${txt(open(F)).slice(0, 140)})`);
    }
    const s1 = hisText({ kind: 'bu_huy_con', data: { name: 'Cam', unit: 'Kg', sl: 4, da: 6, goc: 10, ly_do: 'kho trừ tiền' } });
    const s2 = hisText({ kind: 'bu_huy_con_bo', data: { name: 'Cam', unit: 'Kg', sl: 4 } });
    check(s1 === 'Kế toán huỷ phần còn lại của món thiếu Cam: 4 Kg (đã nhận bù 6/10) — kho trừ tiền' && s2 === 'Kế toán hoàn tác huỷ phần còn lại Cam 4 Kg — món thiếu mở lại chờ giao bù', `Chữ lịch sử (${s1} | ${s2})`);
    check(noOverflow(), 'Không tràn ngang');
  } catch (e) { fails.push('LỖI ' + (e.stack || e)); }
  out.push({ route: 'flow_ks337', title: seen.join(' · '), errs: fails });
};
