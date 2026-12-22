// Rà soát giao hàng 19/12/2026 — đợt 2 (tệp 330): trang Kiểm soát + Lịch sử phiếu. role = kt | chu | ql, máy tính + --phone. Dữ liệu dựng trong bài, không dùng dữ liệu thật.
//  ① hộp Huỷ hiện món · số · tiền + dòng "lưu vào Lịch sử phiếu"; lý do 1–2 chữ bị chặn (ít nhất 3 chữ); lý do đủ → Đã huỷ (22/12: dán chữ có dấu cách không ngắt vẫn được, lưu dấu cách thường)
//  ② Lịch sử phiếu: "Huỷ món thiếu … (… đ) — lý do: …"; dòng huỷ cũ (không có số) vẫn ra chữ cũ, không "undefined"; Hoàn tác ghi số + "bỏ huỷ"
//  ③ phiếu đã tích "Đã nhập kho IVT": món không còn nút Huỷ / Đã giao bù / Hoàn tác, có dòng 🔒 nói lý do
//  ④ hộp "Đã giao bù" chỉ liệt kê hàng nhận dư ngoài hoá đơn, cùng món, đủ số (hiện "dư …"); lưu xong tiền phải trả kho không đổi
//  ⑤ quản lý (ql) chỉ xem, không có nút; không tràn ngang
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push((ok ? '✓ ' : '✗ ') + l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const noOverflow = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  // 22/12 (rà soát đợt 2, điểm nhỏ 5): hộp thoại nằm lớp trên cùng — đo trang (documentElement) không bao giờ hỏng; đo chính hộp: nằm trọn trong màn hình, không phần tử con nào lòi ra ngoài / không cuộn ngang
  const dlgOk = () => { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (!d) return false; const r = d.getBoundingClientRect();
    const lo = [...d.querySelectorAll('*')].find((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && (q.right > r.right + 1 || q.left < r.left - 1); });
    return r.left >= -1 && r.right <= window.innerWidth + 1 && d.scrollWidth <= d.clientWidth + 1 && !lo; };
  window.confirm = () => true;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { hisText } = await import('../js/hang_lich_su.js');
    const { DATA: T } = await import('../test/data.js');
    const me = await rpc('app_me'); const kt = !!me.perms.ke_toan;
    if (!me.perms.doi_soat && !kt) { out.push({ route: 'flow_ks325', title: 'bỏ qua (vai không có trang này)', errs: [] }); return; }
    const b1 = T.branches.filter((b) => b.status === 'Đang hoạt động')[0];
    for (const t of ['delivery_invoices', 'delivery_lines', 'delivery_receipt_photos', 'delivery_photo_lines', 'delivery_followups', 'delivery_bu_items', 'delivery_bu_links', 'delivery_events', 'hh_ticks']) T[t] = T[t] || [];
    const d = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const id0 = Math.max(0, ...T.delivery_invoices.map((i) => i.id)) + 700; let lid = Math.max(0, ...T.delivery_lines.map((l) => l.id)) + 7000;
    const inv = (k, doc, o = {}) => { const x = { id: id0 + k, branch_id: b1.id, work_date: d, kind: doc ? 'hoa_don' : 'khong_hd', state: doc ? 'da_nhan' : 'cho_hoa_don', doc_no: doc, total: doc ? 100000 : null,
      received_at: d + ' 09:00:00', received_date: d, deliv_path: `gh${id0 + k}/hd.jpg`, recon_at: d + ' 10:00:00', kt_at: doc ? d + ' 11:00:00' : null, created_at: d + ' 08:00:00', ...o }; T.delivery_invoices.push(x); return x; };
    const mon = (x, name, qi, qr, price = 10000, o = {}) => { lid += 1;
      const l = { id: lid, invoice_id: x.id, sort: lid, code: null, name, unit: 'Gói', qty_invoice: qi, qty_received: qr, qty_checked: qr, checked_at: x.recon_at, price: qi == null ? null : price, amount: qi == null ? null : qi * price, ...o };
      T.delivery_lines.push(l); return l; };
    const fu = (k, x, l, o = {}) => { const qty = (l.qty_invoice || 0) - (l.qty_received || 0);
      const f = { id: id0 + k, invoice_id: x.id, branch_id: x.branch_id, line_id: l.id, kind: 'bu', name: l.name, unit: l.unit, qty, price: l.price, amount: qty * (l.price || 0), status: 'cho', created_at: x.recon_at, ...o };
      T.delivery_followups.push(f); return f; };
    // A: hạt điều phiếu 10 nhận 6 → kho còn nợ 4 (40.000đ); phiếu chưa tích IVT · một dòng huỷ kiểu cũ (trước tệp 330: không có số / tiền)
    const A = inv(1, 'PKS325A'); const F1 = fu(1, A, mon(A, 'Hạt điều thử 325', 10, 6)); mon(A, 'Nho khô thử 325', 5, 5);
    T.delivery_events.push({ id: 9e6 + id0, invoice_id: A.id, at: d + ' 10:30:00', account_id: me.account_id, kind: 'fu_huy', data: { loai: 'bu', name: 'Táo thử 325', note: 'đã giao' } });
    // B: kế toán đã tích "Đã nhập kho IVT" — một món thiếu còn chờ (dữ liệu cũ) + một món đã huỷ
    const B = inv(2, 'PKS325B', { ivt_at: d + ' 12:00:00', ivt_by: me.account_id });
    const F3 = fu(3, B, mon(B, 'Ống hút thử 325', 2, 0, 5000));
    const F2 = fu(2, B, mon(B, 'Khăn thử 325', 3, 1, 5000), { status: 'huy', note: 'kho đã trừ tiền', resolved_at: d + ' 11:30:00', resolved_by: me.account_id });
    // hàng dư: phiếu D giao 1 nhận 6 → 5 tách sang S (chưa có phiếu xuất) · lần nhận không hoá đơn E dư 2 (không đủ 4) · phiếu C có hạt điều trên phiếu xuất · S2 dư món khác
    const D = inv(4, 'PKS325D'); const S = inv(5, null, { split_from: D.id });
    mon(D, 'Hạt điều thử 325', 1, 6, 10000, { split_qty: 5, split_to: S.id }); const s1 = mon(S, 'Hạt điều thử 325', null, 5);
    mon(inv(6, null), 'Hạt điều thử 325', null, 2);
    const C = inv(7, 'PKS325C'); mon(C, 'Hạt điều thử 325', 4, 4);
    mon(inv(8, null, { split_from: C.id }), 'Nho khô thử 325', null, 6);

    const ks = () => go(`#/hang-hoa/kiem-soat?cn=${b1.id}`, '.ks-wrap');
    const open = (f) => $(`.ks-row:not(.ks-done)[data-f="${f.id}"]`); const done = (f) => $(`.ks-done[data-f="${f.id}"]`);
    const his = async (x) => { await go(`#/hang-hoa/doi-soat?xem=${x.id}`, '#gh-his'); $('#gh-his summary')?.click(); await wait('#gh-his .gh-his-r', 40); await sleep(300); return txt($('#gh-his')); };
    await ks();
    check(!!open(F1) && !!open(F3) && !!done(F2), `Kiểm soát có đủ món thử (${[open(F1), open(F3), done(F2)].map((x) => !!x).join(',')})`);
    // ③ phiếu đã tích IVT: khoá
    check(!!open(F3) && !open(F3).querySelector('.ks-cancel, button.ks-bu') && /🔒/.test(txt(open(F3))) && /Đã nhập kho IVT/.test(txt(open(F3))), `Món chờ của phiếu đã tích IVT: không có nút, có dòng 🔒 (${txt(open(F3)).slice(0, 180)})`);
    check(!!done(F2) && !done(F2).querySelector('.ks-undo') && /🔒/.test(txt(done(F2))), `Món đã huỷ của phiếu đã tích IVT: không có nút Hoàn tác, có dòng 🔒 (${txt(done(F2)).slice(0, 180)})`);
    check(noOverflow(), 'Không tràn ngang (Kiểm soát)');
    // ② hisText: dòng huỷ cũ không có số → chữ cũ; dòng mới không có tiền (người không xem tiền) → bỏ phần tiền
    const h0 = hisText({ kind: 'fu_huy', data: { loai: 'bu', name: 'Táo', note: 'đã giao' } }); const h1 = hisText({ kind: 'fu_huy', data: { loai: 'bu', name: 'Táo', unit: 'Gói', sl: 4, note: 'kho đã trừ tiền' } });
    const h2 = hisText({ kind: 'fu_hoan_tac', data: { loai: 'bu', name: 'Táo' } });
    check(h0 === 'Huỷ món chờ Táo: đã giao' && h1 === 'Huỷ món thiếu Táo 4 Gói — lý do: kho đã trừ tiền' && h2 === 'Hoàn tác Táo về chờ xử lý', `Chữ lịch sử: dòng cũ giữ chữ cũ, thiếu tiền thì bỏ phần tiền (${h0} | ${h1} | ${h2})`);
    // 22/12 (rà soát đợt 2, điểm nhỏ 7 — anh Tiến "Làm luôn"): món nhận dư chờ hoá đơn bổ sung không gọi là "thừa" khi huỷ; dòng không có giá không hiện "0 đ"
    const h3 = hisText({ kind: 'fu_huy', data: { loai: 'hd_bs', name: 'Cốt xả', unit: 'Chai', sl: 2, tien: 0, note: 'kho không làm phiếu' } });
    const h4 = hisText({ kind: 'fu_huy', data: { loai: 'bu', name: 'Táo', unit: 'Gói', sl: 4, tien: 0, note: 'kho đã trừ tiền' } });
    const h5 = hisText({ kind: 'fu_xong', data: { loai: 'hd_bs', name: 'Cốt xả', ref: 'HD9', tien: 0 } });
    check(h3 === 'Huỷ món chờ hoá đơn bổ sung Cốt xả 2 Chai — lý do: kho không làm phiếu' && h4 === 'Huỷ món thiếu Táo 4 Gói — lý do: kho đã trừ tiền' && h5 === 'Đã có hoá đơn bổ sung Cốt xả: số HD9',
      `Chữ lịch sử: món chờ hoá đơn bổ sung không gọi "thừa", không hiện "0 đ" (${h3} | ${h4} | ${h5})`);
    if (!kt) {
      // ⑤ quản lý chỉ xem
      check(!all('.ks-cancel, button.ks-bu, .ks-undo, .ks-hd').length && /Chỉ kế toán bấm xử lý được/.test(txt($('.ks-wrap'))), 'Quản lý không có nút xử lý, có câu "Chỉ kế toán bấm xử lý được"');
      const hs = await his(A);
      check(/Huỷ món chờ Táo thử 325: đã giao/.test(hs) && !/undefined|NaN/.test(hs), `Lịch sử phiếu: dòng huỷ cũ vẫn ra chữ cũ, không "undefined" (${hs.slice(0, 200)})`);
    } else {
      // ① hộp Huỷ
      open(F1).querySelector('.ks-cancel').click(); await wait('dialog[open] form'); await sleep(300);
      let f = all('dialog[open] form').pop();
      check(/Thiếu 4 Gói/.test(txt(f)) && /40\.000đ/.test(txt(f)) && /Lịch sử phiếu/.test(txt(f)), `Hộp Huỷ hiện món · số · tiền + dòng lưu Lịch sử phiếu (${txt(f).slice(0, 240)})`);
      check(noOverflow() && dlgOk(), 'Không tràn ngang (hộp Huỷ — đo chính hộp thoại)');
      { const z = document.createElement('div'); z.style.cssText = 'width:2000px;height:2px'; all('dialog[open] form').pop().appendChild(z); const bat = !dlgOk(); z.remove(); check(bat && dlgOk(), 'Phép đo hộp thoại bắt được phần tử rộng quá màn hình (thử cài 2000px)'); }
      f.rs.value = 'đã giao'; f.requestSubmit(); await sleep(500);
      check(/ít nhất 3 chữ/.test(txt($('dialog[open] .ks-err'))) && F1.status === 'cho', `Lý do 2 chữ "đã giao" bị chặn (${txt($('dialog[open] .ks-err'))} · ${F1.status})`);
      f.rs.value = '\u00a0kho\u00a0đã\u00a0trừ  tiền '; f.requestSubmit(); await sleep(2500); await wait('.ks-wrap');   // 22/12: dán chữ có dấu cách không ngắt — web phải gom thành dấu cách thường
      check(F1.status === 'huy' && F1.note === 'kho đã trừ tiền' && !!done(F1) && /Đã huỷ/.test(txt(done(F1))) && /kho đã trừ tiền/.test(txt(done(F1))), `Lý do đủ → món sang Đã huỷ (${txt(done(F1)).slice(0, 180)})`);
      let hs = await his(A);
      check(/Huỷ món thiếu Hạt điều thử 325 4 Gói \(40\.000 đ\) — lý do: kho đã trừ tiền/.test(hs), `Lịch sử phiếu: "Huỷ món thiếu … 4 Gói (40.000 đ) — lý do: …" (${hs.slice(0, 260)})`);
      check(/Huỷ món chờ Táo thử 325: đã giao/.test(hs) && !/undefined|NaN/.test(hs), 'Lịch sử phiếu: dòng huỷ cũ vẫn ra chữ cũ, không "undefined"');
      // Hoàn tác
      await ks(); done(F1)?.querySelector('.ks-undo')?.click(); await sleep(2500); await wait('.ks-wrap');
      check(F1.status === 'cho' && !!open(F1)?.querySelector('.ks-cancel'), `Hoàn tác → món về chờ xử lý (${F1.status})`);
      hs = await his(A);
      check(/Hoàn tác Hạt điều thử 325 4 Gói \(bỏ huỷ\) về chờ xử lý/.test(hs), `Lịch sử phiếu: Hoàn tác ghi số + "bỏ huỷ" (${hs.slice(0, 260)})`);
      // ④ hộp Đã giao bù
      await ks(); const tien = txt($('.ks-money .ks-kv'));
      open(F1).querySelector('button.ks-bu').click(); await wait('dialog[open] form'); await sleep(400);
      f = all('dialog[open] form').pop(); const cands = all('.ks-cand', f);
      check(cands.length === 1 && Number(cands[0].querySelector('input').value) === s1.id && /dư 5 Gói/.test(txt(cands[0])) && /hàng thừa tách ra/.test(txt(cands[0])),
        `Hộp Đã giao bù chỉ có hàng dư ngoài hoá đơn, cùng món, đủ số (${cands.map(txt).join(' / ') || 'không có dòng'})`);
      check(!/CẢ DÒNG/.test(txt(f)) && /không đổi tiền/.test(txt(f)), `Hộp Đã giao bù nói rõ không đổi tiền (${txt(f).slice(0, 240)})`);
      check(noOverflow() && dlgOk(), 'Không tràn ngang (hộp Đã giao bù — đo chính hộp thoại)');
      f.requestSubmit(); await sleep(2500); await wait('.ks-wrap');
      check(F1.status === 'xong' && s1.bu_followup_id === F1.id && !!done(F1) && /Đã giao bù/.test(txt(done(F1))) && /dư ngoài hoá đơn/.test(txt(done(F1))), `Lưu → Đã giao bù bằng hàng dư ngoài hoá đơn (${txt(done(F1)).slice(0, 180)})`);
      check(txt($('.ks-money .ks-kv')) === tien, `Tiền phải trả kho không đổi (${tien} → ${txt($('.ks-money .ks-kv'))})`);
    }
    check(noOverflow(), 'Không tràn ngang (cuối bài)');
  } catch (e) { fails.push('✗ LỖI CHẠY: ' + (e?.stack || e)); }
  out.push({ route: 'flow_ks325', title: `${seen.length} đạt, ${fails.length} hỏng`, errs: fails });
};
