// Rà soát Hàng hoá 23/12/2026 (tệp 351) — tiền hàng tháng chỉ còn MỘT số = tổng phiếu kho IVT. role = kt | chu | ql, máy tính + --phone.
// Dữ liệu dựng trong bài (số giả), không dùng dữ liệu thật.
//  ① Kiểm soát: "Phải trả kho tổng" = tổng phiếu kho của tháng (KHÔNG trừ dòng ghi giao bù, KHÔNG cộng hoá đơn bổ sung ghi tay)
//  ② có lời nhắc "cần kiểm với kho … có thể bị tính tiền hai lần" (ghi rõ món, hai số phiếu, số tiền) và "chưa nằm trong số trên" (hoá đơn bổ sung ghi tay)
//  ③ dòng Đã giao bù ghi "kho vẫn tính … trên phiếu đó" (không còn "không tính")
//  ④ số ở Kiểm soát = ô "Tổng tiền hàng tháng" của trang Hàng hoá = "Phải trả kho" của danh sách cũ
//  ⑤ máy chủ cũ (trước tệp 351, không trả từng dòng): vẫn một số, lời nhắc chỉ có tổng tiền
//  ⑥ tháng không có hai khoản đó: không có lời nhắc; không tràn ngang
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s);
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  const so = (n) => Number(n).toLocaleString('vi-VN');
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me');
    if (!me.perms.doi_soat && !me.perms.ke_toan) { out.push({ route: 'flow_hh351', title: 'bỏ qua (vai không có trang này)', errs: [] }); return; }
    const hd = T.branches.filter((b) => b.status === 'Đang hoạt động'); const b1 = hd[0]; const b2 = hd[1];
    for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_receipt_photos', 'delivery_photo_lines', 'delivery_followups', 'delivery_bu_items', 'delivery_bu_links', 'delivery_events', 'hh_ticks']) T[t] = T[t] || [];
    const d = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); const thang = d.slice(0, 7);
    const id0 = Math.max(0, ...T.delivery_invoices.map((i) => i.id)) + 900; let lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 9000;
    const inv = (k, doc, total, o = {}) => { const x = { id: id0 + k, branch_id: b1.id, work_date: d, kind: 'hoa_don', state: 'da_nhan', doc_no: doc, total,
      received_at: d + ' 09:00:00', received_date: d, deliv_path: `gh${id0 + k}/hd.jpg`, recon_at: d + ' 10:00:00', kt_at: d + ' 11:00:00', created_at: d + ' 08:00:00', ...o }; T.delivery_invoices.push(x); return x; };
    const mon = (x, name, qi, qr, price, o = {}) => { lid += 1;
      const l = { id: lid, invoice_id: x.id, sort: lid, code: null, name, unit: 'Hộp', qty_invoice: qi, qty_received: qr, qty_checked: qr, checked_at: x.recon_at, price: qi == null ? null : price, amount: qi == null ? null : qi * price, ...o };
      T.delivery_lines.push(l); return l; };
    // A: Trà thử 351 phiếu ghi 2, nhận 0 (100.000đ) → kế toán ghi "đã giao bù" bằng dòng CÓ TIỀN của phiếu B (kiểu dữ liệu cũ, trước tệp 330)
    const A = inv(1, 'PHH351A', 300000); const a1 = mon(A, 'Trà thử 351', 2, 0, 50000); mon(A, 'Đường thử 351', 4, 4, 50000);
    const B = inv(2, 'PHH351B', 500000); const b1l = mon(B, 'Trà thử 351', 2, 2, 50000); mon(B, 'Sữa thử 351', 8, 8, 50000);
    const F1 = { id: id0 + 1, invoice_id: A.id, branch_id: b1.id, line_id: a1.id, kind: 'bu', name: a1.name, unit: a1.unit, qty: 2, price: 50000, amount: 100000, status: 'xong',
      resolved_invoice_id: B.id, resolved_line_id: b1l.id, resolved_amount: 100000, resolved_month: thang, created_at: d + ' 10:00:00', resolved_at: d + ' 12:00:00', resolved_by: me.account_id };
    b1l.bu_followup_id = F1.id; T.delivery_followups.push(F1);
    // C: Sả thử 351 nhận dư 2 ngoài phiếu → kế toán ghi tay "đã có hoá đơn bổ sung" 30.000đ, không có phiếu kho nào mang số tiền này
    const C = inv(3, 'PHH351C', 200000); mon(C, 'Cam thử 351', 4, 4, 50000); const c2 = mon(C, 'Sả thử 351', null, 2, null);
    const F2 = { id: id0 + 2, invoice_id: C.id, branch_id: b1.id, line_id: c2.id, kind: 'hd_bs', name: c2.name, unit: c2.unit, qty: 2, price: null, amount: null, status: 'xong',
      resolved_ref: 'HDBS351', resolved_amount: 30000, resolved_month: thang, created_at: d + ' 10:00:00', resolved_at: d + ' 12:30:00', resolved_by: me.account_id };
    T.delivery_followups.push(F2);
    const tongCs = (cs) => T.delivery_invoices.filter((i) => i.branch_id === cs.id && i.doc_no && String(i.work_date).startsWith(thang)).reduce((t, i) => t + (i.total || 0), 0);
    const tong = tongCs(b1);
    const ks = (cs = b1) => go(`#/hang-hoa/kiem-soat?cn=${cs.id}`, '.ks-wrap');

    // ① ② ③ Kiểm soát
    await ks();
    const tot = () => txt($('.ks-money .ks-tot:last-child'));
    check(!!$('.ks-money'), 'Kiểm soát có khung Tiền hàng tháng');
    check(tot() === so(tong) + 'đ', `① Phải trả kho tổng = tổng phiếu kho ${so(tong)}đ, không trừ giao bù / không cộng hoá đơn bổ sung (đang ghi ${tot()}; số kiểu cũ ${so(tong - 100000 + 30000)}đ)`);
    check(/Phiếu xuất kho IVT/.test(txt($('.ks-money .ks-kv'))) && !/giao bù|bổ sung/i.test(txt($('.ks-money .ks-kv'))), `① bảng số chỉ còn tổng phiếu và phải trả (${txt($('.ks-money .ks-kv'))})`);
    check(/Trả kho, Quỹ kho và Chốt tháng/.test(txt($('#ks-mot-so'))) && /Tính cả tháng/.test(txt($('.ks-money'))), `① có dòng nói số này bằng số ở Trả kho, Quỹ kho, Chốt tháng (${txt($('#ks-mot-so'))})`);
    const nb = txt($('#ks-nhac-bu')); const ns = txt($('#ks-nhac-bs'));
    check(/100\.000đ có thể bị tính tiền hai lần/.test(nb) && /Trà thử 351 2 Hộp/.test(nb) && /PHH351B/.test(nb) && /bù cho phiếu PHH351A/.test(nb) && /Kiểm lại với kho/.test(nb), `② lời nhắc kho tính tiền hai lần: món, hai số phiếu, số tiền (${nb})`);
    check(/Chưa nằm trong số trên: 30\.000đ/.test(ns) && /Sả thử 351 2/.test(ns) && /HDBS351/.test(ns) && /PHH351C/.test(ns), `② lời nhắc hoá đơn bổ sung ghi tay chưa có phiếu kho (${ns})`);
    const dr = txt($(`.ks-done[data-f="${F1.id}"]`));
    check(/kho vẫn tính 100\.000đ trên phiếu đó/.test(dr) && !/không tính 100/.test(dr), `③ dòng Đã giao bù ghi "kho vẫn tính … trên phiếu đó" (${dr.slice(0, 200)})`);
    check(noOverflow(), 'Không tràn ngang (Kiểm soát, có lời nhắc)');

    // ④ cùng số với trang Hàng hoá và danh sách cũ
    await go(`#/hang-hoa?cn=${b1.id}&thang=${thang}`, '#ivt-tong');
    const o1 = txt($('#ivt-tong > *'));
    check(o1.includes(so(tong)), `④ ô Tổng tiền hàng tháng của trang Hàng hoá cũng là ${so(tong)} (${o1})`);
    await go(`#/hang-hoa/cu?cn=${b1.id}&tab=bc&thang=${thang}`, '.hh-wrap'); await sleep(600);
    const cu = [...document.querySelectorAll('.hh-wrap section')].find((s) => /Tiền hàng tháng/.test(txt(s)));
    if (cu) {
      check(new RegExp('Phải trả kho ?' + so(tong).replace(/\./g, '\\.')).test(txt(cu)), `④ danh sách cũ: Phải trả kho = ${so(tong)} (${txt(cu).slice(0, 220)})`);
      check(!!$('#hh-nhac-bu') && !!$('#hh-nhac-bs') && /100\.000/.test(txt($('#hh-nhac-bu'))) && /30\.000/.test(txt($('#hh-nhac-bs'))), 'danh sách cũ: có hai dòng nhắc');
      check(noOverflow(), 'Không tràn ngang (danh sách cũ)');
    } else seen.push('✓ (danh sách cũ không hiện khung tiền ở vai / thẻ này — bỏ qua ý ④b)');

    // ⑤ máy chủ cũ (trước tệp 351): số phải trả vẫn là tổng phiếu, lời nhắc chỉ có tổng
    window.__HH351 = false;
    await ks();
    check(tot() === so(tong) + 'đ', `⑤ máy chủ cũ: Phải trả kho tổng vẫn = ${so(tong)}đ (đang ghi ${tot()})`);
    check(/100\.000đ có thể bị tính tiền hai lần/.test(txt($('#ks-nhac-bu'))) && !$('#ks-nhac-bu .ks-nhac-d') && /30\.000đ/.test(txt($('#ks-nhac-bs'))), `⑤ máy chủ cũ: lời nhắc chỉ có tổng tiền (${txt($('#ks-nhac-bu')).slice(0, 120)})`);
    window.__HH351 = undefined;

    // ⑥ cơ sở khác trong tháng không có hai khoản đó: không có lời nhắc
    if (b2) {
      await ks(b2);
      check(!$('#ks-nhac-bu') && !$('#ks-nhac-bs'), '⑥ cơ sở không có khoản nào cần đối chiếu: không có lời nhắc');
      if ($('.ks-money')) check(tot() === so(tongCs(b2)) + 'đ', `⑥ Phải trả kho tổng của cơ sở khác = tổng phiếu ${so(tongCs(b2))}đ (${tot()})`);
    }
    check(noOverflow(), 'Không tràn ngang (cuối bài)');
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.stack || e)); }
  out.push({ route: 'flow_hh351', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
